// 學生練習頁（學生端與教師「學生預覽」共用）
import { esc, icon, toast, $, $$ } from './ui.js'
import { SCAFFOLD, band, cefr } from './levels.js'
import { quizList, recItems, quizHtml, glossLine, normAns } from './lesson.js'
import { mountRecorder, speak } from './recorder.js'
import { setScaffoldBar } from './scaffold.js'

// ctx: { api, aid, preview, answers:[], recordings:[] }
export async function renderPractice(root, L, ctx) {
  const b = band(L.tbcl)
  const rule = SCAFFOLD[b]
  const sc = { py: rule.py.on, tr: rule.tr.on, gloss: rule.gloss.on, slow: rule.slow.on }
  const ans = Object.fromEntries((ctx.answers || []).map((r) => [r.qkey, r]))
  const recs = Object.fromEntries((ctx.recordings || []).map((r) => [r.item_key, r]))
  const qs = quizList(L)
  const items = recItems(L)
  const vmap = new Map(L.vocab.map((v) => [v.w, v]))
  let sec = 'vocab'
  let heard = false

  const log = (kind) => !ctx.preview && ctx.api.logScaffold(ctx.aid, kind)
  setScaffoldBar({ rule, sc, onChange: (k, v) => { sc[k] = v; log(`${k}:${v ? 'on' : 'off'}`); draw() } })

  const SECS = [
    { k: 'vocab', name: '生詞', icon: 'cards' },
    { k: 'text', name: '課文', icon: 'messages' },
    { k: 'cx', name: '句型', icon: 'puzzle' },
    { k: 'quiz', name: '練習', icon: 'pencil' },
    { k: 'me', name: '我學會了', icon: 'checklist' },
  ]

  const py = (s) => (sc.py && s ? `<small class="py">${esc(s)}</small>` : '')
  const tr = (s, wordLevel = false) => (s && (sc.tr || (wordLevel && b === 'B2' && sc.gloss)) && (rule.tr.allow || wordLevel) ? `<small class="tr">${esc(s)}</small>` : '')
  const recBox = (it) => `<div class="recbox" data-rec="${esc(it.key)}" data-text="${esc(it.text)}"></div>`

  const views = {
    vocab: () => `<p class="lead">點生詞卡聽發音，再錄下你的聲音。</p>
      <div class="vgrid">${L.vocab.map((v, i) => `<div class="vcard">
        <button class="vword" data-say="${esc(v.w)}">${icon(v.icon || 'volume')}<b>${esc(v.w)}</b>${py(v.py)}${tr(v.tr, true)}</button>
        ${v.ex ? `<p class="vex" data-say="${esc(v.ex)}">${icon('volume')} ${esc(v.ex)}${py(v.expy)}</p>` : ''}
        ${recBox(items.find((x) => x.key === `v-${i}`))}</div>`).join('')}</div>`,
    text: () => `<h3>${esc(L.text.title)}</h3>
      <div class="listen-steps">
        <button class="btn ${heard ? 'ghost' : 'primary'}" data-listen="all">${icon('ear')} ${heard ? '再聽一次' : '第一步：先聽，不看課文'}</button>
        ${heard ? '' : `<button class="btn ghost" data-show="1">直接看課文</button>`}
      </div>
      ${heard ? `<p class="lead">第二步：看著課文聽，跟著念，再錄音。${sc.gloss ? '點畫底線的詞可以查生詞。' : ''}</p>
      <div class="tlines">${L.text.lines.map((l, i) => `<div class="tline">
        <p class="zh" data-say="${esc(l.zh)}">${l.sp ? `<b>${esc(l.sp)}</b>` : ''}<span>${sc.gloss ? glossLine(L, l.zh) : esc(l.zh)}</span></p>
        ${py(l.py)}${tr(l.tr)}${recBox(items.find((x) => x.key === `text-${i}`))}</div>`).join('')}</div>` : ''}`,
    cx: () => L.cx.map((c) => `<div class="cxcard"><h3>${esc(c.form)}</h3>
      ${b === 'A' ? '' : `<p class="lead">${esc(c.meaning)}</p>`}
      ${c.ex.map((e) => `<p class="cx-ex" data-say="${esc(e.zh)}">${icon('volume')} ${esc(e.zh)}${py(e.py)}${tr(e.tr)}</p>`).join('')}
      ${c.tip && b !== 'A' ? `<p class="tip">${icon('bulb')} ${esc(c.tip)}</p>` : ''}</div>`).join(''),
    quiz: () => {
      const done = qs.filter((x) => ans[x.key]?.correct != null).length
      const right = qs.filter((x) => ans[x.key]?.correct).length
      return `<div class="score">${icon('chart-bar')} 已完成 ${done}／${qs.length}，答對 ${right}</div>${qs.map((x) => quizHtml(x, ans[x.key])).join('')}`
    },
    me: () => `<p class="lead">勾一勾，你現在能做到嗎？</p>${(L.cando || []).map((c, i) => `<label class="cando"><input type="checkbox" data-cando="${i}" ${ans['cando-' + i]?.answer === 'yes' ? 'checked' : ''}> ${esc(c)}</label>`).join('')}
      <p class="ext">${icon('external-link')} 想多讀一點？到 <a href="https://dlearnm.naer.edu.tw" target="_blank" rel="noopener">國家教育研究院華語文學習資源</a> 查詢與延伸閱讀。</p>`,
  }

  function draw() {
    root.innerHTML = `
      <div class="lesson-head"><div class="lv">TBCL 第 ${esc(L.tbcl)} 級・${cefr(L.tbcl)}</div><h1>${esc(L.title)}</h1>${ctx.preview ? '<p class="preview-note">學生預覽：作答不會儲存</p>' : ''}</div>
      <nav class="seg">${SECS.map((s) => `<button class="${s.k === sec ? 'on' : ''}" data-sec="${s.k}">${icon(s.icon)}<span>${s.name}</span></button>`).join('')}</nav>
      <div class="sec">${views[sec]()}</div>
      <div id="glossPop" hidden></div>`
    for (const el of $$('.recbox', root)) {
      const key = el.dataset.rec; const text = el.dataset.text
      const r = recs[key]
      const urlP = r?.path ? ctx.api.audioUrl(r.path) : Promise.resolve('')
      urlP.then((url) => mountRecorder(el, {
        existingUrl: url,
        onSave: async (blob, secs) => {
          if (ctx.preview) { toast('預覽模式不會上傳'); return }
          recs[key] = await ctx.api.uploadRecording(ctx.aid, key, text, blob, secs)
        },
      }))
    }
  }

  async function answer(key, value) {
    const q = qs.find((x) => x.key === key)?.q; if (!q) return
    if (ctx.preview) ans[key] = { answer: value, correct: normAns(value) === normAns(q.ans) }
    else {
      // 對錯由伺服器判定（資料庫觸發器），前台只顯示回傳結果
      try { const r = await ctx.api.saveAnswer(ctx.aid, key, value); ans[key] = { answer: value, correct: r.correct } } catch (e) { toast('答案沒有存到，請再按一次：' + e.message, 'err'); return }
    }
    const el = $(`#q-${CSS.escape(key)}`, root)
    if (el) el.outerHTML = quizHtml(qs.find((x) => x.key === key), ans[key])
    const s = $('.score', root); if (s) s.outerHTML = views.quiz().match(/^<div class="score">.*?<\/div>/)[0]
  }

  root.onclick = (e) => {
    const t = e.target
    const say = t.closest('[data-say]'); const gw = t.closest('[data-gw]')
    if (gw && sc.gloss) {
      const v = vmap.get(gw.dataset.gw); const pop = $('#glossPop', root)
      pop.innerHTML = `<b>${esc(v.w)}</b> ${esc(v.py)}<br>${esc(v.pos || '')} ${rule.tr.allow || b === 'B2' ? esc(v.tr) : ''}`
      const r = gw.getBoundingClientRect(); pop.style.top = `${r.bottom + scrollY + 6}px`; pop.style.left = `${Math.max(8, Math.min(r.left, innerWidth - 240))}px`; pop.hidden = false
      log('gloss:' + v.w); speak(v.w, sc.slow); return
    }
    const pop = $('#glossPop', root); if (pop) pop.hidden = true
    const s = t.closest('[data-sec]'); if (s) { sec = s.dataset.sec; draw(); scrollTo({ top: 0 }); return }
    if (t.closest('[data-listen]')) { speak(L.text.lines.map((l) => l.zh).join('。'), sc.slow); if (!heard) { heard = true; setTimeout(draw, 300) } return }
    if (t.closest('[data-show]')) { heard = true; log('text:skip-blind'); draw(); return }
    const a = t.closest('[data-ans]'); if (a) return answer(a.dataset.ans, a.dataset.v)
    const f = t.closest('[data-fillgo]'); if (f) return answer(f.dataset.fillgo, $(`[data-fill="${CSS.escape(f.dataset.fillgo)}"]`, root).value)
    const ch = t.closest('.chunk'); if (ch) { const box = ch.closest('.order'); (ch.parentElement.classList.contains('built') ? box.querySelector('.opts') : box.querySelector('.built')).append(ch); return }
    const og = t.closest('[data-ordergo]'); if (og) return answer(og.dataset.ordergo, $$('.built .chunk', og.closest('.order')).map((x) => x.textContent).join(''))
    if (say && !t.closest('.recbox')) speak(say.dataset.say, sc.slow)
  }
  root.onchange = (e) => {
    const c = e.target.closest('[data-cando]'); if (!c) return
    const key = 'cando-' + c.dataset.cando; ans[key] = { answer: c.checked ? 'yes' : 'no', correct: null }
    if (!ctx.preview) ctx.api.saveAnswer(ctx.aid, key, ans[key].answer).catch(() => {})
  }
  draw()
}
