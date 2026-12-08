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
    /* Online re-check of a server activation. Returns true when the activation was removed (revoked/expired on the server). */
    async refresh() {
      const lic = SAD.db.license; if (!lic || lic.provider !== 'supabase' || !navigator.onLine) return false;
      const ev = C().evaluate(lic);
      if (!ev.needsRecheck) return false;
      const r = await C().refresh(lic);
      if (r.ok) {
        lic.tier = r.tier; lic.expires = r.expires; lic.checkedAt = r.checkedAt; SAD.save();
        if (r.notice && SAD.showNotice) SAD.showNotice(r.notice, lic.key);
        return false;
      }
      if (r.offline) return false;
      SAD.db.license = null; SAD.save(); SAD.audit({ action: 'License removed by server', module: 'app', newValue: r.reason, vehicle: null }); return true;
    },
    /* ---- when a stop from the panel lands on a phone that is already open ----
       A check runs at start, every time the app comes back to the front, when the phone comes back
       online, and every 5 minutes while the app stays open. One check in flight at a time. A
       network failure never locks anybody out: only a real answer from the server (revoked,
       expired, unknown, not activated) removes the key. After a failure the wait only ever grows
       (5, 5, 5, 8, 16, 32, 60, 60 minutes), so a phone with no signal is never retried faster than
       the normal interval and never in a loop. */
    _w: { busy: false, fails: 0, timer: null, last: 0, started: false },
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
          const cur = SAD.db.license;
          if (cur && cur.key === lic.key) { cur.tier = r.tier; cur.expires = r.expires; cur.checkedAt = r.checkedAt; SAD.save(); }
          /* the notice rides inside the same check_license answer: show it on every check that
             returns one, so opening the license screen to look for a message always finds it */
          if (r.notice && SAD.showNotice) SAD.showNotice(r.notice, lic.key);
          return { ok: true, tier: r.tier, expires: r.expires };
        }
        if (r.offline) { st.fails += 1; return { offline: true }; }
        st.fails = 0;
        SAD.db.license = null; SAD.save();
        SAD.audit({ action: 'License removed by server', module: 'app', newValue: r.reason, vehicle: null });
        return { ok: false, reason: r.reason };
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
        if (r && r.ok === false && r.reason) {
          if (SAD.toast) SAD.toast(SAD.T('The key was stopped.', 'الكود اتوقف.'), 'bad');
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
