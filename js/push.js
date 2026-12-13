/* Notifications that reach the phone outside the app.

   The rule this file is written to: a notification is a promise the phone can keep. Where the app
   cannot deliver one it says so on the screen and offers what it can, instead of quietly not
   notifying - a silently dropped notification is worse than a button that says "this phone cannot".

   Two things it never does:
   - it never asks for permission except from a tap on its own button, and it never asks again after a
     refusal: the browser's own `denied` is the memory, and the card shows it rather than re-prompting;
   - it never says notifications are on unless the server actually stored this device's subscription.
     A subscribe that cannot be saved is unsubscribed again, so nothing on the phone claims to be
     registered while the sender has never heard of it.

   Off until js/config.js carries a push.vapidPublicKey: shipping this file changes nothing by itself. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const P = (SAD.push = {});
  const cfg = () => (SAD.config && SAD.config.supabase) || {};
  const vapid = () => (SAD.config && SAD.config.push && SAD.config.push.vapidPublicKey) || '';

  P.configured = () => vapid().length > 20 && !!cfg().url && !!cfg().anonKey;
  /* the installed app: Android WebView has no Push API, so this is its own answer, not "unsupported" */
  const isApp = () => {
    try { return !!(window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : window.Capacitor.Plugins)); } catch (e) { return false; }
  };
  P.supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  /* iPhone: Web Push exists only for an app that was added to the Home Screen */
  const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);

  /* Permission is not the same thing as being registered. The browser can say 'granted' while the
     workshop has never heard of this phone - a subscribe that failed to save, or one made on another
     copy of the app - so "on" is only claimed when this device's subscription was actually stored.
     A phone whose permission is granted but whose registration is missing gets 'unlinked': the card
     says so and offers to try again, instead of showing a tick for something that is not happening. */
  const LINKED = 'sad.push.linked';
  const isLinked = () => { try { return localStorage.getItem(LINKED) === '1'; } catch (e) { return false; } };
  const setLinked = (v) => { try { if (v) localStorage.setItem(LINKED, '1'); else localStorage.removeItem(LINKED); } catch (e) { /* silent: storage is optional */ } };

  /* 'apk' | 'unsupported' | 'needs-install' | 'default' | 'unlinked' | 'granted' | 'denied' */
  P.state = function () {
    if (isApp()) return 'apk';
    if (!P.supported()) return 'unsupported';
    if (isIos() && !standalone()) return 'needs-install';
    const perm = Notification.permission;
    if (perm === 'granted' && !isLinked()) return 'unlinked';
    return perm;
  };

  const b64 = (v) => { const p = v + '='.repeat((4 - (v.length % 4)) % 4); const raw = atob(p.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
  const device = () => (SAD.licenseClient && SAD.licenseClient.deviceId ? SAD.licenseClient.deviceId() : '');
  const licKey = () => { try { return (SAD.db && SAD.db.license && SAD.db.license.key) || null; } catch (e) { return null; } };

  async function rpc(fn, body) {
    const c = cfg();
    const headers = { 'Content-Type': 'application/json', apikey: c.anonKey };
    if (/^eyJ/.test(c.anonKey)) headers.Authorization = 'Bearer ' + c.anonKey;
    const res = await fetch(c.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  /* send this device's subscription (and the licence key, when there is one) to the server */
  async function save(sub) {
    const j = sub.toJSON();
    const r = await rpc('register_push', { p_device: device(), p_key: licKey(), p_sub: { endpoint: j.endpoint, p256dh: (j.keys || {}).p256dh, auth: (j.keys || {}).auth } });
    return !!(r && r.ok);
  }

  /* The tap handler. Must run inside the click: the browser refuses the prompt otherwise. */
  P.enable = async function () {
    const st = P.state();
    if (st === 'apk' || st === 'unsupported' || st === 'needs-install') return { ok: false, reason: st };
    let sub = null;
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, reason: perm };
      const reg = await navigator.serviceWorker.ready;
      sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(vapid()) }));
      const saved = await save(sub);
      /* the sender never heard of this subscription: take it back rather than leave the phone
         believing it is registered */
      if (!saved) { try { await sub.unsubscribe(); } catch (e) { /* silent: nothing was saved, so there is nothing to undo */ } setLinked(false); return { ok: false, reason: 'server' }; }
      setLinked(true);
      return { ok: true };
    } catch (e) {
      if (sub) { try { await sub.unsubscribe(); } catch (e2) { /* silent: the subscribe itself failed */ } }
      return { ok: false, reason: 'error' };
    }
  };

  P.disable = async function () {
    try {
      const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription();
      if (sub) { try { await rpc('unregister_push', { p_device: device(), p_endpoint: sub.endpoint }); } catch (e) { /* the local unsubscribe below is what stops the phone receiving */ } await sub.unsubscribe(); }
      setLinked(false);
      return { ok: true };
    } catch (e) { return { ok: false }; }
  };

  /* Quiet re-link at startup: only when permission was already granted, and it never prompts. It is what
     ties a subscription made before activation to the licence once one is entered. */
  P.relink = async function () {
    try {
      if (P.state() !== 'granted' || !P.configured()) return;
      const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription();
      if (sub && await save(sub)) setLinked(true);
    } catch (e) { /* silent: a re-link is a convenience, never a promise */ }
  };

  /* the card: one line that tells the truth for this phone, and a button only where a button can work */
  P.card = function (T, esc) {
    if (!P.configured()) return '';
    const st = P.state();
    const line = st === 'apk'
      ? T('Notices from the workshop cannot reach inside this app: the installed app has no push channel. What does reach you is the notice inside the app, the first time you open it, and the reminders this app sets for itself.', 'إشعارات الورشة مش بتوصل جوه التطبيق ده: نسخة الموبايل مالهاش قناة إشعارات. اللي بيوصلك: التنبيه اللي جوه التطبيق أول ما تفتحه، والتذكيرات اللي التطبيق بيحددها لنفسه.')
      : st === 'unsupported'
      ? T('This browser cannot show notifications. Open the app in Chrome, or add it to the Home Screen, and try again.', 'المتصفح ده مش بيعرض إشعارات. افتح التطبيق في كروم، أو ضيفه للشاشة الرئيسية، وجرب تاني.')
      : st === 'needs-install'
      ? T('On iPhone, notifications work only after you add the app to the Home Screen.', 'على الآيفون الإشعارات بتشتغل بس بعد ما تضيف التطبيق للشاشة الرئيسية.')
      : st === 'unlinked' ? T('The phone allows notifications, but this device is not registered with the workshop yet. Tap below to try again.', 'الموبايل بيسمح بالإشعارات، بس الجهاز ده لسه مش مسجل عند الورشة. دوس تحت وجرب تاني.')
      : st === 'granted' ? T('Notifications are on for this phone.', 'الإشعارات شغالة على الموبايل ده.')
      : st === 'denied' ? T('Notifications are blocked for this app. Allow them from the browser settings, and this line changes by itself.', 'الإشعارات مقفولة للتطبيق ده. فعّلها من إعدادات المتصفح، والسطر ده بيتغير لوحده.')
      : T('Get a notice on your phone when there is an update. You can turn it off any time.', 'استقبل إشعار على موبايلك لما يبقى فيه تحديث. تقدر توقفه في أي وقت.');
    const btn = (st === 'default' || st === 'unlinked') ? `<button type="button" class="btn" data-push-on>${esc(T('Turn on notifications', 'فعّل الإشعارات'))}</button>` : '';
    return `<section class="card" id="push-card"><h3>${T('Notifications', 'الإشعارات')}</h3><p class="muted small" id="push-msg" role="status">${line}</p><div class="push-terms"></div>${btn ? `<div class="row wrap">${btn}</div>` : ''}</section>`;
  };

  P.bind = function (root) {
    const b = root.querySelector('[data-push-on]'); if (!b) return;
    b.addEventListener('click', async () => {
      b.disabled = true;
      const T = SAD.T;
      const r = await P.enable();
      const m = root.querySelector('#push-msg');
      if (r.ok) { if (m) m.textContent = T('Notifications are on for this phone.', 'الإشعارات شغالة على الموبايل ده.'); b.remove(); return; }
      b.disabled = false;
      const msg = r.reason === 'denied'
        ? T('Notifications are blocked for this app. Allow them from the browser settings, and this line changes by itself.', 'الإشعارات مقفولة للتطبيق ده. فعّلها من إعدادات المتصفح، والسطر ده بيتغير لوحده.')
        : r.reason === 'server'
        ? T('Could not register this phone with the workshop, so nothing was turned on. Try again when the internet is back.', 'معرفناش نسجّل الموبايل ده عند الورشة، فمفيش حاجة اتفعّلت. جرب تاني لما النت يرجع.')
        : r.reason === 'error'
        ? T('Could not turn notifications on right now. Try again later.', 'معرفناش نفعّل الإشعارات دلوقتي. جرب تاني بعدين.')
        : T('This phone cannot take notifications from here, and the card above says why.', 'الموبايل ده مش بياخد إشعارات من هنا، والكارت اللي فوق بيقول ليه.');
      if (m) m.textContent = msg;
    });
  };
  setTimeout(() => { try { P.relink(); } catch (e) { /* silent: startup re-link is best effort */ } }, 4000);
})();
