// [平台] 上課簡報：給老師投影用（學生看白板），也讓學生在手機上看
// 左側主題目錄（依教學模組與步驟跳頁）、頂部功能鍵、教師提問卡、大字投影版面、鍵盤操作
// 投影片內容仍由原作的 slideHtml() 產生

export function initDeck(ctx) {
  const { S, $, esc, ic, toast, MODS, MODES, PED, slideHtml, speakLines, P, AU, markModel, addScene, addArt, SCENE_TYPES, stopSpeak, TT, VOICES } = ctx
  const D = {}
  const st = { toc: window.matchMedia('(max-width:900px)').matches ? false : localStorage.getItem('hb-toc') !== '0', ask: true, qi: {}, showA: false, pick: '', proj: false, more: false }
  S.showTr = localStorage.getItem('hb-tr') === '1'
  const isT = () => S.teacher && !S.stuPrev
  const deck = $('deck')

  // ---------- 功能鍵 ----------
  // 上課時常用的鍵放外面，其餘收進「更多」，畫面保持簡潔
  const KEYS = [
    // [id, 圖示, 名稱, 誰看得到（0 全部／1 老師／2 學生）, 快捷鍵, 放在「更多」裡（老師）]
    ['toc', 'layout-list', '目錄', 0, '', 0],
    ['ask', 'help-circle', '提問', 1, 'Q', 0],
    ['ans', 'eye', '答案', 1, 'A', 0],
    ['pick', 'dice', '抽學號', 1, 'R', 0],
    ['lbl', 'eye-off', '遮詞語', 1, 'H', 0],
    ['art', 'palette', '插畫', 1, '', 0],
    ['play', 'player-play', '朗讀', 0, '', 0],
    ['echo', 'repeat', '請跟我說', 0, 'E', 0],
    ['py', 'abc', '拼音', 0, 'P', 1],
    ['tr', 'language', '翻譯', 0, 'T', 1],
    ['slow', 'volume', '慢速', 0, '', 1],
    ['rec', 'microphone', '錄示範音', 1, '', 1],
    ['tts', 'speakerphone', 'AI 示範音', 1, '', 1],
  ]
  const on = { toc: () => st.toc, py: () => S.showPy, tr: () => S.showTr, slow: () => S.slow, ask: () => st.ask, ans: () => st.showA, lbl: () => !!S.hideLbl, art: () => { const sc = S.slides[S.slide]?.scene; return !!(sc && sc.img && sc.useImg !== false) }, rec: () => !!S.recMode, more: () => st.more }
  const keyHtml = ([id, icon, name, , key]) => { if (id === 'tts' && TT) { if (TT.busy) { name = `停止（${TT.done}/${TT.total}）`; icon = 'player-stop' } else if (S.lesson && S.lesson.tts && Object.keys(S.lesson.tts).length) name = 'AI 示範音（補齊）' } if (id === 'art') { const sc = S.slides[S.slide]?.scene; name = sc && sc.img ? '插畫' : '加插畫' } return `<button type="button" class="key ${id === 'rec' && S.recMode ? 'reckey' : ''}" data-k="${id}" ${on[id] ? `aria-pressed="${!!on[id]()}"` : ''} title="${name}${key ? `（鍵盤 ${key}）` : ''}">${ic(icon)}<span>${name}</span></button>` }
  D.bar = () => bar()
  function bar() {
    const t = isT(); const x = S.slides[S.slide]
    const vis = KEYS.filter((k) => (k[3] === 0 || (k[3] === 1 && t)) && ((k[0] !== 'lbl' && k[0] !== 'art') || (x && x.kind === 'scene')))
    const main = t ? vis.filter((k) => !k[5]) : vis
    const more = t ? vis.filter((k) => k[5]) : []
    $('deckbar').innerHTML = `<div class="keys">${main.map(keyHtml).join('')}${t ? `<button type="button" class="key" data-k="more" aria-pressed="${st.more}" aria-expanded="${st.more}">${ic('settings')}<span>更多</span></button>` : ''}</div>
    ${t ? `<div class="keys2"><button type="button" class="key go ${st.proj ? 'on' : ''}" data-k="proj" title="全螢幕上課（鍵盤 F，Esc 結束）">${ic(st.proj ? 'x' : 'presentation')}<span>${st.proj ? '結束上課' : '開始上課'}</span></button></div>` : ''}
    ${t && st.more ? `<div class="morebar">${more.map(keyHtml).join('')}${TT ? `<label class="small" title="AI 示範音的預設聲音（對話中的第二位說話者會換另一種聲音）">聲音 <select id="ttsVoice">${VOICES.map(([v, n]) => `<option value="${v}" ${v === TT.voice() ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}<label class="small" title="抽學號的範圍">學號 1–<input type="number" id="pickN" min="2" max="60" value="${esc(localStorage.getItem('hb-pickn') || '20')}"></label>${x && x.scene && x.scene.img ? `<button type="button" class="key sm" data-k="redraw">${ic('refresh')}<span>重畫插畫</span></button>` : ''}<button type="button" class="key sm" id="dlDeck2" title="下載成單一 HTML 檔，離線放映">${ic('download')}<span>下載簡報</span></button></div>` : ''}
    ${t && S.recMode ? `<div class="recbar">${ic('microphone')}<span><b>錄示範音：</b>點投影片、提問卡或學習單上的句子、生詞、提問，就能錄您的聲音。錄好的會出現小紅點，上課朗讀時播放您的錄音。</span><button type="button" class="btn sm" data-k="rec">完成</button></div>` : ''}`
  }
  $('deckbar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (b) return press(b.dataset.k)
    if (e.target.closest('#dlDeck2')) $('dlDeck').click()
  })
  $('deckbar').addEventListener('change', (e) => { if (e.target.id === 'ttsVoice') { TT.setVoice(e.target.value); toast('之後產生的 AI 示範音會用這個聲音；已產生的不會改變') } if (e.target.id === 'pickN') localStorage.setItem('hb-pickn', String(Math.max(2, Math.min(60, +e.target.value || 20)))) })
  function press(k) {
    if (k === 'toc') { st.toc = !st.toc; localStorage.setItem('hb-toc', st.toc ? '1' : '0') }
    else if (k === 'py') { S.showPy = !S.showPy; ctx.renderSheet && ctx.renderSheet() }
    else if (k === 'tr') { S.showTr = !S.showTr; localStorage.setItem('hb-tr', S.showTr ? '1' : '0') }
    else if (k === 'slow') S.slow = !S.slow
    else if (k === 'play') return play()
    else if (k === 'echo') return echo(true)
    else if (k === 'ask') st.ask = !st.ask
    else if (k === 'ans') st.showA = !st.showA
    else if (k === 'pick') return pick()
    else if (k === 'proj') return proj(!st.proj)
    else if (k === 'more') st.more = !st.more
    else if (k === 'lbl') S.hideLbl = !S.hideLbl
    else if (k === 'art') return addArt(S.slides[S.slide]?.scene, false)
    else if (k === 'redraw') return addArt(S.slides[S.slide]?.scene, true)
    else if (k === 'tts') { if (TT.busy) { TT.stop = true; return } TT.run(S.lesson, () => { bar(); markModel && markModel(deck) }); return }
    else if (k === 'rec') { S.recMode = !S.recMode; document.body.classList.toggle('recmode', S.recMode); stopSpeak && stopSpeak(); ctx.renderSheet && ctx.renderSheet() }
    D.render()
  }
  function linesOf(x) {
    return x.scene ? x.scene.items.map((it) => ({ zh: it.label })) : x.lines.length && !x.usetext && x.kind !== 'listen' ? x.lines : x.usetext || x.audio ? S.lesson.text.lines : x.words.length ? x.words.map((w) => ({ zh: w })) : x.qs.length ? x.qs.map((q) => ({ zh: q.q })) : [{ zh: x.title }]
  }
  function play() { const x = S.slides[S.slide]; if (x) speakLines(linesOf(x), null) }

  // ---------- 請跟我說（回音法：聽一句 → 停下來在腦中重播 → 開口說） ----------
  const ec = { slide: -1, i: 0, tok: 0 }
  function echoBox() {
    let el = $('echo'); if (el) return el
    el = document.createElement('div'); el.id = 'echo'; el.className = 'echo hide'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '請跟我說')
    $('stage').appendChild(el)
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-ec]'); if (!b) return; const a = b.dataset.ec
      if (a === 'x') echoClose(); else if (a === 'again') echo(false); else if (a === 'next') { ec.i++; echo(false) } })
    return el
  }
  function echoClose() { ec.tok++; stopSpeak && stopSpeak(); const el = $('echo'); if (el) el.classList.add('hide') }
  async function echo(fromKey) {
    const x = S.slides[S.slide]; if (!x) return
    const ls = linesOf(x).filter((l) => l.zh)
    if (!ls.length) return
    if (ec.slide !== S.slide) { ec.slide = S.slide; ec.i = 0 } else if (fromKey && !$('echo')?.classList.contains('hide')) ec.i++
    if (ec.i >= ls.length) ec.i = 0
    const l = ls[ec.i]; const tok = ++ec.tok; const el = echoBox(); el.classList.remove('hide')
    const draw = (ph, n) => {
      el.innerHTML = `<div class="ec-in"><div class="ec-h">${ic('repeat')}<b>請跟我說</b><em>${ec.i + 1} / ${ls.length}</em><button type="button" class="qc-x" data-ec="x" aria-label="關閉">${ic('x')}</button></div>
      <ol class="ec-steps"><li class="${ph === 1 ? 'on' : ph > 1 ? 'ok' : ''}">${ic('ear')}聽</li><li class="${ph === 2 ? 'on' : ph > 2 ? 'ok' : ''}">${ic('brain')}在腦中想一想</li><li class="${ph === 3 ? 'on' : ''}">${ic('message-circle')}請跟我說</li></ol>
      <div class="ec-zh kai ${ph === 2 ? 'blur' : ''}">${ph === 2 ? `<span class="ec-n">${n}</span>` : ''}<span class="ec-t">${esc(l.zh)}</span></div>
      ${S.showPy && l.py && ph !== 2 ? `<div class="ec-py">${esc(l.py)}</div>` : ''}
      <div class="ec-b"><button type="button" class="btn sm" data-ec="again">${ic('refresh')}再聽一次</button><button type="button" class="btn sm pri" data-ec="next" ${ec.i < ls.length - 1 ? '' : 'disabled'}>下一句${ic('chevron-right')}</button></div></div>`
    }
    draw(1)
    await speakLines([l], null)
    for (let n = 3; n >= 1; n--) { if (tok !== ec.tok) return; draw(2, n); await new Promise((r) => setTimeout(r, 1000)) }
    if (tok !== ec.tok) return
    draw(3)
  }
  function pick() {
    const n = Math.max(2, Math.min(60, +($('pickN')?.value || localStorage.getItem('hb-pickn') || 20)))
    let k; do k = String(1 + Math.floor(Math.random() * n)).padStart(2, '0'); while (k === st.pick && n > 1)
    st.pick = k; st.ask = true; qcard()
    const el = $('qcard').querySelector('.pickres'); if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop') }
  }

  // ---------- 投影 ----------
  async function proj(v) {
    st.proj = v
    document.body.classList.toggle('projecting', v)
    if (v) { try { if (!document.fullscreenElement) await $('stage').requestFullscreen() } catch { /* 不支援全螢幕時用整頁版面 */ } }
    else if (document.fullscreenElement) { try { await document.exitFullscreen() } catch { /* */ } }
    D.render()
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && st.proj) { st.proj = false; document.body.classList.remove('projecting'); D.render() } })

  // ---------- 目錄 ----------
  function groups() {
    const out = []; const L = S.lesson
    S.slides.forEach((x, i) => {
      const key = x.u
      let g = out.find((y) => y.u === key)
      if (!g) { const u = L.units[x.u]; g = x.sessHead ? { u: key, sess: x.sessHead, name: x.title, title: x.title, icon: 'calendar-event', min: 60, first: i, last: i, steps: [] } : { u: key, name: u ? MODS[u.type].name : '開場', title: u ? (u.title || MODS[u.type].name) : L.title, icon: u ? MODS[u.type].icon : 'school', min: u ? u.min : 0, first: i, last: i, steps: [] }; out.push(g) }
      g.last = i
      const sn = x.step || x.title
      if (x.u >= 0 && !g.steps.find((s) => s.name === sn)) g.steps.push({ name: sn, first: i })
    })
    return out
  }
  function toc() {
    const cur = S.slide; const L = S.lesson
    $('toc').innerHTML = `<div class="toc-h">${ic('layout-list')}<b>主題目錄</b></div>${groups().map((g) => {
      const here = cur >= g.first && cur <= g.last
      if (g.sess) return `<button type="button" class="tg-sess ${here ? 'here' : ''}" data-go="${g.first}">${ic('calendar-event')}${esc(g.name)}<em>60′</em></button>`
      return `<div class="tg ${here ? 'here' : ''}"><button type="button" class="tg-h" data-go="${g.first}">${ic(g.icon)}<span><b>${esc(g.name)}</b>${g.u >= 0 && g.title !== g.name ? `<small>${esc(g.title)}</small>` : ''}</span>${g.min ? `<em>${g.min}′</em>` : ''}</button>
      ${g.steps.length > 1 || (g.steps.length && g.u >= 0) ? `<ol>${g.steps.map((s, j) => { const nx = g.steps[j + 1]; const act = cur >= s.first && cur < (nx ? nx.first : g.last + 1); return `<li><button type="button" data-go="${s.first}" class="${act ? 'on' : ''}">${esc(s.name)}</button></li>` }).join('')}</ol>` : ''}${isT() && g.u >= 0 && SCENE_TYPES.includes(L.units[g.u].type) && (L.units[g.u].type === 'cx' ? (L.units[g.u].scenes || (L.units[g.u].scene ? [L.units[g.u].scene] : [])).length < Math.min(3, L.cx.length) : !(L.units[g.u].scenes || []).length && !L.units[g.u].scene) ? `<button type="button" class="tg-add" data-scene="${g.u}">${ic('plus')}${L.units[g.u].type === 'cx' ? '每個句型加一張情境圖' : '加情境圖提問'}</button>` : ''}</div>`
    }).join('')}`
    $('toc').querySelector('.tg.here')?.scrollIntoView({ block: 'nearest' })
  }
  $('toc').addEventListener('click', (e) => { const sc = e.target.closest('[data-scene]'); if (sc) { sc.disabled = true; addScene(+sc.dataset.scene); return } const b = e.target.closest('[data-go]'); if (b) { D.go(+b.dataset.go); if (window.matchMedia('(max-width:900px)').matches && !st.proj) { st.toc = false; D.render() } } })

  // ---------- 教師提問卡 ----------
  function stepOf(x) {
    const u = S.lesson.units[x.u]; if (!u) return null
    const n = String(x.step || '').replace(/（.*?）|\(.*?\)/g, '').trim()
    return u.steps.find((s) => s.name === x.step) || u.steps.find((s) => n && (s.name.includes(n) || n.includes(s.name.replace(/（.*?）|\(.*?\)/g, '').trim()))) || null
  }
  function qcard() {
    const box = $('qcard'); const x = S.slides[S.slide]
    if (!isT() || !st.ask || !x) { box.classList.add('hide'); return }
    const step = x.scene ? { name: '看圖提問', mode: 'class', ask: x.scene.qs } : x.u >= 0 ? stepOf(x) : null
    const asks = step ? step.ask : []
    if (!asks.length && !st.pick) { box.classList.add('hide'); return }
    box.classList.remove('hide')
    const k = S.slide; const qi = Math.min(st.qi[k] || 0, Math.max(0, asks.length - 1)); const q = asks[qi]
    const showA = st.qi['a' + k] === qi
    box.innerHTML = `<div class="qc-h">${ic('help-circle')}<b>教師提問</b>${step ? `<span>${esc(step.name)}${MODES[step.mode] ? `・${MODES[step.mode][0]}` : ''}</span>` : ''}${asks.length ? `<em>${qi + 1} / ${asks.length}</em>` : ''}<button type="button" class="qc-x" data-qc="close" aria-label="收起提問卡">${ic('x')}</button></div>
      ${q ? `${q.type || q.target ? `<div class="qc-t">${q.type ? `<span class="qtype ${q.type}" title="${q.type === 'ref' ? '索取性問題（參考性問題）：老師不知道答案，請學生用剛學的構式說自己的事' : '明知故問（展示性問題）：答案在圖上或課文裡，用來練目標詞彙與構式'}">${q.type === 'ref' ? '索取性問題' : '明知故問'}</span>` : ''}${q.target ? `<span class="qtarget">練習：${esc(q.target)}</span>` : ''}</div>` : ''}<div class="qc-row">${q.icon ? `<div class="qc-cue" title="圖示提示：學生看著圖示回答">${ic(q.icon)}${q.cue ? `<span>${esc(q.cue)}</span>` : ''}</div>` : ''}<div class="qc-q kai"><button type="button" class="qc-say" data-say="${esc(q.q)}" title="朗讀這個問題">${esc(q.q)}</button></div></div>
      <div class="qc-a ${showA ? '' : 'hide'}">${ic('bulb')}<span>${esc(q.a || '（開放回答）')}</span></div>` : '<div class="small">這一頁沒有預設提問。</div>'}
      <div class="qc-b">${q ? `<button type="button" class="btn sm" data-qc="prev" ${qi ? '' : 'disabled'}>${ic('chevron-left')}上一題</button><button type="button" class="btn sm pri" data-qc="ans">${ic(showA ? 'eye-off' : 'eye')}${showA ? '收起答案' : '預期答案'}</button><button type="button" class="btn sm" data-qc="next" ${qi < asks.length - 1 ? '' : 'disabled'}>下一題${ic('chevron-right')}</button>` : ''}<button type="button" class="btn sm" data-qc="pick">${ic('dice')}抽學號</button>${st.pick ? `<span class="pickres pop">請 <b>${esc(st.pick)}</b> 號回答</span>` : ''}</div>`
  }
  $('qcard').addEventListener('click', (e) => {
    const b = e.target.closest('[data-qc]'); if (!b) return
    const k = S.slide; const qi = st.qi[k] || 0
    if (b.dataset.qc === 'close') { st.ask = false; D.render(); return }
    if (b.dataset.qc === 'prev') st.qi[k] = Math.max(0, qi - 1)
    if (b.dataset.qc === 'next') st.qi[k] = qi + 1
    if (b.dataset.qc === 'ans') st.qi['a' + k] = st.qi['a' + k] === qi ? -1 : qi
    if (b.dataset.qc === 'pick') return pick()
    qcard(); markModel && markModel($('qcard'))
  })

  // ---------- 老師提示（不投影） ----------
  D.note = () => {
    const x = S.slides[S.slide]; $('pgS').textContent = `${S.slide + 1} / ${S.slides.length}`
    if (!x || !isT()) { $('sNote').innerHTML = ''; return }
    const ans = x.qs.filter((q) => q.a); const step = x.u >= 0 ? stepOf(x) : null
    $('sNote').innerHTML = `<h4>${ic('notes')}老師提示（只在這台裝置顯示，投影時不會出現）</h4><div>${esc(x.note) || '—'}</div>
    ${step && step.t ? `<div class="why"><b>教師活動</b>${esc(step.t)}</div>` : ''}
    ${ans.length ? `<div class="why"><b>投影片題目的答案</b>${ans.map((q, j) => `${j + 1}. ${esc(q.a)}`).join('　')}</div>` : ''}
    ${step && step.check ? `<div class="why"><b>檢核</b>${esc(step.check)}</div>` : ''}
    <div class="why"><b>設計依據</b>${(x.ped || []).map((k) => PED[k] ? `<span class="tag ${k}">${PED[k].name}</span>` : '').join('')} ${esc(x.why)}</div>`
  }

  // ---------- 投影片 ----------
  D.render = () => {
    if (!S.slides || !S.slides.length) return
    S.slide = Math.max(0, Math.min(S.slide || 0, S.slides.length - 1))
    bar()
    $('stage').classList.toggle('notoc', !st.toc)
    $('stage').classList.toggle('teacher', isT())
    const x = S.slides[S.slide]
    deck.innerHTML = slideHtml(x, S.slide, S.slides.length)
    $('stage').classList.toggle('recmode', !!S.recMode && isT())
    const sl = deck.querySelector('.slide'); if (sl && st.showA && isT()) sl.classList.add('showa')
    if (!isT()) deck.querySelector('.ansbtn')?.remove()
    toc(); qcard(); D.note(); markModel && (markModel(deck), markModel($('qcard')))
    $('prevS').disabled = S.slide === 0; $('nextS').disabled = S.slide >= S.slides.length - 1
  }
  D.go = (i) => {
    if ($('echo') && !$('echo').classList.contains('hide')) echoClose()
    const n = S.slides.length; const j = Math.max(0, Math.min(n - 1, i))
    if (j !== S.slide) { st.showA = false; st.pick = '' }
    S.slide = j; D.render()
  }
  $('prevS').addEventListener('click', () => D.go(S.slide - 1))
  $('nextS').addEventListener('click', () => D.go(S.slide + 1))
  // 手機與平板：左右滑動換頁
  let x0 = null, y0 = null
  deck.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }, { passive: true })
  deck.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; const dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) D.go(S.slide + (dx < 0 ? 1 : -1)); x0 = null })
  // 鍵盤（簡報分頁開著、游標不在輸入框時）
  document.addEventListener('keydown', (e) => {
    if ($('t-slides').classList.contains('hide') || $('out').classList.contains('hide')) return
    if (e.target.closest('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return
    const k = e.key
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && st.proj)) { e.preventDefault(); D.go(S.slide + 1) }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); D.go(S.slide - 1) }
    else if (k === 'Home') D.go(0)
    else if (k === 'End') D.go(S.slides.length - 1)
    else if (/^[pP]$/.test(k)) press('py')
    else if (/^[eE]$/.test(k)) press('echo')
    else if (k === 'Escape' && $('echo') && !$('echo').classList.contains('hide')) echoClose()
    else if (/^[tT]$/.test(k)) press('tr')
    else if (isT() && /^[qQ]$/.test(k)) press('ask')
    else if (isT() && /^[aA]$/.test(k)) press('ans')
    else if (isT() && /^[rR]$/.test(k)) pick()
    else if (isT() && /^[fF]$/.test(k)) proj(!st.proj)
    else if (isT() && /^[hH]$/.test(k) && S.slides[S.slide]?.kind === 'scene') press('lbl')
    else if (k === 'Escape' && st.proj) proj(false)
  })
  D.start = () => proj(true)
  return D
}
