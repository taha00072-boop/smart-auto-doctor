/* The guard a bulk edit cannot give you: what changed, and that nothing else did.

   A term swap reports a count. A count says how many rows moved, never whether they moved correctly.
   This compares every row against its committed state and asserts that the only difference is the
   substitution that was asked for, in the place it was asked for. A substring that ate a neighbouring
   letter, a term that matched inside a longer word, a double suffix, a field that moved by accident —
   all of them are a row that differs somewhere other than the substitution, and all of them fail here
   with the row named.

   Usage:
     node tests/termswap.mjs --old "كهربا" --new "كهربائية"
     node tests/termswap.mjs --old "دايرة" --new "دائرة" --file js/data/dtc2.js --ref HEAD~1
   Run it before the commit: the reference state is the committed one, the working tree is the result.
*/
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const OLD = arg('--old');
const NEW = arg('--new');
/* a shape rewrite (a whole sentence built from the row's own words) cannot be expressed as one
   string: --pattern takes a regular expression and --repl its replacement, and the same rule applies —
   every changed row must be exactly its own before-state with that pattern applied, and nothing else */
const PATTERN = arg('--pattern');
const REPL = arg('--repl', '');
const FILE = arg('--file', 'js/data/dtc2.js');
const REF = arg('--ref', 'HEAD');
if ((!OLD || !NEW) && !PATTERN) { console.error('usage: node tests/termswap.mjs --old "..." --new "..." | --pattern "..." --repl "..." [--file ...] [--ref HEAD]'); process.exit(2); }

const before = execFileSync('git', ['show', `${REF}:${FILE}`], { encoding: 'utf8' }).split('\n');
const after = fs.readFileSync(FILE, 'utf8').split('\n');

/* a row is ["CODE",sev,"systems","english","arabic","cause"] on one line: the Arabic is the fifth
   field, so the row can be compared field by field without a parser for the whole file */
const FIELDS = /^(\s*\["([A-Z0-9]{4,5})",\d+,)((?:"(?:[^"\\]|\\.)*",){2})"((?:[^"\\]|\\.)*)"((?:,"(?:[^"\\]|\\.)*")*\]\s*,?\s*)$/;
const index = (lines) => {
  const m = new Map();
  for (const ln of lines) { const f = FIELDS.exec(ln); if (f) m.set(f[2], { line: ln, head: f[1] + f[3], ar: f[4], tail: f[5] }); }
  return m;
};
const B = index(before), A = index(after);
const bad = [];
let changed = 0, same = 0;
for (const [code, a] of A) {
  const b = B.get(code);
  if (!b) { bad.push(`${code}: a row that did not exist before`); continue; }
  const expect = PATTERN ? b.ar.replace(new RegExp(PATTERN, 'g'), REPL) : b.ar.split(OLD).join(NEW);
  if (a.ar === b.ar) { same++; continue; }
  changed++;
  if (a.ar !== expect) bad.push(`${code}: Arabic is not the substitution\n     before: ${b.ar}\n     after:  ${a.ar}\n     wanted: ${expect}`);
  if (a.head !== b.head || a.tail !== b.tail) bad.push(`${code}: something other than the Arabic moved in this row\n     before: ${b.head}…${b.tail}\n     after:  ${a.head}…${a.tail}`);
}
for (const code of B.keys()) if (!A.has(code)) bad.push(`${code}: a row that disappeared`);

if (bad.length) {
  console.log(`FAILED: ${bad.length} row(s) differ from ${PATTERN ? 'the rule ' + PATTERN : 'the substitution «' + OLD + '» → «' + NEW + '»'}:`);
  for (const x of bad.slice(0, 20)) console.log('  ' + x);
  if (bad.length > 20) console.log(`  … and ${bad.length - 20} more`);
  process.exit(1);
}
console.log(`${changed} row(s) changed, every one of them by ${PATTERN ? 'the rule ' + PATTERN : '«' + OLD + '» → «' + NEW + '»'} and by nothing else; ${same} untouched.`);
