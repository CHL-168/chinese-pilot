-- 華語備課通　migration 003：讓後台函式（service_role）可以讀寫資料表
-- 新的 Supabase 專案不會自動把 public 結構的新資料表開放給 service_role，
-- 缺少這些權限時，ai／roster 函式讀取帳號角色會失敗（回 500）。
-- service_role 只在 Edge Functions 內使用，金鑰不會出現在前台。可重複執行。
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
