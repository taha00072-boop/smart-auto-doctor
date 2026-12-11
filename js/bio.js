/* Check-in confirmed by the phone itself: the phone's own fingerprint, face or lock-screen prompt
   (WebAuthn, platform authenticator). Nothing leaves the phone. The public key made at enrolment is
   kept with the person, and every answer is checked here against it before a check-in is written.
   Honest limit: the phone accepts any fingerprint or face enrolled in its own settings, so this
   proves the phone's lock was passed on this phone, not which person passed it. */
(function () {
  'use strict';
  const SAD = window.SAD;
  const enc = (s) => new TextEncoder().encode(s);
  const b64 = (buf) => { let s = ''; new Uint8Array(buf).forEach((c) => { s += String.fromCharCode(c); }); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const b64u = (buf) => b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (s) => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
  const rpId = () => location.hostname;

  const supported = () => !!(window.isSecureContext && window.PublicKeyCredential && navigator.credentials && crypto.subtle);
  async function available() {
    if (!supported()) return false;
    try { return !!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
  }

  async function enroll(emp) {
    if (!(await available())) return { ok: false, reason: 'unsupported' };
    try {
      const cred = await navigator.credentials.create({ publicKey: {
        rp: { name: 'Smart Auto Doctor', id: rpId() },
        user: { id: enc(emp.id), name: emp.name, displayName: emp.name },
        challenge: rand(32),
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60000, attestation: 'none'
      } });
      const pk = cred.response.getPublicKey && cred.response.getPublicKey();
      if (!pk) return { ok: false, reason: 'nokey' };
      emp.bio = { id: b64u(cred.rawId), key: b64(pk), rp: rpId(), at: Date.now() };
      SAD.save();
      return { ok: true };
    } catch (e) { return { ok: false, reason: e && e.name === 'NotAllowedError' ? 'cancel' : 'error' }; }
  }

  /* DER ECDSA signature to the raw r||s form WebCrypto wants */
  function derToRaw(der) {
    const d = new Uint8Array(der); let i = 2;
    if (d[1] & 0x80) i = 2 + (d[1] & 0x7f);
    const part = () => { i++; let len = d[i++]; let v = d.slice(i, i + len); i += len; while (v.length > 32 && v[0] === 0) v = v.slice(1); const o = new Uint8Array(32); o.set(v, 32 - v.length); return o; };
    const r = part(), s = part(); const out = new Uint8Array(64); out.set(r, 0); out.set(s, 32); return out;
  }

  async function verify(emp) {
    const b = emp && emp.bio; if (!b) return { ok: true, skipped: true };
    if (!(await available())) return { ok: false, reason: 'unsupported' };
    try {
      const challenge = rand(32);
      const a = await navigator.credentials.get({ publicKey: {
        challenge, rpId: b.rp || rpId(), userVerification: 'required', timeout: 60000,
        allowCredentials: [{ type: 'public-key', id: unb64u(b.id), transports: ['internal'] }]
      } });
      const cd = JSON.parse(new TextDecoder().decode(a.response.clientDataJSON));
      if (cd.type !== 'webauthn.get' || cd.challenge !== b64u(challenge) || cd.origin !== location.origin) return { ok: false, reason: 'mismatch' };
      const ad = new Uint8Array(a.response.authenticatorData);
      const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', enc(b.rp || rpId())));
      for (let i = 0; i < 32; i++) if (ad[i] !== rpHash[i]) return { ok: false, reason: 'mismatch' };
      if (!(ad[32] & 0x01) || !(ad[32] & 0x04)) return { ok: false, reason: 'noverify' };
      const cdHash = new Uint8Array(await crypto.subtle.digest('SHA-256', a.response.clientDataJSON));
      const data = new Uint8Array(ad.length + 32); data.set(ad, 0); data.set(cdHash, ad.length);
      const key = await crypto.subtle.importKey('spki', unb64(b.key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      const good = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(a.response.signature), data);
      return good ? { ok: true } : { ok: false, reason: 'badsig' };
    } catch (e) { return { ok: false, reason: e && e.name === 'NotAllowedError' ? 'cancel' : 'error' }; }
  }

  SAD.bio = { supported: supported, available: available, enroll: enroll, verify: verify };
})();
