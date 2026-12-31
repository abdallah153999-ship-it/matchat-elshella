-- =====================================================================
-- ماتشات الشلة — update (Dec 2026): match duration, player minutes,
-- interceptions, estimated skills, aggregate stats. Safe to run again.
-- Run once in: Supabase Dashboard → SQL Editor → New query → Run
-- Nothing here deletes or changes existing data.
-- =====================================================================

-- Match length in minutes (optional). Per-player minutes and interceptions live in matches.lineup (jsonb).
alter table public.matches add column if not exists duration int
  check (duration is null or duration between 1 and 300);

-- Admin's estimated ratings (1–10) per skill, kept apart from real numbers.
alter table public.players add column if not exists skills jsonb
  check (skills is null or jsonb_typeof(skills) = 'object');

-- Real numbers recorded for several matches at once (no per-match split). Added on top of match stats.
create table if not exists public.player_extras (
  id          uuid primary key default gen_random_uuid(),
  "playerId"  uuid not null,     -- no FK on purpose: deleting a player keeps history
  date        date not null,
  label       text check (label is null or length(label) <= 80),
  "matchIds"  uuid[] not null default '{}',
  g  int not null default 0 check (g  between 0 and 999),
  a  int not null default 0 check (a  between 0 and 999),
  bn int not null default 0 check (bn between 0 and 999),
  sv int not null default 0 check (sv between 0 and 999),
  ic int not null default 0 check (ic between 0 and 999),
  pg int not null default 0 check (pg between 0 and 999),
  pv int not null default 0 check (pv between 0 and 999),
  pm int not null default 0 check (pm between 0 and 999),
  y  int not null default 0 check (y  between 0 and 999),
  r  int not null default 0 check (r  between 0 and 999),
  "createdAt" timestamptz not null default now()
);
alter table public.player_extras enable row level security;
grant select, insert, update, delete on public.player_extras to authenticated;
drop policy if exists "group read" on public.player_extras;
drop policy if exists "admin insert" on public.player_extras;
drop policy if exists "admin update" on public.player_extras;
drop policy if exists "admin delete" on public.player_extras;
create policy "group read" on public.player_extras for select to authenticated using (public.my_role() is not null);
create policy "admin insert" on public.player_extras for insert to authenticated with check (public.my_role() = 'admin');
create policy "admin update" on public.player_extras for update to authenticated using (public.my_role() = 'admin') with check (public.my_role() = 'admin');
create policy "admin delete" on public.player_extras for delete to authenticated using (public.my_role() = 'admin');

do $$
begin
  begin alter publication supabase_realtime add table public.player_extras; exception when duplicate_object then null; end;
end $$;

-- Refresh the API's view of the tables so the app sees the new columns right away.
notify pgrst, 'reload schema';
