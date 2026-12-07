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

  /* screens a phone without a code may open and read */
  const OPEN = ['home', 'more', 'start', 'license', 'about', 'discover', 'emergency', 'car', 'compat', 'analysis', 'audit', 'ev'];
  SAD.routeOpen = (r) => OPEN.indexOf(r) >= 0;

  /* the locked state: two lines and two buttons, shown instead of a screen that does work */
  SAD.lockHTML = function (label) {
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
    const a = document.getElementById('act-btn'); if (!a) return;
    const on = !SAD.isActive();
    a.hidden = !on; a.textContent = T('Ask for an activation code', 'اطلب كود تفعيل');
    a.setAttribute('href', '#/start');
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
    if (location.hash === '#/home') { SAD.render(); } else { location.hash = '#/home'; }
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
