// [平台] AI 示範音（Azure 臺灣華語語音）
// ・老師按「AI 示範音」：把課文、生詞、例句、投影片、提問、情境圖的句子送到後台 tts 函式合成
// ・存在 L.tts[文字 key] = 儲存路徑；老師自己錄的（L.audio）一律優先
// ・對話課文：不同說話者用不同聲音；其他內容用老師選的預設聲音
export const VOICES = [
  ['zh-TW-HsiaoChenNeural', '曉臻（女）'],
  ['zh-TW-HsiaoYuNeural', '曉雨（女）'],
  ['zh-TW-YunJheNeural', '雲哲（男）'],
]

export function initTTS({ S, textKey, getApi, P, toast }) {
  const T = { busy: false, done: 0, total: 0, stop: false }
  T.voice = () => { const v = localStorage.getItem('hb-voice'); return VOICES.some((x) => x[0] === v) ? v : VOICES[0][0] }
  T.setVoice = (v) => localStorage.setItem('hb-voice', v)
  T.path = (L, text) => { const k = textKey(text); return (k && L && L.tts && L.tts[k]) || '' }

  // 依說話者分配聲音：第一位用預設聲音，第二位換另一種性別，第三位用剩下的
  function speakerVoices(L) {
    const def = T.voice(); const male = def.includes('YunJhe')
    const order = [def, ...(male ? [VOICES[0][0], VOICES[1][0]] : [VOICES[2][0], VOICES.find((v) => !v[0].includes('YunJhe') && v[0] !== def)[0]])]
    const m = {}; let i = 0
    for (const l of (L.text && L.text.lines) || []) { const sp = (l.sp || '').trim(); if (sp && !(sp in m)) m[sp] = order[Math.min(i++, order.length - 1)] }
    return m
  }

  // 整課要合成的句子（去重複；已有老師錄音或已合成的略過）
  T.items = (L) => {
    const def = T.voice(); const spv = speakerVoices(L); const seen = new Set(); const out = []
    const add = (text, voice = def) => {
      text = String(text || '').trim(); if (!text || text.length > 200) return
      const k = textKey(text); if (!k || seen.has(k)) return; seen.add(k)
      if ((L.audio && L.audio[k]) || (L.tts && L.tts[k])) return
      out.push({ text, voice, key: k })
    }
    for (const l of (L.text && L.text.lines) || []) add(l.zh, spv[(l.sp || '').trim()] || def)
    for (const v of L.vocab || []) { add(v.w); add(v.ex) }
    for (const c of L.cx || []) for (const e of c.ex || []) add(e.zh)
    for (const u of L.units || []) {
      for (const x of u.slides || []) { (x.lines || []).forEach((l) => add(l.zh)); (x.words || []).forEach((w) => add(w)); (x.qs || []).forEach((q) => add(q.q)); (x.moves || []).forEach((m) => add(m.zh)) }
      for (const st of u.steps || []) (st.ask || []).forEach((a) => add(a.q))
      const scs = u.scenes || (u.scene ? [u.scene] : [])
      for (const sc of scs) { (sc.items || []).forEach((it) => { add(it.label); add(it.say) }); (sc.qs || []).forEach((q) => add(q.q)) }
      for (const q of u.quiz || []) if (q.say) add(q.say)
    }
    return out
  }

  // 分批合成；免費方案有速率限制，遇到忙碌就等一下再送
  T.run = async (L, onProg) => {
    if (T.busy) return
    const items = T.items(L)
    if (!items.length) { toast('這份教案的句子都已經有示範音了'); return }
    const prog = onProg; onProg = () => { prog && prog(); if (T.busy) toast(`AI 示範音合成中 ${T.done} / ${T.total}（可以繼續操作）`, 6000) }
    T.busy = true; T.stop = false; T.done = 0; T.total = items.length; onProg && onProg()
    const api = getApi(); let i = 0; let fails = 0; let msg = ''
    try {
      while (i < items.length && !T.stop) {
        const batch = items.slice(i, i + 8)
        let r
        try { r = await api.tts(batch.map(({ text, voice }) => ({ text, voice }))) } catch (e) { msg = e.message || '語音服務暫時無法使用'; break }
        let got = 0
        r.results.forEach((x, j) => { if (x && x.path) { L.tts = { ...(L.tts || {}), [batch[j].key]: x.path }; got++ } })
        // 有成功的往前推；遇到忙碌就從第一個沒成功的重送
        const firstBusy = r.results.findIndex((x) => x && x.error === 'busy')
        const adv = firstBusy >= 0 ? firstBusy : batch.length
        fails += r.results.slice(0, adv).filter((x) => !x || !x.path).length
        i += adv; T.done = i; onProg && onProg()
        if (got) await P.persist(L)
        if (firstBusy >= 0) await new Promise((ok) => setTimeout(ok, Math.min(30, Math.max(3, r.retryAfter || 8)) * 1000))
      }
    } finally {
      T.busy = false; onProg && onProg()
    }
    if (msg) toast('AI 示範音沒有完成：' + msg, 7000)
    else if (T.stop) toast(`已停止，完成 ${T.done} / ${T.total} 句`)
    else toast(fails ? `AI 示範音完成，${fails} 句沒有成功（可再按一次補做）` : `AI 示範音完成：${T.total} 句`, 5000)
  }
  return T
}
