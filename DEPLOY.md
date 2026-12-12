# 部署說明（短版）

適用於 Supabase **測試專案**。有兩種做法：**A. 用 Supabase CLI**（建議，指令在您自己的電腦上執行）；**B. 在 Supabase 後台網頁逐步操作**（下方第 1–7 節）。

## A. 用 Supabase CLI 部署

先決條件：已安裝 Supabase CLI（`npm i -g supabase` 或 `brew install supabase/tap/supabase`），並已解壓縮 ZIP。
`supabase/config.jsonc` 已經準備好，**不需要再執行 `supabase init`**；執行的話會覆蓋設定。

```bash
cd chinese-pilot
supabase login                                   # 開瀏覽器登入
supabase link --project-ref gwfgsooznfdhouzvyjnl # 會要求輸入資料庫密碼：只在終端機輸入

# 1. 資料庫：先看會套用哪些 migration，確認後再套用
supabase db push --dry-run
supabase db push

# 2. Secrets：在終端機輸入，不要貼在任何對話或文件
read -s OPENAI_API_KEY && supabase secrets set OPENAI_API_KEY="$OPENAI_API_KEY" && unset OPENAI_API_KEY
supabase secrets set STUDENT_PEPPER="$(openssl rand -hex 32)"   # 只設定一次，之後不要更改

# 3. 函式：ai、roster 保持 JWT 驗證；student-login 關閉（原因見第 4 節）
supabase functions deploy ai roster --use-api
supabase functions deploy student-login --no-verify-jwt --use-api
```

接著照下方 **第 1 節第 2 點**（在 SQL Editor 執行兩份測試）、**第 2 節**（確認已關閉公開註冊）、**第 5 節**（第一位管理員）、**第 7 節**（手動檢查）完成。

---

## B. 在後台網頁操作

## 1. 資料庫（SQL Editor）
1. 依序執行三份 migration：
   - `supabase/migrations/20261212000000_chinese_pilot_init.sql`
   - `supabase/migrations/20261213000000_security_hardening.sql`
   - `supabase/migrations/20261214000000_service_role_grants.sql`（新專案必須執行，否則函式讀不到資料表）
2. 依序執行兩份測試：
   - `supabase/tests/rls_test.sql`：最後應顯示 `ALL RLS TESTS PASSED`
   - `supabase/tests/security_test.sql`：最後應顯示 `ALL SECURITY TESTS PASSED`

   兩份測試都會在結束時撤銷所有變更，不會留下資料。任何一項失敗都先停下來，不要往下做。

## 2. 關閉公開註冊
Authentication → Sign In / Providers → 關閉 **Allow new users to sign up**。
這一步一定要在建立任何帳號之前完成。

## 3. Secrets（Edge Functions → Secrets）
| 名稱 | 值 |
| --- | --- |
| `OPENAI_API_KEY` | OpenAI 金鑰 |
| `STUDENT_PEPPER` | 32 字元以上的隨機字串，例如用 `openssl rand -hex 32` 產生。之後不要更改：改了以後，所有學生都要重設 PIN 才能登入。 |
| `DAILY_LIMIT` | 可省略。每個帳號 24 小時內的 AI 呼叫上限，預設 40 |
| `GLOBAL_DAILY_LIMIT` | 可省略。整個專案 24 小時內的 AI 呼叫上限，預設 200 |
| `OPENAI_MODEL` | 可省略。預設 `gpt-4.1-mini` |

不需要 `ADMIN_SECRET`，舊版的共用管理密碼已經移除。

## 4. 部署三個函式（Edge Functions → Deploy → Via Editor）
| 函式名稱 | 程式碼 | Verify JWT |
| --- | --- | --- |
| `ai` | `supabase/functions/ai/index.ts` | **開啟** |
| `roster` | `supabase/functions/roster/index.ts` | **開啟** |
| `student-login` | `supabase/functions/student-login/index.ts` | **關閉** |

為什麼 `student-login` 要關閉 Verify JWT：學生呼叫它的時候還沒登入，手上沒有 JWT。它靠三道防線保護：
- 同一個學生帳號 15 分鐘內最多嘗試 8 次。
- 同一個 IP 15 分鐘內最多嘗試 80 次。
- 學生密碼由 `STUDENT_PEPPER` 推導，不知道這個密鑰就無法繞過這個函式、直接向 Supabase Auth 猜 PIN。

## 5. 第一位管理員（後台流程）
1. Authentication → Users → **Add user**：輸入您的 Email 和密碼，勾選 Auto Confirm。
2. SQL Editor 執行（把 Email 換成您的）：
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = '您的 Email');
   ```
3. 之後的教師帳號都由這位管理員登入前台，在首頁的「管理員」區塊建立。

## 6. 連接前台
在專案根目錄的 `.env.local` 填入以下三行，再執行 `npm run dev`：
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_DATA_MODE=supabase`

## 7. 上線前的手動檢查
- [ ] 管理員可以建立教師帳號；一般教師的首頁看不到「管理員」區塊。
- [ ] 教師 A 打不開教師 B 的班級，也看不到 B 的成果頁。
- [ ] 學生登入：錯誤 8 次後被擋；教師重設 PIN 後，可以用新的 PIN 登入。
- [ ] 學生作答後，成果頁顯示伺服器判定的對錯，並標示「非正式成績」。
- [ ] 產生一份教案後，到 Table Editor → `ai_usage` 確認紀錄的狀態是 `done`。

## 8. 前台上線（GitHub Pages）
網址：`https://chl-168.github.io/chinese-pilot/`

1. 確認 `.env.local` 填的是要上線的 Project URL 與 Publishable key，`VITE_DATA_MODE=supabase`。
2. `npm run build:pages`：輸出到 `docs/`。這個資料夾會提交到 Git，GitHub Pages 直接提供它。
3. 第一次設定：GitHub 儲存庫 → Settings → Pages → Source 選「Deploy from a branch」，Branch 選 `main`、資料夾選 `/docs`，按 Save。
4. 提交 `docs/` 並合併到 main 之後，約 1–2 分鐘生效。

`docs/` 內只有可以公開的 Project URL 與 Publishable key。每次修改前台後，都要重新執行第 2 步。
