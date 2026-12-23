-- ============================================================================
-- TNPSC வெற்றி (TNPSC Vetri) — Complete Supabase PostgreSQL Schema (Hardened)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Helper trigger for updated_at timestamps
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. exam_categories (TNPSC Group 1, 2, 2A, 4)
-- ----------------------------------------------------------------------------
create table if not exists public.exam_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ta text not null,
  name_en text not null,
  short_name text not null,
  overview_ta text not null default '',
  overview_en text not null default '',
  eligibility_ta text not null default '',
  eligibility_en text not null default '',
  exam_pattern jsonb not null default '[]'::jsonb,
  subjects jsonb not null default '[]'::jsonb,
  previous_year_papers jsonb not null default '[]'::jsonb,
  official_source_url text not null default 'https://www.tnpsc.gov.in',
  is_verified boolean not null default false,
  verified_at timestamptz,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 2. profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  preferred_language text not null default 'ta' check (preferred_language in ('ta', 'en')),
  selected_exam_id uuid references public.exam_categories(id) on delete set null,
  phone text,
  district text,
  study_streak integer not null default 0,
  last_study_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 3. admin_roles
-- ----------------------------------------------------------------------------
create table if not exists public.admin_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('super_admin', 'admin', 'editor')),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

-- Security-definer helpers to avoid RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = (select auth.uid())
      and role in ('super_admin', 'admin', 'editor')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = (select auth.uid())
      and role = 'super_admin'
  );
$$;

-- Trigger to auto-create profile on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, preferred_language)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, ''),
    case
      when (new.raw_user_meta_data ->> 'preferred_language') in ('ta', 'en')
        then new.raw_user_meta_data ->> 'preferred_language'
      else 'ta'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 4. syllabus
-- ----------------------------------------------------------------------------
create table if not exists public.syllabus (
  id uuid primary key default gen_random_uuid(),
  exam_category_id uuid not null references public.exam_categories(id) on delete cascade,
  subject_key text not null,
  subject_ta text not null,
  subject_en text not null,
  unit_number text not null,
  title_ta text not null,
  title_en text not null,
  description_ta text not null default '',
  description_en text not null default '',
  pdf_url text,
  official_source_url text default 'https://www.tnpsc.gov.in',
  is_verified boolean not null default false,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 5. syllabus_topics
-- ----------------------------------------------------------------------------
create table if not exists public.syllabus_topics (
  id uuid primary key default gen_random_uuid(),
  syllabus_id uuid not null references public.syllabus(id) on delete cascade,
  title_ta text not null,
  title_en text not null,
  details_ta text not null default '',
  details_en text not null default '',
  pdf_url text,
  is_verified boolean not null default false,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 6. study_materials
-- ----------------------------------------------------------------------------
create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  exam_category_id uuid references public.exam_categories(id) on delete set null,
  subject_key text not null,
  subject_ta text not null,
  subject_en text not null,
  chapter_ta text not null default '',
  chapter_en text not null default '',
  title_ta text not null,
  title_en text not null,
  notes_ta text not null default '',
  notes_en text not null default '',
  important_questions jsonb not null default '[]'::jsonb,
  practice_questions jsonb not null default '[]'::jsonb,
  pdf_url text,
  source_reference text default '',
  is_verified boolean not null default false,
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 7. quizzes
-- ----------------------------------------------------------------------------
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  exam_category_id uuid references public.exam_categories(id) on delete set null,
  quiz_type text not null default 'daily' check (quiz_type in ('daily', 'topic', 'current_affairs')),
  quiz_date date not null default current_date,
  subject_key text not null default 'general_studies',
  subject_ta text not null default 'பொது அறிவு',
  subject_en text not null default 'General Studies',
  title_ta text not null,
  title_en text not null,
  description_ta text not null default '',
  description_en text not null default '',
  duration_minutes integer not null default 15 check (duration_minutes > 0 and duration_minutes <= 180),
  question_limit integer not null default 10 check (question_limit > 0 and question_limit <= 50),
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 8. quiz_questions
-- ----------------------------------------------------------------------------
create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  subject_key text not null default 'general_studies',
  question_ta text not null,
  question_en text not null,
  options_ta jsonb not null default '[]'::jsonb,
  options_en jsonb not null default '[]'::jsonb,
  correct_option_index integer not null check (correct_option_index >= 0 and correct_option_index <= 4),
  explanation_ta text not null default '',
  explanation_en text not null default '',
  source_reference text default '',
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 9. quiz_attempts
-- ----------------------------------------------------------------------------
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions > 0),
  percentage numeric(5,2) not null check (percentage >= 0 and percentage <= 100),
  time_taken_seconds integer not null default 0 check (time_taken_seconds >= 0),
  answers jsonb not null default '{}'::jsonb,
  subject_breakdown jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 10. mock_tests
-- ----------------------------------------------------------------------------
create table if not exists public.mock_tests (
  id uuid primary key default gen_random_uuid(),
  exam_category_id uuid references public.exam_categories(id) on delete set null,
  test_type text not null default 'full' check (test_type in ('full', 'subject', 'pyq')),
  subject_key text,
  title_ta text not null,
  title_en text not null,
  description_ta text not null default '',
  description_en text not null default '',
  duration_minutes integer not null default 180 check (duration_minutes > 0 and duration_minutes <= 360),
  total_marks numeric(6,2) not null default 300,
  marks_per_question numeric(5,2) not null default 1.5,
  negative_marks numeric(5,2) not null default 0,
  pattern_config jsonb not null default '{}'::jsonb,
  year integer,
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 11. mock_test_questions
-- ----------------------------------------------------------------------------
create table if not exists public.mock_test_questions (
  id uuid primary key default gen_random_uuid(),
  mock_test_id uuid not null references public.mock_tests(id) on delete cascade,
  section_ta text not null default 'பொது அறிவு',
  section_en text not null default 'General Studies',
  subject_key text not null default 'general_studies',
  question_ta text not null,
  question_en text not null,
  options_ta jsonb not null default '[]'::jsonb,
  options_en jsonb not null default '[]'::jsonb,
  correct_option_index integer not null check (correct_option_index >= 0 and correct_option_index <= 4),
  explanation_ta text not null default '',
  explanation_en text not null default '',
  source_reference text default '',
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 12. mock_test_attempts
-- ----------------------------------------------------------------------------
create table if not exists public.mock_test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mock_test_id uuid not null references public.mock_tests(id) on delete cascade,
  score numeric(6,2) not null default 0,
  max_score numeric(6,2) not null default 0,
  correct_count integer not null default 0,
  incorrect_count integer not null default 0,
  unanswered_count integer not null default 0,
  percentage numeric(5,2) not null default 0,
  time_taken_seconds integer not null default 0,
  answers jsonb not null default '{}'::jsonb,
  marked_for_review jsonb not null default '[]'::jsonb,
  subject_breakdown jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 13. current_affairs
-- ----------------------------------------------------------------------------
create table if not exists public.current_affairs (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in (
    'tamil_nadu',
    'india',
    'world',
    'science_tech',
    'economy',
    'govt_schemes',
    'sports',
    'awards_events'
  )),
  published_date date not null,
  month_key text generated always as (
    lpad(extract(year from published_date)::int::text, 4, '0') || '-' ||
    lpad(extract(month from published_date)::int::text, 2, '0')
  ) stored,
  title_ta text not null,
  title_en text not null,
  summary_ta text not null default '',
  summary_en text not null default '',
  content_ta text not null default '',
  content_en text not null default '',
  source_name text not null,
  source_url text not null,
  pdf_url text,
  related_quiz_id uuid references public.quizzes(id) on delete set null,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 14. bookmarks
-- ----------------------------------------------------------------------------
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('study_material', 'syllabus_topic', 'current_affair', 'quiz', 'mock_test')),
  item_id uuid not null,
  title_ta text not null default '',
  title_en text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, item_type, item_id)
);

-- ----------------------------------------------------------------------------
-- 15. user_progress (Topic-wise syllabus completion)
-- ----------------------------------------------------------------------------
create table if not exists public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  syllabus_topic_id uuid not null references public.syllabus_topics(id) on delete cascade,
  completed boolean not null default true,
  completed_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, syllabus_topic_id)
);

-- ----------------------------------------------------------------------------
-- Updated-at triggers
-- ----------------------------------------------------------------------------
drop trigger if exists trg_exam_categories_updated on public.exam_categories;
create trigger trg_exam_categories_updated before update on public.exam_categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_syllabus_updated on public.syllabus;
create trigger trg_syllabus_updated before update on public.syllabus
  for each row execute function public.set_updated_at();

drop trigger if exists trg_syllabus_topics_updated on public.syllabus_topics;
create trigger trg_syllabus_topics_updated before update on public.syllabus_topics
  for each row execute function public.set_updated_at();

drop trigger if exists trg_study_materials_updated on public.study_materials;
create trigger trg_study_materials_updated before update on public.study_materials
  for each row execute function public.set_updated_at();

drop trigger if exists trg_quizzes_updated on public.quizzes;
create trigger trg_quizzes_updated before update on public.quizzes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_mock_tests_updated on public.mock_tests;
create trigger trg_mock_tests_updated before update on public.mock_tests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_current_affairs_updated on public.current_affairs;
create trigger trg_current_affairs_updated before update on public.current_affairs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_progress_updated on public.user_progress;
create trigger trg_user_progress_updated before update on public.user_progress
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Indexes for performance & FK coverage
-- ----------------------------------------------------------------------------
create index if not exists idx_profiles_selected_exam on public.profiles(selected_exam_id);
create index if not exists idx_admin_roles_granted_by on public.admin_roles(granted_by);
create index if not exists idx_syllabus_exam on public.syllabus(exam_category_id, display_order);
create index if not exists idx_syllabus_topics_syllabus on public.syllabus_topics(syllabus_id, display_order);
create index if not exists idx_study_materials_subject on public.study_materials(subject_key, is_published);
create index if not exists idx_study_materials_exam on public.study_materials(exam_category_id);
create index if not exists idx_study_materials_created_by on public.study_materials(created_by);
create index if not exists idx_quizzes_date_type on public.quizzes(quiz_date desc, quiz_type);
create index if not exists idx_quizzes_exam on public.quizzes(exam_category_id);
create index if not exists idx_quizzes_created_by on public.quizzes(created_by);
create index if not exists idx_quiz_questions_quiz on public.quiz_questions(quiz_id, display_order);
create index if not exists idx_quiz_attempts_user on public.quiz_attempts(user_id, completed_at desc);
create index if not exists idx_quiz_attempts_quiz_date on public.quiz_attempts(quiz_id, completed_at desc);
create index if not exists idx_mock_tests_exam on public.mock_tests(exam_category_id, test_type);
create index if not exists idx_mock_tests_created_by on public.mock_tests(created_by);
create index if not exists idx_mock_test_questions_test on public.mock_test_questions(mock_test_id, display_order);
create index if not exists idx_mock_test_attempts_user on public.mock_test_attempts(user_id, completed_at desc);
create index if not exists idx_mock_test_attempts_test on public.mock_test_attempts(mock_test_id);
create index if not exists idx_current_affairs_date_cat on public.current_affairs(published_date desc, category);
create index if not exists idx_current_affairs_quiz on public.current_affairs(related_quiz_id);
create index if not exists idx_current_affairs_created_by on public.current_affairs(created_by);
create index if not exists idx_bookmarks_user on public.bookmarks(user_id, item_type);
create index if not exists idx_user_progress_user on public.user_progress(user_id, syllabus_topic_id);
create index if not exists idx_user_progress_topic on public.user_progress(syllabus_topic_id);

-- ----------------------------------------------------------------------------
-- Public-safe Leaderboard RPC (Real quiz_attempts only; never exposes emails)
-- ----------------------------------------------------------------------------
create or replace function public.get_daily_leaderboard(
  p_date date default current_date,
  p_limit integer default 20
)
returns table (
  rank bigint,
  student_name text,
  best_score integer,
  total_questions integer,
  percentage numeric,
  time_taken_seconds integer,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with ranked as (
    select
      qa.user_id,
      coalesce(nullif(trim(p.full_name), ''), 'மாணவர்') as student_name,
      qa.score,
      qa.total_questions,
      qa.percentage,
      qa.time_taken_seconds,
      qa.completed_at,
      row_number() over (
        partition by qa.user_id
        order by qa.percentage desc, qa.time_taken_seconds asc, qa.completed_at asc
      ) as rn
    from public.quiz_attempts qa
    left join public.profiles p on p.id = qa.user_id
    where qa.completed_at::date = p_date
  )
  select
    row_number() over (order by r.percentage desc, r.time_taken_seconds asc, r.completed_at asc) as rank,
    r.student_name,
    r.score as best_score,
    r.total_questions,
    r.percentage,
    r.time_taken_seconds,
    r.completed_at
  from ranked r
  where r.rn = 1
  order by rank asc
  limit least(greatest(p_limit, 1), 100);
$$;

-- ----------------------------------------------------------------------------
-- Admin Aggregate Statistics RPC (Admin-only)
-- ----------------------------------------------------------------------------
create or replace function public.get_admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_admin() then
    raise exception 'Access denied: admin role required';
  end if;

  return jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'total_syllabus_units', (select count(*) from public.syllabus),
    'total_syllabus_topics', (select count(*) from public.syllabus_topics),
    'total_study_materials', (select count(*) from public.study_materials),
    'total_quizzes', (select count(*) from public.quizzes),
    'total_quiz_attempts', (select count(*) from public.quiz_attempts),
    'total_mock_tests', (select count(*) from public.mock_tests),
    'total_mock_attempts', (select count(*) from public.mock_test_attempts),
    'total_current_affairs', (select count(*) from public.current_affairs),
    'avg_quiz_percentage', coalesce((select round(avg(percentage)::numeric, 1) from public.quiz_attempts), 0),
    'avg_mock_percentage', coalesce((select round(avg(percentage)::numeric, 1) from public.mock_test_attempts), 0)
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- Streak updater trigger when quiz or mock test attempt is inserted
-- ----------------------------------------------------------------------------
create or replace function public.update_study_streak()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (timezone('Asia/Kolkata', now()))::date;
  v_last date;
  v_streak integer;
begin
  select last_study_date, study_streak into v_last, v_streak
  from public.profiles
  where id = new.user_id;

  if not found then
    return new;
  end if;

  if v_last = v_today then
    return new;
  elsif v_last = (v_today - 1) then
    update public.profiles
      set study_streak = coalesce(v_streak, 0) + 1,
          last_study_date = v_today
      where id = new.user_id;
  else
    update public.profiles
      set study_streak = 1,
          last_study_date = v_today
      where id = new.user_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_quiz_attempt_streak on public.quiz_attempts;
create trigger trg_quiz_attempt_streak
  after insert on public.quiz_attempts
  for each row execute function public.update_study_streak();

drop trigger if exists trg_mock_attempt_streak on public.mock_test_attempts;
create trigger trg_mock_attempt_streak
  after insert on public.mock_test_attempts
  for each row execute function public.update_study_streak();

-- ----------------------------------------------------------------------------
-- Explicit Function Permissions
-- ----------------------------------------------------------------------------
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.update_study_streak() from public, anon, authenticated;
revoke execute on function public.get_admin_stats() from public, anon;
grant execute on function public.get_admin_stats() to authenticated;
revoke execute on function public.get_daily_leaderboard(date, integer) from public;
grant execute on function public.get_daily_leaderboard(date, integer) to anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

-- ----------------------------------------------------------------------------
-- Explicit Table Grants (ensuring Data API access with RLS enforced)
-- ----------------------------------------------------------------------------
grant select on public.exam_categories, public.syllabus, public.syllabus_topics,
  public.study_materials, public.quizzes, public.quiz_questions,
  public.mock_tests, public.mock_test_questions, public.current_affairs
  to anon, authenticated;

grant insert, update, delete on public.exam_categories, public.syllabus, public.syllabus_topics,
  public.study_materials, public.quizzes, public.quiz_questions,
  public.mock_tests, public.mock_test_questions, public.current_affairs
  to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.admin_roles to authenticated;
grant select, insert, delete on public.quiz_attempts, public.mock_test_attempts to authenticated;
grant select, insert, update, delete on public.bookmarks, public.user_progress to authenticated;

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.exam_categories enable row level security;
alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.syllabus enable row level security;
alter table public.syllabus_topics enable row level security;
alter table public.study_materials enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.mock_tests enable row level security;
alter table public.mock_test_questions enable row level security;
alter table public.mock_test_attempts enable row level security;
alter table public.current_affairs enable row level security;
alter table public.bookmarks enable row level security;
alter table public.user_progress enable row level security;

-- exam_categories
drop policy if exists "Anon read published exam_categories" on public.exam_categories;
create policy "Anon read published exam_categories" on public.exam_categories
  for select to anon using (is_published = true);
drop policy if exists "Auth read published exam_categories" on public.exam_categories;
create policy "Auth read published exam_categories" on public.exam_categories
  for select to authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin write exam_categories" on public.exam_categories;
create policy "Admin write exam_categories" on public.exam_categories
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update exam_categories" on public.exam_categories;
create policy "Admin update exam_categories" on public.exam_categories
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete exam_categories" on public.exam_categories;
create policy "Admin delete exam_categories" on public.exam_categories
  for delete to authenticated using (public.is_admin());

-- profiles
drop policy if exists "Users read own profile or admin" on public.profiles;
create policy "Users read own profile or admin" on public.profiles
  for select to authenticated using ((select auth.uid()) = id or public.is_admin());
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id or public.is_admin())
  with check ((select auth.uid()) = id or public.is_admin());

-- admin_roles
drop policy if exists "Users read own admin role" on public.admin_roles;
create policy "Users read own admin role" on public.admin_roles
  for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());
drop policy if exists "Super admin insert roles" on public.admin_roles;
create policy "Super admin insert roles" on public.admin_roles
  for insert to authenticated with check (public.is_super_admin());
drop policy if exists "Super admin update roles" on public.admin_roles;
create policy "Super admin update roles" on public.admin_roles
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists "Super admin delete roles" on public.admin_roles;
create policy "Super admin delete roles" on public.admin_roles
  for delete to authenticated using (public.is_super_admin());

-- syllabus
drop policy if exists "Anon read published syllabus" on public.syllabus;
create policy "Anon read published syllabus" on public.syllabus
  for select to anon using (is_published = true);
drop policy if exists "Auth read published syllabus" on public.syllabus;
create policy "Auth read published syllabus" on public.syllabus
  for select to authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin insert syllabus" on public.syllabus;
create policy "Admin insert syllabus" on public.syllabus
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update syllabus" on public.syllabus;
create policy "Admin update syllabus" on public.syllabus
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete syllabus" on public.syllabus;
create policy "Admin delete syllabus" on public.syllabus
  for delete to authenticated using (public.is_admin());

-- syllabus_topics
drop policy if exists "Anon read published syllabus_topics" on public.syllabus_topics;
create policy "Anon read published syllabus_topics" on public.syllabus_topics
  for select to anon using (is_published = true);
drop policy if exists "Auth read published syllabus_topics" on public.syllabus_topics;
create policy "Auth read published syllabus_topics" on public.syllabus_topics
  for select to authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin insert syllabus_topics" on public.syllabus_topics;
create policy "Admin insert syllabus_topics" on public.syllabus_topics
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update syllabus_topics" on public.syllabus_topics;
create policy "Admin update syllabus_topics" on public.syllabus_topics
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete syllabus_topics" on public.syllabus_topics;
create policy "Admin delete syllabus_topics" on public.syllabus_topics
  for delete to authenticated using (public.is_admin());

-- study_materials
drop policy if exists "Anon read published study_materials" on public.study_materials;
create policy "Anon read published study_materials" on public.study_materials
  for select to anon using (is_published = true);
drop policy if exists "Auth read published study_materials" on public.study_materials;
create policy "Auth read published study_materials" on public.study_materials
  for select to authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin insert study_materials" on public.study_materials;
create policy "Admin insert study_materials" on public.study_materials
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update study_materials" on public.study_materials;
create policy "Admin update study_materials" on public.study_materials
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete study_materials" on public.study_materials;
create policy "Admin delete study_materials" on public.study_materials
  for delete to authenticated using (public.is_admin());

-- quizzes
drop policy if exists "Anon read published quizzes" on public.quizzes;
create policy "Anon read published quizzes" on public.quizzes
  for select to anon using (is_published = true);
drop policy if exists "Auth read published quizzes" on public.quizzes;
create policy "Auth read published quizzes" on public.quizzes
  for select to authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin insert quizzes" on public.quizzes;
create policy "Admin insert quizzes" on public.quizzes
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update quizzes" on public.quizzes;
create policy "Admin update quizzes" on public.quizzes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete quizzes" on public.quizzes;
create policy "Admin delete quizzes" on public.quizzes
  for delete to authenticated using (public.is_admin());

-- quiz_questions
drop policy if exists "Anon read published quiz_questions" on public.quiz_questions;
create policy "Anon read published quiz_questions" on public.quiz_questions
  for select to anon using (
    exists (select 1 from public.quizzes q where q.id = quiz_id and q.is_published = true)
  );
drop policy if exists "Auth read published quiz_questions" on public.quiz_questions;
create policy "Auth read published quiz_questions" on public.quiz_questions
  for select to authenticated using (
    public.is_admin() or exists (select 1 from public.quizzes q where q.id = quiz_id and q.is_published = true)
  );
drop policy if exists "Admin insert quiz_questions" on public.quiz_questions;
create policy "Admin insert quiz_questions" on public.quiz_questions
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update quiz_questions" on public.quiz_questions;
create policy "Admin update quiz_questions" on public.quiz_questions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete quiz_questions" on public.quiz_questions;
create policy "Admin delete quiz_questions" on public.quiz_questions
  for delete to authenticated using (public.is_admin());

-- quiz_attempts
drop policy if exists "Users read own quiz_attempts or admin" on public.quiz_attempts;
create policy "Users read own quiz_attempts or admin" on public.quiz_attempts
  for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());
drop policy if exists "Users insert own quiz_attempts" on public.quiz_attempts;
create policy "Users insert own quiz_attempts" on public.quiz_attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Admin delete quiz_attempts" on public.quiz_attempts;
create policy "Admin delete quiz_attempts" on public.quiz_attempts
  for delete to authenticated using (public.is_admin());

-- mock_tests
drop policy if exists "Anon read published mock_tests" on public.mock_tests;
create policy "Anon read published mock_tests" on public.mock_tests
  for select to anon using (is_published = true);
drop policy if exists "Auth read published mock_tests" on public.mock_tests;
create policy "Auth read published mock_tests" on public.mock_tests
  for select to authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin insert mock_tests" on public.mock_tests;
create policy "Admin insert mock_tests" on public.mock_tests
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update mock_tests" on public.mock_tests;
create policy "Admin update mock_tests" on public.mock_tests
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete mock_tests" on public.mock_tests;
create policy "Admin delete mock_tests" on public.mock_tests
  for delete to authenticated using (public.is_admin());

-- mock_test_questions
drop policy if exists "Anon read published mock_test_questions" on public.mock_test_questions;
create policy "Anon read published mock_test_questions" on public.mock_test_questions
  for select to anon using (
    exists (select 1 from public.mock_tests m where m.id = mock_test_id and m.is_published = true)
  );
drop policy if exists "Auth read published mock_test_questions" on public.mock_test_questions;
create policy "Auth read published mock_test_questions" on public.mock_test_questions
  for select to authenticated using (
    public.is_admin() or exists (select 1 from public.mock_tests m where m.id = mock_test_id and m.is_published = true)
  );
drop policy if exists "Admin insert mock_test_questions" on public.mock_test_questions;
create policy "Admin insert mock_test_questions" on public.mock_test_questions
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update mock_test_questions" on public.mock_test_questions;
create policy "Admin update mock_test_questions" on public.mock_test_questions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete mock_test_questions" on public.mock_test_questions;
create policy "Admin delete mock_test_questions" on public.mock_test_questions
  for delete to authenticated using (public.is_admin());

-- mock_test_attempts
drop policy if exists "Users read own mock_test_attempts or admin" on public.mock_test_attempts;
create policy "Users read own mock_test_attempts or admin" on public.mock_test_attempts
  for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());
drop policy if exists "Users insert own mock_test_attempts" on public.mock_test_attempts;
create policy "Users insert own mock_test_attempts" on public.mock_test_attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Admin delete mock_test_attempts" on public.mock_test_attempts;
create policy "Admin delete mock_test_attempts" on public.mock_test_attempts
  for delete to authenticated using (public.is_admin());

-- current_affairs
drop policy if exists "Anon read published current_affairs" on public.current_affairs;
create policy "Anon read published current_affairs" on public.current_affairs
  for select to anon using (is_published = true);
drop policy if exists "Auth read published current_affairs" on public.current_affairs;
create policy "Auth read published current_affairs" on public.current_affairs
  for select to authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin insert current_affairs" on public.current_affairs;
create policy "Admin insert current_affairs" on public.current_affairs
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update current_affairs" on public.current_affairs;
create policy "Admin update current_affairs" on public.current_affairs
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete current_affairs" on public.current_affairs;
create policy "Admin delete current_affairs" on public.current_affairs
  for delete to authenticated using (public.is_admin());

-- bookmarks
drop policy if exists "Users select own bookmarks" on public.bookmarks;
create policy "Users select own bookmarks" on public.bookmarks
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users insert own bookmarks" on public.bookmarks;
create policy "Users insert own bookmarks" on public.bookmarks
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own bookmarks" on public.bookmarks;
create policy "Users update own bookmarks" on public.bookmarks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own bookmarks" on public.bookmarks;
create policy "Users delete own bookmarks" on public.bookmarks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- user_progress
drop policy if exists "Users select own progress" on public.user_progress;
create policy "Users select own progress" on public.user_progress
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users insert own progress" on public.user_progress;
create policy "Users insert own progress" on public.user_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own progress" on public.user_progress;
create policy "Users update own progress" on public.user_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own progress" on public.user_progress;
create policy "Users delete own progress" on public.user_progress
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- Supabase Storage bucket for free PDF uploads
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('tnpsc-pdfs', 'tnpsc-pdfs', true)
on conflict (id) do nothing;

drop policy if exists "Public read tnpsc-pdfs" on storage.objects;
create policy "Public read tnpsc-pdfs" on storage.objects
  for select to anon, authenticated using (bucket_id = 'tnpsc-pdfs');

drop policy if exists "Admin upload tnpsc-pdfs" on storage.objects;
create policy "Admin upload tnpsc-pdfs" on storage.objects
  for insert to authenticated with check (bucket_id = 'tnpsc-pdfs' and public.is_admin());

drop policy if exists "Admin update tnpsc-pdfs" on storage.objects;
create policy "Admin update tnpsc-pdfs" on storage.objects
  for update to authenticated
  using (bucket_id = 'tnpsc-pdfs' and public.is_admin())
  with check (bucket_id = 'tnpsc-pdfs' and public.is_admin());

drop policy if exists "Admin delete tnpsc-pdfs" on storage.objects;
create policy "Admin delete tnpsc-pdfs" on storage.objects
  for delete to authenticated using (bucket_id = 'tnpsc-pdfs' and public.is_admin());
