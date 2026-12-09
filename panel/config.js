/* Smart Auto Doctor - license panel settings.
   Fill these two values from Supabase > Project Settings > API.
   Both are PUBLIC (they are in the app too). They cannot read, create or
   revoke a key on their own: every panel action runs on the server and
   checks your login email against the admin_users table.
   NEVER put the service_role / secret key or the database password here. */
window.SAD_PANEL = {
  supabase: {
    url: 'https://jvthqihadfvjsovtqffv.supabase.co',
    anonKey: 'sb_publishable_Kku3WE0I6iINfqIpv6pHBw_9i2n2eGU'
  }
};
