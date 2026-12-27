# 華語通通通 All-in-One Mandarin｜R96 審查版

此分支是正式站 R96 的獨立、無真實金鑰及學生資料的審查快照；原 chinese-pilot main（早期 Vite 華語備課通）不變。不要將這個審查分支部署到正式站。

- 正式站：[華語通通通](https://chl-168.github.io/chinese_learning/huayu-tongtongtong/launch.html?v=b1bc0bac)
- 正式來源：CHL-168/chinese_learning commit `b1bc0bac3fe3fb4c69ea3dd2b76563c2419f249a`
- [SETUP.md](SETUP.md)：無真實帳號的本機操作
- [REVIEW.md](REVIEW.md)：完整教師、學生功能與驗收流程、後台狀態、問題
- [DEPLOY.md](DEPLOY.md)：後台與部署界線，非直接部署指令

正式來源的前端、公開教材、測試及 SQL/Edge 檔案均取自固定 commit。為避免在另一公開庫放入真實金鑰，審查分支中的三個網頁及九個測試 fixture 只把原正式 Supabase host / publishable key 換成不可用的假資料名稱；原站不變。審查版另外提供離線 mock 工具與說明。兩者產品功能邏輯一致，但不是逐位元相同的部署產物。
