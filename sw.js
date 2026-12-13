/* Service worker: precache every asset, cache-first for same-origin GETs. Bump VERSION to refresh caches. */
const VERSION = 'sad-v1.6.332';
/* the speech model lives in its own permanent cache: an app update must never delete it */
const ASR_CACHE = 'sad-asr-v1';
const ASSETS = [
 "./",
 "./assets/hero-844.jpg",
 "./assets/hero-844.webp",
 "./css/app.css",
 "./css/print.css",
 "./css/tokens.css",
 "./fonts/cairo-ar.woff2",
 "./fonts/cairo-lat.woff2",
 "./fonts/quicksand-lat-light.woff2",
 "./icons/icon-180.png",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/icon-maskable-512.png",
 "./index.html",
 "./license.html",
 "./privacy.html",
 "./js/custompids.js",
 "./js/app-core.js",
 "./js/lockgate.js",
 "./js/mycodes.js",
 "./js/carsdb.js",
 "./js/unheard.js",
 "./js/rev.js",
 "./js/backup.js",
 "./js/backupui.js",
 "./js/bio.js",
 "./js/staff.js",
 "./js/staffcal.js",
 "./js/payroll.js",
 "./js/paper.js",
 "./js/routes.js",
 "./js/theme.js",
 "./js/signpad.js",
 "./js/config.js",
 "./js/core.js",
 "./js/data/cars.js",
 "./js/data/cars2.js",
 "./js/data/cars3.js",
 "./js/data/cars4.js",
 "./js/data/cylinders.js",
 "./js/data/dtc.js",
 "./js/data/dtc2.js",
 "./js/data/egcauses.js",
 "./js/data/pids.js",
 "./js/data/readiness.js",
 "./js/data/evdtc.js",
 "./js/engine.js",
 "./js/readplan.js",
 "./js/diagrules.js",
 "./js/diagreport.js",
 "./js/reportid.js",
 "./js/freezewatch.js",
 "./js/icons.js",
 "./js/sound.js",
 "./js/say.js",
 "./js/mode06view.js",
 "./js/scancar.js",
 "./js/views4.js",
 "./js/views5.js",
 "./js/views6.js",
 "./js/warn.js",
 "./js/money.js",
 "./js/carphoto.js",
 "./js/odoread.js",
 "./js/carfile.js",
 "./js/carfileview.js",
 "./js/ev.js",
 "./js/gitems.js",
 "./js/gitems2.js",
 "./js/gitems3.js",
 "./js/workshop.js",
 "./js/battery.js",
 "./js/o2wiz.js",
 "./js/symptoms.js",
 "./js/odo.js",
 "./js/dash.js",
 "./js/drive.js",
 "./js/emit.js",
 "./js/vib.js",
 "./js/backnav.js",
 "./js/shell.js",
 "./js/install.js",
 "./js/askflow.js",
 "./js/dashcam.js",
 "./js/handover.js",
 "./js/delivery.js",
 "./js/baseline.js",
 "./js/emergency.js",
 "./js/wshop.js",
 "./js/carreport.js",
 "./js/custcard.js",
 "./js/carnet.js",
 "./js/i18n.js",
 "./js/license-client.js",
 "./js/license-core.js",
 "./js/license-keys.js",
 "./js/license-page.js",
 "./js/license.js",
 "./js/track.js",
 "./js/lock.js",
 "./js/notice.js",
 "./js/transports/ble.js",
 "./js/transports/elm.js",
 "./js/transports/serial.js",
 "./js/transports/sim.js",
  "./js/transports/session.js",
 "./js/transports/port.js",
 "./js/ui-kit.js",
 "./js/views1.js",
 "./js/views2.js",
 "./js/discover.js",
 "./js/clearsnap.js",
 "./js/carview.js",
 "./js/repairsheet.js",
 "./js/quick.js",
 "./js/guide.js",
 "./js/mascot.js",
 "./js/entry.js",
 "./js/pretrip.js",
 "./js/egcauses.js",
 "./js/postclear.js",
 "./js/voice-local.js",
 "./js/push.js",
 "./js/reminders.js",
 "./manifest.json"
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== ASR_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  /* speech model + onnxruntime: served from the permanent cache the user filled with the
     download button, and never copied into the versioned cache */
  if (/\/(models|vendor\/ort)\//.test(new URL(r.url).pathname)) {
    e.respondWith(caches.open(ASR_CACHE).then((c) => c.match(r, { ignoreSearch: true })).then((hit) => hit || fetch(r)));
    return;
  }
  /* a page load goes to the network first, so a phone holding an old copy picks up a new build
     the next time it opens the app; offline it falls back to the cache as before */
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => { if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then((c) => c.put(r, cp)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then((hit) => hit || fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then((c) => c.put(r, cp)); } return res; }).catch(() => {
    if (r.mode !== 'navigate') return Response.error();
    const path = new URL(r.url).pathname; // offline page-load that is not cached: try /name.html, else the app
    const m = /\/([A-Za-z0-9_-]+)\/?$/.exec(path);
    return (m ? caches.match('./' + m[1] + '.html') : Promise.resolve(null)).then((h) => h || caches.match('./index.html'));
  })));
});

/* Web Push. A push with no usable title and body shows nothing: no blank notification. Only a
   «critical» push keeps the screen on; everything else is an ordinary notice the person can swipe. */
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  const title = typeof d.title === 'string' ? d.title.slice(0, 120) : '';
  const body = typeof d.body === 'string' ? d.body.slice(0, 300) : '';
  if (!title && !body) return; /* nothing to say: do not show a blank notification */
  const opts = {
    body: body,
    lang: d.lang === 'en' ? 'en' : 'ar',
    dir: d.lang === 'en' ? 'ltr' : 'rtl',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: typeof d.tag === 'string' ? d.tag : 'sad',
    requireInteraction: d.level === 'critical',
    data: { url: typeof d.url === 'string' && d.url.startsWith('/') ? d.url : '/' }
  };
  e.waitUntil(self.registration.showNotification(title || 'Smart Auto Doctor', opts));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
