/* Optional configuration. Leave empty to run fully offline with local license verification.
   To verify licenses on Supabase later, fill url + anonKey (the PUBLIC anon key only, never the service key). See README and docs/supabase.sql. */
window.SAD = window.SAD || {};
window.SAD.config = { supabase: { url: '', anonKey: '' } };
