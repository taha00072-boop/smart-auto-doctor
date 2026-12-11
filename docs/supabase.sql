-- =====================================================================
-- Smart Auto Doctor: SERVER-SIDE licenses on Supabase (v2)
-- Run this whole file ONCE in: Supabase dashboard > SQL Editor > New query > paste > Run.
-- Safe to run again later (it only creates what is missing / replaces the functions).
--
-- How it works
--  * Keys are created ONLY here, on the server, by YOU (SQL editor). The app can never create a key.
--  * A key is random (60 bits), so it cannot be guessed or forged from the public code.
--  * The app (and license.html) can only call two functions: activate_license and check_license.
--  * The licenses table itself cannot be read or written with the public anon key.
--  * Each key is bound to max_devices devices (default 1) on first activation.
--  * Failed attempts are throttled (per device and globally).
-- =====================================================================

-- ---------- tables ----------
create table if not exists public.licenses (
  key            text primary key,                       -- SAD-XXXX-XXXX-XXXX
  tier           text not null check (tier in ('basic','pro','advanced')),
  status         text not null default 'active' check (status in ('active','revoked')),
  expires_at     timestamptz,                            -- null = never expires
  max_devices    int  not null default 1 check (max_devices >= 1),
  devices        text[] not null default '{}',           -- device ids bound so far
  activated_at   timestamptz,                            -- first activation
  last_check_at  timestamptz,
  note           text,                                   -- who bought it (your reference)
  created_at     timestamptz not null default now()
);

create table if not exists public.license_attempts (
  id     bigserial primary key,
  ts     timestamptz not null default now(),
  device text,
  ok     boolean not null
);
create index if not exists license_attempts_ts_idx on public.license_attempts (ts);

-- Row level security ON with NO policies = nobody using the public key can touch these tables.
alter table public.licenses         enable row level security;
alter table public.license_attempts enable row level security;
revoke all on public.licenses         from anon, authenticated;
revoke all on public.license_attempts from anon, authenticated;
revoke all on sequence public.license_attempts_id_seq from anon, authenticated;

-- ---------- internal: random key generator (never callable from the app) ----------
create or replace function public._license_new_key() returns text
language plpgsql volatile set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- 32 symbols, no I O 0 1
  bytes bytea; k text; i int;
begin
  loop
    -- gen_random_uuid() is cryptographically random and built into Postgres (no extension needed)
    bytes := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex');
    k := '';
    for i in 0..11 loop
      k := k || substr(alphabet, (get_byte(bytes, i) & 31) + 1, 1);
    end loop;
    k := 'SAD-' || substr(k, 1, 4) || '-' || substr(k, 5, 4) || '-' || substr(k, 9, 4);
    exit when not exists (select 1 from public.licenses where licenses.key = k);
  end loop;
  return k;
end $$;

-- ---------- YOU run this to make a key (one per sale) ----------
--   select * from generate_license('pro', 12, 'Ahmed 0100xxxxxxx');
create or replace function public.generate_license(
  p_tier text, p_months int default 12, p_note text default null, p_max_devices int default 1)
returns table (key text, tier text, expires_at timestamptz, max_devices int, note text)
language plpgsql security definer set search_path = public as $$
declare k text; exp timestamptz;
begin
  p_tier := lower(trim(p_tier));
  if p_tier not in ('basic','pro','advanced') then raise exception 'tier must be basic, pro or advanced'; end if;
  if p_months is null or p_months <= 0 then exp := null; else exp := now() + make_interval(months => p_months); end if;
  k := public._license_new_key();
  insert into public.licenses (key, tier, expires_at, max_devices, note) values (k, p_tier, exp, greatest(coalesce(p_max_devices,1),1), p_note);
  return query select l.key, l.tier, l.expires_at, l.max_devices, l.note from public.licenses l where l.key = k;
end $$;

-- ---------- internal: the one place that decides if a key is valid ----------
create or replace function public._license_eval(p_key text, p_device text, p_bind boolean)
returns json language plpgsql security definer set search_path = public as $$
declare
  k text := upper(regexp_replace(coalesce(p_key,''), '\s', '', 'g'));
  d text := trim(coalesce(p_device,''));
  l public.licenses;
  fails_dev int; fails_all int;
begin
  if k !~ '^SAD-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$' then return json_build_object('ok', false, 'reason', 'format'); end if;
  if length(d) < 8 or length(d) > 100 then return json_build_object('ok', false, 'reason', 'bad_request'); end if;

  -- throttle: too many recent failures from this device, or from everyone
  select count(*) into fails_dev from public.license_attempts where not ok and device = d and ts > now() - interval '10 minutes';
  select count(*) into fails_all from public.license_attempts where not ok and ts > now() - interval '1 minute';
  if fails_dev >= 8 or fails_all >= 120 then return json_build_object('ok', false, 'reason', 'rate_limited'); end if;
  if random() < 0.02 then delete from public.license_attempts where ts < now() - interval '2 days'; end if;

  select * into l from public.licenses where licenses.key = k for update;
  if not found then
    insert into public.license_attempts (device, ok) values (d, false);
    return json_build_object('ok', false, 'reason', 'unknown');
  end if;
  if l.status <> 'active' then return json_build_object('ok', false, 'reason', 'revoked'); end if;
  if l.expires_at is not null and l.expires_at < now() then
    return json_build_object('ok', false, 'reason', 'expired', 'tier', l.tier, 'expires', l.expires_at);
  end if;

  if not (d = any(l.devices)) then
    if not p_bind then return json_build_object('ok', false, 'reason', 'not_activated'); end if;
    if coalesce(cardinality(l.devices), 0) >= l.max_devices then
      insert into public.license_attempts (device, ok) values (d, false);
      return json_build_object('ok', false, 'reason', 'device_limit');
    end if;
    update public.licenses set devices = array_append(devices, d), activated_at = coalesce(activated_at, now()), last_check_at = now() where licenses.key = k;
    l.devices := array_append(l.devices, d);
  else
    update public.licenses set last_check_at = now() where licenses.key = k;
  end if;

  insert into public.license_attempts (device, ok) values (d, true);
  return json_build_object('ok', true, 'key', k, 'tier', l.tier, 'expires', l.expires_at,
                           'devices_used', cardinality(l.devices), 'max_devices', l.max_devices, 'server_time', now());
end $$;

-- ---------- the only two functions the app may call ----------
-- activate_license: first use of a key on a device (binds the device, up to max_devices)
create or replace function public.activate_license(p_key text, p_device text) returns json
language sql security definer set search_path = public as $$ select public._license_eval(p_key, p_device, true) $$;
-- check_license: periodic re-check (never binds a new device)
create or replace function public.check_license(p_key text, p_device text) returns json
language sql security definer set search_path = public as $$ select public._license_eval(p_key, p_device, false) $$;

-- ---------- permissions: lock everything, then open exactly two functions ----------
revoke execute on function public._license_new_key()                          from public, anon, authenticated;
revoke execute on function public._license_eval(text, text, boolean)          from public, anon, authenticated;
revoke execute on function public.generate_license(text, int, text, int)      from public, anon, authenticated;
revoke execute on function public.activate_license(text, text)                from public;
revoke execute on function public.check_license(text, text)                   from public;
grant  execute on function public.activate_license(text, text) to anon, authenticated;
grant  execute on function public.check_license(text, text)    to anon, authenticated;

-- The self-trial from the start screen (public_start_trial, created by the license panel's
-- migration 004) is CLOSED as of 11 Dec 2026. It ran with the public key, so anyone could open a
-- trial without a code. The live project was fixed with a revoke in the SQL editor; this keeps a
-- restore from these files closed too. The guard is because this file does not create the function:
-- on a project that never had it, there is nothing to revoke.
do $$ begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'public_start_trial') then
    execute 'revoke execute on function public.public_start_trial(text, text, text, text) from public, anon, authenticated';
  end if;
end $$;

-- remove the old v1 function if you ever created it
drop function if exists public.verify_license(text, text);

notify pgrst, 'reload schema';

-- =====================================================================
-- DAILY COMMANDS (copy one line, run it in the SQL editor)
-- =====================================================================
-- Make a key (plan, months, note):
--   select * from generate_license('pro', 12, 'Ahmed 0100xxxxxxx');
--   select * from generate_license('basic', 6, 'Mona');
--   select * from generate_license('advanced', 0, 'Workshop X, no expiry');        -- 0 = never expires
--   select * from generate_license('pro', 12, 'Workshop Y, 3 devices', 3);          -- up to 3 devices
-- See all keys:
--   select key, tier, status, expires_at, cardinality(devices) as devices_used, max_devices, note, activated_at from licenses order by created_at desc;
-- Revoke / restore a key:
--   update licenses set status = 'revoked' where key = 'SAD-XXXX-XXXX-XXXX';
--   update licenses set status = 'active'  where key = 'SAD-XXXX-XXXX-XXXX';
-- Extend by 6 months:
--   update licenses set expires_at = coalesce(expires_at, now()) + interval '6 months' where key = 'SAD-XXXX-XXXX-XXXX';
-- Customer changed phone (free the device slot):
--   update licenses set devices = '{}' where key = 'SAD-XXXX-XXXX-XXXX';
