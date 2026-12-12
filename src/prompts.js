// AI 提示詞：OCR 分類 → 教案核心 → 各教學單元（平行）
import { BAND_RULES, PEDS, band, cefr } from './levels.js'
import { grammarAt, wordsAt } from './tbcl.js'

const langName = { en: '英語', vi: '越南語', ja: '日語', ko: '韓語', th: '泰語', id: '印尼語', none: '不提供' }

export function ocrPrompt() {
  return `請辨識附件中的華語教材（可能是照片或掃描 PDF；同頁可能有簡體版、英文版或手寫筆記，請只取正體中文正文與生詞表）。
把內容分成六類，回覆 JSON：
{"title":"課名","vocab":[{"w":"詞","py":"漢語拼音","pos":"詞性","tr":"英文"}],
"grammar":[{"name":"句型或語法點","ex":"課本例句"}],
"dialogue":[{"sp":"說話者","zh":"句子"}],
"reading":["篇章段落"],
"exercise":["練習題目（照原文）"],
"culture":["文化相關內容"]}
沒有的類別給空陣列。不要自行編造課本沒有的內容。`
}

function learnerBlock(lv, lang) {
  const b = band(lv)
  return `學習者：TBCL 第 ${lv} 級（CEFR ${cefr(lv)}），母語或輔助語言：${langName[lang] || lang}。
教學段規則：${BAND_RULES[b]}
用詞限制：說明、提問與題目只用第 ${lv} 級以內的詞；超過的詞必須是本課生詞。
翻譯欄位 tr 用${langName[lang] || '英語'}；${b === 'B2' ? 'B2 不提供整句翻譯：lines 與例句的 tr 一律給空字串，只有生詞 vocab 的 tr 可以填。' : '句子 tr 給簡短翻譯。'}`
}

export function corePrompt(src, opt) {
  const g = grammarAt(opt.tbcl).slice(0, 60).map((x) => x[0]).join('、')
  const pool = wordsAt(opt.tbcl, 300).join('、')
  const peds = opt.peds.map((p) => `${PEDS[p].name}（${PEDS[p].flow}）`).join('；')
  return `以下是教師確認過的教材內容（JSON）：
${JSON.stringify(src)}

${learnerBlock(opt.tbcl, opt.lang)}
教學法：${peds}。課堂時間 ${opt.min} 分鐘。
TBCL 同級語法點參考：${g}
TBCL 同級詞彙候選池（AI 語意聯想後，只挑與本課主題相關的 10–20 個放進 bank，教材詞優先）：${pool}

請設計教案核心，回覆 JSON：
{"title":"","summary":"一句話說明本課學習成果","text":{"title":"","kind":"dialogue 或 reading","lines":[{"sp":"","zh":"","py":"","tr":""}]},
"vocab":[{"w":"","py":"","pos":"","tr":"","ex":"脈絡例句","expy":"","icon":"tabler 圖示名稱","use":"produce 或 receive"}],
"cx":[{"name":"句型名稱","gp":"對應 TBCL 語法點","form":"結構式，槽位用［］","meaning":"","ex":[{"zh":"","py":"","tr":""}],"tip":"","err":"常見錯誤"}],
"bank":["TBCL 補充詞"],"cando":["我能…"],
"culture":[{"title":"","text":"只給教師簡報用的文化說明"}],
"board":["板書"],"errors":[{"err":"","fix":""}],"diff":{"up":"","down":""},"hw":[""],
"rubric":[{"c":"向度","lv":["優","中","待加強"]}],
"units":[{"type":"warm|vocab|dialogue|reading|cx|task|comm|wrap","title":"","ped":["${opt.peds[0]}"],"min":5,"goal":""}]}
規則：text 與 vocab 以教材為主，不要改寫課文；units 依教學法流程排列，總分鐘數等於 ${opt.min}；聽說法單元 type 用 cx（句型操練）；有文化內容時放在 culture，不要放進學生練習。`
}

export function unitPrompt(core, u, opt) {
  const b = band(opt.tbcl)
  return `教案核心：${JSON.stringify({ title: core.title, text: core.text, vocab: core.vocab, cx: core.cx, bank: core.bank })}
${learnerBlock(opt.tbcl, opt.lang)}
請設計單元「${u.title}」（type=${u.type}，${u.min} 分鐘，教學法：${u.ped.map((p) => PEDS[p]?.name).join('、')}，目標：${u.goal}）。
回覆 JSON：
{"steps":[{"name":"","icon":"","mode":"class|pair|group|solo","min":1,"goal":"","t":"教師做什麼","ask":[{"q":"提問","a":"預期答案"}],"s":"學生做什麼","tools":"","check":"檢核"}],
"slides":[{"kind":"intro|words|practice|listen|read|questions|structure|parallel|construction|task|report|exit","step":"","icon":"","title":"","audio":false,"blind":false,"usetext":false,"lines":[{"zh":"","py":""}],"words":[],"qs":[{"q":"","a":""}],"items":[],"form":"","prompt":"給學生的指示","mode":"class","min":1,"note":"教師提示","why":"教學理論依據"}],
"acts":[{"name":"","why":"","group":"","min":5,"goal":"","steps":[""],"cards":[{"role":"","text":""}],"output":""}],
"quiz":[{"type":"mc|fill|listen|order|say","skill":"詞彙|句型|聽|說|情境","q":"","opts":[],"chunks":[],"bank":[],"ans":"","why":""}]}
規則：
- 課文單元要有聆聽策略：盲聽抓大意（listen, blind:true）→ 看文本聽（read, usetext:true）→ 提問（questions），並設計一張平行情境（parallel）讓學生套用課文句子。
- 提問要引導學生用目標詞回答；${b === 'A' ? '以結構操練為主（替換、擴展、轉換、問答鏈、最小對比）。' : '提問從理由、比較走向開放表達，語法說明與練習並重。'}
- quiz 每單元 2–4 題，order 題把正確句切成 chunks、ans 為完整句；say 題 ans 為要學生說出的句子。
- 不要放文化內容（文化只在教師簡報）。`
}
