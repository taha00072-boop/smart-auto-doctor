/* The Android back button. One press is one step inside the app, and the app is left only
   from the home screen - what a phone user expects from any other app.
   The browser's own back button is untouched: this only answers the native shell, which asks
   SAD.hardwareBack() and closes the app only when it says there is nothing left behind. */
(function () {
  const SAD = window.SAD;
  if (!SAD || typeof SAD.render !== 'function') return;

  const trail = [];        /* the screens we came from, oldest first */
  let last = SAD.currentRoute();
  let stepping = false;    /* set while a back step is being drawn, so it is not recorded as a move */

  function draw(route) {
    const h = '#/' + route;
    try { location.replace(h); } catch (e) { location.hash = h; }
    if (location.hash === h) SAD.render();
  }

  /* Every route change that is not a back step remembers the screen we left. A move to a screen
     already on the trail is a step back to it, so whatever came after it drops off. */
  const render0 = SAD.render;
  SAD.render = function () {
    const from = last, to = SAD.currentRoute();
    const out = render0.apply(this, arguments);
    if (to === from) { stepping = false; return out; }
    if (stepping) stepping = false;
    else {
      const i = trail.lastIndexOf(to);
      if (i >= 0) trail.length = i; else trail.push(from);
    }
    last = to;
    return out;
  };

  /* one step back; false means there is nowhere left to go inside the app */
  SAD.back = function () {
    if (trail.length) { stepping = true; draw(trail.pop()); return true; }
    if (SAD.currentRoute() !== 'home') { stepping = true; draw('home'); return true; }
    return false;
  };

  /* asked by the Android shell: 'handled' keeps the app open, 'exit' lets it close */
  SAD.hardwareBack = function () { return SAD.back() ? 'handled' : 'exit'; };
})();
