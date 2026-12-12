/* The frame's clearance, measured rather than declared.

   The owner's rule: the frame sits inside the paper, no line of text may touch it, and a rule written
   in the stylesheet is not the same as a rule that holds on the sheet. So this measures the real gap
   between every rendered text box and the frame's stroke, on all four sides of every page of every
   printed document, and fails when the gap is under --frame-pad.

   It measures text boxes, not the padding declaration: a document that grows a column, a long line or
   a table wider than the frame gets caught here even though its CSS is untouched. Overflow is a
   negative gap, so the same number catches a table that runs past the right edge.

   Usage:
     node tests/frame.mjs                 every document, must pass
     node tests/frame.mjs --probe invoice  shrink one document's padding to 2mm first, to prove the
                                           check fails on that document and only that one
     node tests/frame.mjs --doc invoice    measure one document only
*/
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const PORT = 8707;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const argOf = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const PROBE = argOf('--probe');
const ONLY = argOf('--doc');
const PAD = 6; /* mm, --frame-pad in css/print.css */
const TOL = 0.35; /* mm of measuring slack for sub-pixel text boxes */
const seed = fs.readFileSync('tests/seeds/frame.js', 'utf8');

/* every document the app prints, driven the way a customer drives it */
const DOCS = [
  /* steps are the taps a customer makes to reach the document: open the first customer's file, then
     their invoice; open the parts book, then print it */
  { name: 'invoice', route: 'wshop', steps: ['[data-open]', '[data-inv]'] },
  { name: 'workshop report', route: 'workshoprep', steps: ['#wprint'] },
  { name: 'car report', route: 'carreport', steps: ['#cr-print'] },
  { name: 'pre-buy', route: 'prebuy', steps: ['#pbprint'] },
  { name: 'parts book', route: 'wshop', steps: ['#ws-book', '#pb-print'] },
  { name: 'customer card', route: 'custcard', steps: [] },
  { name: 'delivery checklist', route: 'delivery', steps: ['[data-print]'] },
  { name: 'handover', route: 'handover', steps: ['[data-print]'] },
  { name: 'emissions readiness', route: 'emit', steps: ['#eprint'] },
];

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
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/frame-${Date.now()}`, '--window-size=794,1123', 'about:blank'], { stdio: 'ignore' });
await sleep(4000);
const tabs = await (await fetch(`http://localhost:${cport}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waiting.get(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('page: ' + String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300));
  return r.result.value;
};

await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
await call('Network.setBlockedURLs', { urls: ['*supabase*'] });
await call('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });
await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
await sleep(2800);

/* the measurement, run in the page: for every page box, the frame's stroke and the nearest rendered
   text to it on each side, in millimetres. Range.getClientRects gives the boxes the browser actually
   laid the glyphs into, including text inside tables that overflowed. */
const MEASURE = `(() => {
  const MM = 182 / document.querySelector('#paper-root .page').getBoundingClientRect().width;
  const out = [];
  document.querySelectorAll('#paper-root .page').forEach((pg, i) => {
    const fr = pg.querySelector('.pframe');
    if (!fr) { out.push({ page: i + 1, error: 'no frame' }); return; }
    const f = fr.getBoundingClientRect();
    const cs = getComputedStyle(fr);
    const bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0;
    const bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
    const inner = { l: f.left + bl, r: f.right - br, t: f.top + bt, b: f.bottom - bb };
    const gap = { l: Infinity, r: Infinity, t: Infinity, b: Infinity, worst: null };
    const consider = (rect, label) => {
      if (!rect || rect.width < 0.5 || rect.height < 0.5) return;
      const g = { l: rect.left - inner.l, r: inner.r - rect.right, t: rect.top - inner.t, b: inner.b - rect.bottom };
      for (const k of ['l', 'r', 't', 'b']) if (g[k] < gap[k]) { gap[k] = g[k]; gap['w_' + k] = label; }
    };
    /* text: walk the text nodes so a box is a line of writing, not a container that happens to be wide */
    const walk = (node, label) => {
      const tw = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = tw.nextNode())) {
        if (!n.nodeValue || !n.nodeValue.trim()) continue;
        const rng = document.createRange(); rng.selectNodeContents(n);
        for (const r of rng.getClientRects()) consider(r, label + ':' + n.nodeValue.trim().slice(0, 24));
      }
    };
    pg.querySelectorAll('.pbody').forEach((b) => walk(b, 'body'));
    pg.querySelectorAll('.pfoot').forEach((b) => walk(b, 'footer'));
    pg.querySelectorAll('.pband').forEach((b) => walk(b, 'band'));
    /* and the boxes of tables, so a table wider than the frame is a negative gap even if its words
       are short */
    pg.querySelectorAll('.pbody table, .pbody .ftab, .pbody .rtab').forEach((t) => {
      const r = t.getBoundingClientRect();
      consider({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }, 'table');
    });
    out.push({
      page: i + 1,
      l: +(gap.l * MM).toFixed(2), r: +(gap.r * MM).toFixed(2), t: +(gap.t * MM).toFixed(2), b: +(gap.b * MM).toFixed(2),
      wl: gap.w_l || '', wr: gap.w_r || '', wt: gap.w_t || '', wb: gap.w_b || '',
    });
  });
  return out;
})()`;

const results = [];
for (const d of DOCS) {
  if (ONLY && d.name !== ONLY) continue;
  /* a fresh page per document: views keep state (which customer was open, which book tab), and a
     document reached through the state left by the one before it is not the paper a customer sees */
  await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
  await sleep(2600);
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
    try { ${seed} } catch (e) { window.__seedErr = String(e); }
    SAD.save(); SAD.lang = 'ar'; SAD.applyLang && SAD.applyLang(); SAD.render();
    window.print = () => {};
    return window.__seedErr || 'seeded';
  })()`);
  await ev(`location.hash = '#/${d.route}'`);
  await sleep(900);
  await ev(`(() => { window.__box = null; SAD.printSheet = (b) => { window.__box = b; }; window.print = () => {}; return 1; })()`);
  const r = [];
  /* a document with no named button is found the way a customer finds it: the button that says print */
  const steps = d.steps.length ? d.steps : ['js:PRINTISH'];
  for (const sel of steps) {
    if (sel === 'js:PRINTISH') {
      r.push(await ev(`(() => { const all = [...document.querySelectorAll('button, a, [role=button]')]; const b = all.find((x) => /print|save as pdf|اطبع|طباعة/i.test((x.textContent || '') + ' ' + (x.id || '')) && x.offsetParent !== null); if (!b) return 'no print button'; b.click(); return 'clicked ' + (b.id || b.textContent.trim().slice(0, 12)); })()`));
      await sleep(500);
      continue;
    }
    r.push(await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return 'no ${sel}'; b.click(); return 'clicked ${sel}'; })()`));
    await sleep(500);
  }
  await sleep(400);
  const built = await ev(`(() => {
    if (!window.__box) return 'no sheet';
    const root = document.createElement('div'); root.id = 'print-root';
    root.appendChild(window.__box);
    document.body.appendChild(root);
    document.documentElement.classList.add('printing');
    ${PROBE && PROBE === d.name ? "document.head.insertAdjacentHTML('beforeend', '<style>.paperwrap .pbody{padding-right:2mm!important}</style>');" : ''}
    SAD.paperize();
    return (document.querySelectorAll('#paper-root .page').length) + ' pages';
  })()`);
  await sleep(250);
  const pages = built === 'no sheet' ? [] : await ev(MEASURE);
  results.push({ doc: d.name, built, steps: r.join(' > '), pages });
  /* paperize appends #paper-root to the body, not inside the box, so it is removed at its own door:
     leaving it behind would let the next document measure the previous document's paper */
  await ev(`(() => { try { SAD.unpaperize(); } catch (e) {} const r = document.getElementById('print-root'); if (r) r.remove(); document.documentElement.classList.remove('printing'); return 1; })()`);
}

ws.close(); chrome.kill(); server.close();

/* report */
let failed = 0;
const worst = { l: Infinity, r: Infinity, t: Infinity, b: Infinity };
for (const res of results) {
  if (!res.pages.length) { console.log(`${res.doc.padEnd(20)} FAIL  ${res.built}  [${res.steps}]`); failed++; continue; }
  const bad = [];
  for (const p of res.pages) {
    if (p.error) { bad.push(`page ${p.page}: ${p.error}`); continue; }
    for (const k of ['l', 'r', 't', 'b']) worst[k] = Math.min(worst[k], p[k]);
    const short = ['l', 'r', 't', 'b'].filter((k) => p[k] < PAD - TOL);
    if (short.length) bad.push(`page ${p.page}: ` + short.map((k) => `${k}=${p[k]}mm (${p['w' + k]})`).join(' '));
  }
  const g = (k) => Math.min(...res.pages.map((p) => p[k])).toFixed(2);
  const line = `${res.doc.padEnd(20)} ${res.pages.length} page(s)  gaps L ${g('l')} R ${g('r')} T ${g('t')} B ${g('b')} mm`;
  if (bad.length) { console.log(`${line}  FAIL (under ${PAD}mm)  ${bad.join(' | ')}`); failed++; }
  else console.log(line);
}
console.log(failed ? `\nFAILED: ${failed} document(s) bring text closer than ${PAD}mm to the frame` : `\nall documents keep text at least ${PAD}mm clear of the frame`);
process.exit(failed ? 1 : 0);
