/* One step after assembleRelease: put the built APK in apk/, keep only the newest one there,
   and point the download page at it with the right version and size.
   The page is the only link we hand out, so it must never describe a different build than the
   file it serves. Run: node scripts/release-apk.mjs
   Then commit the page, the APK and the code together. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
const version = (gradle.match(/versionName\s+"([^"]+)"/) || [])[1];
if (!version) { console.error('no versionName in android/app/build.gradle'); process.exit(1); }

const built = path.join(ROOT, 'android/app/build/outputs/apk/release/app-release.apk');
if (!fs.existsSync(built)) { console.error('no built APK at', built); process.exit(1); }

const dir = path.join(ROOT, 'apk');
fs.mkdirSync(dir, { recursive: true });
const name = 'smart-auto-doctor-' + version + '.apk';
const dest = path.join(dir, name);
fs.copyFileSync(built, dest);
for (const f of fs.readdirSync(dir)) if (f !== name && f.endsWith('.apk')) fs.unlinkSync(path.join(dir, f));

const bytes = fs.statSync(dest).size;
const mb = (Math.round((bytes / 1048576) * 10) / 10).toString();

const pagePath = path.join(ROOT, 'download.html');
let page = fs.readFileSync(pagePath, 'utf8');
page = page.replace(/href="apk\/smart-auto-doctor-[^"]+\.apk"/, 'href="apk/' + name + '"');
page = page.replace(/<span>الإصدار <bdi dir="ltr">[^<]+<\/bdi><\/span>/, '<span>الإصدار <bdi dir="ltr">' + version + '</bdi></span>');
page = page.replace(/<bdi dir="ltr">[^<]+<\/bdi> ميجابايت/, '<bdi dir="ltr">' + mb + '</bdi> ميجابايت');
fs.writeFileSync(pagePath, page);

console.log('apk/' + name, bytes + ' bytes', '(' + mb + ' MB)', '- page now points at it');
