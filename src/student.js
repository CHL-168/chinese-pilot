// 學生端：派發清單 → 練習
import { esc, icon, busy, fmtDate } from './ui.js'
import { cefr } from './levels.js'
import { normLesson } from './lesson.js'
import { renderPractice } from './practice.js'

export async function studentHome(root, api, me) {
  const [list, cls] = await Promise.all([api.myAssignments(), api.myClass().catch(() => null)])
  root.innerHTML = `
  <section class="hero small"><h1>你好，${esc(me.name || me.student_no + ' 號')}！</h1><p>${esc(cls?.name || '')}</p></section>
  <section class="block"><h2>老師派的練習</h2>
  ${list.length ? `<div class="list">${list.map((a) => `<div class="row" data-go="#/s/a/${a.id}"><div class="row-main"><b>${esc(a.lesson.title)}</b><small>TBCL 第 ${esc(a.lesson.tbcl)} 級・${cefr(a.lesson.tbcl)}・${fmtDate(a.created_at)}</small></div><span class="chev">${icon('chevron-right')}</span></div>`).join('')}</div>`
    : '<p class="empty">老師還沒有派發練習。</p>'}
  </section>`
}

export async function studentPractice(root, api, aid) {
  busy(true, '載入練習…')
  try {
    const a = (await api.myAssignments()).find((x) => x.id === aid)
    if (!a) { root.innerHTML = '<p class="empty">找不到這份練習</p>'; return }
    const [answers, recordings] = await Promise.all([api.myAnswers(aid), api.myRecordings(aid)])
    root.innerHTML = `<a class="back" href="#/s">${icon('chevron-left')} 我的練習</a><div id="pr"></div>`
    await renderPractice(root.querySelector('#pr'), normLesson(a.lesson.data), { api, aid, answers, recordings })
  } finally { busy(false) }
}
