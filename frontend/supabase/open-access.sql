-- ============================================================================
-- OPEN ACCESS for the NEO20 admin pages (no login).
--
-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
-- WARNING: after this, anyone who has the website address can read, change
-- and delete the guest list (names and WhatsApp numbers). Fine for a small
-- private event; do not use this for anything sensitive.
--
-- Registration (register_guest) keeps working exactly as before.
-- ============================================================================

drop policy if exists "admins read guests" on public.guests;
drop policy if exists "admins update guests" on public.guests;
drop policy if exists "admins delete guests" on public.guests;

create policy "open read guests" on public.guests
  for select to anon, authenticated using (true);

create policy "open update guests" on public.guests
  for update to anon, authenticated using (true) with check (true);

create policy "open delete guests" on public.guests
  for delete to anon, authenticated using (true);

-- Realtime (live updates) follows the select policy above, so admin screens update live.
grant select, update, delete on public.guests to anon, authenticated;
