/* License key core (UMD: browser + Node). Format SAD-XXXX-XXXX-XXXX.
   12 chars from a 32-symbol alphabet: [tier][expiry 2][random 5] + 4 checksum chars.
   tier: B basic, P pro, A advanced. expiry: months since 2026-01 (00 = no expiry).
   SECURITY: the checksum salt is in this file, which ships to every browser. This only stops typos and casual sharing.
   The salt now lives in js/license-keys.js. It is NOT secure against a determined attacker. Real enforcement needs a server (see docs/supabase.sql). */
(function (root) {
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0, 1
  const DEFAULT_SALT = 'sad-demo-salt-change-me';
  const keysCfg = () => (root.SAD && root.SAD.licenseKeys) || {}; // js/license-keys.js (optional, falls back to defaults)
  const salt = () => keysCfg().salt || DEFAULT_SALT;
  const TIERS = { B: 'basic', P: 'pro', A: 'advanced' };
  function hash(str) { // FNV-1a 32-bit, twice with different offsets
    let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x9e3779b9;
    for (let i = 0; i < str.length; i++) { h1 ^= str.charCodeAt(i); h1 = Math.imul(h1, 16777619) >>> 0; h2 = Math.imul(h2 ^ str.charCodeAt(i), 2246822519) >>> 0; h2 ^= h2 >>> 13; }
    return ((h1 ^ h2) >>> 0);
  }
  function check4(payload) { let h = hash(salt() + payload), s = ''; for (let i = 0; i < 4; i++) { s += ALPHA[h & 31]; h = h >>> 5; } return s; }
  function monthsSince(date) { return (date.getFullYear() - 2026) * 12 + date.getMonth(); }
  function generate(tier, expiryMonths, rnd) {
    rnd = rnd || Math.random; tier = (tier || 'B').toUpperCase(); if (!TIERS[tier]) throw new Error('bad tier');
    let exp = 0; if (expiryMonths) exp = Math.min(1023, monthsSince(new Date()) + Number(expiryMonths) + 1);
    let p = tier + ALPHA[(exp >> 5) & 31] + ALPHA[exp & 31]; for (let i = 0; i < 5; i++) p += ALPHA[Math.floor(rnd() * 32)];
    const k = p + check4(p); return 'SAD-' + k.slice(0, 4) + '-' + k.slice(4, 8) + '-' + k.slice(8, 12);
  }
  function validate(key) {
    const k = String(key || '').toUpperCase().replace(/\s+/g, '');
    const m = /^SAD-([A-Z0-9]{4})-([A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(k);
    if (!m) return { ok: false, reason: 'format' };
    const cfg = keysCfg();
    if ((cfg.revoked || []).map((x) => String(x).toUpperCase()).indexOf(k) >= 0) return { ok: false, reason: 'revoked' };
    const fixed = cfg.fixedKeys && Object.keys(cfg.fixedKeys).filter((x) => x.toUpperCase() === k)[0];
    if (fixed) { // hand-written key from license-keys.js
      const f = cfg.fixedKeys[fixed]; const tier = String(f.tier || '').toLowerCase();
      if (['basic', 'pro', 'advanced'].indexOf(tier) < 0) return { ok: false, reason: 'tier' };
      let expires = null;
      if (f.expires) { const d = new Date(f.expires + 'T23:59:59'); expires = d.getTime(); if (isNaN(expires)) return { ok: false, reason: 'format' }; if (Date.now() > expires) return { ok: false, reason: 'expired', tier, expires }; }
      return { ok: true, tier, expires, key: k };
    }
    const raw = m[1] + m[2] + m[3];
    for (const ch of raw) if (ALPHA.indexOf(ch) < 0) return { ok: false, reason: 'format' };
    const payload = raw.slice(0, 8);
    if (check4(payload) !== raw.slice(8)) return { ok: false, reason: 'checksum' };
    const tier = TIERS[raw[0]]; if (!tier) return { ok: false, reason: 'tier' };
    const exp = (ALPHA.indexOf(raw[1]) << 5) | ALPHA.indexOf(raw[2]);
    let expires = null;
    if (exp) { const m0 = exp - 1; expires = new Date(2026 + Math.floor(m0 / 12), m0 % 12 + 1, 0, 23, 59, 59).getTime(); if (Date.now() > expires) return { ok: false, reason: 'expired', tier, expires }; }
    return { ok: true, tier, expires, key: k };
  }
  const api = { generate, validate, TIERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SAD = root.SAD || {}; root.SAD.licenseCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
