/* In-app activity tracking (js/track.js).
   What it records: the app was opened, which screen was opened, which named action ran,
   which feature was used, and which error was hit. Nothing the customer types is ever sent:
   no names, no plates, no VIN, no free text — only fixed names from this file and numbers.

   How it survives a garage with no signal: every event goes into a small queue on the phone
   (localStorage), and the queue is sent in one batch when the phone is online, when the app
   comes back to the front, and on the way out. Each event carries an id, so a batch that is
   sent twice is only counted once on the server (public.track_batch, docs/migration-013).

   Off switch: window.SAD.config.track = false, or no Supabase configured.
   The server decides who may write: the key and the device must be a real, active, bound
   activation — the same rule as check_license. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const TR = (SAD.track = {});
  const QKEY = 'sad.track.q.v1';
  const SKEY = 'sad.track.sid.v1';
  const LKEY = 'sad.track.lim.v1';
  const MAXQ = 400;          // events kept on the phone while offline
  const BATCH = 120;         // events per request
  const GAP = 30 * 60000;    // a gap this long starts a new session
  const VERSION = 1;

  const cfg = () => (SAD.config && SAD.config.supabase) || {};
  const enabled = () => !!(cfg().url && cfg().anonKey) && !(SAD.config && SAD.config.track === false);
  const device = () => (SAD.licenseClient && SAD.licenseClient.deviceId ? SAD.licenseClient.deviceId() : '');

  /* the activation that may write. No key, no tracking: a phone that has not activated
     anything has nothing to attribute the activity to. */
  function active() {
    try {
      const l = SAD.license && SAD.license.current();
      return l && l.active && l.key ? l : null;
    } catch (e) { return null; }
  }

  function platform() {
    try {
      const ua = String(navigator.userAgent || '');
      const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
      const android = /Android/.test(ua);
      const chrome = /Chrome\/|CriOS/.test(ua);
      const firefox = /Firefox\/|FxiOS/.test(ua);
      if (native) return ios ? 'ios-app' : 'android-app';
      if (ios) return 'ios-' + (chrome ? 'chrome' : firefox ? 'firefox' : 'safari');
      if (android) return 'android-' + (chrome ? 'chrome' : firefox ? 'firefox' : 'browser');
      return 'desktop-' + (chrome ? 'chrome' : firefox ? 'firefox' : /Safari/.test(ua) ? 'safari' : 'browser');
    } catch (e) { return 'unknown'; }
  }
  const build = () => String(SAD.build || (SAD.config && SAD.config.build) || '');

  function read(key, dflt) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : dflt; } catch (e) { return dflt; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ }
  }
  const queue = () => { const q = read(QKEY, []); return Array.isArray(q) ? q : []; };
  const saveQueue = (q) => write(QKEY, q.slice(-MAXQ));

  /* a session id: one per app opening, and a new one after a long pause in the background */
  let sid = null;
  let lastAt = 0;
  function newSession() {
    sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try { sessionStorage.setItem(SKEY, sid); } catch (e) { /* silent: session flag only: losing it costs one extra reload guard, nothing else */ }
  }
  function session() {
    if (sid) return sid;
    try { sid = sessionStorage.getItem(SKEY) || null; } catch (e) { /* silent: session flag only: losing it costs one extra reload guard, nothing else */ }
    if (!sid) newSession();
    return sid;
  }

  let counter = 0;
  function cid() {
    counter += 1;
    return Date.now().toString(36) + '-' + counter.toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  /* one event into the queue. Nothing is sent here: sending is flush()'s job. */
  function push(kind, o) {
    if (TR._off || !enabled() || !active()) return;
    const ev = {
      ts: new Date().toISOString(),
      sid: session(),
      cid: cid(),
      kind: kind,
      build: build(),
      platform: platform()
    };
    if (o && o.screen) ev.screen = String(o.screen).slice(0, 60);
    if (o && o.action) ev.action = String(o.action).slice(0, 60);
    if (o && o.detail) ev.detail = o.detail;
    const q = queue();
    q.push(ev);
    saveQueue(q);
    lastAt = Date.now();
    schedule();
  }

  let timer = null;
  function schedule(ms) {
    if (timer) return;
    timer = setTimeout(function () { timer = null; TR.flush(); }, ms || 3000);
  }

  /* ---------- talking to the server ---------- */
  function post(fn, body) {
    const c = cfg();
    const headers = { 'Content-Type': 'application/json', apikey: c.anonKey };
    if (/^eyJ/.test(c.anonKey)) headers.Authorization = 'Bearer ' + c.anonKey;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 12000) : null;
    return fetch(String(c.url).replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: headers, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined
    }).then(function (res) {
      if (!res.ok) return { http: true, status: res.status };
      return res.json().catch(function () { return { http: true, status: res.status }; });
    }).catch(function () { return { net: true }; }).finally(function () { if (t) clearTimeout(t); });
  }

  const DEAD = ['unknown', 'not_activated', 'format', 'revoked', 'expired', 'device_blocked', 'bad_request'];

  /* ---------- limits (حد الاستخدام) ---------- */
  function saveLimits(r) {
    if (!r) return;
    write(LKEY, { max: r.max || {}, used: r.used || {}, day: r.day || '', at: Date.now() });
  }
  TR.limits = function () { return read(LKEY, { max: {}, used: {}, day: '' }); };
  function todayLocal() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  /* how much of a feature is left today. Unknown or negative = no limit. */
  TR.left = function (feature) {
    const L = TR.limits();
    const max = L.max && L.max[feature] != null ? Number(L.max[feature]) : -1;
    const used = (L.day === todayLocal() && L.used && L.used[feature]) ? Number(L.used[feature]) : 0;
    if (max < 0) return { max: -1, used: used, left: Infinity, ok: true };
    return { max: max, used: used, left: Math.max(0, max - used), ok: used < max };
  };
  /* a feature was used: count it locally at once, then tell the server with the next flush */
  TR.use = function (feature, n) {
    if (!feature) return;
    push('usage', { detail: { feature: String(feature).slice(0, 40), n: Math.max(1, Number(n) || 1) } });
    const L = TR.limits();
    if (L.day !== todayLocal()) { L.day = todayLocal(); L.used = {}; }
    L.used = L.used || {};
    L.used[feature] = (Number(L.used[feature]) || 0) + Math.max(1, Number(n) || 1);
    write(LKEY, L);
  };

  /* ---------- public calls used by the app ---------- */
  TR.screen = function (route) {
    if (!route || route === 'notfound') return;
    push('screen', { screen: route });
  };
  TR.action = function (name, detail) { push('action', { action: name, detail: detail || null }); };
  TR.error = function (name, detail) { push('error', { action: name, detail: detail || null }); };

  TR.flush = function () {
    if (!enabled() || !navigator.onLine) return Promise.resolve(false);
    const l = active();
    if (!l) return Promise.resolve(false);
    const q = queue();
    if (!q.length) return Promise.resolve(false);
    if (TR._busy) return Promise.resolve(false);
    TR._busy = true;
    const batch = q.slice(0, BATCH);
    return post('track_batch', { p_key: l.key, p_device: device(), p_events: batch })
      .then(function (r) {
        if (r && r.ok) {
          const sent = {};
          batch.forEach(function (b) { sent[b.cid] = 1; });
          saveQueue(queue().filter(function (x) { return !sent[x.cid]; }));
          saveLimits(r);
          return true;
        }
        if (r && r.http && r.status === 404) {
          /* the tracking function is not in the database yet (migration-013 not run):
             stop collecting on this phone instead of growing a queue nobody can read */
          saveQueue([]); TR._off = true; return false;
        }
        if (r && r.reason && DEAD.indexOf(r.reason) >= 0) { saveQueue([]); return false; }
        return false;
      })
      .catch(function () { return false; })
      .finally(function () {
        TR._busy = false;
        if (queue().length) schedule(10000);
      });
  };

  /* ask the server for the limits without sending anything (a quick refresh at start) */
  TR.refreshLimits = function () {
    if (!enabled() || !navigator.onLine) return Promise.resolve(false);
    const l = active();
    if (!l) return Promise.resolve(false);
    return post('usage_status', { p_key: l.key, p_device: device() }).then(function (r) {
      if (r && r.ok) { saveLimits(r); return true; }
      return false;
    }).catch(function () { return false; });
  };

  TR.init = function () {
    if (!enabled()) return;
    const l = active();
    if (!l) return;
    if (TR._on) return;
    TR._on = true;
    session();
    push('open', null);
    TR.refreshLimits();
    schedule(1200);
    window.addEventListener('online', function () { TR.flush(); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        if (lastAt && Date.now() - lastAt > GAP) { newSession(); push('open', { detail: { resumed: true } }); }
        TR.flush();
      } else {
        TR.flush();
      }
    });
    window.addEventListener('pagehide', function () { TR.flush(); });
    /* every report in the app prints through the browser: one place catches them all */
    window.addEventListener('beforeprint', function () { TR.action('report_print'); TR.use('report'); });
    setInterval(function () { TR.flush(); }, 5 * 60 * 1000);
  };

  TR.on = enabled;
  TR.version = VERSION;
})();
