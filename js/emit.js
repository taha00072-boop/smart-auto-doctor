/* Printable emissions readiness report. Reads what the car sent; it is not an emissions certificate. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  V.emit = function (root) {
    const v = SAD.vehicle(); const r = SAD.readyResult; const f = SAD.freezeResult;
    const sc = v ? SAD.lastScan(v.id) : null; const codes = sc ? sc.dtcs : [];
    if (!v) { root.innerHTML = `<h1>${T('Emissions readiness report', 'تقرير جاهزية الانبعاثات')}</h1><div class="card empty"><p>${T('Connect to a car first.', 'اتصل بعربية الأول.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'روح للاتصال')}</a></div>`; return; }
    const d = SAD.fmtReportDate(Date.now());
    const st = SAD.db.settings || {};
    const notes = (SAD.db.emitNotes && SAD.db.emitNotes[v.id]) || '';
    const ready = r && r.available ? r.available.filter((m) => m.complete).length : null;
    const body = !r ? `<p class="note">${T('Read the monitors first, then this report fills itself.', 'اقرأ الفحوصات الأول والتقرير هيتملا لوحده.')}</p><a class="btn primary" href="#/ready">${T('Readiness monitors', 'جاهزية الفحوصات')}</a>`
      : !r.available ? `<p class="note warn">${T('The car did not send readiness data. This report cannot be filled for it.', 'العربية ما بعتتش بيانات الجاهزية. التقرير ده مش هينفع يتملا ليها.')}</p>`
      : '';
    root.innerHTML = `<div class="noprint row between wrap"><h1>${T('Emissions readiness report', 'تقرير جاهزية الانبعاثات')}</h1><div class="row"><a class="btn" href="#/ready">${T('Readiness monitors', 'جاهزية الفحوصات')}</a><button class="btn primary" id="eprint" ${r && r.available ? '' : 'disabled'}>${T('Print / Save as PDF', 'طباعة / حفظ PDF')}</button></div></div>
    ${body ? `<section class="card">${body}</section>` : ''}
    <article class="report card">
      <h1>${T('Emissions readiness report', 'تقرير جاهزية الانبعاثات')}</h1>
      <p>${SAD.fmtDatePaper ? SAD.fmtDatePaper(Date.now()) : d.day + ' · ' + d.time}</p>
      ${SAD.paperHead()}
      <p><b>${T('Car', 'العربية')}:</b> ${esc(SAD.vehicleLabel(v))}${v.vin ? ' · <bdi>' + esc(v.vin) + '</bdi>' : ''}</p>
      <dl class="kv">${v.odo ? `<dt>${T('Odometer', 'العداد')}</dt><dd>${SAD.paperNum(v.odo)} ${T('km', 'كم')}</dd>` : ''}<dt>${T('Engine', 'المحرك')}</dt><dd>${r && r.diesel ? T('diesel', 'ديزل') : T('petrol', 'بنزين')}</dd><dt>${T('Engine light', 'لمبة المحرك')}</dt><dd>${r && r.mil ? T('on', 'مولّعة') : T('off', 'مطفية')}</dd></dl>
      <h2>${T('Readiness monitors', 'فحوصات الجاهزية')}</h2>
      ${r && r.available ? `<p>${T('Ran ' + ready + ' of ' + r.available.length + ' monitors.', 'اتعمل ' + SAD.paperNum(ready) + ' من ' + SAD.paperNum(r.available.length) + ' فحوصات.')}</p><table class="rtab"><colgroup><col style="width:70%"><col style="width:30%"></colgroup><thead><tr><th>${T('Monitor', 'الفحص')}</th><th>${T('Status', 'الحالة')}</th></tr></thead><tbody>${r.available.map((m) => `<tr><td>${esc(T(m.en, m.ar))}</td><td>${m.complete ? T('ran', 'اتعمل') : T('not finished', 'ما خلصش')}</td></tr>`).join('')}</tbody></table>` : `<p>${T('Not read.', 'ما اقرتش.')}</p>`}
      <h2>${T('Fault codes', 'أكواد الأعطال')}</h2>
      ${codes.length ? `<table class="rtab"><colgroup><col style="width:20%"><col style="width:80%"></colgroup><thead><tr><th>${T('Code', 'الكود')}</th><th>${T('Meaning', 'المعنى')}</th></tr></thead><tbody>${codes.map((c) => `<tr><td class="code">${esc(c.code)}</td><td>${esc(SAD.L(SAD.dtcInfo(c.code)))}</td></tr>`).join('')}</tbody></table>` : `<p>${sc ? T('No fault codes in the last scan.', 'مفيش أكواد في آخر فحص.') : T('No scan saved for this car.', 'مفيش فحص محفوظ للعربية دي.')}</p>`}
      ${(f && f.dtc && Object.keys(f.values || {}).length) ? `<h2>${T('Freeze frame', 'إطار التجميد')}</h2>
      <p>${T('The readings the car stored at the moment it set', 'القراءات اللي العربية خزّنتها لحظة ما سجّلت')} <b class="code" dir="ltr">${esc(f.dtc)}</b></p>
      <table class="rtab"><colgroup><col style="width:62%"><col style="width:38%"></colgroup><tbody>${Object.keys(f.values).map((id) => { const p = SAD.pidById(id); const val = f.values[id]; if (val == null) return ''; const u = { 'km': ['km', 'كم'], 'km/h': ['km/h', 'كم/س'], 'L/h': ['L/h', 'لتر/س'] }[p ? p.unit : ''] || null; return `<tr><td>${esc(p ? SAD.L(p) : id)}</td><td><bdi>${esc(SAD.paperNum(val, Math.abs(val) >= 100 ? 0 : 1))}</bdi> ${esc(u ? T(u[0], u[1]) : (p ? p.unit : ''))}</td></tr>`; }).join('')}</tbody></table>` : ''}
      ${notes ? `<h2>${T('Notes', 'ملاحظات')}</h2><p class="small">${esc(notes)}</p>` : ''}
      <p class="disc">${T('This report is what the car sent through the adapter on the date above. It is not an emissions certificate and it does not replace the official test. A monitor that has not run can finish after normal driving.', 'التقرير ده هو اللي العربية بعتته من خلال الوصلة في التاريخ اللي فوق. مش شهادة انبعاثات ومش بديل عن الفحص الرسمي. الفحص اللي ما خلصش ممكن يخلص بعد مشوار عادي.')}</p>
      ${r && r.simulated ? `<p class="note warn">${T('Read in demo mode: the numbers are not from a real car.', 'مقروء في وضع التجربة: الأرقام مش من عربية حقيقية.')}</p>` : ''}
      ${SAD.sign.reportHTML(v.id, 'emit', { cust: false })}
    </article>
    ${SAD.sign.padHTML(v.id, 'emit')}
    <section class="card noprint"><h4>${T('Notes for this report', 'ملاحظات على التقرير')}</h4><textarea id="enotes" rows="3" placeholder="${T('What you saw, what you told the owner', 'اللي شفته واللي قلته لصاحب العربية')}">${esc(notes)}</textarea><div class="row wrap"><button class="btn" id="esave">${T('Save', 'احفظ')}</button></div></section>`;
    const p = $('#eprint', root);
    if (p) p.addEventListener('click', () => {
      const b = root.querySelector('.report');
      if (b && SAD.printSheet) SAD.printSheet(b.cloneNode(true)); else window.print();
    });
    SAD.sign.mount(root, v.id, 'emit');
    $('#esave', root).addEventListener('click', () => { SAD.db.emitNotes = SAD.db.emitNotes || {}; SAD.db.emitNotes[v.id] = $('#enotes', root).value; SAD.save(); SAD.toast(T('Saved on this device.', 'اتحفظ على الجهاز ده.'), 'good'); SAD.render(); });
  };
  SAD.addTile('emit', 'leaf', 'Emissions report', 'تقرير الانبعاثات', 'Printable readiness sheet', 'ورقة جاهزية للطباعة', 17);
})();
