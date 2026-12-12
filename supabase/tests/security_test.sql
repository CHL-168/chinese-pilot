-- 華語備課通 migration 002 測試：伺服器評分、次數限制、AI 配額、函式權限
-- 在 Supabase 測試專案的 SQL Editor 執行（先跑過 migration 001、002）。全部在交易中，最後 ROLLBACK。
-- 成功：最後顯示「ALL SECURITY TESTS PASSED」。

begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'sec-ta@pilot.test', '{}');
insert into public.classes (id, teacher_id, name, code) values
  ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-0000000000a1', '班級甲', 'SECTA1');
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000005a1', 'sec-sa1@students.pilot.test', '{"role":"student","class_id":"00000000-0000-0000-0000-00000000c0a0","student_no":"01"}');
insert into public.lessons (id, teacher_id, title, data) values
  ('00000000-0000-0000-0000-0000000001a0', '00000000-0000-0000-0000-0000000000a1', '評分測試',
   '{"units":[{"quiz":[{"type":"mc","ans":"市集"},{"type":"say","ans":"我去市集。"},{"type":"order","ans":"我去市集買水果。"}]}]}');
insert into public.assignments (id, lesson_id, class_id) values
  ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000001a0', '00000000-0000-0000-0000-00000000c0a0');

-- ---------- 評分：以學生身分作答 ----------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000005a1","role":"authenticated"}', true);
set local role authenticated;
insert into public.answers (assignment_id, student_id, qkey, answer, correct) values
  ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'u0q0', '超市', true),       -- 錯答卻聲稱答對
  ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'u0q1', '我去市集。', true), -- 口說題不自動計分
  ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'u0q2', '我去 市集 買水果', false), -- 空白與標點不影響
  ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'cando-0', 'yes', true),      -- 自評不計分
  ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'u9q9', '市集', true);        -- 不存在的題目
do $$ begin
  if (select correct from public.answers where qkey = 'u0q0') is not false then raise exception 'FAIL G1 不採用學生送來的 correct'; end if;
  if (select correct from public.answers where qkey = 'u0q1') is not null then raise exception 'FAIL G2 口說題不自動計分'; end if;
  if (select correct from public.answers where qkey = 'u0q2') is not true then raise exception 'FAIL G3 忽略空白與標點後比對'; end if;
  if (select correct from public.answers where qkey = 'cando-0') is not null then raise exception 'FAIL G4 自評不計分'; end if;
  if (select correct from public.answers where qkey = 'u9q9') is not null then raise exception 'FAIL G5 不存在的題目不計分'; end if;
end $$;
-- 改答：correct 重新判定，但第一次作答（練習成績）不變
update public.answers set answer = '市集', correct = false, first_correct = true, first_answer = '市集', attempts = 0 where qkey = 'u0q0';
do $$ begin
  if (select correct from public.answers where qkey = 'u0q0') is not true then raise exception 'FAIL G6 改答後由伺服器重新判定'; end if;
  if (select first_correct from public.answers where qkey = 'u0q0') is not false then raise exception 'FAIL G7 第一次作答的對錯不能被改'; end if;
  if (select first_answer from public.answers where qkey = 'u0q0') <> '超市' then raise exception 'FAIL G8 第一次作答內容不能被改'; end if;
  if (select attempts from public.answers where qkey = 'u0q0') <> 2 then raise exception 'FAIL G9 作答次數由伺服器累計'; end if;
end $$;
-- 用 upsert（前台實際的寫法）再答一次
insert into public.answers (assignment_id, student_id, qkey, answer, correct)
  values ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'u0q0', '咖啡店', true)
  on conflict (assignment_id, student_id, qkey) do update set answer = excluded.answer, correct = excluded.correct;
do $$ begin
  if (select correct from public.answers where qkey = 'u0q0') is not false then raise exception 'FAIL G10 upsert 也由伺服器判定'; end if;
  if (select attempts from public.answers where qkey = 'u0q0') <> 3 then raise exception 'FAIL G11 upsert 累計作答次數'; end if;
  if (select first_correct from public.answers where qkey = 'u0q0') is not false then raise exception 'FAIL G12 upsert 不改第一次成績'; end if;
end $$;

-- ---------- 一般使用者不能呼叫配額與次數限制函式 ----------
do $$ begin
  begin perform public.rate_take('login_acct', 'X', 900, 100); raise exception 'FAIL P1 登入者不能呼叫 rate_take';
  exception when insufficient_privilege then null; end;
  begin perform public.rate_clear('login_acct', 'X'); raise exception 'FAIL P2 登入者不能呼叫 rate_clear';
  exception when insufficient_privilege then null; end;
  begin perform public.ai_reserve('00000000-0000-0000-0000-0000000005a1', 'qa', 1000, 1000); raise exception 'FAIL P3 登入者不能自行保留 AI 額度';
  exception when insufficient_privilege then null; end;
  begin perform public.ai_finish(1, 0, false); raise exception 'FAIL P4 登入者不能結算 AI 額度';
  exception when insufficient_privilege then null; end;
  begin perform count(*) from public.rate_events; raise exception 'FAIL P5 登入者不能讀次數紀錄';
  exception when insufficient_privilege then null; end;
  begin insert into public.ai_usage (user_id, kind, status) values ('00000000-0000-0000-0000-0000000005a1', 'qa', 'failed');
    raise exception 'FAIL P6 登入者不能自己寫用量紀錄';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------- 次數限制（以 postgres 身分模擬後台函式） ----------
do $$ declare ok int := 0; i int; begin
  for i in 1..10 loop if public.rate_take('login_acct', 'SECTA1-01', 900, 8) then ok := ok + 1; end if; end loop;
  if ok <> 8 then raise exception 'FAIL R1 15 分鐘內只放行 8 次，實際 %', ok; end if;
  if public.rate_take('login_acct', 'SECTA1-02', 900, 8) is not true then raise exception 'FAIL R2 不同帳號分開計算'; end if;
  perform public.rate_clear('login_acct', 'SECTA1-01');
  if public.rate_take('login_acct', 'SECTA1-01', 900, 8) is not true then raise exception 'FAIL R3 清除後重新計算'; end if;
  update public.rate_events set created_at = now() - interval '16 minutes' where subject = 'SECTA1-02';
  for i in 1..8 loop if not public.rate_take('login_acct', 'SECTA1-02', 900, 8) then raise exception 'FAIL R4 超過時間窗的紀錄不計入'; end if; end loop;
end $$;

-- ---------- AI 配額 ----------
do $$ declare r1 bigint; r2 bigint; r3 bigint; begin
  r1 := public.ai_reserve('00000000-0000-0000-0000-0000000000a1', 'lesson', 2, 100);
  r2 := public.ai_reserve('00000000-0000-0000-0000-0000000000a1', 'lesson', 2, 100);
  begin r3 := public.ai_reserve('00000000-0000-0000-0000-0000000000a1', 'lesson', 2, 100); raise exception 'FAIL Q1 超過個人上限要拒絕';
  exception when others then if sqlerrm <> 'quota_user' then raise; end if; end;
  perform public.ai_finish(r1, 100, false);   -- OpenAI 失敗：退回
  r3 := public.ai_reserve('00000000-0000-0000-0000-0000000000a1', 'lesson', 2, 100);
  if r3 is null then raise exception 'FAIL Q2 失敗的呼叫要退回額度'; end if;
  perform public.ai_finish(r2, 100, true);
  perform public.ai_finish(r2, 0, false);     -- 已完成的不能再改成失敗來騙額度
  if (select status from public.ai_usage where id = r2) <> 'done' then raise exception 'FAIL Q3 已結算的紀錄不能再改'; end if;
  begin perform public.ai_reserve('00000000-0000-0000-0000-0000000005a1', 'qa', 100, 2); raise exception 'FAIL Q4 超過全專案上限要拒絕';
  exception when others then if sqlerrm <> 'quota_global' then raise; end if; end;
  begin perform public.ai_reserve(null, 'qa', 100, 100); raise exception 'FAIL Q5 沒有使用者不能保留';
  exception when others then if sqlerrm <> 'quota_args' then raise; end if; end;
end $$;

-- ---------- 後台函式（service_role）需要的權限 ----------
do $$ declare t text; begin
  foreach t in array array['profiles','classes','lessons','assignments','answers','recordings','scaffold_events','ai_usage','rate_events'] loop
    if not has_table_privilege('service_role', 'public.' || t, 'select,insert,update,delete') then raise exception 'FAIL S1 service_role 不能讀寫 %', t; end if;
  end loop;
  if not has_function_privilege('service_role', 'public.ai_reserve(uuid,text,int,int)', 'execute') then raise exception 'FAIL S2 service_role 不能呼叫 ai_reserve'; end if;
  if not has_function_privilege('service_role', 'public.rate_take(text,text,int,int)', 'execute') then raise exception 'FAIL S3 service_role 不能呼叫 rate_take'; end if;
end $$;

rollback;
select 'ALL SECURITY TESTS PASSED' as result;
