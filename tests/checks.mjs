/* Standing checks that do not need a browser. Each one fails loudly, so a rule that was decided
   once cannot quietly come back. Run: node tests/checks.mjs */
import fs from 'node:fs';
import path from 'node:path';

const files = [];
function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else if (f.endsWith('.js')) files.push(p);
  }
}
walk('js');

const fails = [];
/* 1. no empty catch: every failure is either recorded or carries a written reason */
files.forEach((f) => {
  const src = fs.readFileSync(f, 'utf8');
  const lines = src.split('\n');
  lines.forEach((l, i) => {
    if (/catch\s*\(\w*\)\s*\{\s*\}/.test(l)) fails.push(`${f}:${i + 1} empty catch`);
  });
});
/* 2. the engine never touches the DOM: data and engine stay out of the screen */
['js/askflow.js', 'js/askmech.js', 'js/askctx.js', 'js/askdlg.js', 'js/askselect.js', 'js/data/dtc.js', 'js/data/dtc2.js'].forEach((f) => {
  if (!fs.existsSync(f)) return;
  const src = fs.readFileSync(f, 'utf8');
  if (/document\.|querySelector|getElementById/.test(src)) fails.push(f + ' reaches into the DOM');
});
/* 3. the version lives in three places on purpose: they must agree */
const build = (fs.readFileSync('js/config.js', 'utf8').match(/SAD\.build\s*=\s*'([^']+)'/) || [])[1];
const sw = (fs.readFileSync('sw.js', 'utf8').match(/VERSION\s*=\s*'sad-v([^']+)'/) || [])[1];
const gradle = (fs.readFileSync('android/app/build.gradle', 'utf8').match(/versionName\s+"([^"]+)"/) || [])[1];
if (!build || build !== sw || build !== gradle) fails.push(`version mismatch: config ${build}, sw ${sw}, gradle ${gradle}`);
/* 4. the cause tag matrix is complete: every cause tagged on every axis */
global.window = { SAD: {} };
new Function('window', fs.readFileSync('js/data/causetags.js', 'utf8'))(global.window);
const { AXES, T } = global.window.SAD.causeTags;
Object.keys(T).forEach((id) => { if (T[id].length !== AXES.length) fails.push('cause tag row incomplete: ' + id); });

/* 5. no print entry point can fall back to printing the screen. The app shell, the buttons and the
   gold headings do not belong on paper, and a customer handed that would think it was the document.
   One door builds a sheet (SAD.printSheet) and one guard refuses with a single line when there is
   no sheet to build (SAD.printGuard); window.print() on the screen is allowed only inside them. */
fs.readdirSync('js').filter((f) => f.endsWith('.js')).forEach((f) => {
  const src = fs.readFileSync('js/' + f, 'utf8');
  const hits = (src.match(/window\.print\(/g) || []).length;
  if (!hits) return;
  if (f === 'core.js') { if (hits !== 1) fails.push('core.js calls window.print() ' + hits + ' times; only printSheet may'); return; }
  if (f === 'lock.js') return; /* the licence wrapper around print, not a document path */
  fails.push('js/' + f + ' can print the screen: window.print() outside the print door');
});
if (!/SAD\.printGuard\s*=/.test(fs.readFileSync('js/core.js', 'utf8'))) fails.push('the print guard is missing from core.js');


/* 6. no Arabic letter inside an English string. The app carries every sentence twice, and a word left
   in Arabic on the English side ships as a defect to every English screen: «A reading is called سليم
   only where...» was live on the live-data screen. The scan reads the first argument of T(), L() and
   E() — the English side — and fails on any Arabic letter in it. Arabic lives in the second argument. */
{
  const ar = /[\u0600-\u06FF]/;
  const scan = (src) => {
    const out = [];
    const re = /\b(T|L|E)\(\s*'((?:[^'\\]|\\.)*)'/g;
    let m;
    while ((m = re.exec(src))) {
      if (ar.test(m[2])) out.push(m[2].slice(0, 70));
    }
    return out;
  };
  const files = ['js'].concat(fs.readdirSync('js').filter((f) => fs.statSync('js/' + f).isDirectory()).map((d) => 'js/' + d));
  files.forEach((dir) => {
    fs.readdirSync(dir).filter((f) => f.endsWith('.js')).forEach((f) => {
      scan(fs.readFileSync(dir + '/' + f, 'utf8')).forEach((t) => fails.push('Arabic inside an English string in ' + dir + '/' + f + ': ' + t));
    });
  });
}

if (fails.length) { fails.forEach((f) => console.log('FAIL ' + f)); process.exit(1); }
console.log('checks passed: no empty catches, engine free of the DOM, version in step, tags complete, no print falls back to the screen, no Arabic in English strings');
