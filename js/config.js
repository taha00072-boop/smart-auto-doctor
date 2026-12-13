/* Supabase settings ONLY (licenses are verified on the server when these two are filled).
   url:     your Project URL, like https://abcdxyz.supabase.co
   anonKey: the PUBLIC key from Supabase > Project Settings > API (the "anon" key that starts with eyJ, or the "publishable" key sb_publishable_...).
   NEVER put the service_role / secret key or the database password here: this file is public.
   Leave both empty to run without a server (local development keys only). Setup: docs/supabase.sql and README section 6. */
window.SAD = window.SAD || {};
window.SAD.config = { push: { vapidPublicKey: '' }, supabase: { url: 'https://jvthqihadfvjsovtqffv.supabase.co', anonKey: 'sb_publishable_Kku3WE0I6iINfqIpv6pHBw_9i2n2eGU' } };

/* The build number this copy is. It is shown in Settings so the owner can always say which build
   he is on. Keep it equal to VERSION in sw.js and versionName in android/app/build.gradle.
   1.6.90 is web only on purpose: no new APK was built for the notice levels. */

/* Google Drive backup (optional). Paste the OAuth 2.0 "Web application" client ID from Google Cloud
   Console between the quotes. While it is empty the cloud path stays off and the screen says so in
   one line; the local export and import never depend on it. Steps: README, section "Google Drive". */
window.SAD.config.googleClientId = '330828488356-p8o9qrm1nujd64q9nmg1tk76obji1m0k.apps.googleusercontent.com';
window.SAD.build = '1.6.331';
