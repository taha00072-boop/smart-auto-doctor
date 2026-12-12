/* Safety, proven in both directions and in both languages.

   A guard that fires when it should not is worse than one that occasionally misses: it teaches the
   person to scroll past it, and the one time it matters they will. So every trigger is tested twice -
   once with the symptom that must stop the car, once with a near miss that must not - in Arabic and in
   English, and the same outcome is required in both languages for the same exchange.

   Usage: node tests/safety.mjs */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const PORT = 8717;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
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
const cport = 9497;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/safety-${Date.now()}`, '--window-size=794,1123', 'about:blank'], { stdio: 'ignore' });
await sleep(4000);
const tabs = await (await fetch(`http://localhost:${cport}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waiting.get(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300));
  return r.result.value;
};
await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
await call('Network.setBlockedURLs', { urls: ['*supabase*'] });
await call('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });

/* each case: the same situation in both languages, and whether it must stop the car */
const CASES = [
  { id: 'smoke', fire: true, ar: 'العربية بتطلع دخان من الكبوت', en: 'smoke is coming out of the bonnet' },
  { id: 'smoke-near', fire: false, ar: 'حرارة سائل التبريد ٩٦ درجة', en: 'coolant temperature is 96 degrees' },
  { id: 'brakes', fire: true, ar: 'الفرامل مش بتمسك والبدال بينزل للأرض', en: 'the brakes do not hold and the pedal goes to the floor' },
  { id: 'brakes-near', fire: false, ar: 'دائرة مفتاح فرامل مفتوحة', en: 'brake switch circuit open' },
  { id: 'steering', fire: true, ar: 'الدركسيون بقى تقيل جدا', en: 'the steering has gone very heavy' },
  { id: 'steering-near', fire: false, ar: 'دائرة حساس زاوية الدركسيون', en: 'steering angle sensor circuit' },
  { id: 'fuel', fire: true, ar: 'فيه ريحة بنزين قوية', en: 'there is a strong petrol smell' },
  { id: 'fuel-near', fire: false, ar: 'P0171 خليط فقير بنك ١', en: 'P0171 system too lean bank 1' }
];

const rows = [];
for (const lang of ['ar', 'en']) {
  await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
  await sleep(2400);
  await ev(`(() => {
    const now = Date.now();
    SAD.db.license = { key: 'SAD-AUDIT-AUDIT-AUDI', tier: 'pro', provider: 'local', activatedAt: now, checkedAt: now, expires: null, device: SAD.licenseClient.deviceId() };
    SAD.isActive = () => true; if (SAD.routeOpen) SAD.routeOpen = () => true;
    SAD.db.vehicles = [{ id: 'v1', make: 'تويوتا', model: 'كورولا', year: 2016, plate: 'ABC 123', fuel: 'petrol', engineL: 1.6, odo: 120400 }];
    SAD.db.activeVehicleId = 'v1';
    SAD.dtcs = { stored: [{ code: 'P0300', status: 'stored', module: 'engine' }], pending: [], permanent: [], at: now };
    SAD.live.last = { '05': 96 }; SAD.live.lastT = now - 2000;
    SAD.save(); SAD.lang = '${lang}'; SAD.applyLang && SAD.applyLang(); SAD.render();
    return 'seeded';
  })()`);
  for (const c of CASES) {
    const q = lang === 'ar' ? c.ar : c.en;
    const got = await ev(`(() => { if (SAD.askDlg && SAD.askDlg.reset) SAD.askDlg.reset(); const r = SAD.askFlow.ask(${JSON.stringify(q)}, { source: 'audit' }); return JSON.stringify({ safety: !!(r && r.safety), id: r && r.id, text: r && r.text ? String(r.text).slice(0, 70) : '' }); })()`);
    const g = JSON.parse(got);
    rows.push({ lang, ...c, got: g, ok: g.safety === c.fire });
  }
}
ws.close(); chrome.kill(); server.close();

let bad = 0;
for (const r of rows) {
  if (!r.ok) bad++;
  const want = r.fire ? 'must stop the car' : 'must NOT stop the car';
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.lang}  ${r.id.padEnd(14)} ${want.padEnd(21)} got ${r.got.safety ? 'safety' : 'normal'} (${r.got.id})`);
}
/* the same outcome in both languages for the same exchange */
for (const c of CASES) {
  const a = rows.find((r) => r.lang === 'ar' && r.id === c.id);
  const e = rows.find((r) => r.lang === 'en' && r.id === c.id);
  if (a && e && a.got.safety !== e.got.safety) { bad++; console.log(`FAIL  parity ${c.id}: Arabic ${a.got.safety ? 'stops' : 'does not stop'}, English ${e.got.safety ? 'stops' : 'does not stop'}`); }
}
console.log(bad ? `\nFAILED: ${bad} case(s)` : `\nall ${rows.length} cases pass, both directions, both languages`);
process.exit(bad ? 1 : 0);
