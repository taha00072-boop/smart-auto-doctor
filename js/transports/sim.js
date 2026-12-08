/* The built-in demo car: a session with no adapter and no car. It answers the readings the app
   leans on with moving numbers, so the scanner, the live screen and the hero needle all have
   something honest to show before an adapter is in his hand. It never pretends to be a real car:
   simulated is true everywhere, and nothing here touches a vehicle. */
(function () {
  const SAD = (window.SAD = window.SAD || {});

  function SimSession(def) {
    this.kind = 'sim';
    this.simulated = true;
    this.label = 'Demo car';
    this.def = def || {};
    this.t0 = Date.now();
    this.car = (this.def && this.def.car) || { make: 'Demo', model: 'Car', year: '' };
    this.supported = [];
    this.info = {
      vin: '',
      protocol: 'simulated',
      adapter: 'built-in demo',
      ecus: [{ id: '7E0', module: 'ECM/PCM', simulated: true }],
      supported: [],
      status: null,
      cal: null
    };
  }

  const wave = (t, base, amp, period) => base + amp * Math.sin((t / period) * Math.PI * 2);
  /* every few seconds a short rev, so the needle has something to follow on the home screen */
  function rev(t) {
    const c = t % 9;
    if (c < 0.4) return 0;
    if (c < 1.9) return (1 - Math.abs((c - 1.15) / 0.75)) * 3400;
    return 0;
  }

  SimSession.prototype.open = async function () { return true; };
  SimSession.prototype.close = async function () {};
  SimSession.prototype.identify = async function () { return this.info; };
  SimSession.prototype.status = async function () { return { mil: false, count: 0 }; };
  SimSession.prototype.readDTCs = async function () { return { stored: [], pending: [], permanent: [] }; };
  SimSession.prototype.clearDTCs = async function () { return true; };

  SimSession.prototype.readPIDs = async function (list) {
    const t = (Date.now() - this.t0) / 1000;
    const out = {};
    (list || []).forEach((id) => {
      const p = String(id).toUpperCase();
      if (p === '0C') out[id] = Math.max(0, Math.round(wave(t, 800, 140, 5.5) + rev(t)));
      else if (p === '04') out[id] = +Math.min(100, Math.max(0, wave(t, 22, 8, 4.4) + rev(t) / 90)).toFixed(1);
      else if (p === '0D') out[id] = Math.max(0, Math.round(wave(t, 30, 24, 11)));
      else if (p === '05') out[id] = Math.round(86 + Math.sin(t / 12) * 3);
      else if (p === '11') out[id] = +Math.min(100, Math.max(0, wave(t, 12, 6, 3.2))).toFixed(1);
      else out[id] = null;
    });
    return out;
  };

  SimSession.prototype.readReadiness = async function () { return null; };
  SimSession.prototype.readFreeze = async function () { return { answered: false, frame: 0, dtc: null, pids: {} }; };
  SimSession.prototype.readMode06 = async function () { return null; };
  SimSession.prototype.readMode = async function () { return null; };
  SimSession.prototype.setMode = async function () { return null; };
  SimSession.prototype.setLink = async function () { return null; };
  SimSession.prototype.runTest = async function () { return { ok: false, why: 'simulated' }; };
  SimSession.prototype.repair = async function () { return false; };
  SimSession.prototype.repairAll = async function () { return false; };
  SimSession.prototype.linkStability = async function () { return { asked: 0, answered: 0, failed: 0, avgMs: null, simulated: true, took: 0 }; };

  SAD.SimSession = SimSession;
})();
