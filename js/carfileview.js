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
  /* the reading in the app's own digits: Arabic-Indic with the Arabic thousands mark in Arabic, so a
     row that also carries an Arabic date does not mix two digit sets on one line */
  const km = (n) => (SAD.lang === 'ar' && SAD.paperNum)
    ? SAD.paperNum(n, 0) + ' ' + T('km', 'كم')
    : '<bdi dir="ltr">' + Number(n).toLocaleString('en-US') + '</bdi> ' + T('km', 'كم');
  const day = (ts) => SAD.fmtReportDate(ts).day;
  /* the short date used on the card head, so the date and the badge fit on one line in both languages */
  const sday = (ts) => { try { return new Date(ts).toLocaleDateString(SAD.lang === 'ar' ? 'ar-EG-u-nu-arab' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return day(ts); } };

  function style() {
    if (document.getElementById('cf-style')) return;
    const s = document.createElement('style'); s.id = 'cf-style';
    s.textContent = '.cf-src{display:inline-block;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid currentColor;line-height:1.5}' +
      '.cf-scan{color:#6fcf97}.cf-shop{color:#e0b84a}.cf-own{color:#9aa4b2}' +
      '.cf-row{border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px 12px;margin:8px 0}' +
      '.cf-head{display:flex;flex-wrap:nowrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px}.cf-head b{flex:none;font-size:15px}.cf-head .cf-src{font-size:11px;padding:2px 7px;white-space:nowrap;min-width:0}.cf-sum{font-size:15px;line-height:1.7;margin:6px 0 2px}.cf-share{margin-top:8px}' +
      '.cf-line{margin:3px 0;font-size:14px;overflow-wrap:anywhere}.cf-line b{font-weight:700}' +
      '.cf-gap{border:1px solid #e0b84a;border-radius:12px;padding:10px 12px;margin:8px 0;font-size:14px;line-height:1.7;overflow-wrap:anywhere}' +
      '.cf-explain h2{font-size:17px;margin:0 0 6px}.cf-explain h3{font-size:15px;margin:12px 0 4px}.cf-explain p{margin:4px 0;font-size:14px;line-height:1.75}' +
      '.cf-fields-box{border:1px solid rgba(255,255,255,.12);border-radius:12px;margin:8px 0;overflow:hidden}' +
      '.cf-frow{display:flex;align-items:baseline;gap:6px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.08);font-size:14px;flex-wrap:wrap}.cf-frow .cf-src{flex:none;white-space:nowrap;font-size:11px;padding:1px 6px}' +
      '.cf-frow:last-child{border-bottom:0}.cf-frow.miss{background:rgba(224,184,74,.10)}' +
      '.cf-fk{flex:0 0 38%;color:#9aa4b2}.cf-fv{flex:1 1 auto;font-weight:700;overflow-wrap:anywhere}.cf-fv i{font-weight:400;color:#e0b84a;font-style:normal}' +
      '.cf-block{border:1px solid #e0b84a;border-radius:12px;padding:10px 12px}.cf-block ul{margin:6px 0 10px;padding-inline-start:20px}.cf-block li{font-size:14px;line-height:1.7}' +
      '.cf-photos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}' +
      '.cf-photos figure{margin:0;position:relative}.cf-photos img{width:100%;height:auto;border-radius:8px;display:block}' +
      '.cf-photos figcaption{font-size:11px;color:#9aa4b2;margin-top:2px}' +
      '.cf-pdel{position:absolute;top:2px;inset-inline-end:2px;border:0;border-radius:50%;width:22px;height:22px;line-height:1;background:rgba(0,0,0,.6);color:#fff;font-size:15px}' +
      '.cf-photo-print figure{margin:8px 0}.cf-photo-print img{max-width:100%;border-radius:8px}' +
      '.cf-notes-body{font-size:14px;line-height:1.8;white-space:pre-wrap}' +
      '.cf-share .btn[disabled]{opacity:.45;cursor:not-allowed}' +
      '.cf-notes-doc h3{font-size:15px;margin:10px 0 4px}' +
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
  const idLabel = (c) => c.kind === 'vin' ? T('VIN', 'الشاسيه') + ': <bdi dir="ltr">' + esc(c.key) + '</bdi>' : c.kind === 'plate' ? T('Plate', 'اللوحة') + ': <bdi>' + esc(plateOf(c)) + '</bdi>' : T('No plate or VIN recorded yet', 'مفيش لوحة ولا شاسيه متسجلين لسه');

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

  /* What a buyer reads first: the total on its own line, then the breakdown on the line below it,
     largest count first. One line carrying «مرة» next to «٣ مرات» was misread by a careful reader at
     normal size, and this line is the one a customer reads, so the total never sits inside it. */
  function summary(es) {
    es = es.filter((e) => !e.simulated); const n = es.length; if (!n) return '';
    const ar = SAD.lang === 'ar';
    const by = { workshop: 0, scanner: 0, entered: 0 }; es.forEach((e) => { by[SRC[e.src] ? e.src : 'entered']++; });
    const days = (es[es.length - 1].ts - es[0].ts) / 864e5;
    const en1 = (c) => (c === 1 ? 'once' : c === 2 ? 'twice' : c + ' times');
    const arT = (c) => SAD.arCount(c, { one: 'مرة واحدة', two: 'مرتين', few: 'مرات', many: 'مرة' });
    const label = { workshop: ['by a workshop', 'من ورشة'], scanner: ['read from the car’s computer', 'قراية من كمبيوتر العربية'], entered: ['by the owner', 'من صاحب العربية'] };
    const keys = ['workshop', 'scanner', 'entered'].filter((k) => by[k]).sort((a, b) => by[b] - by[a]);
    const part = (k) => (ar ? (by[k] === 1 ? 'مرة' : arT(by[k])) + ' ' + label[k][1] : en1(by[k]) + ' ' + label[k][0]);
    let spanEn, spanAr;
    if (days < 2) { spanEn = ' on one day'; spanAr = ' في يوم واحد'; }
    else if (days < 45) { const d = Math.round(days); spanEn = ' over ' + d + ' days'; spanAr = ' على مدى ' + SAD.arCount(d, { one: 'يوم واحد', two: 'يومين', few: 'أيام', many: 'يوم' }); }
    else { const m = Math.round(days / 30.44); spanEn = ' over ' + m + ' months'; spanAr = ' على مدى ' + SAD.arCount(m, { one: 'شهر واحد', two: 'شهرين', few: 'شهور', many: 'شهر' }); }
    /* one record: the sentence carries its own source and there is no breakdown line to misread */
    if (n === 1) return T('This car was recorded once, ' + part(keys[0]) + '.', 'العربية دي اتسجلت مرة واحدة، ' + part(keys[0]) + '.');
    const head = T('This car was recorded ' + en1(n) + spanEn + '.', 'العربية دي اتسجلت ' + arT(n) + spanAr + '.');
    return head + '\n' + keys.map(part).join(' · ');
  }

  /* the owner's hand-over: a plain copy of what this phone recorded, with who wrote each line.
     It says what it is and nothing more: no stamp, no guarantee. */
  function docBody(c) {
    const ar = SAD.lang === 'ar'; const es = c.entries.filter((e) => !e.simulated); const g = gaps(es); const gm = new Map(g.map((x) => [x.at, x]));
    const css = '.cf-doc{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#14161a;background:#fff;padding:16px;line-height:1.7;box-sizing:border-box}.cf-doc h1{font-size:20px;margin:0 0 6px}' +
      '.cf-doc .cf-row{border:1px solid #d8dbe0;border-radius:10px;padding:8px 10px;margin:8px 0}.cf-doc .cf-head{display:flex;justify-content:space-between;gap:8px;margin-bottom:4px}.cf-doc .cf-line{margin:3px 0;font-size:15px}.cf-doc .muted{color:#5a6068}.cf-doc .small{font-size:12px}' +
      '.cf-doc .cf-src{font-size:12px;font-weight:700;padding:1px 8px;border-radius:999px;border:1px solid currentColor}.cf-doc .cf-scan{color:#1b7a43}.cf-doc .cf-shop{color:#8a5a00}.cf-doc .cf-own{color:#555}' +
      '.cf-doc .cf-gap{border:1px solid #8a5a00;border-radius:10px;padding:8px 10px;margin:8px 0;font-size:14px}.cf-doc .chip{border:1px solid #d8dbe0;border-radius:6px;padding:0 6px;margin:0 2px;font-family:monospace}.cf-doc .cf-sum{font-size:15px;font-weight:600}.cf-doc footer{margin-top:18px;border-top:1px solid #d8dbe0;padding-top:8px;font-size:12px;color:#5a6068}';
    const note = T('This is a copy of what this phone recorded about this car, with who wrote each line: the car’s computer, a workshop, or the owner. It is not a certificate and nobody has checked it. A buyer can read each line and its source and judge for himself. The odometer is sent by the car itself when the car supports it. An empty line means it was not available, not that anyone hid it.', 'ده نسخة من اللي التليفون ده سجّله عن العربية دي، ومعاه مين كتب كل سطر: كمبيوتر العربية، أو ورشة، أو صاحب العربية. مش شهادة ومحدش راجعه. المشتري يقرا كل سطر ومصدره ويحكم بنفسه. العداد بيتبعت من العربية نفسها لما العربية تدعمه. السطر الفاضي معناه إنه مش متاح، مش إن حد خبّاه.');
    return `<style>${css}</style><div class="cf-doc" xmlns="http://www.w3.org/1999/xhtml" dir="${ar ? 'rtl' : 'ltr'}" lang="${ar ? 'ar' : 'en'}">
      <h1>${T('Car file', 'ملف العربية')}</h1><p>${esc(carName(c))} · ${idLabel(c)}</p>${fieldsDoc(c.key)}<p class="cf-sum">${esc(summary(es)).replace(/\n/g, '<br>')}</p>
      ${es.map((e) => entryHtml(e) + (gm.get(e.id) ? gapHtml(gm.get(e.id)) : '')).join('')}
      ${notesDoc(c.key)}
      <footer>${note}<br/>${T('Copied on ', 'اتنسخ يوم ')}${esc(day(Date.now()))}. ${T('Made by Smart Auto Doctor, kept on the phone it was recorded on.', 'من Smart Auto Doctor، ومحفوظ على التليفون اللي اتسجل عليه.')}</footer></div>`;
  }
  function docHtml(c) {
    const ar = SAD.lang === 'ar';
    return `<!doctype html><html lang="${ar ? 'ar' : 'en'}" dir="${ar ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(T('Car file', 'ملف العربية'))}</title><style>body{margin:0;max-width:760px}</style></head><body>${docBody(c)}</body></html>`;
  }

  /* One tall picture of the copy, drawn by the browser itself so the Arabic is shaped and joined
     correctly. No library and no network: the page is laid out in the browser, turned into an SVG
     picture and painted onto a canvas. It opens inline in WhatsApp with nothing to install. */
  function docImage(c) {
    return new Promise((resolve) => {
      let host = null;
      const done = (b) => { if (host) host.remove(); resolve(b); };
      try {
        const W = 420; /* about a phone's width, so the text is phone-sized when the picture fills the screen */
        host = document.createElement('div');
        host.style.cssText = 'position:fixed;left:-9999px;top:0;width:' + W + 'px;visibility:hidden';
        host.innerHTML = docBody(c); document.body.appendChild(host);
        const node = host.querySelector('.cf-doc'); node.style.width = W + 'px';
        const H = Math.ceil(node.getBoundingClientRect().height);
        host.style.cssText = 'width:' + W + 'px;background:#fff'; /* the off-screen placement must not travel into the picture */
        const xml = new XMLSerializer().serializeToString(host);
        const scale = H * 3 <= 14000 ? 3 : H * 2 <= 14000 ? 2 : 1;
        if (H * scale > 16000) return done(null);
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><foreignObject x="0" y="0" width="' + W + '" height="' + H + '">' + xml + '</foreignObject></svg>';
        const img = new Image();
        img.onerror = () => done(null);
        img.onload = () => {
          try {
            const cv = document.createElement('canvas'); cv.width = W * scale; cv.height = H * scale;
            const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.scale(scale, scale); g.drawImage(img, 0, 0);
            cv.toBlob((b) => done(b || null), 'image/png');
          } catch (e) { done(null); }
        };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      } catch (e) { done(null); }
    });
  }
  async function handOver(c) {
    const name = 'car-file-' + new Date().toISOString().slice(0, 10);
    const blob = await docImage(c);
    if (blob) {
      let file = null; try { file = new File([blob], name + '.png', { type: 'image/png' }); } catch (e) { /* silent: capability check: the caller tests the result for null */ }
      if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: T('Car file', 'ملف العربية') }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      try {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.png'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000); return;
      } catch (e) { SAD.softFail('image download', e); }
    }
    /* the picture could not be made on this phone: fall back to the file */
    await SAD.reportid.deliver(docHtml(c), name + '.html', T('Car file', 'ملف العربية'));
  }

  function entryHtml(e) {
    const s = srcOf(e.src);
    const odo = e.odo ? `<div class="cf-line"><b>${T('Odometer', 'العداد')}:</b> ${km(e.odo.km)} <span class="muted small">(${T(srcOf(e.odo.src).en, srcOf(e.odo.src).ar)})</span></div>`
      : `<div class="cf-line muted"><b>${T('Odometer', 'العداد')}:</b> ${T('not recorded this time', 'مش متسجل المرة دي')}</div>`;
    const codes = (e.codes || []).length ? `<div class="cf-line"><b>${T('Fault codes', 'أكواد الأعطال')}:</b> <span class="chips">${e.codes.map((c) => `<span class="chip code">${esc(c)}</span>`).join('')}</span></div>`
      : (e.kind === 'scan' ? `<div class="cf-line"><b>${T('Fault codes', 'أكواد الأعطال')}:</b> ${T('none found', 'مفيش أكواد')}</div>` : '');
    const ready = e.kind === 'scan' ? (e.ready ? `<div class="cf-line"><b>${T('Readiness', 'الجاهزية')}:</b> ${T(e.ready.ready + ' of ' + e.ready.total + ' checks finished', e.ready.ready + ' من ' + e.ready.total + ' فحوصات خلصت')}</div>` : `<div class="cf-line muted"><b>${T('Readiness', 'الجاهزية')}:</b> ${T('not recorded this time', 'مش متسجلة المرة دي')}</div>`) : '';
    const rp = e.repair ? `<div class="cf-line"><b>${T('Done', 'اتعمل')}:</b> ${esc(e.repair.work || '')}${(e.repair.parts || []).length ? ' · ' + T('Parts', 'القطع') + ': ' + e.repair.parts.map((p) => esc(p.name) + (p.qty > 1 ? ' ×' + p.qty : '')).join('، ') : ''}</div>` : '';
    return `<div class="cf-row"><div class="cf-head"><b>${esc(sday(e.ts))}</b><span class="cf-src ${s.cls}">${T(s.en, s.ar)}</span></div>${odo}${codes}${ready}${rp}</div>`;
  }

  /* ---- what the file is, in the owner's words ---- */
  function explainHtml() {
    return `<section class="card cf-explain">
      <h2>${T('What is this file?', 'الملف ده إيه؟')}</h2>
      <p>${T('It is the car’s own record: every scan, every fault that was found or cleared, the odometer readings, photos and repairs. It builds itself as you use the app, and it stays on this phone.', 'ده سجل العربية نفسها: كل فحص، وكل عطل اتلقى أو اتشال، وقراءات العداد، والصور، والإصلاحات. بيتكوّن لوحده وانت بتستخدم التطبيق، وبيفضل على التليفون ده.')}</p>
      <h3>${T('How does it work?', 'بيشتغل إزاي؟')}</h3>
      <p>${T('Every line names who wrote it: the car’s own computer, a workshop, or you. When you show the file to a buyer he reads each line with its source and judges it himself.', 'كل سطر مكتوب جنبه مين كتبه: كمبيوتر العربية، أو ورشة، أو انت. لما تعرض الملف على مشتري، بيقرا كل سطر ومصدره ويحكم بنفسه.')}</p>
      <h3>${T('What it is not', 'وهو مش إيه')}</h3>
      <p>${T('It is not a marketplace: no listings, no search, no sellers, no messages to strangers. It is a file you own and you decide who sees it.', 'مش سوق: مفيش إعلانات ولا بحث ولا بائعين ولا رسايل لناس غريبة. ده ملف بتاعك وانت اللي تقرر مين يشوفه.')}</p>
      <p class="muted small">${T('The car’s computer answers some of it by itself. The rest you type, and the file says so on every line: a typed line is your word, not a measurement.', 'كمبيوتر العربية بيرد على جزء منه لوحده. الباقي انت بتكتبه، والملف بيقول كده على كل سطر: السطر المكتوب بكلامك مش قياس.')}</p>
    </section>`;
  }

  /* ---- the car's own details, each with where it came from ---- */
  const srcChip = (src) => src === 'car'
    ? `<span class="cf-src cf-scan">${T('from the car', 'من العربية')}</span>`
    : `<span class="cf-src cf-own">${T('typed by the owner', 'مكتوب بيد المالك')}</span>`;
  function fieldsDoc(k) {
    const cf = SAD.carfile || {};
    if (!cf.fieldsFor) return '';
    const rows = cf.fieldsFor(k).filter((f) => f.value);
    if (!rows.length) return '';
    return `<table class="cf-fields">${rows.map((f) => `<tr><th>${esc(T(f.en, f.ar))}</th><td>${esc(numWord(f))}</td><td>${esc(T(f.src === 'car' ? 'from the car' : 'typed by the owner', f.src === 'car' ? 'من العربية' : 'مكتوب بيد المالك'))}</td></tr>`).join('')}</table>`;
  }
  /* the owner's notes, only when he chose to include them */
  function notesDoc(k) {
    const cf = SAD.carfile || {};
    if (!cf.notesFor || !cf.notesShared || !cf.notesShared(k)) return '';
    const n = cf.notesFor(k); if (!n) return '';
    return `<div class="cf-notes-doc"><h3>${T('The owner’s notes', 'ملاحظات صاحب العربية')}</h3><p>${esc(n).replace(/\n/g, '<br>')}</p></div>`;
  }
  /* numbers in the app's own digits in Arabic, plain digits in English */
  const numWord = (f) => {
    const n = Number(String(f.value).replace(/[^\d]/g, ''));
    if (!n || (f.id !== 'odo' && f.id !== 'year')) return f.value;
    if (SAD.lang !== 'ar') return String(n);
    /* a year takes no thousands mark; a reading does */
    if (f.id === 'year') return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
    return SAD.paperNum ? SAD.paperNum(n, 0) : String(n);
  };
  function fieldsScreen(c) {
    const cf = SAD.carfile || {};
    if (!cf.fieldsFor) return '';
    const all = cf.fieldsFor(c.key);
    const rows = all.filter((f) => f.req || f.value);
    const gaps = cf.gapsFor ? cf.gapsFor(c.key) : [];
    const bad = new Set(gaps.map((g) => g.id));
    return `<div class="cf-fields-box">${rows.map((f) => {
      const miss = bad.has(f.id);
      return `<div class="cf-frow${miss ? ' miss' : ''}"><span class="cf-fk">${esc(T(f.en, f.ar))}</span><span class="cf-fv">${f.value ? esc(numWord(f)) : `<i>${T('missing', 'ناقص')}</i>`}</span>${f.src ? srcChip(f.src) : ''}</div>`;
    }).join('')}</div>
    <p class="muted small">${T('The plate and the odometer are the only two the file will not come out without. The rest is up to you.', 'اللوحة والعداد بس هما اللي الملف مش بيطلع من غيرهم. الباقي براحتك.')}</p>
    <button class="btn sm" id="cf-edit">${T('Car details and private notes', 'بيانات العربية وملاحظاتك')}</button>`;
  }
  /* the form: everything the report needs, in one place */
  function editForm(c) {
    const cf = SAD.carfile; const m = cf.metaFor ? cf.metaFor(c.key) : {};
    const fields = (cf.FIELD || []).map((f) => `<label>${esc(T(f.en, f.ar))}${f.req ? '' : ' <span class="muted small">(' + T('optional', 'اختياري') + ')</span>'}<input id="cfm-${f.id}" value="${esc(m[f.id] == null ? '' : m[f.id])}" ${f.id === 'odo' || f.id === 'year' ? 'inputmode="numeric"' : ''}></label>`).join('');
    const notes = `<label>${T('Your own notes about this car', 'ملاحظاتك انت عن العربية دي')} <span class="muted small">(${T('private', 'لنفسك')})</span><textarea id="cfm-notes" rows="4">${esc(m.notes || '')}</textarea></label>
      <label class="row" style="gap:8px;align-items:center"><input type="checkbox" id="cfm-notesshare" ${m.notesShare ? 'checked' : ''} style="width:auto"> <span class="small">${T('Include these notes in the copy I hand over', 'ضيف الملاحظات دي في النسخة اللي بسلّمها')}</span></label>
      <p class="muted small">${T('Your notes stay on this phone and are never in the copy unless you tick that box.', 'ملاحظاتك بتفضل على التليفون ده ومش بتظهر في النسخة إلا لو علّمت على الصندوق ده.')}</p>`;
    const car = cf.carOdo && cf.carOdo(c.key);
    const note = car ? `<p class="muted small">${T('The odometer the car sent on ' + day(car.ts || Date.now()) + ' is ' + car.km + ' km. It fills the odometer line by itself; you do not have to type it.', 'قراءة العداد اللي العربية بعتتها ' + car.km + ' كم بتتحسب لوحدها، مش محتاج تكتبها.')}</p>` : '';
    SAD.modal({
      title: T('The car’s details', 'بيانات العربية'),
      html: `<p class="muted small">${T('The plate and the odometer go on the file a buyer reads, and it is not issued without them. Everything else is your choice.', 'اللوحة والعداد بيظهروا في الملف اللي المشتري بيقراه، والملف مش بيطلع من غيرهم. الباقي براحتك.')}</p>${fields}${note}${notes}`,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save', 'احفظ'), value: true }]
    }).then((ok) => {
      if (!ok) return;
      const patch = {};
      (cf.FIELD || []).forEach((f) => { const el = document.getElementById('cfm-' + f.id); if (el) patch[f.id] = el.value.trim(); });
      const nt = document.getElementById('cfm-notes'); if (nt) patch.notes = nt.value;
      const ns = document.getElementById('cfm-notesshare'); if (ns) patch.notesShare = !!ns.checked;
      cf.setMeta(c.key, patch); SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); SAD.render();
    });
  }

  /* ---- photos: the owner's own pictures, on this phone ---- */
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => {
        try {
          const sc = Math.min(1, 800 / Math.max(img.width || 1, img.height || 1));
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round((img.width || 1) * sc)); cv.height = Math.max(1, Math.round((img.height || 1) * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          const data = cv.toDataURL('image/jpeg', 0.7); URL.revokeObjectURL(url);
          resolve({ data, w: cv.width, h: cv.height });
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }
  function notesCard(c) {
    const cf = SAD.carfile || {}; if (!cf.notesFor) return '';
    const n = cf.notesFor(c.key);
    return `<section class="card cf-notes"><h2>${T('Your notes, for yourself', 'ملاحظاتك لنفسك')}</h2>
      <p class="muted small">${T('Only you see these. They are not in the copy you hand over unless you tick the box.', 'محدش بيشوفها غيرك. مش في النسخة اللي بتسلّمها إلا لو علّمت على الصندوق.')}</p>
      ${n ? `<p class="cf-notes-body">${esc(n).replace(/\n/g, '<br>')}</p>` : `<p class="muted small">${T('Nothing written yet.', 'لسه مفيش حاجة مكتوبة.')}</p>`}
      <button class="btn sm" id="cf-edit3">${T('Write or edit', 'اكتب أو عدّل')}</button></section>`;
  }
  function photosHtml(c) {
    const cf = SAD.carfile || {}; if (!cf.photosFor) return '';
    const ps = cf.photosFor(c.key);
    return `<section class="card"><h2>${T('Photos', 'الصور')}</h2>
      <p class="muted small">${T('Photos of the car stay on this phone. Up to ' + (cf.PHOTO_CAP || 6) + ' are kept for each car.', 'صور العربية بتفضل على التليفون ده. بيتحفظ لحد ' + (cf.PHOTO_CAP || 6) + ' صور لكل عربية.')}</p>
      ${ps.length ? `<div class="cf-photos">${ps.map((p) => `<figure><img src="${p.data}" alt=""><button class="cf-pdel" data-pdel="${esc(p.id)}" aria-label="${T('Remove this photo', 'امسح الصورة')}">×</button><figcaption>${esc(sday(p.ts))}</figcaption></figure>`).join('')}</div>` : `<p class="muted small">${T('No photos yet.', 'لسه مفيش صور.')}</p>`}
      <label class="btn sm">${T('Add a photo', 'ضيف صورة')}<input type="file" accept="image/*" id="cf-photo" hidden></label>
    </section>`;
  }

  V.carfile = function (root) {
    style();
    const cf = SAD.carfile || {}; const live = cf.check ? cf.check() : false;
    const late = cf.sweep ? cf.sweep() : 0; /* anything the hook missed shows up here, and is said out loud */
    const off = !live ? `<div class="cf-off">${T('Recording is off. New scans and jobs are not being added to the car file. Tell the developer.', 'التسجيل واقف. الفحوصات والشغل الجديد مش بيتضاف لملف العربية. بلّغ المطوّر.')}</div>` : '';
    const lateNote = live && late ? `<div class="cf-off">${T(late + ' item(s) were not recorded when they happened and were added now.', late + ' حاجة ماتسجلتش وقت ما حصلت واتضافت دلوقتي.')}</div>` : '';
    const healed = cf.status && cf.status.healed ? `<div class="cf-off">${T('Some saved lines were changed by something else and were put back.', 'في سطور متسجلة اتغيرت من حاجة تانية واتردّت زي ما كانت.')}</div>` : '';
    const cs = cars();
    cs.forEach((c) => { c.entries = c.entries.filter((e) => !e.simulated); });
    if (sel && !cs.some((c) => c.key === sel)) sel = null;
    if (!sel && cs.length === 1) sel = cs[0].key;
    let body;
    if (!cs.length) body = `<section class="card"><p>${T('Nothing recorded yet. Every scan, workshop job and visit from now on is added here by itself.', 'لسه مفيش حاجة متسجلة. كل فحص وشغل ورشة وزيارة من دلوقتي بتتضاف هنا لوحدها.')}</p></section>`;
    else if (!sel) body = `<section class="card">${cs.map((c) => `<div class="acard"><div class="ac-head"><b>${esc(carName(c))}</b><span class="chip">${c.entries.length}</span></div><small class="muted">${idLabel(c)}</small><div class="row"><button class="btn sm primary" data-cf="${esc(c.key)}">${T('Open the file', 'افتح الملف')}</button></div></div>`).join('')}</section>`;
    else {
      const c = cs.find((x) => x.key === sel); const g = gaps(c.entries); const gm = new Map(g.map((x) => [x.at, x]));
      const missing = cf.gapsFor ? cf.gapsFor(c.key) : [];
      const readyNow = missing.length === 0;
      const chassis = c.kind === 'vin'
        ? `<div class="cf-line"><b>${T('Chassis (VIN)', 'الشاسيه')}:</b> <bdi dir="ltr">${esc(c.key)}</bdi> ${srcChip('car')}</div>`
        : `<div class="cf-line"><b>${T('Chassis (VIN)', 'الشاسيه')}:</b> ${T('not read yet', 'لسه ما اتقريش')}</div>
           <p class="muted small">${T('The app reads the chassis from the car’s computer. That is switched on only after it is tested on a real car, so this file is tied to the plate for now and nothing here claims the chassis was checked.', 'التطبيق بيقرا الشاسيه من كمبيوتر العربية. ده بيتشغّل بعد ما يتجرب على عربية حقيقية، فالملف مربوط باللوحة دلوقتي، ومفيش حاجة هنا بتقول إن الشاسيه اتأكد.')}</p>`;
      const block = readyNow ? '' : `<section class="card cf-block"><h2>${T('The file is not ready to hand over', 'الملف لسه مش جاهز يتسلّم')}</h2>
        <p>${T('It is not issued or printed while a line is missing. What is still needed:', 'مش بيطلع ولا بيتطبع وسطر ناقص. اللي لسه ناقص:')}</p>
        <ul>${missing.map((m) => `<li>${esc(T(m.en, m.ar))}</li>`).join('')}</ul>
        <button class="btn primary" id="cf-edit2">${T('Fill it in', 'كمّل البيانات')}</button></section>`;
      body = `<section class="card"><h2>${esc(carName(c))}</h2><p class="small">${idLabel(c)}</p>${chassis}${fieldsScreen(c)}<p class="cf-sum">${esc(summary(c.entries)).replace(/\n/g, '<br>')}</p>
        <div class="cf-share noprint">${readyNow
          ? `<button class="btn primary" id="cf-share">${T('Hand over a copy', 'سلّم نسخة')}</button> <button class="btn" id="cf-print">${T('Print or save as PDF', 'اطبع أو احفظ PDF')}</button>`
          : `<button class="btn primary" disabled aria-disabled="true">${T('Hand over a copy', 'سلّم نسخة')}</button> <button class="btn" disabled aria-disabled="true">${T('Print or save as PDF', 'اطبع أو احفظ PDF')}</button><p class="muted small">${T('The copy comes out when every line above is filled in.', 'النسخة بتطلع لما كل السطور اللي فوق تتكمّل.')}</p>`}</div>
        ${cs.length > 1 ? `<button class="btn sm" data-cf="">${T('All cars', 'كل العربيات')}</button>` : ''}</section>
        ${block}
        ${notesCard(c)}
        ${photosHtml(c)}
        <section class="card">${c.entries.map((e) => entryHtml(e) + (gm.get(e.id) ? gapHtml(gm.get(e.id)) : '')).join('')}</section>`;
    }
    root.innerHTML = `<h1>${T('Car file', 'ملف العربية')}</h1>${off}${lateNote}${healed}${explainHtml()}${body}`;
    /* the details form, from either place it can be opened */
    ['cf-edit', 'cf-edit2', 'cf-edit3'].forEach((id) => { const b = root.querySelector('#' + id); if (b) b.addEventListener('click', () => { const c = cs.find((x) => x.key === sel); if (c) editForm(c); }); });
    /* photos */
    const pin = root.querySelector('#cf-photo');
    if (pin) pin.addEventListener('change', async () => {
      const f = pin.files && pin.files[0]; if (!f) return;
      try { const shot = await shrink(f); if (cf.addPhoto) { cf.addPhoto(sel, shot, ''); SAD.save(); SAD.toast(T('Photo added', 'الصورة اتضافت')); SAD.render(); } }
      catch (e) { SAD.toast(T('This photo could not be read on this phone', 'الصورة دي مقدرتش تتقري على التليفون'), 'bad'); }
    });
    SAD.$$('[data-pdel]', root).forEach((b) => b.addEventListener('click', () => { if (cf.delPhoto && cf.delPhoto(b.dataset.pdel)) { SAD.save(); SAD.render(); } }));
    const sh = root.querySelector('#cf-share');
    if (sh) {
      const c = cs.find((x) => x.key === sel);
      const ask = () => SAD.modal({ title: T('Hand over a copy?', 'تسلّم نسخة؟'), html: `<p>${T('You are about to give someone a copy of this car’s file: dates, odometer readings, fault codes, repairs and parts names, each with who wrote it. No prices, no customer names, no phone numbers. Only you decide who gets it.', 'انت هتدّي حد نسخة من ملف العربية: تواريخ وقراءات عداد وأكواد أعطال وإصلاحات وأسماء قطع، وكل سطر معاه مين كتبه. من غير أسعار ولا أسماء عملاء ولا أرقام تليفونات. انت بس اللي تقرر مين ياخدها.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Hand over', 'سلّم'), value: true }] });
      sh.addEventListener('click', async () => { if (!(await ask())) return; await handOver(c); });
      /* the print goes through the app's paper path like every other sheet, so it comes out framed
         with the workshop line and «صفحة ن من م», not as a screenshot of the screen */
      root.querySelector('#cf-print').addEventListener('click', () => {
        const cc = cs.find((x) => x.key === sel);
        if (!cc) return;
        const ps = (cf.photosFor && cf.photosFor(cc.key)) || [];
        const photoBlock = ps.length ? `<div class="cf-photo-print"><h2>${T('Photos', 'الصور')}</h2>${ps.map((p) => `<figure><img src="${p.data}" alt=""><figcaption>${esc(sday(p.ts))}</figcaption></figure>`).join('')}</div>` : '';
        if (SAD.printSheet) { const box = document.createElement('div'); box.className = 'report'; box.innerHTML = (SAD.paperHead ? SAD.paperHead() : '') + docBody(cc) + photoBlock; SAD.printSheet(box); }
        else SAD.printGuard && SAD.printGuard(box);
      });
    }
    SAD.$$('[data-cf]', root).forEach((b) => b.addEventListener('click', () => { sel = b.dataset.cf || null; SAD.render(); }));
  };
  /* For us, not for a buyer: what the car actually answered to the odometer request, scan by scan,
     silent ones included. Not linked from anywhere and never part of the copy that is handed over. */
  V.carfileraw = function (root) {
    style();
    const rows = ((SAD.carfile && SAD.carfile.all()) || []).filter((e) => e.kind === 'scan' && !e.simulated).sort((a, b) => b.ts - a.ts);
    const data = rows.map((e) => ({ when: (function (t) { const x = new Date(t), p = (n) => String(n).padStart(2, '0'); return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()) + ' ' + p(x.getHours()) + ':' + p(x.getMinutes()); })(e.ts), key: e.keyKind, asked: e.odoRead ? e.odoRead.asked : null, answered: e.odoRead ? e.odoRead.answered : null, why: e.odoRead ? e.odoRead.why : 'not-asked', usedKm: e.odo ? e.odo.km : null, raw: e.odoRead ? e.odoRead.raw : [] }));
    root.innerHTML = `<h1>${T('Odometer replies', 'ردود العداد')}</h1><p class="muted small">${T('What each car answered when asked for its odometer. Silent replies are kept too.', 'اللي كل عربية ردّت بيه لما اتسألت عن العداد. الردود الفاضية محفوظة كمان.')}</p>
      <div class="row noprint"><button class="btn primary" id="cfr-copy">${T('Copy all', 'انسخ الكل')}</button></div>
      ${rows.length ? data.map((d) => `<div class="cf-row"><div class="cf-head"><b>${esc(d.when)}</b><span class="chip">${esc(d.why)}</span></div><div class="cf-line"><bdi dir="ltr">asked=${esc(d.asked)} answered=${esc(d.answered)} used=${esc(d.usedKm == null ? 'none' : d.usedKm + ' km')}</bdi></div><pre dir="ltr" style="white-space:pre-wrap;margin:4px 0;font-size:12px">${d.raw.length ? esc(d.raw.join('\n')) : '(no reply lines)'}</pre></div>`).join('') : `<div class="card"><p>${T('No real scan has been recorded yet.', 'لسه مفيش فحص حقيقي متسجل.')}</p></div>`}`;
    const b = root.querySelector('#cfr-copy');
    if (b) b.addEventListener('click', async () => { const txt = JSON.stringify(data, null, 1); try { await navigator.clipboard.writeText(txt); SAD.toast(T('Copied', 'اتنسخ')); } catch (e) { SAD.toast(T('Could not copy on this phone', 'مقدرتش أنسخ على التليفون ده'), 'bad'); } });
  };
  if (SAD.routes.def) SAD.routes.def('carfileraw', { icon: 'folder', en: 'Odometer replies', ar: 'ردود العداد', group: 'setup', tool: false });
  V.carfile._doc = () => docHtml(cars()[0]);
  V.carfile._img = () => docImage(cars()[0]);
  SAD.addTile('carfile', 'folder', 'Car file', 'ملف العربية', 'The car’s own history', 'تاريخ العربية من نفسها', 6);
})();
