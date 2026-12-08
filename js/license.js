/* License manager. Verification lives in js/license-client.js (server mode with Supabase, or local dev keys). */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  SAD.config = SAD.config || { supabase: { url: '', anonKey: '' } };
  const C = () => SAD.licenseClient;
  function deviceId() { return C().deviceId(); }
  const L = (SAD.license = {
    current() { // offline decision on the stored activation (re-checked every launch: expiry, grace, server mode)
      return C().evaluate(SAD.db.license);
    },
    /* Older launch-time path, kept because the licence screen and the app share this object.
       It no longer carries its own rule: it asks the same checkNow, so there is one place that
       decides what a server answer means. Returns true when the key can no longer work here. */
    async refresh() {
      const lic = SAD.db.license; if (!lic || lic.provider !== 'supabase' || !navigator.onLine) return false;
      const r = await L.checkNow();
      return !!(r && r.gone);
    },
    /* ---- when a stop from the panel lands on a phone that is already open ----
       A check runs at start, every time the app comes back to the front, when the phone comes back
       online, and every 5 minutes while the app stays open. One check in flight at a time. A
       network failure never locks anybody out. An answer that means the key is gone (unknown,
       not activated, a broken code) removes it; an answer that means stopped (revoked, expired,
       this device blocked) keeps the key on the phone, locks the app and keeps asking, so the
       panel can put it back with nobody typing the code again. After a failure the wait only ever grows
       (5, 5, 5, 8, 16, 32, 60, 60 minutes), so a phone with no signal is never retried faster than
       the normal interval and never in a loop. */
    _w: { busy: false, fails: 0, timer: null, last: 0, started: false, srv: null },
    async checkNow() {
      const st = L._w;
      if (st.busy) return { busy: true };
      const lic = SAD.db.license;
      if (!lic || lic.provider !== 'supabase') return { offline: true };
      if (!navigator.onLine) { st.fails += 1; st.last = Date.now(); return { offline: true }; }
      st.busy = true;
      try {
        const r = await C().refresh(lic);
        st.last = Date.now();
        if (r.ok) {
          st.fails = 0;
          if (st.srv) { st.srv = null; SAD.audit({ action: 'License check working again', module: 'app', newValue: '-', vehicle: null }); }
          const cur = SAD.db.license;
          let restored = false;
          if (cur && cur.key === lic.key) {
            cur.tier = r.tier; cur.expires = r.expires; cur.checkedAt = r.checkedAt;
            /* the only thing that ever clears a stop: a real ok from the server */
            if (cur.stopped) { restored = true; delete cur.stopped; SAD.audit({ action: 'License restored by server', module: 'app', newValue: cur.key, vehicle: null }); }
            SAD.save();
          }
          /* the notice rides inside the same check_license answer: show it on every check that
             returns one, so opening the license screen to look for a message always finds it */
          if (r.notice && SAD.showNotice) SAD.showNotice(r.notice, lic.key);
          return { ok: true, tier: r.tier, expires: r.expires, restored: restored };
        }
        if (r.offline) { st.fails += 1; return { offline: true }; }
        /* the server answered, and answered wrong: keep everything, back off, and put the status in the
           app's own log once per status so a broken function shows up instead of hiding as "no internet" */
        if (r.serverError) {
          st.fails += 1;
          if (st.srv !== r.status) { st.srv = r.status; SAD.audit({ action: 'License check failed', module: 'app', newValue: 'HTTP ' + r.status, vehicle: null }); }
          return { serverError: true, status: r.status };
        }
        st.fails = 0;
        if (r.notice && SAD.showNotice) SAD.showNotice(r.notice, lic.key);
        /* gone: that key can never work on this phone again, so it leaves */
        if ((C().GONE_REASONS || []).indexOf(r.reason) >= 0) {
          SAD.db.license = null; SAD.save();
          SAD.audit({ action: 'License removed by server', module: 'app', newValue: r.reason, vehicle: null });
          return { ok: false, reason: r.reason, gone: true };
        }
        /* stopped: the key stays on the phone, the app locks, and the same 5-minute check keeps
           asking, so the panel can put it back with nobody typing the code again */
        const was = lic.stopped ? lic.stopped.reason : null;
        lic.stopped = { reason: r.reason, at: was === r.reason ? lic.stopped.at : Date.now() };
        SAD.db.license = lic; SAD.save();
        SAD.audit({ action: 'License stopped by server', module: 'app', newValue: r.reason, vehicle: null });
        return { ok: false, reason: r.reason, stopped: true, fresh: was !== r.reason };
      } finally { st.busy = false; }
    },
    /* The license screen asks for itself instead of waiting for the next tick. */
    async forceRefresh() { return L.checkNow(); },
    watch() {
      const st = L._w;
      if (st.started) return;
      st.started = true;
      const BASE = 5 * 60 * 1000;       /* while the app stays open */
      const MIN_GAP = 30 * 1000;        /* two foregrounds inside half a minute are one check */
      const MAX_BACKOFF = 60 * 60 * 1000;
      const plan = () => {
        clearTimeout(st.timer);
        /* a failure can only stretch the wait, never shorten it below the normal interval */
        const wait = st.fails ? Math.max(BASE, Math.min(MAX_BACKOFF, 60000 * Math.pow(2, Math.min(st.fails - 1, 6)))) : BASE;
        st.timer = setTimeout(() => tick('timer'), wait);
      };
      const tick = async (why) => {
        if (st.busy) { plan(); return; }
        if (why !== 'timer' && Date.now() - st.last < MIN_GAP) { plan(); return; }
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') { plan(); return; }
        const r = await L.checkNow();
        /* one toast when a stop lands or a key leaves, not one on every tick of a stopped phone */
        if (r && r.ok === false && r.reason && (r.gone || r.fresh)) {
          if (SAD.toast) SAD.toast(SAD.T('The key was stopped.', 'الكود اتوقف.'), 'bad');
          if (SAD.render) SAD.render();
        }
        if (r && r.ok === true && r.restored) {
          if (SAD.toast) SAD.toast(SAD.T('The licence is back.', 'الترخيص رجع شغال.'), 'ok');
          if (SAD.render) SAD.render();
        }
        plan();
      };
      L._tick = tick;
      tick('boot');
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick('foreground'); });
      window.addEventListener('pageshow', () => tick('foreground'));
      window.addEventListener('online', () => { st.fails = 0; tick('online'); });
    },
    tier() { return L.current().tier; },
    can(feature) {
      const t = L.tier(); const K = SAD.licenseKeys || {};
      const rule = K.features || { realTransport: ['basic', 'pro', 'advanced'], bidir: ['pro', 'advanced'], unlimitedVehicles: ['pro', 'advanced'], cleanReport: ['basic', 'pro', 'advanced'] };
      return (rule[feature] || []).indexOf(t) >= 0;
    },
    maxVehicles() { const t = L.tier(); const m = (SAD.licenseKeys && SAD.licenseKeys.maxVehicles) || { demo: 2, basic: 5, pro: 9999, advanced: 9999 }; return m[t] || 2; },
    async activate(key) {
      const r = await C().activate(key);
      if (r.ok) {
        SAD.db.license = r.record; SAD.save(); SAD.audit({ action: 'License activated', module: 'app', newValue: r.record.tier, vehicle: null });
        if (r.notice && SAD.showNotice) SAD.showNotice(r.notice, r.record.key);
        return { ok: true, tier: r.record.tier, expires: r.record.expires, key: r.record.key };
      }
      return r;
    },
    deactivate() { SAD.db.license = null; SAD.save(); SAD.audit({ action: 'License removed', module: 'app', vehicle: null }); },
    deviceId
  });
})();
