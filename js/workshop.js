/* Workshop profile (name, logo on this device only, phone, address) and the workshop report. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const set = () => SAD.db.settings;
  V.workshop = function (root) {
    const s = set();
    root.innerHTML = `<h1>${T('Workshop profile', 'بيانات الورشة')}</h1>
    <section class="card"><p>${T('The workshop owner controls this: it is what prints at the top of every report. Everything here stays on this device.', 'صاحب الورشة هو اللي بيتحكم في ده: هو اللي بيطبع فوق كل تقرير. كل حاجة هنا بتفضل على الجهاز ده.')}</p>
      <div class="row wrap"><label>${T('Workshop name', 'اسم الورشة')}<input id="wname" autocomplete="off" value="${esc(s.workshop || '')}" placeholder="ورشة النور"></label>
      <label>${T('Technician', 'الفني')}<input id="wtech" autocomplete="off" value="${esc(s.technician || '')}"></label>
      <label>${T('Phone', 'التليفون')}<input id="wphone" autocomplete="off" inputmode="tel" value="${esc(s.phone || '')}"></label>
      <label>${T('Type size on printed sheets', 'حجم الخط في الورق المطبوع')}<select id="wpsize"><option value="sm"${(s.printSize === 'sm' ? ' selected' : '')}>${T('Small', 'صغير')}</option><option value="md"${(!s.printSize || s.printSize === 'md' ? ' selected' : '')}>${T('Normal', 'عادي')}</option><option value="lg"${(s.printSize === 'lg' ? ' selected' : '')}>${T('Large', 'كبير')}</option></select></label>
      <label>${T('Address', 'العنوان')}<input id="waddr" autocomplete="off" value="${esc(s.address || '')}" placeholder="${T('Street, area, city', 'الشارع والمنطقة والمدينة')}"></label></div>
      <h4>${T('Logo', 'الشعار')}</h4>
      <div class="row wrap"><img id="wlogo" alt="" src="${s.logo ? esc(s.logo) : ''}" style="max-width:140px;max-height:90px;${s.logo ? '' : 'display:none'}">
        <label class="btn sm" style="cursor:pointer">${T('Choose an image', 'اختار صورة')}<input id="wfile" type="file" accept="image/*" hidden></label>
        ${s.logo ? `<button class="btn sm danger" id="wclear">${T('Remove logo', 'امسح الشعار')}</button>` : ''}</div>
      <p class="muted small">${T('The image is shrunk and kept inside the app on this phone. It is never uploaded anywhere.', 'الصورة بتتصغر وبتتخزن جوه التطبيق على الموبايل ده. عمرها ما بتترفع لأي مكان.')}</p>
      <div class="row wrap"><button class="btn primary" id="wsave">${T('Save', 'احفظ')}</button><a class="btn" href="#/workshoprep">${T('Open the workshop report', 'افتح تقرير الورشة')}</a></div>
      <h4>${T('The team', 'الفريق')}</h4>
      <div class="row wrap"><a class="btn" href="#/staff">${T('Staff', 'الموظفين')}</a><a class="btn" href="#/staff/pay">${T('Pay and deductions', 'الرواتب والخصومات')}</a><a class="btn" href="#/jobs">${T('Faults on jobs', 'أعطال الشغل')}</a></div>
      <p class="muted small">${T('Who is in today, the hours that came out of it, the pay of the month, and a fault report written on every job.', 'مين حاضر النهاردة، والساعات اللي طلعت من كده، وراتب الشهر، وتقرير عطل بيتكتب على كل شغلانة.')}</p></section>`;
    $('#wsave', root).addEventListener('click', () => { const s2 = set(); s2.workshop = $('#wname', root).value; s2.technician = $('#wtech', root).value; s2.phone = $('#wphone', root).value; s2.address = $('#waddr', root).value; s2.printSize = ($('#wpsize', root) || {}).value || 'md'; SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); });
    $('#wfile', root).addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      SAD.readLogo(f, (data) => {
        if (!data) { SAD.toast(T('That image could not be used.', 'الصورة دي مش عارف أستخدمها.'), 'bad'); return; }
        set().logo = data; SAD.save(); SAD.render();
      });
    });
    const cl = $('#wclear', root); if (cl) cl.addEventListener('click', () => { delete set().logo; SAD.save(); SAD.render(); });
  };

  V.workshoprep = function (root) {
    const s = set(); const v = SAD.vehicle(); const cars = SAD.db.vehicles.slice();
    if (!cars.length) { root.innerHTML = `<h1>${T('Workshop report', 'تقرير الورشة')}</h1><div class="card empty"><p>${T('Connect to a car first so there is something to report on.', 'اتصل بعربية الأول عشان يكون في حاجة تتكتب في التقرير.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'روح للاتصال')}</a></div>`; return; }
    const cur = v || cars[cars.length - 1]; const sc = SAD.lastScan(cur.id);
    const codes = sc ? sc.dtcs : []; const reps = SAD.db.repairs.filter((r) => r.vehicleId === cur.id).slice(-8);
    const total = reps.reduce((a, r) => a + (+r.cost || 0), 0); const cur3 = SAD.lang === 'ar' ? 'ج.م' : (s.currency || 'EGP');
    const when = (ts) => { const o = SAD.fmtReportDate(ts); return o.day + ' · ' + o.time; };
    const st = (k) => (SAD.dtcStatus ? SAD.dtcStatus(k) : k);
    const head = [s.technician, SAD.latinDigits(s.phone), s.address].filter(Boolean).map(esc).join(' · ');
    const codesSec = sc ? `<h2>${T('Fault codes found', 'الأعطال اللي اتلاقت')}</h2>${codes.length ? `<table class="rtab"><colgroup><col style="width:20%"><col style="width:56%"><col style="width:24%"></colgroup><thead><tr><th>${T('Code', 'الكود')}</th><th>${T('Meaning', 'المعنى')}</th><th>${T('Status', 'الحالة')}</th></tr></thead><tbody>${codes.map((d) => `<tr><td class="code" dir="ltr">${esc(d.code)}</td><td>${esc(SAD.L(SAD.dtcInfo(d.code)))}</td><td>${esc(st(d.status))}</td></tr>`).join('')}</tbody></table>` : `<p>${T('No fault codes in the last scan.', 'مفيش أكواد في آخر فحص.')}</p>`}
      ${sc.simulated ? `<p class="note warn">${T('The last scan was in demo mode: the codes are not from a real car.', 'آخر فحص كان في وضع التجربة: الأكواد مش من عربية حقيقية.')}</p>` : ''}` : '';
    const repSec = reps.length ? `<h2>${T('Work done and costs', 'الشغل اللي اتعمل والتكاليف')}</h2><table class="rtab"><colgroup><col style="width:56%"><col style="width:22%"><col style="width:22%"></colgroup><thead><tr><th>${T('Work', 'الشغل')}</th><th>${T('Part', 'القطعة')}</th><th class="amt">${T('Cost', 'التكلفة')}</th></tr></thead><tbody>${reps.map((r) => `<tr><td>${r.desc ? esc(r.desc) + '<br>' : ''}<small class="rdate">${esc(when(r.ts))}</small></td><td>${esc(r.part || '')}</td><td class="amt">${(+r.cost || 0) > 0 ? '<bdi>' + SAD.paperNum(+r.cost, 0) + ' ' + esc(cur3) + '</bdi>' : ''}</td></tr>`).join('')}</tbody>
        <tfoot><tr><th colspan="2">${T('Total', 'الإجمالي')}</th><th class="amt"><bdi>${SAD.paperNum(total, 0)} ${esc(cur3)}</bdi></th></tr></tfoot></table>` : '';
    root.innerHTML = `<div class="noprint row between wrap"><h1>${T('Workshop report', 'تقرير الورشة')}</h1><div class="row"><a class="btn" href="#/workshop">${T('Workshop profile', 'بيانات الورشة')}</a><button class="btn primary" id="wprint">${T('Print / Save as PDF', 'طباعة / حفظ PDF')}</button></div></div>
    ${!s.workshop ? `<p class="note warn noprint">${T('Fill your workshop details so they print at the top of this sheet.', 'املا بيانات الورشة عشان تتطبع فوق الورقة دي.')}</p>` : ''}
    <article class="report card" id="wr-body">
      <header class="whead">${s.logo ? `<img src="${esc(s.logo)}" alt="">` : ''}<div>${s.workshop ? `<h1>${esc(s.workshop)}</h1>` : ''}
        ${head ? `<p>${head}</p>` : ''}</div></header>
      <h2>${T('Workshop report', 'تقرير الورشة')}</h2>
      <p class="rep-internal"><b>${T('Internal sheet', 'ورقة داخلية')}</b> · ${T('This sheet carries cost and must not be handed to the customer.', 'الورقة دي فيها تكلفة ومينفعش تتسلم للعميل.')}</p>
      ${SAD.paperKv([
      [T('Car', 'العربية'), esc(SAD.vehicleLabel(cur))],
      [T('VIN', 'الشاسيه'), cur.vin ? '<bdi>' + esc(cur.vin) + '</bdi>' : ''],
      [T('Odometer', 'العداد'), cur.odo ? SAD.paperNum(+cur.odo || 0, 0) + ' ' + T('km', 'كم') : ''],
      [T('Report date', 'تاريخ التقرير'), SAD.fmtDatePaper ? SAD.fmtDatePaper(Date.now()) : esc(when(Date.now()))]
    ])}
      ${codesSec}
      ${repSec}
      ${(!sc && !reps.length) ? `<p class="muted">${T('Nothing is recorded for this car yet: no scan and no repair.', 'مفيش حاجة متسجلة للعربية دي لسه: لا فحص ولا إصلاح.')}</p>` : ''}
      <p class="disc">${T('Codes are read from the car. The work and costs above are what the workshop recorded in the app, not an estimate by the app.', 'الأكواد مقروءة من العربية. الشغل والتكاليف اللي فوق هي اللي الورشة سجلتها في التطبيق، مش تقدير من التطبيق.')}</p>
      ${SAD.sign.reportHTML(cur.id, 'workshop', { cust: false })}
    </article>
    ${SAD.sign.padHTML(cur.id, 'workshop')}`;
    SAD.sign.mount(root, cur.id, 'workshop');
    $('#wprint', root).addEventListener('click', () => { const b = $('#wr-body', root); if (b) SAD.printSheet(b.cloneNode(true)); });
  };
  SAD.addTile('workshop', 'printer', 'Workshop report', 'تقرير الورشة', 'Your name, logo and costs', 'اسمك وشعارك والتكاليف', 12);
})();
