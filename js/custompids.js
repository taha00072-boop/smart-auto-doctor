/* Custom readings: the PIDs a particular car has that our standard table cannot know.
   A reading here is a request the adapter sends and a small formula over the bytes that come back,
   exactly like the built-in table, so it lands in the same live gauges, recordings and reports.

   A definition is:
     { id: 'U01A6', mode: '01' | '22', hex: 'A6', nameAr, nameEn, unit, formula: 'A*256+B', min, max, decimals }
   The id is built from the mode and the request, so the same request cannot be added twice.

   Safety: the formula is not evaluated as written. It is checked against a fixed vocabulary
   (the four bytes A B C D, numbers, + - * / ( ) and a short list of helpers) and only then built
   as a function. Anything else is refused, so a typed formula cannot reach the page. */
(function () {
  'use strict';
  const SAD = window.SAD; if (!SAD) return;
  const list = () => (SAD.db.customPids = SAD.db.customPids || []);
  const HELP = { min: 'Math.min', max: 'Math.max', abs: 'Math.abs', round: 'Math.round', floor: 'Math.floor', ceil: 'Math.ceil', sqrt: 'Math.sqrt' };
  const WORD = /[A-Za-z_][A-Za-z0-9_]*/g;

  /* how many bytes the formula reads: the highest of A B C D it mentions */
  function bytesNeeded(f) {
    const s = String(f || '').toUpperCase();
    let n = 0;
    ['A', 'B', 'C', 'D'].forEach((L, i) => { if (new RegExp('(^|[^A-Z])' + L + '([^A-Z]|$)').test(s)) n = Math.max(n, i + 1); });
    return n || 1;
  }
  function compile(f) {
    const raw = String(f || '').replace(/\s+/g, '');
    if (!raw) return null;
    const words = raw.match(WORD) || [];
    for (const w of words) {
      if (/^[ABCDabcd]$/.test(w)) continue;
      if (!HELP[w.toLowerCase()]) return null;
    }
    let js = raw.replace(WORD, (w) => (/^[ABCDabcd]$/.test(w) ? w.toUpperCase() : HELP[w.toLowerCase()]));
    /* after the two substitutions nothing but bytes, numbers, operators and Math helpers may remain */
    js = js.replace(/Math\.(min|max|abs|round|floor|ceil|sqrt)/g, '');
    if (!/^[ABCD0-9+\-*/().,]*$/.test(js)) return null;
    try {
      const fn = new Function('A', 'B', 'C', 'D', 'return (' + raw.replace(WORD, (w) => (/^[ABCDabcd]$/.test(w) ? w.toUpperCase() : HELP[w.toLowerCase()])) + ');');
      const probe = fn(1, 2, 3, 4);
      if (typeof probe !== 'number' || !isFinite(probe)) return null;
      return fn;
    } catch (e) { return null; }
  }
  const idFor = (mode, hex) => 'U' + mode + String(hex || '').toUpperCase();
  function clean(def) {
    const mode = def.mode === '22' ? '22' : '01';
    let hex = String(def.hex || '').toUpperCase().replace(/[^0-9A-F]/g, '');
    if (mode === '01') hex = hex.slice(0, 2);
    else hex = hex.slice(0, 4);
    return {
      mode, hex,
      id: idFor(mode, hex),
      nameAr: String(def.nameAr || '').trim().slice(0, 40),
      nameEn: String(def.nameEn || '').trim().slice(0, 40),
      unit: String(def.unit || '').trim().slice(0, 12),
      formula: String(def.formula || '').trim().slice(0, 80),
      min: def.min === '' || def.min == null ? null : Number(def.min),
      max: def.max === '' || def.max == null ? null : Number(def.max),
      decimals: def.decimals === '' || def.decimals == null ? 1 : Math.max(0, Math.min(3, +def.decimals || 0))
    };
  }
  function problem(def) {
    const d = clean(def);
    if (!d.hex) return { en: 'Type the request bytes', ar: 'اكتب أرقام الطلب' };
    if (d.mode === '01' && d.hex.length !== 2) return { en: 'A mode 01 request is one byte, like A6', ar: 'طلب مود 01 بيكون بايت واحد زي A6' };
    if (d.mode === '22' && d.hex.length !== 4) return { en: 'A mode 22 request is two bytes, like F40C', ar: 'طلب مود 22 بيكون بايتين زي F40C' };
    if (!d.nameAr && !d.nameEn) return { en: 'Give the reading a name', ar: 'اكتب اسم للقراءة' };
    if (!compile(d.formula)) return { en: 'The formula does not read: use A B C D, numbers, + - * / ( ) and min max abs round', ar: 'المعادلة مش مفهومة: استخدم A B C D والأرقام و+ - * / ( ) وmin max abs round' };
    return null;
  }
  function save(def) {
    const d = clean(def); const bad = problem(d); if (bad) return { ok: false, problem: bad };
    const all = list(); const i = all.findIndex((x) => x.id === d.id);
    if (i >= 0) all[i] = d; else all.push(d);
    register(); return { ok: true, def: d };
  }
  function remove(id) { SAD.db.customPids = list().filter((x) => x.id !== id); register(); }
  /* push the stored definitions into the same table the built-in readings live in, so every screen
     that already knows a reading (gauges, chart, table, recording, report) knows these too */
  function register() {
    SAD.PIDS = (SAD.PIDS || []).filter((p) => !p.custom);
    list().forEach((c) => {
      const dec = compile(c.formula); if (!dec) return;
      SAD.PIDS.push({
        id: c.id, en: c.nameEn || c.nameAr, ar: c.nameAr || c.nameEn, unit: c.unit || '',
        bytes: bytesNeeded(c.formula), min: c.min, max: c.max, warn: null, std: false, custom: true,
        mode: c.mode, hex: c.hex, decimals: c.decimals,
        decode: (A, B, C, D) => dec(A || 0, B || 0, C || 0, D || 0)
      });
    });
    /* a reading that was removed must not stay in the live list */
    if (SAD.live && SAD.live.pids) { const ids = new Set((SAD.PIDS || []).map((p) => p.id)); SAD.live.pids = SAD.live.pids.filter((id) => ids.has(id) || id.startsWith('X')); }
    return SAD.PIDS.length;
  }
  SAD.customPids = { list, save, remove, compile, bytesNeeded, register, clean, problem, idFor };
  register();
})();
