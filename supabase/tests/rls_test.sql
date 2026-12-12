-- 華語備課通 RLS 測試（在 Supabase 測試專案的 SQL Editor 執行；先跑過 migration）
-- 全部包在一個交易裡，最後 ROLLBACK：不會留下任何測試資料。
-- 成功：最後顯示「ALL RLS TESTS PASSED」。失敗：會顯示「FAIL Tn …」並停止。
-- 角色：教師甲（班級甲、教案甲）、教師乙（班級乙、教案乙）、學生甲1、學生甲2（班級甲）、學生乙1（班級乙）

begin;

-- ---------- 建立測試資料（以 postgres 身分） ----------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'rls-ta@pilot.test', '{"display_name":"教師甲"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'rls-tb@pilot.test', '{"display_name":"教師乙"}');
insert into public.classes (id, teacher_id, name, code, tbcl) values
  ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-0000000000a1', '班級甲', 'RLSTA1', 2),
  ('00000000-0000-0000-0000-00000000c0b0', '00000000-0000-0000-0000-0000000000b1', '班級乙', 'RLSTB1', 4);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000005a1', 'rls-sa1@students.pilot.test', '{"role":"student","class_id":"00000000-0000-0000-0000-00000000c0a0","student_no":"01"}'),
  ('00000000-0000-0000-0000-0000000005a2', 'rls-sa2@students.pilot.test', '{"role":"student","class_id":"00000000-0000-0000-0000-00000000c0a0","student_no":"02"}'),
  ('00000000-0000-0000-0000-0000000005b1', 'rls-sb1@students.pilot.test', '{"role":"student","class_id":"00000000-0000-0000-0000-00000000c0b0","student_no":"01"}'),
  ('00000000-0000-0000-0000-0000000000e1', 'rls-evil@pilot.test', '{"role":"admin"}');
insert into public.lessons (id, teacher_id, title, data) values
  ('00000000-0000-0000-0000-0000000001a0', '00000000-0000-0000-0000-0000000000a1', '教案甲', '{}'),
  ('00000000-0000-0000-0000-0000000001b0', '00000000-0000-0000-0000-0000000000b1', '教案乙', '{}');
insert into public.assignments (id, lesson_id, class_id) values
  ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000001a0', '00000000-0000-0000-0000-00000000c0a0'),
  ('00000000-0000-0000-0000-0000000002b0', '00000000-0000-0000-0000-0000000001b0', '00000000-0000-0000-0000-00000000c0b0');

do $$ begin
  if (select role from public.profiles where id = '00000000-0000-0000-0000-0000000005a1') <> 'student' then raise exception 'FAIL T0a 學生 metadata 沒有建立 student profile'; end if;
  if (select role from public.profiles where id = '00000000-0000-0000-0000-0000000000e1') <> 'teacher' then raise exception 'FAIL T0b metadata 自稱 admin 不應該得到 admin'; end if;
end $$;

-- ---------- 學生甲1 ----------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000005a1","role":"authenticated"}', true);
set local role authenticated;
do $$ begin
  if (select count(*) from public.classes) <> 1 then raise exception 'FAIL T1 學生只能看到自己的班級'; end if;
  if (select count(*) from public.lessons) <> 1 then raise exception 'FAIL T2 學生只能看到派給自己班級的教案'; end if;
  if (select count(*) from public.assignments) <> 1 then raise exception 'FAIL T3 學生只能看到自己班級的派發'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FAIL T4 學生只能看到自己的 profile'; end if;
end $$;
insert into public.answers (assignment_id, student_id, qkey, answer, correct)
  values ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'u0q0', '市集', true);
insert into public.recordings (id, assignment_id, student_id, item_key, item_text, path)
  values ('00000000-0000-0000-0000-0000000003a1', '00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'text-0', '測試', 'rec/x');
insert into public.scaffold_events (assignment_id, student_id, kind)
  values ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'py:on');
do $$ begin
  begin
    insert into public.answers (assignment_id, student_id, qkey) values ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a2', 'u0q0');
    raise exception 'FAIL T5 學生不能替同學寫答案';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.answers (assignment_id, student_id, qkey) values ('00000000-0000-0000-0000-0000000002b0', '00000000-0000-0000-0000-0000000005a1', 'u0q0');
    raise exception 'FAIL T6 學生不能寫入別班的派發';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.recordings (assignment_id, student_id, item_key, path, score)
      values ('00000000-0000-0000-0000-0000000002a0', '00000000-0000-0000-0000-0000000005a1', 'v-0', 'rec/y', '{"tone":5}');
    raise exception 'FAIL T7 學生上傳時不能自帶分數';
  exception when insufficient_privilege then null; end;
  update public.recordings set score = '{"tone":5}' where id = '00000000-0000-0000-0000-0000000003a1';
  if (select score from public.recordings where id = '00000000-0000-0000-0000-0000000003a1') is not null then raise exception 'FAIL T8 學生不能修改分數'; end if;
  begin
    insert into public.classes (teacher_id, name) values ('00000000-0000-0000-0000-0000000005a1', '學生自建班級');
    raise exception 'FAIL T9 學生不能建立班級';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.lessons (teacher_id, data) values ('00000000-0000-0000-0000-0000000005a1', '{}');
    raise exception 'FAIL T10 學生不能建立教案';
  exception when insufficient_privilege then null; end;
  update public.profiles set role = 'teacher' where id = '00000000-0000-0000-0000-0000000005a1';
  if (select role from public.profiles where id = '00000000-0000-0000-0000-0000000005a1') <> 'student' then raise exception 'FAIL T11 學生不能把自己改成教師'; end if;
  -- 錄音檔路徑
  begin
    insert into storage.objects (bucket_id, name) values ('audio', 'rec/00000000-0000-0000-0000-0000000002a0/00000000-0000-0000-0000-0000000005a1/ok.webm');
  exception when insufficient_privilege then raise exception 'FAIL T12 學生應該可以上傳自己的錄音'; end;
  begin
    insert into storage.objects (bucket_id, name) values ('audio', 'rec/00000000-0000-0000-0000-0000000002a0/00000000-0000-0000-0000-0000000005a2/x.webm');
    raise exception 'FAIL T13 學生不能上傳到同學的資料夾';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('audio', 'rec/00000000-0000-0000-0000-0000000002b0/00000000-0000-0000-0000-0000000005a1/x.webm');
    raise exception 'FAIL T14 學生不能上傳到別班的派發';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---------- 學生甲2：看不到同學的資料 ----------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000005a2","role":"authenticated"}', true);
set local role authenticated;
do $$ begin
  if (select count(*) from public.answers) <> 0 then raise exception 'FAIL T15 學生看不到同學的答案'; end if;
  if (select count(*) from public.recordings) <> 0 then raise exception 'FAIL T16 學生看不到同學的錄音'; end if;
  if (select count(*) from storage.objects where bucket_id = 'audio') <> 0 then raise exception 'FAIL T17 學生不能讀同學的錄音檔'; end if;
end $$;
reset role;

-- ---------- 教師甲 ----------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
do $$ begin
  if (select count(*) from public.classes) <> 1 then raise exception 'FAIL T18 教師只能看到自己的班級'; end if;
  if (select count(*) from public.lessons) <> 1 then raise exception 'FAIL T19 教師只能看到自己的教案'; end if;
  if (select count(*) from public.profiles where role = 'student') <> 2 then raise exception 'FAIL T20 教師只能看到自己班上的學生'; end if;
  if (select count(*) from public.answers) <> 1 then raise exception 'FAIL T21 教師看得到自己班的答案'; end if;
  if (select count(*) from public.scaffold_events) <> 1 then raise exception 'FAIL T22 教師看得到自己班的鷹架紀錄'; end if;
  if (select count(*) from storage.objects where bucket_id = 'audio') <> 1 then raise exception 'FAIL T23 教師聽得到自己班的錄音檔'; end if;
  update public.recordings set score = '{"tone":4}', feedback = '很好' where id = '00000000-0000-0000-0000-0000000003a1';
  if (select score->>'tone' from public.recordings where id = '00000000-0000-0000-0000-0000000003a1') <> '4' then raise exception 'FAIL T24 教師可以評分'; end if;
  update public.answers set answer = '竄改';
  if (select answer from public.answers limit 1) <> '市集' then raise exception 'FAIL T25 教師不能竄改學生答案'; end if;
  begin
    insert into public.assignments (lesson_id, class_id) values ('00000000-0000-0000-0000-0000000001b0', '00000000-0000-0000-0000-00000000c0a0');
    raise exception 'FAIL T26 教師不能派發別人的教案';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.assignments (lesson_id, class_id) values ('00000000-0000-0000-0000-0000000001a0', '00000000-0000-0000-0000-00000000c0b0');
    raise exception 'FAIL T27 教師不能派發到別人的班級';
  exception when insufficient_privilege then null; end;
  insert into public.classes (teacher_id, name) values ('00000000-0000-0000-0000-0000000000a1', '新班級');
  begin
    insert into storage.objects (bucket_id, name) values ('audio', 'model/00000000-0000-0000-0000-0000000000a1/demo.m4a');
  exception when insufficient_privilege then raise exception 'FAIL T28 教師應該可以上傳示範錄音'; end;
end $$;
reset role;

-- ---------- 教師乙：看不到甲班的任何資料 ----------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
set local role authenticated;
do $$ begin
  if (select count(*) from public.answers) <> 0 then raise exception 'FAIL T29 教師乙看不到甲班答案'; end if;
  if (select count(*) from public.recordings) <> 0 then raise exception 'FAIL T30 教師乙看不到甲班錄音'; end if;
  update public.recordings set score = '{"tone":1}';
  if (select count(*) from public.profiles where role = 'student') <> 1 then raise exception 'FAIL T31 教師乙只看得到乙班學生'; end if;
end $$;
reset role;

-- ---------- 未登入（anon） ----------
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
do $$ begin
  begin
    perform count(*) from public.classes;
    raise exception 'FAIL T32 未登入不能讀資料表';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

do $$ begin
  if (select score->>'tone' from public.recordings where id = '00000000-0000-0000-0000-0000000003a1') <> '4' then raise exception 'FAIL T33 教師乙不應該改到甲班分數'; end if;
end $$;

rollback;
select 'ALL RLS TESTS PASSED' as result;
