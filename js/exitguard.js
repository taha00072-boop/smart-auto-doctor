/* The door of the app.
   Two rules, both from the owner:
   - a back press undoes exactly one thing he did, and nothing else is ever added to the browser's
     history, so there is never a stack of empty entries to unwind before he can leave;
   - when he is at the top of the app, one back press asks «تحب تقفل التطبيق؟» in the app's own words
     and the app's own dialog, with خروج and البقاء. خروج lets the platform take the exit, البقاء
     keeps him where he was and does not ask again until he presses back again.
   No beforeunload anywhere: the browser's own grey box must never appear over this app. */
(function () {
  const SAD = window.SAD || (window.SAD = {});
  const T = SAD.T;
  const stack = [];
  const GUARD = { sad: 'guard' };
  const ROUTE = { sad: 'route' };
  let asking = false;
  /* the address the app was showing when the question opened: a press while the question is up puts
     exactly this address back, so the screen behind the dialog can never change */
  let askedHash = '';
  let leaving = false;

  const here = () => location.hash || '#/home';

  /* While the question is on screen the app must not paint anything else. Whatever a press does to
     the address, the screen behind the dialog stays the screen he was looking at when it opened, and
     when he answers البقاء the address is put back to match it. This is what stops the licence page
     from turning into المزيد underneath the question. */
  let frozenRoute = '';
  const routeOf = SAD.currentRoute;
  SAD.currentRoute = function () { return (asking && frozenRoute) ? frozenRoute : routeOf(); };

  /* A step is a place he went to. Returning to a screen that is already in the stack cuts the stack
     back to it instead of adding a second copy, so home → المزيد → home leaves one step, not three,
     and the next press reaches the door instead of walking backwards through the tabs. */
  /* Navigation the app does by itself while it is opening is not something he did, so it never
     becomes a step: during the first moment after a cold open every route replaces the one before
     it. After that a step is a place he went to. */
  let booting = true;
  /* the app's own screen, remembered: a press that arrives while the question is on screen puts this
     address back, so the app never changes screen underneath the dialog */
  let curHash = location.hash || '#/home';
  /* whether the entry the browser is sitting on right now is the guard. Exactly one guard must sit
     above the app's own entry at all times: pushing a second one is what made a press do nothing. */
  let onGuard = false;
  SAD.stackPush = function (h) {
    if (!h) return;
    /* the screen he is on, not the ones the app passed through while opening */
    if (!booting) curHash = h;
    if (booting) { stack[0] = h; return; }
    const i = stack.lastIndexOf(h);
    if (i >= 0) { stack.length = i + 1; return; }
    stack.push(h);
    if (stack.length > 60) stack.splice(0, stack.length - 60);
  };
  SAD.stackLength = function () { return stack.length; };

  /* one entry of our own sits at the bottom of the stack. When it is popped, the back press belongs
     to the door and the app answers it, never the browser. */
  function guard() { try { history.pushState(GUARD, '', location.href); onGuard = true; } catch (e) {} }
  function own() { try { history.replaceState(ROUTE, '', location.href); } catch (e) {} onGuard = false; }
  /* after every navigation the guard goes back on top, so it is always exactly one press away.
     The navigation replaced the entry under it, so this entry is the app's own again. */
  SAD.rearmGuard = function () { onGuard = false; guard(); };

  async function ask() {
    if (asking) return;
    asking = true;
    askedHash = location.hash || curHash;
    frozenRoute = routeOf();
    /* The question owns the door from this moment. The press that opened it consumed the guard, so a
       guard goes back on top straight away: the next press is then answered here instead of walking
       out of the app to whatever page the browser was on before it opened. */
    onGuard = false; guard();
    let leave = false;
    try {
      leave = await SAD.modal({
        title: T('Do you want to close the app?', 'تحب تقفل التطبيق؟'),
        html: `<p class="muted small">${T('Nothing is deleted. Your cars, your jobs and your sheets stay on this phone.', 'مفيش حاجة بتتمسح. عربياتك وشغلك وورقك بيفضلوا على الموبايل ده.')}</p>`,
        buttons: [
          { label: T('Stay', 'البقاء'), value: false },
          { label: T('Exit', 'خروج'), value: true, primary: true }
        ]
      });
    } catch (e) { leave = false; }
    asking = false;
    frozenRoute = '';
    if (leave) {
      leaving = true;
      /* خروج means the app is gone, not one step back inside it: close the window when the platform
         allows it, walk back past every entry the app owns, and blank the page if the app is somehow
         still here, which is what the installed app shows when it closes */
      try { window.close(); } catch (e) {}
      const depth = stack.length + 2 + (onGuard ? 1 : 0);
      setTimeout(function () { try { history.go(-depth); } catch (e) {} }, 30);
      setTimeout(function () { if (!document.hidden) { try { location.replace('about:blank'); } catch (e) {} } }, 400);
      return;
    }
    /* البقاء: he is where he was, and the address is put back to the screen that stayed on screen */
    if (!onGuard) guard();
    try { if (askedHash && location.hash !== askedHash) history.replaceState(ROUTE, '', askedHash); } catch (e) {}
    if (SAD.render) SAD.render();
  }

  /* The guard entry always sits on top: every navigation replaces the entry under it and then puts
     the guard back. So a popstate can only mean one of two things, and both are read from the entry
     we land on, never guessed: landing on the guard means the press came from an entry pushed above
     it (a raw hash change), and we simply re-arm; landing on our own route entry means the guard was
     consumed, which is the press that belongs to the app. Events that carry neither state are hash
     changes and are not door presses. */
  window.addEventListener('popstate', function (e) {
    if (leaving) return;
    /* A press that arrives while the question is on screen closes the question. He stays exactly where
       he was, the address is put back so the screen behind it never changed, and the press does
       something he can see instead of being swallowed. The next press asks again. */
    if (asking) {
      try { history.replaceState(ROUTE, '', askedHash || curHash); } catch (e) {}
      /* the press consumed the guard, so the question's own re-arm puts one back when it closes */
      onGuard = false;
      const box = document.querySelector('#modal-host .modal-bg');
      if (box && box._close) { box._close(false); return; }
      onGuard = false; guard();
      if (SAD.render) SAD.render();
      return;
    }
    const st = e.state;
    /* landed on a guard: a stray entry sat above the guard and this press consumed it. Repair to
       exactly one guard above the app's own entry instead of stacking a second guard, which is what
       used to make the next presses do nothing at all. */
    if (st && st.sad === 'guard') { onGuard = true; own(); guard(); if (SAD.render) SAD.render(); return; }
    /* landed on an entry the app does not own: he is one press from the browser leaving. Put him back
       on an app entry with one guard above it, so the next press is answered by the app. */
    if (!st || !st.sad) { own(); guard(); if (SAD.render) SAD.render(); return; }
    onGuard = false;
    if (stack.length > 1) {
      stack.pop();
      const to = stack[stack.length - 1];
      try { history.replaceState(ROUTE, '', to); } catch (err) {}
      curHash = to;
      if (SAD.render) SAD.render();
      guard();
      return;
    }
    ask();
  });

  /* Every link inside the app is handled by the app. A plain hash link makes the browser push an
     entry of its own, and that entry is a press that undoes nothing: it is what made «المزيد» raise
     the exit question and what made the presses after it do nothing. One press now undoes one thing. */
  document.addEventListener('click', function (e) {
    const a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const to = a.getAttribute('href');
    if (!to || to === '#' || to === location.hash) return;
    if (!SAD.nav) return;
    e.preventDefault();
    SAD.nav(to);
  }, true);

  function boot() {
    stack.length = 0;
    curHash = location.hash || '#/home';
    own(); guard();
    setTimeout(function () { booting = false; curHash = location.hash || curHash; }, 700);
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
