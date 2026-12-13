// Edge Function: send one notice to the stored Web Push subscriptions. NOT DEPLOYED.
// Secrets (Supabase > Edge Functions > Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:...),
// PUSH_ADMIN_TOKEN (any long random string; the caller must send it). SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY exist by default.
// Switch: SKIP_STOPPED_LICENCES = "true" (default) skips subscriptions whose licence must not get notices
// (revoked, expired, or a device the panel blocked, all read by push_key_is_stopped); set "false" to send to them too.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const env = (k: string) => Deno.env.get(k) ?? "";
webpush.setVapidDetails(env("VAPID_SUBJECT"), env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const skipStopped = (env("SKIP_STOPPED_LICENCES") || "true") !== "false";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "post only" }, 405);
  if (!env("PUSH_ADMIN_TOKEN") || req.headers.get("x-admin-token") !== env("PUSH_ADMIN_TOKEN")) return json({ error: "no" }, 401);
  let b: any; try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const title = String(b.title ?? "").trim().slice(0, 120), body = String(b.body ?? "").trim().slice(0, 300);
  if (!title || !body) return json({ error: "title and body are required" }, 400);
  const level = b.level === "critical" ? "critical" : b.level === "warn" ? "warn" : "info";
  const url = typeof b.url === "string" && b.url.startsWith("/") ? b.url : "/";
  const audience = ["all", "activated", "unactivated"].includes(b.audience) ? b.audience : "all";
  const dry = b.dry_run === true;

  let q = db.from("push_subscriptions").select("id,device_id,endpoint,p256dh,auth,license_key");
  if (audience === "activated") q = q.not("license_key", "is", null);
  if (audience === "unactivated") q = q.is("license_key", null);
  const { data: subs, error } = await q.limit(5000);
  if (error) return json({ error: error.message }, 500);

  /* per key and device, because the panel can block one device and leave the rest of the key working.
     A broken check means no notice rather than a notice to a stopped licence: fail closed. */
  const stoppedCache = new Map<string, boolean>();
  const stopped = async (k: string | null, dev: string | null) => {
    if (!k || !skipStopped) return false;
    const ck = k + "|" + (dev ?? "");
    if (!stoppedCache.has(ck)) {
      const { data, error } = await db.rpc("push_key_is_stopped", { p_key: k, p_device: dev });
      stoppedCache.set(ck, error ? true : data === true);
    }
    return stoppedCache.get(ck)!;
  };

  const payload = JSON.stringify({ title, body, level, url, tag: typeof b.tag === "string" ? b.tag : undefined });
  let sent = 0, skipped = 0, removed = 0, failed = 0;
  for (const s of subs ?? []) {
    if (await stopped(s.license_key, s.device_id)) { skipped++; continue; }   // row kept, only the send is skipped
    if (dry) { sent++; continue; }
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400, urgency: level === "critical" ? "high" : "normal" });
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) { await db.from("push_subscriptions").delete().eq("id", s.id); removed++; }
      else failed++;
    }
  }
  return json({ audience, level, total: subs?.length ?? 0, sent, skipped, removed, failed, dry_run: dry });
});
