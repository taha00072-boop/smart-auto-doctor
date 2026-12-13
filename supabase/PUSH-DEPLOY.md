# Push: deploy steps (owner side, nothing here has been run)

1. SQL: open Supabase > SQL editor, paste supabase/push-001.sql, run. Check: Table editor shows push_subscriptions; Database > Functions lists register_push, unregister_push, push_key_is_stopped.
2. push_key_is_stopped is real, not a stub: it skips a key that is revoked, a key that has expired, and a device the panel blocked, and it treats a key that is not in licenses at all as stopped. It reads public.licenses only (status, expires_at) - this project has no license_devices table, so a per-device block is not part of the check. A suspended row is skipped because its status is not 'active'. It is granted to the service role only, so the public anon key cannot use it to probe a key's status.
   Before sending anything, one read-only check that nothing goes to the wrong phone:
   select count(*) filter (where push_key_is_stopped(license_key, device_id)) as would_skip,
          count(*) filter (where license_key is null) as unactivated,
          count(*) as total
   from public.push_subscriptions;
3. Keys: on any computer with node, run `npx web-push generate-vapid-keys`. Keep the private key out of chat and out of the repo.
4. Edge Function: Supabase > Edge Functions > create `send-push`, paste supabase/functions/send-push/index.ts, deploy. Turn OFF "Verify JWT" (the function checks its own admin token).
5. Secrets for that function: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. mailto:smartautodoctor.eg@gmail.com), PUSH_ADMIN_TOKEN (long random string), optional SKIP_STOPPED_LICENCES.
6. App: put the PUBLIC key in js/config.js as push.vapidPublicKey and deploy the web build. Until it is set the app shows no notification card and does nothing.
7. Test send to yourself first: POST to the function URL with header x-admin-token and body {"title":"...","body":"...","level":"info","audience":"all","dry_run":true} to count, then without dry_run.

## Where this sits in the migration order

`push-001.sql` is independent of the licence migrations: it adds the push tables and two functions and
touches no licence row. It can run before or after the panel's migration-015 and the app's app-016, in
any order. Its stopped check is `l.status is distinct from 'active'`, so a suspended workshop gets no
notices whether or not app-016 has run yet.
