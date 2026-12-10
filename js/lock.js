/* One gate for the whole app. Without a license that the server confirmed on this device the
   router shows the activation page and nothing else, and every action that writes, prints or
   exports is refused. Nothing here sells anything, reads a price or starts a trial. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T;
  SAD.isActive = function () {
    try { return !!(SAD.license && SAD.license.current().active); } catch (e) { return false; }
  };

  const lockLine = () => T('This needs an activation code.', 'ده محتاج كود تفعيل.');

  /* A stopped licence is not a missing one: the key is still on the phone, the app stays locked,
     and the workshop can put it back. This card says only that. No date, no price, no promise. */
  SAD.licenseStopped = function () {
    try {
      const lic = SAD.db && SAD.db.license;
      return lic && lic.stopped ? { key: lic.key, reason: lic.stopped.reason, at: lic.stopped.at } : null;
    } catch (e) { return null; }
  };
  const stopWhy = (reason) => (reason === 'expired'
    ? T('The time on this code has run out.', 'الكود ده خلصت مدته.')
    : T('The workshop stopped this code on this phone.', 'الورشة وقّفت الكود ده على الموبايل.'));
  const stoppedHTML = (stop, label) => {
    const what = label ? `<span class="chip lockchip">${label}</span>` : '';
    const key = SAD.esc ? SAD.esc(stop.key) : String(stop.key || '');
    return `${what}<h1>${T('The code is stopped', 'الكود متوقف')}</h1>
    <section class="card">
      <p>${stopWhy(stop.reason)}</p>
      <p class="muted">${T('The code is still saved on this phone and the app stays locked.', 'الكود لسه محفوظ على الموبايل، والتطبيق قافل.')}</p>
      <p class="muted">${T('It comes back by itself. You do not need to type the code again.', 'هيرجع يشتغل لوحده، مش محتاج تكتب الكود تاني.')}</p>
      <p class="muted small">${T('Code', 'الكود')}</p>
      <p class="stopkey"><bdi dir="ltr">${key}</bdi></p>
      <p class="muted small">${T('It asks the workshop every <bdi dir="ltr">5</bdi> minutes.', 'بيتأكد من الورشة كل <bdi dir="ltr">5</bdi> دقايق.')}</p>
      <div class="row wrap"><button class="btn primary" type="button" data-lock-check>${T('Check now', 'حدّث دلوقتي')}</button><a class="btn" href="#/home" data-lock-home>${T('Back to home', 'رجوع للرئيسية')}</a></div>
    </section>`;
  };

  /* screens a phone without a code may open and read */
  const OPEN = ['home', 'more', 'start', 'license', 'about', 'discover', 'emergency', 'car', 'compat', 'analysis', 'audit', 'ev'];
  SAD.routeOpen = (r) => OPEN.indexOf(r) >= 0;

  /* the locked state: two lines and two buttons, shown instead of a screen that does work */
  SAD.lockHTML = function (label) {
    const stop = SAD.licenseStopped();
    if (stop) return stoppedHTML(stop, label);
    const what = label ? `<span class="chip lockchip">${label}</span>` : '';
    return `${what}<h1>${T('Activation', 'التفعيل')}</h1>
    <section class="card">
      <h3>${T('This one works with a code', 'الحاجة دي بتشتغل بكود')}</h3>
      <p class="muted">${T('Browsing is open. Reading, scanning, saving, printing and the workshop need an activation code.', 'التصفح مفتوح. القراءة والفحص والحفظ والطباعة والورشة محتاجين كود تفعيل.')}</p>
      <div class="row wrap"><a class="btn primary" href="#/start">${T('Ask for an activation code', 'اطلب كود تفعيل')}</a><a class="btn" href="#/home" data-lock-home>${T('Back to home', 'رجوع للرئيسية')}</a></div>
    </section>`;
  };

  /* the header button: activation is one tap away from every screen */
  SAD.syncActBtn = function () {
    /* the activation prompt left the header on 8 Dec 11:50pm (Taha): it crowded the row and
       the activation still has its own door (#/start, the «التفعيل» tile, and the lock
       screen). With the button gone the status pill is the header's only status, so it must
       never be hidden here. */
    const pillAlways = document.getElementById('status-pill');
    if (pillAlways) pillAlways.style.display = '';
    const a = document.getElementById('act-btn'); if (!a) return;
    const on = !SAD.isActive();
    /* a stopped phone must not be told to ask for a code: it has one, the workshop stopped it */
    const stop = SAD.licenseStopped();
    a.hidden = !on;
    a.textContent = stop ? T('The code is stopped', 'الكود متوقف') : T('Ask for an activation code', 'اطلب كود تفعيل');
    a.setAttribute('href', stop ? '#/license' : '#/start');
    /* the button says the state, so the small chip beside it is not repeated,
       and nothing connects before activation, so the connection pill is not either */
    const chip = document.getElementById('lic-chip'); if (chip) chip.hidden = on;
    const pill = document.getElementById('status-pill'); if (pill) pill.style.display = on ? 'none' : '';
  };

  /* Any touch on a feature shows the prompt, whatever screen the person is on. */
  SAD.showLock = function (label) {
    const root = document.getElementById('view'); if (!root) return;
    root.innerHTML = SAD.lockHTML(label);
    if (SAD.isolateLatin) SAD.isolateLatin(root);
    /* the card already says it: a notice pinned over it would only repeat the same line */
    const t = document.getElementById('toasts'); if (t) t.innerHTML = '';
    document.body.classList.add('route-locked');
    window.scrollTo(0, 0);
  };

  /* The back button goes home even when the address already says #/home. A lock card can appear
     while the URL is still home (the mechanic card is drawn over it), and a same-hash link fires
     no hashchange, so the tap looked dead. One handler covers every card. */
  document.addEventListener('click', function (e) {
    const a = e.target && e.target.closest ? e.target.closest('[data-lock-home]') : null;
    if (!a) return;
    e.preventDefault();
    document.body.classList.remove('route-locked');
    document.body.classList.remove('route-empty');
    if (location.hash === '#/home') { SAD.render(); } else if (SAD.nav) { SAD.nav('#/home'); } else { location.hash = '#/home'; }
  });

  /* «Check now» on the stopped card: one check, no waiting for the timer. */
  document.addEventListener('click', function (e) {
    const b = e.target && e.target.closest ? e.target.closest('[data-lock-check]') : null;
    if (!b) return;
    e.preventDefault();
    if (b.disabled) return;
    const old = b.textContent; b.disabled = true;
    b.textContent = T('Checking...', 'بيتأكد...');
    Promise.resolve(SAD.license && SAD.license.checkNow ? SAD.license.checkNow() : null).then(function (r) {
      if (r && r.ok) {
        if (SAD.toast) SAD.toast(T('The licence is back.', 'الترخيص رجع شغال.'), 'ok');
        if (SAD.render) SAD.render();
        return;
      }
      b.disabled = false; b.textContent = old;
      /* three different things, three different sentences: never tell a customer with four bars that
         he has no internet because the workshop's server answered with an error */
      const why = r && r.offline ? T('No internet right now.', 'مفيش نت دلوقتي.')
        : r && r.serverError ? T('The workshop is not answering right now.', 'الورشة مش بترد صح دلوقتي.')
        : T('Still stopped.', 'لسه متوقف.');
      if (SAD.toast) SAD.toast(why, 'warn');
    }).catch(function () { b.disabled = false; b.textContent = old; });
  });

  /* Called by any action that needs the license. Returns true when the app is open. */
  SAD.requireActive = function (quiet) {
    if (SAD.isActive()) return true;
    if (!quiet) SAD.toast(lockLine(), 'warn');
    return false;
  };

  /* Saving a file (report, CSV, backup) is part of the activated copy. */
  const dl = SAD.download;
  if (dl) SAD.download = function () {
    if (!SAD.requireActive()) return;
    return dl.apply(this, arguments);
  };
  /* Printing goes through the same gate: an allowed screen can show its card, not print it. */
  const wp = window.print ? window.print.bind(window) : null;
  if (wp) window.print = function () { if (!SAD.requireActive()) return; return wp(); };
  /* Every write in the app asks for confirmation first (clearing codes, tests). No license, no write. */
  const cw = SAD.confirmWrite;
  if (cw) SAD.confirmWrite = function () {
    if (!SAD.isActive()) { SAD.toast(lockLine(), 'warn'); return Promise.resolve(false); }
    return cw.apply(this, arguments);
  };
})();
