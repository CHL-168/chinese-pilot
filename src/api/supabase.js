// Supabase 後台：只使用 Project URL 與 Publishable key（可公開）；權限由資料庫 RLS 控管
import { createClient } from '@supabase/supabase-js'

export function createSupabaseApi(url, key) {
  const sb = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }
  let cached = null
  const uidNow = async () => { const { data } = await sb.auth.getUser(); if (!data.user) throw new Error('請重新登入'); return data.user.id }
  const fn = async (name, body) => {
    const { data, error } = await sb.functions.invoke(name, { body })
    if (error) {
      let msg = error.message
      try { const j = await error.context.json(); msg = j.message || msg } catch { /* 保留原訊息 */ }
      throw new Error(msg)
    }
    if (data?.error) throw new Error(data.message || data.error)
    return data
  }
  const profile = async () => {
    const id = await uidNow()
    const p = ok(await sb.from('profiles').select('id,role,display_name,class_id,student_no').eq('id', id).single())
    cached = { id: p.id, role: p.role === 'admin' ? 'teacher' : p.role, isAdmin: p.role === 'admin', name: p.display_name, class_id: p.class_id, student_no: p.student_no }
    return cached
  }

  return {
    mode: 'supabase',
    async session() { const { data } = await sb.auth.getSession(); return data.session ? profile() : null },
    async signInTeacher(email, password) { ok(await sb.auth.signInWithPassword({ email: email.trim(), password })); return profile() },
    async signInStudent(code, no, pin) {
      // 學生登入一律經過 student-login（有嘗試次數限制；密碼由伺服器推導）
      const t = await fn('student-login', { code: String(code).trim(), no: String(no).trim(), pin: String(pin).trim() })
      ok(await sb.auth.setSession({ access_token: t.access_token, refresh_token: t.refresh_token }))
      return profile()
    },
    async signOut() { await sb.auth.signOut(); cached = null },

    async listClasses() { return ok(await sb.from('classes').select('*').eq('teacher_id', await uidNow()).order('created_at')) },
    async createClass(name, tbcl) { return ok(await sb.from('classes').insert({ name, tbcl: Number(tbcl), teacher_id: await uidNow() }).select().single()) },
    async listStudents(cid) { return ok(await sb.from('profiles').select('id,display_name,student_no').eq('class_id', cid).order('student_no')) },
    async createTeachers(count) { return fn('roster', { action: 'teachers', count }) },
    async addStudents(cid, count) { return fn('roster', { action: 'students', class_id: cid, count }) },
    async resetPin(cid, no) { return fn('roster', { action: 'reset_pin', class_id: cid, student_no: no }) },

    async listLessons() { return ok(await sb.from('lessons').select('id,title,tbcl,created_at,updated_at').eq('teacher_id', await uidNow()).order('updated_at', { ascending: false })) },
    // 已學詞庫：只取每份教案的 vocab 欄位
    async lessonVocab() { return ok(await sb.from('lessons').select('id,vocab:data->vocab').eq('teacher_id', await uidNow())) },
    async getLesson(id) { return ok(await sb.from('lessons').select('*').eq('id', id).single()) },
    async saveLesson({ id, title, tbcl, data }) {
      const row = { title, tbcl: Number(tbcl) || null, data, updated_at: new Date().toISOString() }
      if (id) return ok(await sb.from('lessons').update(row).eq('id', id).select().single())
      return ok(await sb.from('lessons').insert({ ...row, teacher_id: await uidNow() }).select().single())
    },
    async deleteLesson(id) { ok(await sb.from('lessons').delete().eq('id', id)) },
    async assign(lessonId, classId) {
      return ok(await sb.from('assignments').upsert({ lesson_id: lessonId, class_id: classId }, { onConflict: 'lesson_id,class_id' }).select().single())
    },
    async listAssignments() { return ok(await sb.from('assignments').select('*')) },
    async results(aid) {
      const a = ok(await sb.from('assignments').select('class_id').eq('id', aid).single())
      const [students, answers, recordings, scaffold] = await Promise.all([
        sb.from('profiles').select('id,display_name,student_no').eq('class_id', a.class_id).order('student_no').then(ok),
        sb.from('answers').select('*').eq('assignment_id', aid).then(ok),
        sb.from('recordings').select('*').eq('assignment_id', aid).order('created_at').then(ok),
        sb.from('scaffold_events').select('*').eq('assignment_id', aid).then(ok),
      ])
      return { students, answers, recordings, scaffold }
    },
    async scoreRecording(id, score, feedback) {
      return ok(await sb.from('recordings').update({ score, feedback, scored_at: new Date().toISOString() }).eq('id', id).select().single())
    },
    async audioUrl(path) {
      if (!path) return ''
      const { data } = await sb.storage.from('audio').createSignedUrl(path, 3600)
      return data?.signedUrl || ''
    },

    async uploadModel(lessonId, key, blob) {
      // 老師示範音：model/<老師 id>/<教案 id>/…，所有登入的使用者都能播放
      const me = await uidNow()
      const ext = blob.type.includes('mp4') ? 'm4a' : 'webm'
      const path = `model/${me}/${lessonId}/${key}-${Date.now()}.${ext}`
      ok(await sb.storage.from('audio').upload(path, blob, { contentType: blob.type || 'audio/webm', upsert: false }))
      return path
    },

    async myAssignments() {
      return ok(await sb.from('assignments').select('*, lesson:lessons(*)').order('created_at', { ascending: false })).filter((a) => a.lesson)
    },
    async myClass() { const p = cached || await profile(); return ok(await sb.from('classes').select('*').eq('id', p.class_id).single()) },
    async myAnswers(aid) { return ok(await sb.from('answers').select('*').eq('assignment_id', aid).eq('student_id', await uidNow())) },
    async saveAnswer(aid, qkey, answer) {
      // 不送 correct：由資料庫觸發器依教案答案評分，回傳伺服器判定結果
      return ok(await sb.from('answers').upsert({ assignment_id: aid, student_id: await uidNow(), qkey, answer }, { onConflict: 'assignment_id,student_id,qkey' }).select('qkey,answer,correct,first_correct,attempts').single())
    },
    async myRecordings(aid) { return ok(await sb.from('recordings').select('*').eq('assignment_id', aid).eq('student_id', await uidNow())) },
    async uploadRecording(aid, itemKey, itemText, blob, duration) {
      const me = await uidNow()
      const ext = blob.type.includes('mp4') ? 'm4a' : 'webm'
      const path = `rec/${aid}/${me}/${itemKey}-${Date.now()}.${ext}`
      ok(await sb.storage.from('audio').upload(path, blob, { contentType: blob.type || 'audio/webm', upsert: false }))
      // 同一題只保留最新一筆
      await sb.from('recordings').delete().eq('assignment_id', aid).eq('student_id', me).eq('item_key', itemKey)
      return ok(await sb.from('recordings').insert({ assignment_id: aid, student_id: me, item_key: itemKey, item_text: itemText, path, duration }).select().single())
    },
    async logScaffold(aid, kind) {
      try { const p = cached || await profile(); if (p.role === 'student') await sb.from('scaffold_events').insert({ assignment_id: aid, student_id: p.id, kind }) } catch { /* 記錄失敗不影響學習 */ }
    },

    async image(prompt) { return (await fn('ai', { task: 'image', prompt })).url },
    async tts(items) { return fn('tts', { items }) },
    async ai(task, prompt, files = []) { return (await fn('ai', { task, prompt, files })).text },
  }
}
