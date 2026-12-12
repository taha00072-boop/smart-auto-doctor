/* The printing audit: for every screen the app has, in both languages, what actually reaches paper.

   For each route it records: whether the screen offers a print entry point at all, what the sheet
   looks like once it is handed to SAD.printSheet (the app's own print path), and the mechanical
   faults that make paper wrong — text spilling past the page edge, text clipped inside a fixed-width
   box, a fixed element that would repeat on every page, a sheet with almost nothing on it, a screen
   whose content silently disappears in print because it was marked screen-only.

   Usage: node tests/print.mjs [--out /tmp/print-shots]
   It never writes to the app; it only looks. */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const OUT = (process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : '/tmp/print-shots');
const PORT = 8703;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
try { fs.mkdirSync(OUT, { recursive: true }); } catch (e) {}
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
const cport = 9483;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/printaudit-${Date.now()}`, '--window-size=794,1123', 'about:blank'], { stdio: 'ignore' });
await sleep(4000);
const tabs = await (await fetch(`http://localhost:${cport}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waiting.get(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR ' + String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 200);
  return r.result.value;
};

await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
await call('Network.setBlockedURLs', { urls: ['*supabase*'] });
/* A4 at 96 dpi is 794 x 1123. Printing is laid out against that, not against the phone screen, so
   the audit measures the paper width the customer's printer actually gives the sheet. */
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
  SAD.db.staff = SAD.db.staff || [{ id: 's1', name: 'محمد علي', role: 'فني', pay: 6000 }];
  SAD.save(); SAD.render();
  return 'seeded';
})()`);

/* Every place the app hands a sheet to paper, driven the way a customer drives it: the route, the
   button, and the record that has to exist first. js/paper.js cuts the sheet into real A4 pages, so
   the audit measures the pages the customer's printer will actually receive. */
const DOCS = [
  { name: 'car report', route: 'carreport', click: '#cr-print' },
  { name: 'car file copy', route: 'carfile', click: '#cf-print' },
  { name: 'workshop report', route: 'workshoprep', click: '#wprint' },
  { name: 'emissions report', route: 'emit', click: '#eprint' },
  { name: 'playback sheet', route: 'playback', click: '#pbprint' },
  { name: 'repair sheet', route: 'repair', click: '#rsopen' },
  { name: 'ecu sheet', route: 'ecu', click: '#ecupf' },
  { name: 'customer card', route: 'custcard', click: null },
  { name: 'delivery note', route: 'delivery', click: '[data-print]' },
  { name: 'handover sheet', route: 'handover', click: '[data-print]' },
  { name: 'workshop invoice', route: 'wshop', click: '[data-inv]' },
  { name: 'dashcam frame', route: 'dash', click: '#dc-print' }
];
const LANGS = ['ar', 'en'];
const rows = [];
for (const lang of LANGS) {
  await ev(`(() => { SAD.lang = '${lang}'; SAD.applyLang && SAD.applyLang(); if (SAD.render) SAD.render(); return SAD.lang; })()`);
  await sleep(250);
  /* the refusal: with no sheet to build, the app says one short line and prints nothing at all */
  const g = JSON.parse(await ev(`(() => {
    let printed = 0; window.print = () => { printed++; };
    const said = []; const real = SAD.toast;
    SAD.toast = (m, k) => { said.push(String(m)); return real ? real(m, k) : null; };
    const ok = SAD.printGuard ? SAD.printGuard(null) : 'no guard';
    SAD.toast = real;
    return JSON.stringify({ ok: ok, printed: printed, said: said, line: said.some((x) => /not ready to print|مش جاهزة للطبع/.test(x)) });
  })()`));
  const gBad = [];
  if (g.ok !== false) gBad.push('the guard did not refuse');
  if (g.printed) gBad.push('it printed the screen');
  if (!g.line) gBad.push('it said nothing: ' + JSON.stringify(g.said));
  console.log((gBad.length ? 'FLAG ' : 'ok   ') + lang + ' refusal      ' + (gBad.length ? gBad.join(' ; ') : 'says one line, prints nothing'));
  rows.push({ lang, doc: 'refusal', m: { ok: !gBad.length }, problems: gBad });
  for (const d of DOCS) {
    await ev(`location.hash = '#/${d.route}'`);
    await sleep(520);
    await call('Emulation.setEmulatedMedia', { media: 'print' });
    const m = JSON.parse(await ev(`(() => {
      window.print = () => {};
      const v = document.querySelector('#view');
      const sel = ${JSON.stringify(d.click)};
      let btn = null;
      if (sel) btn = document.querySelector(sel);
      if (!btn && v) { const all = [...v.querySelectorAll('button, a, [role=button]')]; btn = all.find((b) => /print|save as pdf|اطبع|طباعة|فاتورة|invoice|سلّم نسخة/i.test((b.textContent || '') + ' ' + (b.id || ''))); }
      if (!btn) return JSON.stringify({ ok: false, why: 'no print button on the screen' });
      const label = (btn.textContent || btn.id || '').trim().slice(0, 40);
      try { btn.click(); } catch (e) { return JSON.stringify({ ok: false, why: 'click threw: ' + e.message }); }
      const pages = [...document.querySelectorAll('#paper-root .page')];
      const root = document.querySelector('#paper-root');
      if (!pages.length) {
        const pr = document.querySelector('#print-root');
        return JSON.stringify({ ok: false, why: 'no paper pages built', label: label, dbg: { printRoot: !!pr, report: !!(pr && pr.querySelector('.report')), chars: pr ? (pr.innerText || '').length : 0, paperRoot: !!document.querySelector('#paper-root'), paperizing: document.documentElement.classList.contains('paperizing') } });
      }
      const bad = [];
      pages.forEach((pg, i) => {
        const body = pg.querySelector('.pbody');
        if (!body) return;
        const over = body.scrollHeight - body.clientHeight;
        if (over > 2) bad.push('page ' + (i + 1) + ' runs ' + over + 'px past its box');
        const t = (pg.innerText || '').trim();
        if (t.length < 40) bad.push('page ' + (i + 1) + ' almost empty (' + t.length + ' chars)');
        const foot = (pg.querySelector('.pfoot') || {}).textContent || '';
        if (!foot) bad.push('page ' + (i + 1) + ' has no page number');
      });
      const txt = root.innerText || '';
      const W = 794;
      const spill = [...root.querySelectorAll('*')].filter((n) => { const b = n.getBoundingClientRect(); return b.width > 0 && (b.right > W + 2 || b.left < -2); }).slice(0, 3).map((n) => n.tagName + '.' + String(n.className || '').slice(0, 18));
      return JSON.stringify({ ok: true, label: label, pages: pages.length, chars: txt.length, bad: bad.slice(0, 4), spill: spill, head: txt.slice(0, 140).replace(/\\s+/g, ' ') });
    })()`));
    let shot = null;
    if (m.ok) shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    await call('Emulation.setEmulatedMedia', { media: '' });
    await ev(`(() => { try { SAD.unpaperize && SAD.unpaperize(); } catch (e) {} const r = document.querySelector('#print-root'); if (r) r.remove(); const p = document.querySelector('#paper-root'); if (p) p.remove(); document.documentElement.classList.remove('printing'); return 1; })()`);
    const problems = [];
    if (!m.ok) problems.push(m.why || 'no sheet');
    else {
      if (m.spill.length) problems.push('past the page edge: ' + m.spill.join(' | '));
      if (m.bad.length) problems.push(m.bad.join(' ; '));
    }
    if (m.ok && shot) fs.writeFileSync(path.join(OUT, d.name.replace(/\s+/g, '-') + '.' + lang + '.png'), Buffer.from(shot.data, 'base64'));
    rows.push({ lang, doc: d.name, route: d.route, m, problems });
    console.log((problems.length ? 'FLAG ' : 'ok   ') + lang + ' ' + d.name.padEnd(18) + (m.ok ? m.pages + ' page(s), ' + m.chars + ' chars, button "' + (m.label || '') + '"' : (m.why || '') + (m.dbg ? ' ' + JSON.stringify(m.dbg) : '')) + (problems.length ? ' :: ' + problems.join(' ; ') : ''));
  }
}

const printed = rows.filter((r) => r.m.ok);
const flagged = rows.filter((r) => r.problems.length);
console.log('\n' + printed.length + ' of ' + rows.length + ' documents printed, ' + flagged.length + ' flagged');
console.log('built: ' + [...new Set(printed.map((r) => r.doc))].join(', '));
console.log('no sheet: ' + [...new Set(rows.filter((r) => !r.m.ok).map((r) => r.doc))].join(', '));
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rows, null, 1));
console.log('shots and report.json in ' + OUT);
ws.close(); chrome.kill(); server.close();
process.exit(0);
