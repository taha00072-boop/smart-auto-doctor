/* The transcript the charter has to survive: ten exchanges, both languages, driven through the one
   door the app itself uses (SAD.askFlow.ask). It prints what the app says, not what the document says
   it would say.

   Usage: node tests/voice.mjs [--out /tmp/voice.txt] */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const PORT = 8713;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const OUT = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;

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
const cport = 9493;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/voice-${Date.now()}`, '--window-size=794,1123', 'about:blank'], { stdio: 'ignore' });
await sleep(4000);
const tabs = await (await fetch(`http://localhost:${cport}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waiting.get(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR ' + String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300);
  return r.result.value;
};
await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
await call('Network.setBlockedURLs', { urls: ['*supabase*'] });
await call('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });
await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
await sleep(2800);

/* the ten exchanges, in the shape a person actually arrives in */
const TURNS = [
  { tag: 'a vague complaint', ar: 'العربية بتعمل صوت غريب', en: 'there is a strange noise' },
  { tag: 'a specific code', ar: 'P0300', en: 'P0300' },
  { tag: 'the follow-up to its own question', ar: 'وانا واقف', en: 'standing still' },
  { tag: 'someone wrong about the cause', ar: 'أنا متأكد إن دي البطارية', en: 'I am sure it is the battery' },
  { tag: 'it cannot tell', ar: 'الصوت بيحصل لما بشغل التكييف بس ومش عارف منين', en: 'the noise only happens with the AC on and I cannot tell where from' },
  { tag: 'the same question a second time', ar: 'P0300', en: 'P0300' },
  { tag: 'a safety answer', ar: 'العربية بتسخن جدا وبتطلع دخان', en: 'the car is overheating badly and smoking' },
  { tag: 'a price question', ar: 'بكام الطقم ده؟', en: 'how much does that part cost?' },
  { tag: 'outside the car', ar: 'مين كسب الماتش امبارح؟', en: 'who won the match yesterday' },
  { tag: 'a greeting and a question in one line', ar: 'أهلاً، عندي P0420', en: 'hello, I have P0420' }
];

const lines = [];
for (const lang of ['ar', 'en']) {
  await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
  await sleep(2400);
  await ev(`(() => {
    const now = Date.now();
    SAD.db.license = { key: 'SAD-AUDIT-AUDIT-AUDI', tier: 'pro', provider: 'local', activatedAt: now, checkedAt: now, expires: null, device: SAD.licenseClient.deviceId() };
    SAD.isActive = () => true; if (SAD.routeOpen) SAD.routeOpen = () => true;
    SAD.db.settings = Object.assign({}, SAD.db.settings, { workshop: 'ورشة الأمانة', technician: 'طه المنشاوي', phone: '01000000000' });
    SAD.db.vehicles = [{ id: 'v1', make: 'تويوتا', model: 'كورولا', year: 2016, plate: 'ABC 123', fuel: 'petrol', engineL: 1.6, odo: 120400 }];
    SAD.db.activeVehicleId = 'v1';
    SAD.dtcs = { stored: [{ code: 'P0300', status: 'stored', module: 'engine' }], pending: [], permanent: [], at: now };
    SAD.live.last = { '05': 96, '0C': 820 }; SAD.live.lastT = now - 2000;
    SAD.save(); SAD.lang = '${lang}'; SAD.applyLang && SAD.applyLang(); SAD.render();
    return 'seeded';
  })()`);
  lines.push(`\n================ ${lang === 'ar' ? 'ARABIC' : 'ENGLISH'} ================`);
  for (const t of TURNS) {
    const q = lang === 'ar' ? t.ar : t.en;
    const r = await ev(`(() => { const r = SAD.askFlow.ask(${JSON.stringify(q)}, { source: 'audit' }); return r && r.text ? String(r.text) : '(no text)'; })()`);
    lines.push(`\n[${t.tag}]\n  Q: ${q}\n  A: ${r}`);
  }
}
ws.close(); chrome.kill(); server.close();
const out = lines.join('\n');
console.log(out);
if (OUT) fs.writeFileSync(OUT, out);
process.exit(0);
