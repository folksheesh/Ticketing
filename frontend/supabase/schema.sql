-- ============================================================================
-- NEO20 Karaoke Day: guest list and door check-in.
--
-- Run this whole file once in Supabase: Dashboard → SQL Editor → New query →
-- paste → Run. It is safe to run again; it only (re)creates what is missing.
--
-- Who can do what:
--   • Anyone (the public site, "anon" key) can only call register_guest().
--     They can never read, change or delete the guest table.
--   • Signed-in users listed in public.admins can read the list, check
--     guests in, undo, and delete. Nobody else, even with an account.
-- ============================================================================

create table if not exists public.guests (
  id             text primary key check (id ~ '^NEO-[A-Z0-9]{5}$'),
  full_name      text not null check (char_length(full_name) between 3 and 60),
  phone          text not null unique check (phone ~ '^08[0-9]{7,12}$'),
  email          text check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  registered_at  timestamptz not null default now(),
  checked_in_at  timestamptz,
  checked_in_by  uuid references auth.users (id) on delete set null
);

create index if not exists guests_registered_at_idx on public.guests (registered_at desc);

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.guests enable row level security;
alter table public.admins enable row level security;

-- ---------------------------------------------------------------------------
-- Admin check, used by every policy below.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Policies. There is deliberately no policy for "anon": the public key can
-- not touch these tables at all, only call register_guest().
-- ---------------------------------------------------------------------------
drop policy if exists "admins read guests" on public.guests;
create policy "admins read guests" on public.guests
  for select to authenticated using (public.is_admin());

drop policy if exists "admins update guests" on public.guests;
create policy "admins update guests" on public.guests
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete guests" on public.guests;
create policy "admins delete guests" on public.guests
  for delete to authenticated using (public.is_admin());

drop policy if exists "admins see own row" on public.admins;
create policy "admins see own row" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Record which admin checked a guest in (cleared again on undo).
-- ---------------------------------------------------------------------------
create or replace function public.stamp_check_in()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.checked_in_at is null then
    new.checked_in_by := null;
  elsif old.checked_in_at is null then
    new.checked_in_by := auth.uid();
  else
    new.checked_in_by := old.checked_in_by;
  end if;
  return new;
end;
$$;

drop trigger if exists guests_stamp_check_in on public.guests;
create trigger guests_stamp_check_in
  before update of checked_in_at on public.guests
  for each row execute function public.stamp_check_in();

-- ---------------------------------------------------------------------------
-- register_guest: the only thing the public site can do.
--
-- • Normalises the name and the WhatsApp number (62812… → 0812…).
-- • Same number + same name again → returns the existing ticket, so a guest
--   who lost their ticket just registers again.
-- • Same number, different name → error 'phone_taken'.
-- • Generates the ticket ID here, so it is always unique.
-- • Stops at 300 guests in total, as a brake against spam sign-ups.
-- Returns only the guest's own ticket fields.
-- ---------------------------------------------------------------------------
create or replace function public.register_guest(p_full_name text, p_phone text, p_email text default null)
returns json
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_name   text := regexp_replace(trim(coalesce(p_full_name, '')), '\s+', ' ', 'g');
  v_phone  text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_email  text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_row    public.guests;
  v_id     text;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_phone like '62%' then
    v_phone := '0' || substr(v_phone, 3);
  end if;

  select * into v_row from public.guests where phone = v_phone;
  if found then
    if lower(v_row.full_name) = lower(v_name) then
      return json_build_object('id', v_row.id, 'full_name', v_row.full_name, 'phone', v_row.phone,
                               'email', v_row.email, 'registered_at', v_row.registered_at, 'existing', true);
    end if;
    raise exception 'phone_taken' using errcode = 'P0001';
  end if;

  if (select count(*) from public.guests) >= 300 then
    raise exception 'registration_closed' using errcode = 'P0001';
  end if;

  loop
    v_id := 'NEO-';
    for i in 1..5 loop
      v_id := v_id || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into public.guests (id, full_name, phone, email)
      values (v_id, v_name, v_phone, v_email)
      returning * into v_row;
      exit;
    exception when unique_violation then
      -- Either the random ID collided (try again) or the same number was
      -- registered at the same moment from another phone.
      if exists (select 1 from public.guests where phone = v_phone) then
        raise exception 'phone_taken' using errcode = 'P0001';
      end if;
    end;
  end loop;

  return json_build_object('id', v_row.id, 'full_name', v_row.full_name, 'phone', v_row.phone,
                           'email', v_row.email, 'registered_at', v_row.registered_at, 'existing', false);
end;
$$;

revoke all on function public.register_guest(text, text, text) from public;
grant execute on function public.register_guest(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Live updates to every open admin screen (respects the policies above).
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'guests'
  ) then
    alter publication supabase_realtime add table public.guests;
  end if;
end;
$$;

-- ============================================================================
-- Making someone an admin (run after creating their user under
-- Authentication → Users → Add user, with "Auto Confirm User" ticked):
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'door@yourdomain.com';
-- ============================================================================
