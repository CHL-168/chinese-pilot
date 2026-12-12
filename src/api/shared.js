// 假資料模式用的小工具（學生正式密碼由伺服器推導，前台不知道規則）
export const pin4 = () => String(Math.floor(1000 + Math.random() * 9000))
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2))
export const normAnswer = (s) => String(s || '').replace(/[\s，。！？、,.!?；;：:「」『』"'（）()]/g, '')
