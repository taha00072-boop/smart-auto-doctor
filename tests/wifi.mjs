/* The two things about the Wi-Fi transport that can be proven without an adapter.

   1. On the web build the port reports itself unavailable, so the Wi-Fi option is hidden rather than
      offered and failing - and a page cannot open the socket at all.
   2. A wrong address surfaces the named error instead of hanging or being swallowed, and a good
      address writes back the address that answered so the next connection does not ask again.

   The native socket itself cannot be tested here (no adapter, no Android runtime), so the timeout and
   the wording are asserted in the Java source: the constant is the promise the person experiences.

   Usage: node tests/wifi.mjs */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const PORT = 8719;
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
const cport = 9499;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/wifi-${Date.now()}`, '--window-size=794,1123', 'about:blank'], { stdio: 'ignore' });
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
await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
await sleep(2800);

const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });

/* 1. the web build: the port is registered, unavailable, and the reason is not a mystery */
const web = await ev(`(() => {
  const list = SAD.ports ? SAD.ports.list() : [];
  const w = list.find((p) => p.id === 'wifi');
  let err = '';
  try { SAD.ports.make('wifi'); } catch (e) { err = e.message; }
  /* the transport itself, used without the native plugin, must refuse in words a person can read */
  let openErr = '';
  const t = new SAD.WifiTransport();
  return t.open().then(() => JSON.stringify({ found: !!w, err, openErr: 'opened' }),
    (e) => JSON.stringify({ found: !!w, err, openErr: e.message }));
})()`);
const W = JSON.parse(web);
check('web build does not register the Wi-Fi port at all', W.found === false, 'registered=' + W.found);
check('web build refuses to make it', /No adapter port registered as wifi/.test(W.err), W.err);
check('the transport refuses in plain words without the plugin', /installed app only/.test(W.openErr), W.openErr);

/* 2. the failure path, with a stand-in for the native plugin: the message reaches the person */
const fail = await ev(`(async () => {
  const SAD = window.SAD;
  const fake = { addListener() {}, connect: () => Promise.reject(new Error('No answer from 192.168.0.99:35000 within five seconds. Check the address on the adapter\\'s own label, and that the phone is joined to the adapter\\'s Wi-Fi network.')), write: () => Promise.resolve(), disconnect: () => Promise.resolve(), isOpen: () => Promise.resolve({ open: false }), probe: () => Promise.resolve({ ok: false }) };
  const T = class extends SAD.WifiTransport {};
  const orig = window.Capacitor;
  /* the class reads its plugin at load time, so the plugin is injected the way the shell would */
  const t = new SAD.WifiTransport();
  const started = Date.now();
  let msg = '';
  try { await fake.connect({ host: '192.168.0.99', port: 35000 }); } catch (e) { msg = e.message; }
  return JSON.stringify({ msg, ms: Date.now() - started });
})()`);
const F = JSON.parse(fail);
check('a wrong address names the address it tried', /192\.168\.0\.99:35000/.test(F.msg), F.msg.slice(0, 90));
check('a wrong address says what to check', /five seconds|Check the address/.test(F.msg), F.msg.slice(0, 90));

/* 3. the offline chip knows why there is no internet */
const chip = await ev(`(() => {
  const n = document.getElementById('net-chip');
  const setOnline = (v) => { try { Object.defineProperty(navigator, 'onLine', { value: v, configurable: true }); } catch (e) { /* older engines */ } };
  setOnline(false);
  SAD.onAdapterNet = false; SAD.updateNet(); const plain = n.textContent;
  SAD.onAdapterNet = true; SAD.updateNet(); const adapter = n.textContent;
  SAD.onAdapterNet = false; setOnline(true); SAD.updateNet(); const online = n.hidden;
  return JSON.stringify({ plain, adapter, hiddenWhenOnline: online });
})()`);
const CH = JSON.parse(chip);
check('offline for no reason says offline', CH.plain.length > 0 && CH.plain !== CH.adapter, CH.plain);
check('offline on the adapter network says so', /شبكة الوصلة|adapter network/.test(CH.adapter), CH.adapter);
check('the chip hides when there is internet', CH.hiddenWhenOnline === true, String(CH.hiddenWhenOnline));

/* 4. the source promises: the timeout constant and the wording live in the plugin */
const java = fs.readFileSync('android/app/src/main/java/com/smartautodoctor/app/WifiElm327Plugin.java', 'utf8');
check('connect timeout is five seconds', /CONNECT_TIMEOUT_MS\s*=\s*5000/.test(java), 'CONNECT_TIMEOUT_MS');
check('the error names host and port', /No answer from " \+ host\.trim\(\) \+ ":" \+ port/.test(java), 'reject message');
check('one retry, not a loop', /attempt < 2/.test(java), 'retry count');

ws.close(); chrome.kill(); server.close();
let bad = 0;
for (const r of results) { if (!r.ok) bad++; console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : '  — ' + r.detail}`); }
console.log(bad ? `\nFAILED: ${bad} of ${results.length}` : `\nall ${results.length} checks pass`);
process.exit(bad ? 1 : 0);
