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
      if (!rec) return;
      try { rec.stop(); } catch (e) {}
      rec = null;
    },
    /* listen once. opts: {local, onState('listening'|'done'), onPartial(t), onText(t), onError(code)}
       Every way this can end reaches onError: a recognizer that ends without words, and one
       that never answers at all, both say so instead of leaving the mic lit and silent. */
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
      let finalText = '', settled = false, alive = false, stuck = null, cap = null;
      const clear = () => { try { clearTimeout(stuck); clearTimeout(cap); } catch (e) {} };
      const end = (code) => {
        if (settled) return;
        settled = true; clear(); rec = null;
        o.onState && o.onState('done');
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
          V.listen(o);
          return;
        }
        end(code);
      };
      r.onend = () => {
        if (settled) return;
        settled = true; clear(); rec = null;
        o.onState && o.onState('done');
        const t = finalText.trim();
        if (t) { o.onText && o.onText(t); return; }
        o.onError && o.onError('no-speech');
      };
      try { r.start(); } catch (e) { end('failed'); return false; }
      o.onState && o.onState('listening');
      /* nothing at all after 8s means the recognizer never really started (a webview that
         swallowed the call): say it instead of leaving the button lit */
      stuck = setTimeout(() => { if (!alive && !settled) { try { r.stop(); } catch (e) {} end('no-speech'); } }, 8000);
      /* and a hard cap so a recognizer that keeps the mic open can never hang the panel */
      cap = setTimeout(() => { if (!settled) { try { r.stop(); } catch (e) {} } }, 20000);
      return true;
    }
  });
})();
