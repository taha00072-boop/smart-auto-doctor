/* Before / after the repair: one sheet that says what the car was doing before
   the work and what it does after it, from the car's own readings.
   Nothing is guessed: every number here was read from the car (or from the demo
   car, and then it says so). Everything stays on the phone. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  if (!SAD.db.rsheets) SAD.db.rsheets = [];
  if (!SAD.db.rsheetCur) SAD.db.rsheetCur = {};
  const PIDS = ['05', '06', '07', '0B', '0C', '0D', '0F', '10', '11', '42'];
  let printMode = false;

  const needConn = (t) => `<h1>${t}</h1><div class="card empty"><p>${T('Connect to a car or start the demo first.', 'اتصل بعربية أو ابدأ التجربة الأول.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'روح للاتصال')}</a></div>`;
  /* a reading on paper: Arabic-Indic when the app speaks Arabic, and nothing at all when there is no
     reading, so a sheet never prints a dash in place of a number */
  const unitAr = (u) => T({ 'km': 'km', 'km/h': 'km/h', 'L/h': 'L/h' }[u] || u, { 'km': 'كم', 'km/h': 'كم/س', 'L/h': 'لتر/س' }[u] || u);
  const valText = (x) => {
    if (x == null) return '';
    const s = SAD.paperNum ? SAD.paperNum(x, Math.abs(x) >= 100 ? 0 : 1) : (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1));
    /* Arabic paper: the minus is the true minus sign, not a hyphen that reads as a dash in a blank cell */
    return (SAD.lang === 'ar' && s.charAt(0) === '-') ? '\u2212' + s.slice(1) : s;
  };

  function capture(extra) {
    const v = SAD.vehicle();
    const live = {};
    (SAD.readplan && SAD.readplan.last ? SAD.readplan.last.read : PIDS).forEach((id) => { const val = SAD.live.last[id]; const p = SAD.pidById(id); if (val != null && p) live[id] = val; });
    const rd = SAD.readyResult, fr = SAD.freezeResult, sc = v ? SAD.lastScan(v.id) : null;
    return Object.assign({
      ts: Date.now(), vehicleId: v ? v.id : null, label: SAD.vehicleLabel(v), vin: v ? (v.vin || '') : '',
      odo: v ? (v.odo || '') : '', simulated: !!(SAD.session && SAD.session.simulated),
      codes: SAD.allDtcs().map((d) => d.code), mil: sc ? !!sc.mil : null,
      readiness: rd && rd.available ? { ready: rd.available.length - rd.notReady.length, total: rd.available.length, mil: !!rd.mil } : null,
      freeze: fr && fr.dtc ? fr.dtc : null, live
    }, extra || {});
  }

  function cmp(a, b) {
    const ca = new Set(a.codes), cb = new Set(b.codes);
    return { gone: [...ca].filter((c) => !cb.has(c)), still: [...ca].filter((c) => cb.has(c)), added: [...cb].filter((c) => !ca.has(c)) };
  }

  function verdict(before, after) {
    const c = cmp(before, after);
    if (!before.codes.length && !after.codes.length) {
      const anyRead = PIDS.some((id) => before.live[id] != null || after.live[id] != null);
      return { cls: '', en: 'No codes before and none after', ar: 'مفيش أكواد قبل ولا بعد', note: anyRead
        ? T('The car was not storing a fault code at either point. The sheet still shows the readings.', 'العربية مكانتش مخزّنة كود عطل في الحالتين. الورقة بتوريك القراءات بس.')
        : T('The car was not storing a fault code at either point.', 'العربية مكانتش مخزّنة كود عطل في الحالتين.') };
    }
    if (c.still.length) return { cls: 'bad', en: 'The fault is still there', ar: 'العطل لسه موجود', note: T('The same code is still stored after the work. Read the likely causes for it and check them again before changing another part.', 'نفس الكود لسه مخزّن بعد الشغل. راجع الأسباب المحتملة بتاعته واتأكد منها تاني قبل ما تغيّر قطعة تانية.') };
    if (c.gone.length && !c.added.length) return { cls: 'good', en: 'The codes that were there are gone', ar: 'الأكواد اللي كانت موجودة اختفت', note: T('That is a good sign, not proof. If the cause is still there the code comes back after a normal drive. Scan again after a few days of driving.', 'ده مؤشر كويس، مش دليل. لو السبب لسه موجود الكود بيرجع بعد مشوار عادي. افحص تاني بعد كام يوم سواقة.') };
    return { cls: 'warn', en: 'Something changed, and a new code appeared', ar: 'في حاجة اتغيرت وظهر كود جديد', note: T('A new code after a repair is common: a plug left off, a hose not fitted back, or the computer noticing something while the work was done. Read the new code before deciding.', 'ظهور كود جديد بعد الإصلاح حاجة عادية: فيشة ما اتركبتش، خرطوم مش راجع مكانه، أو الكمبيوتر لاحظ حاجة وقت الشغل. اقرأ الكود الجديد قبل ما تقرر.') };
  }

  function codesRow(before, after) {
    const c = cmp(before, after);
    const chip = (x, cls) => `<span class="chip code ${cls}">${esc(x)}</span>`;
    /* a blank next to a label reads as a gap on paper: the sheet says «مفيش» so the reader knows
       the row was checked and the answer is nothing */
    const none = `<span class="muted small">${T('none', 'مفيش')}</span>`;
    return `<dl class="kv">
      <dt>${T('Gone', 'اختفت')}</dt><dd>${c.gone.length ? c.gone.map((x) => chip(x, 'good')).join(' ') : none}</dd>
      <dt>${T('Still stored', 'لسه مخزّن')}</dt><dd>${c.still.length ? c.still.map((x) => chip(x, 'bad')).join(' ') : none}</dd>
      <dt>${T('New', 'جديد')}</dt><dd>${c.added.length ? c.added.map((x) => chip(x, 'warn')).join(' ') : none}</dd>
    </dl>`;
  }

  function readTable(before, after, paper) {
    const ids = PIDS.filter((id) => before.live[id] != null || after.live[id] != null);
    if (!ids.length) return paper ? '' : `<p class="muted small">${T('No live readings were captured. Open Live data for a few seconds before taking the snapshot.', 'مفيش قراءات حية اتسجلت. افتح البيانات الحية كام ثانية قبل ما تاخد اللقطة.')}</p>`;
    return `<div class="tablewrap"><table><thead><tr><th>${T('Reading', 'القراءة')}</th><th>${T('Before', 'قبل')}</th><th>${T('After', 'بعد')}</th><th>${T('Change', 'الفرق')}</th></tr></thead><tbody>${ids.map((id) => {
      const p = SAD.pidById(id), a = before.live[id], b = after.live[id];
      const d = (a != null && b != null) ? b - a : null;
      const out = (b != null && p.warn && ((p.warn[0] != null && b < p.warn[0]) || (p.warn[1] != null && b > p.warn[1])));
      return `<tr><td>${esc(SAD.L(p))}${out ? ' <span class="chip warn">' + T('out of range', 'خارج المدى') + '</span>' : ''}</td><td><bdi>${valText(a)}</bdi></td><td><bdi>${valText(b)}</bdi> ${esc(unitAr(p.unit || ''))}</td><td><bdi>${d == null ? '' : (d > 0 ? '+' : '') + valText(d)}</bdi></td></tr>`;
    }).join('')}</tbody></table></div>`;
  }

  const readyLine = (x) => (x.readiness ? `${SAD.paperNum(x.readiness.ready)}/${SAD.paperNum(x.readiness.total)} ${T('ready', 'جاهز')}` : T('not read', 'ما اقرتش'));

  function summaryText(cur) {
    const v = verdict(cur.before, cur.after), c = cmp(cur.before, cur.after);
    const L = [T('Before / after the repair', 'ورقة قبل وبعد الإصلاح') + ' · ' + SAD.fmtDate(cur.after.ts)];
    if (cur.before.label) L.push(T('Car', 'العربية') + ': ' + cur.before.label + (cur.before.vin ? ' · VIN ' + cur.before.vin : ''));
    if (cur.done && cur.done.desc) L.push(T('Work done', 'اللي اتعمل') + ': ' + cur.done.desc);
    if (cur.done && cur.done.part) L.push(T('Part', 'القطعة') + ': ' + cur.done.part);
    L.push(T('Codes before', 'الأكواد قبل') + ': ' + (cur.before.codes.join(', ') || '-'));
    L.push(T('Codes after', 'الأكواد بعد') + ': ' + (cur.after.codes.join(', ') || '-'));
    L.push(T('Gone', 'اختفت') + ': ' + (c.gone.join(', ') || '-') + ' · ' + T('Still', 'لسه') + ': ' + (c.still.join(', ') || '-') + ' · ' + T('New', 'جديد') + ': ' + (c.added.join(', ') || '-'));
    if (cur.before.readiness || cur.after.readiness) L.push(T('Readiness', 'الجاهزية') + ': ' + readyLine(cur.before) + ' → ' + readyLine(cur.after));
    PIDS.forEach((id) => { const p = SAD.pidById(id); const a = cur.before.live[id], b = cur.after.live[id]; if ((a != null || b != null) && p) L.push(SAD.L(p) + ': ' + valText(a) + ' → ' + valText(b) + ' ' + (p.unit || '')); });
    L.push(T('A code that disappeared is a good sign, not proof the cause is fixed.', 'اختفاء الكود مؤشر كويس، مش دليل إن السبب اتصلح.'));
    return L.join('\n');
  }

  V.repair = function (root) {
    const h = T('Before / after the repair', 'ورقة قبل وبعد الإصلاح');
    if (!SAD.session && !SAD.lastScan()) { root.innerHTML = needConn(h); return; }
    const v = SAD.vehicle(); const key = v ? v.id : 'none';
    const cur = SAD.db.rsheetCur[key] || null;

    if (printMode && cur && cur.after) {
      const vd = verdict(cur.before, cur.after);
      root.innerHTML = `<div class="row wrap noprint" style="margin-bottom:.6rem"><button class="btn" id="rsback">${T('Back', 'رجوع')}</button><button class="btn primary" id="rsshare">${T('Share', 'شارك')}</button><button class="btn" id="rsprint">${T('Print', 'اطبع')}</button><button class="btn" data-ask>${T('Ask the mechanic', 'اسأل الميكانيكي')}</button></div>
      <section class="card report"><h1>${T('Before / after the repair', 'ورقة قبل وبعد الإصلاح')}</h1>${SAD.paperHead()}
        <p>${esc(cur.before.label || T('No car selected', 'مفيش عربية مختارة'))}${cur.before.vin ? ' · VIN <bdi>' + esc(cur.before.vin) + '</bdi>' : ''}${cur.before.odo ? ' · ' + T('odometer', 'العداد') + ' ' + esc(SAD.paperNum(cur.before.odo)) + ' ' + T('km', 'كم') : ''}</p>
        <dl class="kv"><dt>${T('Before', 'قبل')}</dt><dd>${SAD.fmtDatePaper ? SAD.fmtDatePaper(cur.before.ts) : esc(SAD.fmtDate(cur.before.ts))}</dd><dt>${T('After', 'بعد')}</dt><dd>${SAD.fmtDatePaper ? SAD.fmtDatePaper(cur.after.ts) : esc(SAD.fmtDate(cur.after.ts))}</dd>
          ${cur.done && cur.done.desc ? `<dt>${T('Work done', 'اللي اتعمل')}</dt><dd>${esc(cur.done.desc)}</dd>` : ''}
          ${cur.done && cur.done.part ? `<dt>${T('Part', 'القطعة')}</dt><dd>${esc(cur.done.part)}</dd>` : ''}</dl>
        <h2>${T('Result', 'النتيجة')}</h2><p><b>${esc(SAD.L(vd))}</b></p><p class="muted small">${esc(vd.note)}</p>
        <h2>${T('Codes', 'الأكواد')}</h2>${codesRow(cur.before, cur.after)}
        ${(cur.before.readiness || cur.after.readiness) ? `<h2>${T('Readiness monitors', 'فحوصات الجاهزية')}</h2><p>${esc(readyLine(cur.before))} → ${esc(readyLine(cur.after))}</p>` : ''}
        ${readTable(cur.before, cur.after, true) ? `<h2>${T('Readings', 'القراءات')}</h2>` + readTable(cur.before, cur.after, true) : ''}
        ${cur.after.freeze ? `<p class="muted small">${T('Freeze frame code', 'كود إطار التجميد')}: <b class="code" dir="ltr">${esc(cur.after.freeze)}</b></p>` : ''}
        ${SAD.sign ? SAD.sign.reportHTML((SAD.vehicle() ? SAD.vehicle().id : 'none'), 'repair', { cust: false }) : ''}
        <p class="muted small">${T('Made with Smart Auto Doctor. Every number here was read from the car computer. It is not a mechanical inspection and it does not replace a technician.', 'اتعمل بـ <bdi>Smart Auto Doctor</bdi>. كل رقم هنا مقروء من كمبيوتر العربية. ده مش فحص ميكانيكي ومش بديل عن فني.')}</p></section>`;
      $('#rsback', root).addEventListener('click', () => { printMode = false; SAD.render(); });
      $('#rsprint', root).addEventListener('click', () => {
        const b = root.querySelector('.report');
        if (b && SAD.printSheet) SAD.printSheet(b.cloneNode(true)); else window.print();
      });
      const rsh = $('#rsshare', root);
      if (rsh) rsh.addEventListener('click', async () => {
        rsh.disabled = true;
        try {
          const idn = SAD.reportid.identity({ id: cur.after.id, ts: cur.after.ts, vin: cur.vin, simulated: cur.after.simulated }, { make: cur.label }, SAD.db.settings);
          const body = document.querySelector('.report') ? document.querySelector('.report').outerHTML : document.querySelector('#view').innerHTML;
          const title = T('Before / after the repair', 'ورقة قبل وبعد الإصلاح') + ' ' + idn.no;
          const res = await SAD.reportid.deliver(SAD.reportid.documentHtml(title, body, idn), SAD.reportid.slug(idn.no) + '.html', title);
          if (res === 'downloaded') SAD.toast(T('The sheet is in your downloads.', 'الورقة اتحمّلت.'));
        } catch (e) { console.warn(e); }
        rsh.disabled = false;
      });
      return;
    }

    const hist = (SAD.db.rsheets || []).filter((s) => s.before && s.before.vehicleId === (v ? v.id : null)).slice(-4).reverse();
    const histHtml = hist.length ? `<h4>${T('Earlier sheets', 'ورق سابقة')}</h4>${hist.map((s) => `<div class="acard"><div class="ac-head"><span>${esc(SAD.fmtDate(s.after.ts))}</span><span class="chip">${esc((s.before.codes.join(', ') || '-') + ' → ' + (s.after.codes.join(', ') || '-'))}</span></div></div>`).join('')}` : '';

    if (!cur || (!cur.before && !cur.after)) {
      root.innerHTML = `<h1>${h}</h1>
      <section class="card"><p>${T('One sheet for one repair: the car before the work, the same car after it, and what actually changed. Take the first snapshot before you touch anything.', 'ورقة واحدة لإصلاح واحد: العربية قبل الشغل، ونفس العربية بعده، واللي اتغير فعلًا. خد اللقطة الأولى قبل ما تلمس حاجة.')}</p>
        <label>${T('The complaint, in your words (optional)', 'الشكوى بكلامك (اختياري)')}<input id="rscomplaint" placeholder="${T('e.g. rough idle when cold', 'مثال: رعشة على السلانسيه وهي باردة')}"></label>
        <div class="row wrap noprint"><button class="btn primary" id="rsbefore">${T('Take the before snapshot', 'سجّل حالة قبل الإصلاح')}</button><button class="btn" data-ask>${T('Ask the mechanic', 'اسأل الميكانيكي')}</button></div>
        <p class="muted small">${T('It saves the stored codes, the readiness state, the freeze frame, the main live readings and the odometer. All of it stays on this phone.', 'هيسجل الأكواد المخزّنة وحالة الجاهزية وإطار التجميد وأهم القراءات الحية والعداد. كله بيفضل على الموبايل.')}</p>
        ${histHtml}</section>`;
      $('#rsbefore', root).addEventListener('click', async () => {
        const b = $('#rsbefore', root); b.disabled = true;
        if (SAD.session && SAD.session.readReadiness) { try { SAD.readyResult = await SAD.session.readReadiness(); } catch (e) { SAD.softFail('readiness read', e); } }
        if (SAD.session && SAD.session.readFreeze) { try { SAD.freezeResult = await SAD.readFreeze(); } catch (e) { SAD.softFail('freeze read', e); } }
        const note = $('#rscomplaint', root).value.trim();
        SAD.db.rsheetCur[key] = { before: capture({ complaint: note }), after: null, done: {}, saved: false };
        SAD.save(); SAD.toast(T('Before snapshot saved', 'اتسجلت حالة قبل الإصلاح')); SAD.render();
      });
      return;
    }

    if (!cur.after) {
      const b = cur.before;
      root.innerHTML = `<h1>${h}</h1>
      <section class="card good"><h3>${T('Before the repair', 'قبل الإصلاح')} · ${esc(SAD.fmtDate(b.ts))}</h3>
        <p>${T('Codes', 'الأكواد')}: ${b.codes.length ? b.codes.map((c) => `<span class="chip code">${esc(c)}</span>`).join(' ') : '<span class="muted">' + T('none stored', 'مفيش مخزّن') + '</span>'}</p>
        <p class="muted small">${T('Readiness', 'الجاهزية')}: ${esc(readyLine(b))}${b.freeze ? ' · ' + T('freeze frame', 'إطار التجميد') + ' <b class="code" dir="ltr">' + esc(b.freeze) + '</b>' : ''}${b.odo ? ' · ' + T('odometer', 'العداد') + ' ' + esc(SAD.paperNum(b.odo)) + ' ' + T('km', 'كم') : ''}${b.simulated ? ' ' + SAD.tagSim() : ''}</p>
        ${b.complaint ? `<p>${T('Complaint', 'الشكوى')}: ${esc(b.complaint)}</p>` : ''}</section>
      <section class="card"><h3>${T('After the repair', 'بعد الإصلاح')}</h3>
        <p>${T('Do the work, drive the car normally, then come back here. Scan again first if you want the sheet to use a fresh scan.', 'اعمل الشغل، وسوق العربية مشوار عادي، وبعدين ارجع هنا. افحص تاني الأول لو عايز الورقة تاخد فحص جديد.')}</p>
        <label>${T('What was done', 'اللي اتعمل')}<input id="rsdesc" placeholder="${T('e.g. replaced the ignition coil on cylinder 3', 'مثال: غيرت كويل السلندر 3')}"></label>
        <label>${T('Part (optional)', 'القطعة (اختياري)')}<input id="rspart"></label>
        <label>${T('Cost (optional)', 'التكلفة (اختياري)')}<input id="rscost" inputmode="numeric"></label>
        <div class="row wrap noprint"><button class="btn primary" id="rsafter">${T('Take the after snapshot', 'سجّل حالة بعد الإصلاح')}</button><button class="btn" id="rsdrop">${T('Cancel the sheet', 'الغِ الورقة')}</button><button class="btn" data-ask>${T('Ask the mechanic', 'اسأل الميكانيكي')}</button></div>
      </section>`;
      $('#rsafter', root).addEventListener('click', async () => {
        const bt = $('#rsafter', root); bt.disabled = true;
        if (SAD.session && SAD.session.readReadiness) { try { SAD.readyResult = await SAD.session.readReadiness(); } catch (e) { SAD.softFail('readiness read', e); } }
        if (SAD.session && SAD.session.readFreeze) { try { SAD.freezeResult = await SAD.readFreeze(); } catch (e) { SAD.softFail('freeze read', e); } }
        const c = SAD.db.rsheetCur[key];
        c.done = { desc: $('#rsdesc', root).value.trim(), part: $('#rspart', root).value.trim(), cost: $('#rscost', root).value.trim() };
        c.after = capture({});
        SAD.db.rsheets.push(c); if (SAD.db.rsheets.length > 40) SAD.db.rsheets.shift();
        SAD.save(); SAD.audit({ action: 'Before/after repair sheet', module: 'ecm', newValue: (c.before.codes.join(',') || '-') + ' → ' + (c.after.codes.join(',') || '-') });
        SAD.render();
      });
      $('#rsdrop', root).addEventListener('click', () => { delete SAD.db.rsheetCur[key]; SAD.save(); SAD.render(); });
      return;
    }

    const vd = verdict(cur.before, cur.after);
    root.innerHTML = `<h1>${h}</h1>
    <section class="card"><h3>${T('Result', 'النتيجة')}</h3><p><span class="chip ${vd.cls}">${esc(SAD.L(vd))}</span></p><p class="muted small">${esc(vd.note)}</p>
      ${cur.before.simulated || cur.after.simulated ? `<p class="muted small">${SAD.tagSim()}</p>` : ''}</section>
    <section class="card"><h3>${T('Codes', 'الأكواد')}</h3>${codesRow(cur.before, cur.after)}
      <p class="muted small">${T('Readiness', 'الجاهزية')}: ${esc(readyLine(cur.before))} → ${esc(readyLine(cur.after))}</p></section>
    <section class="card"><h3>${T('Readings', 'القراءات')}</h3>${readTable(cur.before, cur.after)}
      <dl class="kv"><dt>${T('Before', 'قبل')}</dt><dd>${esc(SAD.fmtDate(cur.before.ts))}</dd><dt>${T('After', 'بعد')}</dt><dd>${esc(SAD.fmtDate(cur.after.ts))}</dd></dl></section>
    <div class="row wrap noprint"><button class="btn primary" id="rsopen">${T('Open the printable sheet', 'افتح الورقة للطباعة')}</button><button class="btn" id="rscopy">${T('Copy the summary', 'انسخ الملخص')}</button><button class="btn" id="rsnew">${T('Start a new sheet', 'ابدأ ورقة جديدة')}</button></div>
    ${histHtml ? `<section class="card">${histHtml}</section>` : ''}`;
    $('#rsopen', root).addEventListener('click', () => { printMode = true; SAD.render(); });
    $('#rscopy', root).addEventListener('click', () => SAD.copyText(summaryText(cur)).then(() => SAD.toast(T('Copied', 'اتنسخ'))));
    $('#rsnew', root).addEventListener('click', () => { delete SAD.db.rsheetCur[key]; SAD.save(); SAD.render(); });
  };

  SAD.addTile('repair', 'wrench', 'Before / after', 'قبل وبعد الإصلاح', 'One sheet per repair', 'ورقة لكل إصلاح', 10);
})();
