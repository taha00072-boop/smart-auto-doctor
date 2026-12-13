/* Reminders the phone keeps by itself, inside the installed app.

   A notification is a promise the phone can keep. These are the only three things this app knows in
   advance, so these are the only three it schedules - nothing invented, no fourth:
   1. a document in the car's notebook is due - the date and the lead time are the owner's own, and the
      app already computes the day it comes due;
   2. an activation that was started and not finished;
   3. a newer version, but only once this copy has actually seen one.

   No server and no network: the phone's own scheduler does the waking. Where the phone cannot do it -
   a browser, or notifications switched off in the phone's settings - the app says so and schedules
   nothing, rather than quietly scheduling into a void. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const R = (SAD.reminders = {});
  const DAY = 86400000;
  const plugin = () => { try { return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null; } catch (e) { return null; } };
  R.native = () => !!plugin();
  const T = (en, ar) => (SAD.T ? SAD.T(en, ar) : en);
  const store = () => (SAD.db.reminders = SAD.db.reminders || { ids: [] });
  /* A target that was set once stays put. Re-planning on every start must not push the same reminder
     further into the future for ever - a phone opened every day would never be reminded at all. */
  const keep = (k, ms) => { const p = (store().plan = store().plan || {}); if (!p[k]) p[k] = ms; return p[k]; };

  /* 'browser' (no scheduler at all) | 'prompt' | 'granted' | 'denied' */
  R.state = async function () {
    const p = plugin();
    if (!p) return 'browser';
    try { const r = await p.checkPermissions(); return r && r.display === 'granted' ? 'granted' : r && r.display === 'denied' ? 'denied' : 'prompt'; } catch (e) { return 'browser'; }
  };

  /* 09:00 on the day a document comes due, and never in the past: a reminder for a moment that has
     already gone is not a reminder, so it moves to tomorrow morning instead. */
  const at9 = (ms) => {
    const d = new Date(ms); d.setHours(9, 0, 0, 0);
    if (d.getTime() > Date.now() + 60000) return d.getTime();
    const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(9, 0, 0, 0);
    return t.getTime();
  };

  function plan() {
    const out = [];
    /* 1. the notebook: the owner's own dates, the owner's own lead */
    let due = [];
    try { due = (SAD.carnet && SAD.carnet.due) ? SAD.carnet.due() : []; } catch (e) { due = []; }
    due.slice(0, 5).forEach((x) => {
      /* the day the notebook itself promises: the date minus the lead time he set, not the date
         itself. Firing on the due date would be a reminder that arrives when it is too late. */
      const lead = Number(x.lead) || 7;
      const when = new Date(x.date + 'T09:00:00').getTime() - lead * DAY;
      out.push({
        route: 'carnet',
        title: T('A date in the car notebook', 'ميعاد في دفتر العربية'),
        body: x.n < 0
          ? T(x.name + ' is ' + Math.abs(x.n) + ' day(s) late.', x.name + ' فات ' + Math.abs(x.n) + ' يوم.')
          : T(x.name + ' is due in ' + x.n + ' day(s).', x.name + ' باقي ' + x.n + ' يوم.'),
        at: at9(when)
      });
    });
    /* 2. an activation started and not finished */
    if (!(SAD.db && SAD.db.license)) {
      out.push({
        route: 'license',
        title: T('Finish activating', 'خلّص التفعيل'),
        body: T('The app is installed and the code is not in yet. Everything works once it is.', 'التطبيق متسطّب والكود لسه ما اتكتبش. كل حاجة بتشتغل أول ما تكتبه.'),
        at: at9(keep('actAt', Date.now() + 3 * DAY))
      });
    }
    /* 3. a newer version, once this copy has seen one */
    const newer = SAD.db && SAD.db.newerVersion;
    if (newer) {
      out.push({
        title: T('A newer version is out', 'فيه نسخة أحدث'),
        body: T('Version ' + newer + ' is on the download page. This copy is ' + ((SAD.build) || '?') + '.', 'النسخة ' + newer + ' موجودة على صفحة التحميل. النسخة اللي معاك ' + ((SAD.build) || '?') + '.'),
        at: at9(keep('verAt', Date.now() + DAY))
      });
    }
    return out;
  }

  /* Schedule what exists, and take back what we scheduled before: running this twice must never
     leave two of the same reminder on the phone. */
  R.sync = async function () {
    const p = plugin();
    if (!p) return { scheduled: 0, why: 'browser' };
    const st = await R.state();
    if (st !== 'granted') return { scheduled: 0, why: st };
    const items = plan();
    try {
      const old = (store().ids || []);
      if (old.length) await p.cancel({ notifications: old.map((id) => ({ id })) });
      store().ids = [];
      if (!items.length) { SAD.save && SAD.save(); return { scheduled: 0, why: 'nothing' }; }
      const notes = items.map((x, i) => ({ id: 1001 + i, title: x.title, body: x.body, schedule: { at: new Date(x.at), allowWhileIdle: true }, smallIcon: 'ic_stat_icon', iconColor: '#E8B33A', extra: { route: x.route || null } }));
      const res = await p.schedule({ notifications: notes });
      const got = (res && res.notifications ? res.notifications.length : 0);
      /* the phone tells us what it took: what it did not take is not claimed */
      store().ids = notes.slice(0, got || notes.length).map((n) => n.id);
      SAD.save && SAD.save();
      return { scheduled: store().ids.length, why: got ? 'ok' : 'partial' };
    } catch (e) {
      store().ids = [];
      SAD.save && SAD.save();
      return { scheduled: 0, why: 'error' };
    }
  };

  /* Ask the phone, once, from a tap. A refusal is a state, not something to ask again on every open. */
  R.enable = async function () {
    const p = plugin();
    if (!p) return { ok: false, why: 'browser' };
    /* already refused: the phone will not show the dialog again, so the honest answer is the state,
       not a second ask. The card sends them to the phone's own settings instead. */
    const now = await R.state();
    if (now === 'denied') return { ok: false, why: 'denied' };
    try {
      const r = await p.requestPermissions();
      if (!r || r.display !== 'granted') return { ok: false, why: 'denied' };
      const s = await R.sync();
      return { ok: true, scheduled: s.scheduled };
    } catch (e) { return { ok: false, why: 'error' }; }
  };

  R.disable = async function () {
    const p = plugin();
    if (!p) return { ok: false };
    try { const old = store().ids || []; if (old.length) await p.cancel({ notifications: old.map((id) => ({ id })) }); store().ids = []; SAD.save && SAD.save(); return { ok: true }; } catch (e) { return { ok: false }; }
  };

  /* Has this copy actually seen a newer version? It reads the download page, and only then is there
     anything to say. Offline, or a page that does not parse, means no claim and no reminder. */
  R.checkUpdate = async function () {
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
      const r = await fetch('download.html?ts=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return null;
      const m = /smart-auto-doctor-(\d+\.\d+\.\d+)\.apk/.exec(await r.text());
      if (!m) return null;
      const cmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1; } return 0; };
      if (cmp(m[1], SAD.build) > 0) { SAD.db.newerVersion = m[1]; SAD.save && SAD.save(); await R.sync(); return m[1]; }
      if (SAD.db.newerVersion) { delete SAD.db.newerVersion; SAD.save && SAD.save(); await R.sync(); }
      return null;
    } catch (e) { return null; }
  };

  /* the card: only inside the app, and it never shows a switch for something the phone refuses */
  R.card = function (Tt, esc) {
    if (!R.native()) return '';
    const st = R.savedState || 'prompt';
    const line = st === 'denied'
      ? Tt('Notifications are switched off for this app in the phone settings. Nothing is scheduled until they are back on.', 'الإشعارات مقفولة للتطبيق ده من إعدادات الموبايل. مفيش أي تنبيه بيتحدد لحد ما ترجع تشغّلها.')
      : st === 'granted'
      ? Tt('The app reminds you of what it already knows: a date in the car notebook, an activation you have not finished, and a newer version once it has seen one.', 'التطبيق بيفكّرك باللي هو عارفه: ميعاد في دفتر العربية، تفعيل لسه ما خلصتوش، ونسخة أحدث أول ما يشوفها.')
      : Tt('The app can remind you of what it already knows - a date in the car notebook, an unfinished activation, a newer version - even when it is closed. No internet needed.', 'التطبيق يقدر يفكّرك باللي هو عارفه - ميعاد في دفتر العربية، تفعيل لسه ما خلصتوش، نسخة أحدث - حتى وهو مقفول. من غير نت.');
    const btn = st === 'prompt' ? `<div class="row wrap"><button type="button" class="btn" data-rem-on>${esc(Tt('Turn on reminders', 'فعّل التذكيرات'))}</button></div>` : '';
    return `<section class="card" id="rem-card"><h3>${Tt('Reminders on this phone', 'تذكيرات على الموبايل')}</h3><p class="muted small" id="rem-msg" role="status">${line}</p>${btn}</section>`;
  };

  R.bind = function (root) {
    const b = root.querySelector('[data-rem-on]'); if (!b) return;
    b.addEventListener('click', async () => {
      b.disabled = true;
      const r = await R.enable();
      R.savedState = await R.state();
      const m = root.querySelector('#rem-msg');
      if (m) {
        m.textContent = r.ok
          ? T('Reminders are on for this phone.', 'التذكيرات شغالة على الموبايل ده.')
          : r.why === 'denied'
          ? T('Notifications are switched off for this app in the phone settings. Nothing is scheduled until they are back on.', 'الإشعارات مقفولة للتطبيق ده من إعدادات الموبايل. مفيش أي تنبيه بيتحدد لحد ما ترجع تشغّلها.')
          : T('Could not set the reminders right now. Try again later.', 'معرفناش نظبّط التذكيرات دلوقتي. جرب تاني بعدين.');
      }
      if (r.ok) b.remove(); else b.disabled = false;
    });
  };

  /* at start, inside the app only: read the phone's answer, then re-plan quietly. Nothing is asked. */
  setTimeout(async () => {
    if (!R.native()) return;
    try {
      R.savedState = await R.state();
      if (R.savedState === 'granted') await R.sync();
      /* and look for a newer build once, quietly: the third reminder only exists after this copy has
         actually seen one, so the check is what makes it honest rather than a guess */
      await R.checkUpdate();
      /* a reminder that opens to nothing is a reminder half done: tapping it goes to the screen it is
         about. The version reminder has no screen of its own, so it opens where it was left. */
      try {
        plugin().addListener('localNotificationActionPerformed', (ev) => {
          const r = ev && ev.notification && ev.notification.extra && ev.notification.extra.route;
          if (r && typeof location !== 'undefined') location.hash = '#/' + r;
        });
      } catch (e) { /* silent: the tap is a convenience; the app still opens */ }
    } catch (e) { /* silent: a re-plan is a convenience, never a promise */ }
  }, 5000);
})();
