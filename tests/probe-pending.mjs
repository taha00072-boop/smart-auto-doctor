/* The probe, before any fix: where does the open question go between two turns?

   It asks the app one question, prints the state at the turn boundary, asks the answer to the app's own
   question, and prints the state again. It prints what the matcher received, not what we assume it
   received, because a reply normalised into something else makes a working guard look broken.

   Usage: node tests/probe-pending.mjs */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const PORT = 8715;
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
const cport = 9495;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/probe-${Date.now()}`, '--window-size=794,1123', 'about:blank'], { stdio: 'ignore' });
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
await ev(`(() => {
  const now = Date.now();
  SAD.db.license = { key: 'SAD-AUDIT-AUDIT-AUDI', tier: 'pro', provider: 'local', activatedAt: now, checkedAt: now, expires: null, device: SAD.licenseClient.deviceId() };
  SAD.isActive = () => true; if (SAD.routeOpen) SAD.routeOpen = () => true;
  SAD.db.vehicles = [{ id: 'v1', make: 'تويوتا', model: 'كورولا', year: 2016, plate: 'ABC 123', fuel: 'petrol', engineL: 1.6, odo: 120400 }];
  SAD.db.activeVehicleId = 'v1';
  SAD.dtcs = { stored: [{ code: 'P0300', status: 'stored', module: 'engine' }], pending: [], permanent: [], at: now };
  SAD.live.last = { '05': 96 }; SAD.live.lastT = now - 2000;
  SAD.save(); SAD.lang = 'ar'; SAD.applyLang && SAD.applyLang(); SAD.render();
  return 'seeded';
})()`);

const state = () => ev(`(() => {
  const d = SAD.askDlg || {};
  return JSON.stringify({ asked: d.asked ? d.asked() : null, topic: d.topic ? d.topic() : null, turns: d.turns ? d.turns() : null, causes: d.causes ? d.causes() : null });
})()`);

const turn = (q) => ev(`(() => {
  const norm = SAD.askMech && SAD.askMech.normalize ? SAD.askMech.normalize(${JSON.stringify(q)}) : '(no normalise)';
  const before = (() => { const d = SAD.askDlg || {}; return { asked: d.asked ? d.asked() : null, topic: d.topic ? d.topic() : null }; })();
  const r = SAD.askFlow.ask(${JSON.stringify(q)}, { source: 'audit' });
  const after = (() => { const d = SAD.askDlg || {}; return { asked: d.asked ? d.asked() : null, topic: d.topic ? d.topic() : null }; })();
  return JSON.stringify({
    q: ${JSON.stringify(q)},
    matcher_received: norm,
    dlg_before: before,
    returned: r ? { id: r.id, state: r.state, follow: r.follow || null, chips: r.chips || null } : null,
    dlg_after: after,
    text: r && r.text ? String(r.text).slice(0, 120) : '(no text)'
  });
})()`);

console.log('state at start: ' + (await state()));
console.log('\n--- turn 1 ---');
console.log(await turn('العربية بتعمل صوت غريب'));
console.log('state after turn 1: ' + (await state()));
console.log('\n--- turn 2: the answer to the app\'s own question ---');
console.log(await turn('وانا واقف'));
console.log('state after turn 2: ' + (await state()));

ws.close(); chrome.kill(); server.close();
process.exit(0);
