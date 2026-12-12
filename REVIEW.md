# 部署前審查清單

目前狀態：**尚未執行任何 SQL、尚未部署函式。** 部署步驟見 `DEPLOY.md`。

## 要審查的檔案
| 檔案 | 用途 |
| --- | --- |
| `supabase/migrations/20261212000000_chinese_pilot_init.sql` | 資料表、新帳號自動建立 profile、RLS、私有錄音 bucket |
| `supabase/migrations/20261213000000_security_hardening.sql` | 伺服器評分、嘗試次數限制、AI 配額保留 |
| `supabase/migrations/20261214000000_service_role_grants.sql` | 開放資料表給後台函式（service_role）；新專案預設不開放 |
| `supabase/functions/ai/index.ts` | AI 代理 |
| `supabase/functions/roster/index.ts` | 教師與學生帳號管理 |
| `supabase/functions/student-login/index.ts` | 學生登入（有嘗試次數限制） |

## 設計重點
**身分與角色**
- `roster` 與 `ai` 都必須帶有效的登入憑證，角色一律從資料庫 `profiles.role` 讀取，不採用前台送來的資料。
- 只有角色為 `admin` 的帳號可以批次建立教師帳號；第一位管理員由專案擁有者在 SQL Editor 指定。
- 新帳號不管在 metadata 裡自稱什麼，都只會成為 teacher 或 student，不會成為 admin。
- 舊版的共用管理密碼 `ADMIN_SECRET` 已移除。

**跨班**
- 教師只能管理自己的班級：RLS 與 `roster` 都各檢查一次。

**學生登入**
- 學生密碼＝HMAC(`STUDENT_PEPPER`, 班級代碼:學號:PIN)。不知道伺服器密鑰，就無法繞過 `student-login` 直接向 Supabase Auth 猜 PIN。
- 嘗試次數：同一帳號 15 分鐘 8 次（登入成功後歸零）；同一 IP 15 分鐘 80 次。
- PIN 重設：每位教師每小時 30 次；同一位學生每小時 5 次。

**AI 配額**
- 呼叫 OpenAI 之前，先用 `ai_reserve` 在資料庫交易中保留額度。全域 advisory lock 讓所有保留動作依序進行，並發請求不會同時通過檢查。
- 呼叫失敗時退回額度；已經結算的紀錄不能再修改。
- 一般使用者不能呼叫 `ai_reserve`、`ai_finish`、`rate_take`、`rate_clear`，只有 service role 可以。
- 無法確認身分、角色或用量時一律拒絕，而且不會呼叫 OpenAI。

**大小限制**
- 整個請求最多 12MB；最多 12 個檔案，每個檔案（base64）最多 6MB；只接受 JPG、PNG、WebP 與 PDF。
- 提示字數：教師最多 60,000 字，學生最多 1,500 字。
- AI 輸出上限：`ocr` 6,000、`lesson` 8,000、`unit` 6,000、`qa` 400 tokens。

**評分**
- 由資料庫觸發器依教案答案判定對錯；學生送來的 `correct` 一律被覆寫。
- 第一次作答記在 `first_correct`，之後改答無法變更，作答次數由伺服器累計。
- 教師後台明確標示「練習回饋，非正式成績」，因為學生端看得到題目答案。

## 測試（2026-12-12 在 Claude 的雲端環境實際執行）
| 測試 | 怎麼跑 | 結果 |
| --- | --- | --- |
| `supabase/tests/rls_test.sql`（35 項）：登入、角色、跨班、Storage 路徑 | 本機 PostgreSQL 16，加上模擬的 `auth`／`storage` 結構 | 通過 |
| `supabase/tests/security_test.sql`（27 項）：評分、函式權限、次數限制、配額 | 同上 | 通過 |
| `supabase/tests/concurrency_test.sh`：25 個並發請求、個人上限 3 | 同上，25 個 psql 連線同時呼叫 | 通過，只保留 3 筆 |
| `supabase/tests/functions.test.ts`（21 項）：三個函式的身分、角色、跨班、次數、大小、配額、錯誤處理 | Deno 2.9，資料庫、Auth、OpenAI 都用假物件取代 | 通過 |
| `deno check` 三個函式 | Deno 2.9 | 通過 |
| 前台瀏覽器測試（假資料模式）：登入鎖定、伺服器判分、管理員建立教師、一般教師看不到管理區、跨班、非正式成績標示 | Playwright + Chromium | 通過 |

反向驗證（確認測試真的抓得到問題）：
- 停用評分觸發器 → `security_test` 在 G1 失敗。
- 讓 authenticated 可以呼叫 `ai_reserve` → 在 P3 失敗。
- 拿掉 advisory lock → 25 個並發請求保留了 24 筆（上限 3），並發測試失敗。

**還沒有實際跑過的部分**
- 在真實 Supabase 專案上執行 SQL 測試。
- 三個函式實際部署後的端對端呼叫，包括真實的 Auth、真實的 OpenAI，以及 Supabase 閘道的 Verify JWT 行為。
- 在真實資料庫上跑並發測試。若要跑，需要用 Session pooler 連線字串執行 `concurrency_test.sh`。

## 已知風險
1. 有人故意輸入錯誤的 PIN，可以讓某位學生的帳號被鎖 15 分鐘。解法是請老師重設 PIN，或等 15 分鐘。**（2026-12-12 專案負責人決定：接受，維持同一帳號 15 分鐘 8 次的設定。）**
2. 學生 PIN 只有 4 位數，靠次數限制與伺服器密鑰保護；正式上線建議改成 6 位數。
3. `STUDENT_PEPPER` 外洩時，必須更換密鑰並重設所有學生的 PIN。
4. CORS 設為 `*`。函式仍然需要登入或受次數限制；正式上線建議改成只允許前台網域。
5. 重新錄音時，舊的音檔會留在 Storage。
6. `ai_reserve` 使用全域鎖，每次保留只需要幾毫秒，以目前的規模（10 位教師）沒有影響。
