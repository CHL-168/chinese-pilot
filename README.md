# 華語通通通 All-in-One Mandarin｜R99 審查版

此分支是正式站 R99 的獨立、無真實金鑰及學生資料的審查快照；原 chinese-pilot main（早期 Vite 華語備課通）不變。不要將這個審查分支部署到正式站。

- 正式站：[華語通通通](https://chl-168.github.io/chinese_learning/huayu-tongtongtong/launch.html?v=5b8f1806)
- 正式來源：CHL-168/chinese_learning commit `5b8f18066bb686029453266ff639856ee0cf82ec`
- [SETUP.md](SETUP.md)：無真實帳號的本機操作
- [REVIEW.md](REVIEW.md)：完整教師、學生功能與驗收流程、後台狀態、問題
- [DEPLOY.md](DEPLOY.md)：後台與部署界線，非直接部署指令

正式來源的前端、公開教材、測試及 SQL/Edge 檔案均取自固定 commit。為避免在另一公開庫放入真實金鑰，審查分支中的必要的網頁及測試 fixture 只把原正式 Supabase host / publishable key 換成不可用的假資料名稱；原站不變。審查版另外提供離線 mock 工具與說明。兩者產品功能邏輯一致，但不是逐位元相同的部署產物。

R98 納入十二項審查回饋：自學動線精簡、教材例句音檔、口語時間分級、交卷完整題目回饋、英／越／印尼／日語輔助、學生文字精簡、教師級別必選／空狀態／發放用語／導覽／班級課程名稱／手機排版。公開教材仍為 98 張簡報、32 組自學、20 題評量，原 229 份圖音保留並增 89 個詞句音檔資源引用，共 318 份。正式三份 SQL 增量已套用並驗證，未重寫學生記錄，未新增 Edge Function。GitHub CI 及本機完整 104 檔通過；審查 mock 三尺寸通過。詳 REVIEW.md、DEPLOY.md。

R99（12/29）將教材庫、課程管理及班級與學生提升為教師備課首頁的主要入口，手機導覽初始收合，原有複製改名、版本與發放行為不變。GitHub Actions 52410023766 評量專項與 104 檔完整回歸通過，本機 102+2 檔及審查 mock 三尺寸通過。本次不修改後端、既有教材或學習紀錄。
