# 華語備課通（chinese-pilot）設定步驟

分成兩部分：**A. 先用假資料預覽前台**（不需要任何帳號）；**B. 設定 Supabase 測試專案**（需要您確認後自己執行）。

> 安全原則
> - 前台只會用到 **Project URL** 與 **Publishable key**，這兩個值本來就會出現在網頁中，可以公開。
> - **OpenAI 金鑰、service_role／secret key、資料庫密碼、STUDENT_PEPPER** 只放在 Supabase 後台，不要貼在對話、程式碼或 `.env.local`。
> - `.env.local` 已列在 `.gitignore`，不會被提交。

---

## A. 假資料預覽（本機）

需要 Node.js 20 以上。

```bash
cd chinese-pilot
npm install
npm run dev          # 開啟終端機顯示的網址，例如 http://localhost:5173
```

沒有 `.env.local` 時一律使用假資料（畫面右上角會顯示「假資料」）。資料只存在這台裝置的瀏覽器。

| 身分 | 登入資料（虛構） |
| --- | --- |
| 學生 | 班級代碼 `DEMO01`、學號 `01`（或 `02`、`03`）、PIN `1111`（`2222`、`3333`） |
| 教師（管理員） | `demo@pilot.test`／`demo1234` |

登入頁有「重設假資料」按鈕，可以回到初始狀態。在網址後加 `?mock` 也能強制使用假資料。

---

## B. Supabase 測試專案

請依照 **`DEPLOY.md`**（短版部署說明）操作；審查重點與已知風險見 **`REVIEW.md`**。

---

## 檔案位置

```
chinese-pilot/
├── .env.example                 前台環境變數範本（.env.local 不提交）
├── index.html / src/            前台（Vite）
├── public/data/                 TBCL 詞表、語法點表、示範教案（JSON）
├── docs/                        GitHub Pages 建置輸出（npm run build:pages）
└── supabase/
    ├── migrations/   001 資料表與 RLS、002 安全強化（評分、次數限制、AI 配額）
    ├── tests/        rls_test.sql、security_test.sql、concurrency_test.sh
    └── functions/    ai、roster、student-login，以及 tests/functions.test.ts
```
