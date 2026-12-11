/* Short tones made with WebAudio. Off by default is not needed: tones are quiet, and the switch is in Settings. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  let ctx = null;
  /* quiet: one switch for someone who wants a still, silent app - it wins over the two
     switches below, and it also stops every animation on the page */
  SAD.quietOn = () => { try { return localStorage.getItem('sad.quiet') === '1'; } catch (e) { return false; } };
  SAD.applyQuiet = () => { try { document.documentElement.classList.toggle('sad-quiet', SAD.quietOn()); } catch (e) { /* silent: a visual class toggle */ } };
  SAD.setQuiet = (on) => {
    try { localStorage.setItem('sad.quiet', on ? '1' : '0'); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ }
    SAD.applyQuiet();
    if (on) { try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) { /* silent: haptics are optional */ } }
  };
  SAD.soundOn = () => { try { return !SAD.quietOn() && localStorage.getItem('sad.sound') !== '0'; } catch (e) { return true; } };
  SAD.setSound = (on) => { try { localStorage.setItem('sad.sound', on ? '1' : '0'); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ } };
  const TONES = { ok: [[660, .09], [880, .12]], tap: [[520, .04]], warn: [[440, .14], [440, .14]], bad: [[330, .2], [220, .28]], connect: [[523, .09], [659, .09], [784, .14]] };
  /* the phone can answer with a short shake; on by default, switch in Settings, nothing happens where the phone cannot do it */
  SAD.hapticOn = () => { try { return !SAD.quietOn() && localStorage.getItem('sad.haptic') !== '0'; } catch (e) { return true; } };
  SAD.setHaptic = (on) => { try { localStorage.setItem('sad.haptic', on ? '1' : '0'); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ } };
  const BUZZ = { ok: [14], tap: [8], warn: [16, 60, 16], bad: [26, 60, 26], connect: [10, 40, 10, 40, 18] };
  SAD.haptic = function (kind) {
    if (!SAD.hapticOn() || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try { navigator.vibrate(BUZZ[kind] || BUZZ.tap); } catch (e) { /* haptics are optional */ }
  };
  SAD.beep = function (kind) {
    if (!SAD.soundOn()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume();
      let t = ctx.currentTime + 0.01;
      (TONES[kind] || TONES.tap).forEach(([f, d]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + d + 0.02); t += d + 0.03;
      });
    } catch (e) { /* audio is optional */ }
  };
  /* the class has to be on <html> before the first paint of the character */
  try { SAD.applyQuiet(); document.addEventListener('DOMContentLoaded', SAD.applyQuiet); } catch (e) { /* silent: a visual class toggle */ }
})();
