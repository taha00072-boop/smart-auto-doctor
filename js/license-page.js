/* Standalone license page logic (license.html). Shares js/license-core.js and js/license-keys.js with the app.
   Reads and writes the same local storage entry as the app ('sad.db.v1' -> license), so activating here activates the app.
   Works offline. If Supabase is configured in js/config.js it also asks the server, exactly like the app does. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const DB_KEY = 'sad.db.v1', LANG_KEY = 'sad.lang', DEV_KEY = 'sad.device';
  const $ = (s) => document.querySelector(s);
  let lang = 'ar'; try { const l = localStorage.getItem(LANG_KEY); if (l === 'en' || l === 'ar') lang = l; } catch (e) {}
  const T = (en, ar) => (lang === 'ar' ? ar : en);
  let message = null; // { ok:boolean, text:string }

  function readDb() { try { const raw = localStorage.getItem(DB_KEY); return raw ? JSON.parse(raw) : {}; } catch (e) { return {}; } }
  function writeDb(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function deviceId() { let d = localStorage.getItem(DEV_KEY); if (!d) { d = 'dev-' + uid(); localStorage.setItem(DEV_KEY, d); } return d; }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'medium' }); } catch (e) { return new Date(ts).toISOString().slice(0, 10); } }
  function audit(db, action, newValue) {
    db.audit = db.audit || [];
    db.audit.push({ id: uid(), ts: Date.now(), user: (db.settings && db.settings.technician) || 'local-user', vehicleId: null, vehicle: '-', module: 'license-page', action, oldValue: '-', newValue: newValue || '-', transport: '-', result: 'ok' });
    if (db.audit.length > 2000) db.audit.splice(0, db.audit.length - 2000);
  }
  function current() { // re-validate the stored key every time (so expiry is respected)
    const l = readDb().license; if (!l || !l.key) return { active: false };
    const v = SAD.licenseCore.validate(l.key);
    return v.ok ? { active: true, tier: v.tier, expires: v.expires, key: v.key, device: l.device, provider: l.provider } : { active: false, rejected: v.reason };
  }
  async function verify(key) {
    const local = SAD.licenseCore.validate(key); if (!local.ok) return { r: local, provider: 'local' };
    const c = SAD.config && SAD.config.supabase;
    if (!(c && c.url && c.anonKey)) return { r: local, provider: 'local' };
    try {
      const res = await fetch(c.url.replace(/\/$/, '') + '/rest/v1/rpc/verify_license', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey }, body: JSON.stringify({ p_key: local.key, p_device: deviceId() }) });
      if (!res.ok) return { r: { ok: false, reason: 'server' }, provider: 'supabase' };
      const j = await res.json();
      return { r: j && j.ok ? { ok: true, tier: j.tier || local.tier, expires: j.expires ? Date.parse(j.expires) : local.expires, key: local.key } : { ok: false, reason: (j && j.reason) || 'revoked' }, provider: 'supabase' };
    } catch (e) { return { r: { ok: false, reason: 'server' }, provider: 'supabase' }; }
  }
  function reasonText(r) {
    return ({
      format: T('wrong format. It looks like SAD-XXXX-XXXX-XXXX', 'صيغة خاطئة. الشكل الصحيح SAD-XXXX-XXXX-XXXX'),
      checksum: T('checksum mismatch (typo?)', 'الـchecksum غير مطابق (خطأ كتابة؟)'),
      expired: T('this key has expired', 'الكود منتهي'),
      server: T('could not reach the license server (check the internet)', 'تعذر الوصول لسيرفر التراخيص (تأكد من الإنترنت)'),
      revoked: T('this key was revoked', 'الكود ملغي'),
      tier: T('unknown tier', 'مستوى غير معروف')
    })[r] || r;
  }
  function el(tag, attrs, kids) {
    const e = document.createElement(tag);
    Object.keys(attrs || {}).forEach((k) => { if (k === 'text') e.textContent = attrs[k]; else if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach((c) => e.appendChild(c)); return e;
  }
  function row(dl, k, v) { dl.appendChild(el('dt', { text: k })); dl.appendChild(el('dd', { text: v })); }

  function render() {
    const d = document.documentElement; d.lang = lang; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = 'Smart Auto Doctor - ' + T('License', 'الترخيص');
    $('#lang-btn').textContent = lang === 'ar' ? 'EN' : 'عربي';
    const root = $('#lp'); root.textContent = '';
    root.appendChild(el('h1', { text: T('License / activation', 'الترخيص / التفعيل') }));
    const cur = current();
    const card = el('section', { class: 'card' + (cur.active ? ' good' : '') });
    if (cur.active) {
      card.appendChild(el('h3', { text: '✔ ' + T('Activated', 'مفعّل') }));
      const tier = el('p'); tier.appendChild(el('span', { class: 'tier', text: cur.tier.toUpperCase() })); card.appendChild(tier);
      const dl = el('dl', { class: 'kv' });
      row(dl, T('Key', 'الكود'), cur.key);
      row(dl, T('Expires', 'ينتهي'), cur.expires ? fmtDate(cur.expires) : T('never', 'لا ينتهي'));
      row(dl, T('Verified by', 'التحقق'), cur.provider || 'local');
      card.appendChild(dl);
      const acts = el('div', { class: 'actions' });
      acts.appendChild(el('a', { class: 'btn primary', href: 'index.html#/home', id: 'open-app', text: T('Open the app', 'افتح التطبيق') }));
      const rm = el('button', { class: 'btn danger', type: 'button', id: 'remove', text: T('Remove license from this device', 'إزالة الترخيص من الجهاز') });
      rm.addEventListener('click', () => { const db = readDb(); db.license = null; audit(db, 'License removed'); writeDb(db); message = null; render(); });
      acts.appendChild(rm); card.appendChild(acts);
    } else {
      card.appendChild(el('h3', { text: T('Not activated (demo level)', 'غير مفعّل (مستوى تجريبي)') }));
      if (cur.rejected) card.appendChild(el('p', { class: 'note bad', text: T('The stored key was rejected: ', 'الكود المخزّن مرفوض: ') + reasonText(cur.rejected) }));
      const form = el('form', { id: 'actf', autocomplete: 'off' });
      form.appendChild(el('label', { for: 'key', text: T('Activation key', 'كود التفعيل') }));
      form.appendChild(el('input', { id: 'key', class: 'key', placeholder: 'SAD-XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', required: 'required' }));
      const acts = el('div', { class: 'actions' });
      acts.appendChild(el('button', { class: 'btn primary', type: 'submit', id: 'go', text: T('Activate', 'تفعيل') }));
      form.appendChild(acts);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault(); const btn = $('#go'); btn.disabled = true;
        const key = $('#key').value;
        const { r, provider } = await verify(key);
        if (r.ok) {
          const db = readDb();
          db.license = { key: r.key, tier: r.tier, activatedAt: Date.now(), device: deviceId(), provider };
          audit(db, 'License activated', r.tier); writeDb(db);
          message = { ok: true, text: T('Activated. Tier: ', 'تم التفعيل. المستوى: ') + r.tier.toUpperCase() };
        } else message = { ok: false, text: T('Invalid key: ', 'كود غير صالح: ') + reasonText(r.reason) };
        render();
      });
      card.appendChild(form);
    }
    if (message) card.appendChild(el('p', { id: 'msg', class: message.ok ? 'ok' : 'err', role: 'status', text: message.text }));
    root.appendChild(card);
    const K = SAD.licenseKeys || {};
    if (K.support && K.support.text) {
      const p = el('p', { class: 'muted' }); if (K.support.url) p.appendChild(el('a', { href: K.support.url, text: K.support.text })); else p.textContent = K.support.text;
      root.appendChild(p);
    }
    root.appendChild(el('p', { class: 'muted', text: T('This page works offline. Activating here also activates the app on this device and browser.', 'الصفحة تعمل بدون إنترنت. التفعيل هنا يفعّل التطبيق على نفس الجهاز والمتصفح.') }));
    root.appendChild(el('p', { class: 'muted', text: T('Keys are checked locally with a checksum. This stops typos and casual sharing, not a determined attacker.', 'الأكواد تُفحص محلياً بـchecksum. هذا يمنع الأخطاء والمشاركة العابرة، ولا يمنع مخترقاً مصراً.') }));
    if (!cur.active) { const k = $('#key'); if (k && !message) k.focus(); }
  }
  $('#lang-btn').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem(LANG_KEY, lang); } catch (e) {} render(); });
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
})();
