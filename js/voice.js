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
  /* every listen() bumps this, so a retry that was queued before the user closed the mic
     cannot open it again behind his back */
  let gen = 0;

  /* Egyptian Arabic first. If the phone's recognizer does not know ar-EG, the next try uses
     plain ar, and the choice is kept for the rest of the session. */
  let langFallback = null;
  const lang = () => langFallback || (SAD.lang === 'ar' ? 'ar-EG' : 'en-US');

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
      gen++;
      if (!rec) return;
      try { rec.stop(); } catch (e) {}
      rec = null;
    },
    /* the mic permission is asked for before the recognizer starts, not while it is already
       running: the browser's dialog takes a second, and a recognizer that is already listening
       gives up with "no speech" while the person is still looking at the dialog.
       'granted' | 'denied' | 'no-device' | 'unknown' */
    permission: async function () {
      try {
        if (navigator.permissions && navigator.permissions.query) {
          const st = await navigator.permissions.query({ name: 'microphone' });
          if (st && st.state === 'granted') return 'granted';
          if (st && st.state === 'denied') return 'denied';
        }
      } catch (e) { /* Firefox and older Safari do not know the microphone name */ }
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'unknown';
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        (stream.getTracks() || []).forEach((t) => { try { t.stop(); } catch (e) {} });
        return 'granted';
      } catch (e) {
        const n = e && e.name ? e.name : '';
        if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') return 'denied';
        if (n === 'NotFoundError' || n === 'DevicesNotFoundError') return 'no-device';
        return 'unknown';
      }
    },
    /* listen once. opts: {local, onState('listening'|'done'), onPartial(t), onText(t), onError(code)}
       Every way this can end reaches onError: a recognizer that ends without words, and one
       that never answers at all, both say so instead of leaving the mic lit and silent. */
    listen: function (opts) {
      const o = opts || {};
      if (!Ctor) { o.onError && o.onError('none'); return false; }
      V.stop();
      const my = gen;
      const tries = o.tries == null ? 2 : Math.max(1, o.tries);
      let attempt = 0;
      const once = () => {
        if (my !== gen) return false;
        attempt++;
        const last = attempt >= tries;
        let r;
        try { r = new Ctor(); } catch (e) { o.onError && o.onError('failed'); return false; }
        rec = r;
        r.lang = lang();
        r.continuous = false;
        r.interimResults = true;
        r.maxAlternatives = 1;
        /* only force on-device when the pack is really there, otherwise start() throws service-not-allowed */
        try { if (o.local && 'processLocally' in r) r.processLocally = true; } catch (e) {}
        let finalText = '', settled = false, alive = false, stuck = null, cap = null;
        const clear = () => { try { clearTimeout(stuck); clearTimeout(cap); } catch (e) {} };
        const end = (code) => {
          if (settled) return;
          settled = true; clear(); rec = null;
          o.onState && o.onState('done');
          /* nothing heard: open the mic again by itself instead of making him tap and speak
             again. A refusal, a missing device or a second silent try does surface. */
          if (code === 'no-speech' && !last && my === gen) {
            o.onState && o.onState('retry');
            o.onRetry && o.onRetry(attempt + 1, tries);
            setTimeout(() => { if (my === gen) once(); }, 280);
            return;
          }
          o.onError && o.onError(code);
        };
        const heard = () => { alive = true; try { clearTimeout(stuck); } catch (e) {} };
        r.onstart = heard;
        r.onaudiostart = heard;
        r.onspeechstart = heard;
        r.onresult = (ev) => {
          heard();
          let txt = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
          if (ev.results[ev.results.length - 1].isFinal) finalText = txt;
          o.onPartial && o.onPartial(txt.trim());
        };
        r.onerror = (ev) => {
          const code = ev && ev.error ? ev.error : 'failed';
          /* ar-EG refused but the phone may still know ar: retry once instead of giving up */
          if (code === 'language-not-supported' && !langFallback && SAD.lang === 'ar') {
            langFallback = 'ar';
            if (settled) return;
            settled = true; clear(); rec = null;
            o.onState && o.onState('done');
            if (my === gen) once();
            return;
          }
          /* a silent first try is worth one more go; a refused mic is not */
          if (code === 'no-speech' && !last) { end('no-speech'); return; }
          end(code);
        };
        r.onend = () => {
          if (settled) return;
          settled = true; clear(); rec = null;
          o.onState && o.onState('done');
          const t = finalText.trim();
          if (t) { o.onText && o.onText(t); return; }
          if (!last && my === gen) {
            o.onState && o.onState('retry');
            o.onRetry && o.onRetry(attempt + 1, tries);
            setTimeout(() => { if (my === gen) once(); }, 280);
            return;
          }
          o.onError && o.onError('no-speech');
        };
        try { r.start(); } catch (e) { end('failed'); return false; }
        o.onState && o.onState('listening');
        /* nothing at all after 12s means the recognizer never really started (a webview that
           swallowed the call): say it instead of leaving the button lit */
        stuck = setTimeout(() => {
          if (alive || settled) return;
          try { r.stop(); } catch (e) {}
          end(last ? 'stuck' : 'no-speech');
        }, 12000);
        /* and a hard cap so a recognizer that keeps the mic open can never hang the panel */
        cap = setTimeout(() => { if (!settled) { try { r.stop(); } catch (e) {} } }, 24000);
        return true;
      };
      return once();
    }
  });
})();
