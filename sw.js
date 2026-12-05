/* Service worker: precache every asset, cache-first for same-origin GETs. Bump VERSION to refresh caches. */
const VERSION = 'sad-v1.0.4';
const ASSETS = [
 "./",
 "./css/app.css",
 "./css/print.css",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/icon-maskable-512.png",
 "./index.html",
 "./js/app-core.js",
 "./js/config.js",
 "./js/core.js",
 "./js/data/cars.js",
 "./js/data/dtc.js",
 "./js/data/pids.js",
 "./js/engine.js",
 "./js/i18n.js",
 "./js/license-core.js",
 "./js/license.js",
 "./js/transports/ble.js",
 "./js/transports/elm.js",
 "./js/transports/serial.js",
 "./js/transports/session.js",
 "./js/transports/sim.js",
 "./js/ui-kit.js",
 "./js/views1.js",
 "./js/views2.js",
 "./manifest.json"
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then((hit) => hit || fetch(r).then((res) => { const cp = res.clone(); caches.open(VERSION).then((c) => c.put(r, cp)); return res; }).catch(() => r.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
