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
    $('#wsave', root).addEventListener('click', () => { const s2 = set(); s2.workshop = $('#wname', root).value; s2.technician = $('#wtech', root).value; s2.phone = $('#wphone', root).value; s2.address = $('#waddr', root).value; SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); });
    $('#wfile', root).addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const img = new Image(); const url = URL.createObjectURL(f);
      img.onload = () => {
        const max = 320; const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        try { set().logo = c.toDataURL('image/png'); SAD.save(); } catch (err) { SAD.toast(T('The image is too large for this phone.', 'الصورة كبيرة على الموبايل ده.'), 'bad'); }
        URL.revokeObjectURL(url); SAD.render();
      };
      img.onerror = () => SAD.toast(T('That file is not an image.', 'الملف ده مش صورة.'), 'bad');
      img.src = url;
    });
    const cl = $('#wclear', root); if (cl) cl.addEventListener('click', () => { set().logo = ''; SAD.save(); SAD.render(); });
  };

  V.workshoprep = function (root) {
    const s = set(); const v = SAD.vehicle(); const cars = SAD.db.vehicles.slice();
    if (!cars.length) { root.innerHTML = `<h1>${T('Workshop report', 'تقرير الورشة')}</h1><div class="card empty"><p>${T('Connect to a car first so there is something to report on.', 'اتصل بعربية الأول عشان يكون في حاجة تتكتب في التقرير.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'روح للاتصال')}</a></div>`; return; }
    const cur = v || cars[cars.length - 1]; const sc = SAD.lastScan(cur.id);
    const codes = sc ? sc.dtcs : []; const reps = SAD.db.repairs.filter((r) => r.vehicleId === cur.id).slice(-8);
    const total = reps.reduce((a, r) => a + (+r.cost || 0), 0); const cur3 = SAD.lang === 'ar' ? 'ج.م' : (s.currency || 'EGP');
    root.innerHTML = `<div class="noprint row between wrap"><h1>${T('Workshop report', 'تقرير الورشة')}</h1><div class="row"><a class="btn" href="#/workshop">${T('Workshop profile', 'بيانات الورشة')}</a><button class="btn primary" id="wprint">${T('Print / Save as PDF', 'طباعة / حفظ PDF')}</button></div></div>
    <article class="report card">
      <header class="whead">${s.logo ? `<img src="${esc(s.logo)}" alt="">` : ''}<div><h1>${esc(s.workshop || T('Workshop', 'الورشة'))}</h1>
        <p>${[s.technician, s.phone, s.address].filter(Boolean).map(esc).join(' · ') || T('Fill your workshop details to print them here.', 'املا بيانات الورشة عشان تتطبع هنا.')}</p></div></header>
      <h2>${T('Car details', 'بيانات العربية')}</h2><dl class="kv"><dt>${T('Car', 'العربية')}</dt><dd>${esc(SAD.vehicleLabel(cur))}</dd><dt>${T('VIN', 'الشاسيه')}</dt><dd>${esc(cur.vin || '-')}</dd><dt>${T('Odometer', 'العداد')}</dt><dd>${esc(cur.odo || '-')}</dd><dt>${T('Report date', 'تاريخ التقرير')}</dt><dd>${SAD.fmtReportDate(Date.now()).day} · ${SAD.fmtReportDate(Date.now()).time}</dd></dl>
      <h2>${T('Fault codes found', 'الأعطال اللي اتلاقت')}</h2>${codes.length ? `<table><thead><tr><th>${T('Code', 'الكود')}</th><th>${T('Meaning', 'المعنى')}</th><th>${T('Status', 'الحالة')}</th></tr></thead><tbody>${codes.map((d) => `<tr><td class="code">${esc(d.code)}</td><td>${esc(SAD.L(SAD.dtcInfo(d.code)))}</td><td>${esc(T({ stored: 'stored', pending: 'pending', permanent: 'permanent' }[d.status] || d.status, { stored: 'مخزّن', pending: 'معلّق', permanent: 'دائم' }[d.status] || d.status))}</td></tr>`).join('')}</tbody></table>` : `<p>${sc ? T('No fault codes in the last scan.', 'مفيش أكواد في آخر فحص.') : T('No scan saved for this car yet.', 'مفيش فحص محفوظ للعربية دي.')}</p>`}
      ${sc && sc.simulated ? `<p class="note warn">${T('The last scan was in demo mode: the codes are not from a real car.', 'آخر فحص كان في وضع التجربة: الأكواد مش من عربية حقيقية.')}</p>` : ''}
      <h2>${T('Work done and costs', 'الشغل اللي اتعمل والتكاليف')}</h2>${reps.length ? `<table><thead><tr><th>${T('Work', 'الشغل')}</th><th>${T('Part', 'القطعة')}</th><th>${T('Cost', 'التكلفة')}</th></tr></thead><tbody>${reps.map((r) => `<tr><td>${esc(r.desc || '-')}<br><small class="rdate">${SAD.fmtReportDate(r.ts).day} · ${SAD.fmtReportDate(r.ts).time}</small></td><td>${esc(r.part || '-')}</td><td><bdi>${SAD.lang === 'ar' ? SAD.arNum(SAD.n(+r.cost || 0, 0)) : SAD.n(+r.cost || 0, 0)} ${esc(cur3)}</bdi></td></tr>`).join('')}</tbody>
        <tfoot><tr><th colspan="2">${T('Total', 'الإجمالي')}</th><th><bdi>${SAD.lang === 'ar' ? SAD.arNum(SAD.n(total, 0)) : SAD.n(total, 0)} ${esc(cur3)}</bdi></th></tr></tfoot></table>` : `<p>${T('No repairs recorded for this car yet.', 'مفيش إصلاحات مسجلة للعربية دي.')}</p>`}
      <p class="disc">${T('Codes are read from the car. The work and costs above are what the workshop recorded in the app, not an estimate by the app.', 'الأكواد مقروءة من العربية. الشغل والتكاليف اللي فوق هي اللي الورشة سجلتها في التطبيق، مش تقدير من التطبيق.')}</p>
      ${SAD.sign.reportHTML(cur.id, 'workshop')}
    </article>
    ${SAD.sign.padHTML(cur.id, 'workshop')}`;
    SAD.sign.mount(root, cur.id, 'workshop');
    $('#wprint', root).addEventListener('click', () => window.print());
  };
  SAD.addTile('workshop', 'printer', 'Workshop report', 'تقرير الورشة', 'Your name, logo and costs', 'اسمك وشعارك والتكاليف', 12);
})();
