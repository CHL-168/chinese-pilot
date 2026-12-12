-- 華語備課通　migration 002：安全強化（在 001 之後執行；可重複執行）
-- 1. 作答由伺服器評分（不採用學生端送來的 correct），保留第一次作答作為練習成績
-- 2. 嘗試次數限制（學生登入、PIN 重設）：只有 service role 能呼叫
-- 3. AI 配額：在交易中先保留額度再呼叫 OpenAI，避免並發超額
-- 4. 第一位管理員由專案擁有者在 SQL Editor 指定（見 DEPLOY.md）

-- ---------- 1. 伺服器評分 ----------
alter table public.answers add column if not exists first_answer text;
alter table public.answers add column if not exists first_correct boolean;
alter table public.answers add column if not exists attempts int not null default 0;

create or replace function public.norm_answer(t text) returns text
language sql immutable set search_path = public as $$
  select regexp_replace(coalesce(t, ''), '[[:space:]，。！？、,.!?；;：:「」『』"''（）()]', '', 'g');
$$;

create or replace function public.grade_answer() returns trigger
language plpgsql security definer set search_path = public as $$
declare d jsonb; m text[]; q jsonb;
begin
  if tg_op = 'UPDATE' then
    -- 不允許改動歸屬欄位
    new.assignment_id := old.assignment_id; new.student_id := old.student_id; new.qkey := old.qkey;
  end if;
  select l.data into d from assignments a join lessons l on l.id = a.lesson_id where a.id = new.assignment_id;
  m := regexp_match(new.qkey, '^u([0-9]+)q([0-9]+)$');
  if m is null or d is null then
    new.correct := null;                                   -- 自評（cando-*）等不計分
  else
    q := d -> 'units' -> (m[1]::int) -> 'quiz' -> (m[2]::int);
    if q is null or coalesce(q ->> 'type', '') = 'say' or coalesce(q ->> 'ans', '') = '' then
      new.correct := null;
    else
      new.correct := norm_answer(new.answer) = norm_answer(q ->> 'ans');
    end if;
  end if;
  if tg_op = 'INSERT' then
    new.first_answer := new.answer; new.first_correct := new.correct; new.attempts := 1;
  else
    new.first_answer := old.first_answer; new.first_correct := old.first_correct; new.attempts := old.attempts + 1;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists answers_grade on public.answers;
create trigger answers_grade before insert or update on public.answers
  for each row execute function public.grade_answer();

-- ---------- 2. 嘗試次數限制 ----------
create table if not exists public.rate_events (
  id bigint generated always as identity primary key,
  kind text not null,
  subject text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_events_lookup on public.rate_events (kind, subject, created_at);
alter table public.rate_events enable row level security;   -- 沒有任何 policy：只有 service role 可讀寫
revoke all on public.rate_events from anon, authenticated;

-- 在視窗內未達上限就記一筆並回傳 true；達上限回傳 false。以 advisory lock 序列化同一對象。
create or replace function public.rate_take(p_kind text, p_subject text, p_window_secs int, p_max int) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext('rate:' || p_kind || ':' || p_subject));
  select count(*) into n from rate_events
    where kind = p_kind and subject = p_subject and created_at > now() - make_interval(secs => p_window_secs);
  if n >= p_max then return false; end if;
  insert into rate_events (kind, subject) values (p_kind, p_subject);
  return true;
end $$;

create or replace function public.rate_clear(p_kind text, p_subject text) returns void
language sql security definer set search_path = public as $$
  delete from rate_events where kind = p_kind and subject = p_subject;
$$;

-- ---------- 3. AI 配額 ----------
alter table public.ai_usage add column if not exists status text not null default 'done'
  check (status in ('reserved', 'done', 'failed'));
create index if not exists ai_usage_recent on public.ai_usage (created_at, user_id);

-- 保留一次額度：超過個人或全專案 24 小時上限就拋出 quota_user／quota_global。
-- 全域 advisory lock 讓所有保留動作依序進行，並發請求不會同時通過檢查。
create or replace function public.ai_reserve(p_user uuid, p_kind text, p_user_limit int, p_global_limit int) returns bigint
language plpgsql security definer set search_path = public as $$
declare n int; g int; rid bigint;
begin
  if p_user is null or p_user_limit is null or p_global_limit is null then raise exception 'quota_args'; end if;
  perform pg_advisory_xact_lock(hashtext('ai_quota'));
  select count(*) into g from ai_usage
    where created_at > now() - interval '24 hours' and status in ('reserved', 'done');
  if g >= p_global_limit then raise exception 'quota_global'; end if;
  select count(*) into n from ai_usage
    where user_id = p_user and created_at > now() - interval '24 hours' and status in ('reserved', 'done');
  if n >= p_user_limit then raise exception 'quota_user'; end if;
  insert into ai_usage (user_id, kind, status) values (p_user, p_kind, 'reserved') returning id into rid;
  return rid;
end $$;

-- 呼叫結束：成功記為 done（計入額度）；OpenAI 失敗記為 failed（退回額度）
create or replace function public.ai_finish(p_id bigint, p_tokens int, p_ok boolean) returns void
language sql security definer set search_path = public as $$
  update ai_usage set status = case when p_ok then 'done' else 'failed' end, tokens = p_tokens
  where id = p_id and status = 'reserved';
$$;

-- ---------- 只有後台函式（service role）能呼叫上述函式 ----------
revoke execute on function public.rate_take(text, text, int, int) from public, anon, authenticated;
revoke execute on function public.rate_clear(text, text) from public, anon, authenticated;
revoke execute on function public.ai_reserve(uuid, text, int, int) from public, anon, authenticated;
revoke execute on function public.ai_finish(bigint, int, boolean) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.rate_take(text, text, int, int) to service_role';
    execute 'grant execute on function public.rate_clear(text, text) to service_role';
    execute 'grant execute on function public.ai_reserve(uuid, text, int, int) to service_role';
    execute 'grant execute on function public.ai_finish(bigint, int, boolean) to service_role';
    execute 'grant select, insert, delete on public.rate_events to service_role';
  end if;
end $$;
-- 觸發器用的函式不需要讓使用者直接呼叫
revoke execute on function public.grade_answer() from public, anon, authenticated;
