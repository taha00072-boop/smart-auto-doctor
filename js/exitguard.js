/* Screen history is the browser's fragment history. Only the exit marker and notices
   need special handling. Browser Back can skip entries created without a user gesture. */
(function () {
  const SAD = window.SAD, T = SAD.T;
  const HOME = '#/home', DOOR = '#~exit', RESUME = 'sad.resume.v1', WINDOW = 120000;
  const suffix = /~sheet\/([\d.]+)$/;
  let shown = '', initial = '', expected = '', asking = false, leaving = false, leaveTimer = 0;
  let settling = false, serial = 0, restoring = false, scrollTimer = 0;
  let overlay = [];
  const routeHash = (h) => (h || HOME).replace(suffix, '');
  const routeName = (h) => routeHash(h).replace(/^#\/?/, '').split('/')[0];
  const markerTokens = (h) => (suffix.exec(h || '')?.[1] || '').split('.').filter(Boolean);
  const hasRoute = (r) => r && r[0] !== '_' && r !== 'notfound' && Object.hasOwn(SAD.views, r);
  const view = () => document.querySelector('#view');
  const headerExit = document.getElementById('sad-exit');
  const backRow = document.getElementById('sad-backrow'), backBtn = document.getElementById('sad-back');
  SAD.currentRoute = () => routeName(shown || location.hash);
  SAD.routeArg = () => routeHash(shown || location.hash).split('/')[2];
  const labelBack = () => {
    const home = SAD.currentRoute() === 'home';
    headerExit.hidden = !home;
    backRow.hidden = home || SAD.currentRoute() === 'start';
    backBtn.setAttribute('aria-label', T('Back', 'رجوع'));
    backBtn.querySelector('span').textContent = T('Back', 'رجوع');
    headerExit.setAttribute('aria-label', T('Exit', 'خروج'));
    headerExit.title = T('Exit', 'خروج');
  };
  function safeHash(hash, opening) {
    let h = routeHash(hash), r = routeName(h);
    if (!hasRoute(r)) {
      const alias = SAD.routes.aliases()[r];
      h = hasRoute(alias) ? '#/' + alias + h.slice(r.length + 2) : HOME;
      r = routeName(h);
    }
    if (opening && !SAD.isActive() && (r === 'home' || !SAD.routeOpen(r))) return '#/start';
    return '#/' + h.replace(/^#\/?/, '');
  }
  function readResume() {
    try {
      const r = JSON.parse(localStorage.getItem(RESUME));
      if (r && Date.now() >= r.at && Date.now() - r.at < WINDOW && typeof r.hash === 'string' && hasRoute(routeName(r.hash))) return r;
    } catch (e) {}
  }
  function forget() { try { localStorage.removeItem(RESUME); } catch (e) {} }
  function remember() {
    if (!shown || restoring || !SAD.isActive()) return;
    try { localStorage.setItem(RESUME, JSON.stringify({ hash: shown, at: Date.now(), pageY: scrollY, viewY: view().scrollTop })); } catch (e) {}
  }
  function scheduleRemember() { clearTimeout(scrollTimer); scrollTimer = setTimeout(remember, 150); }
  window.addEventListener('scroll', scheduleRemember, { passive: true, capture: true });
  window.addEventListener('pagehide', remember);
  document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); });

  const render = SAD.render;
  SAD.render = function () { if (!asking) { labelBack(); render(); } };
  function paint(h) {
    if (h === shown) return;
    shown = h;
    SAD.render();
    scheduleRemember();
  }
  async function ask() {
    if (asking || leaving) return;
    asking = true;
    const focus = document.activeElement;
    let exit = false;
    try {
      exit = await SAD.modal({ title: T('Do you want to close the app?', 'تحب تقفل التطبيق؟'),
        html: `<p class="muted small">${T('Nothing is deleted. Your cars, jobs and sheets stay on this phone.', 'مفيش حاجة بتتمسح. عربياتك وشغلك وورقك بيفضلوا على الموبايل ده.')}</p>`, door: true,
        buttons: [{ label: T('Stay', 'البقاء'), value: false }, { label: T('Exit', 'خروج'), value: true, primary: true }] });
    } catch (e) { exit = false; } finally { asking = false; }
    if (exit) leave();
    else if (focus?.isConnected) focus.focus({ preventScroll: true });
  }
  /* Leave through history: walk back past every entry the app owns, then one last
     back so the installed app finishes. If the page is still alive afterwards (a
     browser tab), put the app back where it was and show nothing. */
  function stepOut(h) {
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(stayPut, 700);
    history.back();
  }
  function leave() {
    forget();
    leaving = true;
    const go = () => {
      if (settling) { setTimeout(go, 40); return; }
      stepOut(location.hash);
    };
    go();
  }
  function stayPut() {
    leaving = false;
    const target = routeHash(shown || initial || HOME);
    if (location.hash !== target) rearm();
    else rearmed();
  }
  function rearmed() {}
  function rearm() {
    const target = shown || initial || HOME;
    expected = target;
    location.hash = target;
  }
  function syncOverlays(tokens) {
    while (overlay.length && overlay[overlay.length - 1].token !== tokens[overlay.length - 1]) {
      const item = overlay.pop(); item.close(false);
    }
  }
  SAD.sheetOpened = function (close) {
    const token = String(++serial);
    overlay.push({ close, token });
    location.hash = (shown || HOME) + '~sheet/' + overlay.map((item) => item.token).join('.');
  };
  SAD.sheetClosed = function (close) {
    const i = overlay.findIndex((item) => item.close === close);
    if (i < 0) return;
    overlay.splice(i, 1);
    if (i !== overlay.length) return;
    if (markerTokens(location.hash).length > i) { settling = true; history.back(); }
  };
  SAD.canNavigate = () => !leaving && !asking && !overlay.length && !settling;

  window.addEventListener('hashchange', () => {
    const h = location.hash;
    const tokens = markerTokens(h);
    if (expected && h === expected) { expected = ''; return; }
    settling = false;
    if (leaving) { stepOut(h); return; }
    if (h === DOOR || !h) {
      if (overlay.length) { syncOverlays([]); history.forward(); return; }
      /* Revisit the existing route instead of creating another automatic entry. */
      history.forward(); ask(); return;
    }
    syncOverlays(tokens);
    const safe = safeHash(h, false);
    if (routeHash(h) !== safe || tokens.length !== overlay.length) {
      location.replace(safe);
    }
    paint(safe);
  });

  SAD.back = () => { if (SAD.canNavigate()) history.back(); };
  backBtn.addEventListener('click', SAD.back);
  headerExit.addEventListener('click', () => { if (SAD.canNavigate()) ask(); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#/"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.closest('#nav')) return;
    e.preventDefault(); SAD.nav(a.getAttribute('href'));
  }, true);

  SAD.bootNavigation = function () {
    const h = location.hash;
    const saved = !h && SAD.isActive() ? readResume() : null;
    initial = safeHash(saved?.hash || (h === DOOR ? HOME : h), true);
    shown = initial;
    /* The marker is a real fragment entry, not a pushState sentinel. A cold,
       untouched page still cannot compel the browser to honor it. */
    if (h !== initial) location.replace(initial);
    window.addEventListener('load', () => setTimeout(() => {
      if (shown !== initial || location.hash !== initial) return;
      location.replace(DOOR);
      rearm();
    }, 0), { once: true });
    if (saved && initial === saved.hash) {
      restoring = true;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        window.scrollTo(0, saved.pageY || 0); view().scrollTop = saved.viewY || 0;
        restoring = false; remember();
      }));
    } else scheduleRemember();
  };
})();
