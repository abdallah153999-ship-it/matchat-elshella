-- =====================================================================
-- ماتشات الشلة — Supabase schema + Row Level Security
-- Run this whole file once in: Supabase Dashboard → SQL Editor → New query
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Members (who is in the group, and their role) ----------
create table if not exists public.members (
  email text primary key,
  role  text not null default 'viewer' check (role in ('admin','viewer'))
);
alter table public.members enable row level security;

-- Role of the signed-in user (null = not a group member)
create or replace function public.my_role()
returns text
language sql stable security definer
set search_path = public
as $$
  select role from public.members
  where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

drop policy if exists "members read own" on public.members;
create policy "members read own" on public.members
  for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
-- No insert/update/delete policies: members are managed from the SQL editor only.

-- Explicit API grants (needed when "Grant API access to new tables automatically" is off).
-- RLS policies below still decide which rows each user can see or change.
grant usage on schema public to authenticated;
grant select on public.members to authenticated;
grant execute on function public.my_role() to authenticated;

-- ---------- Players ----------
create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 60),
  nick        text check (nick is null or length(nick) <= 40),
  num         text check (num is null or num ~ '^[0-9]{0,3}$'),
  "birthDate" date,
  pos1        text not null check (pos1 in ('GK','DEF','MID','RW','LW','ST')),
  pos2        text check (pos2 is null or pos2 in ('GK','DEF','MID','RW','LW','ST')),
  foot        text check (foot is null or foot in ('يمين','شمال','الاتنين')),
  photo       text check (photo is null or (photo like 'data:image/%' and length(photo) <= 150000)),
  c1          text not null default '#1e88e5' check (c1 ~ '^#[0-9a-fA-F]{6}$'),
  c2          text not null default '#ffffff' check (c2 ~ '^#[0-9a-fA-F]{6}$'),
  pt          text not null default 'sleeves'
              check (pt in ('sleeves','solid','stripes','hoops','halves','sash','band','chestbands')),
  club        text check (club is null or length(club) <= 40),
  fans        text[] not null default '{}',
  cap         boolean not null default false,
  "createdAt" timestamptz not null default now(),
  constraint positions_differ check (pos2 is null or pos2 <> pos1),
  constraint fans_limit check (coalesce(array_length(fans, 1), 0) <= case when cap then 3 else 2 end)
);

-- ---------- Pitches ----------
create table if not exists public.pitches (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 60),
  area        text check (area is null or length(area) <= 60),
  type        text not null default 'خماسي' check (type in ('خماسي','سباعي','حادي عشر')),
  "createdAt" timestamptz not null default now()
);

-- ---------- Matches ----------
create table if not exists public.matches (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  "pitchId"   uuid,             -- no FK on purpose: deleting a pitch keeps old matches
  "teamA"     text not null default 'فريق أ' check (length("teamA") <= 40),
  "teamB"     text not null default 'فريق ب' check (length("teamB") <= 40),
  "scoreA"    int  not null default 0 check ("scoreA" between 0 and 99),
  "scoreB"    int  not null default 0 check ("scoreB" between 0 and 99),
  ref         jsonb not null default '{"type":"none"}'::jsonb,
  lineup      jsonb not null default '{}'::jsonb,  -- playerId -> {t,g,pg,pm,a,bn,sv,pv,ic,y,r,min}
  motm        uuid,
  "createdAt" timestamptz not null default now()
);

-- ---------- Part 2: dominoes (its own players, separate from football) ----------
create or replace function public.quotes_ok(q text[])
returns boolean language sql immutable as $$
  select coalesce(array_length(q, 1), 0) <= 10
     and coalesce((select bool_and(length(x) <= 120) from unnest(q) x), true)
$$;

create table if not exists public.domino_players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 60),
  nick        text check (nick is null or length(nick) <= 40),
  photo       text check (photo is null or (photo like 'data:image/%' and length(photo) <= 150000)),
  quotes      text[] not null default '{}' check (public.quotes_ok(quotes)),
  "createdAt" timestamptz not null default now()
);

create or replace function public.pair_ok(a uuid[], b uuid[])
returns boolean language sql immutable as $$
  select array_length(a, 1) = 2 and array_length(b, 1) = 2
     and (select count(distinct x) from unnest(a || b) x) = 4
$$;

create table if not exists public.domino_sessions (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  place       text check (place is null or length(place) <= 60),
  players     uuid[] not null default '{}',
  closed      boolean not null default false,
  "createdAt" timestamptz not null default now()
);

create table if not exists public.domino_games (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  time        text check (time is null or time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  "sessionId" uuid,           -- no FK: deleting a session is done explicitly by the app
  "pairA"     uuid[] not null,
  "pairB"     uuid[] not null,
  winner      text not null check (winner in ('A','B')),
  "scoreA"    int check ("scoreA" is null or "scoreA" between 0 and 999),
  "scoreB"    int check ("scoreB" is null or "scoreB" between 0 and 999),
  note        text check (note is null or length(note) <= 140),
  "createdAt" timestamptz not null default now(),
  constraint pairs_valid check (public.pair_ok("pairA", "pairB")),
  constraint score_both_or_none check (("scoreA" is null) = ("scoreB" is null))
);

-- ---------- RLS: members read, only admin writes ----------
do $$
declare t text;
begin
  foreach t in array array['players','pitches','matches','domino_players','domino_games','domino_sessions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "group read" on public.%I', t);
    execute format('drop policy if exists "admin insert" on public.%I', t);
    execute format('drop policy if exists "admin update" on public.%I', t);
    execute format('drop policy if exists "admin delete" on public.%I', t);
    execute format('create policy "group read" on public.%I for select to authenticated using (public.my_role() is not null)', t);
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check (public.my_role() = ''admin'')', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using (public.my_role() = ''admin'') with check (public.my_role() = ''admin'')', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using (public.my_role() = ''admin'')', t);
  end loop;
end $$;

grant execute on function public.quotes_ok(text[]) to authenticated;
grant execute on function public.pair_ok(uuid[], uuid[]) to authenticated;

-- ---------- Realtime (live updates) ----------
do $$
begin
  begin alter publication supabase_realtime add table public.players; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.pitches; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.matches; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.domino_players; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.domino_games; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.domino_sessions; exception when duplicate_object then null; end;
end $$;

-- ---------- Match duration, skills, aggregate stats (Dec 2026) ----------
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

-- ---------- Join requests + admin-managed members ----------
-- A signed-in user who is not a member can ask to join; an admin accepts or rejects from the app.
create table if not exists public.join_requests (
  email       text primary key,
  name        text check (name is null or char_length(name) <= 40),
  "createdAt" timestamptz not null default now()
);
alter table public.join_requests enable row level security;
grant select, insert, delete on public.join_requests to authenticated;
grant insert, update, delete on public.members to authenticated;

drop policy if exists "request own" on public.join_requests;
create policy "request own" on public.join_requests for insert to authenticated
  with check (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) and public.my_role() is null);
drop policy if exists "see own or admin" on public.join_requests;
create policy "see own or admin" on public.join_requests for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.my_role() = 'admin');
drop policy if exists "admin or own delete" on public.join_requests;
create policy "admin or own delete" on public.join_requests for delete to authenticated
  using (public.my_role() = 'admin' or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "admin read members" on public.members;
create policy "admin read members" on public.members for select to authenticated
  using (public.my_role() = 'admin');
drop policy if exists "admin add members" on public.members;
create policy "admin add members" on public.members for insert to authenticated
  with check (public.my_role() = 'admin');
-- An admin can't change or remove their own row (so the group never loses its last admin by accident).
drop policy if exists "admin edit members" on public.members;
create policy "admin edit members" on public.members for update to authenticated
  using (public.my_role() = 'admin' and lower(email) <> lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (public.my_role() = 'admin');
drop policy if exists "admin remove members" on public.members;
create policy "admin remove members" on public.members for delete to authenticated
  using (public.my_role() = 'admin' and lower(email) <> lower(coalesce(auth.jwt() ->> 'email', '')));

do $$
begin
  begin alter publication supabase_realtime add table public.join_requests; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
end $$;

-- ---------- Add the group (edit the emails) ----------
-- insert into public.members (email, role) values
--   ('captain@example.com', 'admin'),
--   ('friend1@example.com', 'viewer'),
--   ('friend2@example.com', 'viewer')
-- on conflict (email) do update set role = excluded.role;
