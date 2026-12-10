/* The car file: the car's own history, recorded as it happens.
   Rules (all from the owner): local to this phone, append-only, every line names its source,
   the repair is recorded as well as the fault, no accusation wording, the owner decides who sees it.
   This file only RECORDS. It reads scans, workshop jobs and the plate visit log after they are saved,
   and appends one entry per source record. It never edits or deletes an entry, and it has no network code.
   Entry: { id, ts, key, keyKind('vin'|'plate'|'vehicle'), vehicleId, kind('scan'|'job'|'visit'),
            src('scanner'|'workshop'|'entered'), odo:{km,src}|null, codes:[], ready:{...}|null,
            jobId?, scanId?, logId?, repair:{work, parts:[{name,qty}]}|null }
   A missing odometer or readiness is stored as null: "not recorded", never a guess.
   Parts: only the name and quantity are kept. No price and no cost ever enters the file. */
(function () {
  'use strict';
  const SAD = window.SAD; if (!SAD) return;
  /* Recording state is never silent. SAD.carfile.recording is true only while the save hook is
     really in place; the screen reads it and says so when it is off. */
  const status = { recording: false, reason: '', lateItems: 0 };
  SAD.carfile = Object.assign(SAD.carfile || {}, { status });
  if (!SAD.db) { status.reason = 'no-db'; return; }
  if (typeof SAD.save !== 'function') { status.reason = 'no-save'; return; }
  const db = () => SAD.db;
  const list = () => (db().carfile = db().carfile || []);

  /* ---- identity ---- */
  const AR = '٠١٢٣٤٥٦٧٨٩';
  function normPlate(p) {
    return String(p || '').replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))).replace(/[\s\-_.]+/g, '').toUpperCase();
  }
  function normVin(v) { const s = String(v || '').replace(/\s+/g, '').toUpperCase(); return /^[A-HJ-NPR-Z0-9]{17}$/.test(s) ? s : ''; }
  /* VIN first (mode 09), else the plate, else the vehicle record itself so nothing is lost */
  function identity(o) {
    const vin = normVin(o.vin), plate = normPlate(o.plate);
    const raw = String(o.plate || '').trim();
    if (vin) return { key: vin, keyKind: 'vin', plateRaw: raw };
    if (plate) return { key: plate, keyKind: 'plate', plateRaw: raw };
    if (o.vehicleId) return { key: 'v:' + o.vehicleId, keyKind: 'vehicle' };
    return { key: '', keyKind: 'vehicle' };
  }
  /* The job should carry the car's own plate and VIN. Until it does, this one function falls back to
     the customer record. Delete it when the job form writes the plate and VIN itself. */
  function jobCarFallback(j) {
    const sh = db().shop || {}; const c = (sh.custs || []).find((x) => x.id === j.custId);
    return c ? { plate: c.plate } : {};
  }
  function jobCar(j) { return (j.vin || j.plate) ? { vin: j.vin, plate: j.plate } : jobCarFallback(j); }

  const num = (x) => { const n = Number(String(x == null ? '' : x).replace(/[^\d.]/g, '')); return x !== '' && x != null && n > 0 ? Math.round(n) : null; };
  const have = (id) => list().some((e) => e.id === id);
  /* sealed: what each entry looked like when it was written. A restore or any other code that
     changes or drops an existing entry is undone on the next save, and the screen says it happened. */
  const sealed = new Map();
  function push(e) { list().push(e); sealed.set(e.id, JSON.stringify(e)); return true; }
  function heal() {
    const cur = list(); const byId = new Map(cur.map((e) => [e && e.id, e]));
    let fixed = 0;
    sealed.forEach((json, id) => {
      const e = byId.get(id);
      if (!e) { cur.push(JSON.parse(json)); fixed++; }
      else if (JSON.stringify(e) !== json) { cur[cur.indexOf(e)] = JSON.parse(json); fixed++; }
    });
    if (fixed) status.healed = (status.healed || 0) + fixed;
    return fixed;
  }

  function readyOf(scan) {
    const r = (scan && scan.readiness) || (SAD.readyResult && SAD.readyResult.available ? SAD.readyResult : null);
    if (!r || !r.available) return null;
    const nr = (r.notReady || []).length;
    return { mil: !!r.mil, ready: r.available.length - nr, total: r.available.length };
  }

  function recordScan(s) {
    const id = 'cf-s-' + s.id; if (have(id)) return false;
    if (s.simulated) return false; /* demo mode is not a car: it never enters a car's record */
    const v = (db().vehicles || []).find((x) => x.id === s.vehicleId) || {};
    const idn = identity({ vin: s.vin || v.vin, plate: v.plate, vehicleId: s.vehicleId });
    const codes = Array.from(new Set((s.dtcs || []).map((d) => d.code).filter(Boolean)));
    /* the odometer is stored only when the car itself answered with a usable value (mode 01 PID A6).
       The raw reply goes with it. A car that was asked and did not answer keeps that fact in odoRead. */
    const r = s.odoRead || null;
    const odo = r && r.usable && num(r.km) ? { km: num(r.km), src: 'scanner', raw: r.raw || [] } : null;
    const odoRead = r ? { asked: !!r.asked, answered: !!r.answered, why: r.why || '', raw: (r.raw || []).slice(0, 8) } : null;
    return push(Object.assign({ id, ts: s.ts || Date.now(), vehicleId: s.vehicleId || null, kind: 'scan', src: 'scanner', odo, codes, ready: s.readiness ? readyOf(s) : (s.ts && Date.now() - s.ts < 60000 ? readyOf(s) : null), scanId: s.id, simulated: !!s.simulated, odoRead, repair: null }, idn));
  }
  function recordJob(j) {
    const id = 'cf-j-' + j.id; if (have(id)) return false;
    const idn = identity(jobCar(j));
    const parts = (j.parts || []).filter((p) => p && p.name).map((p) => ({ name: String(p.name), qty: +p.qty || 1 }));
    const work = String(j.work || '').trim();
    /* the workshop typed this reading on the job form: it is labelled as workshop-entered */
    const odo = num(j.km) ? { km: num(j.km), src: 'workshop' } : null;
    return push(Object.assign({ id, ts: j.ts || Date.now(), vehicleId: null, kind: 'job', src: 'workshop', odo, codes: [], ready: null, jobId: j.id, repair: (work || parts.length) ? { work, parts } : null }, idn));
  }
  function recordVisit(l) {
    const id = 'cf-l-' + l.id; if (have(id)) return false;
    const v = (db().vehicles || []).find((x) => x.id === l.vehicleId) || {};
    const idn = identity({ vin: v.vin, plate: l.plate || v.plate, vehicleId: l.vehicleId });
    const work = String(l.work || '').trim();
    return push(Object.assign({ id, ts: l.ts || Date.now(), vehicleId: l.vehicleId || null, kind: 'visit', src: 'entered', odo: null, codes: (l.codes || []).slice(), ready: null, logId: l.id, repair: work ? { work, parts: [] } : null }, idn));
  }

  /* one pass over what is already saved: adds only what is not in the file yet */
  function sweep() {
    let n = 0;
    try {
      n += heal();
      (db().scans || []).forEach((s) => { if (recordScan(s)) n++; });
      ((db().shop || {}).jobs || []).forEach((j) => { if (recordJob(j)) n++; });
      (db().logs || []).forEach((l) => { if (recordVisit(l)) n++; });
    } catch (e) { console.warn('carfile', e); }
    return n;
  }

  /* hook: record right after every save, so a scan or a job is in the file the moment it exists */
  const baseSave = SAD.save; let busy = false;
  SAD.save = function carfileSave() {
    const ok = baseSave.apply(this, arguments);
    if (!busy) { busy = true; try { if (sweep()) baseSave.call(this); } finally { busy = false; } }
    return ok;
  };

  /* reading side, for the screen that comes later. Entries of one car, oldest first.
     A car seen first without a plate and later with one is the same car: the vehicle id joins them. */
  function entriesFor(q) {
    const k = identity({ vin: q, plate: q }).key;
    const all = list();
    const vids = new Set(all.filter((e) => e.key === k && e.vehicleId).map((e) => e.vehicleId));
    return all.filter((e) => e.key === k || (e.vehicleId && vids.has(e.vehicleId))).sort((a, b) => a.ts - b.ts);
  }
  const hook = SAD.save;
  /* is the hook still the one in place? another file may replace SAD.save later */
  function check() {
    const live = typeof SAD.save === 'function' && SAD.save === hook;
    status.recording = live; status.reason = live ? '' : 'save-replaced';
    return live;
  }
  Object.assign(SAD.carfile, { entriesFor, sweep, check, normPlate, normVin, identity, all: () => list().slice() });
  /* seal what is already on the phone, then record what is missing */
  list().forEach((e) => { if (e && e.id) sealed.set(e.id, JSON.stringify(e)); });
  sweep(); check();
  if (list().length) baseSave.call(SAD);
})();
