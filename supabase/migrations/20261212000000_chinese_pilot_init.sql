-- 華語備課通（chinese-pilot）資料庫結構　migration 001
-- 用法：Supabase 測試專案 → SQL Editor → New query → 貼上全文 → Run（可重複執行）
-- 內容：8 張資料表、新帳號自動建立 profile、權限輔助函式、RLS、私有錄音 bucket

create extension if not exists pgcrypto;

-- ---------- 資料表 ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'teacher' check (role in ('admin','teacher','student')),
  display_name text,
  class_id uuid,
  student_no text,
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  tbcl int not null default 2 check (tbcl between 1 and 7),
  created_at timestamptz not null default now()
);

do $$ begin
  alter table public.profiles add constraint profiles_class_fk
    foreign key (class_id) references public.classes(id) on delete cascade;
exception when duplicate_object then null; end $$;

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default '未命名單元',
  tbcl int,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (lesson_id, class_id)
);

create table if not exists public.answers (
  id bigint generated always as identity primary key,
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  qkey text not null,
  answer text,
  correct boolean,
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id, qkey)
);

create table if not exists public.recordings (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  item_key text not null,
  item_text text,
  path text not null,
  duration real,
  score jsonb,
  feedback text,
  created_at timestamptz not null default now(),
  scored_at timestamptz
);

create table if not exists public.scaffold_events (
  id bigint generated always as identity primary key,
  assignment_id uuid references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text,
  tokens int,
  created_at timestamptz not null default now()
);

-- ---------- 新帳號自動建立 profile ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, display_name, class_id, student_no)
  values (
    new.id,
    case when new.raw_user_meta_data->>'role' = 'student' then 'student' else 'teacher' end,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data->>'class_id', '')::uuid,
    new.raw_user_meta_data->>'student_no'
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 權限輔助函式 ----------
create or replace function public.is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('teacher','admin'));
$$;

create or replace function public.my_class_id() returns uuid
language sql stable security definer set search_path = public as $$
  select class_id from profiles where id = auth.uid();
$$;

create or replace function public.owns_class(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from classes where id = cid and teacher_id = auth.uid());
$$;

create or replace function public.owns_lesson(lid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from lessons where id = lid and teacher_id = auth.uid());
$$;

create or replace function public.assignment_class(aid uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select class_id from assignments where id = aid;
$$;

create or replace function public.student_in_my_class(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles p join classes c on c.id = p.class_id
                 where p.id = sid and c.teacher_id = auth.uid());
$$;

-- ---------- 教案更新時間 ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists lessons_touch on public.lessons;
create trigger lessons_touch before update on public.lessons
  for each row execute function public.touch_updated_at();

-- ---------- 資料表權限：只開放給登入者，未登入（anon）一律拒絕 ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- ---------- 列層級權限（RLS） ----------
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.lessons enable row level security;
alter table public.assignments enable row level security;
alter table public.answers enable row level security;
alter table public.recordings enable row level security;
alter table public.scaffold_events enable row level security;
alter table public.ai_usage enable row level security;

drop policy if exists p_profiles_sel on public.profiles;
create policy p_profiles_sel on public.profiles for select
  using (id = auth.uid() or public.student_in_my_class(id));

drop policy if exists p_classes_teacher on public.classes;
create policy p_classes_teacher on public.classes for all
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid() and public.is_teacher());
drop policy if exists p_classes_student on public.classes;
create policy p_classes_student on public.classes for select
  using (id = public.my_class_id());

drop policy if exists p_lessons_teacher on public.lessons;
create policy p_lessons_teacher on public.lessons for all
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid() and public.is_teacher());
drop policy if exists p_lessons_student on public.lessons;
create policy p_lessons_student on public.lessons for select
  using (exists (select 1 from assignments a where a.lesson_id = lessons.id and a.class_id = public.my_class_id()));

drop policy if exists p_assign_teacher on public.assignments;
create policy p_assign_teacher on public.assignments for all
  using (public.owns_class(class_id))
  with check (public.owns_class(class_id) and public.owns_lesson(lesson_id));
drop policy if exists p_assign_student on public.assignments;
create policy p_assign_student on public.assignments for select
  using (class_id = public.my_class_id());

drop policy if exists p_answers_student on public.answers;
create policy p_answers_student on public.answers for all
  using (student_id = auth.uid())
  with check (student_id = auth.uid() and public.assignment_class(assignment_id) = public.my_class_id());
drop policy if exists p_answers_teacher on public.answers;
create policy p_answers_teacher on public.answers for select
  using (public.owns_class(public.assignment_class(assignment_id)));

drop policy if exists p_rec_student on public.recordings;
drop policy if exists p_rec_student_sel on public.recordings;
create policy p_rec_student_sel on public.recordings for select
  using (student_id = auth.uid());
drop policy if exists p_rec_student_ins on public.recordings;
create policy p_rec_student_ins on public.recordings for insert
  with check (student_id = auth.uid() and score is null and feedback is null and scored_at is null
              and public.assignment_class(assignment_id) = public.my_class_id());
drop policy if exists p_rec_student_del on public.recordings;
create policy p_rec_student_del on public.recordings for delete
  using (student_id = auth.uid());
drop policy if exists p_rec_teacher_sel on public.recordings;
create policy p_rec_teacher_sel on public.recordings for select
  using (public.owns_class(public.assignment_class(assignment_id)));
drop policy if exists p_rec_teacher_upd on public.recordings;
create policy p_rec_teacher_upd on public.recordings for update
  using (public.owns_class(public.assignment_class(assignment_id)))
  with check (public.owns_class(public.assignment_class(assignment_id)));

drop policy if exists p_scaf_student on public.scaffold_events;
create policy p_scaf_student on public.scaffold_events for insert
  with check (student_id = auth.uid());
drop policy if exists p_scaf_teacher on public.scaffold_events;
create policy p_scaf_teacher on public.scaffold_events for select
  using (student_id = auth.uid() or public.student_in_my_class(student_id));

drop policy if exists p_usage_sel on public.ai_usage;
create policy p_usage_sel on public.ai_usage for select using (user_id = auth.uid());

-- ---------- 錄音儲存空間 ----------
insert into storage.buckets (id, name, public) values ('audio', 'audio', false)
  on conflict (id) do nothing;

-- 路徑：rec/<assignment_id>/<student_id>/<檔名>（學生錄音）；model/<teacher_id>/<檔名>（教師示範錄音）
drop policy if exists p_audio_insert on storage.objects;
create policy p_audio_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'audio' and (
    ((storage.foldername(name))[1] = 'rec' and (storage.foldername(name))[3] = auth.uid()::text
      and public.assignment_class(((storage.foldername(name))[2])::uuid) = public.my_class_id())
    or ((storage.foldername(name))[1] = 'model' and (storage.foldername(name))[2] = auth.uid()::text and public.is_teacher())
  ));

drop policy if exists p_audio_select on storage.objects;
create policy p_audio_select on storage.objects for select to authenticated
  using (bucket_id = 'audio' and (
    (storage.foldername(name))[1] = 'model'
    or ((storage.foldername(name))[1] = 'rec' and (storage.foldername(name))[3] = auth.uid()::text)
    or ((storage.foldername(name))[1] = 'rec' and public.owns_class(public.assignment_class(((storage.foldername(name))[2])::uuid)))
  ));

-- 錄音檔大小上限 10MB、只收音訊
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['audio/webm','audio/mp4','audio/aac','audio/mpeg','audio/ogg','audio/x-m4a']
  where id = 'audio';
