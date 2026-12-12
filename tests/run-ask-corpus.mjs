/* Runs the mechanic's corpus against the real page, headless. Behaviour, not wording.
   Usage: node tests/run-ask-corpus.mjs
   Exits non-zero when a case fails, so it can sit in front of any release. */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const PORT = 8699;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(PORT, r));

const sleep = (n) => new Promise((r) => setTimeout(r, n));
const cport = 9479;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/ask-corpus-${Date.now()}`, '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
await sleep(4000);
const tabs = await (await fetch(`http://localhost:${cport}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const waiting = new Map(); const consoleErrors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push((m.params.args || []).map((a) => a.description || a.value).join(' ').slice(0, 200));
  if (m.id && waiting.get(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
};
const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('page error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300));
  return r.result.value;
};

await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
await call('Network.setBlockedURLs', { urls: ['*supabase*'] });
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
await sleep(2800);

const PROFILES = {
  car: { car: true, codes: [{ code: 'P0118', status: 'stored', module: 'engine' }], live: { '05': 112, '0C': 820, '10': 3.2, '0B': 32 } },
  carcool: { car: true, codes: [], live: { '05': 88, '0C': 780, '10': 3.1, '0B': 34 } },
  nocar: { car: false, codes: [], live: {} }
};
const SEED = (profile) => {
  const p = PROFILES[profile] || PROFILES.car;
  return `(() => {
  const now = Date.now();
  SAD.db.license = { key: 'SAD-TEST-TEST-TEST', tier: 'pro', provider: 'local', activatedAt: now, checkedAt: now, expires: null, device: SAD.licenseClient.deviceId() };
  SAD.isActive = () => true; if (SAD.routeOpen) SAD.routeOpen = () => true;
  SAD.db.vehicles = ${p.car ? "[{ id: 'v1', make: 'تويوتا', model: 'كورولا', year: 2016, plate: 'ABC 123', fuel: 'petrol', engineL: 1.6 }]" : '[]'};
  SAD.db.activeVehicleId = ${p.car ? "'v1'" : 'null'};
  SAD.dtcs = { stored: ${JSON.stringify(p.codes)}, pending: [], permanent: [], at: now };
  SAD.live.last = ${JSON.stringify(p.live)};
  SAD.live.lastT = now - 3000;
  if (SAD.askFlow) SAD.askFlow.reset();
  if (SAD.askDlg) SAD.askDlg.reset();
  SAD.save && SAD.save();
  return JSON.stringify({ hasCar: !!(SAD.askCtx && SAD.askCtx.snapshot().hasCar), codes: (SAD.askCtx ? SAD.askCtx.codes().length : -1) });
})()`;
};

/* the car's name follows the language: a year is a number the app narrates, not a value read
   from the car, so Arabic must print ٢٠١٦ and English 2016 */
const vlabel = JSON.parse(await ev(`(() => { const v = { make: 'تويوتا', model: 'كورولا', year: 2016 };
  SAD.lang = 'ar'; const ar = SAD.vehicleLabel(v); SAD.lang = 'en'; const en = SAD.vehicleLabel(v); SAD.lang = 'ar';
  return JSON.stringify({ ar: ar, en: en }); })()`));
const vlabelOk = vlabel.ar.indexOf('٢٠١٦') >= 0 && vlabel.en.indexOf('2016') >= 0 && vlabel.ar.indexOf('2016') < 0;
console.log((vlabelOk ? 'ok   ' : 'FAIL ') + 'the car name follows the language  [' + vlabel.ar + ' / ' + vlabel.en + ']');
if (!vlabelOk) process.exitCode = 1;

const corpus = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/ask-corpus.json'), 'utf8'));
let pass = 0; const fails = [];
for (const c of corpus.cases) {
  const seedInfo = await ev(SEED(c.seed || 'car'));
  const turns = JSON.stringify(c.turns);
  const run = `(() => {
    if (SAD.askFlow) SAD.askFlow.reset();
    if (SAD.askDlg) SAD.askDlg.reset();
    const turns = ${turns};
    const out = [];
    turns.forEach((t) => { const r = SAD.askFlow.ask(t, {}); out.push({ id: r && r.id, text: String(r && r.text || ''), chips: (r && r.chips) || [] }); });
    return JSON.stringify(out);
  })()`;
  let a, b;
  try { a = JSON.parse(await ev(run)); b = JSON.parse(await ev(run)); }
  catch (e) { fails.push({ name: c.name, why: e.message }); continue; }
  const last = a[a.length - 1];
  /* the app prints Arabic-Indic digits; expectations are written in Latin digits */
  const plain = (x) => String(x || '').replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
  if ((c.expect || {}).facts) {
    const snap = JSON.parse(await ev(`JSON.stringify((()=>{const s=SAD.askCtx.snapshot();return {hasCar:s.hasCar, codes:s.codes.length, coolant: s.readings.coolant ? s.readings.coolant.value : null, coolantRange: s.readings.coolant ? s.readings.coolant.range : null}})())`));
    const want = c.expect.facts;
    const wrong = Object.keys(want).filter((k) => snap[k] !== want[k]).map((k) => `${k} ${snap[k]} != ${want[k]}`);
    if (wrong.length) fails.push({ name: c.name, why: 'facts: ' + wrong.join('; ') });
  }
  const why = [];
  const x = c.expect || {};
  if (x.id && last.id !== x.id) why.push(`id ${last.id} != ${x.id}`);
  if (x.idStarts && !String(last.id || '').startsWith(x.idStarts)) why.push(`id ${last.id} does not start with ${x.idStarts}`);
  (x.textHas || []).forEach((t) => { if (!plain(last.text).includes(t)) why.push(`missing "${t}"`); });
  (x.textNotHas || []).forEach((t) => { if (plain(last.text).includes(t)) why.push(`must not contain "${t}"`); });
  if (JSON.stringify(a) !== JSON.stringify(b)) why.push('not deterministic: two runs differ');
  if (why.length) fails.push({ name: c.name, why: why.join('; '), got: last });
  if (process.env.SHOW) console.log('      text: ' + String(last.text));
  else pass++;
  console.log((why.length ? 'FAIL ' : 'ok   ') + c.name + '  [' + seedInfo + ']');
  if (why.length) console.log('      ' + why.join('; ') + '\n      got: ' + String(last.text).slice(0, 160));
}

console.log('\n' + pass + '/' + corpus.cases.length + ' cases passed');
if (consoleErrors.length) console.log('console errors: ' + JSON.stringify(consoleErrors.slice(0, 3)));
ws.close(); chrome.kill(); server.close();
process.exit(fails.length ? 1 : 0);
