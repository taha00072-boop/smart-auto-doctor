/* Speech to text on the phone itself: whisper running inside the page (WASM), the model
   served from this same site, kept in its own Cache Storage (sad-asr-v1) that the service
   worker never deletes, so an app update does not throw it away.
   Nothing here downloads on its own: the panel and Settings ask the user first, then call
   SAD.voiceLocal.download(onProgress). The model files are NOT in the service worker's
   precache list, so people who never use the mic never pay for the download. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T;
  const CACHE = 'sad-asr-v1';
  const ROOT = location.href.replace(/[^/]*$/, ''); // pages sit at the app root
  const ORT = [
      { p: 'vendor/ort/ort-wasm-simd.wasm', n: 10014674 },
      { p: 'vendor/ort/ort-wasm.wasm', n: 9223228 }
  ];
  const MODELS = {
    tiny: { id: 'whisper-tiny', label: T('Tiny', 'تيني'), files: [
      { p: 'models/whisper-tiny/config.json', n: 2248 },
      { p: 'models/whisper-tiny/generation_config.json', n: 3716 },
      { p: 'models/whisper-tiny/preprocessor_config.json', n: 339 },
      { p: 'models/whisper-tiny/tokenizer.json', n: 2480466 },
      { p: 'models/whisper-tiny/tokenizer_config.json', n: 282683 },
      { p: 'models/whisper-tiny/onnx/encoder_model_quantized.onnx', n: 10124910 },
      { p: 'models/whisper-tiny/onnx/decoder_model_merged_quantized.onnx', n: 30727765 }
    ] },
    base: { id: 'whisper-base', label: T('Base', 'بيز'), files: [
      { p: 'models/whisper-base/config.json', n: 2248 },
      { p: 'models/whisper-base/generation_config.json', n: 3776 },
      { p: 'models/whisper-base/preprocessor_config.json', n: 339 },
      { p: 'models/whisper-base/tokenizer.json', n: 2480466 },
      { p: 'models/whisper-base/tokenizer_config.json', n: 282683 },
      { p: 'models/whisper-base/onnx/encoder_model_quantized.onnx', n: 23200850 },
      { p: 'models/whisper-base/onnx/decoder_model_merged_quantized.onnx', n: 53707539 }
    ] }
  };
  const sum = (a) => a.reduce((s, f) => s + f.n, 0);
  const ORT_BYTES = sum(ORT);
  let pipe = null, loading = null, stream = null, rec = null, stopFlag = false;

  const V = (SAD.voiceLocal = {
    CACHE: CACHE,
    model: function () {
      const m = SAD.db && SAD.db.settings && SAD.db.settings.asrModel;
      return m === 'base' ? 'base' : 'tiny';
    },
    setModel: function (m) {
      if (!SAD.db.settings) SAD.db.settings = {};
      SAD.db.settings.asrModel = m === 'base' ? 'base' : 'tiny';
      SAD.save();
      pipe = null; loading = null;
    },
    /* what this model costs to download, in bytes (model + the two onnxruntime files) */
    bytes: function (m) { return sum(MODELS[m || V.model()].files) + ORT_BYTES; },
    mb: function (m) { return Math.round(V.bytes(m) / 1e6); },
    /* ready = every file of the chosen model AND the runtime are in the permanent cache */
    ready: async function (m) {
      try {
        if (!('caches' in window)) return false;
        const c = await caches.open(CACHE);
        const list = MODELS[m || V.model()].files.concat(ORT);
        for (let i = 0; i < list.length; i++) { if (!(await c.match(ROOT + list[i].p))) return false; }
        return true;
      } catch (e) { return false; }
    },
    clear: async function () {
      try { await caches.delete(CACHE); } catch (e) { /* silent: cache cleanup: the next load re-caches */ }
      pipe = null; loading = null;
    },
    /* pull every file once, with real byte progress. Skips what is already there. */
    download: async function (onProgress) {
      const list = MODELS[V.model()].files.concat(ORT);
      const total = sum(list);
      let done = 0;
      const report = () => { try { onProgress && onProgress(done, total); } catch (e) { /* silent: progress reporting only */ } };
      const c = await caches.open(CACHE);
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        const url = ROOT + f.p;
        if (await c.match(url)) { done += f.n; report(); continue; }
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error('http ' + res.status + ' ' + f.p);
        const chunks = [];
        if (res.body && res.body.getReader) {
          const rd = res.body.getReader();
          for (;;) {
            const step = await rd.read();
            if (step.done) break;
            chunks.push(step.value); done += step.value.byteLength; report();
          }
        } else {
          const b = await res.arrayBuffer(); chunks.push(new Uint8Array(b)); done += b.byteLength; report();
        }
        const blob = new Blob(chunks, { type: res.headers.get('content-type') || 'application/octet-stream' });
        await c.put(url, new Response(blob, { headers: { 'Content-Type': blob.type } }));
      }
      report();
      return true;
    },
    /* the engine: transformers.js from vendor/, onnxruntime wasm from vendor/ort/,
       the model from models/<id>/ - all same origin, so it works with no internet */
    engine: async function () {
      if (pipe) return pipe;
      if (loading) return loading;
      loading = (async () => {
        const mod = await import(ROOT + 'vendor/transformers.min.js');
        const env = mod.env;
        env.allowRemoteModels = false;      /* never reach out to a model hub */
        env.allowLocalModels = true;
        env.localModelPath = ROOT + 'models/';
        env.useBrowserCache = false;        /* we keep our own cache */
        try {
          const w = env.backends.onnx.wasm;
          w.wasmPaths = ROOT + 'vendor/ort/';
          w.numThreads = 1;                 /* no cross-origin isolation on a phone page */
          w.proxy = false;
        } catch (e) { /* silent: optional model threading flags: the model loads either way */ }
        const p = await mod.pipeline('automatic-speech-recognition', MODELS[V.model()].id, { quantized: true });
        pipe = p;
        return p;
      })();
      try { return await loading; } catch (e) { loading = null; throw e; }
    },
    /* load the model into memory ahead of time so the first question is not slow */
    warm: function () { V.ready().then((ok) => { if (ok) V.engine().catch(() => {}); }); },
    stop: function () {
      stopFlag = true;
      try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) { /* silent: stopping a recorder that may already be stopped */ }
      try { if (stream) stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* silent: releasing the microphone tracks: the browser releases them on navigation anyway */ }
      stream = null;
    },
    /* record one question, then transcribe it. opts: {onState,onText,onError} */
    listen: function (opts) {
      const o = opts || {};
      const fail = (code) => { try { o.onState && o.onState('done'); } catch (e) { /* silent: a callback the caller provided */ } o.onError && o.onError(code); };
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { fail('nosupport'); return false; }
      V.stop(); stopFlag = false;
      (async () => {
        let s;
        try { s = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); }
        catch (e) { fail(gumCode(e)); return; }
        if (stopFlag) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        const AC = window.AudioContext || window.webkitAudioContext;
        let ac = null, an = null, timer = null, spoke = false, quiet = 0;
        try {
          ac = new AC();
          an = ac.createAnalyser(); an.fftSize = 1024;
          const src = ac.createMediaStreamSource(s);
          src.connect(an);
          const buf = new Float32Array(an.fftSize);
          timer = setInterval(() => {
            an.getFloatTimeDomainData(buf);
            let e = 0; for (let i = 0; i < buf.length; i++) e += buf[i] * buf[i];
            const rms = Math.sqrt(e / buf.length);
            if (rms > 0.02) { spoke = true; quiet = 0; }
            else if (spoke) { quiet += 200; if (quiet >= 900 && rec && rec.state !== 'inactive') rec.stop(); }
          }, 200);
        } catch (e) { SAD.softFail('local speech setup', e); }
        let chunks = [];
        try { rec = new MediaRecorder(s); }
        catch (e) { try { ac && ac.close(); } catch (er) { /* silent: cleaning up the audio context after the recorder refused to start; the failure is reported below */ } V.stop(); fail('failed'); return; }
        rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
        rec.onstop = async () => {
          if (timer) clearInterval(timer);
          try { ac && ac.close(); } catch (e) { /* silent: closing an audio context that may already be closed */ }
          s.getTracks().forEach((t) => t.stop());
          stream = null;
          o.onState && o.onState('thinking');
          const blob = new Blob(chunks, { type: (chunks[0] && chunks[0].type) || 'audio/webm' });
          if (!spoke && blob.size < 2000) { fail('no-speech'); return; }
          try {
            const audio = await decode(blob);
            if (!audio || audio.length < 8000) { fail('no-speech'); return; }
            const p = await V.engine();
            const out = await p(audio, { language: SAD.lang === 'ar' ? 'ar' : 'en', task: 'transcribe' });
            const text = String((out && out.text) || '').trim();
            o.onState && o.onState('done');
            if (!text) { o.onError && o.onError('no-speech'); return; }
            o.onText && o.onText(text);
          } catch (e) {
            o.onState && o.onState('done');
            o.onError && o.onError('failed');
          }
        };
        try { rec.start(); } catch (e) { fail('failed'); return; }
        o.onState && o.onState('listening');
        setTimeout(() => { if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (e) { /* silent: stopping a recorder on a timer: it may have stopped itself */ } } }, 12000);
        /* if the recorder never hands the clip back, say so: no path leaves the panel waiting */
        setTimeout(() => {
          if (!stream) return;
          try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) { /* silent: stopping a recorder that may already be stopped */ }
          try { stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* silent: releasing microphone tracks */ }
          stream = null;
          fail('failed');
        }, 18000);
      })();
      return true;
    }
  });

  /* every getUserMedia refusal has its own reason, and each one gets its own line on screen */
  function gumCode(e) {
    const n = (e && e.name) || '';
    if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError') return 'not-allowed';
    if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return 'not-readable';
    if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return 'no-device';
    return 'failed';
  }

  /* 16 kHz mono float - what whisper wants */
  async function decode(blob) {
    const raw = await blob.arrayBuffer();
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = new AC({ sampleRate: 16000 });
    try {
      const ab = await ac.decodeAudioData(raw);
      const data = ab.getChannelData(0);
      const max = 16000 * 30; // whisper window
      return data.length > max ? data.subarray(0, max) : data;
    } finally { try { ac.close && ac.close(); } catch (e) { /* silent: closing an audio context that may already be closed */ } }
  }
})();
