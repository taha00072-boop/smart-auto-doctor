/* Read the live site, not our own copy, and say which version it is actually serving.

   The failure this exists for: a release that reports success while the download page still offers
   an older file, and a web that is on a different version from the page. Both happened. So this
   fetches the live page and the live app and compares them to js/config.js - the version in the tree
   we think we shipped - and exits non-zero on any disagreement.

   Usage: node scripts/verify-live.mjs [--base https://...] */
import fs from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = (arg('--base', 'https://smart-auto-doctor.vercel.app')).replace(/\/$/, '');
const local = (fs.readFileSync('js/config.js', 'utf8').match(/SAD\.build\s*=\s*'([^']+)'/) || [])[1];
const bust = '?v=' + Date.now();

const get = async (path) => {
  const r = await fetch(BASE + path + bust, { headers: { 'cache-control': 'no-cache' } });
  if (!r.ok) throw new Error(`${path} answered ${r.status}`);
  return r.text();
};

let bad = 0;
const say = (ok, label, got) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${label}: ${got}`); };

say(!!local, 'version in js/config.js', local || 'not found');

/* the live app: sw.js carries the cache version, and it is bumped with every release */
const sw = await get('/sw.js');
const liveSw = (sw.match(/sad-v(\d+\.\d+\.\d+)/) || [])[1] || 'not found';
say(liveSw === local, 'live web (sw.js)', liveSw);

/* the app itself, as the browser receives it: the build string the running app reports */
const cfgLive = await get('/js/config.js');
const liveBuild = (cfgLive.match(/SAD\.build\s*=\s*'([^']+)'/) || [])[1] || 'not found';
say(liveBuild === local, 'live app (js/config.js as served)', liveBuild);
const home = await fetch(BASE + '/' + bust, { headers: { 'cache-control': 'no-cache' } });
say(home.ok, 'live home page', String(home.status));

/* the live download page: the file it offers, and that the file is really there at that size */
const page = await get('/download.html');
const apk = (page.match(/apk\/smart-auto-doctor-(\d+\.\d+\.\d+)\.apk/) || [])[1] || 'not found';
say(apk === local, 'live download page', apk);

if (apk !== 'not found') {
  const url = `${BASE}/apk/smart-auto-doctor-${apk}.apk`;
  const head = await fetch(url, { method: 'HEAD' });
  const size = Number(head.headers.get('content-length') || 0);
  const disk = fs.existsSync(`apk/smart-auto-doctor-${apk}.apk`) ? fs.statSync(`apk/smart-auto-doctor-${apk}.apk`).size : -1;
  say(head.ok && size === disk, 'the APK the page offers', `${url} -> ${head.status}, ${size} bytes on the wire, ${disk} on disk`);
}

console.log(bad ? `\nFAILED: ${bad} of the live checks disagree with js/config.js` : `\nlive site and download page both serve ${local}`);
process.exit(bad ? 1 : 0);
