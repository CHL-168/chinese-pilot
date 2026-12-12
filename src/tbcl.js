// TBCL 詞表（2026 修訂版）與語法點表：本機 JSON，最長匹配斷詞、查級別、挑選補充詞
let W = null // 詞 → { lv, py }
let G = [] // [語法點, 級別, 例句]
let maxLen = 4

export async function loadTBCL() {
  if (W) return
  const [words, grammar] = await Promise.all([
    fetch('data/tbcl_words.json').then((r) => r.json()),
    fetch('data/tbcl_grammar.json').then((r) => r.json()),
  ])
  W = new Map()
  for (const [lv, s] of Object.entries(words)) {
    for (const item of s.split('|')) {
      const i = item.indexOf(','); const w = item.slice(0, i)
      if (w && !W.has(w)) { W.set(w, { lv: Number(lv), py: item.slice(i + 1) }); maxLen = Math.max(maxLen, Math.min(w.length, 8)) }
    }
  }
  G = grammar
}

export const lvOf = (w) => (W && W.get(w)?.lv) || 0
export const pyOf = (w) => (W && W.get(w)?.py) || ''

// 最長匹配斷詞；非漢字原樣保留
export function seg(text) {
  const out = []; let i = 0; const s = String(text || '')
  while (i < s.length) {
    if (!/[㐀-鿿]/.test(s[i])) { out.push({ w: s[i], lv: -1 }); i++; continue }
    let hit = s[i]
    for (let n = Math.min(maxLen, s.length - i); n > 1; n--) { const c = s.slice(i, i + n); if (W?.has(c)) { hit = c; break } }
    out.push({ w: hit, lv: lvOf(hit) }); i += hit.length
  }
  return out
}

// 一段文字的等級分布（超出班級等級的詞）
export function profile(text, classLv) {
  const words = seg(text).filter((x) => x.lv >= 0)
  const above = [...new Set(words.filter((x) => x.lv > classLv || x.lv === 0).map((x) => x.w))]
  return { total: words.length, above }
}

// 依班級等級挑選語法點（給 AI 參考）
export const grammarAt = (lv) => G.filter((g) => g[1] === Number(lv))
export const grammarFind = (q) => G.filter((g) => g[0].includes(q)).slice(0, 5)

// 依等級撈詞（教材為主、TBCL 補充）：給 AI 語意聯想的候選池
export function wordsAt(lv, limit = 400) {
  const out = []
  for (const [w, v] of W) { if (v.lv === Number(lv)) { out.push(w); if (out.length >= limit) break } }
  return out
}
