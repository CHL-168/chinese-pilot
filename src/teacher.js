// 教師端：首頁（班級、教案）、班級名冊、備課、教案檢視、成績與錄音評量
import { esc, icon, toast, busy, go, $, $$, parseJSON, fileToB64, shrinkImage, fmtDate } from './ui.js'
import { LEVELS, PEDS, CATEGORIES, BAND_RULES, band, cefr } from './levels.js'
import { normLesson, deckSlides, slideHtml, planHtml, quizList, recItems } from './lesson.js'
import { renderPractice } from './practice.js'
import { ocrPrompt, corePrompt, unitPrompt } from './prompts.js'
import { loadTBCL, profile, seg } from './tbcl.js'
import { speak } from './recorder.js'

const lvOptions = (sel) => LEVELS.map((l) => `<option value="${l.v}" ${Number(sel) === l.v ? 'selected' : ''}>${l.label}（${l.cefr}）</option>`).join('')

// ---------- 首頁 ----------
export async function teacherHome(root, api, me = {}) {
  const [classes, lessons, asg] = await Promise.all([api.listClasses(), api.listLessons(), api.listAssignments()])
  root.innerHTML = `
  <section class="hero"><h1>備課，從教材開始。</h1><p>上傳課本照片或 PDF，確認分類，選擇教學法，產生簡報與學生練習。</p>
    <button class="btn primary big" data-go="#/t/prep">${icon('sparkles')} 開始備課</button></section>
  <section class="block"><h2>我的教案</h2>
    ${lessons.length ? `<div class="list">${lessons.map((l) => {
      const as = asg.filter((a) => a.lesson_id === l.id)
      return `<div class="row"><div class="row-main" data-go="#/t/l/${l.id}"><b>${esc(l.title)}</b><small>TBCL 第 ${esc(l.tbcl)} 級・${fmtDate(l.updated_at)}</small></div>
        <div class="row-act">${as.map((a) => { const c = classes.find((x) => x.id === a.class_id); return c ? `<button class="chip" data-go="#/t/r/${a.id}">${icon('chart-dots')} ${esc(c.name)} 成果</button>` : '' }).join('')}
        <button class="btn ghost" data-go="#/t/l/${l.id}">開啟</button></div></div>`
    }).join('')}</div>` : '<p class="empty">還沒有教案。按「開始備課」建立第一份。</p>'}
  </section>
  <section class="block"><h2>我的班級</h2>
    <div class="list">${classes.map((c) => `<div class="row" data-go="#/t/c/${c.id}"><div class="row-main"><b>${esc(c.name)}</b><small>班級代碼 <code>${esc(c.code)}</code>・TBCL 第 ${c.tbcl} 級（${cefr(c.tbcl)}）</small></div><span class="chev">${icon('chevron-right')}</span></div>`).join('')}</div>
    <form class="inline-form" id="newClass"><input name="name" placeholder="班級名稱，例如：華語一 A" required><select name="tbcl">${lvOptions(2)}</select><button class="btn">${icon('plus')} 新增班級</button></form>
  </section>
  ${me.isAdmin ? `<section class="block admin"><h2>${icon('shield-lock')} 管理員：建立體驗教師帳號</h2>
    <p class="hint">只有資料庫角色為管理員的帳號看得到這一區。密碼只顯示這一次，請立即抄下或列印。</p>
    <form class="inline-form" id="newTeachers"><input type="number" name="n" min="1" max="30" value="10"><button class="btn">${icon('users-plus')} 建立教師帳號</button></form>
    <div id="teacherOut"></div></section>` : ''}`
  $('#newTeachers')?.addEventListener('submit', async (e) => {
    e.preventDefault(); busy(true, '建立教師帳號…')
    try {
      const r = await api.createTeachers(Number(new FormData(e.target).get('n')))
      $('#teacherOut').innerHTML = `<table class="tbl"><tr><th>帳號</th><th>密碼</th></tr>${r.teachers.map((t) => `<tr><td>${esc(t.email)}</td><td>${t.password ? `<b class="pin">${esc(t.password)}</b>` : esc(t.error || '建立失敗')}</td></tr>`).join('')}</table>`
    } catch (err) { toast(err.message, 'err') } finally { busy(false) }
  })
  $('#newClass').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target)
    try { const c = await api.createClass(f.get('name'), f.get('tbcl')); go(`#/t/c/${c.id}`) } catch (err) { toast(err.message, 'err') }
  }
}

// ---------- 班級名冊 ----------
export async function classView(root, api, cid) {
  const c = (await api.listClasses()).find((x) => x.id === cid)
  if (!c) { root.innerHTML = '<p class="empty">找不到班級</p>'; return }
  const draw = async (fresh = []) => {
    const st = await api.listStudents(cid)
    const pin = Object.fromEntries(fresh.map((x) => [x.no, x.pin]))
    root.innerHTML = `
    <a class="back" href="#/t">${icon('chevron-left')} 首頁</a>
    <h1>${esc(c.name)}</h1>
    <div class="codebox"><span>學生登入用班級代碼</span><b>${esc(c.code)}</b><small>TBCL 第 ${c.tbcl} 級（${cefr(c.tbcl)}）</small></div>
    <section class="block"><h2>學生 <small>${st.length} 人</small></h2>
      <p class="hint">${icon('lock')} 為了安全，PIN 只在建立或重設時顯示一次。請當場抄寫或列印發給學生。</p>
      <table class="tbl"><tr><th>學號</th><th>名稱</th><th>PIN</th><th></th></tr>
      ${st.map((s) => `<tr><td>${esc(s.student_no)}</td><td>${esc(s.display_name)}</td><td>${pin[s.student_no] ? `<b class="pin">${pin[s.student_no]}</b>` : '••••'}</td><td><button class="btn ghost sm" data-reset="${esc(s.student_no)}">重設 PIN</button></td></tr>`).join('')}</table>
      <form class="inline-form" id="addSt"><input type="number" name="n" min="1" max="40" value="5"><button class="btn">${icon('user-plus')} 新增學生帳號</button>
      ${fresh.length ? `<button type="button" class="btn ghost" id="printSlips">${icon('printer')} 列印登入小卡</button>` : ''}</form>
    </section>
    <div id="slips" class="slips">${fresh.map((x) => `<div class="slip"><b>華語備課通</b><span>班級代碼 ${esc(c.code)}</span><span>學號 ${esc(x.no)}</span><span>PIN ${esc(x.pin)}</span></div>`).join('')}</div>`
    $('#addSt').onsubmit = async (e) => {
      e.preventDefault(); busy(true, '建立學生帳號…')
      try { const r = await api.addStudents(cid, Number(new FormData(e.target).get('n'))); await draw(r.students); toast(`已建立 ${r.students.length} 個帳號`) } catch (err) { toast(err.message, 'err') } finally { busy(false) }
    }
    $('#printSlips')?.addEventListener('click', () => window.print())
    for (const b of $$('[data-reset]')) b.onclick = async () => {
      if (!confirm(`重設 ${b.dataset.reset} 號的 PIN？舊的 PIN 會失效。`)) return
      try { const r = await api.resetPin(cid, b.dataset.reset); await draw([r]) } catch (err) { toast(err.message, 'err') }
    }
  }
  await draw()
}

// ---------- 備課 ----------
const prep = { files: [], cats: null, opt: { tbcl: 2, lang: 'en', min: 50, peds: ['tblt', 'alm'] } }

const catToText = (k, arr) => (arr || []).map((x) => {
  if (k === 'vocab') return [x.w, x.py, x.pos, x.tr].map((v) => v || '').join('｜')
  if (k === 'grammar') return [x.name, x.ex].map((v) => v || '').join('｜')
  if (k === 'dialogue') return x.sp ? `${x.sp}：${x.zh}` : x.zh
  return typeof x === 'string' ? x : JSON.stringify(x)
}).join('\n')
const textToCat = (k, s) => s.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
  if (k === 'vocab') { const [w, py, pos, tr] = l.split(/[｜|]/); return { w: w?.trim(), py: py?.trim() || '', pos: pos?.trim() || '', tr: tr?.trim() || '' } }
  if (k === 'grammar') { const [name, ex] = l.split(/[｜|]/); return { name: name?.trim(), ex: ex?.trim() || '' } }
  if (k === 'dialogue') { const m = l.match(/^(.{1,6})[：:](.+)$/); return m ? { sp: m[1], zh: m[2].trim() } : { sp: '', zh: l } }
  return l
})

export async function prepView(root, api) {
  await loadTBCL()
  const o = prep.opt
  const step = prep.cats ? 2 : 1
  root.innerHTML = `
  <a class="back" href="#/t">${icon('chevron-left')} 首頁</a>
  <h1>備課</h1>
  <ol class="stepper"><li class="${step >= 1 ? 'on' : ''}">上傳教材</li><li class="${step >= 2 ? 'on' : ''}">確認分類</li><li>選擇教學法並產生</li></ol>
  <section class="block">
    <h2>${icon('upload')} 1．上傳教材</h2>
    <label class="drop"><input type="file" id="files" accept="image/*,application/pdf" multiple capture="environment" hidden>
      ${icon('camera')}<b>拍照或選擇檔案</b><small>照片或 PDF，最多 12 個檔案。請只使用有授權的教材。</small></label>
    <div class="filelist">${prep.files.map((f, i) => `<span class="chip">${icon(f.type.startsWith('image') ? 'photo' : 'file-type-pdf')} ${esc(f.name)} <button data-rmf="${i}" aria-label="移除">×</button></span>`).join('')}</div>
    <div class="row-act"><button class="btn primary" id="ocr" ${prep.files.length ? '' : 'disabled'}>${icon('scan')} 辨識並分類</button>
    <button class="btn ghost" id="sample">${icon('book')} 使用示範教材</button></div>
  </section>
  ${prep.cats ? `<section class="block"><h2>${icon('list-check')} 2．確認六大分類</h2>
    <p class="hint">每行一筆，可以直接修改。生詞格式：詞｜拼音｜詞性｜翻譯；句型格式：句型｜例句；對話格式：說話者：句子。</p>
    <label class="field">課名<input id="ctitle" value="${esc(prep.cats.title || '')}"></label>
    <div class="cats">${CATEGORIES.map((c) => `<label class="cat"><span>${icon(c.icon.replace('ti-', ''))} ${c.name}${c.k === 'culture' ? '<small>只放在教師簡報</small>' : ''}</span><textarea data-cat="${c.k}" rows="${c.k === 'vocab' || c.k === 'dialogue' ? 8 : 4}">${esc(catToText(c.k, prep.cats[c.k]))}</textarea></label>`).join('')}</div>
    <div id="tbclCheck"></div>
  </section>
  <section class="block"><h2>${icon('adjustments')} 3．教學設定</h2>
    <div class="form-grid">
      <label class="field">學生程度<select id="otbcl">${lvOptions(o.tbcl)}</select></label>
      <label class="field">輔助語言<select id="olang">${[['en', '英語'], ['vi', '越南語'], ['ja', '日語'], ['ko', '韓語'], ['th', '泰語'], ['id', '印尼語']].map(([v, n]) => `<option value="${v}" ${o.lang === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field">課堂時間<select id="omin">${[45, 50, 90, 100].map((m) => `<option ${o.min === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    </div>
    <p class="band-rule" id="bandRule">${esc(BAND_RULES[band(o.tbcl)])}</p>
    <div class="peds">${Object.entries(PEDS).map(([k, p]) => `<label class="pedcard" style="--c:${p.color}"><input type="checkbox" value="${k}" ${o.peds.includes(k) ? 'checked' : ''}><b>${p.name} <small>${p.en}</small></b><span>${p.flow}</span><em>${p.rule}</em></label>`).join('')}</div>
    <button class="btn primary big" id="gen">${icon('sparkles')} 產生簡報與學生練習</button>
    <p class="hint">${api.mode === 'mock' ? '假資料模式：會直接產生示範教案「週末去市集」。' : '大約需要 1–2 分鐘。'}</p>
  </section>` : ''}`

  const sync = () => {
    if (!prep.cats) return
    prep.cats.title = $('#ctitle').value
    for (const t of $$('[data-cat]')) prep.cats[t.dataset.cat] = textToCat(t.dataset.cat, t.value)
    o.tbcl = Number($('#otbcl').value); o.lang = $('#olang').value; o.min = Number($('#omin').value)
    o.peds = $$('.peds input:checked').map((x) => x.value)
  }
  const checkTBCL = () => {
    const box = $('#tbclCheck'); if (!box) return
    const lv = Number($('#otbcl').value)
    const words = textToCat('vocab', $('[data-cat="vocab"]').value)
    const rows = words.map((v) => ({ w: v.w, lv: seg(v.w).length === 1 ? seg(v.w)[0].lv : 0 }))
    const above = rows.filter((r) => r.lv > lv); const none = rows.filter((r) => !r.lv)
    const dia = profile($('[data-cat="dialogue"]').value, lv)
    box.innerHTML = `<div class="tbcl-check"><h3>${icon('chart-histogram')} TBCL 對照</h3>
      <p>生詞 ${rows.length} 個：${[1, 2, 3, 4, 5, 6, 7].map((n) => { const k = rows.filter((r) => r.lv === n).length; return k ? `<span class="lvb l${n}">${n} 級 ${k}</span>` : '' }).join('')}${none.length ? `<span class="lvb l0">未收錄 ${none.length}</span>` : ''}</p>
      ${above.length ? `<p>高於班級程度：${above.map((r) => `${esc(r.w)}<sup>${r.lv}</sup>`).join('、')}</p>` : ''}
      ${none.length ? `<p>TBCL 未收錄（教材特有或同形詞）：${none.map((r) => esc(r.w)).join('、')}</p>` : ''}
      ${dia.above.length ? `<p>課文中超出程度且不在生詞表的詞：${dia.above.filter((w) => !words.some((v) => v.w === w)).slice(0, 30).map(esc).join('、') || '無'}</p>` : ''}</div>`
  }
  checkTBCL()
  root.oninput = (e) => { if (e.target.matches('[data-cat], #otbcl')) { checkTBCL(); if (e.target.id === 'otbcl') $('#bandRule').textContent = BAND_RULES[band(e.target.value)] } }
  root.onchange = root.oninput

  $('#files').onchange = async (e) => {
    for (const f of e.target.files) {
      if (prep.files.length >= 12) break
      if (f.type.startsWith('image/')) prep.files.push(await shrinkImage(f))
      else if (f.type === 'application/pdf') {
        if (f.size > 20e6) { toast(`${f.name} 超過 20MB`, 'err'); continue }
        prep.files.push({ name: f.name, type: f.type, data: await fileToB64(f) })
      }
    }
    sync(); prepView(root, api)
  }
  for (const b of $$('[data-rmf]')) b.onclick = (e) => { e.preventDefault(); prep.files.splice(Number(b.dataset.rmf), 1); sync(); prepView(root, api) }
  $('#ocr').onclick = async () => {
    busy(true, '辨識教材並分類…')
    try { prep.cats = parseJSON(await api.ai('ocr', ocrPrompt(), prep.files)); prepView(root, api) } catch (err) { toast(err.message, 'err') } finally { busy(false) }
  }
  $('#sample').onclick = async () => {
    busy(true, '載入示範教材…')
    try { prep.cats = parseJSON(await (api.mode === 'mock' ? api.ai('ocr') : (await import('./api/mock.js')).createMockApi().then((m) => m.ai('ocr')))); prepView(root, api) } finally { busy(false) }
  }
  $('#gen')?.addEventListener('click', async () => {
    sync()
    if (!o.peds.length) return toast('請至少選一種教學法', 'err')
    try {
      const L = await generate(api, prep.cats, o)
      const saved = await api.saveLesson({ title: L.title, tbcl: o.tbcl, data: L })
      prep.files = []; prep.cats = null
      go(`#/t/l/${saved.id}`)
    } catch (err) { toast(err.message, 'err') } finally { busy(false) }
  })
}

async function generate(api, cats, o) {
  if (api.mode === 'mock') {
    busy(true, '產生教案（示範）…')
    const L = parseJSON(await api.ai('lesson'))
    return { ...L, tbcl: String(o.tbcl), minutes: o.min, lang: o.lang, peds: o.peds }
  }
  busy(true, '1／2 設計教案核心…')
  const core = parseJSON(await api.ai('lesson', corePrompt(cats, o)))
  core.units = (core.units || []).slice(0, 8)
  let done = 0
  busy(true, `2／2 設計教學單元（0／${core.units.length}）…`)
  const units = await Promise.all(core.units.map(async (u) => {
    u.ped = (u.ped || [o.peds[0]]).filter((p) => PEDS[p])
    try {
      const r = parseJSON(await api.ai('unit', unitPrompt(core, u, o)))
      return { ...u, ...r, state: 'ok' }
    } catch (e) { return { ...u, steps: [], slides: [], acts: [], quiz: [], state: 'error', err: e.message } } finally {
      busy(true, `2／2 設計教學單元（${++done}／${core.units.length}）…`)
    }
  }))
  return { ...core, units, tbcl: String(o.tbcl), minutes: o.min, lang: o.lang, peds: o.peds, src: cats, created: new Date().toISOString() }
}

// ---------- 教案檢視 ----------
export async function lessonView(root, api, id, tab = 'slides') {
  const row = await api.getLesson(id)
  const L = normLesson(row.data)
  const [classes, asg] = await Promise.all([api.listClasses(), api.listAssignments()])
  const mine = asg.filter((a) => a.lesson_id === id)
  const slides = deckSlides(L)
  let si = 0; let showPy = band(L.tbcl) === 'A'
  const TABS = [['slides', '教師簡報', 'presentation'], ['plan', '教案流程', 'list-details'], ['student', '學生預覽', 'device-mobile'], ['tbcl', 'TBCL 分析', 'chart-histogram']]
  root.innerHTML = `
  <a class="back" href="#/t">${icon('chevron-left')} 首頁</a>
  <div class="lesson-title"><div><small>TBCL 第 ${esc(L.tbcl)} 級・${cefr(L.tbcl)}${L.demo ? '・示範教案' : ''}</small><h1>${esc(L.title)}</h1><p>${esc(L.summary || '')}</p></div></div>
  <section class="assign">
    <select id="aclass">${classes.map((c) => `<option value="${c.id}">${esc(c.name)}（${esc(c.code)}）</option>`).join('')}</select>
    <button class="btn primary" id="doAssign" ${classes.length ? '' : 'disabled'}>${icon('send')} 派發給學生</button>
    ${mine.map((a) => { const c = classes.find((x) => x.id === a.class_id); return c ? `<button class="chip" data-go="#/t/r/${a.id}">${icon('chart-dots')} ${esc(c.name)} 成果</button>` : '' }).join('')}
    <button class="btn ghost" id="dl">${icon('download')} 下載 JSON</button>
    <button class="btn ghost danger" id="del">${icon('trash')}</button>
  </section>
  <nav class="tabs">${TABS.map(([k, n, i]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${icon(i)} ${n}</button>`).join('')}</nav>
  <div id="tabBody"></div>`

  const body = $('#tabBody')
  const drawSlide = () => {
    const s = slides[si]
    body.innerHTML = `<div class="deck">${slideHtml(L, s, showPy)}
      <div class="deck-bar"><button class="btn ghost" data-sl="-1">${icon('chevron-left')}</button><span>${si + 1}／${slides.length}</span><button class="btn ghost" data-sl="1">${icon('chevron-right')}</button>
      <button class="chip ${showPy ? 'on' : ''}" id="dpy">拼音</button><button class="chip" id="dfs">${icon('maximize')} 全螢幕</button></div>
      ${s.note || s.why ? `<details class="notes" open><summary>教師提示</summary>${s.note ? `<p>${esc(s.note)}</p>` : ''}${s.why ? `<p class="why">${icon('school')} ${esc(s.why)}</p>` : ''}</details>` : ''}</div>`
  }
  const drawTab = (t) => {
    tab = t; $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t))
    if (t === 'slides') drawSlide()
    else if (t === 'plan') body.innerHTML = `<div class="plan">${planHtml(L)}</div>`
    else if (t === 'student') { body.innerHTML = '<div class="phone"><div id="pv"></div></div>'; renderPractice($('#pv'), L, { api, preview: true }) }
    else if (t === 'tbcl') drawTBCL()
  }
  const drawTBCL = async () => {
    await loadTBCL()
    const lv = Number(L.tbcl) || 2
    const vrows = L.vocab.map((v) => { const s = seg(v.w); return { ...v, lv: s.length === 1 ? s[0].lv : 0 } })
    const text = L.text.lines.map((l) => l.zh).join('')
    const all = seg(text).filter((x) => x.lv >= 0)
    const dist = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => all.filter((x) => x.lv === n).length)
    const qn = quizList(L).length
    body.innerHTML = `<div class="plan">
      <section class="unit"><h3>課文用詞等級分布 <small>共 ${all.length} 個詞次</small></h3>
      <div class="bars">${dist.map((k, n) => k ? `<div class="bar"><span style="width:${Math.round(k / all.length * 100)}%" class="l${n}"></span><em>${n ? n + ' 級' : '未收錄'}</em><b>${k}</b></div>` : '').join('')}</div></section>
      <section class="unit"><h3>生詞 <small>${vrows.length} 個</small></h3><div class="vtags">${vrows.map((v) => `<span class="vt ${v.lv > lv ? 'hi' : ''}">${esc(v.w)}<sup>${v.lv || '–'}</sup></span>`).join('')}</div></section>
      <section class="unit"><h3>TBCL 補充詞 <small>AI 語意聯想 × 級別篩選</small></h3><div class="vtags">${(L.bank || []).map((w) => `<span class="vt">${esc(w)}<sup>${seg(w)[0]?.lv || '–'}</sup></span>`).join('')}</div></section>
      <section class="unit"><h3>句型與 TBCL 語法點</h3>${L.cx.map((c) => `<p><b>${esc(c.form)}</b> ← ${esc(c.gp || '')}</p>`).join('')}</section>
      <section class="unit"><h3>練習</h3><p>題目 ${qn} 題；錄音項目 ${recItems(L).length} 個（課文 ${L.text.lines.length} 句、生詞 ${L.vocab.length} 個）。</p></section></div>`
  }
  root.onclick = (e) => {
    const t = e.target.closest('[data-tab],[data-sl],#dpy,#dfs,[data-say]'); if (!t) return
    if (t.dataset.tab) drawTab(t.dataset.tab)
    else if (t.dataset.sl) { si = Math.max(0, Math.min(slides.length - 1, si + Number(t.dataset.sl))); drawSlide() }
    else if (t.id === 'dpy') { showPy = !showPy; drawSlide() }
    else if (t.id === 'dfs') $('.deck .slide')?.requestFullscreen?.()
    else if (t.dataset.say && tab === 'slides') speak(t.dataset.say)
  }
  $('#doAssign').onclick = async () => {
    try { const a = await api.assign(id, $('#aclass').value); toast('已派發，學生登入後就看得到'); go(`#/t/l/${id}`); void a } catch (err) { toast(err.message, 'err') }
  }
  $('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(L, null, 2)], { type: 'application/json' })); a.download = `${L.title}.json`; a.click() }
  $('#del').onclick = async () => { if (confirm('刪除這份教案？學生的作答與錄音也會一併刪除。')) { await api.deleteLesson(id); go('#/t') } }
  drawTab(tab)
}

// ---------- 成果與評量 ----------
export async function resultsView(root, api, aid) {
  busy(true, '讀取成果…')
  let R, L, cls
  try {
    const asg = (await api.listAssignments()).find((a) => a.id === aid)
    ;[R, L, cls] = await Promise.all([api.results(aid), api.getLesson(asg.lesson_id).then((x) => normLesson(x.data)), api.listClasses().then((cs) => cs.find((c) => c.id === asg.class_id))])
  } finally { busy(false) }
  const qs = quizList(L)
  const by = (arr, sid) => arr.filter((x) => x.student_id === sid)
  root.innerHTML = `
  <a class="back" href="#/t">${icon('chevron-left')} 首頁</a>
  <h1>${esc(L.title)} <small>${esc(cls?.name || '')}</small></h1>
  <div class="notice">${icon('info-circle')} <b>練習回饋，非正式成績。</b>對錯由伺服器依教案答案判定（不採用學生端送來的結果），表中以<b>第一次作答</b>計分；學生之後改答只影響練習回饋。學生端可以看到題目答案，因此不適合作為正式考試成績。</div>
  <section class="block"><h2>作答總覽 <small>練習成績（第一次作答）</small></h2>
    <div class="scroll-x"><table class="tbl matrix"><tr><th>學號</th><th>答對</th>${qs.map((q, i) => `<th title="${esc(q.q.q)}">${i + 1}</th>`).join('')}<th>錄音</th><th>鷹架</th></tr>
    ${R.students.map((s) => {
      const a = Object.fromEntries(by(R.answers, s.id).map((x) => [x.qkey, x]))
      const first = (x) => (x ? (x.first_correct ?? x.correct) : undefined)
      const right = qs.filter((q) => first(a[q.key])).length
      return `<tr><td>${esc(s.student_no)}</td><td><b>${right}</b>／${qs.length}</td>${qs.map((q) => { const x = a[q.key]; const f = first(x); return `<td class="${x ? (f ? 'ok' : f === false ? 'no' : '') : ''}" title="${esc(x ? `第一次：${x.first_answer ?? x.answer}${(x.attempts || 1) > 1 ? `（共 ${x.attempts} 次，最後：${x.answer}）` : ''}` : '')}">${x ? (f ? '○' : f === false ? '×' : '–') : ''}${(x?.attempts || 1) > 1 ? `<sup>${x.attempts}</sup>` : ''}</td>` }).join('')}<td>${by(R.recordings, s.id).length}</td><td>${by(R.scaffold, s.id).length}</td></tr>`
    }).join('')}</table></div>
    <p class="hint">○ 答對　× 答錯　– 不自動評分（以第一次作答為準；右上角數字＝作答次數；滑鼠移到格子上可看學生答案）。鷹架＝學生開關拼音、翻譯、查生詞的次數。</p>
  </section>
  <section class="block"><h2>錄音評量 <small>${R.recordings.length} 筆</small></h2>
    ${R.students.map((s) => { const recs = by(R.recordings, s.id); return recs.length ? `<h3>${esc(s.student_no)} 號</h3>${recs.map((r) => `
      <div class="recrow" data-rid="${r.id}"><div class="rec-text">${esc(r.item_text)}<small>${r.duration ? r.duration + ' 秒・' : ''}${fmtDate(r.created_at)}</small></div>
      <audio controls preload="none" data-path="${esc(r.path)}"></audio>${r.path ? '' : '<small class="hint">（示範資料，沒有音檔）</small>'}
      <div class="scoring">${[['tone', '聲調'], ['fluency', '流暢']].map(([k, n]) => `<label>${n}<select data-sk="${k}">${['', 1, 2, 3, 4, 5].map((v) => `<option ${r.score?.[k] == v && v !== '' ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`).join('')}
      <input data-fbk placeholder="給學生的回饋" value="${esc(r.feedback || '')}"><button class="btn sm" data-save>${r.scored_at ? '更新' : '儲存'}</button></div></div>`).join('')}` : '' }).join('') || '<p class="empty">還沒有學生上傳錄音。</p>'}
  </section>`
  for (const au of $$('audio[data-path]', root)) if (au.dataset.path) api.audioUrl(au.dataset.path).then((u) => { au.src = u })
  root.onclick = async (e) => {
    const b = e.target.closest('[data-save]'); if (!b) return
    const row = b.closest('.recrow')
    const score = Object.fromEntries($$('[data-sk]', row).map((s) => [s.dataset.sk, s.value ? Number(s.value) : null]))
    try { await api.scoreRecording(row.dataset.rid, score, $('[data-fbk]', row).value); b.textContent = '已儲存 ✓' } catch (err) { toast(err.message, 'err') }
  }
}
