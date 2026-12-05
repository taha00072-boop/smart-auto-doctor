-- Smart Auto Doctor: server-side license verification on Supabase.
create table if not exists licenses (
  key text primary key,
  tier text not null check (tier in ('basic','pro','advanced')),
  expires_at timestamptz,
  revoked boolean not null default false,
  device text,                 -- first device that activated it
  max_devices int not null default 1,
  activated_at timestamptz,
  note text
);
alter table licenses enable row level security;
-- No policies: the anon role cannot read or write the table directly. Only the function below can.
create or replace function verify_license(p_key text, p_device text)
returns json language plpgsql security definer set search_path = public as $$
declare l licenses;
begin
  select * into l from licenses where key = upper(trim(p_key));
  if not found then return json_build_object('ok', false, 'reason', 'unknown'); end if;
  if l.revoked then return json_build_object('ok', false, 'reason', 'revoked'); end if;
  if l.expires_at is not null and l.expires_at < now() then return json_build_object('ok', false, 'reason', 'expired'); end if;
  if l.device is null then update licenses set device = p_device, activated_at = now() where key = l.key;
  elsif l.device <> p_device and l.max_devices <= 1 then return json_build_object('ok', false, 'reason', 'other_device'); end if;
  return json_build_object('ok', true, 'tier', l.tier, 'expires', l.expires_at);
end $$;
grant execute on function verify_license(text, text) to anon;
-- Issue keys: generate with tools/keygen.mjs or admin.html (Download SQL insert), run the insert in the SQL editor.
-- Revoke: update licenses set revoked = true where key = 'SAD-...';
