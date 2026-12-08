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
    /* A plan change on the server lands the moment the app asks. The periodic check only runs once
       every recheckHours, so the license screen asks for itself instead of waiting a day. */
    async forceRefresh() {
      const lic = SAD.db.license; if (!lic || lic.provider !== 'supabase' || !navigator.onLine) return { offline: true };
      const r = await C().refresh(lic);
      if (r.ok) {
        lic.tier = r.tier; lic.expires = r.expires; lic.checkedAt = r.checkedAt; SAD.save();
        /* the notice rides inside the same check_license answer: show it here too, not only on the
           scheduled check, so opening the license screen to look for a message always finds it */
        if (r.notice && SAD.showNotice) SAD.showNotice(r.notice, lic.key);
        return { ok: true, tier: r.tier, expires: r.expires };
      }
      if (r.offline) return { offline: true };
      SAD.db.license = null; SAD.save(); SAD.audit({ action: 'License removed by server', module: 'app', newValue: r.reason, vehicle: null }); return { ok: false, reason: r.reason };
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
