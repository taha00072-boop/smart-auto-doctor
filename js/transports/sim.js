/* Demo / Simulation transport. Runs on any device with no hardware.
   Everything here is SIMULATED: seeded vehicles, faults with physical effects on live data, fault evolution over time,
   clear/return behaviour, and a few "bidirectional" tests. Also contains an ELM327 emulator that speaks the real adapter
   text protocol, so the Bluetooth/Serial code path can be exercised without hardware. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const pad17 = (s) => (s + '00000000000000000').slice(0, 17);

  SAD.SIM_VEHICLES = [
    { simId: 'corolla', make: 'Toyota', model: 'Corolla', year: 2018, engine: '1.6 L petrol', disp: 1.6, trans: 'CVT', fuel: 'petrol', vin: pad17('SIMTOYC18A'), odo: 84210,
      story: { en: 'Lean mixture with long-term trim high, plus a catalyst code. A misfire may appear later.', ar: 'خليط فقير وتصحيح وقود طويل مرتفع، وكود كاتاليزر. وقد يظهر ميسفاير بعد قليل.' },
      faults: [{ code: 'P0171', state: 'stored', fx: 'lean' }, { code: 'P0420', state: 'pending', fx: 'cat' }],
      evolve: [{ at: 120, code: 'P0300', state: 'pending', fx: 'misfire' }] },
    { simId: 'elantra', make: 'Hyundai', model: 'Elantra', year: 2017, engine: '2.0 L petrol', disp: 2.0, trans: '6-speed automatic', fuel: 'petrol', vin: pad17('SIMHYUE17B'), odo: 121500,
      story: { en: 'Cylinder 1 misfire (rough idle). Watch it spread to random misfire.', ar: 'ميسفاير في الأسطوانة 1 (اهتزاز على السلانسيه). ويتحول لميسفاير عشوائي مع الوقت.' },
      faults: [{ code: 'P0301', state: 'stored', fx: 'misfire' }], evolve: [{ at: 75, code: 'P0300', state: 'pending', fx: 'misfire' }] },
    { simId: 'f3', make: 'BYD', model: 'F3', year: 2019, engine: '1.5 L petrol', disp: 1.5, trans: '5-speed manual', fuel: 'petrol', vin: pad17('SIMBYDF319'), odo: 96800,
      story: { en: 'Engine never reaches normal temperature (thermostat) and an intake air temperature sensor circuit fault.', ar: 'المحرك لا يصل لحرارة التشغيل (ثرموستات) وعطل في دائرة حساس حرارة الهواء.' },
      faults: [{ code: 'P0128', state: 'stored', fx: 'thermo' }, { code: 'P0113', state: 'stored', fx: 'iat_open' }], evolve: [] },
    { simId: 'atto3', make: 'BYD', model: 'Atto 3', year: 2023, engine: 'Battery-electric', disp: 0, trans: 'Single-speed', fuel: 'ev', vin: pad17('SIMBYDA323'), odo: 18400,
      story: { en: 'High-voltage isolation fault and a weak 12 V supply. SIMULATED data only: real EV access needs OEM protocols.', ar: 'عطل عزل في الجهد العالي وجهد 12 فولت ضعيف. بيانات محاكاة فقط: الوصول الحقيقي للسيارات الكهربائية يحتاج بروتوكول الشركة.' },
      faults: [{ code: 'P0AA6', state: 'stored', fx: 'hv_iso' }, { code: 'P0A94', state: 'pending', fx: 'lowvolt' }], evolve: [{ at: 150, code: 'P0A7F', state: 'pending', fx: 'hv_deg' }] },
    { simId: 'cerato', make: 'Kia', model: 'Cerato', year: 2016, engine: '1.6 L petrol', disp: 1.6, trans: '6-speed automatic', fuel: 'petrol', vin: pad17('SIMKIAC16D'), odo: 143900,
      story: { en: 'Showcase: faults in many systems (engine voltage, ABS, EPS, SRS, BCM, HVAC, TPMS, TCM) to try the car schematic.', ar: 'عرض شامل: أعطال في أنظمة كثيرة (جهد المحرك، ABS، EPS، SRS، BCM، التكييف، TPMS، القير) لتجربة رسم السيارة.' },
      faults: [{ code: 'P0562', state: 'stored', fx: 'lowvolt' }, { code: 'C0035', state: 'stored', fx: 'none' }, { code: 'C0545', state: 'pending', fx: 'none' }, { code: 'B0001', state: 'stored', fx: 'none' },
        { code: 'B1000', state: 'stored', fx: 'none' }, { code: 'B1471', state: 'stored', fx: 'none' }, { code: 'C0750', state: 'pending', fx: 'none' }, { code: 'P0741', state: 'stored', fx: 'tcc' }], evolve: [] },
    { simId: 'sunny', make: 'Nissan', model: 'Sunny', year: 2019, engine: '1.5 L petrol', disp: 1.5, trans: '4-speed automatic', fuel: 'petrol', vin: pad17('SIMNISS19E'), odo: 67300,
      story: { en: 'Torque converter clutch problem: RPM stays high on the highway.', ar: 'مشكلة في قابض محول العزم: تبقى الدورات عالية على الطريق السريع.' },
      faults: [{ code: 'P0741', state: 'stored', fx: 'tcc' }, { code: 'P0700', state: 'stored', fx: 'none' }], evolve: [{ at: 100, code: 'P0730', state: 'pending', fx: 'tcc' }] },
    { simId: 'mg5', make: 'MG', model: '5', year: 2022, engine: '1.5 L petrol', disp: 1.5, trans: 'CVT', fuel: 'petrol', vin: pad17('SIMMG5H22F'), odo: 32100,
      story: { en: 'Nearly healthy car: only a pending EVAP code (probably the fuel cap). Good baseline for comparison.', ar: 'سيارة سليمة تقريباً: كود EVAP معلق فقط (غالباً غطاء البنزين). مناسبة كخط أساس للمقارنة.' },
      faults: [{ code: 'P0455', state: 'pending', fx: 'none' }], evolve: [] }
  ];

  const SUPPORT_ICE = ['04', '05', '06', '07', '0B', '0C', '0D', '0E', '0F', '10', '11', '14', '15', '1F', '21', '2F', '31', '33', '42', '46', '49', '5C'];
  const SUPPORT_EV = ['0D', '42', '46', '49'];

  class SimCar {
    constructor(def) {
      this.def = def; this.ev = def.fuel === 'ev';
      this.t0 = performance.now(); this.off = 0; this.mode = 'idle'; this.speed = 0; this.accel = 0;
      this.dist = 0; this.last = 0; this.rand = SAD.rng(def.vin.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
      this.faults = def.faults.map((f) => Object.assign({ active: true, since: 0 }, f));
      (def.evolve || []).forEach((e) => (e.done = false));
      this.evolve = (def.evolve || []).map((e) => Object.assign({}, e, { done: false }));
      this.distSinceClear = 1200; this.fanTest = 0; this.supported = this.ev ? SUPPORT_EV.slice() : SUPPORT_ICE.slice();
    }
    now() { return (performance.now() - this.t0) / 1000 + this.off; }
    advance(sec) { this.off += sec; }
    step() {
      const n = this.now(); let dt = Math.min(2, Math.max(0, n - this.last)); this.last = n;
      const target = this.mode === 'idle' ? 0 : this.mode === 'city' ? Math.max(0, 30 + 28 * Math.sin(n / 7)) : 100 + 7 * Math.sin(n / 11);
      const prev = this.speed; const maxd = (target > this.speed ? 7 : 12) * dt;
      this.speed += Math.max(-maxd, Math.min(maxd, target - this.speed));
      this.accel = dt > 0 ? (this.speed - prev) / 3.6 / dt : 0;
      const dkm = (this.speed * dt) / 3600; this.dist += dkm; this.distSinceClear += dkm;
      this.evolve.forEach((e) => { if (!e.done && n >= e.at) { e.done = true; if (!this.faults.some((f) => f.code === e.code)) this.faults.push({ code: e.code, state: e.state || 'pending', fx: e.fx || 'none', active: true, since: n, fresh: true }); } });
      this.faults.forEach((f) => {
        if (f.state === 'pending' && f.active && n - (f.since || 0) > 90 && f.since > 0) f.state = 'stored';
        if (f.state === 'hidden' && f.active && n >= f.returnAt) { f.state = 'pending'; f.since = n; f.fresh = true; }
        /* a repaired fault stops being reported after a short simulated drive, the way a real car drops a code it no longer sees */
        if (!f.active && f.healAt && (f.state === 'stored' || f.state === 'pending') && n >= f.healAt) f.state = 'hidden';
      });
    }
    fxSet() { const s = new Set(); this.faults.forEach((f) => { if (f.active && f.fx && f.fx !== 'none') s.add(f.fx); }); return s; }
    values() {
      this.step();
      const n = this.now(), r = this.rand, fx = this.fxSet(), d = this.def, s = this.speed, v = {};
      const noise = (a) => (r() - 0.5) * 2 * a;
      const warm = Math.min(1, n / 150);
      let ect = 38 + 52 * Math.pow(warm, 0.8); if (fx.has('thermo')) ect = Math.min(ect, 66 + noise(1.5)); ect += noise(0.4);
      let load = 19 + s * 0.38 + noise(1.2) + (fx.has('misfire') ? 4 : 0);
      let rpm = s < 1 ? 740 + 150 * (1 - warm) + 35 * Math.sin(n * 0.7) + noise(10) : 1050 + s * 21 + noise(25);
      if (fx.has('tcc') && s > 60) rpm += 650;
      if (fx.has('misfire')) rpm += (r() < 0.25 ? noise(160) : noise(35));
      rpm = Math.max(0, Math.min(6800, rpm));
      const thr = Math.min(100, 13.5 + s * 0.28 + noise(0.6) + Math.max(0, this.accel) * 3);
      let maf = (rpm / 120) * (d.disp || 1.5) * 1.184 * (0.22 + 0.65 * load / 100) + noise(0.12);
      let stft = 1.6 * Math.sin(n * 2.1) + noise(0.8), ltft = 1.8 + noise(0.2);
      if (fx.has('lean')) { ltft += 14 + Math.sin(n / 9); stft += 4 + noise(1.5); maf *= 0.97; }
      if (fx.has('lean_maf')) { maf *= 0.82; ltft += 12; }
      if (fx.has('misfire')) { stft += 5 + noise(4); }
      const o2sw = 0.45 + 0.4 * Math.sin(n * 2 * Math.PI * 0.9) + noise(0.04);
      let o2a = o2sw + (fx.has('lean') ? -0.12 : 0) + (fx.has('misfire') && r() < 0.2 ? 0.45 : 0);
      let o2b = fx.has('cat') ? 0.45 + 0.38 * Math.sin(n * 2 * Math.PI * 0.8 + 0.8) + noise(0.05) : 0.66 + noise(0.025);
      let volt = (this.ev ? 13.5 : 14.1) + noise(0.06) - load * 0.003;
      if (fx.has('lowvolt')) volt = 12.05 + noise(0.12) - load * 0.004;
      const iat = fx.has('iat_open') ? -40 : 33 + 6 * warm + noise(0.3);
      v['04'] = Math.max(0, Math.min(100, load)); v['05'] = ect; v['06'] = stft; v['07'] = ltft; v['0B'] = 30 + load * 0.75;
      v['0C'] = rpm; v['0D'] = Math.round(s); v['0E'] = 11 + load * 0.12 + noise(0.8); v['0F'] = iat; v['10'] = Math.max(0, maf);
      v['11'] = thr; v['14'] = Math.max(0.02, Math.min(0.98, o2a)); v['15'] = Math.max(0.02, Math.min(0.98, o2b));
      v['1F'] = Math.round(n); v['21'] = this.faults.some((f) => f.state === 'stored' && f.active) ? 140 + Math.round(this.dist) : 0;
      v['2F'] = Math.max(5, 56 - this.dist * 0.12); v['31'] = Math.round(this.distSinceClear); v['33'] = 99; v['42'] = volt; v['46'] = 31;
      v['49'] = Math.min(100, thr * 0.92); v['5C'] = ect + 6;
      if (this.ev) {
        const deg = fx.has('hv_deg') ? 2.4 : 1;
        const soc = Math.max(3, 74 - this.dist * 0.16 * deg);
        const pwr = s < 1 ? 0.9 : 2 + s * 0.085 + this.accel * 9 + noise(0.8);
        const hvv = 386 - (100 - soc) * 0.72 - Math.max(0, pwr) * 0.1 + noise(0.4) - (fx.has('hv_deg') ? 8 : 0);
        v.XSOC = soc; v.XHVV = hvv; v.XHVA = (pwr * 1000) / hvv; v.XBTX = 29 + Math.min(10, this.dist * 0.2) + (Math.abs(pwr) / 20) + noise(0.2); v.XPWR = pwr;
        v['0C'] = 0; v['05'] = 0; v['10'] = 0;
      }
      return v;
    }
    dtcState(kind) {
      this.step();
      const arr = [];
      this.faults.forEach((f) => {
        if (f.state === 'hidden') return;
        const info = SAD.dtcInfo(f.code);
        const sys = info.systems[0];
        const module = { engine: 'ECM', tcm: 'TCM', abs: 'ABS', srs: 'SRS', bcm: 'BCM', eps: 'EPS', hvac: 'HVAC', tpms: 'TPMS', ev: 'BMS/VCU', network: 'Gateway' }[sys] || 'ECM';
        const emission = (sys === 'engine' || sys === 'tcm') && info.sev >= 2;
        if (kind === 'stored' && f.state === 'stored') arr.push({ code: f.code, module, ecu: 'SIM', simulated: true });
        if (kind === 'pending' && f.state === 'pending') arr.push({ code: f.code, module, ecu: 'SIM', simulated: true });
        if (kind === 'permanent' && f.state === 'stored' && f.active && emission && f.since === 0 && info.sev >= 3) arr.push({ code: f.code, module, ecu: 'SIM', simulated: true });
      });
      return arr;
    }
  }

  const TESTS = [
    { id: 'fan', module: 'ECM', en: 'Cooling fan on (high speed, 10 s)', ar: 'تشغيل مروحة التبريد (سرعة عالية، 10 ثواني)', cond: { en: 'Vehicle stationary, engine idling or off.', ar: 'السيارة واقفة والمحرك دائر أو مطفي.' } },
    { id: 'purge', module: 'ECM', en: 'EVAP purge valve pulse', ar: 'نبضة صمام تنقية EVAP', cond: { en: 'Vehicle stationary, engine idling.', ar: 'السيارة واقفة والمحرك دائر.' } },
    { id: 'abspump', module: 'ABS', en: 'ABS pump motor run (short)', ar: 'تشغيل موتور طلمبة ABS (قصير)', cond: { en: 'Vehicle stationary, brake pedal released.', ar: 'السيارة واقفة والفرامل مفكوكة.' } },
    { id: 'lights', module: 'BCM', en: 'Hazard lights flash (5 s)', ar: 'وميض الفلاشر (5 ثواني)', cond: { en: 'Vehicle stationary.', ar: 'السيارة واقفة.' } },
    { id: 'acclutch', module: 'HVAC', en: 'A/C compressor clutch engage', ar: 'تشغيل قابض كمبروسر التكييف', cond: { en: 'Vehicle stationary, engine idling.', ar: 'السيارة واقفة والمحرك دائر.' } }
  ];
  SAD.SIM_TESTS = TESTS;

  class SimSession {
    constructor(def) {
      this.kind = 'sim'; this.simulated = true; this.label = 'Demo / Simulation'; this.def = def; this.car = new SimCar(def);
      this.supportsBidirectional = true; this.opened = false;
    }
    async open() { await SAD.sleep(250); this.opened = true; }
    async close() { this.opened = false; }
    async identify() {
      await SAD.sleep(300);
      const mods = ['ECM'].concat(this.def.fuel === 'ev' ? ['BMS', 'VCU', 'MCU', 'OBC', 'DC/DC'] : ['TCM']).concat(['ABS', 'SRS', 'BCM', 'EPS', 'HVAC', 'TPMS']);
      const ecus = mods.map((m, i) => ({ id: 'SIM' + (i + 1), module: m, simulated: true }));
      const status = { mil: this.car.faults.some((f) => f.state === 'stored'), count: this.car.faults.filter((f) => f.state === 'stored').length };
      return { vin: this.def.vin, protocol: 'Simulated (ISO 15765-4 CAN style)', adapter: 'Built-in simulator', ecus, supported: this.car.supported, status, simulated: true,
        cal: { calid: ['SIM-CALID-0000'], cvn: ['SIM0000'], ecuName: ['ECM (simulated)'], answered: true, ecus: ['ECM'], simulated: true } };
    }
    async status() { const n = this.car.faults.filter((f) => f.state === 'stored').length; return { mil: n > 0, count: n }; }
    async readDTCs() { await SAD.sleep(180); return { stored: this.car.dtcState('stored'), pending: this.car.dtcState('pending'), permanent: this.car.dtcState('permanent') }; }
    async readMode06() {
      await SAD.sleep(250); const codes = this.car.dtcState('stored').concat(this.car.dtcState('pending')).map((d) => d.code);
      const n = (this.car.def && this.car.def.disp) > 0 && (this.car.def.disp <= 2.2) ? 4 : 6; const tests = []; const supported = [];
      for (let c = 1; c <= n; c++) { const mid = 0xA0 + c; supported.push(mid); const hit = codes.indexOf('P030' + c) >= 0 || (codes.indexOf('P0300') >= 0 && c === 1); const demo = c === 1 || c === 3; const cur = hit ? 38 + c : demo ? (c === 1 ? 39 : 26) : 0, avg = hit ? 21 + c : demo ? (c === 1 ? 22 : 14) : 0;
        [[0x0B, avg], [0x0C, cur]].forEach(([tid, v]) => tests.push({ mid, tid, uas: 0x01, value: v, min: 0, max: 20, raw: [mid, tid, 1, 0, v, 0, 0, 0, 20].map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ') })); }
      return { supported, tests, simulated: true, answered: true };
    }
    async linkStability(n) { n = n || 10; await SAD.sleep(60 * n); if (this.muted) return { asked: n, answered: 0, failed: n, avgMs: null, simulated: true }; const lost = this.flaky ? 3 : 0; return { asked: n, answered: n - lost, failed: lost, avgMs: 38 + (this.flaky ? 90 : 0), simulated: true }; }
    setLink(kind) { this.muted = kind === 'muted'; this.flaky = kind === 'flaky'; }
    async readReadiness() {
      await SAD.sleep(120); const codes = this.car.dtcState('stored'); const diesel = /diesel/.test(String(this.car.def && this.car.def.fuel));
      const A = (codes.length ? 0x80 : 0) | Math.min(codes.length, 0x7f);
      let B = 0b00000111 | (diesel ? 0b00001000 : 0);
      const C = diesel ? 0b11101010 : 0b11100111; let D = 0b00000100;
      /* a real car resets its monitors when the codes are cleared, then finishes them again as you drive */
      if (this.car.cleared) {
        const t = this.car.now() - (this.car.clearAt || 0);
        D = 0;
        [[20, 4], [40, 5], [60, 6]].forEach(([sec, bit]) => { if (t < sec) B |= 1 << bit; });
        [[120, 5], [180, 6], [240, 0], [300, 2], [360, 1], [420, 7], [600, 3]].forEach(([sec, bit]) => { if (t < sec) D |= 1 << bit; });
      }
      const r = SAD.readiness.decode([A, B, C, D]); if (r) r.simulated = true; return r;
    }
    async readFreeze() {
      await SAD.sleep(150); const codes = this.car.dtcState('stored'); if (!codes.length) return { dtc: null, values: {}, supported: [], simulated: true };
      const v = this.car.values(); const ids = ['04', '05', '06', '07', '0B', '0C', '0D', '0F', '10', '11', '2F', '42']; const values = {}; ids.forEach((id) => { if (v[id] !== undefined) values[id] = v[id]; });
      return { dtc: codes[0].code, values, supported: ids, simulated: true };
    }
    async readPIDs(list) { await SAD.sleep(15); const v = this.car.values(); const o = {}; list.forEach((id) => (o[id] = v[id] === undefined ? null : v[id])); return o; }
    async supportedPIDs() { return this.car.supported; }
    async clearDTCs() {
      await SAD.sleep(300); const n = this.car.now();
      this.car.faults.forEach((f) => { if (f.active) { f.state = 'hidden'; f.returnAt = n + 25; } });
      this.car.faults = this.car.faults.filter((f) => f.active);
      this.car.distSinceClear = 0; this.car.cleared = true; this.car.clearAt = n; return { ok: true };
    }
    /* demo controls */
    setMode(m) { this.car.mode = m; }
    advance(sec) { this.car.advance(sec); }
    injectFault(code, fx) { if (!this.car.faults.some((f) => f.code === code)) this.car.faults.push({ code, state: 'pending', fx: fx || 'none', active: true, since: this.car.now(), fresh: true }); }
    repair(code) { const f = this.car.faults.find((x) => x.code === code); if (f) { f.active = false; f.healAt = this.car.now() + 90; } return !!f; }
    repairAll() { const t = this.car.now() + 90; this.car.faults.forEach((f) => { f.active = false; f.healAt = t; }); }
    async runTest(id) { await SAD.sleep(600); return { ok: true, note: 'Simulated actuator command executed.' }; }
  }

  /* ---- ELM327 emulator (text protocol over a fake byte transport) ---- */
  const ENC = {
    '04': (v) => [Math.round(v * 2.55)], '05': (v) => [Math.round(v + 40)], '06': (v) => [Math.round(v * 1.28 + 128)], '07': (v) => [Math.round(v * 1.28 + 128)],
    '0B': (v) => [Math.round(v)], '0C': (v) => { const n = Math.round(v * 4); return [n >> 8, n & 255]; }, '0D': (v) => [Math.round(v)], '0E': (v) => [Math.round((v + 64) * 2)],
    '0F': (v) => [Math.round(v + 40)], '10': (v) => { const n = Math.round(v * 100); return [n >> 8, n & 255]; }, '11': (v) => [Math.round(v * 2.55)],
    '14': (v) => [Math.round(v * 200), 128], '15': (v) => [Math.round(v * 200), 128], '1F': (v) => [(v >> 8) & 255, v & 255], '21': (v) => [(v >> 8) & 255, v & 255],
    '2F': (v) => [Math.round(v * 2.55)], '31': (v) => [(v >> 8) & 255, v & 255], '33': (v) => [Math.round(v)], '42': (v) => { const n = Math.round(v * 1000); return [n >> 8, n & 255]; },
    '46': (v) => [Math.round(v + 40)], '49': (v) => [Math.round(v * 2.55)], '5C': (v) => [Math.round(v + 40)]
  };
  const hx = (a) => a.map((b) => (b & 255).toString(16).toUpperCase().padStart(2, '0')).join('');
  class ElmEmulatorTransport {
    constructor(def) { this.label = 'ELM327 emulator (protocol test)'; this.car = new SimCar(def); this.def = def; this.onData = null; this.mil = true; }
    async open() { await SAD.sleep(100); }
    async close() {}
    _frames(hdr, data) {
      if (data.length <= 7) return [hdr + hx([data.length].concat(data))];
      const out = [hdr + hx([0x10 | (data.length >> 8), data.length & 255].concat(data.slice(0, 6)))]; let sn = 1;
      for (let i = 6; i < data.length; i += 7) { out.push(hdr + hx([0x20 | (sn++ & 15)].concat(data.slice(i, i + 7), [0, 0, 0, 0, 0, 0, 0]).slice(0, 8))); }
      return out;
    }
    _enc(code) { const L = 'PCBU'.indexOf(code[0]); const d1 = parseInt(code[1], 10); const w = (L << 14) | (d1 << 12) | parseInt(code.slice(2), 16); return [w >> 8, w & 255]; }
    async write(str) {
      const cmd = str.replace(/[\r\n\s]+/g, '').toUpperCase(); let out = [];
      const c = this.car, v = c.values();
      if (cmd === 'ATZ') out = ['ELM327 v1.5'];
      else if (/^AT(E0|L0|S0|H1|AT1|SP0)$/.test(cmd)) out = ['OK'];
      else if (cmd === 'ATDPN') out = ['A6'];
      else if (cmd === 'ATI') out = ['ELM327 v1.5 (emulator)'];
      else if (cmd === 'ATRV') out = ['12.6V'];
      else if (/^01[0-9A-F]{2}$/.test(cmd)) {
        const pid = cmd.slice(2), n = parseInt(pid, 16);
        if (pid === '00' || pid === '20' || pid === '40' || pid === '60') {
          const base = n; let mask = [0, 0, 0, 0];
          for (let i = 1; i <= 32; i++) { const id = (base + i).toString(16).toUpperCase().padStart(2, '0'); if (c.supported.indexOf(id) >= 0 || (i === 32 && base === 0 && c.supported.some((x) => parseInt(x, 16) > 0x20))) mask[(i - 1) >> 3] |= 0x80 >> ((i - 1) & 7); }
          out = this._frames('7E8', [0x41, n].concat(mask));
          if (pid === '00') out = out.concat(this._frames('7E9', [0x41, 0, 0x80, 0, 0, 0]));
        } else if (pid === '01') { const cnt = c.faults.filter((f) => f.state === 'stored').length; out = this._frames('7E8', [0x41, 1, (cnt ? 0x80 : 0) | cnt, 7, 0xe5, 0]); }
        else if (ENC[pid] && c.supported.indexOf(pid) >= 0) out = this._frames('7E8', [0x41, n].concat(ENC[pid](v[pid])));
        else out = ['NO DATA'];
      } else if (cmd === '0902') {
        const vin = Array.from(this.def.vin).map((ch) => ch.charCodeAt(0));
        out = this._frames('7E8', [0x49, 0x02, 0x01].concat(vin));
      } else if (cmd === '03' || cmd === '07' || cmd === '0A') {
        const kind = { '03': 'stored', '07': 'pending', '0A': 'permanent' }[cmd], resp = { '03': 0x43, '07': 0x47, '0A': 0x4a }[cmd];
        const list = c.dtcState(kind).filter((x) => x.module === 'ECM' || x.module === 'TCM');
        ['ECM', 'TCM'].forEach((m, i) => { const mine = list.filter((x) => x.module === m); if (mine.length || i === 0) { let data = [resp, mine.length]; mine.forEach((x) => (data = data.concat(this._enc(x.code)))); out = out.concat(this._frames('7E' + (8 + i), data)); } });
      } else if (cmd === '04') { c.faults.forEach((f) => { if (f.active) { f.state = 'hidden'; f.returnAt = c.now() + 25; } }); c.faults = c.faults.filter((f) => f.active); c.distSinceClear = 0; out = this._frames('7E8', [0x44]); }
      else out = ['?'];
      const text = (cmd === '0100' ? 'SEARCHING...\r' : '') + out.join('\r') + '\r\r>';
      setTimeout(() => this.onData && this.onData(text), 12);
    }
  }
  SAD.ElmEmulatorTransport = ElmEmulatorTransport;
  SAD.SimSession = SimSession;
})();
