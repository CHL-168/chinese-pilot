#!/usr/bin/env bash
# 並發測試：同時送出 N 個 AI 額度保留，確認不會超過上限。
# 需要能直接連到資料庫的 psql（本機測試庫，或 Supabase 的 Session pooler 連線字串）。
# 用法：DATABASE_URL=postgres://... bash supabase/tests/concurrency_test.sh
# 會建立並刪除一個測試用 auth.users 帳號。
set -euo pipefail
: "${DATABASE_URL:?請設定 DATABASE_URL}"
U=00000000-0000-0000-0000-00000000cc01
N=${N:-20}; LIMIT=${LIMIT:-3}
psql "$DATABASE_URL" -qtA -v ON_ERROR_STOP=1 -c "insert into auth.users (id, email, raw_user_meta_data) values ('$U', 'concurrency-test@pilot.test', '{}') on conflict do nothing; delete from public.ai_usage where user_id = '$U';" >/dev/null
for i in $(seq 1 "$N"); do
  psql "$DATABASE_URL" -qtA -c "select public.ai_reserve('$U', 'test', $LIMIT, 100000);" >/dev/null 2>&1 &
done
wait
GOT=$(psql "$DATABASE_URL" -qtA -c "select count(*) from public.ai_usage where user_id = '$U';")
psql "$DATABASE_URL" -qtA -c "delete from auth.users where id = '$U';" >/dev/null
if [ "$GOT" = "$LIMIT" ]; then echo "PASS 並發 $N 個請求，只保留 $GOT 筆（上限 $LIMIT）"; else echo "FAIL 保留了 $GOT 筆，上限 $LIMIT"; exit 1; fi
