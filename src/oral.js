// [平台] 口說錄音
// ・老師示範音：在「錄示範音」模式下點句子、生詞或提問就錄音（存在 L.audio）
// ・學生錄音：朗讀課文句子、口說任務、評量任務（item_key：r0…／o-<id>），老師在「全班成果」聽與評分
const LV = ['優', '可', '待加強']

export function initOral(ctx) {
  const { S, $, esc, ic, toast, AU, P, textKey, getApi } = ctx
  const O = {}
  const isT = () => S.teacher && !S.stuPrev

  // ---------- 口說題目 ----------
  const plain = (f) => String(f || '').replace(/[［］\[\]\s]/g, '')
  function defaultOral(L) {
    const out = []
    L.cx.slice(0, 2).forEach((c, i) => out.push({ id: 'd' + (i + 1), kind: 'task', q: `用「${plain(c.form)}」說 2–3 句和你自己有關的話。`, target: c.form }))
    const act = L.units.flatMap((u) => u.acts || []).find((a) => a.output)
    out.push({ id: 'd9', kind: 'assess', q: act ? `${act.name}：用今天學的句型說明你們的結果（${act.output}）。` : `用今天學的詞語和句型，說一說「${L.title.replace(/^第.+?課\s*/, '')}」。`, target: L.cx.map((c) => c.form).join('；') })
    return out
  }
  O.items = (L = S.lesson) => {
    const out = []
    if (L.oralRead !== false) L.text.lines.forEach((l, i) => out.push({ key: 'r' + i, kind: 'read', text: l.zh, short: '讀' + (i + 1) }))
    let t = 0; let a = 0
    for (const o of (L.oral || defaultOral(L))) out.push({ key: 'o-' + o.id, kind: o.kind, text: o.q, target: o.target, short: o.kind === 'assess' ? '評' + (++a) : '說' + (++t) })
    return out
  }
  const kindName = { read: '朗讀', task: '口說任務', assess: '評量任務' }

  // ---------- 老師示範音 ----------
  O.recordModel = async (text) => {
    const L = S.lesson; const key = textKey(text); if (!key || !L) return
    const api = getApi()
    const r = await AU.record({
      title: '錄製示範音', text,
      hint: '錄好後，上課按「朗讀」或點這段文字就會播放您的聲音；沒錄的仍用系統語音。學生在手機上也聽得到。',
      existing: (L.audio && L.audio[key]) || '',
      onSave: async (blob) => {
        if (!L.dbid) await P.persist(L)
        if (!L.dbid) throw new Error('教案還沒存進資料庫')
        const path = await api.uploadModel(L.dbid, key, blob)
        L.audio = { ...(L.audio || {}), [key]: path }
        await P.persist(L)
      },
      onDelete: async () => { const a = { ...(L.audio || {}) }; delete a[key]; L.audio = a; await P.persist(L) },
    })
    if (r) { ctx.renderSlides(); ctx.renderSheet() }
  }
  // 錄示範音模式：攔下「點文字朗讀」，改成錄音
  document.addEventListener('click', (e) => {
    if (!S.recMode || !isT() || $('out').classList.contains('hide')) return
    const b = e.target.closest('[data-say]'); if (!b || b.closest('#recDlg')) return
    e.preventDefault(); e.stopPropagation()
    O.recordModel(b.dataset.say)
  }, true)

  // ---------- 學習單：老師編輯口說題目／學生錄音 ----------
  O.sheetExtras = () => {
    const L = S.lesson; const box = $('sheet'); if (!L || !box) return
    if (isT()) return teacherEditor(box, L)
    const items = O.items(L); const recs = S.recs || {}
    // 朗讀：每一句課文旁邊加錄音鍵
    if (L.oralRead !== false) {
      const lines = box.querySelectorAll('.blk .line')
      lines.forEach((el, i) => { if (i < L.text.lines.length) el.insertAdjacentHTML('beforeend', recBtn('r' + i, true)) })
    }
    const os = items.filter((x) => x.kind !== 'read')
    if (!os.length) return
    const html = `<div class="blk oralblk"><h3>${ic('microphone')}口說錄音</h3><p class="small">按「錄音」說說看，先聽一次，滿意再儲存。老師會聽你的錄音。</p>
      ${os.map((x) => `<div class="orec"><div class="orec-h"><span class="tag ${x.kind === 'assess' ? 'red' : ''}">${kindName[x.kind]}</span>${x.target ? `<small>練習：${esc(x.target)}</small>` : ''}</div><div class="orec-q">${esc(x.text)}</div>${recBtn(x.key)}${fbHtml(recs[x.key])}</div>`).join('')}</div>`
    const cd = box.querySelector('.cando')?.closest('.blk')
    if (cd) cd.insertAdjacentHTML('beforebegin', html); else box.insertAdjacentHTML('beforeend', html)
  }
  function recBtn(key, small) {
    const r = (S.recs || {})[key]
    return `<button type="button" class="${small ? 'mic2' : 'btn sm'} ${r ? 'done' : ''}" data-orec="${key}" aria-label="${r ? '已錄音，點一下重錄' : '錄音'}">${ic(r ? 'check' : 'microphone')}${small ? '' : (r ? '已錄（重錄）' : '錄音')}</button>`
  }
  function scoreText(sc) {
    if (!sc) return ''
    if (sc.rub) return Object.entries(sc.rub).map(([c, v]) => `${c}：${LV[v] || ''}`).join('　')
    return sc.lv != null ? LV[sc.lv] || '' : ''
  }
  function fbHtml(r) {
    if (!r || (!r.score && !r.feedback)) return ''
    return `<div class="ofb">${ic('message')}<span><b>老師回饋</b>${scoreText(r.score) ? `　${esc(scoreText(r.score))}` : ''}${r.feedback ? `<br>${esc(r.feedback)}` : ''}</span></div>`
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-orec]'); if (!b) return
    e.stopPropagation()
    const key = b.dataset.orec; const it = O.items().find((x) => x.key === key); if (!it) return
    if (!P.aid) { toast('這是預覽畫面：學生登入、打開老師派發的課以後才能錄音'); return }
    const api = getApi(); const old = (S.recs || {})[key]
    const r = await AU.record({
      title: kindName[it.kind], text: it.text,
      hint: it.kind === 'read' ? '先按喇叭聽一次，再錄你的聲音。' : (it.target ? `請用：${it.target}` : ''),
      existing: old ? old.path : '',
      onSave: async (blob, secs) => { const row = await api.uploadRecording(P.aid, key, it.text, blob, secs); S.recs = { ...(S.recs || {}), [key]: row } },
    })
    if (r) ctx.renderSheet()
  })

  function teacherEditor(box, L) {
    const list = L.oral || defaultOral(L)
    box.insertAdjacentHTML('afterbegin', `<div class="blk oralblk" id="oralEd"><h3>${ic('microphone')}口說錄音（學生在手機上錄，您在「全班成果」聽和評分）</h3>
      <label class="chk"><input type="checkbox" id="oRead" ${L.oralRead !== false ? 'checked' : ''}> 學生朗讀課文（每一句旁邊都有錄音鍵）</label>
      <div class="olist">${list.map((o, i) => `<div class="oit" data-oi="${i}"><select class="in" data-of="kind" aria-label="類型"><option value="task" ${o.kind !== 'assess' ? 'selected' : ''}>口說任務</option><option value="assess" ${o.kind === 'assess' ? 'selected' : ''}>評量任務</option></select>
        <textarea class="in" data-of="q" rows="2" aria-label="給學生的指令">${esc(o.q)}</textarea>
        <input class="in" data-of="target" value="${esc(o.target || '')}" placeholder="練習的構式或詞彙（例：A＋比＋B＋Adj）" aria-label="練習的構式或詞彙">
        <button type="button" class="btn sm" data-odel="${i}" aria-label="刪除這一題">${ic('trash')}</button></div>`).join('')}</div>
      <div class="tools"><button type="button" class="btn sm" id="oAdd">${ic('plus')}新增一題</button><button type="button" class="btn sm pri" id="oSave">${ic('check')}儲存口說題目</button>${L.oral ? '' : '<span class="small">（目前是系統依本課構式建議的題目，可以直接修改）</span>'}</div>
      <p class="small">評量任務在「全班成果」用下方的「任務表現規準」逐項評分；口說任務與朗讀用 優／可／待加強 評分並可寫回饋，學生看得到回饋。</p></div>`)
    const ed = $('oralEd')
    const collect = () => [...ed.querySelectorAll('.oit')].map((el, i) => ({ id: (list[+el.dataset.oi] && list[+el.dataset.oi].id) || ('n' + Date.now().toString(36) + i), kind: el.querySelector('[data-of=kind]').value, q: el.querySelector('[data-of=q]').value.trim(), target: el.querySelector('[data-of=target]').value.trim() })).filter((o) => o.q)
    ed.addEventListener('click', async (e) => {
      const d = e.target.closest('[data-odel]')
      if (d) { d.closest('.oit').remove(); return }
      if (e.target.closest('#oAdd')) {
        const n = ed.querySelectorAll('.oit').length
        ed.querySelector('.olist').insertAdjacentHTML('beforeend', `<div class="oit" data-oi="new${n}"><select class="in" data-of="kind"><option value="task">口說任務</option><option value="assess">評量任務</option></select><textarea class="in" data-of="q" rows="2" placeholder="給學生的指令，例：用「A比B＋Adj」比較兩家店的東西。"></textarea><input class="in" data-of="target" placeholder="練習的構式或詞彙"><button type="button" class="btn sm" data-odel="x">${ic('trash')}</button></div>`)
        return
      }
      if (e.target.closest('#oSave')) {
        L.oral = collect(); L.oralRead = ed.querySelector('#oRead').checked
        if (!L.oral.length) L.oral = []
        await P.persist(L); toast('口說題目已儲存，學生重新打開課程就看得到'); ctx.renderSheet()
      }
    })
  }

  // ---------- 全班成果：聽錄音、評分 ----------
  P.renderRecs = async (box, R) => {
    const L = S.lesson; const items = O.items(L)
    const recs = R.recordings || []
    const get = (sid, key) => recs.filter((r) => r.student_id === sid && r.item_key === key).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0]
    const wrap = document.createElement('div'); wrap.className = 'unit'; wrap.id = 'recRes'
    const draw = () => {
      const n = items.filter((it) => R.students.some((s) => get(s.id, it.key))).length
      wrap.innerHTML = `<h3 style="margin:0 0 8px;display:flex;gap:8px;align-items:center">${ic('microphone')}口說錄音</h3>
      ${recs.length ? '' : '<p class="small">還沒有學生錄音。</p>'}
      <div class="xscroll"><table class="mx rx"><thead><tr><th>學號</th>${items.map((it) => `<th title="${esc(kindName[it.kind] + '：' + it.text)}">${esc(it.short)}</th>`).join('')}</tr></thead><tbody>
      ${R.students.map((s) => `<tr><th>${esc(s.student_no)}</th>${items.map((it) => { const r = get(s.id, it.key); if (!r) return '<td></td>'; const sc = scoreText(r.score); return `<td><button type="button" class="rc ${sc ? 'scored' : ''}" data-rc="${r.id}" title="${esc(`${s.student_no} 號・${it.short}${sc ? '・' + sc : '・未評分'}`)}">${ic('player-play')}${sc ? `<small>${esc(r.score.rub ? '✓' : sc)}</small>` : ''}</button></td>` }).join('')}</tr>`).join('')}
      </tbody></table></div>
      <p class="small">讀＝朗讀課文第幾句，說＝口說任務，評＝評量任務。點 ▶ 聽錄音並評分；有字的格子表示已評分。${n ? '' : ''}</p>
      <div id="rcPanel"></div>`
    }
    draw(); box.appendChild(wrap)
    wrap.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-rc]')
      if (b) return panel(recs.find((r) => String(r.id) === b.dataset.rc))
      const sv = e.target.closest('#rcSave'); if (!sv) return
      const r = recs.find((x) => String(x.id) === sv.dataset.id); const it = items.find((x) => x.key === r.item_key)
      const p = $('rcPanel'); let score = null
      if (it && it.kind === 'assess' && L.rubric.length) {
        const rub = {}; for (const c of L.rubric) { const v = p.querySelector(`input[name="rb-${CSS.escape(c.c)}"]:checked`); if (v) rub[c.c] = +v.value }
        score = Object.keys(rub).length ? { rub } : null
      } else { const v = p.querySelector('input[name="lv"]:checked'); score = v ? { lv: +v.value } : null }
      const fb = p.querySelector('#rcFb').value.trim()
      sv.disabled = true
      try { const row = await getApi().scoreRecording(r.id, score, fb || null); Object.assign(r, row || { score, feedback: fb }); toast('已儲存評分'); draw() } catch (err) { toast(err.message, 5000); sv.disabled = false }
    })
    async function panel(r) {
      if (!r) return
      const it = items.find((x) => x.key === r.item_key) || { kind: 'task', text: r.item_text, short: '' }
      const s = R.students.find((x) => x.id === r.student_id)
      const url = await AU.url(r.path).catch(() => '')
      const assess = it.kind === 'assess' && L.rubric.length
      const p = wrap.querySelector('#rcPanel')
      p.innerHTML = `<div class="rcp"><div class="rcp-h"><b>${esc(s ? s.student_no + ' 號' : '')}・${kindName[it.kind]}</b>${r.duration ? `<span class="small">${r.duration} 秒</span>` : ''}</div>
        <div class="kai rcp-t">${esc(it.text)}</div>${it.target ? `<p class="small">練習：${esc(it.target)}</p>` : ''}
        ${url ? `<audio controls src="${url}"></audio>` : '<p class="small">無法載入錄音</p>'}
        ${assess ? `<table class="rub"><tbody>${L.rubric.map((c) => `<tr><td><b>${esc(c.c)}</b></td>${LV.map((t, j) => `<td><label class="lvpick" title="${esc(c.lv[j] || '')}"><input type="radio" name="rb-${esc(c.c)}" value="${j}" ${r.score?.rub?.[c.c] === j ? 'checked' : ''}> ${t}</label><div class="small">${esc(c.lv[j] || '')}</div></td>`).join('')}</tr>`).join('')}</tbody></table>`
          : `<div class="lvrow">${LV.map((t, j) => `<label class="lvpick"><input type="radio" name="lv" value="${j}" ${r.score?.lv === j ? 'checked' : ''}> ${t}</label>`).join('')}</div>`}
        <textarea class="in" id="rcFb" rows="2" placeholder="給學生的回饋（學生看得到），例：「比」的位置很好；「便宜」第二聲再清楚一點。">${esc(r.feedback || '')}</textarea>
        <div class="tools"><button type="button" class="btn sm pri" id="rcSave" data-id="${r.id}">${ic('check')}儲存評分</button></div></div>`
      p.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }
  return O
}
