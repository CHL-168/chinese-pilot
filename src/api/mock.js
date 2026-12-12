// 假資料後台：所有資料存在這台裝置的 localStorage，供預覽與上課前演練
// 示範帳號（皆為虛構）：教師（管理員）demo@pilot.test / demo1234；學生 班級代碼 DEMO01，學號 01–03，PIN 1111 / 2222 / 3333
import { uid, pin4, normAnswer } from './shared.js'

const KEY = 'hbp-mock-v1'
const SESSION = 'hbp-mock-session'
const AUDIO = 'hbp-mock-audio:'
const memAudio = new Map()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const now = () => new Date().toISOString()

async function seed() {
  const demo = await fetch('data/demo_lesson.json').then((r) => r.json())
  const T = 'teacher-demo'
  const C = 'class-demo'
  const L = 'lesson-demo'
  const A = 'assign-demo'
  const st = (n, pin, name) => ({ id: 'stu-' + n, role: 'student', display_name: name, class_id: C, student_no: n, pin })
  const students = [st('01', '1111', '01 號'), st('02', '2222', '02 號'), st('03', '3333', '03 號')]
  const q = demo.units.flatMap((u, ui) => (u.quiz || []).map((x, qi) => ({ k: `u${ui}q${qi}`, x })))
  const answers = q.slice(0, 6).map(({ k, x }, i) => ({
    id: i + 1, assignment_id: A, student_id: 'stu-02', qkey: k,
    answer: i === 2 ? (x.opts?.[1] || '（空白）') : x.ans, correct: i !== 2, first_answer: i === 2 ? (x.opts?.[1] || '（空白）') : x.ans, first_correct: i !== 2, attempts: 1, updated_at: now(),
  }))
  return {
    profiles: [{ id: T, role: 'admin', display_name: '示範教師', email: 'demo@pilot.test', pass: 'demo1234' }, ...students],
    classes: [{ id: C, teacher_id: T, name: '華語一 A 班（示範）', code: 'DEMO01', tbcl: 2, created_at: now() }],
    lessons: [{ id: L, teacher_id: T, title: demo.title, tbcl: Number(demo.tbcl) || 2, data: demo, created_at: now(), updated_at: now() }],
    assignments: [{ id: A, lesson_id: L, class_id: C, created_at: now() }],
    answers,
    recordings: [{
      id: 'rec-demo', assignment_id: A, student_id: 'stu-02', item_key: 'text-0', item_text: demo.text.lines[0].zh,
      path: '', duration: 3.2, score: null, feedback: null, created_at: now(), scored_at: null,
    }],
    scaffold_events: [{ id: 1, assignment_id: A, student_id: 'stu-02', kind: 'py:on', created_at: now() }],
  }
}

export async function createMockApi() {
  let db = JSON.parse(localStorage.getItem(KEY) || 'null')
  if (!db) { db = await seed(); localStorage.setItem(KEY, JSON.stringify(db)) }
  const save = () => localStorage.setItem(KEY, JSON.stringify(db))
  const me = () => db.profiles.find((p) => p.id === localStorage.getItem(SESSION)) || null
  const pub = (p) => p && { id: p.id, role: p.role === 'admin' ? 'teacher' : p.role, isAdmin: p.role === 'admin', name: p.display_name, class_id: p.class_id || null, student_no: p.student_no || null }
  const roleOf = (u) => (u.role === 'admin' ? 'teacher' : u.role)
  const need = (role) => { const u = me(); if (!u || (role && roleOf(u) !== role)) throw new Error('請重新登入'); return u }
  // 模擬伺服器：學生登入嘗試次數（同一帳號 15 分鐘 8 次）
  const tries = new Map()
  // 模擬資料庫觸發器：依教案答案評分，保留第一次作答
  const grade = (aid, qkey, answer) => {
    const a = db.assignments.find((x) => x.id === aid); const l = a && db.lessons.find((x) => x.id === a.lesson_id)
    const m = /^u(\d+)q(\d+)$/.exec(qkey); const q = m && l?.data?.units?.[Number(m[1])]?.quiz?.[Number(m[2])]
    if (!q || q.type === 'say' || !q.ans) return null
    return normAnswer(answer) === normAnswer(q.ans)
  }
  const ownClass = (cid) => { const u = need('teacher'); const c = db.classes.find((x) => x.id === cid && x.teacher_id === u.id); if (!c) throw new Error('只能管理自己的班級'); return c }

  return {
    mode: 'mock',
    async session() { return pub(me()) },
    async signInTeacher(email, pass) {
      await sleep(200)
      const p = db.profiles.find((x) => (x.role === 'teacher' || x.role === 'admin') && x.email === String(email).trim().toLowerCase() && x.pass === pass)
      if (!p) throw new Error('帳號或密碼不正確（示範帳號：demo@pilot.test / demo1234）')
      localStorage.setItem(SESSION, p.id); return pub(p)
    },
    async signInStudent(code, no, pin) {
      await sleep(200)
      const key = `${String(code).trim().toUpperCase()}-${String(no).padStart(2, '0')}`
      const t = (tries.get(key) || []).filter((x) => Date.now() - x < 900e3)
      if (t.length >= 8) throw new Error('這個帳號嘗試太多次，請 15 分鐘後再試，或請老師重設 PIN')
      tries.set(key, [...t, Date.now()])
      const c = db.classes.find((x) => x.code === String(code).trim().toUpperCase())
      const p = c && db.profiles.find((x) => x.class_id === c.id && x.student_no === String(no).padStart(2, '0') && x.pin === String(pin))
      if (!p) throw new Error('班級代碼、學號或 PIN 不正確（示範：DEMO01、01、1111）')
      tries.delete(key)
      localStorage.setItem(SESSION, p.id); return pub(p)
    },
    async signOut() { localStorage.removeItem(SESSION) },
    async resetDemo() { localStorage.removeItem(KEY); localStorage.removeItem(SESSION); Object.keys(localStorage).filter((k) => k.startsWith(AUDIO)).forEach((k) => localStorage.removeItem(k)) },

    // ---------- 教師：班級與名冊 ----------
    async listClasses() { const u = need('teacher'); return db.classes.filter((c) => c.teacher_id === u.id) },
    async createClass(name, tbcl) {
      const u = need('teacher')
      let code; do { code = Math.random().toString(36).slice(2, 8).toUpperCase() } while (db.classes.some((c) => c.code === code))
      const c = { id: uid(), teacher_id: u.id, name, code, tbcl: Number(tbcl) || 2, created_at: now() }
      db.classes.push(c); save(); return c
    },
    async listStudents(cid) {
      ownClass(cid)
      return db.profiles.filter((p) => p.class_id === cid).map(({ pin, ...p }) => p).sort((a, b) => a.student_no.localeCompare(b.student_no))
    },
    async createTeachers(count) {
      const u = need('teacher'); if (u.role !== 'admin') throw new Error('只有管理員可以建立教師帳號')
      let next = db.profiles.filter((p) => /^體驗教師/.test(p.display_name || '')).length + 1
      const teachers = []
      for (let i = 0; i < Math.min(Math.max(count, 1), 30); i++, next++) {
        const no = String(next).padStart(2, '0'); const password = 'hb-' + Math.random().toString(36).slice(2, 12)
        db.profiles.push({ id: uid(), role: 'teacher', display_name: `體驗教師 ${no}`, email: `teacher${no}@pilot.test`, pass: password })
        teachers.push({ email: `teacher${no}@pilot.test`, password })
      }
      save(); return { teachers }
    },
    async addStudents(cid, count) {
      const c = ownClass(cid)
      let next = db.profiles.filter((p) => p.class_id === c.id).reduce((m, p) => Math.max(m, Number(p.student_no) || 0), 0) + 1
      const out = []
      for (let i = 0; i < Math.min(Math.max(count, 1), 40); i++, next++) {
        const no = String(next).padStart(2, '0'); const pin = pin4()
        db.profiles.push({ id: uid(), role: 'student', display_name: `${no} 號`, class_id: c.id, student_no: no, pin })
        out.push({ no, pin })
      }
      save(); return { code: c.code, students: out }
    },
    async resetPin(cid, no) {
      ownClass(cid)
      const p = db.profiles.find((x) => x.class_id === cid && x.student_no === no)
      if (!p) throw new Error('找不到這位學生')
      p.pin = pin4(); save(); return { no, pin: p.pin }
    },

    // ---------- 教師：教案與派發 ----------
    async lessonVocab() { const u = need('teacher'); return db.lessons.filter((l) => l.teacher_id === u.id).map((l) => ({ id: l.id, vocab: l.data?.vocab || [] })) },
    async listLessons() { const u = need('teacher'); return db.lessons.filter((l) => l.teacher_id === u.id).map(({ data, ...l }) => l).sort((a, b) => b.updated_at.localeCompare(a.updated_at)) },
    async getLesson(id) { const u = me(); const l = db.lessons.find((x) => x.id === id); if (!l || (roleOf(u) === 'teacher' && l.teacher_id !== u.id)) throw new Error('找不到教案'); return l },
    async saveLesson({ id, title, tbcl, data }) {
      const u = need('teacher')
      let l = id && db.lessons.find((x) => x.id === id && x.teacher_id === u.id)
      if (l) Object.assign(l, { title, tbcl, data, updated_at: now() })
      else { l = { id: uid(), teacher_id: u.id, title, tbcl, data, created_at: now(), updated_at: now() }; db.lessons.push(l) }
      save(); return l
    },
    async deleteLesson(id) {
      const u = need('teacher')
      const aids = db.assignments.filter((a) => a.lesson_id === id).map((a) => a.id)
      db.lessons = db.lessons.filter((l) => !(l.id === id && l.teacher_id === u.id))
      db.assignments = db.assignments.filter((a) => a.lesson_id !== id)
      for (const t of ['answers', 'recordings', 'scaffold_events']) db[t] = db[t].filter((r) => !aids.includes(r.assignment_id))
      save()
    },
    async assign(lessonId, classId) {
      ownClass(classId)
      let a = db.assignments.find((x) => x.lesson_id === lessonId && x.class_id === classId)
      if (!a) { a = { id: uid(), lesson_id: lessonId, class_id: classId, created_at: now() }; db.assignments.push(a); save() }
      return a
    },
    async listAssignments() {
      const u = need('teacher'); const mine = db.classes.filter((c) => c.teacher_id === u.id).map((c) => c.id)
      return db.assignments.filter((a) => mine.includes(a.class_id))
    },
    async results(aid) {
      const a = db.assignments.find((x) => x.id === aid); ownClass(a?.class_id)
      return {
        students: db.profiles.filter((p) => p.class_id === a.class_id).map(({ pin, ...p }) => p).sort((x, y) => x.student_no.localeCompare(y.student_no)),
        answers: db.answers.filter((r) => r.assignment_id === aid),
        recordings: db.recordings.filter((r) => r.assignment_id === aid),
        scaffold: db.scaffold_events.filter((r) => r.assignment_id === aid),
      }
    },
    async scoreRecording(id, score, feedback) {
      const r = db.recordings.find((x) => x.id === id); const a = db.assignments.find((x) => x.id === r?.assignment_id); ownClass(a?.class_id)
      Object.assign(r, { score, feedback, scored_at: now() }); save(); return r
    },
    async audioUrl(path) {
      if (!path) return ''
      return memAudio.get(path) || localStorage.getItem(AUDIO + path) || ''
    },

    // ---------- 學生 ----------
    async myAssignments() {
      const u = need('student')
      return db.assignments.filter((a) => a.class_id === u.class_id).map((a) => ({ ...a, lesson: db.lessons.find((l) => l.id === a.lesson_id) })).filter((a) => a.lesson)
    },
    async myClass() { const u = need('student'); return db.classes.find((c) => c.id === u.class_id) },
    async myAnswers(aid) { const u = need('student'); return db.answers.filter((r) => r.assignment_id === aid && r.student_id === u.id) },
    async saveAnswer(aid, qkey, answer) {
      const u = need('student')
      const correct = grade(aid, qkey, answer)
      let r = db.answers.find((x) => x.assignment_id === aid && x.student_id === u.id && x.qkey === qkey)
      if (r) Object.assign(r, { answer, correct, attempts: (r.attempts || 1) + 1, updated_at: now() })
      else { r = { id: Date.now(), assignment_id: aid, student_id: u.id, qkey, answer, correct, first_answer: answer, first_correct: correct, attempts: 1, updated_at: now() }; db.answers.push(r) }
      save(); return { qkey, answer, correct: r.correct, first_correct: r.first_correct, attempts: r.attempts }
    },
    async myRecordings(aid) { const u = need('student'); return db.recordings.filter((r) => r.assignment_id === aid && r.student_id === u.id) },
    async uploadRecording(aid, itemKey, itemText, blob, duration) {
      const u = need('student')
      const path = `rec/${aid}/${u.id}/${itemKey}-${Date.now()}.${blob.type.includes('mp4') ? 'm4a' : 'webm'}`
      const url = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob) })
      try { localStorage.setItem(AUDIO + path, url) } catch { memAudio.set(path, url) }
      db.recordings = db.recordings.filter((r) => !(r.assignment_id === aid && r.student_id === u.id && r.item_key === itemKey))
      const r = { id: uid(), assignment_id: aid, student_id: u.id, item_key: itemKey, item_text: itemText, path, duration, score: null, feedback: null, created_at: now(), scored_at: null }
      db.recordings.push(r); save(); return r
    },
    async uploadModel(lessonId, key, blob) {
      const u = need('teacher')
      const path = `model/${u.id}/${lessonId}/${key}-${Date.now()}.${blob.type.includes('mp4') ? 'm4a' : 'webm'}`
      const url = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob) })
      try { localStorage.setItem(AUDIO + path, url) } catch { memAudio.set(path, url) }
      return path
    },
    async logScaffold(aid, kind) {
      const u = me(); if (!u || u.role !== 'student') return
      db.scaffold_events.push({ id: Date.now(), assignment_id: aid, student_id: u.id, kind, created_at: now() }); save()
    },

    // ---------- AI（假資料：回傳示範內容） ----------
    async tts(items) {
      // 預覽模式：不呼叫 Azure，存一段很短的無聲音檔
      need('teacher'); await sleep(300)
      const wav = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='
      return { results: items.map((it, i) => { const p = `model/tts/mock/${Date.now()}-${i}.wav`; memAudio.set(p, wav); return { path: p } }), chars: items.reduce((a, it) => a + it.text.length, 0) }
    },
    async image(prompt) {
      // 預覽模式：不呼叫 AI，回傳一張示意線條圖
      await sleep(900)
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024"><rect width="1536" height="1024" fill="#fff"/><g fill="none" stroke="#111" stroke-width="6" stroke-linecap="round"><path d="M80 860H1456"/><path d="M200 860V420h420v440M180 420l230-160 230 160"/><circle cx="1000" cy="520" r="60"/><path d="M1000 580v170M1000 640l-80 70M1000 640l80 70M1000 750l-60 110M1000 750l60 110"/><path d="M1180 760h180l-20 100h-140z"/><circle cx="1230" cy="730" r="30"/><circle cx="1300" cy="730" r="30"/></g></svg>`
      return 'data:image/svg+xml;base64,' + btoa(svg)
    },
    async ai(task, prompt) {
      await sleep(task === 'qa' ? 500 : 1400)
      if (task === 'qa') return JSON.stringify({ q: '你週末想去哪裡？你想在那裡做什麼？', hint: '用「去＋地方＋做事」回答', model: '我週末想去市集買水果。' })
      if (task === 'ocr') {
        const d = await fetch('data/demo_lesson.json').then((r) => r.json())
        return JSON.stringify({
          title: d.title,
          vocab: d.vocab.map((v) => ({ w: v.w, py: v.py, pos: v.pos, tr: v.tr })),
          grammar: d.cx.map((c) => ({ name: c.form, ex: c.ex[0].zh })),
          dialogue: d.text.lines.map((l) => ({ sp: l.sp, zh: l.zh })),
          reading: [], exercise: ['用「去＋地方＋做事」說說你的週末計畫。', '比較市集和超市的水果。'],
          culture: ['臺灣的傳統市場與假日市集'],
        })
      }
      const d = await fetch('data/demo_lesson.json').then((r) => r.json())
      return JSON.stringify({ ...d, demo: true, id: uid() })
    },
  }
}
