/* The push card, proven in both directions.

   Two ways this feature lies to a person, and both are tested here:
   - it asks for permission when nobody tapped, or asks again after a refusal;
   - it shows notifications as "on" when the phone is not actually registered, so a notice the
     workshop sends never arrives and nothing on the screen ever said so.

   js/push.js runs against a stubbed browser, so each case is a second and nothing depends on a real
   service worker, a real prompt or a real server.

   Usage: node tests/push.mjs */
import fs from 'node:fs';
import vm from 'node:vm';

const fails = [];
let passes = 0;
const ok = (cond, what) => { if (cond) passes++; else fails.push(what); };
const T = (en) => en;
const esc = (s) => String(s);

function boot(opts) {
  const o = Object.assign({ permission: 'default', promptAnswer: 'granted', pushManager: true, serviceWorker: true, capacitor: false, ios: false, standalone: false, saveOk: true }, opts || {});
  const store = {};
  let prompts = 0;
  const subs = [];
  const makeSub = () => {
    const s = { endpoint: 'https://push.example/' + subs.length, toJSON: () => ({ endpoint: s.endpoint, keys: { p256dh: 'k', auth: 'a' } }), unsubscribe: async () => { s.gone = true; return true; } };
    return s;
  };
  const ctx = {
    console, Date, JSON, Math, Promise, setTimeout, clearTimeout, Uint8Array,
    atob: (v) => Buffer.from(v, 'base64').toString('binary'),
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    navigator: { userAgent: o.ios ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' : 'Mozilla/5.0 Chrome/120', platform: 'x', standalone: o.standalone },
    Notification: { get permission() { return o.permission; }, requestPermission: async () => { prompts++; o.permission = o.promptAnswer; return o.promptAnswer; } },
    fetch: async () => ({ ok: true, status: 200, json: async () => (o.saveOk ? { ok: true } : { ok: false }) }),
    matchMedia: () => ({ matches: !!o.standalone })
  };
  if (o.pushManager) ctx.PushManager = function () {};
  if (o.serviceWorker) ctx.navigator.serviceWorker = { ready: Promise.resolve({ pushManager: o.pushManager ? { getSubscription: async () => subs[0] || null, subscribe: async () => { const s = makeSub(); subs.push(s); return s; } } : undefined }) };
  if (o.capacitor) ctx.Capacitor = { isNativePlatform: () => true, Plugins: {} };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('js/push.js', 'utf8'), ctx, { filename: 'js/push.js' });
  const SAD = ctx.SAD;
  SAD.config = { supabase: { url: 'https://example.test', anonKey: 'sb_publishable_x' }, push: { vapidPublicKey: 'B'.repeat(40) } };
  SAD.licenseClient = { deviceId: () => 'dev-1234567890' };
  SAD.db = { license: null };
  SAD.T = T;
  return { P: SAD.push, prompts: () => prompts, subs, store };
}

/* 1. nothing prompts on its own: not the card, not the state, not the startup re-link */
{
  const { P, prompts } = boot({ permission: 'default' });
  P.card(T, esc); P.state();
  await P.relink();
  ok(prompts() === 0, 'no prompt may happen without a tap (card, state, relink all ran)');
  ok(P.state() === 'default', 'a phone that has never decided must read as undecided');
  const html = P.card(T, esc);
  ok(/data-push-on/.test(html), 'an undecided phone must get the button');
}

/* 2. a refusal is remembered and shown, and is never asked again */
{
  const { P, prompts } = boot({ permission: 'default', promptAnswer: 'denied' });
  const r = await P.enable();
  ok(r.ok === false && r.reason === 'denied', 'a refused prompt must report denied, got ' + JSON.stringify(r));
  ok(P.state() === 'denied', 'after a refusal the state must be denied');
  const html = P.card(T, esc);
  ok(/blocked/.test(html), 'the card must say notifications are blocked');
  ok(!/data-push-on/.test(html), 'the card must not offer the button again after a refusal');
  await P.relink();
  ok(prompts() === 1, 'the refusal must not be re-prompted on the next open, prompts=' + prompts());
}

/* 3. permission granted but the server did not store it: nothing may claim to be on */
{
  const { P, subs } = boot({ permission: 'default', promptAnswer: 'granted', saveOk: false });
  const r = await P.enable();
  ok(r.ok === false && r.reason === 'server', 'a registration the server refused must report a failure, got ' + JSON.stringify(r));
  ok(subs[0] && subs[0].gone === true, 'the subscription must be taken back when the server did not store it');
  ok(P.state() === 'unlinked', 'granted permission without a stored registration must not read as on, got ' + P.state());
  const html = P.card(T, esc);
  ok(/not registered/.test(html), 'the card must say the device is not registered');
  ok(!/are on for this phone/.test(html), 'the card must not say notifications are on');
  ok(/data-push-on/.test(html), 'the card must offer a way to try again');
}

/* 4. the happy path: stored, and only then does it say on */
{
  const { P, subs } = boot({ permission: 'default', promptAnswer: 'granted', saveOk: true });
  const r = await P.enable();
  ok(r.ok === true, 'a stored registration must report success, got ' + JSON.stringify(r));
  ok(subs.length === 1 && subs[0].gone !== true, 'the subscription must stay live when the server stored it');
  ok(P.state() === 'granted', 'a stored registration must read as granted');
  ok(/are on for this phone/.test(P.card(T, esc)), 'the card must say notifications are on');
  ok(!/data-push-on/.test(P.card(T, esc)), 'the card must not offer the button once it is on');
}

/* 5. the installed app: it says so, and it never pretends */
{
  const { P, prompts } = boot({ capacitor: true, permission: 'granted' });
  ok(P.state() === 'apk', 'the installed app must be its own state, got ' + P.state());
  const html = P.card(T, esc);
  ok(html.length > 0, 'the installed app must still get a card, not silence');
  ok(/cannot reach inside this app/.test(html), 'the installed app card must say notices cannot reach inside it');
  ok(!/data-push-on/.test(html), 'the installed app must not offer a button that cannot work');
  const r = await P.enable();
  ok(r.ok === false && r.reason === 'apk', 'enabling inside the installed app must refuse honestly, got ' + JSON.stringify(r));
  ok(prompts() === 0, 'the installed app must never trigger a browser prompt');
}

/* 6. a browser with no push support says so instead of showing nothing */
{
  const { P } = boot({ serviceWorker: false });
  ok(P.state() === 'unsupported', 'a browser without push must read as unsupported, got ' + P.state());
  const html = P.card(T, esc);
  ok(/cannot show notifications/.test(html), 'the unsupported card must say the browser cannot show notifications');
  ok(!/data-push-on/.test(html), 'the unsupported card must not offer a button');
}

/* 7. iPhone outside the Home Screen */
{
  const { P } = boot({ ios: true, standalone: false, permission: 'default' });
  ok(P.state() === 'needs-install', 'iPhone in Safari must read as needs-install, got ' + P.state());
  ok(/Home Screen/.test(P.card(T, esc)), 'the iPhone card must name the Home Screen');
}

/* 8. nothing is shown at all until the feature is switched on with a key */
{
  const { P } = boot({ permission: 'default' });
  P.configured = () => false;
  ok(P.card(T, esc) === '', 'with no VAPID key the card must not appear');
}

console.log(`${passes} assertions pass, ${fails.length} fail`);
if (fails.length) { for (const f of fails) console.log('FAIL  ' + f); process.exit(1); }
console.log('no prompt without a tap, a refusal is remembered, and "on" is only said when the server stored it\n');
