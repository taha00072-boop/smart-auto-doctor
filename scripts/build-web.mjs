/* Copies the web app into www/ for the Android shell.
   The site itself is served from the repository root and is not touched by this.
   models/ and vendor/ are left out on purpose: they are the local voice models and
   the transformers runtime, 138 MB together, and they are not part of reading a car. */
import { cp, rm, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const FILES = ['index.html', 'license.html', 'privacy.html', 'manifest.json', 'sw.js'];
const DIRS = ['js', 'css', 'assets', 'icons', 'fonts'];

await rm('www', { recursive: true, force: true });
await mkdir('www', { recursive: true });
for (const f of FILES) if (existsSync(f)) await cp(f, `www/${f}`);
for (const d of DIRS) if (existsSync(d)) await cp(d, `www/${d}`, { recursive: true });
const ok = existsSync('www/index.html') && existsSync('www/js/app-core.js');
if (!ok) { console.error('build-web: index.html or js/app-core.js is missing'); process.exit(1); }
let bytes = 0;
for (const d of DIRS) { try { const s = await stat(`www/${d}`); bytes += s.size; } catch (e) {} }
console.log('build-web: www ready');
