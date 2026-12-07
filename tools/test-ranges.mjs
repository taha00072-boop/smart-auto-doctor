/* Range regression test. Two defects have shipped here before:
   a range built max-first in the source, and a range that renders backwards in RTL
   because the digits and the hyphen are not isolated. Both are checked statically. */
import fs from 'node:fs';
import assert from 'node:assert';

const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let fail = 0;
const t = (name, fn) => { try { fn(); console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' :: ' + e.message); } };

/* 1. every range in the copy layer is built low-to-high */
t('engine.js builds ranges low-to-high', () => {
  const src = read('js/engine.js');
  const bad = [];
  const re = /SAD\.n\(\s*([A-Za-z0-9_.]+)\s*,\s*\d+\s*\)\s*\+\s*'[-–—]'\s*\+\s*SAD\.n\(\s*([A-Za-z0-9_.]+)\s*,\s*\d+\s*\)/g;
  let m;
  while ((m = re.exec(src))) {
    const a = m[1], b = m[2];
    if (/\.max$/.test(a) || /\.min$/.test(b)) bad.push(m[0]);
  }
  assert.deepStrictEqual(bad, [], 'built high-to-low: ' + bad.join(' | '));
});

/* 2. the isolate helper wraps every range, Latin digits and Arabic-Indic alike */
t('isoRanges isolates Latin and Arabic-Indic ranges', () => {
  const src = read('js/views2.js');
  const line = src.split('\n').find((l) => l.includes('const isoRanges'));
  assert.ok(line, 'isoRanges helper is gone');
  const body = line.slice(line.indexOf('=>') + 2).trim().replace(/;\s*$/, '');
  const isoRanges = new Function('h', 'return ' + body);
  const LRI = '\u2066', PDI = '\u2069';
  const cases = ['0.07-0.83', '1.5-2.0', '13.8-14.7', '٢-٥', '١.٥-٢.٠', '١٣.٨-١٤.٧'];
  for (const c of cases) {
    const out = isoRanges('x ' + c + ' y');
    assert.ok(out.includes(LRI) && out.includes(PDI), 'not isolated: ' + c);
    const inner = out.slice(out.indexOf(LRI) + 1, out.indexOf(PDI));
    assert.strictEqual(inner, c, 'isolate changed the order: ' + c + ' -> ' + inner);
  }
  assert.ok(!isoRanges('P0171').includes(LRI), 'an identifier was wrapped');
});

/* 3. the not-checked list says its sentence once */
t('not checked: one sentence, then a list', () => {
  const src = read('js/diagreport.js');
  const hits = (src.match(/العربية ما بتبلّغش عن القراءات دي/g) || []).length;
  assert.strictEqual(hits, 1, 'the sentence must exist once in the source');
  assert.ok(!/ما بتبلّغش عن القراءة دي:/.test(src), 'the per-reading sentence is back');
});

console.log(fail ? '\n' + fail + ' failed' : '\nall range checks passed');
process.exit(fail ? 1 : 0);
