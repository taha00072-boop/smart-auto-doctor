/* Odometer check: records readings with dates and shows contradictions. It does not claim to detect tampering. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  if (!SAD.db.odo) SAD.db.odo = [];
  const vid = () => (SAD.vehicle() ? SAD.vehicle().id : 'none');
  const mine = () => (SAD.db.odo || []).filter((r) => (r.vid || 'none') === vid()).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const yearDays = 365.25;
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const adate = (d) => SAD.fmtReportDate(d + 'T12:00:00').day;
  const ddmmyyyy = (dt) => [String(dt.getDate()).padStart(2, '0'), String(dt.getMonth() + 1).padStart(2, '0'), dt.getFullYear()].join('/');
  function parseDate(txt) {
    const m = /^(\d{1,2})[\/\-.]{1}(\d{1,2})[\/\-.]{1}(\d{2,4})$/.exec(String(txt).trim());
    if (!m) return null;
    let [_, d, mo, y] = m.map(Number); if (y < 100) y += 2000;
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    if (dt.getTime() > Date.now() + 86400000) return null;
    return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function rate(a, b) {
    const d1 = new Date(a.date + 'T12:00:00'), d2 = new Date(b.date + 'T12:00:00');
    const days = (d2 - d1) / 86400000;
    if (!(days > 0)) return null;
    return { days, km: b.km - a.km, perYear: (b.km - a.km) / (days / yearDays) };
  }
  function analysis(rows) {
    const flags = [];
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i], r = rate(a, b);
      if (!r) continue;
      if (r.km < 0) flags.push({ bad: true, text: T('The odometer went down from ' + fmt(a.km) + ' to ' + fmt(b.km) + ' between ' + adate(a.date) + ' and ' + adate(b.date) + '.', 'العداد نزل من ' + fmt(a.km) + ' لـ ' + fmt(b.km) + ' بين ' + adate(a.date) + ' و' + adate(b.date) + '.') });
      else if (r.days > 300 && r.km === 0) flags.push({ bad: true, text: T('The reading did not move at all for ' + Math.round(r.days / 30) + ' months.', 'القراءة ما اتحركتش خالص لمدة ' + SAD.arCount(Math.round(r.days / 30), {one:'شهر واحد',two:'شهرين',few:'شهور',many:'شهر'}) + '.') });
      else if (r.perYear > 60000) flags.push({ bad: r.perYear > 100000, text: T('About ' + fmt(Math.round(r.perYear)) + ' km a year between ' + adate(a.date) + ' and ' + adate(b.date) + '. That is very high for a private car.', 'حوالي ' + fmt(Math.round(r.perYear)) + ' كم في السنة بين ' + adate(a.date) + ' و' + adate(b.date) + '. ده عالي جدًا لعربية خاصة.') });
      else if (r.perYear < 1500 && r.days > 365) flags.push({ bad: false, text: T('Less than 1500 km a year between ' + adate(a.date) + ' and ' + adate(b.date) + '. Either the car barely moved, or a reading is wrong.', 'أقل من ١٥٠٠ كم في السنة بين ' + adate(a.date) + ' و' + adate(b.date) + '. يا إما العربية مش بتتحرك، يا إما في قراءة غلط.') });
    }
    let total = null;
    if (rows.length > 1) { const r = rate(rows[0], rows[rows.length - 1]); if (r && r.days > 0) total = r; }
    return { flags, total };
  }

  V.odo = function (root) {
    const rows = mine();
    const a = analysis(rows);
    const today = new Date(); const iso = today.toISOString().slice(0, 10);
    root.innerHTML = `<h1>${T('Odometer check', 'فحص العداد')}</h1>
    <section class="card"><p>${T('Record the odometer every time you see the car: before you buy it, at every service, at every inspection. The app compares the readings with their dates and shows the contradictions. It cannot prove tampering on its own.', 'سجّل قراءة العداد كل مرة تشوف العربية: قبل ما تشتريها، وفي كل صيانة، وفي كل فحص. التطبيق بيقارن القراءات بتواريخها وبيوريك التناقضات. مش بيثبت تلاعب لوحده.')}</p>
      <div class="row wrap"><label>${T('Odometer (km)', 'العداد (كم)')}<input id="odokm" inputmode="numeric" placeholder="120000"></label>
      <label>${T('Date', 'التاريخ')}<input id="ododate" inputmode="numeric" value="${ddmmyyyy(new Date())}" placeholder="10/01/2024"></label></div>
      <p class="muted small">${T('Write the date day/month/year, like 10/01/2024.', 'اكتب التاريخ يوم/شهر/سنة، زي 10/01/2024.')}</p>
      <label>${T('Where you saw it (optional)', 'شفتها فين (اختياري)')}<input id="odonote" placeholder="${T('Service, seller, inspection', 'صيانة، البايع، فحص')}"></label>
      <div class="row wrap noprint"><button class="btn primary" id="odoadd">${T('Add the reading', 'أضف القراءة')}</button></div>
      ${SAD.db.settings && SAD.db.settings.writeEnabled === false ? '' : ''}
      <p class="muted small">${T('The app stores the readings on this device only.', 'القراءات بتتخزن على الجهاز ده بس.')}</p></section>
    <section class="card"><h4>${T('The readings', 'القراءات')}</h4>
      ${rows.length ? rows.slice().reverse().map((r) => `<div class="acard"><div class="ac-head"><span class="nw"><b><bdi dir="ltr">${fmt(r.km)}</bdi></b> ${T('km', 'كم')}</span><span class="chip">${esc(adate(r.date))}</span></div>${r.note ? `<small class="muted">${esc(r.note)}</small>` : ''}<div class="row noprint" style="margin-top:4px"><button class="btn sm" data-del="${r.id}">${T('Delete', 'امسح')}</button></div></div>`).join('') : `<p class="muted small">${T('No readings yet.', 'مفيش قراءات لسه.')}</p>`}
    </section>
    <section class="card"><h4>${T('What the readings say', 'القراءات بتقول إيه')}</h4>
      ${rows.length < 2 ? `<p class="muted small">${T('Two readings on two different dates are the minimum. Three are better.', 'قراءتين على تاريخين مختلفين أقل حاجة. تلاتة أحسن.')}</p>` : `
      ${a.total ? `<div class="acard"><div class="ac-head"><span>${T('Average between the first and last reading', 'المعدل بين أول قراءة وآخر قراءة')}</span><span class="chip ${a.flags.some((f) => f.bad) ? 'bad' : a.flags.length ? 'warn' : 'good'}">${fmt(Math.round(a.total.perYear))} ${T('km a year', 'كم في السنة')}</span></div><p class="muted small">${T('Over ' + Math.round(a.total.days / 30) + ' months and ' + fmt(a.total.km) + ' km.', 'على مدى ' + SAD.arCount(Math.round(a.total.days / 30), {one:'شهر واحد',two:'شهرين',few:'شهور',many:'شهر'}) + ' و' + fmt(a.total.km) + ' كم.')}</p></div>` : ''}
      ${a.flags.length ? a.flags.map((f) => `<p class="note ${f.bad ? 'warn' : ''}">${esc(f.text)}</p>`).join('') : `<p class="muted small">${T('No contradiction between the readings you recorded.', 'مفيش تناقض بين القراءات اللي سجلتها.')}</p>`}
      <p class="muted small">${T('A private car in Egypt usually does about 15 to 25 thousand km a year. Taxis and ride-hailing cars do much more.', 'العربية الخاصة في مصر بتعمل حوالي ١٥ لـ٢٥ ألف كم في السنة. التاكسي وعربيات المشاوير بتعمل أكتر بكتير.')}</p>`}
    </section>
    <section class="card"><h4>${T('If something looks off', 'لو في حاجة مش مريحة')}</h4>
      <ul class="small">${[T('Ask for the service book and compare the dates and the kilometre stamps with your readings.', 'اطلب دفتر الصيانة وقارن التواريخ وأرقام الكيلومترات بقراءاتك.'), T('Look at the pedals, the steering wheel and the gear knob: wear has to match the reading.', 'بص على الدواسات والدركسون وفتيس النقل: التآكل لازم يكون مناسب للقراءة.'), T('The oil-change sticker on the windscreen usually carries the kilometre at the last change.', 'استيكر تغيير الزيت على الإزاز غالبًا مكتوب عليه الكيلومتر وقت آخر تغيير.'), T('A technical inspection report in Egypt records the kilometre at the inspection date.', 'تقرير الفحص الفني في مصر بيسجّل الكيلومتر وقت الفحص.'), T('Do not accuse anyone. Take the readings and ask.', 'مش بتّهم حد. خد القراءات واسأل.')].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="muted small">${T('A low reading is not proof of anything by itself, and a high one is not a fault.', 'القراءة القليلة مش دليل لوحدها، والكبيرة مش عيب.')}</p></section>`;
    const add = $('#odoadd', root);
    add.addEventListener('click', () => {
      const km = parseInt(String($('#odokm', root).value).replace(/[^\d]/g, ''), 10);
      const date = parseDate($('#ododate', root).value);
      if (!date) { SAD.toast(T('Write the date day/month/year, like 10/01/2024.', 'اكتب التاريخ يوم/شهر/سنة، زي 10/01/2024.'), 'warn'); return; }
      if (!(km > 0)) { SAD.toast(T('Write the odometer reading.', 'اكتب قراءة العداد.'), 'warn'); return; }
      SAD.db.odo.push({ id: SAD.uid(), vid: vid(), km, date, note: $('#odonote', root).value.trim() });
      SAD.save(); SAD.render();
    });
    SAD.$$('[data-del]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.odo = SAD.db.odo.filter((r) => r.id !== b.dataset.del); SAD.save(); SAD.render(); }));
  };
  SAD.addTile('odo', 'gauge', 'Odometer check', 'فحص العداد', 'Readings and contradictions', 'قراءات وتناقضات', 12);
})();
