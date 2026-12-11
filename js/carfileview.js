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
      <h1>${T('Car file', 'ملف العربية')}</h1><p>${esc(carName(c))} · ${idLabel(c)}</p><p class="cf-sum">${esc(summary(es)).replace(/\n/g, '<br>')}</p>
      ${es.map((e) => entryHtml(e) + (gm.get(e.id) ? gapHtml(gm.get(e.id)) : '')).join('')}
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
      let file = null; try { file = new File([blob], name + '.png', { type: 'image/png' }); } catch (e) {}
      if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: T('Car file', 'ملف العربية') }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      try {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.png'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000); return;
      } catch (e) {}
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
    const intro = `<p class="muted small">${T('The car’s own record, kept on this phone only. It shows what was seen, when, and who wrote it down. It is not a rating and it gives no price. The owner decides who sees it.', 'سجل العربية نفسها، محفوظ على التليفون ده بس. بيعرض اللي اتشاف، إمتى، ومين كتبه. مش تقييم ومش بيقول سعر. صاحب العربية هو اللي يقرر مين يشوفه.')} ${T('The odometer is sent by the car itself when the car supports it. An empty line means it was not available, not that anyone hid it.', 'العداد بيتبعت من العربية نفسها لما العربية تدعمه. السطر الفاضي معناه إنه مش متاح، مش إن حد خبّاه.')}</p>`;
    let body;
    if (!cs.length) body = `<section class="card"><p>${T('Nothing recorded yet. Every scan, workshop job and visit from now on is added here by itself.', 'لسه مفيش حاجة متسجلة. كل فحص وشغل ورشة وزيارة من دلوقتي بتتضاف هنا لوحدها.')}</p></section>`;
    else if (!sel) body = `<section class="card">${cs.map((c) => `<div class="acard"><div class="ac-head"><b>${esc(carName(c))}</b><span class="chip">${c.entries.length}</span></div><small class="muted">${idLabel(c)}</small><div class="row"><button class="btn sm primary" data-cf="${esc(c.key)}">${T('Open the file', 'افتح الملف')}</button></div></div>`).join('')}</section>`;
    else {
      const c = cs.find((x) => x.key === sel); const g = gaps(c.entries); const gm = new Map(g.map((x) => [x.at, x]));
      body = `<section class="card"><h2>${esc(carName(c))}</h2><p class="small">${idLabel(c)}</p><p class="cf-sum">${esc(summary(c.entries)).replace(/\n/g, '<br>')}</p><div class="cf-share noprint"><button class="btn primary" id="cf-share">${T('Hand over a copy', 'سلّم نسخة')}</button> <button class="btn" id="cf-print">${T('Print or save as PDF', 'اطبع أو احفظ PDF')}</button></div>${cs.length > 1 ? `<button class="btn sm" data-cf="">${T('All cars', 'كل العربيات')}</button>` : ''}</section>
        <section class="card">${c.entries.map((e) => entryHtml(e) + (gm.get(e.id) ? gapHtml(gm.get(e.id)) : '')).join('')}</section>`;
    }
    root.innerHTML = `<h1>${T('Car file', 'ملف العربية')}</h1>${off}${lateNote}${healed}${intro}${body}`;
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
        if (SAD.printSheet) { const box = document.createElement('div'); box.className = 'report'; box.innerHTML = (SAD.paperHead ? SAD.paperHead() : '') + docBody(cc); SAD.printSheet(box); }
        else window.print();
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
