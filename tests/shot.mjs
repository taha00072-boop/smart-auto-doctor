/* One screen, at a size a person can read: the phone viewport as the customer sees it, not a
   full-page strip that shrinks to nothing when it is looked at. For the by-eye pass.

   Usage: node tests/shot.mjs <route> <out.png> [ar|en] [scrollTop] */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const [route, outFile, lang = 'ar', top = '0', extra = '', wIn = '390', hIn = '844', scIn = '2'] = process.argv.slice(2);
const VW = Number(wIn), VH = Number(hIn), VSC = Number(scIn);
const ROOT = path.resolve('.');
const PORT = 8707;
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
const cport = 9487;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/shot-${Date.now()}`, `--window-size=${wIn},${hIn}`, 'about:blank'], { stdio: 'ignore' });
await sleep(4000);
const tabs = await (await fetch(`http://localhost:${cport}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waiting.get(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return 'ERR ' + String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 200); return r.result.value; };
await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
await call('Network.setBlockedURLs', { urls: ['*supabase*'] });
await call('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: VSC, mobile: VW < 900 });
await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
await sleep(2800);
await ev(`(() => {
  const now = Date.now();
  SAD.db.license = { key: 'SAD-AUDIT-AUDIT-AUDI', tier: 'pro', provider: 'local', activatedAt: now, checkedAt: now, expires: null, device: SAD.licenseClient.deviceId() };
  SAD.isActive = () => true; if (SAD.routeOpen) SAD.routeOpen = () => true;
  SAD.db.settings = Object.assign({}, SAD.db.settings, { workshop: 'ورشة الأمانة', technician: 'طه المنشاوي', phone: '01000000000', address: 'القاهرة' });
  SAD.db.vehicles = [{ id: 'v1', make: 'تويوتا', model: 'كورولا', year: 2016, plate: 'ABC 123', fuel: 'petrol', engineL: 1.6, odo: 120400 }];
  SAD.db.activeVehicleId = 'v1';
  SAD.dtcs = { stored: [{ code: 'P0118', status: 'stored', module: 'engine' }, { code: 'P0300', status: 'stored', module: 'engine' }], pending: [{ code: 'P0420', status: 'pending', module: 'engine' }], permanent: [], at: now };
  SAD.live.last = { '05': 96, '0C': 820, '10': 3.2, '0B': 32, '0D': 0, '04': 18, '06': 2, '07': 4, '11': 14, '42': 13.9 };
  SAD.live.lastT = now - 2000;
  SAD.db.trips = [{ id: 't1', vehicleId: 'v1', ts: now - 86400000, dur: 1200, dist: 18, fuel: 1.5, l100: 8.3, avgSpeed: 54, method: 'MAF estimate' }];
  SAD.db.fills = [{ id: 'f1', vehicleId: 'v1', ts: now - 86400000, litres: 30, odo: 120400, price: null }];
  /* a car that is connected: without it every gated screen renders its gate, and reading gates is
     not reading screens */
  SAD.session = { label: 'ELM327 (audit)', info: { protocol: 'ISO 15765-4 CAN', adapter: 'ELM327 v1.5' }, close: function () {} };
  try { SAD.setStatus && SAD.setStatus('on'); } catch (e) { }
  /* workshop data, so the screens that are mostly tables are captured with rows in them: an empty
     state hides exactly the layout a wide screen is supposed to earn */
  SAD.db.shop = {
    custs: [
      { id: 'c1', name: 'أحمد سيد', phone: '01001234567', car: 'تويوتا كورولا ٢٠١٦', plate: 'ABC 123' },
      { id: 'c2', name: 'منى عبد الله', phone: '01112223334', car: 'فيات ١٢٨', plate: 'XYZ 456' }
    ],
    jobs: [
      { id: 'j1', no: 'INV-1042', custId: 'c1', ts: now - 3 * 864e5, car: 'تويوتا كورولا ٢٠١٦', plate: 'ABC 123', work: 'تغيير طقم بوجيهات وتنظيف البوابة', km: 120400, labour: 350, parts: [{ name: 'طقم بوجيهات NGK', qty: 4, cost: 180 }, { name: 'فلتر هواء', qty: 1, cost: 220 }], status: 'خلص' },
      { id: 'j2', no: 'INV-1043', custId: 'c2', ts: now - 864e5, car: 'فيات ١٢٨', plate: 'XYZ 456', work: 'زيت وفلتر', km: 88000, labour: 120, parts: [{ name: 'زيت موتور 5W-30', qty: 4, cost: 290 }], status: 'شغال' }
    ],
    parts: [
      { id: 'p1', name: 'فلتر زيت', supplier: 'التوحيد', unit: 'قطعة', cost: 90, price: 140 },
      { id: 'p2', name: 'طقم بوجيهات NGK', supplier: 'الأمانة', unit: 'طقم', cost: 180, price: 260 }
    ]
  };
  SAD.save(); SAD.lang = '${lang}'; SAD.applyLang && SAD.applyLang(); SAD.render();
  return 'seeded';
})()`);
await ev(`location.hash = '#/${route}'`);
await sleep(700);
if (Number(top)) { await ev(`window.scrollTo(0, ${Number(top)})`); await sleep(250); }
/* an optional expression to put the screen in the state worth looking at (a half-finished connect, say) */
if (extra) { await ev(extra); await sleep(400); }
/* the wording, exactly: the screenshot shows the layout and the bidi order, this shows the strings
   the screen actually printed, so a single letter is never guessed from pixels */
try {
  const txt = await ev(`(() => { const r = document.querySelector('#app') || document.body; return r.innerText; })()`);
  fs.writeFileSync(outFile.replace(/\.png$/, '') + '.txt', String(txt));
} catch (e) { }
const shot = await call('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(outFile, Buffer.from(shot.data, 'base64'));
console.log('shot ' + outFile + ' (' + Buffer.from(shot.data, 'base64').length + ' bytes)');
ws.close(); chrome.kill(); server.close();

process.exit(0);
