/* One voice for the whole app: the phone's own speech engine. No server, no sound files,
   no download, nothing to pay for. Drive mode speaks its alerts with it and the mechanic
   panel speaks its answers with it, so both sound the same and both obey the same switches.
   Quiet mode is absolute silence. The tone switch also silences the panel; drive mode keeps
   its own voice switch as its gate and passes force, because that switch is its own. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  let voices = [];
  let hooked = false;
  let unlocked = false;

  const engine = () => {
    try {
      return (window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function') ? window.speechSynthesis : null;
    } catch (e) { return null; }
  };

  function load() {
    const sp = engine();
    if (!sp) { voices = []; return; }
    try { voices = sp.getVoices() || []; } catch (e) { voices = []; }
    /* Chrome fills the voice list late: when it says the list changed, read it again */
    if (!voices.length && !hooked) {
      hooked = true;
      try { sp.addEventListener('voiceschanged', () => { hooked = false; load(); }); } catch (e) { /* silent: voice list hook: the next speak() re-reads it */ }
    }
  }

  const arabicVoice = () => { load(); return voices.filter((v) => /^ar/i.test(v.lang))[0] || null; };

  SAD.say = {
    can: () => !!engine(),
    /* quiet mode is the app's absolute silence; the tone switch is the app's sound setting */
    quiet: () => !!(SAD.quietOn && SAD.quietOn()),
    allowed: () => (SAD.soundOn ? SAD.soundOn() : true),
    arabic: () => !!arabicVoice(),

    /* iOS starts the speech engine only inside a tap, and an answer arrives a moment later:
       the first tap in the panel runs this silent utterance so the real one is allowed */
    prime() {
      const sp = engine();
      if (!sp || unlocked) return;
      unlocked = true;
      try {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0; u.rate = 2;
        sp.speak(u);
      } catch (e) { SAD.softFail('speech synthesis', e); }
    },

    stop() {
      const sp = engine();
      if (sp) { try { sp.cancel(); } catch (e) { /* silent: cancelling speech: nothing to recover if it refuses */ } }
    },

    /* says what happened: spoken, empty, no-engine, quiet, sound-off, no-arabic, failed.
       Arabic read by a voice that is not Arabic is noise, not speech, so that case is
       refused and the caller shows the honest line instead. */
    speak(text, opts) {
      opts = opts || {};
      const sp = engine();
      if (!sp) return 'no-engine';
      const line = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
      if (!line) return 'empty';
      if (SAD.say.quiet()) return 'quiet';
      if (!opts.force && !SAD.say.allowed()) return 'sound-off';
      const v = arabicVoice();
      if (!v && !opts.anyVoice) return 'no-arabic';
      try {
        if (!opts.keep) sp.cancel();
        const u = new SpeechSynthesisUtterance(line);
        if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = opts.lang || 'ar-EG'; }
        u.rate = opts.rate || 1;
        u.pitch = opts.pitch || 1;
        /* the caller may want to know when the voice finished, so a hands-free loop can listen next */
        let ended = false;
        const done = () => { if (ended) return; ended = true; try { if (opts.onend) opts.onend(); } catch (e) { /* silent: a callback the caller provided: it must not take the app down */ } };
        u.onend = done;
        u.onerror = done;
        sp.speak(u);
        return 'spoken';
      } catch (e) { return 'failed'; }
    }
  };
})();
