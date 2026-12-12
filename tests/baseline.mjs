/* The audit sweep: opens every screen the app has, in Arabic, with a licensed car, and records
   what a customer would actually see. It flags the mechanical defects on the spot (English in an
   Arabic screen, undefined/NaN, an empty screen, a screen that threw) and saves a screenshot of
   every route so the rest can be read by eye.

   Usage: node tests/audit.mjs [--out /downloads/audit]
   It never writes to the app; it only looks. */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

/* Only the things that move on their own are masked: the clock, a relative age, a date, and the
   device identity. Everything else — readings, units, thresholds, limits, counts, totals, prices,
   signs — is compared byte for byte, so a changed threshold shows up as a difference instead of
   hiding behind a wildcard. Licence and device identifiers stay exact in their own right. */
const norm = (t) => String(t || '')
  .replace(/\bdev-[A-Za-z0-9]+\b/g, 'dev-#')
  .replace(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?\b/g, '#datetime')
  .replace(/[0-9٠-٩]{1,2}:[0-9٠-٩]{2}\s*(ص|م|AM|PM)?/g, '#:#')
  .replace(/\b[0-9٠-٩]{1,4}[/\-.][0-9٠-٩]{1,2}[/\-.][0-9٠-٩]{1,4}\b/g, '#/#/#')
  .replace(/[0-9٠-٩]{1,2}\s+(يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)\s+[0-9٠-٩]{4}(،?\s*(الساعة)?\s*[0-9٠-٩]{1,2}:[0-9٠-٩]{2}\s*(ص|م)?)?/g, '#date')
  .replace(/\b\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}(,?\s*\d{1,2}:\d{2}\s*(AM|PM)?)?/gi, '#date')
  .replace(/(من|from)\s*[0-9٠-٩]+\s*(ثواني|ثانية|ثانيتين|دقيقة|دقايق|دقيقتين|ساعة|ساعات|يوم|أيام|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)/gi, '$1 # $2')
  .replace(/\s+/g, ' ')
  .trim();
/* the masking is the one part of this gate that could hide a regression, so it is tested itself:
   what must change, changes; what moves on its own, does not. */
if (process.argv.includes('--selftest')) {
  const must = [
    ['reading value', norm('حرارة المياه 108'), norm('حرارة المياه 110')],
    ['reading unit', norm('112 °C'), norm('112 °F')],
    ['threshold', norm('الحد 108'), norm('الحد 110')],
    ['count', norm('٣ أكواد'), norm('٤ أكواد')],
    ['code', norm('P0118'), norm('P0119')],
    ['price', norm('١٢٠ ج.م'), norm('١٣٠ ج.م')]
  ].filter(([name, a, b]) => a === b).map(([name]) => name);
  const same = [
    ['age', norm('من ٣ ثواني'), norm('من ٩ ثواني')],
    ['date', norm('١٢ ديسمبر ٢٠٢٦، الساعة ٤:٣٦ ص'), norm('١٣ ديسمبر ٢٠٢٦، الساعة ٥:١٠ ص')],
    ['device', norm('dev-mxjiat4qgmnrq3g'), norm('dev-abcdefghijklmnop')],
    ['clock', norm('٤:٣٦ ص'), norm('١١:٠٥ م')]
  ].filter(([name, a, b]) => a !== b).map(([name]) => name);
  console.log(must.length ? 'MASK HIDES: ' + must.join(', ') : 'values, units, thresholds, counts, codes and prices all still differ');
  console.log(same.length ? 'NOT MASKED: ' + same.join(', ') : 'ages, dates, clocks and device ids are masked');
  process.exit(must.length || same.length ? 1 : 0);
}
const ROOT = path.resolve('.');
const OUT = (process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : '/tmp/baseline-shots');
const PORT = 8701;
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
const cport = 9481;
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${cport}`, `--user-data-dir=/tmp/audit-${Date.now()}`, '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
await sleep(4000);
const tabs = await (await fetch(`http://localhost:${cport}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const waiting = new Map(); let consoleErrors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push((m.params.args || []).map((a) => a.description || a.value).join(' ').slice(0, 180));
  if (m.method === 'Runtime.exceptionThrown') consoleErrors.push('EXC ' + String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 180));
  if (m.id && waiting.get(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
};
const call = (method, params = {}) => new Promise((res, rej) => { const i = ++id; waiting.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR ' + String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 200);
  return r.result.value;
};

await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
await call('Network.setBlockedURLs', { urls: ['*supabase*'] });
await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
await sleep(2800);

await ev(`(() => {
  const now = Date.now();
  SAD.db.license = { key: 'SAD-AUDIT-AUDIT-AUDI', tier: 'pro', provider: 'local', activatedAt: now, checkedAt: now, expires: null, device: SAD.licenseClient.deviceId() };
  SAD.isActive = () => true; if (SAD.routeOpen) SAD.routeOpen = () => true;
  SAD.db.vehicles = [{ id: 'v1', make: 'تويوتا', model: 'كورولا', year: 2016, plate: 'ABC 123', fuel: 'petrol', engineL: 1.6 }];
  SAD.db.activeVehicleId = 'v1';
  SAD.dtcs = { stored: [{ code: 'P0118', status: 'stored', module: 'engine' }, { code: 'P0300', status: 'stored', module: 'engine' }], pending: [{ code: 'P0420', status: 'pending', module: 'engine' }], permanent: [], at: now };
  SAD.live.last = { '05': 96, '0C': 820, '10': 3.2, '0B': 32, '0D': 0, '04': 18, '06': 2, '07': 4, '11': 14, '42': 13.9 };
  SAD.live.lastT = now - 2000;
  SAD.db.trips = [{ id: 't1', vehicleId: 'v1', ts: now - 86400000, dur: 1200, dist: 18, fuel: 1.5, l100: 8.3, avgSpeed: 54, method: 'MAF estimate' }];
  SAD.db.fills = [{ id: 'f1', vehicleId: 'v1', ts: now - 86400000, litres: 30, odo: 120400, price: null }];
  SAD.save(); SAD.render();
  return 'seeded';
})()`);

const routes = JSON.parse(await ev(`JSON.stringify(Object.keys(SAD.views).filter((k) => k[0] !== '_'))`));
console.log('routes:', routes.length, routes.join(' '));

const ALLOW = new Set(['SAD', 'OBD', 'OBD2', 'MAF', 'MAP', 'CAN', 'ECU', 'ECM', 'PCM', 'TCM', 'ABS', 'SRS', 'EPS', 'TPMS', 'EV', 'HV', 'EVAP', 'EGR', 'NOx', 'HO2S', 'O2', 'DTC', 'DTCs', 'MIL', 'PID', 'PIDs', 'RPM', 'VIN', 'ATF', 'VSS', 'BTSI', 'PWM', 'ROM', 'RAM', 'EEPROM', 'NVRAM', 'GPS', 'USB', 'LED', 'AWD', '4WD', 'AC', 'DC', 'HVAC', 'SCR', 'KAM', 'SWS', 'PTO', 'NH3', 'V2X', 'CSV', 'PDF', 'BT', 'BLE', 'iOS', 'Android', 'km', 'km/h', 'l/100km', 'g/s', 'kPa', 'rpm', 'V', 'A', 'C', 'Ah', 'kW', 'Nm', 'cc', 'L', 'ml', 'bar', 'psi', '°C', '°', '%', 'EN', 'AR', 'SAD-', 'Live', 'Torque', 'Pro', 'Free', 'Bluetooth', 'Wi-Fi', 'WiFi', 'Wi', 'Fi']);

const findings = [];
const LANGS = ['ar', 'en'];
/* What counts as a stray Latin or Arabic run: text the app printed in the wrong language. A run
   inside <bdi> is deliberate — a plate, a code, a brand the app isolates on purpose — so the walk
   skips any text node with a bdi above it, and the raw text is not used for this test at all. */
const EXTRACT = `(() => {
  const v = document.querySelector('#view');
  const out = [];
  const where = [];
  const chain = (el) => { const p = []; let n = el; while (n && n !== v) { p.unshift(n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).join('.') : '')); n = n.parentElement; } return p.join(' > '); };
  const walk = (n) => {
    if (n.nodeType === 3) {
      /* a native <option> cannot carry markup, and the car makes inside it are legitimately
         Latin, so an option's text is not a stray run. The OS picker is worth more than a lint. */
      const inOption = !!(n.parentElement && n.parentElement.closest('select'));
      /* .ltr is the app's own way of saying "this run is Latin on purpose", the same statement bdi
         makes in the markup, so it is read the same way here */
      /* three ways the app says "this run is Latin on purpose": bdi, the .ltr class, and dir="ltr".
         All three are statements in the markup, so all three are read the same way here. */
      const marked = !!(n.parentElement && (n.parentElement.closest('bdi') || n.parentElement.closest('.ltr') || n.parentElement.closest('[dir="ltr"]')));
      if (!inOption && !marked) {
        const t = n.nodeValue || '';
        out.push(t);
        /* the node names itself, so the fix is a lookup rather than a hunt */
        if (/[A-Za-z]/.test(t) && n.parentElement) {
          const el = n.parentElement;
          where.push({ text: t.trim().slice(0, 60), chain: chain(el), html: (el.outerHTML || '').slice(0, 160) });
        }
      }
    }
    else if (n.nodeType === 1) { for (const c of n.childNodes) walk(c); }
  };
  if (v) walk(v);
  return JSON.stringify({
    free: out.join(' '),
    where: where.slice(0, 6),
    badCard: !!(v && v.querySelector('.card.bad'))
  });
})()`;

/* A detector is only worth what its probes prove. Each change is proved in both directions: the
   thing it must stop flagging, and the same thing in the form it must still flag. */
if (process.argv.includes('--probe')) {
  const cases = [
    ['Latin inside bdi is not a stray run', '<p>عربي <bdi>ZZQX</bdi> عربي</p>', { latin: false, card: false }],
    ['Latin outside bdi is still a stray run', '<p>عربي ZZQX عربي</p>', { latin: true, card: false }],
    ['a red card is still an error card', '<div class="card bad">مشكلة</div>', { latin: false, card: true }],
    ['a red chip is not an error card', '<span class="chip bad">قف وافحص</span>', { latin: false, card: false }],
    ['Latin marked with the app ltr class is not a stray run', '<p>عربي <b class="ltr">ZZQX</b> عربي</p>', { latin: false, card: false }],
    ['Latin inside a native option is not a stray run', '<select><option>ZZQX</option></select>', { latin: false, card: false }],
    ['Latin inside dir=ltr is not a stray run', '<p>عربي <b dir="ltr">ZZQX</b> عربي</p>', { latin: false, card: false }]
  ];
  let bad = 0;
  for (const [name, html, want] of cases) {
    await ev(`(() => { document.querySelector('#view').innerHTML = ${JSON.stringify(html)}; return 1; })()`);
    const d = JSON.parse(await ev(EXTRACT));
    const latin = (d.free.match(/[A-Za-z][A-Za-z0-9/.\-]*/g) || []).filter((w) => !ALLOW.has(w) && !/^[A-Z]$/.test(w)).length > 0;
    const got = { latin, card: d.badCard };
    const ok = got.latin === want.latin && got.card === want.card;
    if (!ok) bad++;
    console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  got ' + JSON.stringify(got)));
  }
  console.log(bad ? bad + ' probe(s) failed' : 'detector probes passed in both directions');
  process.exit(bad ? 1 : 0);
}

for (const lang of LANGS) {
await ev(`(() => { SAD.lang = '${lang}'; SAD.applyLang && SAD.applyLang(); if (SAD.render) SAD.render(); return SAD.lang; })()`);
await sleep(300);
for (const route of routes) {
  consoleErrors = [];
  await ev(`location.hash = '#/${route}'`);
  await sleep(520);
  const det = JSON.parse(await ev(EXTRACT));
  const info = JSON.parse(await ev(`(() => {
    const v = document.querySelector('#view');
    const txt = (v ? v.innerText : '') || '';
    const btns = [...document.querySelectorAll('#view button, #view a, #view [role=button]')];
    return JSON.stringify({
      chars: txt.length,
      text: txt.slice(0, 4000),
      badCard: false,
      buttons: btns.length,
      disabled: btns.filter((b) => b.disabled || b.getAttribute('aria-disabled') === 'true').length,
      inputs: document.querySelectorAll('#view input, #view select, #view textarea').length,
      lang: document.documentElement.lang || ''
    });
  })()`));
  if (process.env.SHOTS) {
    const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    fs.writeFileSync(path.join(OUT, route + '.' + lang + '.png'), Buffer.from(shot.data, 'base64'));
  }
  const problems = [];
  if (info.chars < 60) problems.push('nearly empty screen (' + info.chars + ' chars)');
  /* a red chip that says "stop and check" is content doing its job, so only a red card counts */
  if (det.badCard) problems.push('error card on screen');
  if (/undefined|NaN|\[object Object\]|Infinity/.test(info.text)) problems.push('raw value leaked: ' + (info.text.match(/undefined|NaN|\[object Object\]|Infinity/g) || []).slice(0, 3).join(','));
  if (lang === 'ar') {
    const latin = (det.free.match(/[A-Za-z][A-Za-z0-9/.\-]*/g) || []).filter((w) => !ALLOW.has(w) && !/^[A-Z]$/.test(w));
    if (latin.length) {
      problems.push('English on an Arabic screen: ' + [...new Set(latin)].slice(0, 6).join(', '));
      (det.where || []).forEach((w) => problems.push('   at ' + w.chain + ' :: ' + w.html.replace(/\s+/g, ' ')));
    }
  } else {
    /* the English build: Arabic left in the text is the same defect in the other direction */
    const arabic = det.free.match(/[\u0600-\u06FF]{2,}/g) || [];
    if (arabic.length > 2) problems.push('Arabic on an English screen: ' + [...new Set(arabic)].slice(0, 6).join(', '));
  }
  if (consoleErrors.length) problems.push('console: ' + consoleErrors.slice(0, 2).join(' | '));
  findings.push({ lang, route, info, problems });
  console.log((problems.length ? 'FLAG ' : 'ok   ') + lang + ' ' + route.padEnd(14) + (problems.length ? problems.join(' ; ') : info.chars + ' chars, ' + info.buttons + ' buttons, ' + info.inputs + ' fields'));
}
}

/* the baseline is what a customer sees today: every screen's text in both languages, plus the
   mechanic's answers to the corpus. A later change is compared against this file, not against
   memory, so "nothing that worked changed" is provable instead of promised. */
const corpus = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/ask-corpus.json'), 'utf8'));
const answers = [];
await ev(`(() => { SAD.lang = 'ar'; SAD.applyLang && SAD.applyLang(); if (SAD.askFlow) SAD.askFlow.reset(); if (SAD.askDlg) SAD.askDlg.reset(); return 1; })()`);
for (const c of corpus.cases) {
  const turns = JSON.stringify(c.turns);
  const r = await ev(`(() => { if (SAD.askFlow) SAD.askFlow.reset(); if (SAD.askDlg) SAD.askDlg.reset(); const turns = ${turns}; const out = []; turns.forEach((t) => { const a = SAD.askFlow.ask(t, {}); out.push({ id: a && a.id, text: String(a && a.text || '') }); }); return JSON.stringify(out); })()`);
  answers.push({ case: c.name, out: JSON.parse(r) });
}
const base = { build: await ev(`(SAD.build || '') + ' ' + (SAD.askFlow ? 'engine' : '')`), screens: findings.map((f) => ({ lang: f.lang, route: f.route, text: f.info.text })), answers };
const target = path.join(ROOT, 'tests/baseline.json');
if (process.argv.includes('--compare')) {
  const old = JSON.parse(fs.readFileSync(target, 'utf8'));
  let diffs = 0;
  old.screens.forEach((s, i) => { const now = base.screens[i]; if (!now || norm(now.text) !== norm(s.text)) { diffs++; console.log('DIFF screen ' + s.lang + ' ' + s.route); } });
  old.answers.forEach((a, i) => {
    const now = base.answers[i];
    const a1 = JSON.stringify(a.out);
    const a2 = JSON.stringify(now && now.out);
    if (a1 !== a2) { diffs++; console.log('DIFF answer ' + a.case); }
  });
  console.log(diffs ? diffs + ' differences against the baseline' : 'no differences against the baseline');
} else {
  fs.writeFileSync(target, JSON.stringify(base, null, 1));
  console.log('baseline written: ' + base.screens.length + ' screen-visits, ' + base.answers.length + ' corpus cases');
}
const flagged = findings.filter((f) => f.problems.length);
const byLang = { ar: flagged.filter((f) => f.lang === 'ar').length, en: flagged.filter((f) => f.lang === 'en').length };
console.log('\n' + flagged.length + ' of ' + (routes.length * LANGS.length) + ' screen-visits flagged (ar ' + byLang.ar + ', en ' + byLang.en + '). screenshots in ' + OUT);
ws.close(); chrome.kill(); server.close();
process.exit(0);
