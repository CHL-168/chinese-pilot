# 後台與部署界線

- 此分支只供審查，**不會部署至正式站**。正式來源 CHL-168/chinese_learning 的 GitHub Pages 保持現有入口；R97 正式來源 commit `d740dd609dd65518ec3275c567e8e91dd200f6fd` 的 launch.html SHA-256：`0ab22f64a5f2f2c771c933c1e5ccfa0fc705b53f97a92caec390e0eb194f00f3`。審查版為遵守無金鑰要求，前端 host/key 使用無效假設定，因此 byte hash 不同。
- Supabase 正式專案 chinese-pilot；這份庫不含任何 production 憑證、資料庫匯出、教師/學生帳密或私人圖音。
- R97 與 R96 只改前端，不新增 DB 或 Edge。R95 同樣只改前端。R94 已套用獨立簡報核准與班級共用座號入口的兩份增量 SQL：`huayu-tongtongtong/supabase/huayu_deck_snapshot_r94.sql`、`huayu_class_seat_portal.sql`，正式庫可查得核准版本、草稿、教材庫和八個 class seat 函式。R94 部署 huayu-fixed-accounts v2、huayu-class-seat v1，均 ACTIVE。沒有在本次審查版新部署。
- 2026/12/28 06:36 已只讀查核 production ACTIVE（slug/version）：huayu-assessment-tts v3、huayu-azure-tts v5、huayu-class-seat v1、huayu-exam-batch v13、huayu-slide-media v7、huayu-seat-access v6、huayu-fixed-accounts v2、huayu-materials v3、huayu-teaching-draft v18、huayu-tbcl v7、huayu-launch v15。這十一項對應原始碼均在 `huayu-tongtongtong/supabase/functions/`。另外歷史 Vite app 的 ai v11、roster v5、student-login v5、tts v4 仍 ACTIVE；其較早原始碼保留在原 chinese-pilot main，不屬於 R97 前端發佈內容，未核對其 deployed bytes。
- DB SQL：`huayu-tongtongtong/supabase/` 的 63 份增量 SQL（及 manual/）為既有正式產品原始碼，不是一鍵重建整個 production 的單一 migration chain。R94 isolated backend harness 可用真實本機 Auth/Storage/Edge 驗證關鍵流程，但缺歷史基礎 DDL、實際資料與舊函式，不能稱為完整 production clone。不要直接全數 apply；新測試專案應先逐項審核前置 schema、RLS、角色與 storage buckets。此 branch 未包含 remote schema dump 或 secrets。
- 真實後台必須由專案管理員安全設定 URL、公開 client key、Auth、RLS、Edge Secrets（AI、Azure / OpenAI TTS 等）、Storage；本審查 branch 不提供這些值，亦不可把 service_role、API token、資料庫密碼置於前端或 Git。實際測試使用獨立測試帳戶、假名冊與專案；不可擅自發放給真實學生。
