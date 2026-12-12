// 錄音：MediaRecorder（iOS Safari 用 audio/mp4），上限 60 秒，可回放、重錄，確認後才上傳
const MAX = 60
let stream = null

function pickType() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const t of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/aac']) if (MediaRecorder.isTypeSupported?.(t)) return t
  return ''
}

// el：容器；onSave(blob, seconds) 回傳 Promise
export function mountRecorder(el, { onSave, existingUrl = '' }) {
  let rec = null; let chunks = []; let t0 = 0; let timer = null; let blob = null; let secs = 0
  const render = (state, msg = '') => {
    const url = blob ? URL.createObjectURL(blob) : existingUrl
    el.innerHTML = `
      <div class="rec ${state}">
        ${state === 'rec'
          ? `<button class="btn rec-btn on" data-r="stop"><i class="ti ti-player-stop-filled"></i> 停止 <b class="rt">0</b> 秒</button>`
          : `<button class="btn rec-btn" data-r="start"><i class="ti ti-microphone"></i> ${blob || existingUrl ? '重錄' : '錄音'}</button>`}
        ${url && state !== 'rec' ? `<audio controls src="${url}"></audio>` : ''}
        ${blob && state !== 'rec' ? `<button class="btn primary" data-r="save"><i class="ti ti-cloud-upload"></i> 儲存並上傳</button>` : ''}
        ${msg ? `<span class="rec-msg">${msg}</span>` : ''}
      </div>`
  }
  const stop = () => { if (rec && rec.state !== 'inactive') rec.stop(); clearInterval(timer) }
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-r]'); if (!b) return
    const act = b.dataset.r
    if (act === 'start') {
      const type = pickType()
      if (type === null || !navigator.mediaDevices?.getUserMedia) return render('idle', '這個瀏覽器不支援錄音，請改用 Safari 或 Chrome。')
      try { stream = stream?.active ? stream : await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { return render('idle', '請允許使用麥克風。') }
      chunks = []; rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined)
      rec.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data)
      rec.onstop = () => { secs = Math.round((Date.now() - t0) / 100) / 10; blob = new Blob(chunks, { type: rec.mimeType || type || 'audio/webm' }); render('done', `${secs} 秒，請先聽一次再上傳`) }
      rec.start(); t0 = Date.now(); render('rec')
      timer = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); const rt = el.querySelector('.rt'); if (rt) rt.textContent = s; if (s >= MAX) stop() }, 250)
    } else if (act === 'stop') stop()
    else if (act === 'save') {
      b.disabled = true; b.innerHTML = '<i class="ti ti-loader-2 spin"></i> 上傳中'
      try { await onSave(blob, secs); existingUrl = URL.createObjectURL(blob); blob = null; render('saved', '已上傳 ✓') } catch (err) { render('done', '上傳失敗：' + err.message) }
    }
  })
  render(existingUrl ? 'saved' : 'idle', existingUrl ? '已上傳' : '')
  return { destroy: stop }
}

export function releaseMic() { stream?.getTracks().forEach((t) => t.stop()); stream = null }

// 朗讀（教師尚未上傳示範音檔時的後備）
export function speak(text, slow = false) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-TW'; u.rate = slow ? 0.6 : 0.9
  const v = speechSynthesis.getVoices().find((x) => /zh[-_]TW/i.test(x.lang)) || speechSynthesis.getVoices().find((x) => /^zh/i.test(x.lang))
  if (v) u.voice = v
  speechSynthesis.speak(u)
}
