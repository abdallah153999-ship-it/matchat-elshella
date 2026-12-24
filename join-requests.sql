-- Run once in Supabase SQL Editor (adds join requests). Safe to run again.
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
