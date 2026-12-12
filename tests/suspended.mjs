/* A suspended licence answers as suspended, and a resume puts it back without re-activation.

   Pure node: js/license-client.js and js/license.js are loaded against a small window stub, and
   fetch is a scripted server, so every direction is proven in a second with no browser and no
   waiting on a clock.

   The three things this holds, in both directions:
   - a suspended row is a definitive stop, not a failed check;
   - a resumed row clears the stop and the same key works again with nobody typing it;
   - an unrecognised reason stays "could not check", because that is the guard that keeps a typo
     in the server from locking a paying workshop out.

   Usage: node tests/suspended.mjs */
import fs from 'node:fs';
import vm from 'node:vm';

const fails = [];
let passes = 0;
const ok = (cond, what) => { if (cond) passes++; else fails.push(what); };

function boot(script) {
  const store = {};
  const ctx = {
    console,
    Date,
    JSON,
    Math,
    Promise,
    setTimeout,
    clearTimeout,
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    navigator: { onLine: true },
    location: { hostname: 'example.test' },
    document: { addEventListener() {}, visibilityState: 'visible' },
    fetch: async () => ({ ok: true, status: 200, json: async () => script.shift() || { ok: false, reason: 'unknown' } })
  };
  ctx.window = ctx;
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of ['js/license-client.js', 'js/license.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
  const SAD = ctx.SAD;
  SAD.config = { supabase: { url: 'https://example.test', anonKey: 'sb_publishable_x' } };
  SAD.licenseKeys = { server: {} };
  SAD.audit = () => {};
  SAD.save = () => {};
  SAD.render = () => {};
  SAD.toast = () => {};
  SAD.T = (en, ar) => en;
  SAD.showNotice = () => {};
  const now = Date.now();
  SAD.db = { license: { key: 'SAD-AAAA-BBBB-CCCC', tier: 'pro', expires: null, activatedAt: now, checkedAt: now, device: 'dev-1234567890', provider: 'supabase' } };
  return { SAD, ctx, store };
}

/* ---- 1. the server says suspended ---- */
{
  const { SAD } = boot([{ ok: false, reason: 'suspended' }]);
  const r = await SAD.license.checkNow();
  ok(r.stopped === true && r.reason === 'suspended', 'a suspended answer must be a stop, got ' + JSON.stringify(r));
  ok(SAD.db.license && SAD.db.license.stopped && SAD.db.license.stopped.reason === 'suspended', 'the stop must be recorded on the stored licence');
  ok(SAD.db.license && SAD.db.license.key === 'SAD-AAAA-BBBB-CCCC', 'the key must stay on the phone so a resume needs no re-typing');
  const ev = SAD.license.current();
  ok(ev.active === false && ev.reason === 'suspended', 'the app must be inactive with the suspended reason, got ' + JSON.stringify(ev));
  ok(SAD.licenseClient.reasonText('suspended', SAD.T).indexOf('suspended') >= 0, 'the customer must be told it is suspended, not cancelled');
  ok(SAD.licenseClient.reasonText('suspended', SAD.T).indexOf('revoked') < 0, 'the suspended sentence must not also say revoked');
}

/* ---- 2. the server says ok again: back to work, same key ---- */
{
  const { SAD } = boot([{ ok: false, reason: 'suspended' }, { ok: true, tier: 'pro', expires: null }]);
  await SAD.license.checkNow();
  const before = SAD.db.license.key;
  const r = await SAD.license.checkNow();
  ok(r.ok === true && r.restored === true, 'a resume must report restored, got ' + JSON.stringify(r));
  ok(!SAD.db.license.stopped, 'the stop must be cleared by a real ok');
  const ev = SAD.license.current();
  ok(ev.active === true && ev.key === before, 'the app must work again on the same key, got ' + JSON.stringify(ev));
}

/* ---- 3. an unrecognised reason is "could not check", never a stop ---- */
{
  const { SAD } = boot([{ ok: false, reason: 'suspended_typo' }]);
  const r = await SAD.license.checkNow();
  ok(r.offline === true && !r.stopped, 'an unrecognised reason must count as a failed check, got ' + JSON.stringify(r));
  ok(!SAD.db.license.stopped, 'an unrecognised reason must not record a stop');
  ok(SAD.license.current().active === true, 'an unrecognised reason must not lock a paying workshop out');
}

/* ---- 4. revoked and expired still behave as before ---- */
{
  const { SAD } = boot([{ ok: false, reason: 'revoked' }]);
  const r = await SAD.license.checkNow();
  ok(r.stopped === true && r.reason === 'revoked', 'revoked must still be a stop, got ' + JSON.stringify(r));
}
{
  const { SAD } = boot([{ ok: false, reason: 'unknown' }]);
  const r = await SAD.license.checkNow();
  ok(r.gone === true && SAD.db.license === null, 'an unknown key must still leave the phone, got ' + JSON.stringify(r));
}

console.log(`${passes} assertions pass, ${fails.length} fail`);
if (fails.length) { for (const f of fails) console.log('FAIL  ' + f); process.exit(1); }
console.log('suspended is its own answer, a resume needs no re-typing, and a typo cannot lock anyone out\n');
