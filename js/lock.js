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
