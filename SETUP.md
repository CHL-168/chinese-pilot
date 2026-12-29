# R100 本機審查／假資料預覽

舊 main 的 SETUP.md（Vite、npm run dev、班級 PIN）**不適用於這個新版分支**。新入口是靜態 HTML＋JS 的 `huayu-tongtongtong/launch.html`。

## 1. 完整公開示範（不需要帳號、後台或 API）
```sh
git clone --single-branch --branch review/r96-20261228 https://github.com/CHL-168/chinese-pilot.git
cd chinese-pilot/huayu-tongtongtong
python3 -m http.server 8000 --bind 127.0.0.1
```
開啟 http://127.0.0.1:8000/launch.html ，按「免登入體驗」，可檢視《現代社會與科技》98 張簡報、32 組自學、20 題評量、318 份圖音、TBCL 分析、設計理念及來源。這是公開示範，不記錄學習歷程。不要以 `file://` 打開，以免 fetch、音檔被瀏覽器限制。可在瀏覽器開發者工具切換桌面、手機及平板尺寸。

## 2. 實際教師／學生介面，完全隔離假資料
需要 Node.js 24.24.0（或對應 LTS 環境）、npm、Playwright Chromium。

```sh
cd chinese-pilot/huayu-tongtongtong
npm ci --ignore-scripts
npx playwright install chromium
node review/mock-preview.cjs desktop
# 或平板、手機；關閉上一個審查瀏覽器再啟動
node review/mock-preview.cjs tablet
node review/mock-preview.cjs mobile
```
首次安裝依賴需要網路；啟動後所有 app 請求都由 mock 在 Playwright context 攔截，非審查用網域全部封鎖。開啟三個分頁：教師假教材庫（2 張簡報、1 組自學、1 題評量）、假學生座號 1 的「我的課程」、完整版公開示範。可切換教師各功能頁、複製教材、微調及暫存，學生檢視共用簡報並答一題閱讀、交卷。假資料僅在記憶體，關閉視窗、重新啟動即清空。不支援的後台操作明確回應「假資料不實作」，不是正式功能故障。不得輸入真實帳密或個資。可用 `HUAYU_TEST_CHROMIUM=/path/to/Chrome` 選擇既有 Chrome。

## 3. 自動化回歸
```sh
npm run test:dec23
npm run test:assessment
npm run test:p0
node review/mock-preview.cjs desktop --smoke
node review/mock-preview.cjs tablet --smoke
node review/mock-preview.cjs mobile --smoke
```
全站測試約 30–40 分鐘，依機器而異；FFmpeg 需安裝以供音檔 fixture。R100 發布用 GitHub Actions 106 檔回歸及評量專項、本機完整106檔均通過；審查快照已測三種尺寸 mock smoke，真實設備仍應由審查者操作。參見 `tests/run-all.mjs` 與 `REVIEW.md`。

## 4. 後台測試
非正式站才可測試。需要 Linux/Docker、Python、Node 22+、psql。
```sh
# 從儲存庫根目錄
bash huayu-tongtongtong/tests/backend-ci/run.sh
```
此 harness 建立暫時本機 Supabase，無正式金鑰、無正式資料、無 AI 付費請求；部分歷史基礎 DDL 是 fixture，不是正式庫完整複本。真實後台請參照 DEPLOY.md，不要對 production 執行任何 SQL 或部署。

## R98 審查更新（12/28 晚間）

本版本中，完整示範仍為 98 張簡報、32 組自學、20 題評量；229 份原資源保留，另增 89 份詞句語音引用，共 318 份。第一組詞彙由 23 頁調整為 9 頁，第 4 頁開始同情境練習；完整原文、例句皆仍可在教材視窗回查。教師端新建教材必須主動選擇 TBCL 級別，核准與發放分開。學習介面提供英／越／印尼／日語輔助；缺少核對譯文時明示，不將英文冒稱其他語言。口語依程度及題型 30–90 秒，B1 整合任務 60 秒。

新增三個 SQL 遷移檔案（只更新函式和驗證契約，不遷移既有學生紀錄）。本機假資料功能不需要執行 SQL，正式後端已於 12/28 完成授權遷移及 readback；本機 mock 不得連接正式站。

## R99 管理入口（12/29）

教師登入後，備課首頁上方可直接點選「教材庫」、「課程管理」、「班級與學生」；手機先呈現兩張主要卡片，其他導覽可展開。複製教材時仍可重新命名及另存獨立草稿。啟動命令及假資料界線不變；104 檔回歸及三尺寸 mock 已通過。

## R100 收尾修正（12/29）

在手機 360、390px，關鍵詞翻譯選單保留同一列操作空間，430px 以上維持原版面；四組自學介面文字已補齊四種外語翻譯。五語四尺寸實測，教材原文、語音、評量不變。私人草稿安全測試增加過期 lease、seat 拒絕、85 秒 timeout、413 不覆寫驗證，20MB 界線保留。
