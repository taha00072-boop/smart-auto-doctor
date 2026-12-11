/* Light and dark for the whole app.
   One set of CSS variables (css/tokens.css) drives both: this file only says which one the
   <html> element carries and keeps the choice on this phone. Dark is the app's own look and
   stays the default; light is for daylight and for reading outdoors. */
(function () {
  'use strict';
  const SAD = window.SAD || (window.SAD = {});
  const KEY = 'sad.theme';
  const DARK_BG = '#0e1015';
  const LIGHT_BG = '#f5f2ea';

  /* crescent for "switch to dark", sun for "switch to light": the icon shows what you get */
  const MOON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.7 8.7 0 1 0 11.1 11.1Z"/></svg>';
  const SUN = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.6M12 19v2.6M2.4 12h2.6M19 12h2.6M5.2 5.2l1.9 1.9M16.9 16.9l1.9 1.9M18.8 5.2l-1.9 1.9M7.1 16.9l-1.9 1.9"/></svg>';

  function read() {
    try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
  }
  let current = read();

  function label() {
    return current === 'light'
      ? SAD.T('Switch to dark mode', 'حوّل للوضع الغامق')
      : SAD.T('Switch to light mode', 'حوّل للوضع الفاتح');
  }

  function paint() {
    document.documentElement.setAttribute('data-theme', current);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', current === 'light' ? LIGHT_BG : DARK_BG);
    const btn = document.getElementById('theme-btn');
    if (btn) {
      btn.innerHTML = current === 'light' ? SUN : MOON;
      btn.setAttribute('aria-label', label());
      btn.setAttribute('title', label());
      btn.setAttribute('aria-pressed', current === 'light' ? 'true' : 'false');
    }
  }

  SAD.theme = {
    get: function () { return current; },
    set: function (t) {
      current = t === 'light' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, current); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ }
      paint();
      return current;
    },
    toggle: function () { return SAD.theme.set(current === 'light' ? 'dark' : 'light'); }
  };

  paint();
  const btn = document.getElementById('theme-btn');
  if (btn) {
    btn.addEventListener('click', function () {
      SAD.theme.toggle();
      SAD.toast(current === 'light' ? SAD.T('Light mode', 'الوضع الفاتح') : SAD.T('Dark mode', 'الوضع الغامق'), 'ok');
    });
  }
})();
