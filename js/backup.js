/* Backup and transfer: one file the phone writes itself, and an optional copy in the user's own
   Google Drive. No server of ours is involved anywhere in this file.

   The file is JSON with a small header: app, schema, exportedAt, device, counts, data.
   Import never replaces what is on the phone: it merges by record identity, the newest edit wins,
   and an identical record is never stored twice. Records are identified by their own `id` (the app
   has used SAD.uid() for every record since the beginning). A record that somehow arrives without
   an id gets a stable one derived from its own content, so two imports of the same file cannot
   double it.

   The licence and the device security settings are deliberately NOT in the file: they belong to a
   device and are activated on each device separately. */
(function () {
  if (!window.SAD) return;
  const SAD = window.SAD;
  const T = (en, ar) => (SAD.T ? SAD.T(en, ar) : ((document.documentElement.lang === 'en') ? en : ar));
  const APP = 'smart-auto-doctor';
  const SCHEMA = 2;
  /* collections that hold records with an identity */
  const ARRAYS = ['vehicles', 'scans', 'repairs', 'recordings', 'trips', 'fills', 'vibrations', 'clears', 'mycodes', 'dashboards', 'freezes', 'odo', 'carfile'];
  /* maps of key -> value */
  const MAPS = ['maint', 'prebuy', 'compatTests'];
  /* never leave the device */
  const PRIVATE = ['license', 'backupMeta'];

  const now = () => Date.now();
  const stamp = (r) => (r && (r.updatedAt || r.ts || r.createdAt || r.at)) || 0;
  const clone = (v) => JSON.parse(JSON.stringify(v == null ? null : v));

  /* a stable identity for a record that arrived without one: a small hash of its own content */
  function contentId(r) {
    const s = JSON.stringify(r, Object.keys(r || {}).sort());
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = ((h1 ^ c) * 0x01000193) >>> 0;
      h2 = ((h2 + c) * 0x85ebca6b) >>> 0;
    }
    return 'c' + h1.toString(36) + h2.toString(36);
  }

  function db() { return SAD.db || {}; }

  function counts(d) {
    d = d || db();
    const c = {};
    ARRAYS.forEach((k) => { c[k] = Array.isArray(d[k]) ? d[k].length : 0; });
    return c;
  }

  /* ---------- building the file ---------- */
  function collect() {
    const d = clone(db()) || {};
    PRIVATE.forEach((k) => { delete d[k]; });
    return {
      app: APP,
      schema: SCHEMA,
      exportedAt: now(),
      appBuild: SAD.build || '',
      device: { lang: SAD.lang || 'ar' },
      counts: counts(d),
      data: d
    };
  }

  function filename() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return 'smart-auto-doctor-backup-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.json';
  }

  /* ---------- validating, before anything is touched ---------- */
  function validate(raw) {
    const bad = (ar, en) => ({ ok: false, error: { ar: ar, en: en } });
    let o = raw;
    if (typeof raw === 'string') {
      try { o = JSON.parse(raw); } catch (e) {
        return bad('الملف مش مقروء — ممكن يكون ناقص أو مش ملف نسخة احتياطية. نزّله تاني وجرّب.', 'The file cannot be read: it may be truncated or not a backup at all.');
      }
    }
    if (!o || typeof o !== 'object') return bad('الملف مش نسخة احتياطية.', 'This file is not a backup.');
    if (o.app !== APP) return bad('الملف ده مش نسخة من Smart Auto Doctor.', 'This file is not a Smart Auto Doctor backup.');
    if (typeof o.schema === 'number' && o.schema > SCHEMA) return bad('النسخة دي معمولة بإصدار أحدث من التطبيق. حدّث التطبيق الأول وبعدين استوردها.', 'This backup comes from a newer version of the app. Update the app first.');
    const d = o.data;
    if (!d || typeof d !== 'object' || !Array.isArray(d.vehicles)) return bad('الملف ناقص أو صيغته مختلفة — مش هلاقي فيه بيانات التطبيق.', 'The file is incomplete: the app data inside it is missing.');
    return { ok: true, payload: o, meta: { exportedAt: o.exportedAt || 0, counts: o.counts || counts(d), build: o.appBuild || '' } };
  }

  /* ---------- merging ---------- */
  function mergeArray(local, incoming) {
    const out = Array.isArray(local) ? local.slice() : [];
    const byId = new Map();
    out.forEach((r, i) => {
      if (r && typeof r === 'object') { if (!r.id) r.id = contentId(r); byId.set(r.id, i); }
    });
    let added = 0, updated = 0, same = 0;
    (incoming || []).forEach((r0) => {
      if (r0 == null) return;
      if (typeof r0 !== 'object') { if (out.indexOf(r0) < 0) { out.push(r0); added++; } else same++; return; }
      const r = clone(r0);
      if (!r.id) r.id = contentId(r);
      const at = byId.get(r.id);
      if (at === undefined) { byId.set(r.id, out.length); out.push(r); added++; return; }
      const mine = out[at];
      if (JSON.stringify(mine) === JSON.stringify(r)) { same++; return; }
      if (stamp(r) >= stamp(mine)) { out[at] = r; updated++; } else { same++; }
    });
    return { list: out, added: added, updated: updated, same: same };
  }

  function mergeMap(local, incoming) {
    const out = Object.assign({}, local || {});
    let added = 0, updated = 0, same = 0;
    Object.keys(incoming || {}).forEach((k) => {
      const r = clone(incoming[k]);
      if (!(k in out)) { out[k] = r; added++; return; }
      const mine = out[k];
      if (JSON.stringify(mine) === JSON.stringify(r)) { same++; return; }
      const a = stamp(r), b = stamp(mine);
      if (a && a >= b) { out[k] = r; updated++; } else { same++; }
    });
    return { map: out, added: added, updated: updated, same: same };
  }

  /* merge an already validated payload into the live database. Returns what changed, per collection. */
  function merge(payload) {
    const src = payload && payload.data ? payload.data : {};
    const d = db();
    const report = { per: {}, added: 0, updated: 0, same: 0 };
    ARRAYS.forEach((k) => {
      if (!Array.isArray(src[k])) return;
      const r = mergeArray(d[k], src[k]);
      d[k] = r.list;
      report.per[k] = { added: r.added, updated: r.updated, same: r.same };
      report.added += r.added; report.updated += r.updated; report.same += r.same;
    });
    MAPS.forEach((k) => {
      if (!src[k] || typeof src[k] !== 'object') return;
      const r = mergeMap(d[k], src[k]);
      d[k] = r.map;
      report.per[k] = { added: r.added, updated: r.updated, same: r.same };
      report.added += r.added; report.updated += r.updated; report.same += r.same;
    });
    /* settings: the phone in the user's hand wins for anything it already has; only keys this
       phone has never had are taken from the file */
    if (src.settings && typeof src.settings === 'object') {
      d.settings = d.settings || {};
      let added = 0;
      /* an empty value on this phone is not a choice: the file fills it. A value the user typed
         here always wins over the file. */
      Object.keys(src.settings).forEach((k) => {
        const mine = d.settings[k];
        if (!(k in d.settings) || mine === '' || mine == null) { d.settings[k] = src.settings[k]; added++; }
      });
      report.per.settings = { added: added, updated: 0, same: 0 };
      report.added += added;
    }
    /* the active car stays the one this phone had, as long as it still exists */
    const ids = (d.vehicles || []).map((v) => v.id);
    if (!d.activeVehicleId || ids.indexOf(d.activeVehicleId) < 0) d.activeVehicleId = ids[0] || null;
    report.total = { records: report.added + report.updated + report.same, added: report.added, updated: report.updated, same: report.same };
    return report;
  }

  /* one line for the user: what the merge did, counted, never a paragraph */
  function summary(report) {
    const n = (x) => (SAD.arNum ? SAD.arNum(x) : x);
    const a = n(report.added), u = n(report.updated), s = n(report.same);
    return T('Added ' + a + ', updated ' + u + ', already there ' + s + '.',
             'اتضاف ' + a + '، اتحدّث ' + u + '، كان موجود ' + s + '.');
  }

  function markExport(where) {
    const d = db();
    d.backupMeta = d.backupMeta || {};
    d.backupMeta.lastExport = now();
    d.backupMeta.lastExportWhere = where || 'file';
    SAD.save();
  }
  function markImport(report) {
    const d = db();
    d.backupMeta = d.backupMeta || {};
    d.backupMeta.lastImport = now();
    d.backupMeta.lastImportCounts = report.total;
    SAD.save();
  }

  SAD.backup = {
    APP: APP, SCHEMA: SCHEMA,
    collect: collect, validate: validate, merge: merge, summary: summary,
    filename: filename, contentId: contentId, counts: counts,
    markExport: markExport, markImport: markImport,
    lastExport: () => ((db().backupMeta || {}).lastExport || 0)
  };
})();
