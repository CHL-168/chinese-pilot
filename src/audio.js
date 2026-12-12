// [平台] 錄音與示範音
// ・錄音視窗：MediaRecorder（iPhone Safari 用 audio/mp4），上限 90 秒，可回放、重錄，確認後才上傳
// ・老師示範音：依「文字」對應音檔（L.audio[key] = 儲存路徑），朗讀時有示範音就播示範音，沒有才用系統語音
const MAX = 90
let stream = null

export const textKey = (t) => {
  const s = String(t || '').replace(/[\s\p{P}\p{S}]/gu, '')
  let h = 2166136261
  for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return s ? 'm' + h.toString(36) : ''
}

function pickType() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const t of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/aac']) if (MediaRecorder.isTypeSupported?.(t)) return t
  return ''
}
export function releaseMic() { stream?.getTracks().forEach((t) => t.stop()); stream = null }

export function initAudio({ $, esc, ic, toast, getApi }) {
  const A = {}
  const urls = new Map()
  let cur = null // 目前播放中的 <audio>

  A.url = async (path) => {
    if (!path) return ''
    const c = urls.get(path); if (c && c.t > Date.now()) return c.u
    const u = await getApi().audioUrl(path)
    if (u) urls.set(path, { u, t: Date.now() + 50 * 60 * 1000 })
    return u
  }
  A.modelPath = (L, text) => { const k = textKey(text); return (k && L && L.audio && L.audio[k]) || '' }
  A.stop = () => { if (cur) { try { cur.pause() } catch { /* */ } cur = null } }
  A.playPath = async (path, rate = 1) => {
    const u = await A.url(path); if (!u) throw new Error('no url')
    A.stop()
    const a = new Audio(u); a.playbackRate = rate; a.preservesPitch = true; cur = a
    await new Promise((ok, no) => { a.onended = ok; a.onerror = () => no(new Error('audio')); a.onpause = () => { if (cur !== a || a.ended) ok() }; a.play().catch(no) })
    if (cur === a) cur = null
  }

  // ---------- 錄音視窗 ----------
  const dlg = document.createElement('div')
  dlg.id = 'recDlg'; dlg.className = 'recdlg hide'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true')
  document.body.appendChild(dlg)
  let job = null
  // opt: { title, text, hint, existing (路徑), onSave(blob, secs) → Promise, onDelete() }
  A.record = (opt) => new Promise((done) => {
    close(); job = { ...opt, done, blob: null, secs: 0, rec: null, timer: null, t0: 0, state: 'idle', msg: '' }
    if (document.fullscreenElement) document.fullscreenElement.appendChild(dlg); else document.body.appendChild(dlg)
    dlg.classList.remove('hide'); draw()
  })
  async function draw() {
    const j = job; if (!j) return
    const exist = j.existing && !j.blob ? await A.url(j.existing).catch(() => '') : ''
    if (job !== j) return
    const src = j.blob ? URL.createObjectURL(j.blob) : exist
    dlg.innerHTML = `<div class="rd-in">
      <div class="rd-h">${ic('microphone')}<b>${esc(j.title || '錄音')}</b><button type="button" class="qc-x" data-rd="x" aria-label="關閉">${ic('x')}</button></div>
      ${j.text ? `<div class="rd-t kai">${esc(j.text)}</div>` : ''}
      ${j.hint ? `<p class="small">${esc(j.hint)}</p>` : ''}
      <div class="rd-b">
        ${j.state === 'rec'
          ? `<button type="button" class="btn rd-rec on" data-rd="stop">${ic('player-stop')}停止　<b class="rt">0</b> 秒</button>`
          : `<button type="button" class="btn rd-rec" data-rd="start">${ic('microphone')}${src ? '重錄' : '開始錄音'}</button>`}
        ${src && j.state !== 'rec' ? `<audio controls src="${src}"></audio>` : ''}
      </div>
      <div class="rd-f">
        ${j.msg ? `<span class="small">${esc(j.msg)}</span>` : '<span></span>'}
        <span class="rd-act">${j.existing && !j.blob && j.onDelete && j.state !== 'rec' ? `<button type="button" class="btn sm" data-rd="del">${ic('trash')}刪除</button>` : ''}
        ${j.blob && j.state !== 'rec' ? `<button type="button" class="btn sm pri" data-rd="save">${ic('upload')}儲存</button>` : ''}</span>
      </div></div>`
  }
  function stopRec() { const j = job; if (j?.rec && j.rec.state !== 'inactive') j.rec.stop(); clearInterval(j?.timer) }
  function close(v) { if (!job) return; stopRec(); const j = job; job = null; dlg.classList.add('hide'); dlg.innerHTML = ''; releaseMic(); j.done(v) }
  dlg.addEventListener('click', async (e) => {
    if (e.target === dlg) return close()
    const b = e.target.closest('[data-rd]'); if (!b || !job) return
    const j = job; const act = b.dataset.rd
    if (act === 'x') return close()
    if (act === 'start') {
      A.stop(); try { speechSynthesis.cancel() } catch { /* */ }
      const type = pickType()
      if (type === null || !navigator.mediaDevices?.getUserMedia) { j.msg = '這個瀏覽器不支援錄音，請改用 Chrome 或 Safari。'; return draw() }
      try { stream = stream?.active ? stream : await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { j.msg = '請允許使用麥克風（網址列左邊的設定）。'; return draw() }
      const chunks = []; const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined); j.rec = rec
      rec.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data)
      rec.onstop = () => { if (job !== j) return; j.secs = Math.round((Date.now() - j.t0) / 100) / 10; j.blob = new Blob(chunks, { type: rec.mimeType || type || 'audio/webm' }); j.state = 'done'; j.msg = `${j.secs} 秒。先聽一次，滿意再按「儲存」`; draw() }
      rec.start(); j.t0 = Date.now(); j.state = 'rec'; j.msg = ''; await draw()
      j.timer = setInterval(() => { const s = Math.floor((Date.now() - j.t0) / 1000); const rt = dlg.querySelector('.rt'); if (rt) rt.textContent = s; if (s >= MAX) stopRec() }, 250)
    } else if (act === 'stop') stopRec()
    else if (act === 'save') {
      b.disabled = true; b.textContent = '上傳中…'
      try { const r = await j.onSave(j.blob, j.secs); toast('已儲存錄音'); close(r || true) } catch (err) { j.msg = '上傳失敗：' + err.message; b.disabled = false; draw() }
    } else if (act === 'del') {
      if (!confirm('刪除這段錄音？')) return
      try { await j.onDelete(); toast('已刪除'); close('deleted') } catch (err) { j.msg = '刪除失敗：' + err.message; draw() }
    }
  })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && job && job.state !== 'rec') close() })
  return A
}
