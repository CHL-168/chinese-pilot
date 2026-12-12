// 正體／簡體切換：只轉換畫面上的文字，不改資料（opencc-js，需要時才載入）
let conv = null
export const isSimp = () => localStorage.getItem('hbp-script') === 'cn'
export function toggleScript() { localStorage.setItem('hbp-script', isSimp() ? 'tw' : 'cn') }
export async function applyScript(root = document.body) {
  if (!isSimp() || !root) return
  if (!conv) { const OpenCC = await import('opencc-js/t2cn'); conv = OpenCC.Converter({ from: 'tw', to: 'cn' }) }
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (/[㐀-鿿]/.test(n.nodeValue)) { const v = conv(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v }
  for (const el of root.querySelectorAll?.('[placeholder]') || []) el.placeholder = conv(el.placeholder)
}
