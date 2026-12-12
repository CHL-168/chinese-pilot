// [平台] 華語備課通的後台功能：登入、老師的教案與班級、派發、學生作答由伺服器判分、全班成果
// 原作的備課、教案、活動、學習單、分析維持不變；這裡只補上原作「目前限制」的部分。
import { applyScript, isSimp, toggleScript } from './script.js'

export function initPlatform(ctx) {
  const { S, $, esc, ic, toast, MODS, paintIcons, showOut, showPrep, rerenderQ, flatQuiz } = ctx
  let api = null
  let me = null
  const P = {
    dbVocab: [], // 老師所有教案的生詞（已學詞庫）
    classes: [],
    asg: [], // 老師的派發紀錄
    aid: null, // 學生目前開啟的派發
  }
  const views = ['login', 'thome', 'cls', 'home', 'prep', 'out']
  P.hideViews = () => { for (const v of ['login', 'thome', 'cls']) $(v).classList.add('hide') }
  const only = (id) => { for (const v of views) $(v).classList.toggle('hide', v !== id); $('bar').classList.add('hide'); window.scrollTo(0, 0) }
  const busy = (on, msg = '處理中…') => { $('busy').classList.toggle('hide', !on); $('busyMsg').textContent = msg }
  const tbclName = (t) => ({ 1: 'Pre-A1', 2: 'A1', 3: 'A2', 4: 'B1', 5: 'B2', 6: 'C1', 7: 'C2' }[t] || '')
  P.setApi = (a) => { api = a }
  P.serverGrades = () => !!(P.aid && me && me.role === 'student')

  // ---------- 頁首 ----------
  function header() {
    const t = me && me.role !== 'student'
    $('who').innerHTML = me ? `<span class="whoname">${esc(me.role === 'student' ? `${me.student_no} 號` : me.name)}${me.isAdmin ? '<small>管理員</small>' : ''}</span>` : ''
    $('goHome').classList.toggle('hide', !me)
    $('goHome').innerHTML = `${ic(t ? 'home' : 'book-2')}<span class="lbl">${t ? '我的課堂' : '我的課'}</span>`; $('goHome').setAttribute('aria-label', t ? '我的課堂' : '我的課')
    $('goPrep').classList.toggle('hide', !t)
    $('logout').classList.toggle('hide', !me)
    $('modeTag').classList.toggle('hide', api.mode !== 'mock')
  }
  async function start() {
    try { me = await api.session() } catch { me = null }
    header()
    if (!me) return loginView()
    let r = null; try { r = JSON.parse(sessionStorage.getItem('hb-resume') || 'null') } catch {}
    sessionStorage.removeItem('hb-resume')
    if (me.role === 'student') { await studentHome(); if (r?.a) await openAssignment(r.a) }
    else {
      await teacherHome()
      if (r?.l) { try { const x = await api.getLesson(r.l); openLesson({ ...x.data, dbid: x.id }) } catch {} }
      else if (r?.demo) { for (let i = 0; i < 50 && !ctx.getDemo(); i++) await new Promise((ok) => setTimeout(ok, 100)); if (ctx.getDemo()) openLesson(structuredClone(ctx.getDemo())) }
    }
    if (r && S.lesson && !$('out').classList.contains('hide')) { S.slide = r.slide || 0; ctx.selTab(r.tab || 'slides') }
  }
  P.start = start

  // ---------- 登入 ----------
  function loginView(tab = sessionStorage.getItem('hb-login') || 'student') {
    only('login')
    document.querySelectorAll('[data-lt]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lt === tab))
    $('lfStu').classList.toggle('hide', tab !== 'student')
    $('lfTea').classList.toggle('hide', tab !== 'teacher')
    $('mockHint').classList.toggle('hide', api.mode !== 'mock')
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lt]'); if (!b) return
    sessionStorage.setItem('hb-login', b.dataset.lt); loginView(b.dataset.lt)
  })
  $('lfStu').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target); busy(true, '登入中…')
    try { me = await api.signInStudent(f.get('code'), f.get('no'), f.get('pin')); e.target.reset(); header(); await studentHome() } catch (err) { toast(err.message, 5000) } finally { busy(false) }
  })
  $('lfTea').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target); busy(true, '登入中…')
    try { me = await api.signInTeacher(f.get('email'), f.get('pass')); e.target.reset(); header(); await teacherHome() } catch (err) { toast(err.message, 5000) } finally { busy(false) }
  })
  $('logout').addEventListener('click', async () => {
    busy(true, '登出中…')
    try { await api.signOut() } finally { busy(false) }
    me = null; P.aid = null; S.lesson = null; S.teacher = true; S.stuPrev = false; header(); loginView()
  })
  $('goHome').addEventListener('click', () => P.showHome())
  $('mockReset')?.addEventListener('click', async () => { await api.resetDemo(); location.reload() })

  // ---------- 老師：我的課堂 ----------
  async function loadTeacherData() {
    const [lessons, classes, asg] = await Promise.all([api.listLessons(), api.listClasses(), api.listAssignments()])
    P.classes = classes; P.asg = asg
    P.lessons = lessons
    // 已學詞庫：老師所有教案的生詞（只取 vocab，避免載入整份教案）
    try { P.dbVocab = (await api.lessonVocab()).map((l) => ({ dbid: l.id, words: (l.vocab || []).map((v) => v.w).filter(Boolean) })) } catch { P.dbVocab = [] }
  }
  async function teacherHome() {
    S.teacher = true; S.stuPrev = false; P.aid = null
    only('thome'); $('thomeBody').innerHTML = `<p class="hint">${ic('clock-hour-4')} 載入中…</p>`; paintIcons()
    try { await loadTeacherData() } catch (err) { $('thomeBody').innerHTML = `<p class="hint">${esc(err.message)}</p>`; return }
    const L = P.lessons
    $('thomeBody').innerHTML = `
    <section class="card"><h2>${ic('book-2')}我的教案 <small class="small">${L.length} 份</small></h2>
      <div class="plist">${L.map((l) => `<div class="pitem"><span class="pi">${ic('book-2')}</span><div class="grow"><b>${esc(l.title)}</b><div class="meta" style="margin:2px 0 0"><span class="tag">TBCL 第 ${esc(l.tbcl)} 級</span>${P.asg.filter((a) => a.lesson_id === l.id).map((a) => { const c = P.classes.find((x) => x.id === a.class_id); return c ? `<span class="tag gray">${ic('send')}${esc(c.name)}</span>` : '' }).join('')}</div></div><button class="btn sm" type="button" data-openl="${l.id}">開啟</button></div>`).join('') || '<p class="hint">還沒有教案。按右上角「新教案」上傳教材，或先開啟示範教案。</p>'}</div>
      <div class="demo" style="margin:12px 0 0"><span>示範教案「週末去市集」：可以直接上課，也可以派發給學生試用</span><button class="btn" type="button" id="openDemo">開啟</button></div>
    </section>
    <section class="card"><h2>${ic('users-group')}我的班級</h2>
      <div class="plist">${P.classes.map((c) => `<div class="pitem"><span class="pi">${ic('school')}</span><div class="grow"><b>${esc(c.name)}</b><div class="meta" style="margin:2px 0 0"><span class="tag">代碼 ${esc(c.code)}</span><span class="tag gray">TBCL 第 ${esc(c.tbcl)} 級</span></div></div><button class="btn sm" type="button" data-cls="${c.id}">名冊</button></div>`).join('') || '<p class="hint">還沒有班級。</p>'}</div>
      <form id="newClass" class="inrow"><input class="in" name="name" required maxlength="40" placeholder="班級名稱，例：華語一 A 班"><select class="in" name="tbcl" style="max-width:9.5em">${[1, 2, 3, 4, 5, 6, 7].map((t) => `<option value="${t}" ${t === 2 ? 'selected' : ''}>第 ${t} 級 ${tbclName(t)}</option>`).join('')}</select><button class="btn pri">${ic('plus')}新增班級</button></form>
    </section>
    ${me.isAdmin ? `<section class="card admin"><h2>${ic('user-plus')}建立教師帳號 <small class="small">管理員</small></h2>
      <p class="hint">一次建立多個教師帳號，系統產生密碼，只顯示這一次。</p>
      <form id="newTeachers" class="inrow"><input class="in" type="number" name="n" min="1" max="30" value="5" style="max-width:7em"><button class="btn">${ic('user-plus')}建立</button></form>
      <div id="teacherOut"></div></section>` : ''}`
    $('newClass').onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target)
      try { const c = await api.createClass(f.get('name'), Number(f.get('tbcl'))); await classView(c.id) } catch (err) { toast(err.message, 5000) }
    }
    $('newTeachers')?.addEventListener('submit', async (e) => {
      e.preventDefault(); busy(true, '建立教師帳號…')
      try {
        const r = await api.createTeachers(Number(new FormData(e.target).get('n')))
        $('teacherOut').innerHTML = `<table class="rub"><thead><tr><th>帳號</th><th>密碼</th></tr></thead><tbody>${r.teachers.map((t) => `<tr><td>${esc(t.email)}</td><td>${t.password ? `<b class="pin">${esc(t.password)}</b>` : esc(t.error || '建立失敗')}</td></tr>`).join('')}</tbody></table>`
      } catch (err) { toast(err.message, 5000) } finally { busy(false) }
    })
    $('openDemo').onclick = () => { const d = ctx.getDemo(); if (!d) return toast('示範教案載入中，請稍候再試'); openLesson(structuredClone(d)) }
  }
  function openLesson(L) { S.lesson = L; S.ans = {}; S.cando = {}; S.slide = 0; S.teacher = true; showOut(); ctx.selTab('slides') }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-openl],[data-cls],[data-opena],[data-reset],[data-res]'); if (!b) return
    if (b.dataset.openl) {
      busy(true, '開啟教案…')
      try { const r = await api.getLesson(b.dataset.openl); openLesson({ ...r.data, dbid: r.id }) } catch (err) { toast(err.message, 5000) } finally { busy(false) }
    } else if (b.dataset.cls) await classView(b.dataset.cls)
    else if (b.dataset.opena) await openAssignment(b.dataset.opena)
    else if (b.dataset.res) { P.resAid = b.dataset.res; P.renderResults() }
  })

  // ---------- 班級名冊 ----------
  async function classView(cid, fresh = []) {
    only('cls'); busy(true, '載入名冊…')
    let c, st
    try { P.classes = await api.listClasses(); c = P.classes.find((x) => x.id === cid); st = c ? await api.listStudents(cid) : [] } catch (err) { toast(err.message, 5000) } finally { busy(false) }
    if (!c) { $('clsBody').innerHTML = '<p class="hint">找不到班級</p>'; return }
    const pin = Object.fromEntries(fresh.map((x) => [x.no, x.pin]))
    $('clsBody').innerHTML = `
    <h1 class="kai" style="font-size:clamp(24px,4.5vw,34px);margin:6px 0">${esc(c.name)}</h1>
    <div class="codebox"><span>學生登入用的班級代碼</span><b>${esc(c.code)}</b><small>TBCL 第 ${esc(c.tbcl)} 級（${tbclName(c.tbcl)}）</small></div>
    <section class="card"><h2>${ic('users')}學生 <small class="small">${st.length} 人</small></h2>
      <p class="hint">${ic('key')} 為了安全，PIN 只在建立或重設時顯示一次，請當場抄寫或列印登入小卡。同一帳號 15 分鐘內輸錯 8 次會暫停登入，可由老師重設 PIN。</p>
      <table class="rub"><thead><tr><th>學號</th><th>名稱</th><th>PIN</th><th></th></tr></thead><tbody>
      ${st.map((s) => `<tr><td data-l="學號">${esc(s.student_no)}</td><td data-l="名稱">${esc(s.display_name)}</td><td data-l="PIN">${pin[s.student_no] ? `<b class="pin">${esc(pin[s.student_no])}</b>` : '••••'}</td><td><button class="btn sm ghost" type="button" data-reset="${esc(s.student_no)}">重設 PIN</button></td></tr>`).join('')}</tbody></table>
      <form id="addSt" class="inrow" style="margin-top:12px"><input class="in" type="number" name="n" min="1" max="40" value="5" style="max-width:7em"><button class="btn pri">${ic('user-plus')}新增學生帳號</button>
      ${fresh.length ? `<button type="button" class="btn" id="printSlips">${ic('download')}列印登入小卡</button>` : ''}</form>
    </section>
    <div class="slips">${fresh.map((x) => `<div class="slip"><b>華語備課通</b><span>班級代碼 ${esc(c.code)}</span><span>學號 ${esc(x.no)}</span><span>PIN ${esc(x.pin)}</span></div>`).join('')}</div>`
    $('addSt').onsubmit = async (e) => {
      e.preventDefault(); busy(true, '建立學生帳號…')
      try { const r = await api.addStudents(cid, Number(new FormData(e.target).get('n'))); toast(`已建立 ${r.students.length} 個帳號`); await classView(cid, r.students) } catch (err) { toast(err.message, 5000) } finally { busy(false) }
    }
    $('printSlips')?.addEventListener('click', () => window.print())
    $('clsBody').onclick = async (e) => {
      const b = e.target.closest('[data-reset]'); if (!b) return
      if (!confirm(`重設 ${b.dataset.reset} 號的 PIN？舊的 PIN 會失效。`)) return
      try { const r = await api.resetPin(cid, b.dataset.reset); await classView(cid, [r]) } catch (err) { toast(err.message, 5000) }
    }
  }

  // ---------- 教案存檔與派發 ----------
  P.persist = async (L) => {
    if (!me || me.role === 'student') return
    const data = structuredClone(L); delete data.demo; delete data.bank; delete data.dbid
    try {
      const r = await api.saveLesson({ id: L.dbid, title: L.title, tbcl: L.tbcl, data })
      L.dbid = r.id; delete L.demo
      const v = { dbid: r.id, words: L.vocab.map((x) => x.w) }
      P.dbVocab = [...P.dbVocab.filter((x) => x.dbid !== r.id), v]
    } catch (err) { toast('教案沒有存進資料庫：' + err.message, 6000) }
  }
  P.renderOutExtras = () => {
    const L = S.lesson; const t = S.teacher && !S.stuPrev && me && me.role !== 'student'
    $('asgRow').classList.toggle('hide', !t)
    if (!t) return
    const mine = P.asg.filter((a) => L.dbid && a.lesson_id === L.dbid)
    $('asgRow').innerHTML = P.classes.length
      ? `<select class="in" id="asgClass" aria-label="派發給哪個班級">${P.classes.map((c) => `<option value="${c.id}">${esc(c.name)}（${esc(c.code)}）</option>`).join('')}</select><button class="btn sm pri" type="button" id="asgBtn">${ic('send')}派發給學生</button>${mine.length ? `<span class="small">已派發：${mine.map((a) => esc(P.classes.find((c) => c.id === a.class_id)?.name || '')).join('、')}</span>` : ''}`
      : `<span class="small">${ic('info-circle')} 先到「我的課堂」新增班級，才能派發給學生。</span>`
    $('asgBtn')?.addEventListener('click', assign)
  }
  async function assign() {
    const L = S.lesson; const cid = $('asgClass').value; busy(true, '派發中…')
    try {
      if (!L.dbid) await P.persist(L)
      if (!L.dbid) return
      await api.assign(L.dbid, cid)
      P.asg = await api.listAssignments()
      ctx.addHist(L)
      toast('已派發，學生登入後就看得到'); P.renderOutExtras(); $('sampleNote').classList.add('hide')
    } catch (err) { toast(err.message, 5000) } finally { busy(false) }
  }

  // ---------- 全班成果（老師） ----------
  P.renderResults = async () => {
    const L = S.lesson; const box = $('resBody')
    const mine = P.asg.filter((a) => L.dbid && a.lesson_id === L.dbid)
    if (!mine.length) { box.innerHTML = `<p class="hint">這份教案還沒有派發給班級。在上方選班級、按「派發給學生」後，學生的學習單作答會出現在這裡。</p>`; return }
    if (!mine.find((a) => a.id === P.resAid)) P.resAid = mine[0].id
    box.innerHTML = `<p class="hint">${ic('clock-hour-4')} 載入中…</p>`
    let R
    try { R = await api.results(P.resAid) } catch (err) { box.innerHTML = `<p class="hint">${esc(err.message)}</p>`; return }
    const qs = flatQuiz()
    const by = (arr, sid) => arr.filter((x) => x.student_id === sid)
    const first = (x) => (x ? (x.first_correct ?? x.correct) : undefined)
    const cname = (a) => P.classes.find((c) => c.id === a.class_id)?.name || ''
    box.innerHTML = `
    <div class="meta">${mine.map((a) => `<button type="button" class="chip" data-res="${a.id}" aria-pressed="${a.id === P.resAid}">${esc(cname(a))}</button>`).join('')}</div>
    <div class="why" style="border-color:var(--zhu)"><b>練習回饋，非正式成績。</b>對錯由伺服器依教案答案判定（不採用學生端送來的結果），表中以第一次作答計分；學生之後重做只影響練習回饋。學生端看得到題目解析，因此不適合當正式考試成績。</div>
    <div class="unit"><h3 style="margin:0 0 8px;display:flex;gap:8px;align-items:center">${ic('checklist')}學習單作答（第一次作答）</h3>
    <div class="xscroll"><table class="mx"><thead><tr><th>學號</th><th>答對</th>${qs.map((q, i) => `<th title="${esc(q.q)}">${i + 1}</th>`).join('')}<th>自評</th></tr></thead><tbody>
    ${R.students.map((s) => {
      const a = Object.fromEntries(by(R.answers, s.id).map((x) => [x.qkey, x]))
      const right = qs.filter((q) => first(a[q.key])).length
      const cd = Object.keys(a).filter((k) => k.startsWith('cando-')).map((k) => a[k].answer)
      return `<tr><th>${esc(s.student_no)}</th><td><b>${right}</b>／${qs.length}</td>${qs.map((q) => { const x = a[q.key]; const f = first(x); return `<td class="${x ? (f ? 'ok' : f === false ? 'no' : '') : ''}" title="${esc(x ? `第一次：${x.first_answer ?? x.answer}${(x.attempts || 1) > 1 ? `（共 ${x.attempts} 次，最後：${x.answer}）` : ''}` : '')}">${x ? (f ? '○' : f === false ? '×' : '–') : ''}${(x?.attempts || 1) > 1 ? `<sup>${x.attempts}</sup>` : ''}</td>` }).join('')}<td>${cd.length ? `${cd.filter((v) => v === '2').length}/${ctx.S.lesson.cando.length}` : ''}</td></tr>`
    }).join('')}</tbody></table></div>
    <p class="small">○ 答對　× 答錯　右上角數字＝作答次數；把滑鼠移到格子上可看學生的答案。自評＝「我會了」的項目數。題號對應「學習單」分頁的題號。</p></div>`
    if (P.renderRecs) await P.renderRecs(box, R)
  }

  // ---------- 學生：我的課 ----------
  async function studentHome() {
    S.teacher = false; P.aid = null
    only('home'); $('homeList').innerHTML = `<p class="hint">${ic('clock-hour-4')} 載入中…</p>`
    let list = []
    try { list = await api.myAssignments() } catch (err) { $('homeList').innerHTML = `<p class="hint">${esc(err.message)}</p>`; return }
    $('homeList').innerHTML = list.length ? list.map((a) => `<div class="pitem"><span class="pi">${ic('book-2')}</span><div class="grow"><b>${esc(a.lesson.title)}</b><div class="meta" style="margin:2px 0 0"><span class="tag">TBCL 第 ${esc(a.lesson.tbcl)} 級</span></div></div><button class="btn sm pri" type="button" data-opena="${a.id}">開始</button></div>`).join('') : '<p class="hint">老師還沒有派發課程。</p>'
    P.myList = list
  }
  async function openAssignment(aid) {
    const a = (P.myList || []).find((x) => x.id === aid); if (!a) return
    busy(true, '開啟課程…')
    try {
      const [rows, recs] = await Promise.all([api.myAnswers(aid), api.myRecordings(aid).catch(() => [])])
      S.recs = Object.fromEntries(recs.map((r) => [r.item_key, r]))
      P.aid = aid; S.teacher = false; S.stuPrev = false
      S.lesson = a.lesson.data; S.ans = {}; S.cando = {}; S.slide = 0
      const qs = flatQuiz()
      for (const r of rows) {
        if (r.qkey.startsWith('cando-')) { S.cando[+r.qkey.slice(6)] = +r.answer; continue }
        const i = qs.findIndex((q) => q.key === r.qkey); if (i < 0) continue
        const q = qs[i]
        S.ans[i] = { done: true, ok: !!r.correct, pick: r.answer, built: q.type === 'order' ? rebuild(q, r.answer) : [] }
      }
      showOut(); ctx.selTab('slides')
    } catch (err) { toast(err.message, 5000) } finally { busy(false) }
  }
  // 重組題：由答案文字還原學生點選的詞塊順序（只用於重新顯示）
  function rebuild(q, ans) {
    const out = []; let rest = String(ans || '')
    while (rest) { const j = q.chunks.findIndex((c, k) => !out.includes(k) && c && rest.startsWith(c)); if (j < 0) break; out.push(j); rest = rest.slice(q.chunks[j].length) }
    return out
  }
  P.submit = async (i, answer) => {
    const q = S.qs[i]; const a = S.ans[i] || (S.ans[i] = { built: [] })
    a.wait = true; rerenderQ(i)
    try {
      const r = await api.saveAnswer(P.aid, q.key, answer)
      a.ok = !!r.correct; a.done = true; a.pick = answer
    } catch (err) { toast('沒有送出：' + err.message, 5000); if (q.type !== 'order') delete a.pick }
    a.wait = false; rerenderQ(i)
  }
  P.saveCando = (i, v) => { if (P.serverGrades()) api.saveAnswer(P.aid, `cando-${i}`, String(v)).catch(() => {}) }
  P.showHome = () => { if (!me) { loginView(); return true } if (me.role === 'student') studentHome(); else teacherHome(); return true }

  // ---------- 預覽模式：不呼叫 AI，直接用示範教案 ----------
  P.mockGenerate = async (items, sig) => {
    const D = ctx.getDemo(); if (!D) throw { code: 'invalid_json' }
    for (const it of items) { if (sig.aborted) throw { code: 'cancelled' }; it.st = 'done'; await new Promise((r) => setTimeout(r, 120)) }
    const L = structuredClone(D); delete L.demo; L.id = 'L' + Date.now().toString(36); L.at = Date.now()
    S.lesson = L; S.ans = {}; S.cando = {}; S.slide = 0; ctx.addHist(L)
    await P.persist(L)
    $('ov').classList.add('hide'); showOut(); toast('預覽模式：以示範教案代替 AI 生成', 5000)
  }

  // ---------- 檔案送 AI 前先縮圖（手機照片很大） ----------
  P.fileForAI = async (b) => {
    const toB64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob) })
    if (/^image\//.test(b.type)) {
      try {
        const bmp = await createImageBitmap(b); const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height))
        const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
        const out = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85))
        return { type: 'image/jpeg', data: await toB64(out) }
      } catch { /* 無法縮圖時送原檔 */ }
    }
    return { type: b.type || 'application/pdf', data: await toB64(b) }
  }

  // ---------- 正體／簡體 ----------
  const scriptBtn = $('scriptBtn')
  const paintScript = () => { scriptBtn.textContent = isSimp() ? '简' : '繁'; scriptBtn.title = isSimp() ? '目前：簡體（點一下回正體）' : '目前：正體（點一下切換簡體）' }
  paintScript()
  scriptBtn.addEventListener('click', () => {
    // 記住目前所在的課與頁面，重新載入後回到原處
    const out = !$('out').classList.contains('hide')
    if (out && S.lesson) sessionStorage.setItem('hb-resume', JSON.stringify({ a: P.aid || null, l: S.lesson.dbid || null, demo: !P.aid && !S.lesson.dbid, tab: document.querySelector('#tabs [aria-selected=true]')?.dataset.tab, slide: S.slide }))
    toggleScript(); location.reload()
  })
  if (isSimp()) {
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) applyScript(n); else if (n.nodeType === 3 && n.parentElement) applyScript(n.parentElement) })
      .observe(document.body, { childList: true, subtree: true, characterData: false })
    applyScript(document.body)
  }

  P.me = () => me
  return P
}
