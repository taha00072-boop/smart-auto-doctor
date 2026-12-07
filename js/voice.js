/* Voice input for the ask panel. The app sells itself as offline, so this never starts a
   server-based recognizer behind the user's back:
   - on-device recognition (Chrome's SpeechRecognition.available + processLocally) is used
     when the phone has the language pack: nothing leaves the device;
   - when only the old Web Speech path exists, the panel says in one visible line that it
     goes through the browser's online service, and the user decides;
   - when there is no API at all, the mic says so plainly and the text field takes over.
   The answers themselves never touch the network: this file only turns speech into text. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T;
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let rec = null;

  const lang = () => (SAD.lang === 'ar' ? 'ar-EG' : 'en-US');

  const V = (SAD.voice = {
    available: !!Ctor,
    lang: lang,
    /* 'offline' (on the phone) | 'download' (pack available but not on the phone yet)
       | 'net' (browser service, needs internet) | 'none' (no speech API at all) */
    mode: async function () {
      if (!Ctor) return 'none';
      try {
        if (Ctor.available) {
          const st = await Ctor.available({ langs: [lang()], processLocally: true });
          if (st === 'available') return 'offline';
          if (st === 'downloadable' || st === 'downloading') return 'download';
          return 'net';
        }
      } catch (e) { /* older browsers without available(): fall through to the online path */ }
      return 'net';
    },
    /* download the on-device language pack once; after this the mic works with no internet */
    install: async function () {
      try {
        if (Ctor && Ctor.install) return !!(await Ctor.install({ langs: [lang()], processLocally: true }));
      } catch (e) {}
      return false;
    },
    stop: function () {
      if (!rec) return;
      try { rec.stop(); } catch (e) {}
      rec = null;
    },
    /* listen once. opts: {local, onState('listening'|'done'), onText(text), onError(code)} */
    listen: function (opts) {
      const o = opts || {};
      if (!Ctor) { o.onError && o.onError('none'); return false; }
      V.stop();
      let r;
      try { r = new Ctor(); } catch (e) { o.onError && o.onError('failed'); return false; }
      rec = r;
      r.lang = lang();
      r.continuous = false;
      r.interimResults = true;
      r.maxAlternatives = 1;
      /* only force on-device when the pack is really there, otherwise start() throws service-not-allowed */
      try { if (o.local && 'processLocally' in r) r.processLocally = true; } catch (e) {}
      let finalText = '';
      r.onresult = (ev) => {
        let txt = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
        if (ev.results[ev.results.length - 1].isFinal) finalText = txt;
        o.onPartial && o.onPartial(txt.trim());
      };
      r.onerror = (ev) => {
        rec = null;
        o.onState && o.onState('done');
        o.onError && o.onError(ev.error || 'failed');
      };
      r.onend = () => {
        rec = null;
        o.onState && o.onState('done');
        const t = finalText.trim();
        if (t) o.onText && o.onText(t);
      };
      try { r.start(); } catch (e) { o.onState && o.onState('done'); o.onError && o.onError('failed'); return false; }
      o.onState && o.onState('listening');
      return true;
    }
  });
})();
