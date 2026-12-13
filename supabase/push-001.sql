-- Web Push subscriptions for Smart Auto Doctor. NOT RUN. Owner side: read, then run once in the Supabase SQL editor.
-- Nothing here touches the licence tables or the licence RPCs.

create table if not exists public.push_subscriptions (
  id          bigserial primary key,
  device_id   text        not null,
  endpoint    text        not null unique,
  p256dh      text        not null,
  auth        text        not null,
  license_key text        null,            -- filled when a licence is on that device; null for «حمّل ومفعّلش»
  created_at  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);
create index if not exists push_subscriptions_device_idx on public.push_subscriptions (device_id);

-- No policies on purpose: with RLS on and nothing granted, the public key can neither read nor write the table.
-- Only the two functions below (security definer) and the Edge Function (service role) touch it.
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

-- Register or refresh one device subscription. Open to the public key because a person who never activated has no key.
-- Guards: https endpoint of sane size, short fields, at most 5 subscriptions per device, and a global flood brake.
create or replace function public.register_push(p_device text, p_sub jsonb, p_key text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_ep text := p_sub->>'endpoint';
  v_p  text := p_sub->>'p256dh';
  v_a  text := p_sub->>'auth';
begin
  if p_device is null or length(p_device) < 6 or length(p_device) > 80 then return jsonb_build_object('ok', false, 'reason', 'bad_request'); end if;
  if v_ep is null or v_ep !~ '^https://' or length(v_ep) > 700 then return jsonb_build_object('ok', false, 'reason', 'bad_request'); end if;
  if v_p is null or length(v_p) > 200 or v_a is null or length(v_a) > 100 then return jsonb_build_object('ok', false, 'reason', 'bad_request'); end if;
  if p_key is not null and length(p_key) > 80 then return jsonb_build_object('ok', false, 'reason', 'bad_request'); end if;
  if (select count(*) from push_subscriptions where created_at > now() - interval '1 minute') > 200 then
    return jsonb_build_object('ok', false, 'reason', 'rate_limited');
  end if;
  if not exists (select 1 from push_subscriptions where endpoint = v_ep)
     and (select count(*) from push_subscriptions where device_id = p_device) >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'device_cap');
  end if;
  insert into push_subscriptions (device_id, endpoint, p256dh, auth, license_key)
  values (p_device, v_ep, v_p, v_a, nullif(p_key, ''))
  on conflict (endpoint) do update
    set device_id = excluded.device_id, p256dh = excluded.p256dh, auth = excluded.auth,
        license_key = coalesce(excluded.license_key, push_subscriptions.license_key), last_seen = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.unregister_push(p_device text, p_endpoint text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  delete from push_subscriptions where device_id = p_device and endpoint = p_endpoint;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.register_push(text, jsonb, text) to anon, authenticated;
grant execute on function public.unregister_push(text, text) to anon, authenticated;

-- Used by the sender to skip licences that must not get notices. Read-only mirror of the panel's own gate:
-- the key is revoked, the key has expired, or the panel blocked this device. It is written here rather than
-- calling _license_eval / check_license because those write a license_attempts row and last_check_at on every
-- call, and a sender looping over subscriptions must not write attempt history or trip the failure throttle.
-- Service role only: it answers questions about a key, and the anon key is public in the app.
-- PRE-FLIGHT (run this first, one line):  select column_name, data_type from information_schema.columns
--   where table_name = 'license_devices' order by ordinal_position;
-- This function reads only public.licenses (status, expires_at), which is the schema the app ships.
-- A per-device block is NOT read: this project has no license_devices table, and a body that names one
-- would fail at creation. If such a table is added later, add the exists() clause back here.
-- (older note) This function expects license_devices to have the columns key, device and blocked. If they are named
-- differently, change the three names in the exists() below before running.
create or replace function public.push_key_is_stopped(p_key text, p_device text default null)
returns boolean language sql security definer set search_path = public stable as $$
  select coalesce((
    select (l.status is distinct from 'active')
        or (l.expires_at is not null and l.expires_at < now())
    from public.licenses l
    where l.key = upper(regexp_replace(coalesce(p_key, ''), '\s', '', 'g'))
  ), true);   -- a key that is not in licenses at all is not a licence to be messaging: treat it as stopped
$$;
revoke all on function public.push_key_is_stopped(text, text) from public, anon, authenticated;
grant  execute on function public.push_key_is_stopped(text, text) to service_role;
