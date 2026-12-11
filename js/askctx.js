/* What the app actually knows right now, for the mechanic to answer from.
   The engine used to pick a canned line by keyword. This file is the other half: one snapshot
   of the car in front of the person — the vehicle, the codes that are really present, the live
   readings with their age — so an answer can be built from the car's own state instead of a
   sentence chosen by a keyword.

   Nothing here collects anything new: it reads what the app already holds in SAD.db, SAD.dtcs
   and SAD.live, and it never invents a value. A reading that is not there comes back null, and
   the answer says so rather than guessing. */
(function () {
  'use strict';
  const SAD = window.SAD;
  if (!SAD) return;

  /* the readings worth quoting in a sentence, by the role they play in a diagnosis */
  const WANT = {
    rpm: '0C', coolant: '05', maf: '10', map: '0B', load: '04', speed: '0D',
    stft: '06', ltft: '07', iat: '0F', throttle: '11', fuel: '2F', volts: '42', rail: '23'
  };
  const PID = {};
  (SAD.PIDS || []).forEach((p) => { PID[p.id] = p; });

  function vehicle() {
    try { return (SAD.vehicle && SAD.vehicle()) || null; } catch (e) { return null; }
  }

  /* every code the app is holding right now, with the library line when the library has one */
  function codes() {
    let list = [];
    try { list = (SAD.allDtcs && SAD.allDtcs()) || []; } catch (e) { list = []; }
    if (!list.length) {
      const d = SAD.dtcs || {};
      [['stored', 'stored'], ['pending', 'pending'], ['permanent', 'permanent']].forEach(([k, st]) => {
        (d[k] || []).forEach((c) => list.push({ code: typeof c === 'string' ? c : c.code, status: st }));
      });
    }
    return list.map((d) => {
      const lib = (SAD.DTC || {})[d.code] || null;
      /* the library keeps causes as [id, weight] pairs; the engine needs the ids */
      const raw = lib && lib.causes ? lib.causes : [];
      const ids = raw.map((x) => (Array.isArray(x) ? x[0] : x)).filter(Boolean);
      return {
        code: d.code,
        status: d.status || 'stored',
        sev: lib ? lib.sev : null,
        ar: lib ? lib.ar : '',
        en: lib ? lib.en : '',
        known: !!lib,
        causes: ids
      };
    });
  }

  function fmt(v, p) {
    if (v == null || !p) return null;
    const r = Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
    return r;
  }

  /* one reading: the value, the unit, how old it is, and whether it sits inside the range the
     app already prints on screen. Age matters: a value from a parked car is not a diagnosis. */
  function reading(key) {
    const id = WANT[key];
    if (!id) return null;
    const last = (SAD.live && SAD.live.last) || {};
    const v = last[id];
    if (v == null || isNaN(v)) return null;
    const p = PID[id] || { ar: key, en: key, unit: '', warn: null };
    const age = SAD.live && SAD.live.lastT ? Math.max(0, Math.round((Date.now() - SAD.live.lastT) / 1000)) : null;
    let range = 'in';
    if (p.warn) {
      if (p.warn[1] != null && v > p.warn[1]) range = 'high';
      else if (p.warn[0] != null && v < p.warn[0]) range = 'low';
    }
    return { key: key, id: id, ar: p.ar, en: p.en, value: fmt(v, p), unit: p.unit || '', age: age, range: range, warn: p.warn || null };
  }

  function readings() {
    const out = {};
    Object.keys(WANT).forEach((k) => { const r = reading(k); if (r) out[k] = r; });
    return out;
  }

  function lastTrip() {
    try {
      const t = (SAD.db.trips || []).slice(-1)[0] || null;
      return t ? { ts: t.ts, dist: t.dist, fuel: t.fuel, l100: t.l100 } : null;
    } catch (e) { return null; }
  }

  function lastFill() {
    try {
      const f = (SAD.db.fills || []).slice(-1)[0] || null;
      return f ? { ts: f.ts, litres: f.litres || f.liters || null, odometer: f.odo || null } : null;
    } catch (e) { return null; }
  }

  /* the snapshot the engine answers from */
  function snapshot() {
    const v = vehicle();
    const cs = codes();
    return {
      hasCar: !!v,
      car: v ? { make: v.make || '', model: v.model || '', year: v.year || null, engineL: v.engineL || null, fuel: v.fuel || null } : null,
      connected: !!(SAD.session && SAD.session.connected !== false),
      codes: cs,
      worst: cs.slice().sort((a, b) => (b.sev || 0) - (a.sev || 0))[0] || null,
      readings: readings(),
      trip: lastTrip(),
      fill: lastFill(),
      at: Date.now()
    };
  }

  /* a code in the library's own cause graph for a topic, when one is really present */
  function codeFor(causeIds) {
    if (!causeIds || !causeIds.length) return null;
    const have = codes();
    for (const c of have) {
      if (!c.causes || !c.causes.length) continue;
      if (c.causes.some((id) => causeIds.indexOf(id) >= 0)) return c;
    }
    return null;
  }

  SAD.askCtx = {
    snapshot: snapshot,
    reading: reading,
    readings: readings,
    codes: codes,
    vehicle: vehicle,
    codeFor: codeFor
  };
})();
