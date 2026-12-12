-- app-016: a suspended licence answers as suspended, not as cancelled.
--
-- ORDER: run the panel's migration-015 FIRST. It loosens the status check to
-- ('active','revoked','suspended') and adds the suspension reason, actor and timestamp. This file
-- only replaces one function and reads nothing those columns do not already allow, but without 015
-- a suspended row cannot exist at all.
--
-- This is the app repo's own copy of the one function that decides whether a key is valid. The body
-- below is byte-for-byte the body in docs/supabase.sql except the two lines marked in the comment:
-- nothing else in the function was retyped by hand.
--
-- Effect on the phone: js/license-client.js treats 'suspended' as a stop (STOP_REASONS), so the app
-- locks at the next check, keeps the key, and the next ok from the server clears the flag with no
-- re-activation. Before this file, a suspended row fell into the generic non-active branch and the
-- customer read "this key was revoked" - the wrong sentence and the wrong threat.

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
  -- a suspended row is its own answer, not a cancellation: the customer is told the code is
  -- suspended and to speak to the seller, and the key stays on the phone so a resume puts it
  -- back with nobody typing it again.
  if l.status = 'suspended' then return json_build_object('ok', false, 'reason', 'suspended'); end if;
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
