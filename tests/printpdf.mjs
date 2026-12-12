/* What actually reaches the printer: drive one document's print button, then ask Chrome for the PDF
   the way its own print dialog does. The PDF is the paper — a screenshot of the screen is not.

   Usage: node tests/printpdf.mjs <route> <selector> <out.pdf> [ar|en] */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const [route, sel, outFile, lang = 'ar', seedFile] = process.argv.slice(2);
const seed = seedFile && fs.existsSync(seedFile) ? fs.readFileSync(seedFile, 'utf8') : '';
const ROOT = path.resolve('.');
const PORT = 8705;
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
const cport = 9485;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/printpdf-${Date.now()}`, '--window-size=794,1123', 'about:blank'], { stdio: 'ignore' });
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
await call('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });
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
  SAD.db.jobs = [{ id: 'j1', vehicleId: 'v1', ts: now - 86400000, kind: 'صيانة', note: 'تغيير زيت وفلاتر', cost: 850, odo: 120400, done: true }];
  try { ${seed} } catch (e) { }
  SAD.save(); SAD.lang = '${lang}'; SAD.applyLang && SAD.applyLang(); SAD.render();
  window.print = () => {};
  return 'seeded';
})()`);
await ev(`location.hash = '#/${route}'`);
await sleep(700);
/* the sheet is captured at the one door every document goes through, so the audit measures the
   sheet the app builds, not whatever the screen happened to look like when print was pressed. */
await ev(`(() => { window.__box = null; window.__real = SAD.printSheet; SAD.printSheet = (b) => { window.__box = b; }; window.print = () => {}; return 1; })()`);
const r = sel.startsWith('js:')
  ? await ev(`(async () => { ${sel.slice(3)} ; return 'ran'; })()`)
  : await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return 'no button'; b.click(); return 'clicked'; })()`);
await sleep(600);
const got = await ev(`(() => {
  if (!window.__box) return 'no sheet';
  const root = document.createElement('div'); root.id = 'print-root';
  root.appendChild(window.__box);
  document.body.appendChild(root);
  document.documentElement.classList.add('printing');
  SAD.paperize();
  return (document.querySelectorAll('#paper-root .page').length) + ' pages';
})()`);
console.log('sheet: ' + got);
await sleep(300);
const pdf = await call('Page.printToPDF', { printBackground: true, paperWidth: 8.27, paperHeight: 11.69, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
fs.writeFileSync(outFile, Buffer.from(pdf.data, 'base64'));
console.log('click: ' + r + ' -> ' + outFile + ' (' + Buffer.from(pdf.data, 'base64').length + ' bytes)');
ws.close(); chrome.kill(); server.close();
process.exit(0);
