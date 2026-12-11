-- ============================================================================
-- 꾹꾹 100자문 — 전용 Supabase 스키마 (lett_100)
-- ⚠️ 공용 프로젝트(yxkmtiutnjvesxpgifcs)의 public, chef_pop 스키마와 완전 격리됨
-- ============================================================================

create schema if not exists lett_100;

-- 1. 사용자별 100자 도감 및 일일 진행 현황
create table if not exists lett_100.player_progress (
  player_id text primary key check (char_length(player_id) between 8 and 80),
  unlocked_slots jsonb not null default '[]'::jsonb,
  completed_phrases jsonb not null default '[]'::jsonb,
  today_date text not null default '',
  today_rounds integer not null default 0 check (today_rounds >= 0),
  best_score integer not null default 0 check (best_score >= 0),
  updated_at timestamptz not null default now()
);

-- 2. 판별(5문제 완주) 기록
create table if not exists lett_100.game_records (
  id bigint generated always as identity primary key,
  player_id text not null check (char_length(player_id) between 8 and 80),
  mode text not null check (mode in ('easy', 'hard')),
  score integer not null check (score >= 0 and score <= 10000),
  elapsed_sec integer not null check (elapsed_sec >= 1 and elapsed_sec <= 86400),
  mistakes integer not null check (mistakes >= 0 and mistakes <= 1000),
  brain_age integer not null check (brain_age between 32 and 48),
  title text not null check (char_length(title) between 1 and 40),
  unlocked_count integer not null check (unlocked_count between 0 and 100),
  created_at timestamptz not null default now()
);

create index if not exists idx_lett100_records_created_at
  on lett_100.game_records (created_at desc);

create index if not exists idx_lett100_records_score
  on lett_100.game_records (score desc);

-- 3. 스키마/테이블/시퀀스 권한 (anon 최소 권한 부여)
grant usage on schema lett_100 to anon, authenticated, service_role;

grant select, insert, update on lett_100.player_progress to anon, authenticated;
grant select, insert on lett_100.game_records to anon, authenticated;
grant all on all tables in schema lett_100 to service_role;
grant usage, select on all sequences in schema lett_100 to anon, authenticated, service_role;

-- 4. 행 수준 보안(RLS) 활성화 및 검증 정책
alter table lett_100.player_progress enable row level security;
alter table lett_100.game_records enable row level security;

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
    and unlocked_count between 0 and 100
  );
