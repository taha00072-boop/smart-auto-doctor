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
  /* how many modals or sheets are open, and one history entry per open sheet so a press closes it */
  /* the app is closed and showing its own closed screen: presses stay here, they never walk back
     into the app and never blank the page */
  let closed = false;
  let sheets = 0;
  let closingSheet = false;
  SAD.sheetOpened = function () { sheets++; try { history.pushState({ sad: 'sheet' }, '', location.href); } catch (e) {} };
  SAD.sheetClosed = function () {
    if (sheets > 0) sheets--;
    try { if (history.state && history.state.sad === 'sheet') { closingSheet = true; history.back(); } } catch (e) {}
  };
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

  /* the closed screen: the app's own colours and type, one line, one button back to home */
  function closedScreen() {
    const v = document.querySelector('#view');
    if (!v) return;
    if (v.querySelector('#sad-reopen')) return;
    v.innerHTML = '<div style="min-height:62vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:24px 18px">'
      + '<div style="font-weight:800;font-size:1.05rem;letter-spacing:.4px;color:var(--ink)">Smart Auto Doctor</div>'
      + '<p class="muted" style="max-width:30ch;margin:0;line-height:1.9">' + T('The app is closed. You can close this window from the top, or open it again from here.', 'التطبيق مقفول. تقدر تقفل الشباك من فوق، أو تفتحه تاني من هنا.') + '</p>'
      + '<button class="btn primary" id="sad-reopen" type="button">' + T('Open the app again', 'افتح التطبيق تاني') + '</button>'
      + '</div>';
    const b = v.querySelector('#sad-reopen');
    if (b) b.addEventListener('click', function () {
      closed = false;
      try { history.replaceState(ROUTE, '', '#/home'); } catch (e) {}
      if (SAD.render) SAD.render();
      onGuard = false; guard();
    });
  }

  async function ask() {
    if (asking) return;
    asking = true;
    askedHash = location.hash || curHash;
    frozenRoute = routeOf();
    let leave = false;
    try {
      leave = await SAD.modal({
        title: T('Do you want to close the app?', 'تحب تقفل التطبيق؟'),
        html: `<p class="muted small">${T('Nothing is deleted. Your cars, your jobs and your sheets stay on this phone.', 'مفيش حاجة بتتمسح. عربياتك وشغلك وورقك بيفضلوا على الموبايل ده.')}</p>`,
        door: true,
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
      /* خروج closes the window when the platform lets us. When it does not (a plain Chrome tab), the
         app shows its own closed screen: never a blank page, and never a walk back into the app. */
      try { window.close(); } catch (e) {}
      setTimeout(function () {
        if (document.hidden || !document.body || !document.querySelector('#view')) return;
        leaving = false; closed = true;
        onGuard = false; guard();
        closedScreen();
      }, 150);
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
  /* one owner for both events. A traversal fires popstate and, when the address changed, hashchange
     as well; the render below is skipped for the event the door has already answered, so the screen
     is never drawn twice for one press. */
  let drawnByPress = false;
  window.addEventListener('hashchange', function () {
    if (leaving || closed) return;
    if (drawnByPress) { drawnByPress = false; return; }
    if (SAD.render) SAD.render();
  });
  window.addEventListener('popstate', function (e) {
    if (leaving) return;
    /* closed: the history ends here, so a press puts the guard back and changes nothing */
    if (closed) { onGuard = false; guard(); return; }
    drawnByPress = true;
    setTimeout(function () { drawnByPress = false; }, 0);
    /* the entry under a sheet: the sheet was closed by its own button, so this press is already spent */
    if (closingSheet) { closingSheet = false; onGuard = true; return; }
    /* an open modal or sheet owns the press: it closes, the route does not move and its state stays */
    if (sheets > 0) {
      if (SAD.closeTopSheet && SAD.closeTopSheet()) return;
      /* the count and the screen disagree: trust the screen and answer the press normally */
      sheets = 0;
    }
    /* The question is up: the press changes nothing. The question stays, the app does not move, and
       the app does not close. */
    if (asking) {
      try { history.replaceState(ROUTE, '', askedHash || curHash); } catch (err) {}
      onGuard = false; guard();
      return;
    }
    /* One press is one step back or the question, and nothing else. The guard goes back on top inside
       this handler, synchronously, before anything asynchronous can run: on the installed app the
       moment the browser finishes the history on the app's own entry Android closes the activity and
       no code of ours runs again. So the entry the browser lands on is never left as the last one. */
    if (stack.length > 1) {
      stack.pop();
      const to = stack[stack.length - 1];
      curHash = to;
      try { history.replaceState(ROUTE, '', to); } catch (err) {}
      onGuard = false; guard();
      if (SAD.render) SAD.render();
      return;
    }
    onGuard = false; guard();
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
    /* the screen the app opened on is the first step, so a press from a screen he opened next walks
       back to it instead of raising the question early */
    stack[0] = curHash;
    own(); guard();
    setTimeout(function () { booting = false; curHash = location.hash || curHash; }, 700);
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
