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
  /* In the installed app the page DOES have window.webkitSpeechRecognition, but the WebView has no
     speech service behind it: starting it there takes the whole app down (the phone drops to the
     launcher). So inside the shell the web API is never constructed at all; the phone's own
     recognizer is reached through the native Speech plugin instead. In a real browser the web API
     is the normal path and stays exactly as it was. */
  const cap = window.Capacitor;
  const isNative = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const bridge = function () { try { return (cap && cap.Plugins && cap.Plugins.Speech) || null; } catch (e) { return null; } };
  const Ctor = isNative ? null : (window.SpeechRecognition || window.webkitSpeechRecognition || null);
  const nativeCode = function (e) {
    const c = String((e && (e.code || e.message)) || '');
    if (/denied|permission/i.test(c)) return 'denied';
    if (/no-speech|no_match|timeout/i.test(c)) return 'no-speech';
    if (/network/i.test(c)) return 'network';
    if (/busy|not-readable/i.test(c)) return 'not-readable';
    if (/aborted/i.test(c)) return 'aborted';
    if (/no-device|audio/i.test(c)) return 'no-device';
    if (/unavailable|service/i.test(c)) return 'none';
    return 'failed';
  };
  let rec = null;
  /* every listen() bumps this, so a retry that was queued before the user closed the mic
     cannot open it again behind his back */
  let gen = 0;

  /* Egyptian Arabic first. If the phone's recognizer does not know ar-EG, the next try uses
     plain ar, and the choice is kept for the rest of the session. */
  let langFallback = null;
  const lang = () => langFallback || (SAD.lang === 'ar' ? 'ar-EG' : 'en-US');

  const V = (SAD.voice = {
    available: isNative ? !!bridge() : !!Ctor,
    native: isNative,
    lang: lang,
    /* 'offline' (on the phone) | 'download' (pack available but not on the phone yet)
       | 'net' (browser service, needs internet) | 'none' (no speech API at all) */
    mode: async function () {
      if (isNative) {
        const b = bridge();
        if (!b || !b.isAvailable) return 'none';
        try { const r = await b.isAvailable(); return r && r.available ? 'native' : 'none'; } catch (e) { return 'none'; }
      }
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
      } catch (e) { SAD.softFail('offline speech pack install', e); }
      return false;
    },
    stop: function () {
      gen++;
      if (isNative) { const b = bridge(); try { if (b && b.stop) b.stop(); } catch (e) { /* silent: stopping the native recogniser: it may have ended already */ } return; }
      if (!rec) return;
      try { rec.stop(); } catch (e) { /* silent: stopping the browser recogniser: it may have ended already */ }
      rec = null;
    },
    /* the mic permission is asked for before the recognizer starts, not while it is already
       running: the browser's dialog takes a second, and a recognizer that is already listening
       gives up with "no speech" while the person is still looking at the dialog.
       'granted' | 'denied' | 'no-device' | 'unknown' */
    permission: async function () {
      /* the shell asks the phone for the microphone inside the listen call, so there is nothing to
         check here without triggering a second dialog */
      if (isNative) return 'unknown';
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
        (stream.getTracks() || []).forEach((t) => { try { t.stop(); } catch (e) { /* silent: releasing microphone tracks used only for the permission check */ } });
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
      if (isNative) {
        const b = bridge();
        if (!b || !b.listen) { o.onError && o.onError('none'); return false; }
        V.stop();
        const my = gen;
        let sub = null;
        try { sub = b.addListener ? b.addListener('partial', (ev) => { if (my === gen && ev && ev.text) o.onPartial && o.onPartial(String(ev.text)); }) : null; } catch (e) { /* silent: a partial-results listener: the final result still arrives */ }
        o.onState && o.onState('listening');
        const done = () => { try { if (sub && sub.remove) sub.remove(); } catch (e) { /* silent: removing a listener: a duplicate at worst */ } };
        Promise.resolve(b.listen({ lang: lang() })).then(function (r) {
          done();
          if (my !== gen) return;
          o.onState && o.onState('done');
          const t = r && r.text ? String(r.text).trim() : '';
          if (t) { o.onText && o.onText(t); return; }
          o.onError && o.onError('no-speech');
        }).catch(function (e) {
          done();
          if (my !== gen) return;
          o.onState && o.onState('done');
          o.onError && o.onError(nativeCode(e));
        });
        return true;
      }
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
        try { if (o.local && 'processLocally' in r) r.processLocally = true; } catch (e) { /* silent: the recogniser still starts, just not forced on-device */ }
        let finalText = '', lastPartial = '', settled = false, alive = false, stuck = null, cap = null;
        const clear = () => { try { clearTimeout(stuck); clearTimeout(cap); } catch (e) { /* silent: clearing timers that may already have fired */ } };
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
        const heard = () => { alive = true; try { clearTimeout(stuck); } catch (e) { /* silent: clearing a timer that may already have fired */ } };
        r.onstart = heard;
        r.onaudiostart = heard;
        r.onspeechstart = heard;
        r.onresult = (ev) => {
          heard();
          let txt = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
          if (ev.results[ev.results.length - 1].isFinal) finalText = txt;
          lastPartial = txt;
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
          /* a recognizer that ends without a final result still heard something: the words
             it streamed are the answer. Throwing them away left the field showing the last
             attempt's leftovers, which reads as the mic typing rubbish. */
          const t = (finalText || lastPartial).trim();
          if (t) { o.onText && o.onText(t); return; }
          if (!last && my === gen) {
            o.onState && o.onState('retry');
            o.onRetry && o.onRetry(attempt + 1, tries);
            setTimeout(() => { if (my === gen) once(); }, 280);
            return;
          }
          o.onError && o.onError('no-speech');
        };
        /* a new attempt starts from an empty field: nothing from the attempt before it may
           sit there and be mistaken for what the mic just heard */
        if (attempt > 1) o.onPartial && o.onPartial('');
        try { r.start(); } catch (e) { end('failed'); return false; }
        o.onState && o.onState('listening');
        /* nothing at all after 12s means the recognizer never really started (a webview that
           swallowed the call): say it instead of leaving the button lit */
        stuck = setTimeout(() => {
          if (alive || settled) return;
          try { r.stop(); } catch (e) { /* silent: the recogniser may have stopped itself before the cap */ }
          end(last ? 'stuck' : 'no-speech');
        }, 12000);
        /* and a hard cap so a recognizer that keeps the mic open can never hang the panel */
        cap = setTimeout(() => { if (!settled) { try { r.stop(); } catch (e) { /* silent: the recogniser may have stopped itself before the cap */ } } }, 24000);
        return true;
      };
      return once();
    }
  });
})();
