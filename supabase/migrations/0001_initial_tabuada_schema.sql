-- Migration: initial_tabuada_schema
-- Applied to Supabase project wgybqviznfqgaclptvgh (tabuada-diaria)

create table public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  daily_goal_questions smallint not null default 30 check (daily_goal_questions between 10 and 500),
  selected_tables smallint[] not null default '{2,3,4,5,6,7,8,9,10}',
  max_multiplier smallint not null default 10 check (max_multiplier in (10, 12)),
  total_xp bigint not null default 0 check (total_xp >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  best_time_attack_score integer not null default 0 check (best_time_attack_score >= 0),
  last_practice_date date,
  sound_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.fact_mastery (
  user_id uuid not null references auth.users(id) on delete cascade,
  factor_a smallint not null check (factor_a between 1 and 12),
  factor_b smallint not null check (factor_b between 1 and 12),
  attempts integer not null default 0 check (attempts >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  wrong_count integer not null default 0 check (wrong_count >= 0),
  streak smallint not null default 0 check (streak >= 0),
  avg_time_ms integer not null default 0 check (avg_time_ms >= 0),
  best_time_ms integer check (best_time_ms is null or best_time_ms >= 0),
  difficulty_weight numeric(5,2) not null default 1.00 check (difficulty_weight between 0.20 and 20.00),
  mastery_level smallint not null default 0 check (mastery_level between 0 and 4),
  last_practiced_at timestamptz not null default now(),
  primary key (user_id, factor_a, factor_b)
);

create table public.daily_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  practice_date date not null,
  questions_answered integer not null default 0 check (questions_answered >= 0),
  correct_answers integer not null default 0 check (correct_answers >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  sessions_completed integer not null default 0 check (sessions_completed >= 0),
  goal_target smallint not null default 30 check (goal_target > 0),
  goal_completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, practice_date)
);

create table public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('smart_daily', 'custom_tables', 'time_attack_60s', 'weak_spots')),
  selected_tables smallint[] not null default '{}',
  questions_total integer not null check (questions_total >= 0),
  correct_count integer not null check (correct_count >= 0),
  wrong_count integer not null default 0 check (wrong_count >= 0),
  accuracy_pct numeric(5,2) not null check (accuracy_pct between 0 and 100),
  avg_response_ms integer not null default 0 check (avg_response_ms >= 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  best_combo smallint not null default 0 check (best_combo >= 0),
  practice_date date not null,
  completed_at timestamptz not null default now()
);

create index practice_sessions_user_completed_idx
  on public.practice_sessions (user_id, completed_at desc);

revoke all on public.user_profiles, public.fact_mastery, public.daily_progress, public.practice_sessions from anon;
grant select, insert, update, delete on public.user_profiles, public.fact_mastery, public.daily_progress, public.practice_sessions to authenticated;

alter table public.user_profiles enable row level security;
alter table public.fact_mastery enable row level security;
alter table public.daily_progress enable row level security;
alter table public.practice_sessions enable row level security;

create policy "user_profiles_select_own" on public.user_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_profiles_insert_own" on public.user_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_profiles_update_own" on public.user_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "user_profiles_delete_own" on public.user_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "fact_mastery_select_own" on public.fact_mastery
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "fact_mastery_insert_own" on public.fact_mastery
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "fact_mastery_update_own" on public.fact_mastery
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "fact_mastery_delete_own" on public.fact_mastery
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "daily_progress_select_own" on public.daily_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "daily_progress_insert_own" on public.daily_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "daily_progress_update_own" on public.daily_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "daily_progress_delete_own" on public.daily_progress
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "practice_sessions_select_own" on public.practice_sessions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "practice_sessions_insert_own" on public.practice_sessions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "practice_sessions_update_own" on public.practice_sessions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "practice_sessions_delete_own" on public.practice_sessions
  for delete to authenticated using ((select auth.uid()) = user_id);
