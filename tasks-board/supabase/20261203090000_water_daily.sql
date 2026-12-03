-- Daily island water reports from the South Central Fleet Manager's share feed
-- (GET https://regional-estock.fly.dev/api/share/water/daily), fetched once a day on the server.
-- Shared by the SRD Utility Manager (reads as postgres) and the SCRD Operations Board (members only).
create table if not exists public.water_daily_reports (
  date date not null,
  island text not null,                 -- as the feed names it (e.g. "F. Bilehdhoo"); the board matches spellings itself
  production_m3 numeric,
  rainwater_m3 numeric,
  distribution_m3 numeric,
  storage_m3 numeric,
  storage_capacity_m3 numeric,
  electricity_kwh numeric,
  plants jsonb not null default '[]'::jsonb,   -- [{name, capacity_tpd, produced_m3, running, operable}]
  flags jsonb not null default '[]'::jsonb,    -- [{flag, severity, text}]
  raw jsonb not null,                          -- the island object exactly as the feed sent it
  fetched_at timestamptz not null default now(),
  primary key (date, island)
);
create table if not exists public.water_daily_days (
  date date primary key,
  not_reported text[] not null default '{}',
  island_count int not null default 0,
  fetched_at timestamptz not null default now()
);
create table if not exists public.water_daily_sync_log (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  range_from date, range_to date,
  days int, islands int,
  ok boolean not null,
  message text
);

alter table public.water_daily_reports enable row level security;
alter table public.water_daily_days enable row level security;
alter table public.water_daily_sync_log enable row level security;
revoke all on public.water_daily_reports, public.water_daily_days, public.water_daily_sync_log from anon;
grant select on public.water_daily_reports, public.water_daily_days to authenticated;
drop policy if exists water_reports_members_read on public.water_daily_reports;
create policy water_reports_members_read on public.water_daily_reports for select to authenticated using (public.is_scrd_board_member());
drop policy if exists water_days_members_read on public.water_daily_days;
create policy water_days_members_read on public.water_daily_days for select to authenticated using (public.is_scrd_board_member());
create index if not exists water_daily_reports_island on public.water_daily_reports (island, date desc);
