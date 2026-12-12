import '@tabler/icons-webfont/dist/tabler-icons.min.css'
import './style.css'
import { loadApi } from './api/index.js'
import { esc, icon, toast, busy, go, $ } from './ui.js'
import { teacherHome, classView, prepView, lessonView, resultsView } from './teacher.js'
import { studentHome, studentPractice } from './student.js'
import { clearScaffoldBar, applyScript, toggleScript, isSimp } from './scaffold.js'
import { releaseMic } from './recorder.js'

let api; let me = null
const app = $('#app')

function header() {
  $('#who').innerHTML = me
    ? `<span class="who-name">${esc(me.role === 'student' ? `${me.student_no} 號` : me.name + (me.isAdmin ? '（管理員）' : ''))}</span><button class="btn ghost sm" id="logout" aria-label="登出" title="登出">${icon('logout')}<span class="lbl"> 登出</span></button>`
    : ''
  $('#logout')?.addEventListener('click', async () => { await api.signOut(); me = null; go('#/login') })
  $('#script').textContent = isSimp() ? '简' : '繁'
  $('#mode').hidden = api.mode !== 'mock'
}

function loginView() {
  const tab = sessionStorage.getItem('hbp-login') || 'student'
  app.innerHTML = `
  <section class="login">
    <h1>華語備課通</h1><p class="sub">從教材到課堂練習，一次完成。</p>
    <nav class="seg two"><button class="${tab === 'student' ? 'on' : ''}" data-lt="student">${icon('school')}<span>我是學生</span></button><button class="${tab === 'teacher' ? 'on' : ''}" data-lt="teacher">${icon('chalkboard')}<span>我是老師</span></button></nav>
    ${tab === 'student' ? `<form id="lf" class="card-form" autocomplete="off">
      <label class="field">班級代碼<input name="code" required maxlength="6" autocapitalize="characters" placeholder="例如 DEMO01"></label>
      <label class="field">學號<input name="no" required inputmode="numeric" maxlength="2" placeholder="例如 01"></label>
      <label class="field">PIN<input name="pin" required inputmode="numeric" maxlength="4" type="password" placeholder="4 位數字"></label>
      <button class="btn primary big">進入練習</button></form>`
    : `<form id="lf" class="card-form">
      <label class="field">Email<input name="email" type="email" required autocomplete="username"></label>
      <label class="field">密碼<input name="pass" type="password" required autocomplete="current-password"></label>
      <button class="btn primary big">登入</button></form>`}
    ${api.mode === 'mock' ? `<div class="demo-hint">${icon('info-circle')} 假資料模式：學生 DEMO01／01／1111；老師 demo@pilot.test／demo1234 <button class="btn ghost sm" id="resetDemo">重設假資料</button></div>` : ''}
  </section>`
  app.onclick = (e) => { const b = e.target.closest('[data-lt]'); if (b) { sessionStorage.setItem('hbp-login', b.dataset.lt); loginView() } }
  $('#resetDemo')?.addEventListener('click', async () => { await api.resetDemo(); location.reload() })
  $('#lf').onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target); busy(true, '登入中…')
    try {
      me = tab === 'student' ? await api.signInStudent(f.get('code'), f.get('no'), f.get('pin')) : await api.signInTeacher(f.get('email'), f.get('pass'))
      go(me.role === 'student' ? '#/s' : '#/t')
    } catch (err) { toast(err.message, 'err') } finally { busy(false) }
  }
}

async function route() {
  releaseMic(); clearScaffoldBar(); app.onclick = null; app.oninput = null; app.onchange = null
  const parts = location.hash.replace(/^#\/?/, '').split('/')
  header()
  if (!me) { if (parts[0] !== 'login') return go('#/login'); return loginView() }
  if (parts[0] === 'login') return go(me.role === 'student' ? '#/s' : '#/t')
  if (me.role === 'student' && parts[0] !== 's') return go('#/s')
  if (me.role !== 'student' && parts[0] !== 't') return go('#/t')
  app.innerHTML = '<div class="loading">' + icon('loader-2 spin') + '</div>'
  try {
    const [, view, id] = parts
    if (me.role === 'student') return view === 'a' ? await studentPractice(app, api, id) : await studentHome(app, api, me)
    if (view === 'c') return await classView(app, api, id)
    if (view === 'prep') return await prepView(app, api)
    if (view === 'l') return await lessonView(app, api, id)
    if (view === 'r') return await resultsView(app, api, id)
    return await teacherHome(app, api, me)
  } catch (err) {
    app.innerHTML = `<p class="empty">${esc(err.message)}</p>`
    if (/登入/.test(err.message)) { me = null; go('#/login') }
  }
}

document.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g && !e.target.closest('button:not([data-go]),a,input,select,audio')) go(g.dataset.go) })
$('#script').onclick = () => { toggleScript(); location.reload() }
new MutationObserver((ms) => { if (isSimp()) for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) applyScript(n.nodeType === 1 ? n : n.parentElement) }).observe(document.body, { childList: true, subtree: true })
window.addEventListener('hashchange', route)
// 頂部列在手機上可能換行：把實際高度交給 CSS，讓下方的黏性分頁列不會被蓋住
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--top-h', Math.ceil(e.target.getBoundingClientRect().height) + 'px')).observe($('.top'))

;(async () => {
  api = await loadApi()
  try { me = await api.session() } catch { me = null }
  await route()
  applyScript(document.body)
})()
