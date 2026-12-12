/* App core: connection manager, live loop, alerts, router, shell. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const T = SAD.T, $ = SAD.$, esc = SAD.esc;
  SAD.views = {};
  SAD.dtcs = { stored: [], pending: [], permanent: [], at: 0 };
  SAD.live = { buf: {}, last: {}, timer: null, pids: [], extra: new Set(), tick: 0, busy: false, rec: null, trip: null, alerts: {}, subs: [] };
  const MAXBUF = 300;

  SAD.allDtcs = function () {
    const out = [], seen = {};
    ['stored', 'pending', 'permanent'].forEach((k) => (SAD.dtcs[k] || []).forEach((d) => { const key = d.code; if (seen[key]) { seen[key].also.push(k); return; } const o = Object.assign({ status: k, also: [] }, d); seen[key] = o; out.push(o); }));
    return out;
  };
  SAD.faultSystems = function () {
    const s = {};
    SAD.allDtcs().forEach((d) => { const i = SAD.dtcInfo(d.code); i.systems.forEach((sys, idx) => { const e = (s[sys] = s[sys] || { sev: 0, codes: [] }); const sev = idx === 0 ? i.sev : Math.min(i.sev, 2); e.sev = Math.max(e.sev, sev); e.codes.push(d.code); }); });
    return s;
  };


  /* Why the connection failed, in words that tell him what to do next.
     One sentence per real cause; no error codes on screen. */
  SAD.connectWhy = function (e) {
    const m = String((e && (e.message || e.name)) || '') + ' ' + String((e && e.name) || '');
    const pick = (ar, en) => ({ ar: ar, en: en });
    const c = SAD.capabilities ? SAD.capabilities() : {};
    const kindText = () => c.ios
      ? 'المتصفح ده (سفاري على آيفون) مش بيوصل للوصلة. الاتصال على آيفون تجربة بس ومش مدعوم، وممكن ميتوصلش خالص. استخدم وضع التجربة، أو موبايل أندرويد.'
      : c.firefox || c.safari
        ? 'المتصفح ده مش بيدعم الاتصال بالوصلة. افتح التطبيق بكروم أو إيدج.'
        : !c.secure
          ? 'افتح التطبيق من اللينك بتاعه (https) عشان الاتصال يشتغل.'
          : 'المتصفح ده مش بيدعم نوع الوصلة ده. على الموبايل استخدم وصلة BLE 4.0 وكروم.';
    let r;
    if (/cancelled/.test(m)) r = pick('قفلت ليستة الوصلات من غير ما تختار. دوس «جرّب الاتصال تاني» واختار وصلتك من الليستة.', 'You closed the device list without picking one. Press the Bluetooth button again and pick your adapter.')
    else if (/bt_off/.test(m)) r = pick('البلوتوث مقفول على الجهاز ده، أو المتصفح مش شايفه. افتح البلوتوث من إعدادات الموبايل أو الكمبيوتر، واسمح للمتصفح يستخدمه، وجرّب تاني.', 'Bluetooth is off on this device, or the browser cannot see it. Turn Bluetooth on, let the browser use it, then try again.')
    else if (/gesture/.test(m)) r = pick('المتصفح رفض يفتح ليستة الوصلات لأن الضغطة بقت قديمة. دوس «اتصال بوصلة بلوتوث BLE» تاني.', 'The browser would not open the device list because the press was too old. Press the Bluetooth button again.')
    else if (/NotFoundError/.test(m)) r = pick('مختارتش وصلة. دوس «اتصال بوصلة بلوتوث» تاني واختار وصلتك من الليستة اللي المتصفح هيفتحها.', 'No adapter was chosen. Press connect again and pick your adapter from the list.');
    else if (/no_serial_service|no service the app can talk over/.test(m)) r = pick('اتصلنا بالوصلة، بس مش لاقيين الخدمة اللي التطبيق يقدر يتكلم بيها. ده مش معناه إنها وصلة غلط — في وصلات بتستخدم خدمة خاصة. ابعتلنا اسم الوصلة من شاشة الاقتراحات ونشوفها.', 'We reached the adapter but found no service the app can talk over. That does not mean the adapter is wrong: some use a custom service. Send us the adapter name from the suggestion form and we will look at it.');
    else if (/classic/.test(m)) r = pick('الوصلة دي بلوتوث كلاسيك (زي الزرقاء القديمة)، والمتصفح مش بيقدر يفتحها. رجّعها وهات وصلة BLE 4.0.', 'This adapter is classic Bluetooth, which a browser cannot open. Return it and get a BLE 4.0 one.');
    else if (/not available here|unsupported/.test(m)) r = pick(kindText(), 'This adapter type is not available in this browser.');
    else if (/Web Bluetooth is not available/.test(m)) r = pick('المتصفح ده مش بيدعم البلوتوث. افتح التطبيق بكروم على أندرويد.', 'This browser has no Bluetooth support. Open the app in Chrome on Android.');
    else if (/Web Serial is not available/.test(m)) r = pick('المتصفح ده مش بيدعم الكابل. الكابل بيشتغل على كمبيوتر بكروم أو إيدج، مش على الموبايل.', 'This browser cannot use a cable. A cable works on a computer with Chrome or Edge, not on a phone.');
    else if (/Adapter timeout/.test(m)) r = pick('الوصلة مش بترد على الأوامر. طلّعها من الفيشة ودخّلها تاني، واتأكد إن لمبتها شغالة.', 'The adapter is not answering commands. Unplug it, plug it back in, and check its light is on.');
    else if (/did not answer|UNABLE TO CONNECT|BUS INIT/i.test(m)) r = pick('الوصلة شغالة بس العربية مش بترد. افتح الكونتاكت (اللمبات في التابلوه شغالة) وجرّب تاني.', 'The adapter works but the car is not answering. Switch the ignition on and try again.');
    else if (/GATT|NetworkError|SecurityError|disconnected/.test(m)) r = pick('الموبايل فقد الاتصال بالوصلة في النص. قرّب الموبايل من الوصلة وجرّب تاني.', 'The phone lost the adapter mid-way. Move the phone closer and try again.');
    else r = pick('مش قادر أتصل بالوصلة. اتأكد إنها متوصلة ومشغولة، وجرّب تاني.', 'I cannot reach the adapter. Check it is plugged in and on, then try again.');
    return r;
  };
  /* ----- connection steps -----
     What the app is doing, named as it happens. The wait after the device picker is the longest
     silence in the app: the adapter is woken, then the car is asked whether it is there at all, then
     the chassis number and the codes. A screen that says nothing through that reads as broken, so
     each step is reported from the code that actually does the work, never from a timer. */
  SAD.STEPS = ['link', 'adapter', 'protocol', 'vin', 'codes'];
  SAD.connectSteps = null;
  SAD.stepsReset = function () {
    SAD.connectSteps = {};
    SAD.STEPS.forEach((id) => { SAD.connectSteps[id] = { state: 'idle', detail: '' }; });
    SAD.stepsPaint();
  };
  SAD.stepsDone = function () { SAD.connectSteps = null; SAD.stepsPaint(); };
  SAD.stepSet = function (id, state, detail) {
    if (!SAD.connectSteps) SAD.connectSteps = {};
    SAD.connectSteps[id] = { state: state, detail: detail == null ? '' : String(detail) };
    if (state === 'fail') SAD.failedStep = id;
    if (state === 'wait') SAD.nowStep = id;
    SAD.stepsPaint();
  };
  /* Cancel: stops the attempt at the next boundary and closes the session that was opened, so no
     socket and no GATT link is left hanging. The device picker belongs to the phone, not to us, so a
     cancel pressed while it is open takes effect the moment the picker returns. */
  SAD.cancelConnect = async function () {
    if (!SAD.connectSteps) return;
    SAD.connectCancelled = true;
    SAD.stepSet(SAD.nowStep || 'link', 'fail', T('Stopped by you', 'انت وقفت المحاولة'));
    const s = SAD.pendingSession;
    SAD.pendingSession = null;
    if (s) { try { await s.close(); } catch (e) { /* silent: cancelling a link that may already be down */ } }
    SAD.session = null; SAD.setStatus('off');
    SAD.toast(T('The attempt was stopped.', 'المحاولة اتوقفت.'), 'warn');
  };
  const cancelled = () => { const e = new Error('cancelled'); e.cancelled = true; return e; };
  /* paints the panel in place: the connect view is not re-rendered mid-connection, so nothing flickers
     and no input is lost. Absent panel means the user left the screen, and that is fine. */
  SAD.stepsPaint = function () {
    const box = document.getElementById('cprog');
    if (!box) return;
    const st = SAD.connectSteps;
    box.hidden = !st;
    if (!st) return;
    /* a stop button on a stopped attempt offers an action that does nothing: while the attempt runs
       the card carries stop, and once it has stopped it carries the connect action instead */
    const run = !!SAD.connectRunning;
    const stop = box.querySelector('#ccancel'); if (stop) stop.hidden = !run;
    const again = box.querySelector('#cretry'); if (again) again.hidden = run;
    SAD.STEPS.forEach((id) => {
      const row = box.querySelector('[data-step="' + id + '"]');
      if (!row) return;
      const v = st[id] || { state: 'idle', detail: '' };
      row.className = 'cstep ' + v.state;
      /* the state is a word as well as a colour: a dot alone is not readable for everyone, and it
         does not say «done» or «failed» at a glance either */
      const w = row.querySelector('.cstep-s');
      if (w) w.textContent = v.state === 'done' ? T('done', 'تم') : v.state === 'fail' ? T('failed', 'فشل') : v.state === 'wait' ? T('working', 'بيحاول') : '';
      const d = row.querySelector('.cstep-d');
      if (d) d.textContent = v.detail || '';
    });
  };
  /* ----- connection ----- */
  SAD.connected = () => !!SAD.session;
  /* One silent retry before any error is shown: most first-connection failures are a timing
     problem, not a wrong adapter. */
  SAD.connect = async function (kind, opts) {
    SAD.connectCancelled = false; SAD.failedStep = null; SAD.connectRunning = true;
    if (kind === 'emu') { SAD.toast(T('The emulator is gone. Connect a real adapter.', 'المحاكي اتشال. وصّل وصلة حقيقية.'), 'warn'); return false; }
    if (SAD.session) await SAD.disconnect(true);
    if (kind !== 'sim' && kind !== 'emu' && !SAD.license.can('realTransport')) { SAD.toast(T('A license is required for real adapters. Demo mode is free.', 'الاتصال بوصلة حقيقية يحتاج ترخيص. وضع التجربة مجاني.'), 'bad'); SAD.go('license'); return false; }
    let err = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try { const ok = await SAD.connectOnce(kind, opts); SAD.connectRunning = false; if (SAD.stepsPaint) SAD.stepsPaint(); return ok; } catch (e) {
        err = e;
        /* the picker closed with nothing chosen. One calm line, and never a second picker: a
           second requestDevice() needs a fresh press and Chrome refuses it after an await. */
        if (e && e.cancelled) { SAD.connectRunning = false; const w = SAD.connectWhy(e); SAD.lastConnect = { ar: w.ar, en: w.en, kind: kind, at: Date.now(), step: '' }; SAD.stepsPaint && SAD.stepsPaint(); return false; }
        if (e && e.noRetry) break;
        if (attempt === 0) { await SAD.sleep(900); }
      }
    }
    SAD.connectRunning = false;
    const w = SAD.connectWhy(err); SAD.lastConnect = { ar: w.ar, en: w.en, kind: kind, at: Date.now(), step: SAD.failedStep || '' };
    if (SAD.stepsPaint) SAD.stepsPaint();
    if (SAD.track) SAD.track.error('connect_fail', { kind: kind });
    return false;
  };
  SAD.connectOnce = async function (kind, opts) {
    let s = null;
    try {
      SAD.stepsReset();
      s = SAD.createSession(kind, opts); SAD.pendingSession = s; SAD.setStatus('connecting');
      await s.open();
      if (SAD.connectCancelled) throw cancelled();
      const info = await s.identify();
      if (SAD.connectCancelled) throw cancelled();
      SAD.session = s; s.info = info; SAD.lastConnect = null;
      if (!SAD.db.flags) SAD.db.flags = {};
      if (!SAD.db.flags.firstConnectDone) { SAD.db.flags.firstConnectDone = Date.now(); SAD.save(); }
      let v = SAD.db.vehicles.find((x) => (info.vin && x.vin === info.vin) || (opts && opts.def && x.simId === opts.def.simId && s.simulated));
      if (!v) {
        if (SAD.db.vehicles.length >= SAD.license.maxVehicles()) { SAD.toast(T('Vehicle limit reached for your license tier.', 'وصلت للحد الأقصى للسيارات في مستوى ترخيصك.'), 'bad'); await s.close(); SAD.session = null; SAD.setStatus('off'); return false; }
        const d = opts && opts.def;
        v = { id: SAD.uid(), simId: d ? d.simId : null, make: d ? d.make : '', model: d ? d.model : '', year: d ? d.year : '', engine: d ? d.engine : '', trans: d ? d.trans : '', fuel: d ? d.fuel : 'petrol', vin: info.vin || '', plate: '', owner: '', odo: d ? d.odo : '', notes: d ? 'Demo vehicle (simulated)' : '', createdAt: Date.now(), simulated: !!(d && s.simulated) };
        SAD.db.vehicles.push(v);
        if (SAD.track) SAD.track.action('car_added');
      }
      SAD.db.activeVehicleId = v.id; SAD.save();
      SAD.audit({ action: 'Connect (' + s.label + ')', module: 'adapter', newValue: info.protocol, transport: s.label });
      if (SAD.track) SAD.track.action('connect_ok', { kind: kind });
      /* the planner asks the car what it supports and keeps only what the app can decode */
      SAD.live.pids = SAD.readplan.core(s, v.fuel);
      if (!s.simulated || s.kind === 'emu') SAD.live.pids = SAD.live.pids.filter((p) => !p.startsWith('X'));
      SAD.live.buf = {}; SAD.live.last = {}; SAD.live.tick = 0;
      SAD.stepSet('codes', 'wait', '');
      await SAD.readCodes(true);
      SAD.stepSet('codes', 'done', '');
      SAD.pendingSession = null;
      SAD.startLive(); SAD.setStatus('on');
      if (!v.vin && !s.simulated && !(info.vin)) SAD.toast(T('The car did not send its chassis number. Type the car details yourself in Records.', 'العربية مش باعتة رقم الشاسيه. اكتب بيانات العربية بإيدك من السجلات.'));
      return true;
    } catch (e) {
      console.warn(e); SAD.session = null; SAD.pendingSession = null; SAD.setStatus('off');
      try { if (s) await s.close(); } catch (_) { /* silent: closing a session that already failed: the failure above is the one that matters */ }
      throw e;
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    /* back from the background: the lock is gone and the numbers are old until a read happens */
    if (SAD.session && SAD.live.timer) SAD.keepAwake(true);
    if (SAD.session && !SAD.liveIsLive()) SAD.render();
  });
  SAD.disconnect = async function (silent) {
    SAD.stopLive(); if (SAD.live.rec) SAD.stopRecording(); if (SAD.live.trip) SAD.stopTrip();
    if (SAD.session) { SAD.audit({ action: 'Disconnect', module: 'adapter', transport: SAD.session.label }); try { await SAD.session.close(); } catch (e) { /* silent: closing a session that may already be closed */ } }
    SAD.session = null; SAD.dtcs = { stored: [], pending: [], permanent: [], at: 0 }; SAD.live.alerts = {};
    SAD.setStatus('off'); SAD.renderAlerts(); if (!silent) SAD.render();
  };
  /* A dropped link is not a reason to throw away a half-read scan: whatever the car already
     answered stays on screen, marked as stopped, and one button reconnects and reads again. */
  window.addEventListener('sad:transport-lost', () => {
    if (!SAD.session) return;
    SAD.liveWasLost = { at: Date.now(), codes: SAD.allDtcs().map((d) => d.code) };
    SAD.lastConnect = { ar: 'الاتصال بالوصلة انقطع في نص القراءة. قرّب الموبايل من الوصلة، وابعد أي بلوتوث تاني (سماعة أو ساعة)، وجرّب القراءة تاني.', en: 'The adapter connection dropped mid-read. Move the phone closer, keep other Bluetooth devices away, and read again.', at: Date.now() };
    SAD.stopLive(); SAD.keepAwake(false);
    try { SAD.session.close(); } catch (e) { /* silent: closing a session that may already be closed */ }
    SAD.session = null; SAD.setStatus('off');
    SAD.toast(T('The connection dropped. What was already read is still on screen.', 'الاتصال انقطع. اللي اتقرا خلاص لسه على الشاشة.'), 'bad');
    SAD.render();
  });

  SAD.readCodes = async function (quiet) {
    if (!SAD.session) return null;
    /* a read is short, but a phone that locks its screen in the middle of one loses the link */
    SAD.keepAwake(true);
    const prev = new Set(SAD.allDtcs().map((d) => d.code));
    const r = await SAD.session.readDTCs();
    SAD.dtcs = { stored: r.stored || [], pending: r.pending || [], permanent: r.permanent || [], at: Date.now(), errors: r.errors };
    if (!quiet && SAD.track) { SAD.track.action('scan_done', { n: SAD.allDtcs().length }); SAD.track.use('scan'); }
    if (!SAD.live.timer) SAD.keepAwake(false);
    const fresh = SAD.allDtcs().filter((d) => !prev.has(d.code));
    if (!quiet && fresh.length) {
      /* several new codes in one read are one event: say it once */
      const codes = fresh.map((d) => d.code);
      const n = codes.length, pend = fresh.filter((d) => d.status === 'pending').length, conf = n - pend;
      /* the codes themselves are on the screen below; the toast stays one short line */
      const few = n <= 2 ? ': ' + codes.join('، ') : '';
      let msg;
      if (n === 1) msg = pend ? T('New code, waiting for confirmation', 'كود جديد مستني تأكيد') + few : T('New fault code', 'كود عطل جديد') + few;
      else if (conf === 0) msg = T(n + ' new codes, waiting for confirmation', SAD.arCount(n, {one:'كود جديد مستني تأكيد',two:'كودين جداد مستنيين تأكيد',few:'أكواد جديدة مستنية تأكيد',many:'كود جديد مستني تأكيد'})) + few;
      else if (pend === 0) msg = T(n + ' new confirmed codes', SAD.arCount(n, {one:'كود مؤكد جديد',two:'كودين مؤكدين جداد',few:'أكواد مؤكدة جديدة',many:'كود مؤكد جديد'})) + few;
      else msg = T(n + ' new codes, ' + conf + ' of them confirmed', SAD.arCount(n, {one:'كود جديد',two:'كودين جداد',few:'أكواد جديدة',many:'كود جديد'}) + '، منهم ' + SAD.arNum(conf) + ' مؤكد') + few;
      SAD.toast(msg, 'bad');
    }
    SAD.renderAlerts(); SAD.updateNavBadges(); return SAD.dtcs;
  };

  /* one way to read the freeze frame, so every caller also feeds the watcher */
  SAD.readFreeze = async function (frame) {
    if (!SAD.session || !SAD.session.readFreeze) return null;
    let r = null;
    try { r = await SAD.session.readFreeze(frame || 0); } catch (e) { r = null; }
    if (r && SAD.freezewatch) SAD.freezewatch.observe(r);
    SAD.freezeResult = r;
    return r;
  };

  /* ----- screen wake lock ----- */
  /* A phone that locks its screen drops the adapter connection, so the screen is held on while a
     scan or the live readings are running, and the screen says so. */
  SAD.keepAwake = async function (on) {
    try {
      if (on) {
        if (!SAD._wake && navigator.wakeLock && navigator.wakeLock.request) {
          SAD._wake = await navigator.wakeLock.request('screen');
          SAD._wake.addEventListener('release', () => { SAD._wake = null; });
        }
      } else if (SAD._wake) { try { await SAD._wake.release(); } catch (e) { /* silent: screen-wake is a courtesy: the app keeps working without it */ } SAD._wake = null; }
    } catch (e) { SAD._wake = null; }
  };
  SAD.awakeNow = () => !!SAD._wake;

  /* ----- live loop ----- */
  SAD.livePidList = () => Array.from(new Set(SAD.live.pids.concat(Array.from(SAD.live.extra)))).filter((p) => !p.startsWith('X') || (SAD.session && SAD.session.simulated && SAD.session.kind === 'sim'));
  SAD.startLive = function () {
    SAD.stopLive();
    SAD.keepAwake(true);
    const every = SAD.session && SAD.session.simulated ? 800 : 1200;
    SAD.live.timer = setInterval(async () => {
      if (SAD.live.busy || !SAD.session) return; SAD.live.busy = true;
      try {
        const list = SAD.livePidList(); const vals = await SAD.session.readPIDs(list); const t = Date.now();
        SAD.live.tick++;
        list.forEach((id) => { (SAD.live.buf[id] = SAD.live.buf[id] || []).push(vals[id]); if (SAD.live.buf[id].length > MAXBUF) SAD.live.buf[id].shift(); SAD.live.last[id] = vals[id]; });
        SAD.live.lastT = t;
        (SAD.live.ticks = SAD.live.ticks || []).push({ t, v: Object.assign({}, vals) });
        if (SAD.live.ticks.length > 60) SAD.live.ticks.shift();
        if (SAD.live.rec) {
          /* the owner picks how often a sample is kept: the app still reads at its own pace, but a
             recording only stores one line per interval, so an hour is an hour of samples */
          const sec = Math.max(1, +(SAD.db.settings && SAD.db.settings.recSec) || 1);
          const last = SAD.live.rec.samples.length ? SAD.live.rec.samples[SAD.live.rec.samples.length - 1].t : -1e9;
          if (t - SAD.live.rec.t0 - last >= sec * 1000 - 50) {
            SAD.live.rec.samples.push({ t: t - SAD.live.rec.t0, v: Object.assign({}, vals) });
            if (SAD.live.rec.samples.length > 900) SAD.stopRecording();
          }
        }
        if (SAD.live.trip) SAD.live.trip.samples.push({ t, v: Object.assign({}, vals) });
        SAD.checkLiveAlerts(vals);
        if (SAD.live.tick % (SAD.session.simulated ? 8 : 20) === 0) await SAD.readCodes(false);
        if (SAD.views._live && SAD.currentRoute() === 'live') SAD.views._live();
        if (SAD.views._tick) SAD.views._tick();
      } catch (e) { console.warn('live tick', e); } finally { SAD.live.busy = false; }
    }, every);
  };
  SAD.stopLive = function () { clearInterval(SAD.live.timer); SAD.live.timer = null; SAD.keepAwake(false); };
  /* Where a consumption figure came from, in one vocabulary, because the three are not the same
     thing: the car's own fuel-rate reading, an estimate worked out from its sensors, or the
     owner's own fill-ups at the pump. A number never appears without one of these next to it. */
  SAD.fuelSrc = function (method) {
    const m = String(method || '');
    if (m === 'PID 5E') return { kind: 'car', en: 'from the car', ar: 'من العربية', shortEn: 'from the car', shortAr: 'من العربية' };
    if (m === 'fill') return { kind: 'fill', en: 'from your fill-ups', ar: 'من تفويلاتك', shortEn: 'from fill-ups', shortAr: 'من تفويلاتك' };
    if (m === 'MAF estimate' || m === 'engine size estimate') return { kind: 'est', en: 'estimated from the sensors', ar: 'تقديري من الحساسات', shortEn: 'estimated', shortAr: 'تقديري' };
    return { kind: 'est', en: 'estimated', ar: 'تقديري', shortEn: 'estimated', shortAr: 'تقديري' };   /* no source recorded: never claim it was measured */
  };
  /* how long ago the live numbers were refreshed, and whether they can be trusted as live */
  SAD.liveStale = function () { return SAD.live.lastT ? Date.now() - SAD.live.lastT : null; };
  SAD.liveIsLive = function () { const st = SAD.liveStale(); return !!SAD.session && st != null && st < 5000; };
  SAD.checkLiveAlerts = function (vals) {
    const a = {};
    Object.keys(vals).forEach((id) => { const p = SAD.pidById(id), v = vals[id]; if (!p || !p.warn || v == null) return; if (id === '42' && (vals['0C'] || 0) < 300 && SAD.session.kind !== 'sim') return; if ((p.warn[0] != null && v < p.warn[0]) || (p.warn[1] != null && v > p.warn[1])) a[id] = v; });
    const changed = Object.keys(a).sort().join() !== Object.keys(SAD.live.alerts).sort().join();
    /* the out-of-range toast belongs to the live screen; elsewhere it covers content the user is reading */
    if (SAD.currentRoute() === 'live') Object.keys(a).slice(0, 2).forEach((id) => { if (!SAD.live.alerts[id]) SAD.toast(T('Reading out of range: ', 'قراءة خارج الحدود: ') + SAD.L(SAD.pidById(id)) + ' ' + SAD.n(a[id], 1), 'bad'); });
    SAD.live.alerts = a; if (changed) { if (a.length) SAD.live.alertsAt = Date.now(); SAD.renderAlerts(); }
  };
  SAD.stats = function (ids, n) {
    const o = {};
    ids.forEach((id) => { const arr = (SAD.live.buf[id] || []).filter((x) => x != null).slice(-(n || 40)); if (!arr.length) return; o[id] = { avg: arr.reduce((a, b) => a + b, 0) / arr.length, min: Math.min(...arr), max: Math.max(...arr), n: arr.length }; });
    return o;
  };

  /* recording & trip */
  SAD.startRecording = function (name) { SAD.live.rec = { id: SAD.uid(), name: name || '', t0: Date.now(), pids: SAD.livePidList(), samples: [] }; SAD.toast(T('Recording started', 'بدأ التسجيل')); };
  SAD.stopRecording = function () {
    const r = SAD.live.rec; if (!r) return; SAD.live.rec = null;
    if (r.samples.length > 2) { const v = SAD.vehicle(); SAD.db.recordings.push({ id: r.id, vehicleId: v ? v.id : null, ts: r.t0, name: r.name || SAD.fmtDate(r.t0), pids: r.pids, samples: r.samples, simulated: !!(SAD.session && SAD.session.simulated) }); SAD.save(); SAD.toast(T('Recording saved', 'تم حفظ التسجيل')); }
  };
  SAD.startTrip = function () {
    const v = SAD.vehicle();
    SAD.readplan.trip(SAD.session, v && v.fuel).forEach((p) => SAD.live.extra.add(p));
    if (v && v.fuel === 'ev') SAD.live.extra.add('XPWR');
    SAD.live.trip = { t0: Date.now(), samples: [], fuelLevelStart: SAD.live.last['2F'] != null ? SAD.live.last['2F'] : null };
  };
  SAD.stopTrip = function () {
    const tr = SAD.live.trip; SAD.live.trip = null; if (!tr || tr.samples.length < 3) return null;
    const v = SAD.vehicle(); const ev = v && v.fuel === 'ev'; let dist = 0, fuel = 0, kwh = 0; const sums = { '06': [], '07': [] };
    for (let i = 1; i < tr.samples.length; i++) {
      const a = tr.samples[i - 1], b = tr.samples[i]; const dt = (b.t - a.t) / 1000; const spd = b.v['0D'] || 0; dist += (spd * dt) / 3600;
      if (ev) kwh += ((b.v.XPWR || 0) * dt) / 3600;
      else {
        let lph = b.v['5E'];
        if (lph == null && b.v['10'] != null) { const diesel = v && v.fuel === 'diesel'; lph = (b.v['10'] / ((diesel ? 14.5 : 14.7) * (diesel ? 832 : 745) / 1000)) * 3.6; }
        /* a car with no MAF sensor: the air is worked out from the manifold pressure, the engine
           speed and the engine size the owner typed, at a normal 85% filling of the cylinders.
           It is an estimate and the fuel screen says so; the fill-up method stays the truth. */
        if (lph == null && b.v['0B'] != null && b.v['0C'] != null && v && +v.engineL > 0) {
          const diesel = v.fuel === 'diesel';
          const iat = b.v['0F'] != null ? b.v['0F'] : 25;          /* °C, a sane day if the car is silent */
          const gps = (b.v['0C'] / 120) * (+v.engineL) * 0.85 * (b.v['0B'] / (0.287 * (iat + 273.15)));
          lph = (gps / ((diesel ? 14.5 : 14.7) * (diesel ? 832 : 745) / 1000)) * 3.6;
          if (!(lph > 0 && lph < 200)) lph = null;               /* a nonsense number is no number */
        }
        fuel += ((lph || 0) * dt) / 3600;
      }
      ['06', '07'].forEach((k) => { if (b.v[k] != null) sums[k].push(b.v[k]); });
    }
    const dur = (tr.samples[tr.samples.length - 1].t - tr.t0) / 1000; const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const rec = { id: SAD.uid(), vehicleId: v ? v.id : null, ts: tr.t0, dur, dist, fuel, kwh, ev, l100: dist > 0.05 ? (ev ? (kwh / dist) * 100 : (fuel / dist) * 100) : null, avgSpeed: dur ? (dist / dur) * 3600 : 0, stft: avg(sums['06']), ltft: avg(sums['07']), simulated: !!(SAD.session && SAD.session.simulated), method: SAD.live.last['5E'] != null ? 'PID 5E' : (SAD.live.last['10'] != null ? 'MAF estimate' : 'engine size estimate') };
    rec.fuelLevelStart = tr.fuelLevelStart; rec.fuelLevelEnd = SAD.live.last['2F'] != null ? SAD.live.last['2F'] : null;
    SAD.db.trips.push(rec); SAD.save(); return rec;
  };

  /* ----- scan ----- */
  SAD.runScan = async function (progress) {
    const s = SAD.session; if (!s) return null; const v = SAD.vehicle();
    progress && progress(T('Reading adapter and ECUs...', 'قراءة الوصلة والوحدات...'), 0.1);
    const info = await s.identify(); s.info = info;
    try { info.odoRead = await SAD.odoread.read(s); } catch (e) { /* silent: the car may not answer the odometer: the field stays empty on purpose */ } /* car file: the odometer, only if the car answers */
    progress && progress(T('Reading fault codes...', 'قراءة أكواد الأعطال...'), 0.3); await SAD.readCodes(true);
    progress && progress(T('Reading live data...', 'بيقرأ البيانات...'), 0.5);
    const ids = SAD.livePidList(); const n0 = (SAD.live.buf[ids[0]] || []).length;
    const want = SAD.session.simulated ? 8 : 6; const t0 = Date.now();
    while ((SAD.live.buf[ids[0]] || []).length < n0 + want && Date.now() - t0 < 15000) await SAD.sleep(250);
    const stats = SAD.stats(ids, want + 4); const flat = {}; Object.keys(stats).forEach((k) => (flat[k] = stats[k]));
    const prevScans = SAD.db.scans.filter((x) => v && x.vehicleId === v.id);
    let frames = []; try { frames = await SAD.freezewatch.probeFrames(); } catch (e) { SAD.softFail('freeze frames probe', e); }
    const scan = { id: SAD.uid(), vehicleId: v ? v.id : null, ts: Date.now(), transport: s.label, simulated: !!s.simulated, adapter: info.adapter, protocol: info.protocol, vin: info.vin, odoRead: info.odoRead || null,
      dtcs: SAD.allDtcs().map((d) => ({ code: d.code, status: d.status, module: d.module, ecu: d.ecu })), mil: info.status ? info.status.mil : SAD.dtcs.stored.length > 0, stats: flat, samples: (SAD.live.ticks || []).slice(-40).map((x) => ({ t: x.t, v: x.v })), tests: {}, ecus: info.ecus, cal: info.cal || null, frames, freeze: SAD.freezeResult || null, notReported: SAD.readplan.notReported() };
    SAD.db.scans.push(scan); SAD.save(); SAD.audit({ action: 'Full scan', module: 'all', newValue: scan.dtcs.length + ' codes' });
    progress && progress(T('Done', 'تم'), 1); return scan;
  };
  SAD.lastScan = (vid) => SAD.db.scans.filter((x) => x.vehicleId === (vid || (SAD.vehicle() || {}).id)).slice(-1)[0] || null;
  SAD.scansOf = (vid) => SAD.db.scans.filter((x) => x.vehicleId === vid).sort((a, b) => a.ts - b.ts);

  /* ----- alerts / badges ----- */
  /* the strip speaks about the car, so the admin screens (staff, workshop, settings, log)
     never show it: money and customers are not the scan */
  const NO_ALERTBAR = ['staff', 'more', 'about', 'audit', 'license', 'start', 'wshop', 'workshop', 'workshoprep', 'jobs', 'report', 'carreport', 'delivery'];
  SAD.renderAlerts = function () {
    const host = $('#alertbar'); if (!host) return;
    if (NO_ALERTBAR.indexOf(SAD.currentRoute()) >= 0) { host.className = 'alertbar hidden'; host.innerHTML = ''; SAD.reserveAlertBar(); return; }
    const all = SAD.allDtcs(); const crit = all.filter((d) => SAD.dtcInfo(d.code).sev >= 3);
    /* a live out-of-range reading is a moment, not a state: it shows on the live screen and clears itself */
    const fresh = SAD.live.alertsAt && Date.now() - SAD.live.alertsAt < 8000;
    const live = SAD.currentRoute() === 'live' && fresh ? Object.keys(SAD.live.alerts) : [];
    clearTimeout(SAD._abTimer);
    if (SAD.live.alertsAt && fresh) SAD._abTimer = setTimeout(() => { SAD.live.alertsAt = 0; SAD.renderAlerts(); }, 8000 - (Date.now() - SAD.live.alertsAt));
    if (!SAD.session || (!all.length && !live.length)) {
      host.className = 'alertbar' + (SAD.session ? ' ok' : ' hidden');
      /* On the after-the-clear screen the strip is the reading right now and the cards below are
         the history of the clear. Saying only «no codes» above a card that lists the codes that
         came back reads as the app contradicting itself, so here the strip names itself. */
      host.innerHTML = SAD.session ? '✔ ' + (SAD.currentRoute() === 'postclear'
        ? T('Reading now: no fault codes in the modules we reached. What is below is the history of the clear, not this reading.', 'القراءة الحالية: مفيش أكواد أعطال في الوحدات المتاحة. اللي تحت تاريخ المسح، مش القراءة دي.')
        : T('No fault codes in the modules we reached. That does not mean the car is completely healthy.', 'مفيش أكواد أعطال في الوحدات المتاحة. وده مش معناه إن العربية سليمة تماماً.')) : '';
      SAD.reserveAlertBar(); return;
    }
    host.className = 'alertbar ' + (crit.length || live.length ? 'bad' : 'warn');
    const arNum = (n) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
    /* Egyptian plural, not a counted noun bolted onto a number: كود واحد، كودين، ٣ أكواد، ١١ كود */
    const codesAr = (n) => (n === 1 ? 'اتكشف كود عطل واحد' : n === 2 ? 'اتكشف كودين عطل' : n <= 10 ? 'اتكشفت ' + arNum(n) + ' أكواد عطل' : 'اتكشف ' + arNum(n) + ' كود عطل');
    const seriousAr = (n) => (n === 1 ? 'منهم واحد خطير' : n === 2 ? 'منهم اتنين خطيرين' : 'منهم ' + arNum(n) + ' خطير');
    host.innerHTML = `<span class="ab-ic">⚠</span><span>${all.length ? T(all.length === 1 ? '1 fault code detected' : all.length + ' fault codes detected', codesAr(all.length)) + (crit.length ? ' · ' + T(crit.length + ' serious', seriousAr(crit.length)) : '') : ''}${live.length ? ' · ' + T('live reading out of range: ', 'قراءة حية خارج الحدود: ') + live.map((i) => SAD.L(SAD.pidById(i))).join(', ') : ''}</span><a href="#/diagnose" class="btn sm">${T('View', 'عرض')}</a>`;
    SAD.reserveAlertBar();
  };
  /* the bar is pinned over the home list: reserve its height so the last row is never cut,
     and let the list fade into it instead of being sliced by it */
  window.addEventListener('resize', () => { if (SAD.reserveAlertBar) SAD.reserveAlertBar(); });
  SAD.reserveAlertBar = function () {
    const host = $('#alertbar');
    const shown = host && SAD.currentRoute() === 'home' && !host.classList.contains('hidden') && host.innerHTML.trim();
    const h = shown ? Math.round(host.getBoundingClientRect().height) : 0;
    document.documentElement.style.setProperty('--alertH', h ? h + 'px' : '0px');
    SAD.homeFade();
  };
  // the home list fades out at its bottom edge only while there is more to scroll,
  // so a row cut by the fold reads as "more below" and not as a slice
  SAD.homeFade = function () {
    const m = $('#view');
    const on = !!m && SAD.currentRoute() === 'home' && (m.scrollHeight - m.scrollTop - m.clientHeight) > 6;
    document.body.classList.toggle('more-below', on);
  };
  window.addEventListener('scroll', function () { SAD.homeFade(); }, true);
  SAD.updateNavBadges = function () { const n = SAD.allDtcs().length; SAD.$$('[data-badge]').forEach((b) => { b.textContent = n || ''; b.hidden = !n; }); };
  SAD.setStatus = function (st) {
    SAD.status = st; const el = $('#status-pill'); if (!el) return;
    const s = SAD.session; const lab = st === 'connecting' ? T('Connecting...', 'جاري الاتصال...') : st === 'on' && s ? (s.simulated ? T('Demo: connected', 'تجربة: متصل') : T('Connected', 'متصل')) : T('Not connected', 'غير متصل');
    el.className = 'pill ' + (st === 'on' ? (s && s.simulated ? 'demo' : 'ok') : st === 'connecting' ? 'warn' : 'off'); el.textContent = lab;
    /* the words are hidden at the narrowest widths, so they also ride along as the accessible name */
    el.setAttribute('aria-label', lab);
    const vc = $('#veh-chip'); if (vc) vc.textContent = SAD.vehicle() ? SAD.vehicleLabel(SAD.vehicle()) : T('No vehicle', 'لا توجد سيارة');
  };

  /* At the narrowest widths the status pill is a coloured dot with no words on it, so a tap (or
     Enter) says the words it carries. It costs no width: the dot stays 12px and only its hit area
     is grown. At wider widths the pill already shows its text, and a tap just repeats it. */
  (function () {
    const el = $('#status-pill'); if (!el) return;
    const say = (e) => {
      if (e && e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      if (e && e.type === 'click') e.preventDefault();
      const t = (el.textContent || '').trim();
      if (t && SAD.toast) SAD.toast(t);
    };
    el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0');
    el.addEventListener('click', say);
    el.addEventListener('keydown', say);
  })();

  /* ----- shell + router ----- */
  const NAV = [['home', '⌂', 'Home', 'الرئيسية'], ['connect', '⚡', 'Connect', 'الاتصال'], ['diagnose', '✚', 'Diagnose', 'التشخيص'], ['live', '∿', 'Live data', 'البيانات الحية'], ['analysis', '☰', 'Analysis', 'التحليل'], ['car', '◎', 'Car parts map', 'خريطة أجزاء السيارة'], ['fuel', '⛽', 'Fuel', 'الوقود'], ['records', '▤', 'Records', 'السجلات'], ['compat', '✓', 'Compatibility', 'التوافق'], ['license', '🔑', 'License', 'الترخيص'], ['audit', '⌛', 'Audit log', 'سجل العمليات'], ['about', 'ⓘ', 'Settings & help', 'الإعدادات والمساعدة']];
  SAD.currentRoute = () => (location.hash.replace(/^#\/?/, '').split('/')[0] || 'home');
  SAD.navLabel = (r) => { const n = NAV.find((x) => x[0] === r); return n ? T(n[2], n[3]) : ''; };
  
  SAD.render = function () {
    SAD.applyLang();
    let route = SAD.currentRoute(); const arg = location.hash.replace(/^#\/?/, '').split('/')[1];
    /* A hash that is not a screen. An old link we can still honour goes to its real screen and the
       address bar is rewritten, so a reload lands on the same place; anything else gets the plain
       "not here" page, never the home view drawn without the home styling. */
    if (!Object.prototype.hasOwnProperty.call(SAD.views, route)) {
      const ALIAS = SAD.routes.aliases();
      const to = ALIAS[route];
      if (to && SAD.views[to]) {
        route = to;
        try { history.replaceState(null, '', '#/' + to + (arg ? '/' + arg : '')); } catch (e) { /* silent: address bar tidy-up: the screen is already drawn */ }
      }
    }
    const unknown = !Object.prototype.hasOwnProperty.call(SAD.views, route);
    /* which screen was opened, for the owner's panel. One event per navigation, not one per
       render: a screen that redraws itself (a timer, a toast, a new scan) is the same visit, and
       counting each redraw inflated the numbers. The call never blocks the screen. */
    if (SAD.track) {
      if (SAD._trackedRoute !== route) { SAD._trackedRoute = route; SAD.track.screen(route); }
      if (!SAD.track._on) SAD.track.init();
    }
    const nav = $('#nav');
    SAD.renderNav(route);
    $('#lang-btn').textContent = SAD.lang === 'ar' ? 'EN' : 'AR';
    const lic = SAD.license.current();
    const licChip = $('#lic-chip');
    if (licChip) licChip.textContent = lic.active ? SAD.license.tier().toUpperCase() : T('Not activated', 'مش مفعّل');
    SAD.setStatus(SAD.status || 'off'); SAD.renderAlerts(); SAD.updateNavBadges(); SAD.reserveAlertBar();
    const root = $('#view'); SAD.views._live = null; SAD.views._tick = null;
    if (document.body) document.body.classList.toggle('route-start', route === 'start');
    if (document.body) document.body.classList.toggle('route-home', route === 'home');
    if (document.body) document.body.classList.toggle('route-404', unknown);
    try { const hd = document.querySelector('header.top'); if (hd) { const setH = () => document.documentElement.style.setProperty('--hdrH', hd.offsetHeight + 'px'); setH(); if (!hd._roSAD && window.ResizeObserver) { hd._roSAD = new ResizeObserver(setH); hd._roSAD.observe(hd); } } } catch (e) { /* silent: measuring only: a stale header height, not a broken screen */ }
    /* a phone with no license browses the open screens and gets a short locked state for the rest */
    if (SAD.syncActBtn) SAD.syncActBtn();
    document.body.classList.remove('route-locked');
    document.body.classList.remove('route-empty');
    if (SAD.routeOpen && !SAD.routeOpen(route) && !SAD.isActive()) {
      document.body.classList.add('route-locked');
      root.innerHTML = SAD.lockHTML(SAD.navLabel ? SAD.navLabel(route) : '');
      if (SAD.isolateLatin) SAD.isolateLatin(root);
      window.scrollTo(0, 0);
      return;
    }
    const fn = SAD.views[route] || SAD.views.notfound;
    try { fn(root, arg); } catch (e) { console.error(e); root.innerHTML = `<div class="card bad">${T('Something went wrong on this screen. Go back and open it again.', 'حصلت مشكلة في الشاشة دي. جرّب ترجع وتفتحها تاني.')}</div>`; }
    /* every field gets an accessible name: label text if there is one, else its placeholder or the text beside it */
    try { root.querySelectorAll('input:not([type=hidden]),select,textarea').forEach((el) => { if (el.closest('label') || el.getAttribute('aria-label') || (el.id && root.querySelector('label[for="' + el.id + '"]'))) return; const row = el.closest('tr,li,div,p'); const nm = el.getAttribute('placeholder') || el.title || (row ? row.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : ''); if (nm) el.setAttribute('aria-label', nm); }); } catch (e) { /* silent: accessibility naming only: the fields work without it */ }
    if (SAD.isolateLatin) SAD.isolateLatin(document.body);
    root.focus && window.scrollTo(0, 0);
  };
  SAD.boot = function () {
    SAD.applyLang();
    /* a phone with no license opens on the activation page, not on the home screen */
    try {
      const lic = SAD.license.current();
      const first = location.hash.replace(/^#\/?/, '').split('/')[0];
      if (!lic.active && (!first || first === 'home')) location.replace('#/start');
    } catch (e) { /* silent: boot guard: the router runs again on the next hash change */ }
    /* the trial and the demo entry are gone from the app: clear what an older build left */
    try { if (SAD.db.entry) { delete SAD.db.entry; SAD.save(); } if ('trial' in SAD.db) { delete SAD.db.trial; SAD.save(); } } catch (e) { /* silent: a save after a delete: the delete already happened in memory */ }
    $('#lang-btn').addEventListener('click', () => SAD.setLang(SAD.lang === 'ar' ? 'en' : 'ar'));
    window.addEventListener('sad:lang', () => SAD.render());
    window.addEventListener('hashchange', SAD.render);
    $('#alertbar').addEventListener('click', () => {});
    SAD.render();
    if (SAD.track) SAD.track.init();
    /* the license is checked at start, on every return to the app, on coming back online and every
       30 minutes while it stays open: a stop from the panel lands while the owner is watching */
    if (SAD.license && SAD.license.watch) SAD.license.watch();
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      /* A deploy must reach this phone on the next open, so the worker script itself is never taken
         from the HTTP cache, and the app asks for a new worker when it comes back to the front and
         every 30 minutes while it stays open. An update that is ready reloads the page by itself
         (see controllerchange below); if the user is typing, it leaves one reload button instead. */
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
        const ask = () => { try { reg.update(); } catch (e) { /* silent: service-worker update: it retries on the next load */ } };
        ask();
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ask(); });
        setInterval(ask, 30 * 60 * 1000);
      }).catch((e) => console.warn('SW', e));
    }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); SAD.installEvt = e; if (SAD.currentRoute() === 'about') SAD.render(); });
    window.addEventListener('online', () => SAD.updateNet()); window.addEventListener('offline', () => SAD.updateNet()); SAD.updateNet();
  };
  /* A new build landed while the page was open. Take it at once when nothing is being typed
     or read, so nobody tests yesterday's copy and calls it a bug; otherwise leave one button. */
  (function () {
    if (!('serviceWorker' in navigator)) return;
    let took = false;
    /* a first install also fires controllerchange; only an update of an existing worker reloads */
    const hadWorker = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (took || !hadWorker || !navigator.serviceWorker.controller) return;
      took = true;
      let busy = false;
      try {
        busy = !!document.querySelector('.am-bg, .modal, #modal-host:not(:empty), input:focus, textarea:focus');
        /* a half-typed value counts as being busy, even when the field lost focus */
        if (!busy) {
          busy = [].some.call(document.querySelectorAll('input, textarea'), (el) => el.type !== 'hidden' && !!el.value);
        }
      } catch (e) { /* silent: boot guard: the reload happens at most once per session */ }
      /* once per session at most: a reload that comes back to the same page must not loop */
      let done = false;
      try { done = sessionStorage.getItem('sad-sw-reloaded') === '1'; } catch (e) { /* silent: session flag only: losing it costs one extra reload guard, nothing else */ }
      if (!busy && !done && document.visibilityState === 'visible') {
        try { sessionStorage.setItem('sad-sw-reloaded', '1'); } catch (e) { /* silent: session flag only: losing it costs one extra reload guard, nothing else */ }
        try { location.reload(); return; } catch (e) { /* silent: reload guard: if the browser refuses, the page simply stays */ }
      }
      const add = () => {
        if (!document.body || document.getElementById('sw-new')) return;
        const bar = document.createElement('div'); bar.className = 'sw-new'; bar.id = 'sw-new';
        const tx = document.createElement('span'); tx.textContent = T('A new version is ready.', 'فيه نسخة جديدة جاهزة.');
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn sm'; btn.textContent = T('Reload', 'حدّث');
        btn.addEventListener('click', () => location.reload());
        bar.appendChild(tx); bar.appendChild(btn); document.body.appendChild(bar);
      };
      if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
    });
  })();
  /* The chip has to know why there is no internet. A phone joined to the adapter's own Wi-Fi has no
     internet because the workshop told it to, and showing «بدون إنترنت» there reads as a fault in the
     app at the exact moment the app is doing the right thing. */
  SAD.updateNet = () => {
    const n = $('#net-chip'); if (!n) return;
    if (navigator.onLine) { n.textContent = ''; n.hidden = true; return; }
    n.textContent = SAD.onAdapterNet ? T('On the adapter network', 'شغال على شبكة الوصلة') : T('Offline', 'بدون إنترنت');
    n.hidden = false;
  };
})();
