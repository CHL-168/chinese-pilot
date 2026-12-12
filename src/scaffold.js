// 鷹架工具列（頁首）與繁簡切換
import { $, icon } from './ui.js'

const NAMES = { py: '拼音', tr: '翻譯', gloss: '查生詞', slow: '慢速' }
const ICONS = { py: 'letter-p', tr: 'language', gloss: 'vocabulary', slow: 'player-track-prev' }

export function setScaffoldBar({ rule, sc, onChange }) {
  const bar = $('#scaf')
  bar.innerHTML = Object.keys(NAMES).filter((k) => rule[k].allow)
    .map((k) => `<button class="chip ${sc[k] ? 'on' : ''}" data-sk="${k}" aria-pressed="${sc[k]}">${icon(ICONS[k])}<span>${NAMES[k]}</span></button>`).join('')
  bar.hidden = false
  bar.onclick = (e) => {
    const b = e.target.closest('[data-sk]'); if (!b) return
    const k = b.dataset.sk; const v = !sc[k]
    b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); onChange(k, v)
  }
}
export function clearScaffoldBar() { const bar = $('#scaf'); bar.hidden = true; bar.innerHTML = '' }

// 繁簡切換：只轉換畫面文字，不改資料
let conv = null
export const isSimp = () => localStorage.getItem('hbp-script') === 'cn'
export async function applyScript(root = document.getElementById('app')) {
  if (!isSimp()) return
  if (!conv) { const OpenCC = await import('opencc-js/t2cn'); conv = OpenCC.Converter({ from: 'tw', to: 'cn' }) }
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (/[㐀-鿿]/.test(n.nodeValue)) n.nodeValue = conv(n.nodeValue)
  for (const el of root.querySelectorAll('[placeholder]')) el.placeholder = conv(el.placeholder)
}
export function toggleScript() { localStorage.setItem('hbp-script', isSimp() ? 'tw' : 'cn') }
