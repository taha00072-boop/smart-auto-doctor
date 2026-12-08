/* License client, shared by the app (js/license.js) and license.html (js/license-page.js).
   Server mode (js/config.js has a Supabase url + anonKey): keys are checked ONLY by the server functions
   activate_license / check_license (docs/supabase.sql). The local checksum is not trusted any more,
   except for the dev test key on localhost (see allowLocalKeys in js/license-keys.js).
   Local mode (no Supabase configured): the old offline checksum check, for development only.
   Offline story: a server-confirmed activation is cached with its expiry. It is re-checked at most every
   recheckHours when online, and keeps working offline for graceDays since the last good check. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const cfg = () => (SAD.config && SAD.config.supabase) || {};
  const keys = () => SAD.licenseKeys || {};
  const S = () => Object.assign({ graceDays: 30, recheckHours: 24, allowLocalKeys: 'localhost-only' }, keys().server || {});
  const DAY = 86400000, HOUR = 3600000;
  const C = (SAD.licenseClient = {});

  C.serverConfigured = () => !!(cfg().url && cfg().anonKey);
  C.localAllowed = function () {
    if (!C.serverConfigured()) return true;
    const m = S().allowLocalKeys;
    if (m === 'always') return true;
    if (m === 'never') return false;
    return ['localhost', '127.0.0.1', '[::1]'].indexOf(location.hostname) >= 0;
  };
  /* The installed app carries an id that survives clearing the app data and reinstalling:
     Settings.Secure.ANDROID_ID through the native DeviceInfo plugin, hashed on the phone. A browser
     keeps the stored random id. The id is read once at startup and kept in memory, so every call
     below stays synchronous. */
  let nativeId = null;
  (function () {
    try {
      const cap = window.Capacitor;
      if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
      const p = cap.Plugins && cap.Plugins.DeviceInfo;
      if (!p) return;
      p.get().then(function (r) {
        if (r && typeof r.id === 'string' && r.id.length >= 8 && r.id.length <= 100) nativeId = r.id;
      }).catch(function () {});
    } catch (e) {}
  })();
  C.nativeDeviceId = function () { return nativeId; };

  C.deviceId = function () {
    /* an activation the server already bound keeps the id it was bound with, so an update never
       makes a working phone look like a second device */
    let lic = null; try { lic = (SAD.db && SAD.db.license) || null; } catch (e) {}
    if (lic && lic.provider === 'supabase' && lic.device) return lic.device;
    if (nativeId) return nativeId;
    let d = null; try { d = localStorage.getItem('sad.device'); } catch (e) {}
    if (!d) { d = 'dev-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9); try { localStorage.setItem('sad.device', d); } catch (e) {} }
    return d;
  };

  /* The notice panel hands a notice out once. After it is shown, the next ordinary license check carries
     p_seen_notice: 1 in the same request body, so the panel knows it landed. Nothing new is sent and nothing
     new is asked: the field rides on the check that already happens. A server that does not know the field
     answers with an error, and the call is retried without it, so the license keeps working either way. */
  const SEEN_KEY = 'sad.notice.pending';
  const pendingSeen = () => { try { return localStorage.getItem(SEEN_KEY) ? 1 : 0; } catch (e) { return 0; } };
  const clearSeen = () => { try { localStorage.removeItem(SEEN_KEY); } catch (e) {} };

  /* One RPC call. Returns the parsed JSON ({ok:..., reason:...}) or { net: true } when the server could not be reached
     or answered with an error (project paused, offline, misconfigured). */
  C.rpc = async function (fn, key) {
    const c = cfg();
    const headers = { 'Content-Type': 'application/json', apikey: c.anonKey };
    if (/^eyJ/.test(c.anonKey)) headers.Authorization = 'Bearer ' + c.anonKey; // legacy JWT keys; new sb_publishable_ keys use apikey only
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 10000) : null;
    const base = { p_key: key, p_device: C.deviceId() };
    const seen = pendingSeen();
    const send = (body) => fetch(c.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined });
    try {
      let res = await send(seen ? Object.assign({ p_seen_notice: 1 }, base) : base);
      if (!res.ok && seen) res = await send(base); // the server does not take the field: same call, exactly as before
      /* The status is kept, not thrown away: a function that crashed and a phone with no signal are
         different things, and treating them the same hid a broken server behind "no internet". */
      if (!res.ok) return { http: true, status: res.status };
      if (seen) clearSeen();
      const j = await res.json().catch(() => null);
      return j && typeof j === 'object' && 'ok' in j ? j : { http: true, status: res.status };
    } catch (e) { return { net: true }; } finally { if (timer) clearTimeout(timer); }
  };

  /* Activate a typed key. Returns { ok:true, record } or { ok:false, reason }. */
  C.activate = async function (key) {
    const now = Date.now();
    if (C.serverConfigured()) {
      const r = await C.rpc('activate_license', key);
      if (r.net) return { ok: false, reason: 'server' };
      if (r.http) return { ok: false, reason: 'server_error', status: r.status };
      if (r.ok) return { ok: true, record: { key: r.key, tier: r.tier, expires: r.expires ? Date.parse(r.expires) : null, activatedAt: now, checkedAt: now, device: C.deviceId(), provider: 'supabase', notice: r.notice || null } };
      if (r.reason === 'unknown' && C.localAllowed()) { // dev only: the local test keys
        const v = SAD.licenseCore.validate(key);
        if (v.ok) return { ok: true, record: { key: v.key, tier: v.tier, expires: v.expires, activatedAt: now, device: C.deviceId(), provider: 'local' } };
      }
      return { ok: false, reason: r.reason };
    }
    const v = SAD.licenseCore.validate(key);
    return v.ok ? { ok: true, record: { key: v.key, tier: v.tier, expires: v.expires, activatedAt: now, device: C.deviceId(), provider: 'local' } } : { ok: false, reason: v.reason };
  };

  /* Offline decision about a stored record (no network). */
  /* What a definitive answer from the server means for the key that is on the phone.
     A stop keeps the key: the panel can undo it, and the next ok puts the app back with nobody
     typing the code again. Gone means that key can never work again, so keeping it only
     confuses the customer. Anything not listed here is not an answer at all (see refresh). */
  C.STOP_REASONS = ['revoked', 'expired', 'device_blocked'];
  C.GONE_REASONS = ['unknown', 'not_activated', 'format'];

  C.evaluate = function (lic, now) {
    now = now || Date.now();
    if (!lic || !lic.key) return { active: false, tier: 'demo' };
    /* A stopped licence is locked whatever its dates say. This runs before the expiry, grace and
       age branches below, and only a fresh ok from the server clears the flag (js/license.js). */
    if (lic.stopped) return { active: false, tier: 'demo', reason: lic.stopped.reason, stopped: true };
    if (lic.provider === 'supabase') {
      if (lic.expires && now > lic.expires) return { active: false, tier: 'demo', reason: 'expired' };
      const age = now - (lic.checkedAt || 0);
      if (age > S().graceDays * DAY) return { active: false, tier: 'demo', reason: 'grace', needsRecheck: true };
      return { active: true, tier: lic.tier, expires: lic.expires || null, key: lic.key, provider: 'supabase', checkedAt: lic.checkedAt, needsRecheck: age > S().recheckHours * HOUR };
    }
    if (!C.localAllowed()) return { active: false, tier: 'demo', reason: 'server_required' };
    const v = SAD.licenseCore.validate(lic.key);
    return v.ok ? { active: true, tier: v.tier, expires: v.expires, key: v.key, provider: 'local' } : { active: false, tier: 'demo', reason: v.reason };
  };

  /* Re-check a stored server record. { ok:true, tier, expires, checkedAt } | { ok:false, reason } (definitive)
     | { offline:true } (no signal, fetch never landed) | { serverError:true, status } (the server answered with an error).
     The last two both keep the key and the licence; they differ only in what the customer is told and in the log. */
  C.refresh = async function (lic) {
    if (!lic || lic.provider !== 'supabase' || !C.serverConfigured()) return { offline: true };
    const r = await C.rpc('check_license', lic.key);
    if (r.net) return { offline: true };
    if (r.http) return { serverError: true, status: r.status };
    if (r.ok) return { ok: true, tier: r.tier, expires: r.expires ? Date.parse(r.expires) : null, checkedAt: Date.now(), notice: r.notice || null };
    /* a notice still reaches a stopped phone: it rides on the answer, not on the ok */
    const notice = r.notice || null;
    if (C.STOP_REASONS.indexOf(r.reason) >= 0 || C.GONE_REASONS.indexOf(r.reason) >= 0) return { ok: false, reason: r.reason, notice: notice };
    return { offline: true }; // rate_limited, bad_request, anything else: do not punish the user
  };

  C.reasonText = function (reason, T) {
    const m = {
      format: T('the key looks wrong. It should look like SAD-XXXX-XXXX-XXXX.', 'الكود شكله مش صح. المفروض زي SAD-XXXX-XXXX-XXXX.'),
      checksum: T('the key is typed wrong. Check it and try again.', 'الكود مكتوب غلط. راجعه وجرّب تاني.'),
      unknown: T('key not found. Check the key.', 'الكود غير موجود. راجع الكود.'),
      expired: T('this key has expired', 'الكود منتهي'),
      revoked: T('this key was revoked', 'الكود ملغي'),
      device_blocked: T('this copy was stopped', 'النسخة دي متوقفة'),
      device_limit: T('this key is already used on another device. If this is the same phone after clearing the app data, send us the device id above and we will free it.', 'الكود مستخدم بالفعل على جهاز آخر. لو ده نفس الموبايل بعد ما مسحت بيانات التطبيق، ابعتلنا معرف الجهاز اللي فوق وهنفكّه.'),
      not_activated: T('this key is not activated on this device', 'الكود غير مفعّل على هذا الجهاز'),
      rate_limited: T('too many wrong attempts. Try again in a few minutes.', 'محاولات خاطئة كثيرة. جرّب بعد دقائق.'),
      server: T('I could not confirm the key. Check the internet and try again.', 'مش قادر أتأكد من الكود. اتأكد من النت وجرّب تاني.'),
      server_error: T('the workshop is not answering right now. Try again in a while.', 'الورشة مش بترد صح دلوقتي. جرّب تاني بعد شوية.'),
      bad_request: T('something went wrong with the key. Try again or contact the seller.', 'حصلت مشكلة في الكود. جرّب تاني أو كلّم البائع.'),
      tier: T('something went wrong with the key. Try again or contact the seller.', 'حصلت مشكلة في الكود. جرّب تاني أو كلّم البائع.'),
      grace: T('open the internet once so we can confirm the key', 'افتح النت مرة واحدة عشان نتأكد من الكود'),
      server_required: T('activate again with a key from the seller.', 'فعّل من جديد بكود من البائع.')
    };
    return m[reason] || reason;
  };
})();
