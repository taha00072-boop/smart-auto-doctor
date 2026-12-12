/* The two windows, on a fabricated clock.

   The owner's rule, in his terms: 15 days for a network cut beyond anyone's control, 3 days for a
   period that ended and was not renewed - counted from the expiry date, not from the last check.
   The shorter one wins where both apply, and neither one ever delays a stop the app has already
   received.

   Every case is driven through the app's own `C.evaluate` with an explicit `now`, so nothing waits
   and nothing depends on the real date. Proven in both directions: inside the window it works,
   past it it stops.

   Usage: node tests/windows.mjs */
import fs from 'node:fs';
import vm from 'node:vm';

const DAY = 86400000;
const fails = [];
let passes = 0;
const ok = (cond, what) => { if (cond) passes++; else fails.push(what); };

const store = {};
const ctx = {
  console, Date, JSON, Math, Promise, setTimeout, clearTimeout,
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  navigator: { onLine: true },
  location: { hostname: 'example.test' },
  fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) })
};
ctx.window = ctx; ctx.self = ctx;
vm.createContext(ctx);
/* the real keys file, so the two numbers are read from where the app reads them */
for (const f of ['js/license-keys.js', 'js/license-client.js', 'js/license.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
const SAD = ctx.SAD;
SAD.config = { supabase: { url: 'https://example.test', anonKey: 'sb_publishable_x' } };
SAD.db = { license: null };
const C = SAD.licenseClient;

const NOW = Date.UTC(2026, 11, 12, 12, 0, 0);
const lic = (o) => Object.assign({ key: 'SAD-AAAA-BBBB-CCCC', tier: 'pro', expires: null, activatedAt: NOW - 40 * DAY, checkedAt: NOW, device: 'dev-1234567890', provider: 'supabase' }, o || {});
const ev = (o) => C.evaluate(lic(o), NOW);

/* the numbers are named keys, not bare numbers in two places */
ok(SAD.licenseKeys.server.offlineDays === 15, 'the network window must be a named key, offlineDays: 15');
ok(SAD.licenseKeys.server.expiryDays === 3, 'the expiry window must be a named key, expiryDays: 3');
ok(!('graceDays' in SAD.licenseKeys.server), 'the old single number must be gone, not left beside the two');

/* 1. a valid licence with no server contact: 15 days */
ok(ev({ checkedAt: NOW - 14 * DAY }).active === true, 'valid, last check 14 days ago: must still work');
ok(ev({ checkedAt: NOW - 15 * DAY }).active === true, 'valid, last check exactly 15 days ago: must still work (the window is not passed)');
ok(ev({ checkedAt: NOW - 16 * DAY }).active === false, 'valid, last check 16 days ago: must stop');
ok(ev({ checkedAt: NOW - 16 * DAY }).reason === 'grace', 'the network window must report the network reason, not expiry');

/* 2. a period that ended: 3 days from the expiry date, whatever the checks say */
ok(ev({ expires: NOW - 2 * DAY, checkedAt: NOW - 1 * DAY }).active === true, 'expired 2 days ago: must still work');
ok(ev({ expires: NOW - 3 * DAY, checkedAt: NOW }).active === true, 'expired exactly 3 days ago: must still work');
ok(ev({ expires: NOW - 4 * DAY, checkedAt: NOW - 1 * DAY }).active === false, 'expired 4 days ago with a fresh-ish check: must stop');
ok(ev({ expires: NOW - 4 * DAY, checkedAt: NOW }).active === false, 'expired 4 days ago with a check just now: must stop - the window runs from the expiry date, not the check');
ok(ev({ expires: NOW - 4 * DAY, checkedAt: NOW - 1 * DAY }).reason === 'expired', 'the expiry window must report the expiry reason, not the network one');

/* 3. the both-apply case: expiry 4 days ago, last check 1 day ago - the short window wins */
{
  const r = ev({ expires: NOW - 4 * DAY, checkedAt: NOW - 1 * DAY });
  ok(r.active === false && r.reason === 'expired', 'both windows apply: the short one must win, got ' + JSON.stringify(r));
}

/* 4. a stop the server actually sent beats both windows, at any point */
ok(ev({ stopped: { reason: 'suspended', at: NOW - DAY }, checkedAt: NOW }).active === false, 'a received stop must stop at once, whatever the dates say');
ok(ev({ stopped: { reason: 'suspended', at: NOW - DAY }, expires: NOW - 1 * DAY, checkedAt: NOW }).reason === 'suspended', 'a received stop must keep its own reason');
ok(ev({ stopped: { reason: 'revoked', at: NOW - 20 * DAY }, checkedAt: NOW - 20 * DAY }).active === false, 'a stop must not be softened by a window that has also passed');

/* 5. the long offline window still reports that a re-check is wanted before it is fatal */
ok(ev({ checkedAt: NOW - 2 * DAY }).needsRecheck === true, 'two days without a check must ask for a re-check');

console.log(`${passes} assertions pass, ${fails.length} fail`);
if (fails.length) { for (const f of fails) console.log('FAIL  ' + f); process.exit(1); }
console.log('15 days for a network cut, 3 for an ended period, the shorter wins, and a received stop waits for nothing\n');
