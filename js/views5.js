/* Readiness monitors, freeze frame, and the pre-purchase report. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const needConn = (t) => `<h1>${t}</h1><div class="card empty"><p>${T('Connect to a car or start the demo first.', 'اتصل بعربية أو ابدأ التجربة الأول.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'روح للاتصال')}</a></div>`;

  /* ---------- readiness ---------- */
  V.ready = function (root) {
    const h = T('Readiness monitors', 'جاهزية الفحوصات');
    if (!SAD.session) { root.innerHTML = needConn(h); return; }
    const r = SAD.readyResult;
    const body = !r ? `<button class="btn primary" id="rdrun">${T('Read the monitors', 'اقرأ الفحوصات')}</button>`
      : !r.available ? `<p class="note warn">${T('The car did not send readiness data. Older cars and some adapters do not answer this.', 'العربية ما بعتتش بيانات الجاهزية. عربيات قديمة وبعض الوصلات مش بترد على ده.')}</p><button class="btn" id="rdrun">${T('Try again', 'جرّب تاني')}</button>`
      : `<div class="stat-row"><div class="stat ${r.mil ? 'bad' : 'good'}"><b>${r.mil ? T('on', 'مولّعة') : T('off', 'مطفية')}</b><span>${T('engine light', 'لمبة المحرك')}</span></div><div class="stat"><b>${r.count}</b><span>${T('confirmed codes', 'أكواد مؤكدة')}</span></div><div class="stat ${r.notReady.length ? 'bad' : 'good'}"><b>${r.available.length - r.notReady.length}/${r.available.length}</b><span>${T('monitors ready', 'فحوصات جاهزة')}</span></div></div>
        <p class="muted small">${r.diesel ? T('Diesel engine', 'محرك ديزل') : T('Petrol engine', 'محرك بنزين')} · <bdi>${esc(r.raw)}</bdi> ${r.simulated ? SAD.tagSim() : ''}</p>
        ${(SAD.dtcs && SAD.dtcs.pending && SAD.dtcs.pending.length) ? `<p class="muted small">${T('There are also ' + SAD.dtcs.pending.length + ' code(s) waiting for confirmation. They are not counted in the number above: a code becomes confirmed after the car sees the same fault in two drive cycles.', 'وفي كمان ' + SAD.arCount(SAD.dtcs.pending.length, {one:'كود واحد مستني تأكيد، مش محسوب',two:'كودين مستنيين تأكيد، مش محسوبين',few:'أكواد مستنية تأكيد، مش محسوبين',many:'كود مستني تأكيد، مش محسوب'}) + ' في الرقم اللي فوق: الكود بيتحول لمؤكد بعد ما العربية تشوف نفس العطل في دورتين تشغيل.')}</p>` : ''}
        ${r.available.map((m) => `<div class="acard"><div class="ac-head"><span>${esc(T(m.en, m.ar))}</span><span class="chip ${m.complete ? 'good' : 'warn'}">${m.complete ? T('ran', 'اتعمل') : T('not finished', 'ما خلصش')}</span></div></div>`).join('')}
        ${r.notReady.length ? `<p class="note warn">${T('A monitor that has not finished is normal after clearing codes or after changing the battery. It only matters when you need the car ready for an emissions or inspection test: drive it through a normal mix of city and highway use, then read again.', 'الفحص اللي ما خلصش عادي بعد مسح الأكواد أو تغيير البطارية. المهم بس لو محتاج العربية جاهزة لفحص انبعاثات أو فحص فني: سوقها مشوار عادي بين المدينة والطريق السريع، وبعدين اقرأ تاني.')}</p>` : `<p class="note">${T('Every monitor the car offers has run. That is what an emissions test looks for first.', 'كل فحص بتقدمه العربية اتعمل. ده أول حاجة فحص الانبعاثات بيبص عليها.')}</p>`}
        <p class="muted small">${T('Monitors are the car testing itself while you drive. This reads their status; it cannot make them run.', 'الفحوصات دي العربية بتختبر نفسها وإنت سايق. التطبيق بيقرا حالتها بس، ومش بيقدر يشغّلها.')}</p>
        <div class="row wrap noprint"><button class="btn" id="rdrun">${T('Read again', 'اقرأ تاني')}</button></div>`;
    root.innerHTML = `<h1>${h}</h1><section class="card">${body}
      ${SAD.relLinks([{ r: 'repair', en: 'Before / after sheet', ar: 'ورقة قبل وبعد الإصلاح' }, { r: 'freeze', en: 'Freeze frame', ar: 'إطار التجميد' }, { r: 'diagnose', en: 'Fault codes', ar: 'أكواد الأعطال' }])}</section>`;
    const b = $('#rdrun', root);
    if (b) b.addEventListener('click', async () => { b.disabled = true; try { SAD.readyResult = SAD.session.readReadiness ? await SAD.session.readReadiness() : null; } catch (e) { SAD.readyResult = null; } SAD.audit({ action: 'Readiness read', module: 'ecm', newValue: SAD.readyResult ? SAD.readyResult.raw : 'no answer' }); SAD.render(); });
  };

  /* ---------- freeze frame ---------- */
  V.freeze = function (root) {
    const h = T('Freeze frame', 'إطار التجميد');
    if (!SAD.session) { root.innerHTML = needConn(h); return; }
    const f = SAD.freezeResult;
    const body = !f ? `<p>${T('When a fault is stored, many cars save a snapshot of the readings at that moment: engine speed, load, temperature and speed. It is the closest thing to standing next to the car when the fault happened.', 'لما عطل يتخزن، عربيات كتير بتحفظ صورة للقراءات في اللحظة دي: سرعة المحرك والحمل والحرارة والسرعة. دي أقرب حاجة إنك تبقى واقف جنب العربية وقت العطل.')}</p><button class="btn primary" id="ffrun">${T('Read the freeze frame', 'اقرأ إطار التجميد')}</button>`
      : !f.dtc ? `<p class="note warn">${T('No freeze frame is stored. Some cars do not store one, and it is erased when the codes are cleared.', 'مفيش إطار تجميد مخزّن. بعض العربيات مش بتحفظه، وبيتمسح لما الأكواد تتمسح.')}</p><button class="btn" id="ffrun">${T('Try again', 'جرّب تاني')}</button>`
      : `<p><b class="code">${esc(f.dtc)}</b> ${esc(SAD.L(SAD.dtcInfo(f.dtc)))} ${f.simulated ? SAD.tagSim() : ''}</p>
        <div class="tablewrap"><table><thead><tr><th>${T('Reading', 'القراءة')}</th><th>${T('Value', 'القيمة')}</th></tr></thead><tbody>${Object.keys(f.values).map((id) => { const p = SAD.pidById(id); const val = f.values[id]; return `<tr><td>${esc(p ? SAD.L(p) : id)}</td><td><bdi>${esc(val == null ? '-' : (Math.abs(val) >= 100 ? val.toFixed(0) : val.toFixed(1)))}</bdi> ${esc(p ? p.unit : '')}</td></tr>`; }).join('')}</tbody></table></div>
        <p class="muted small">${T('The frame is the moment the fault was confirmed, not the moment you are reading it. Use it with the code: a lean code at idle with a low load points somewhere different from the same code at high load.', 'الإطار هو لحظة تأكيد العطل، مش لحظة القراءة. استخدمه مع الكود: كود خليط فقير على السلانسيه وحمل واطي بيشاور على حاجة مختلفة عن نفس الكود على حمل عالي.')}</p>
        <div class="row wrap noprint"><button class="btn" id="ffrun">${T('Read again', 'اقرأ تاني')}</button></div>`;
    root.innerHTML = `<h1>${h}</h1><section class="card">${body}
      ${SAD.relLinks([{ r: 'ready', en: 'Readiness monitors', ar: 'جاهزية الفحوصات' }, { r: 'repair', en: 'Before / after sheet', ar: 'ورقة قبل وبعد الإصلاح' }, { r: 'analysis', en: 'Ranked analysis', ar: 'التحليل المرتب' }])}</section>`;
    const b = $('#ffrun', root);
    if (b) b.addEventListener('click', async () => { b.disabled = true; try { SAD.freezeResult = await SAD.readFreeze(); } catch (e) { SAD.freezeResult = null; } SAD.render(); });
  };

  /* ---------- pre-purchase ---------- */
  const CHECKS = [
    ['body', 'Body panels, gaps and paint: uneven gaps, overspray, filler', 'صفائح العربية والفواصل والدهان: فواصل مش متساوية أو رش زيادة أو معجون'],
    ['chassis', 'Chassis rails and floor: rust, welding, accident repair', 'الشاسيه والأرضية: صدا أو لحام أو إصلاح حادث'],
    ['tyres', 'Tyres: tread depth, uneven wear, production year on all four', 'الكاوتش: عمق النقشة والتآكل غير المتساوي وسنة الصنع للأربعة'],
    ['brakes', 'Brakes: pedal feel, pad thickness, disc lips', 'الفرامل: إحساس الدواسة وسمك التيل وحرف الطنبورة'],
    ['ac', 'Air conditioning: cold within 3 minutes, no noise', 'التكييف: بيسقع في ٣ دقايق ومن غير صوت'],
    ['electric', 'Electric: every window, mirror, lock, light and horn', 'الكهربا: كل الإزاز والمرايا والسنتر والأنوار والكلاكس'],
    ['drive', 'Test drive: gear changes, steering pull, braking straight, noise', 'تجربة سواقة: تبديل الفتيس وسحب الدركسيون والفرملة على استقامة والأصوات'],
    ['paper', 'Papers: chassis number matches, licence valid, no traffic fines', 'الأوراق: رقم الشاسيه مطابق والرخصة سارية ومفيش مخالفات'],
    ['odo', 'Odometer: wear on pedals, steering wheel and driver seat matches the mileage', 'العداد: تآكل الدواسات والدركسيون والكرسي يطابق العداد']
  ];
  V.prebuy = function (root) {
    const v = SAD.vehicle(); const key = v ? v.id : 'none'; const st = SAD.db.prebuy[key] || { checks: {}, odo: '', notes: '' };
    const sc = v ? SAD.lastScan(v.id) : null; const codes = sc ? sc.dtcs : [];
    const rd = SAD.readyResult, fr = SAD.freezeResult;
    const auto = [
      [T('Fault codes in the last scan', 'أكواد الأعطال في آخر فحص'), sc ? (codes.length ? T(codes.length + ' code(s) found', 'في ' + SAD.arCount(codes.length, {one:'كود واحد',two:'كودين',few:'أكواد',many:'كود'})) : T('none found', 'مفيش')) : T('no scan yet', 'مفيش فحص'), sc && !codes.length],
      [T('Engine light', 'لمبة المحرك'), sc ? (sc.mil ? T('on', 'شغالة') : T('off', 'مطفية')) : T('not read', 'ما اقرتش'), sc && !sc.mil],
      [T('Readiness monitors', 'جاهزية الفحوصات'), rd && rd.available ? (rd.notReady.length ? T(rd.notReady.length + ' not finished', rd.notReady.length + ' ما خلصوش') : T('all ready', 'كله جاهز')) : T('not read', 'ما اقرتش'), rd && rd.available && !rd.notReady.length],
      [T('Freeze frame', 'إطار التجميد'), fr ? (fr.dtc || T('none stored', 'مفيش مخزّن')) : T('not read', 'ما اقرتش'), fr && !fr.dtc]
    ];
    root.innerHTML = `<h1>${T('Pre-purchase report', 'تقرير قبل الشراء')}</h1>
    <section class="card"><p>${T('For a car you are about to buy. The app fills what it can read, and you tick the rest after looking at the car. It does not value the car and it does not decide for you.', 'لعربية هتشتريها. التطبيق بيملا اللي يقدر يقراه، وإنت تعلّم على الباقي بعد ما تشوف العربية. مش بيقيّم سعرها ومش بيقرر مكانك.')}</p>
      <div class="row wrap"><label>${T('Odometer (km)', 'العداد (كم)')}<input id="pbodo" inputmode="numeric" value="${esc(st.odo)}" placeholder="120000"></label></div>
      <h4>${T('From the readings', 'من القراءات')}</h4>${auto.map(([n, val, ok]) => `<div class="acard"><div class="ac-head"><span>${esc(n)}</span><span class="chip ${ok === undefined ? '' : ok ? 'good' : 'bad'}">${esc(val)}</span></div></div>`).join('')}
      ${!sc ? `<p class="note">${T('Run a full scan first and the readings fill themselves.', 'اعمل فحص كامل الأول والقراءات هتتملا لوحدها.')}</p>` : ''}
      <h4>${T('Look at the car yourself', 'بص على العربية بنفسك')}</h4>
      ${CHECKS.map(([k, en, ar]) => `<label class="check"><input type="checkbox" data-pb="${k}" ${st.checks[k] ? 'checked' : ''}> ${esc(T(en, ar))}</label>`).join('')}
      <h4>${T('Notes', 'ملاحظات')}</h4><textarea id="pbnotes" rows="3" placeholder="${T('What you saw and heard', 'اللي شفته وسمعته')}">${esc(st.notes)}</textarea>
      <div class="row wrap noprint"><button class="btn" id="pbsave">${T('Save', 'احفظ')}</button><button class="btn primary" id="pbprint">${T('Print the report', 'اطبع التقرير')}</button></div>
      <p class="muted small">${T('A scan sees the engine and gearbox computers. It cannot see a bent chassis, a resprayed panel or a worn clutch. That is why the list above exists.', 'الفحص بيشوف كمبيوتر المحرك والفتيس. مش بيشوف شاسيه معوّج ولا صفيحة مرشوشة ولا دبرياج متآكل. عشان كده القايمة اللي فوق موجودة.')}</p>
      ${SAD.relLinks([{ r: 'ready', en: 'Readiness monitors', ar: 'جاهزية الفحوصات' }, { r: 'freeze', en: 'Freeze frame', ar: 'إطار التجميد' }, { r: 'workshoprep', en: 'Full report', ar: 'التقرير الكامل' }])}</section>
    <div id="pbout"></div>`;
    const save = () => { const c = {}; SAD.$$('[data-pb]', root).forEach((x) => (c[x.dataset.pb] = x.checked)); SAD.db.prebuy[key] = { checks: c, odo: $('#pbodo', root).value, notes: $('#pbnotes', root).value }; SAD.save(); };
    SAD.$$('[data-pb]', root).forEach((x) => x.addEventListener('change', save));
    $('#pbsave', root).addEventListener('click', () => { save(); SAD.toast(T('Saved', 'اتحفظ')); });
    $('#pbprint', root).addEventListener('click', () => {
      if (!v) { SAD.toast(T('Pick a car first.', 'اختار عربية الأول.'), 'bad'); return; }
      save(); const s = SAD.db.prebuy[key];
      const qn = (x) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(String(x)) : String(x));
      const digits = (t) => (SAD.lang === 'ar' && SAD.arNum ? String(t).replace(/[0-9]+/g, (m) => SAD.arNum(m)) : String(t));
      const done = CHECKS.filter(([k]) => s.checks[k]);
      /* readings that were really read; the freeze frame code is an identifier and stays Latin */
      const read = auto.map(([n, val], i) => ({ n: n, val: val, code: i === 3 && fr && fr.dtc ? fr.dtc : null }))
        .filter((x, i) => (i === 0 ? !!sc : i === 1 ? !!sc : i === 2 ? !!(rd && rd.available) : !!fr));
      const odoTxt = String(s.odo || '').trim() ? SAD.paperNum(Number(SAD.latinDigits(s.odo).replace(/[^0-9.]/g, '')) || 0, 0) + ' ' + T('km', 'كم') : '';
      const box = document.createElement('section'); box.className = 'card report'; box.id = 'pb-sheet';
      box.innerHTML = `<h1>${T('Pre-purchase check', 'فحص قبل الشراء')}</h1>${SAD.paperHead()}
        <p>${SAD.fmtDatePaper ? SAD.fmtDatePaper(Date.now()) : esc(SAD.fmtDate(Date.now()))}</p>
        ${SAD.paperKv([[T('Car', 'العربية'), esc(SAD.vehicleLabel(v))], [T('Plate', 'اللوحة'), v.plate ? '<bdi>' + esc(v.plate) + '</bdi>' : ''], [T('VIN', 'الشاسيه'), v.vin ? '<bdi>' + esc(v.vin) + '</bdi>' : ''], [T('Odometer', 'العداد'), odoTxt]])}
        ${read.length ? `<h2>${T('From the readings', 'من القراءات')}</h2>${read.map((x) => `<p><b>${esc(x.n)}:</b> ${x.code ? '<bdi dir="ltr">' + esc(x.code) + '</bdi>' : esc(digits(x.val))}</p>`).join('')}` : ''}
        <h2>${T('The checks by eye', 'الفحوصات بالعين')} (${done.length ? qn(done.length) + (SAD.lang === 'ar' ? ' من ' : ' of ') + qn(CHECKS.length) : T('none yet', 'ولا واحد لسه')})</h2>
        <table class="rtab"><colgroup><col style="width:62%"><col style="width:38%"></colgroup><thead><tr><th>${T('Check', 'الفحص')}</th><th>${T('Result', 'النتيجة')}</th></tr></thead><tbody>${CHECKS.map(([k, en, ar]) => `<tr><td>${esc(T(en, ar))}</td><td>${s.checks[k] ? T('looked at', 'اتفحص') : T('not looked at', 'ما اتفحصش')}</td></tr>`).join('')}</tbody></table>
        ${s.notes && s.notes.trim() ? `<p><b>${T('Notes', 'ملاحظات')}:</b> ${esc(s.notes.trim())}</p>` : ''}
        <div class="rep-foot">${SAD.sign ? SAD.sign.reportHTML(v.id, 'prebuy', { cust: false }) : ''}
        <p class="muted small">${T('Made with <bdi>Smart Auto Doctor</bdi>. A scan of the engine and gearbox computers only; it is not a full mechanical inspection.', 'اتعمل بـ <bdi>Smart Auto Doctor</bdi>. فحص لكمبيوتر المحرك والفتيس بس؛ مش فحص ميكانيكي كامل.')}</p></div>`;
      SAD.printSheet(box);
    });
  };
  SAD.addTile('ready', 'leaf', 'Readiness', 'جاهزية الفحوصات', 'Emissions self-tests', 'فحوصات الانبعاثات', 7);
  SAD.addTile('freeze', 'clock', 'Freeze frame', 'إطار التجميد', 'Readings when the fault happened', 'قراءات لحظة العطل', 8);
  SAD.addTile('prebuy', 'check', 'Pre-purchase inspection', 'فحص السيارة قبل الشراء', 'Report for a car you may buy', 'تقرير لعربية هتشتريها', 9);
})();
