-- AI 示範音（Azure 臺灣華語語音）：用字數計算額度，與 AI 生成次數分開
create table if not exists public.tts_usage (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  chars int not null check (chars > 0),
  created_at timestamptz not null default now()
);
alter table public.tts_usage enable row level security; -- 沒有任何政策：只有後台函式能讀寫
create index if not exists tts_usage_created on public.tts_usage (created_at);

-- 保留字數額度：每人 24 小時、全平台本月（Azure 免費方案每月約 50 萬字）
create or replace function public.tts_reserve(p_user uuid, p_chars int, p_user_daily int, p_month int) returns bigint
language plpgsql security definer set search_path = public as $$
declare d int; m int; rid bigint;
begin
  if p_user is null or p_chars is null or p_chars <= 0 then raise exception 'quota_args'; end if;
  perform pg_advisory_xact_lock(hashtext('tts_quota'));
  select coalesce(sum(chars), 0) into m from tts_usage where created_at >= date_trunc('month', now());
  if m + p_chars > p_month then raise exception 'quota_month'; end if;
  select coalesce(sum(chars), 0) into d from tts_usage where user_id = p_user and created_at > now() - interval '24 hours';
  if d + p_chars > p_user_daily then raise exception 'quota_user'; end if;
  insert into tts_usage (user_id, chars) values (p_user, p_chars) returning id into rid;
  return rid;
end $$;
-- 合成失敗時退回字數
create or replace function public.tts_refund(p_id bigint, p_chars int) returns void
language sql security definer set search_path = public as $$
  update tts_usage set chars = greatest(1, chars - p_chars) where id = p_id;
$$;
revoke execute on function public.tts_reserve(uuid, int, int, int) from public, anon, authenticated;
revoke execute on function public.tts_refund(bigint, int) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.tts_reserve(uuid, int, int, int) to service_role';
    execute 'grant execute on function public.tts_refund(bigint, int) to service_role';
  end if;
end $$;
