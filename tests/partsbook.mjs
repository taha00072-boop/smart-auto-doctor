/* The parts book is the one sheet whose arithmetic has to be right every time: a workshop document where
   the margin does not equal the selling price minus the buying price costs the owner a customer.
   This drives the real screen, reads the three numbers out of the rendered cells, and fails when a row
   does not add up. It also fails when it finds no rows at all, because a test that passes on nothing is
   worse than no test. Run: node tests/partsbook.mjs */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const lang = 'ar';
const seed = '';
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
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
await sleep(2600);
await ev(`(() => {
  const now = Date.now();
  SAD.db.license = { key: 'SAD-AUDIT-AUDIT-AUDI', tier: 'pro', provider: 'local', activatedAt: now, checkedAt: now, expires: null, device: SAD.licenseClient.deviceId() };
  SAD.isActive = () => true; if (SAD.routeOpen) SAD.routeOpen = () => true;
  SAD.db.settings = Object.assign({}, SAD.db.settings, { workshop: 'ورشة الأمانة' });
  SAD.db.vehicles = [{ id: 'v1', make: 'تويوتا', model: 'كورولا', year: 2016, plate: 'ABC 123', fuel: 'petrol', engineL: 1.6, odo: 120400 }];
  SAD.db.activeVehicleId = 'v1';
  SAD.db.shop = { custs: [], jobs: [], parts: [
    { id: 'p1', name: 'فلتر زيت', supplier: 'التوحيد', unit: 'قطعة', cost: 90, price: 140 },
    { id: 'p2', name: 'طقم بوجيهات', supplier: 'الأمانة', unit: 'طقم', cost: 180, price: 260 },
    { id: 'p3', name: 'كاوتش', supplier: 'التوحيد', unit: 'فردة', cost: 0, price: 0 },
    { id: 'p4', name: 'بطارية', supplier: 'الأمانة', unit: 'قطعة', cost: 1750.5, price: 2100 }
  ] };
  SAD.save(); SAD.lang = 'ar'; SAD.applyLang && SAD.applyLang(); SAD.render();
  return 'seeded';
})()`);
await ev(`location.hash = '#/wshop'`); await sleep(700);
await ev(`(() => { const b = document.querySelector('#ws-book'); if (b) b.click(); return 1; })()`);
await sleep(600);
const rows = JSON.parse(await ev(`(() => {
  const out = [];
  document.querySelectorAll('#view .ws-cust').forEach((c) => {
    const cells = [...c.querySelectorAll('.pb-nums > div')].map((d) => (d.querySelector('b') ? d.querySelector('b').innerText : ''));
    out.push({ cells: cells, text: (c.innerText || '').replace(/\\s+/g, ' ').slice(0, 40) });
  });
  return JSON.stringify(out);
})()`));
const toNum = (t) => { const m = String(t).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
let bad = 0;
console.log('rows found: ' + rows.length);
if (!rows.length) { bad++; console.log('FAIL no parts-book row was found: a test that passes on nothing is not a test'); }
rows.forEach((r) => {
  const [cost, sell, margin] = (r.cells || []).map(toNum);
  if (cost == null || sell == null || margin == null) { bad++; console.log('FAIL a row has no three numbers: ' + r.text); return; }
  /* the sheet prints whole pounds, so a cost with piastres rounds and the printed margin can differ
     from the difference of the printed numbers by up to one pound. Anything larger is a real error. */
  const ok = Math.abs((sell - cost) - margin) <= 1.01;
  if (!ok) { bad++; console.log('FAIL margin ' + margin + ' != ' + sell + ' - ' + cost + ' in: ' + r.text); }
  else console.log('PASS ' + sell + ' - ' + cost + ' = ' + margin + '   ' + r.text.slice(0, 24));
});
console.log(bad ? bad + ' parts-book row(s) failed' : 'every parts-book row adds up');
ws.close(); chrome.kill(); server.close();
process.exit(bad ? 1 : 0);
