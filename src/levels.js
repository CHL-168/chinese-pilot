// TBCL 等級 ↔ CEFR，與鷹架預設值
// 1–2 級＝A1、3 級＝A2、4 級＝B1、5 級＝B2；帶星號（如 2*）＝該級 plus
export const LEVELS = [
  { v: 1, label: '第 1 級', cefr: 'A1' },
  { v: 2, label: '第 2 級', cefr: 'A1' },
  { v: 3, label: '第 3 級', cefr: 'A2' },
  { v: 4, label: '第 4 級', cefr: 'B1' },
  { v: 5, label: '第 5 級', cefr: 'B2' },
]
export const cefr = (lv) => (LEVELS.find((l) => l.v === Number(String(lv).replace('*', ''))) || LEVELS[1]).cefr
export const band = (lv) => { const n = Number(String(lv).replace('*', '')) || 2; return n <= 3 ? 'A' : n === 4 ? 'B1' : 'B2' }

// 鷹架：allow＝學生可以開啟；on＝預設開啟
// A1–A2 最多支持；B1 仍保留較多支持；B2 不給整句翻譯，只能查本課生詞
export const SCAFFOLD = {
  A: { py: { allow: true, on: true }, tr: { allow: true, on: false }, gloss: { allow: true, on: true }, slow: { allow: true, on: false } },
  B1: { py: { allow: true, on: false }, tr: { allow: true, on: false }, gloss: { allow: true, on: false }, slow: { allow: true, on: false } },
  B2: { py: { allow: false, on: false }, tr: { allow: false, on: false }, gloss: { allow: true, on: false }, slow: { allow: true, on: false } },
}

// 教學段的提示（寫入 AI 提示詞，也顯示給教師）
export const BAND_RULES = {
  A: '建立語言基礎：以結構練習為主（替換、擴展、轉換、問答鏈），語法說明只作輔助、一句話以內；提問用是非、選擇與簡短答句，答案可直接從課文找到。',
  B1: '提問引導擴展：語法說明與練習並重；提問從事實題走向理由與比較（為什麼、你覺得、跟…比），要求學生用目標詞說 2–3 句。',
  B2: '提問引導擴展：語法說明與練習並重；以開放式與平行情境提問，要求學生組織段落、提出看法與例子；不提供整句翻譯。',
}

export const PEDS = {
  tblt: { name: '任務型', en: 'TBLT', color: 'var(--tblt)', flow: '前任務 → 任務循環 → 語言聚焦', rule: '先有真實任務與成果，語言形式在任務後聚焦。' },
  clt: { name: '溝通型', en: 'CLT', color: 'var(--clt)', flow: '情境輸入 → 資訊差活動 → 角色扮演', rule: '以意義與互動為先，練習要有資訊差與選擇。' },
  alm: { name: '聽說法', en: 'ALM', color: 'var(--alm)', flow: '對話示範與背誦 → 句型操練 → 對話應用', rule: '先聽後說、即時糾正；句型操練含替換、擴展、轉換、問答鏈、最小對比。' },
}
export const normPed = (p) => (p === 'cxg' ? 'alm' : p)

export const CATEGORIES = [
  { k: 'vocab', name: '詞彙', icon: 'ti-cards' },
  { k: 'grammar', name: '句型', icon: 'ti-puzzle' },
  { k: 'dialogue', name: '對話', icon: 'ti-messages' },
  { k: 'reading', name: '篇章', icon: 'ti-file-text' },
  { k: 'exercise', name: '練習', icon: 'ti-pencil' },
  { k: 'culture', name: '文化', icon: 'ti-building-pagoda' },
]
