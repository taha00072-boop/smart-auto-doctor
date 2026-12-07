/* One gate for the whole app. Without a license that the server confirmed on this device,
   the app is a browse-only copy: five screens stay open (fault codes, emergency, ask the
   mechanic, the car parts map, and the pre-purchase page as information only) and every
   other screen answers with one card: activate with a code. Nothing here sells anything,
   reads a price or starts a trial. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T;
  /* routes a phone without a license can still open. Settings is open for language,
     install and privacy, but nothing inside it saves without a license. */
  const OPEN = ['home', 'more', 'start', 'license', 'discover', 'emergency', 'prebuy', 'car', 'about'];

  SAD.isActive = function () {
    try {
      if (!SAD.license || !SAD.license.current().active) return false;
      /* a trial key is browsing only: it opens the same screens as no key at all */
      if (SAD.isTrial && SAD.isTrial()) return false;
      return true;
    } catch (e) { return false; }
  };
  SAD.routeOpen = (r) => OPEN.indexOf(r) >= 0;

  const lockLine = () => T('Activate with a code to open this screen.', 'الشاشة دي بتتفتح بكود تفعيل.');

  SAD.lockHTML = function () {
    const onTrial = !!(SAD.isTrial && SAD.isTrial());
    return `<h1>${T('Activation', 'التفعيل')}</h1>
    <section class="card">
      <h3>${T('This screen needs an activated copy', 'الشاشة دي محتاجة نسخة مفعّلة')}</h3>
      ${onTrial ? `<p class="note warn">${T('The trial opens browsing only: it reads nothing from a car, saves nothing, prints nothing and exports nothing.', 'التجربة بتفتح التصفح بس: مش بتقرأ من عربية، ومش بتحفظ، ومش بتطبع، ومش بتصدّر.')}</p>` : ''}
      <p class="muted">${T('Without a code you can browse the fault codes, the emergency steps, the mechanic, the car parts map and the pre-purchase page. Connecting to the car, the scan, the live readings, your car notebook, fuel, maintenance, workshop, reports and the backup all open with a code.', 'من غير كود تقدر تتصفح أكواد الأعطال، وخطوات الطوارئ، والميكانيكي، وخريطة أجزاء العربية، وصفحة الفحص قبل الشراء. الاتصال بالعربية، والفحص، والقراءات الحية، ودفتر العربية، والوقود، والصيانة، والورشة، والتقارير، والنسخة الاحتياطية — كلها بتتفتح بكود.')}</p>
      <div class="row wrap"><a class="btn primary" href="#/start">${T('Activate with a code', 'فعّل بكود')}</a><a class="btn" href="#/home">${T('Back to home', 'رجوع للرئيسية')}</a></div>
    </section>`;
  };

  /* A phone on a trial sees one line on the home screen, so the limit is never a surprise. */
  SAD.trialBanner = function () {
    const t = SAD.db.trial || {};
    const left = t.until ? Math.max(0, Math.ceil((t.until - Date.now()) / 864e5)) : 0;
    return `<section class="card"><h3>${T('Your trial is running', 'تجربتك شغالة')}</h3>
      <p class="muted small">${T('Browsing only', 'تصفح بس')}${t.until ? ' · ' + T('until ', 'لحد ') + SAD.fmtDate(t.until) : ''}${left ? ' · ' + T('days left: ', 'باقي: ') + '<bdi>' + left + '</bdi>' : ''}</p>
      <p class="muted small">${T('The trial opens the fault codes, the emergency steps, the mechanic, the car parts map and the pre-purchase page. It reads nothing from a car, saves nothing, prints nothing and exports nothing. Everything you typed stays on this phone, and activating keeps it.', 'التجربة بتفتح أكواد الأعطال، وخطوات الطوارئ، والميكانيكي، وخريطة أجزاء العربية، وصفحة الفحص قبل الشراء. مش بتقرأ من عربية، ومش بتحفظ، ومش بتطبع، ومش بتصدّر. كل اللي كتبته بيفضل على الموبايل، والتفعيل بيحفظه.')}</p>
      <div class="row wrap"><a class="btn primary" href="#/start">${T('Activate with a code', 'فعّل بكود')}</a></div></section>`;
  };

  /* Called by any action that needs the license. Returns true when the app is open. */
  SAD.requireActive = function () {
    if (SAD.isActive()) return true;
    SAD.toast(lockLine(), 'warn');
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
