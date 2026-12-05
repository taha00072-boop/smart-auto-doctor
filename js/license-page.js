/* Standalone license page logic (license.html). Shares js/license-core.js, js/license-keys.js and js/license-client.js with the app.
   Reads and writes the same local storage entry as the app ('sad.db.v1' -> license), so activating here activates the app.
   Server mode (Supabase in js/config.js): the key is verified by the server. The result is cached with its expiry, so the page
   and the app keep working offline. */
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
  const CL = () => SAD.licenseClient;
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'medium' }); } catch (e) { return new Date(ts).toISOString().slice(0, 10); } }
  function audit(db, action, newValue) {
    db.audit = db.audit || [];
    db.audit.push({ id: uid(), ts: Date.now(), user: (db.settings && db.settings.technician) || 'local-user', vehicleId: null, vehicle: '-', module: 'license-page', action, oldValue: '-', newValue: newValue || '-', transport: '-', result: 'ok' });
    if (db.audit.length > 2000) db.audit.splice(0, db.audit.length - 2000);
  }
  function current() { return CL().evaluate(readDb().license); } // offline decision, re-checked on every load
  const reasonText = (r) => CL().reasonText(r, T);
  async function recheck() { // online re-check of a server activation (daily, or when the grace period ran out)
    const db = readDb(); const lic = db.license;
    if (!lic || lic.provider !== 'supabase' || !navigator.onLine) return;
    const ev = CL().evaluate(lic); if (!ev.needsRecheck) return;
    const r = await CL().refresh(lic);
    if (r.offline) return;
    const db2 = readDb();
    if (r.ok) { db2.license = Object.assign({}, db2.license, { tier: r.tier, expires: r.expires, checkedAt: r.checkedAt }); }
    else { db2.license = null; audit(db2, 'License removed by server', r.reason); message = { ok: false, text: T('The server removed this license: ', 'السيرفر ألغى هذا الترخيص: ') + reasonText(r.reason) }; }
    writeDb(db2); render();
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
      row(dl, T('Verified by', 'التحقق'), cur.provider === 'supabase' ? T('server', 'السيرفر') + (cur.checkedAt ? ' (' + fmtDate(cur.checkedAt) + ')' : '') : T('local (development only)', 'محلي (للتطوير فقط)'));
      card.appendChild(dl);
      const acts = el('div', { class: 'actions' });
      acts.appendChild(el('a', { class: 'btn primary', href: 'index.html#/home', id: 'open-app', text: T('Open the app', 'افتح التطبيق') }));
      const rm = el('button', { class: 'btn danger', type: 'button', id: 'remove', text: T('Remove license from this device', 'إزالة الترخيص من الجهاز') });
      rm.addEventListener('click', () => { const db = readDb(); db.license = null; audit(db, 'License removed'); writeDb(db); message = null; render(); });
      acts.appendChild(rm); card.appendChild(acts);
    } else {
      card.appendChild(el('h3', { text: T('Not activated (demo level)', 'غير مفعّل (مستوى تجريبي)') }));
      if (cur.reason) card.appendChild(el('p', { class: 'note bad', text: T('The stored license is not valid: ', 'الترخيص المخزّن غير صالح: ') + reasonText(cur.reason) }));
      const form = el('form', { id: 'actf', autocomplete: 'off' });
      form.appendChild(el('label', { for: 'key', text: T('Activation key', 'كود التفعيل') }));
      form.appendChild(el('input', { id: 'key', class: 'key', placeholder: 'SAD-XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', required: 'required' }));
      const acts = el('div', { class: 'actions' });
      acts.appendChild(el('button', { class: 'btn primary', type: 'submit', id: 'go', text: T('Activate', 'تفعيل') }));
      form.appendChild(acts);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault(); const btn = $('#go'); btn.disabled = true;
        const res = await CL().activate($('#key').value);
        if (res.ok) {
          const db = readDb(); db.license = res.record; audit(db, 'License activated', res.record.tier); writeDb(db);
          message = { ok: true, text: T('Activated. Tier: ', 'تم التفعيل. المستوى: ') + res.record.tier.toUpperCase() };
        } else message = { ok: false, text: T('Invalid key: ', 'كود غير صالح: ') + reasonText(res.reason) };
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
    root.appendChild(el('p', { class: 'muted', text: T('Activating needs the internet once. After that this page and the app work offline. Activating here also activates the app on this device and browser.', 'التفعيل يحتاج إنترنت مرة واحدة. بعدها الصفحة والتطبيق يعملان بدون إنترنت. التفعيل هنا يفعّل التطبيق على نفس الجهاز والمتصفح.') }));
    root.appendChild(el('p', { class: 'muted', text: CL().serverConfigured() ? T('Keys are created and checked on a server. A key works on a limited number of devices and can be revoked.', 'الأكواد تُنشأ وتُفحص على سيرفر. الكود يعمل على عدد محدود من الأجهزة ويمكن إلغاؤه.') : T('No license server is configured in this copy: keys are checked locally (development only).', 'لا يوجد سيرفر تراخيص في هذه النسخة: الأكواد تُفحص محلياً (للتطوير فقط).') }));
    if (!cur.active) { const k = $('#key'); if (k && !message) k.focus(); }
  }
  $('#lang-btn').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem(LANG_KEY, lang); } catch (e) {} render(); });
  render();
  recheck();
  window.addEventListener('online', recheck);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
})();
