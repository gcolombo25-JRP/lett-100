-- ============================================================================
-- 톡톡 100자문 — 전용 Supabase 스키마 (lett_100)
-- ⚠️ 공용 프로젝트(yxkmtiutnjvesxpgifcs)의 public, chef_pop 스키마와 완전 격리됨
-- ============================================================================

create schema if not exists lett_100;

-- 1. 사용자별 100자 도감, 프로필(닉네임) 및 누적 통계 현황
create table if not exists lett_100.player_progress (
  player_id text primary key check (char_length(player_id) between 8 and 80),
  nickname text not null default '선비',
  unlocked_slots jsonb not null default '[]'::jsonb,
  completed_phrases jsonb not null default '[]'::jsonb,
  today_date text not null default '',
  today_rounds integer not null default 0 check (today_rounds >= 0),
  total_score integer not null default 0 check (total_score >= 0),
  best_score integer not null default 0 check (best_score >= 0),
  first_visit_date text not null default '',
  last_visit_date text not null default '',
  visit_days integer not null default 1 check (visit_days >= 1),
  visit_count integer not null default 1 check (visit_count >= 1),
  total_games integer not null default 0 check (total_games >= 0),
  total_play_sec integer not null default 0 check (total_play_sec >= 0),
  total_correct integer not null default 0 check (total_correct >= 0),
  total_mistakes integer not null default 0 check (total_mistakes >= 0),
  stage_level integer not null default 1 check (stage_level between 1 and 50),
  updated_at timestamptz not null default now()
);

-- 기존 테이블에 신규 컬럼 멱등 추가
alter table lett_100.player_progress
  add column if not exists nickname text not null default '선비',
  add column if not exists first_visit_date text not null default '',
  add column if not exists last_visit_date text not null default '',
  add column if not exists visit_days integer not null default 1,
  add column if not exists visit_count integer not null default 1,
  add column if not exists total_games integer not null default 0,
  add column if not exists total_play_sec integer not null default 0,
  add column if not exists total_correct integer not null default 0,
  add column if not exists total_mistakes integer not null default 0,
  add column if not exists total_score integer not null default 0,
  add column if not exists stage_level integer not null default 1;

-- 2. 판별(5문제 완주) 기록
create table if not exists lett_100.game_records (
  id bigint generated always as identity primary key,
  player_id text not null check (char_length(player_id) between 8 and 80),
  nickname text not null default '선비',
  stage_level integer not null default 1 check (stage_level between 1 and 50),
  mode text not null check (mode in ('easy', 'hard')),
  score integer not null check (score >= 0 and score <= 10000),
  elapsed_sec integer not null check (elapsed_sec >= 1 and elapsed_sec <= 86400),
  mistakes integer not null check (mistakes >= 0 and mistakes <= 1000),
  brain_age integer not null check (brain_age between 32 and 48),
  title text not null check (char_length(title) between 1 and 40),
  unlocked_count integer not null check (unlocked_count between 0 and 5000),
  created_at timestamptz not null default now()
);

alter table lett_100.game_records
  add column if not exists nickname text not null default '선비',
  add column if not exists stage_level integer not null default 1;

create index if not exists idx_lett100_records_created_at
  on lett_100.game_records (created_at desc);

create index if not exists idx_lett100_records_score
  on lett_100.game_records (score desc);

-- 3. 접속 및 통계 로그
create table if not exists lett_100.visit_logs (
  id bigint generated always as identity primary key,
  player_id text not null check (char_length(player_id) between 8 and 80),
  nickname text not null default '선비',
  visit_day integer not null default 1 check (visit_day >= 1),
  stage_level integer not null default 1 check (stage_level between 1 and 50),
  unlocked_count integer not null default 0 check (unlocked_count between 0 and 5000),
  is_first_visit boolean not null default false,
  referrer text not null default '',
  user_agent text not null default '',
  viewport text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_lett100_visit_logs_created_at
  on lett_100.visit_logs (created_at desc);

create index if not exists idx_lett100_visit_logs_player_id
  on lett_100.visit_logs (player_id, created_at desc);

-- 4. 스키마/테이블/시퀀스 권한 (anon 최소 권한 부여)
grant usage on schema lett_100 to anon, authenticated, service_role;

grant select, insert, update on lett_100.player_progress to anon, authenticated;
grant select, insert on lett_100.game_records to anon, authenticated;
grant select, insert on lett_100.visit_logs to anon, authenticated;
grant all on all tables in schema lett_100 to service_role;
grant usage, select on all sequences in schema lett_100 to anon, authenticated, service_role;

-- 5. 행 수준 보안(RLS) 활성화 및 검증 정책
alter table lett_100.player_progress enable row level security;
alter table lett_100.game_records enable row level security;
alter table lett_100.visit_logs enable row level security;

drop policy if exists "lett100_progress_select" on lett_100.player_progress;
create policy "lett100_progress_select"
  on lett_100.player_progress
  for select
  to anon, authenticated
  using (char_length(player_id) between 8 and 80);

drop policy if exists "lett100_progress_insert" on lett_100.player_progress;
create policy "lett100_progress_insert"
  on lett_100.player_progress
  for insert
  to anon, authenticated
  with check (
    char_length(player_id) between 8 and 80
    and today_rounds >= 0
    and total_score >= 0
    and best_score >= 0
  );

drop policy if exists "lett100_progress_update" on lett_100.player_progress;
create policy "lett100_progress_update"
  on lett_100.player_progress
  for update
  to anon, authenticated
  using (char_length(player_id) between 8 and 80)
  with check (
    char_length(player_id) between 8 and 80
    and today_rounds >= 0
    and total_score >= 0
    and best_score >= 0
  );

drop policy if exists "lett100_records_select" on lett_100.game_records;
create policy "lett100_records_select"
  on lett_100.game_records
  for select
  to anon, authenticated
  using (char_length(player_id) between 8 and 80);

drop policy if exists "lett100_records_insert" on lett_100.game_records;
create policy "lett100_records_insert"
  on lett_100.game_records
  for insert
  to anon, authenticated
  with check (
    char_length(player_id) between 8 and 80
    and mode in ('easy', 'hard')
    and score >= 0
    and brain_age between 32 and 48
    and unlocked_count between 0 and 5000
  );

drop policy if exists "lett100_visit_logs_select" on lett_100.visit_logs;
create policy "lett100_visit_logs_select"
  on lett_100.visit_logs
  for select
  to anon, authenticated
  using (char_length(player_id) between 8 and 80);

drop policy if exists "lett100_visit_logs_insert" on lett_100.visit_logs;
create policy "lett100_visit_logs_insert"
  on lett_100.visit_logs
  for insert
  to anon, authenticated
  with check (
    char_length(player_id) between 8 and 80
    and visit_day >= 1
    and stage_level between 1 and 50
    and unlocked_count between 0 and 5000
  );

-- 6. v1.3.0 (2,000자 확장) 기존 테이블 제약 멱등 확장
alter table lett_100.player_progress
  drop constraint if exists player_progress_stage_level_check,
  add constraint player_progress_stage_level_check check (stage_level between 1 and 50);

alter table lett_100.game_records
  drop constraint if exists game_records_stage_level_check,
  add constraint game_records_stage_level_check check (stage_level between 1 and 50),
  drop constraint if exists game_records_unlocked_count_check,
  add constraint game_records_unlocked_count_check check (unlocked_count between 0 and 5000);

alter table lett_100.visit_logs
  drop constraint if exists visit_logs_stage_level_check,
  add constraint visit_logs_stage_level_check check (stage_level between 1 and 50),
  drop constraint if exists visit_logs_unlocked_count_check,
  add constraint visit_logs_unlocked_count_check check (unlocked_count between 0 and 5000);
