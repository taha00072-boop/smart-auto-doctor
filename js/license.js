/* License manager with swappable verification provider (local now, Supabase later). */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  SAD.config = SAD.config || { supabase: { url: '', anonKey: '' } };
  function deviceId() { let d = localStorage.getItem('sad.device'); if (!d) { d = 'dev-' + SAD.uid(); localStorage.setItem('sad.device', d); } return d; }
  const providers = {
    local: { name: 'local', async verify(key) { return SAD.licenseCore.validate(key); } },
    /* Supabase provider: only used when SAD.config.supabase.url and anonKey are set (js/config.js). See docs/supabase.sql. */
    supabase: {
      name: 'supabase',
      async verify(key) {
        const local = SAD.licenseCore.validate(key); if (!local.ok) return local; // cheap offline checksum first
        const c = SAD.config.supabase;
        const r = await fetch(c.url.replace(/\/$/, '') + '/rest/v1/rpc/verify_license', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey }, body: JSON.stringify({ p_key: local.key, p_device: deviceId() }) });
        if (!r.ok) return { ok: false, reason: 'server' };
        const j = await r.json(); // expected: { ok:boolean, tier:text, expires:timestamptz|null, reason:text|null }
        return j && j.ok ? { ok: true, tier: j.tier || local.tier, expires: j.expires ? Date.parse(j.expires) : local.expires, key: local.key } : { ok: false, reason: (j && j.reason) || 'revoked' };
      }
    }
  };
  const L = (SAD.license = {
    provider() { const c = SAD.config.supabase; return c && c.url && c.anonKey ? providers.supabase : providers.local; },
    current() {
      const l = SAD.db.license; if (!l) return { active: false, tier: 'demo' };
      const v = SAD.licenseCore.validate(l.key); // re-check offline each launch (expiry)
      return v.ok ? { active: true, tier: v.tier, expires: v.expires, key: v.key } : { active: false, tier: 'demo', reason: v.reason };
    },
    tier() { return L.current().tier; },
    can(feature) {
      const t = L.tier(); const K = SAD.licenseKeys || {};
      const rule = K.features || { realTransport: ['basic', 'pro', 'advanced'], bidir: ['pro', 'advanced'], unlimitedVehicles: ['pro', 'advanced'], cleanReport: ['basic', 'pro', 'advanced'] };
      return (rule[feature] || []).indexOf(t) >= 0;
    },
    maxVehicles() { const t = L.tier(); const m = (SAD.licenseKeys && SAD.licenseKeys.maxVehicles) || { demo: 2, basic: 5, pro: 9999, advanced: 9999 }; return m[t] || 2; },
    async activate(key) {
      const r = await L.provider().verify(key);
      if (r.ok) { SAD.db.license = { key: r.key, tier: r.tier, activatedAt: Date.now(), device: deviceId(), provider: L.provider().name }; SAD.save(); SAD.audit({ action: 'License activated', module: 'app', newValue: r.tier, vehicle: null }); }
      return r;
    },
    deactivate() { SAD.db.license = null; SAD.save(); SAD.audit({ action: 'License removed', module: 'app', vehicle: null }); },
    deviceId
  });
})();
