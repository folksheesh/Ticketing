-- ============================================================================
-- Lets a guest's phone find out that its ticket no longer exists, which is how
-- "Reset semua pendaftaran" in the admin also clears the ticket stored on each
-- guest's device (their form comes back and they can register again).
--
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to run again. Needs nothing else; the admin reset itself uses the
-- delete permission from open-access.sql.
-- ============================================================================

create or replace function public.ticket_exists(p_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.guests where id = upper(trim(p_id)));
$$;

revoke all on function public.ticket_exists(text) from public;
grant execute on function public.ticket_exists(text) to anon, authenticated;
