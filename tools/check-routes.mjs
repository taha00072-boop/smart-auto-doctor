/* Route check: run before a build. Fails loudly if the app has a path that leads nowhere,
   a screen nobody can reach, a duplicated path, an alias pointing at nothing, or a hand-written
   '#/...' link whose target is not in the registry. No dependencies, no server: reads the files.

   node tools/check-routes.mjs
*/
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(process.argv[2] || '.');
const JS = path.join(ROOT, 'js');
const problems = [];
const notes = [];

/* 1. load the registry */
const sandbox = { window: {} };
vm.createContext(sandbox);
const regSrc = fs.readFileSync(path.join(JS, 'routes.js'), 'utf8');
try {
  vm.runInContext(regSrc, sandbox, { filename: 'js/routes.js' });
} catch (e) {
  console.error('routes.js does not run: ' + e.message);
  process.exit(1);
}
const SAD = sandbox.window.SAD;
if (!SAD || !SAD.routes) { console.error('routes.js did not define SAD.routes'); process.exit(1); }
/* 1b. the modules register their tools with SAD.addTile(...) when the page loads; read those
   calls out of the files and make the same calls here, so the registry under test is the real one */
const ADD = /SAD\.addTile\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'\s*(?:,\s*(\d+))?\s*\)/g;
let registered = 0;
for (const f of fs.readdirSync(JS).filter((x) => x.endsWith('.js') && x !== 'routes.js')) {
  const src = fs.readFileSync(path.join(JS, f), 'utf8');
  for (const m of src.matchAll(ADD)) {
    SAD.addTile(m[1], m[2], m[3], m[4], m[5], m[6], m[7] ? Number(m[7]) : undefined);
    registered++;
  }
}
const routes = SAD.routes.all();
const byPath = new Map();

/* 2. every view that exists, read from the modules that define them */
const files = fs.readdirSync(JS).filter((f) => f.endsWith('.js')).map((f) => path.join(JS, f));
const views = new Set();
const viewFile = new Map();
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\bV\.([A-Za-z0-9_]+)\s*=/g)) { views.add(m[1]); if (!viewFile.has(m[1])) viewFile.set(m[1], path.basename(f)); }
  for (const m of src.matchAll(/\bSAD\.views\.([A-Za-z0-9_]+)\s*=/g)) { views.add(m[1]); if (!viewFile.has(m[1])) viewFile.set(m[1], path.basename(f)); }
}
const INTERNAL = new Set(['_live', '_tick']);

/* 3. the registry itself */
for (const e of routes) {
  if (byPath.has(e.path)) problems.push(`two routes share the path "${e.path}": ${byPath.get(e.path)} and ${e.key}`);
  byPath.set(e.path, e.key);
  if (e.action) continue;                       // a tile that opens a panel, not a screen
  if (!views.has(e.key)) problems.push(`route "${e.key}" has no screen: nothing defines V.${e.key}`);
  if (!e.en || !e.ar) problems.push(`route "${e.key}" is missing a title`);
  if (!e.icon) problems.push(`route "${e.key}" is missing an icon`);
}
const aliases = SAD.routes.aliases();
for (const [from, to] of Object.entries(aliases)) {
  if (!SAD.routes.has(to)) problems.push(`alias "${from}" points at "${to}", which is not a route`);
  if (SAD.routes.has(from)) problems.push(`alias "${from}" is also a real route`);
}
for (const k of SAD.routes.tabs()) if (!SAD.routes.has(k)) problems.push(`tab "${k}" is not a route`);
for (const k of SAD.routes.home()) if (!SAD.routes.has(k)) problems.push(`home tile "${k}" is not a route`);

/* 3b. a tool and its tile are the same thing: one cannot exist without the other */
for (const e of routes) {
  if (!e.tool) continue;
  if (!SAD.routes.tools().some((t) => t[0] === e.key)) problems.push(`tool route "${e.key}" is missing from the tile list (it would vanish from «كل الأدوات»)`);
}
for (const t of SAD.routes.tools()) {
  if (!SAD.routes.has(t[0])) problems.push(`tile "${t[0]}" is not a route`);
  if (!t[1] || !t[2] || !t[3]) problems.push(`tile "${t[0]}" is missing its icon or its title`);
}

/* 4. a screen nobody can reach: a view with no route and no registry entry */
for (const v of views) {
  if (INTERNAL.has(v)) continue;
  if (SAD.routes.has(v)) continue;
  problems.push(`screen V.${v} (${viewFile.get(v)}) has no route in the registry`);
}

/* 5. no dead hash anywhere in the code: every '#/...' must name a route or an alias */
const sources = files.concat([path.join(ROOT, 'index.html')]);
let handWritten = 0;
for (const f of sources) {
  const src = fs.readFileSync(f, 'utf8');
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/#\/([A-Za-z0-9_-]+)/g)) {
      handWritten++;
      const key = m[1];
      if (!SAD.routes.has(key) && !aliases[key]) {
        problems.push(`${path.relative(ROOT, f)}:${i + 1} links to #/${key}, which is not a route or an alias`);
      }
    }
  });
}
notes.push(`${registered} tools registered by modules`);
notes.push(`${routes.length} routes, ${views.size} screens, ${SAD.routes.tools().length} tools, ${Object.keys(aliases).length} aliases`);
notes.push(`${handWritten} hand-written '#/' links in the code (all resolve)`);

/* 6. verdict */
for (const n of notes) console.log('  ' + n);
if (problems.length) {
  console.error('\nROUTE CHECK FAILED — ' + problems.length + ' problem(s):');
  for (const p of problems) console.error('  x ' + p);
  process.exit(1);
}
console.log('\nROUTE CHECK PASSED');
