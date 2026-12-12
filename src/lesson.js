// 教案呈現：教師簡報、教案流程、學生練習（互動式 HTML）
import { esc, icon } from './ui.js'
import { PEDS, normPed, band, cefr } from './levels.js'
import { seg } from './tbcl.js'

export function normLesson(L) {
  L = structuredClone(L)
  L.peds = (L.peds || []).map(normPed)
  L.text = L.text || { title: '', kind: 'dialogue', lines: [] }
  L.text.lines = L.text.lines || []
  L.vocab = L.vocab || []; L.cx = L.cx || []; L.units = L.units || []; L.culture = L.culture || []
  for (const u of L.units) {
    u.ped = (u.ped || []).map(normPed)
    for (const k of ['steps', 'slides', 'acts', 'quiz']) u[k] = u[k] || []
    for (const s of u.slides) s.ped = (s.ped || []).map(normPed)
    for (const q of u.quiz) q.ped = (q.ped || []).map(normPed)
  }
  return L
}

export const quizList = (L) => L.units.flatMap((u, ui) => u.quiz.map((q, qi) => ({ key: `u${ui}q${qi}`, q, unit: u })))
export const recItems = (L) => [
  ...L.text.lines.map((l, i) => ({ key: `text-${i}`, text: l.zh, py: l.py, tr: l.tr, sp: l.sp })),
  ...L.vocab.map((v, i) => ({ key: `v-${i}`, text: v.w, py: v.py, tr: v.tr })),
]
const pedTags = (arr) => (arr || []).map((p) => PEDS[p] ? `<span class="ped" style="--c:${PEDS[p].color}">${PEDS[p].name}</span>` : '').join('')

// ---------- 教師簡報 ----------
export function deckSlides(L) {
  const out = []
  out.push({ kind: 'cover', title: L.title, prompt: L.summary })
  for (const u of L.units) for (const s of u.slides) out.push({ ...s, unit: u.title })
  for (const c of L.culture) out.push({ kind: 'culture', title: c.title, prompt: c.text, icon: 'building-pagoda', note: '文化內容只在教師簡報中呈現。' })
  if (L.cando?.length) out.push({ kind: 'exit', title: '今天我學會了', items: L.cando, icon: 'checklist' })
  return out
}

export function slideHtml(L, s, showPy) {
  const vocab = new Map(L.vocab.map((v) => [v.w, v]))
  const lines = (s.usetext && !s.lines?.length ? L.text.lines : s.lines || [])
  const body = []
  if (s.kind === 'cover') body.push(`<div class="cover-lv">TBCL 第 ${esc(L.tbcl)} 級・${cefr(L.tbcl)}</div>`)
  if (s.blind) body.push(`<div class="blind">${icon('ear')} 先不看課文，仔細聽</div>`)
  else if (lines.length) body.push(`<div class="s-lines">${lines.map((l) => `<p data-say="${esc(l.zh)}">${l.sp ? `<b>${esc(l.sp)}：</b>` : ''}${esc(l.zh)}${showPy && l.py ? `<small>${esc(l.py)}</small>` : ''}</p>`).join('')}</div>`)
  if (s.words?.length) body.push(`<div class="s-words">${s.words.map((w) => { const v = vocab.get(w) || { w }; return `<button class="wcard" data-say="${esc(w)}">${icon(v.icon || 'cards')}<b>${esc(w)}</b>${showPy && v.py ? `<small>${esc(v.py)}</small>` : ''}</button>` }).join('')}</div>`)
  if (s.form) body.push(`<div class="s-form">${esc(s.form)}</div>`)
  if (s.qs?.length) body.push(`<ol class="s-qs">${s.qs.map((q) => `<li>${esc(q.q)}<details><summary>答案</summary>${esc(q.a)}</details></li>`).join('')}</ol>`)
  if (s.items?.length) body.push(`<ul class="s-items">${s.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`)
  if (s.prompt) body.push(`<p class="s-prompt">${esc(s.prompt)}</p>`)
  return `<div class="slide k-${esc(s.kind)}">
    <div class="s-head">${icon(s.icon || 'presentation')}<span>${esc(s.unit || '')}${s.step ? '・' + esc(s.step) : ''}</span>${pedTags(s.ped)}</div>
    <h2>${esc(s.title)}</h2>${body.join('')}
  </div>`
}

// ---------- 教案流程（教師） ----------
export function planHtml(L) {
  const b = band(L.tbcl)
  return `
  <div class="plan-meta"><span>TBCL 第 ${esc(L.tbcl)} 級（${cefr(L.tbcl)}）</span><span>${esc(L.minutes || '')} 分鐘</span>${pedTags(L.peds)}<span class="band">${b === 'A' ? 'A1–A2：結構練習為主' : 'B1–B2：說明與練習並重'}</span></div>
  ${L.units.map((u) => `
    <section class="unit"><h3>${esc(u.title)} <small>${esc(u.min)} 分鐘・${esc(u.phase || '')}</small>${pedTags(u.ped)}</h3>
    <p class="goal">${icon('target-arrow')} ${esc(u.goal)}</p>
    ${u.steps.map((s) => `<div class="step"><h4>${icon(s.icon)} ${esc(s.name)} <small>${esc(s.min)} 分・${esc(s.mode)}</small></h4>
      <p><b>教師</b>${esc(s.t)}</p>${s.ask?.length ? `<ul class="ask">${s.ask.map((a) => `<li>${esc(a.q)} <span>→ ${esc(a.a)}</span></li>`).join('')}</ul>` : ''}
      <p><b>學生</b>${esc(s.s)}</p>${s.check ? `<p><b>檢核</b>${esc(s.check)}</p>` : ''}</div>`).join('')}
    ${u.acts.map((a) => actHtml(a)).join('')}
    </section>`).join('')}
  ${L.board?.length ? `<section class="unit"><h3>板書</h3><pre class="board">${esc(L.board.join('\n'))}</pre></section>` : ''}
  ${L.errors?.length ? `<section class="unit"><h3>常見偏誤</h3>${L.errors.map((e) => `<p><b>${esc(e.err)}</b><br>${esc(e.fix)}</p>`).join('')}</section>` : ''}
  ${L.diff ? `<section class="unit"><h3>差異化</h3><p><b>進階</b>${esc(L.diff.up)}</p><p><b>支持</b>${esc(L.diff.down)}</p></section>` : ''}
  ${L.rubric?.length ? `<section class="unit"><h3>評量規準</h3><table class="rubric"><tr><th>向度</th><th>優</th><th>中</th><th>待加強</th></tr>${L.rubric.map((r) => `<tr><td>${esc(r.c)}</td>${r.lv.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></section>` : ''}`
}

export function actHtml(a) {
  return `<div class="act"><h4>${icon('users-group')} ${esc(a.name)} <small>${esc(a.group)}・${esc(a.min)} 分</small>${pedTags(a.ped)}</h4>
    <p>${esc(a.goal)}</p><ol>${(a.steps || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${(a.cards || []).length ? `<div class="cards">${a.cards.map((c) => `<div class="card-role"><b>${esc(c.role)}</b><pre>${esc(c.text)}</pre></div>`).join('')}</div>` : ''}
    ${a.output ? `<p class="out">${icon('flag')} 成果：${esc(a.output)}</p>` : ''}</div>`
}

// ---------- 學生練習 ----------
// sc：鷹架狀態 {py, tr, gloss}；ans：{qkey: {answer, correct}}
export function glossLine(L, zh) {
  const words = L.vocab.map((v) => v.w).sort((a, b) => b.length - a.length)
  let html = ''; let i = 0
  while (i < zh.length) {
    const w = words.find((x) => x && zh.startsWith(x, i))
    if (w) { html += `<span class="gw" data-gw="${esc(w)}">${esc(w)}</span>`; i += w.length } else { html += esc(zh[i]); i++ }
  }
  return html
}

export function quizHtml(item, a) {
  const { key, q } = item
  const done = a && a.correct !== undefined && a.correct !== null
  const fb = done ? `<div class="fb ${a.correct ? 'ok' : 'no'}">${a.correct ? icon('circle-check') + ' 答對了！' : icon('info-circle') + ' 正確答案：' + esc(q.ans)}${q.why ? `<small>${esc(q.why)}</small>` : ''}</div>` : ''
  let body = ''
  if (q.type === 'mc' || q.type === 'listen') {
    body = `${q.type === 'listen' ? `<button class="btn ghost" data-say="${esc(q.say || q.q)}">${icon('volume')} 聽</button>` : ''}
      <div class="opts">${(q.opts || []).map((o) => `<button class="opt ${done && o === q.ans ? 'right' : ''} ${done && a.answer === o && !a.correct ? 'wrong' : ''}" data-ans="${esc(key)}" data-v="${esc(o)}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`
  } else if (q.type === 'fill') {
    body = (q.bank || []).length
      ? `<div class="opts">${q.bank.map((o) => `<button class="opt ${done && o === q.ans ? 'right' : ''} ${done && a.answer === o && !a.correct ? 'wrong' : ''}" data-ans="${esc(key)}" data-v="${esc(o)}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`
      : `<div class="fillrow"><input data-fill="${esc(key)}" value="${esc(a?.answer || '')}" ${done ? 'disabled' : ''} placeholder="輸入答案"><button class="btn primary" data-fillgo="${esc(key)}" ${done ? 'disabled' : ''}>確定</button></div>`
  } else if (q.type === 'order') {
    const chunks = [...(q.chunks || [])].sort(() => Math.random() - 0.5)
    body = done ? `<p class="ordered">${esc(a.answer)}</p>` : `<div class="order" data-order="${esc(key)}"><div class="built"></div><div class="opts">${chunks.map((c) => `<button class="opt chunk">${esc(c)}</button>`).join('')}</div><button class="btn primary" data-ordergo="${esc(key)}">確定</button></div>`
  } else if (q.type === 'say') {
    body = `<div class="say-target">${esc(q.ans)}</div><div class="recbox" data-rec="${esc(key)}" data-text="${esc(q.ans)}"></div>`
  }
  return `<div class="q" id="q-${esc(key)}"><div class="q-skill">${esc(q.skill || '')}</div><p class="q-text">${esc(q.q)}</p>${body}${q.type === 'say' ? '' : fb}</div>`
}

export const normAns = (s) => String(s || '').replace(/[\s，。！？、,.!?]/g, '')
