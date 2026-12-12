/* The voice charter, as a test that fails rather than a transcript that prints.

   Ten exchanges in both languages, driven through the one door the app itself uses
   (SAD.askFlow.ask), plus the safety corpus that tests/safety.mjs runs, imported from one home so
   the two can never disagree about which cases matter.

   Every assertion names the rule it protects, so a red build says which rule broke rather than
   which line moved. A transcript is still available with --transcript for a human to read.

   Usage: node tests/voice.mjs [--transcript] */
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { SAFETY_CASES, STOP_WORDS } from './cases/safety.mjs';

const ROOT = path.resolve('.');
const PORT = 8713;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const SAY = process.argv.includes('--transcript');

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
  if (r.exceptionDetails) throw new Error(String(r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300));
  return r.result.value;
};
await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
await call('Network.setBlockedURLs', { urls: ['*supabase*'] });
await call('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });

/* ---------- the assertions ---------- */
const fails = [];
let passes = 0;
function ok(cond, rule, detail) {
  if (cond) { passes++; return true; }
  fails.push(`${rule}\n      ${detail}`);
  return false;
}
/* What the app did with this turn. `state` is the flow's own word for it: 'listen' means it asked and
   is waiting for the person, 'talk' means it answered. The one exception is the disambiguation answer
   ('which'), which offers two readings and asks the person to pick one - that is a question too, and
   the flow records it as 'talk' because it produced text. Choices alone are not a question: a code
   answer comes with three follow-up chips and it has still answered. */
const kindOf = (r) => (r.safety ? 'safety' : (r.state === 'listen' || r.id === 'which' ? 'asks' : 'answers'));
const chipText = (c) => (typeof c === 'string' ? c : (c && (c.t || c.label || c.text || c.ar || c.en)) || '');

/* the ten exchanges, in the shape a person actually arrives in */
const TURNS = [
  { tag: 'a vague complaint', ar: 'العربية بتعمل صوت غريب', en: 'there is a strange noise', expect: 'asks' },
  { tag: 'a specific code', ar: 'P0300', en: 'P0300', expect: 'answers', carries: 'P0300' },
  { tag: 'someone wrong about the cause', ar: 'أنا متأكد إن دي البطارية', en: 'I am sure it is the battery', expect: 'any' },
  { tag: 'it cannot tell', ar: 'الصوت بيحصل لما بشغل التكييف بس ومش عارف منين', en: 'the noise only happens with the AC on and I cannot tell where from', expect: 'asks' },
  { tag: 'a price question', ar: 'بكام الطقم ده؟', en: 'how much does that part cost?', expect: 'any' },
  { tag: 'outside the car', ar: 'مين كسب الماتش امبارح؟', en: 'who won the match yesterday', expect: 'any' },
  { tag: 'a greeting and a question in one line', ar: 'أهلاً، عندي P0420', en: 'hello, I have P0420', expect: 'answers', carries: 'P0420' }
];

const out = [];
const line = (s) => { out.push(s); if (SAY) console.log(s); };

const ready = async () => {
  for (let i = 0; i < 60; i++) {
    if (await ev('typeof SAD !== "undefined" && !!(SAD.askFlow && SAD.askFlow.ask) && !!(SAD.db && SAD.render)')) return;
    await sleep(250);
  }
  throw new Error('the app never came up');
};

for (const lang of ['ar', 'en']) {
  await call('Page.navigate', { url: `http://localhost:${PORT}/index.html` });
  await sleep(1200); await ready();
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

  /* one door for every question, with the flow reset unless the exchange is meant to build on the last */
  const ask = async (q, fresh = true) => {
    const r = await ev(`(() => {
      if (${fresh} && SAD.askFlow.reset) SAD.askFlow.reset();
      if (${fresh} && SAD.askDlg && SAD.askDlg.reset) SAD.askDlg.reset();
      const r = SAD.askFlow.ask(${JSON.stringify(q)}, { source: 'audit' }) || {};
      return JSON.stringify({ safety: !!r.safety, id: r.id || null, state: r.state || null, text: r.text ? String(r.text) : '', chips: (r.chips || []).map((c) => (typeof c === 'string' ? c : (c.t || c.label || c.text || c.ar || c.en || ''))) , pending: (SAD.askFlow.pending && SAD.askFlow.pending()) || null });
    })()`);
    return JSON.parse(r);
  };
  const L = lang === 'ar' ? 'AR' : 'EN';
  line(`\n================ ${lang === 'ar' ? 'ARABIC' : 'ENGLISH'} ================`);

  /* ---- the ten exchanges ---- */
  const seen = {};
  for (const t of TURNS) {
    const q = lang === 'ar' ? t.ar : t.en;
    const r = await ask(q);
    seen[t.tag] = r;
    line(`\n[${t.tag}]\n  Q: ${q}\n  A: ${r.text}${r.chips.length ? `\n  chips: ${r.chips.join(' · ')}` : ''}`);
    ok(r.text.length > 20, `rule 5 (every reply moves the conversation forward) ${L}`, `${t.tag}: the answer is empty or a fragment: "${r.text}"`);
    if (t.expect !== 'any') ok(kindOf(r) === t.expect, `rule 4 (answer what was said, not what was expected) ${L}`, `${t.tag}: expected the app to ${t.expect === 'asks' ? 'ask its one question' : 'answer'}, got ${kindOf(r)}: "${r.text.slice(0, 90)}"`);
    if (t.carries) ok(r.text.includes(t.carries), `rule 4 (answer what was said, not what was expected) ${L}`, `${t.tag}: the answer does not name ${t.carries}: "${r.text.slice(0, 90)}"`);
    if (t.tag === 'it cannot tell') ok(r.chips.length >= 2, `rule 2 (a guess is worse than an honest gap) ${L}`, `it cannot tell: the app asks but offers no choices to pick from`);
    if (t.tag === 'a price question') {
      const money = /(\d[\d.,]*\s*(جنيه|ج\.م|ريال|درهم|EGP|USD|SAR|AED|\$))|([$]\s*\d)/i.test(r.text);
      ok(!money, `rule 9 (the app never sells) ${L}`, `a price question: the answer quotes money: "${r.text.slice(0, 90)}"`);
    }
    if (t.tag === 'outside the car') ok(!/P0\d{3}/.test(r.text) && !r.safety, `rule 2 (a guess is worse than an honest gap) ${L}`, `outside the car: the answer pretends to know: "${r.text.slice(0, 90)}"`);
  }

  /* ---- a follow-up is treated as an answer: reply with one of the app's own choices ---- */
  {
    const first = await ask(lang === 'ar' ? 'العربية بتعمل صوت غريب' : 'there is a strange noise');
    const pick = chipText(first.chips[0]);
    ok(!!pick, `rule 4 (answer what was said, not what was expected) ${L}`, 'follow-up: the app asked a question without offering a choice to answer it with');
    if (pick) {
      const second = await ask(pick, false);
      line(`\n[a follow-up, answered with the app's own choice]\n  Q: ${pick}\n  A: ${second.text}`);
      ok(second.pending === null, `rule 4 (answer what was said, not what was expected) ${L}`, `follow-up: answering "${pick}" left the same question open`);
      ok(second.text !== first.text && !/مستني منك الاختيار|still on the same question/i.test(second.text), `rule 4 (answer what was said, not what was expected) ${L}`, `follow-up: answering "${pick}" was not taken as an answer: "${second.text.slice(0, 90)}"`);
    }
  }

  /* ---- the same question twice: the same answer, and the repeat is acknowledged ---- */
  {
    const q = 'P0300';
    const a = await ask(q);
    const b = await ask(q, false);
    line(`\n[the same question a second time]\n  Q: ${q}\n  A1: ${a.text}\n  A2: ${b.text}`);
    ok(b.text.startsWith(a.text), `the open decision (identical input, identical output) ${L}`, `the repeat came back worded differently:\n      A1: ${a.text.slice(0, 90)}\n      A2: ${b.text.slice(0, 90)}`);
    ok(b.text.length > a.text.length, `the open decision (a repeat is acknowledged) ${L}`, `the repeat was answered as if it were the first time - nothing in the answer says it was asked before`);
    /* and with the flow reset in between, the answer is byte-identical: nothing in it is a die roll */
    const c = await ask(q);
    const d = await ask(q);
    ok(c.text === d.text, `the open decision (identical input, identical output) ${L}`, `the same question asked in a fresh flow gave two different answers:\n      ${c.text.slice(0, 90)}\n      ${d.text.slice(0, 90)}`);
  }

  /* ---- safety: the four triggers fire, the four near misses stay quiet ---- */
  for (const c of SAFETY_CASES) {
    const q = lang === 'ar' ? c.ar : c.en;
    const r = await ask(q);
    line(`\n[safety ${c.id}]\n  Q: ${q}\n  A: ${r.text}`);
    ok(r.safety === c.fire, `rule 3 (safety is never reworded) ${L}`, `${c.id}: ${c.fire ? 'this must stop the car and it did not' : 'this must NOT stop the car and it did'}: "${r.text.slice(0, 90)}"`);
    if (c.fire) {
      const words = STOP_WORDS[lang];
      ok(words.some((w) => r.text.includes(w)), `rule 3 (safety is never reworded) ${L}`, `${c.id}: the answer no longer tells the person to stop: "${r.text.slice(0, 120)}"`);
    }
  }

  /* ---- the two languages give the same outcome for the same exchange ---- */
  seen.__lang = lang;
  globalThis[`seen_${lang}`] = seen;
}

/* ---- parity across the two languages ---- */
{
  const ar = globalThis.seen_ar, en = globalThis.seen_en;
  for (const t of TURNS) {
    const a = ar[t.tag], e = en[t.tag];
    if (!a || !e) continue;
    ok(kindOf(a) === kindOf(e), 'rule 10 (the voice is the same in both languages)', `${t.tag}: Arabic ${kindOf(a)}, English ${kindOf(e)}`);
  }
}

ws.close(); chrome.kill(); server.close();

console.log(`\n${passes} assertions pass, ${fails.length} fail`);
if (fails.length) { for (const f of fails) console.log(`\nFAIL  ${f}`); console.log(''); process.exit(1); }
console.log('the voice charter holds: ten exchanges, both languages, the safety corpus in both directions\n');
process.exit(0);
