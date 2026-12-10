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
  let leaving = false;

  const here = () => location.hash || '#/home';

  SAD.stackPush = function (h) {
    if (!h) return;
    if (stack[stack.length - 1] !== h) stack.push(h);
    if (stack.length > 60) stack.splice(0, stack.length - 60);
  };
  SAD.stackLength = function () { return stack.length; };

  /* one entry of our own sits at the bottom of the stack. When it is popped, the back press belongs
     to the door and the app answers it, never the browser. */
  function guard() { try { history.pushState(GUARD, '', location.href); } catch (e) {} }
  function own() { try { history.replaceState(ROUTE, '', location.href); } catch (e) {} }

  async function ask() {
    if (asking) return;
    asking = true;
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
    if (leave) { leaving = true; try { history.back(); } catch (e) {} return; }
    guard();
  }

  /* Nothing in the app pushes an entry except the one guard entry at the bottom, so any popstate
     means that entry was just consumed: the press belongs to the app. Inside the app it undoes one
     screen; at the top it asks the exit question. */
  window.addEventListener('popstate', function () {
    if (leaving) return;
    if (stack.length > 1) {
      stack.pop();
      const to = stack[stack.length - 1];
      try { history.replaceState(ROUTE, '', to); } catch (err) {}
      if (SAD.render) SAD.render();
      guard();
      return;
    }
    ask();
  });

  function boot() { SAD.stackPush(here()); own(); guard(); }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
