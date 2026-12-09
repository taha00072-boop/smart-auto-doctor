/* The car file screen: one car's history, oldest to newest, every line with its source.
   Reads SAD.carfile only. It shows, it never edits, and it never sends anything anywhere.
   Wording rules: no accusation. A reading that went down says «محتاج تفسير», it never says tampering,
   and it never says proof. A value that was not recorded says so in words, never a zero or a dash. */
(function () {
  'use strict';
  const SAD = window.SAD; if (!SAD || !SAD.routes || !SAD.views) return;
  const T = SAD.T, esc = SAD.esc, V = SAD.views;
  let sel = null;

  const SRC = {
    scanner: { en: 'Read from the car’s computer', ar: 'قراية من كمبيوتر العربية', cls: 'cf-scan' },
    workshop: { en: 'Written by a workshop', ar: 'مكتوب من ورشة', cls: 'cf-shop' },
    entered: { en: 'Written by the car’s owner', ar: 'مكتوب بيد صاحب العربية', cls: 'cf-own' }
  };
  const srcOf = (k) => SRC[k] || SRC.entered; /* unknown source reads as the owner's line: under-claim, never over-claim */
  const km = (n) => '<bdi dir="ltr">' + Number(n).toLocaleString('en-US') + '</bdi> ' + T('km', 'كم');
  const day = (ts) => SAD.fmtReportDate(ts).day;

  function style() {
    if (document.getElementById('cf-style')) return;
    const s = document.createElement('style'); s.id = 'cf-style';
    s.textContent = '.cf-src{display:inline-block;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid currentColor;line-height:1.5}' +
      '.cf-scan{color:#6fcf97}.cf-shop{color:#e0b84a}.cf-own{color:#9aa4b2}' +
      '.cf-row{border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px 12px;margin:8px 0}' +
      '.cf-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px}' +
      '.cf-line{margin:3px 0;font-size:14px;overflow-wrap:anywhere}.cf-line b{font-weight:700}' +
      '.cf-gap{border:1px solid #e0b84a;border-radius:12px;padding:10px 12px;margin:8px 0;font-size:14px;line-height:1.7;overflow-wrap:anywhere}' +
      '.cf-off{border:1px solid #e5484d;color:#e5484d;border-radius:12px;padding:10px 12px;margin:8px 0;font-weight:700}';
    document.head.appendChild(s);
  }

  /* cars in the file: one group per key, newest activity first */
  function cars() {
    const all = (SAD.carfile && SAD.carfile.all()) || []; const m = new Map();
    all.forEach((e) => { const k = e.key || '?'; if (!m.has(k)) m.set(k, e); });
    return Array.from(m.keys()).map((k) => {
      const es = SAD.carfile.entriesFor(k.indexOf('v:') === 0 ? k.slice(2) : k);
      const list = es.length ? es : all.filter((e) => e.key === k);
      return { key: k, kind: m.get(k).keyKind, entries: list, last: list.length ? list[list.length - 1].ts : 0 };
    }).sort((a, b) => b.last - a.last);
  }
  const carName = (c) => {
    const e = c.entries.find((x) => x.vehicleId); const v = e && (SAD.db.vehicles || []).find((x) => x.id === e.vehicleId);
    return v ? SAD.vehicleLabel(v) : T('A car', 'عربية');
  };
  const plateOf = (c) => { const e = c.entries.find((x) => x.plateRaw); return e ? e.plateRaw : c.key; };
  const idLabel = (c) => c.kind === 'vin' ? 'VIN <bdi dir="ltr">' + esc(c.key) + '</bdi>' : c.kind === 'plate' ? T('Plate', 'اللوحة') + ': <bdi>' + esc(plateOf(c)) + '</bdi>' : T('No plate or VIN recorded yet', 'مفيش لوحة ولا شاسيه متسجلين لسه');

  /* the odometer as the file knows it, step by step. Only readings that exist are compared. */
  function gaps(entries) {
    const out = []; let prev = null;
    entries.forEach((e) => {
      if (!e.odo) return;
      if (prev) {
        const d = e.odo.km - prev.odo.km;
        if (d < 0) out.push({ at: e.id, kind: 'down', a: prev, b: e });
        else if (d > 0) out.push({ at: e.id, kind: 'up', a: prev, b: e, d });
        else out.push({ at: e.id, kind: 'same', a: prev, b: e });
      }
      prev = e;
    });
    return out;
  }
  const who = (e) => T(srcOf(e.odo.src).en, srcOf(e.odo.src).ar);
  function gapHtml(g) {
    const a = g.a, b = g.b;
    const seen = T('On ' + day(a.ts) + ' the reading was ', 'يوم ' + day(a.ts) + ' القراءة كانت ') + km(a.odo.km) + ' (' + who(a) + ')' + T('. On ' + day(b.ts) + ' it was ', '. ويوم ' + day(b.ts) + ' كانت ') + km(b.odo.km) + ' (' + who(b) + ').';
    if (g.kind === 'down') return `<div class="cf-gap"><b>${T('Needs an explanation', 'محتاج تفسير')}</b><br>${seen} ${T('A lower reading later can be a typing mistake, a replaced instrument cluster, or miles against kilometres. The file only shows what was recorded, and who recorded it.', 'القراءة الأقل بعد كده ممكن تكون غلطة كتابة، أو تغيير عدّاد، أو اختلاف بين الميل والكيلو. الملف بيعرض اللي اتسجل ومين سجله بس.')}</div>`;
    if (g.kind === 'same') return `<p class="muted small cf-line">${seen} ${T('The same reading.', 'نفس القراءة.')}</p>`;
    return `<p class="muted small cf-line">${seen} ${T('Up by ', 'زادت ')}${km(g.d)}.</p>`;
  }

  function entryHtml(e) {
    const s = srcOf(e.src);
    const odo = e.odo ? `<div class="cf-line"><b>${T('Odometer', 'العداد')}:</b> ${km(e.odo.km)} <span class="muted small">(${T(srcOf(e.odo.src).en, srcOf(e.odo.src).ar)})</span></div>`
      : `<div class="cf-line muted"><b>${T('Odometer', 'العداد')}:</b> ${T('not recorded this time', 'مش متسجل المرة دي')}</div>`;
    const codes = (e.codes || []).length ? `<div class="cf-line"><b>${T('Fault codes', 'أكواد الأعطال')}:</b> <span class="chips">${e.codes.map((c) => `<span class="chip code">${esc(c)}</span>`).join('')}</span></div>`
      : (e.kind === 'scan' ? `<div class="cf-line"><b>${T('Fault codes', 'أكواد الأعطال')}:</b> ${T('none found', 'مفيش أكواد')}</div>` : '');
    const ready = e.kind === 'scan' ? (e.ready ? `<div class="cf-line"><b>${T('Readiness', 'الجاهزية')}:</b> ${T(e.ready.ready + ' of ' + e.ready.total + ' checks finished', e.ready.ready + ' من ' + e.ready.total + ' فحوصات خلصت')}</div>` : `<div class="cf-line muted"><b>${T('Readiness', 'الجاهزية')}:</b> ${T('not recorded this time', 'مش متسجلة المرة دي')}</div>`) : '';
    const rp = e.repair ? `<div class="cf-line"><b>${T('Done', 'اتعمل')}:</b> ${esc(e.repair.work || '')}${(e.repair.parts || []).length ? ' · ' + T('Parts', 'القطع') + ': ' + e.repair.parts.map((p) => esc(p.name) + (p.qty > 1 ? ' ×' + p.qty : '')).join('، ') : ''}</div>` : '';
    return `<div class="cf-row"><div class="cf-head"><b>${esc(day(e.ts))}</b><span class="cf-src ${s.cls}">${T(s.en, s.ar)}</span></div>${odo}${codes}${ready}${rp}</div>`;
  }

  V.carfile = function (root) {
    style();
    const cf = SAD.carfile || {}; const live = cf.check ? cf.check() : false;
    const late = cf.sweep ? cf.sweep() : 0; /* anything the hook missed shows up here, and is said out loud */
    const off = !live ? `<div class="cf-off">${T('Recording is off. New scans and jobs are not being added to the car file. Tell the developer.', 'التسجيل واقف. الفحوصات والشغل الجديد مش بيتضاف لملف العربية. بلّغ المطوّر.')}</div>` : '';
    const lateNote = live && late ? `<div class="cf-off">${T(late + ' item(s) were not recorded when they happened and were added now.', late + ' حاجة ماتسجلتش وقت ما حصلت واتضافت دلوقتي.')}</div>` : '';
    const healed = cf.status && cf.status.healed ? `<div class="cf-off">${T('Some saved lines were changed by something else and were put back.', 'في سطور متسجلة اتغيرت من حاجة تانية واتردّت زي ما كانت.')}</div>` : '';
    const cs = cars();
    if (sel && !cs.some((c) => c.key === sel)) sel = null;
    if (!sel && cs.length === 1) sel = cs[0].key;
    const intro = `<p class="muted small">${T('The car’s own record, kept on this phone only. It shows what was seen, when, and who wrote it down. It is not a rating and it gives no price. The owner decides who sees it.', 'سجل العربية نفسها، محفوظ على التليفون ده بس. بيعرض اللي اتشاف، إمتى، ومين كتبه. مش تقييم ومش بيقول سعر. صاحب العربية هو اللي يقرر مين يشوفه.')}</p>`;
    let body;
    if (!cs.length) body = `<section class="card"><p>${T('Nothing recorded yet. Every scan, workshop job and visit from now on is added here by itself.', 'لسه مفيش حاجة متسجلة. كل فحص وشغل ورشة وزيارة من دلوقتي بتتضاف هنا لوحدها.')}</p></section>`;
    else if (!sel) body = `<section class="card">${cs.map((c) => `<div class="acard"><div class="ac-head"><b>${esc(carName(c))}</b><span class="chip">${c.entries.length}</span></div><small class="muted">${idLabel(c)}</small><div class="row"><button class="btn sm primary" data-cf="${esc(c.key)}">${T('Open the file', 'افتح الملف')}</button></div></div>`).join('')}</section>`;
    else {
      const c = cs.find((x) => x.key === sel); const g = gaps(c.entries); const gm = new Map(g.map((x) => [x.at, x]));
      body = `<section class="card"><h2>${esc(carName(c))}</h2><p class="small">${idLabel(c)}</p>${cs.length > 1 ? `<button class="btn sm" data-cf="">${T('All cars', 'كل العربيات')}</button>` : ''}</section>
        <section class="card">${c.entries.map((e) => entryHtml(e) + (gm.get(e.id) ? gapHtml(gm.get(e.id)) : '')).join('')}</section>`;
    }
    root.innerHTML = `<h1>${T('Car file', 'ملف العربية')}</h1>${off}${lateNote}${healed}${intro}${body}`;
    SAD.$$('[data-cf]', root).forEach((b) => b.addEventListener('click', () => { sel = b.dataset.cf || null; SAD.render(); }));
  };
  SAD.addTile('carfile', 'folder', 'Car file', 'ملف العربية', 'The car’s own history', 'تاريخ العربية من نفسها', 6);
})();
