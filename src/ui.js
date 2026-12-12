// 共用小工具
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const $ = (sel, root = document) => root.querySelector(sel)
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
export const icon = (n) => `<i class="ti ti-${esc(n || 'circle')}"></i>`

let toastTimer
export function toast(msg, kind = '') {
  const t = $('#toast'); t.textContent = msg; t.className = 'show ' + kind
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = ''), 3200)
}

export function busy(on, msg = '處理中…') {
  const o = $('#busy'); o.hidden = !on; $('#busyMsg').textContent = msg
}

export const go = (hash) => { if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = hash }

export function parseJSON(text) {
  try { return JSON.parse(text) } catch { /* 往下嘗試擷取 */ }
  const m = String(text).match(/\{[\s\S]*\}/)
  if (m) return JSON.parse(m[0])
  throw new Error('AI 回傳的格式無法解析，請再試一次')
}

export function fileToB64(file) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = rej; fr.readAsDataURL(file) })
}

// 照片縮圖到長邊 1600px，減少上傳量
export async function shrinkImage(file, max = 1600) {
  const img = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85))
  return { name: file.name.replace(/\.\w+$/, '.jpg'), type: 'image/jpeg', data: await fileToB64(blob) }
}

export const fmtDate = (s) => { const d = new Date(s); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
