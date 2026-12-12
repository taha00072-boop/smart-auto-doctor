/* Views part 2: car schematic, fuel, records, report, compatibility, license, audit, settings/help. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  /* Arabic-Indic digits with a hyphen between them are two number runs with a neutral
     in the middle, and an RTL paragraph flips the pair: 1.5-2.0 came out 2.0-1.5.
     Every range is wrapped in an LTR isolate so the digits and the hyphen stay one run. */
  const isoRanges = (h) => h.replace(/([0-9\u0660-\u0669]+(?:[.,\u066B\u066C][0-9\u0660-\u0669]+)?)\s*[-\u2013\u2014]\s*([0-9\u0660-\u0669]+(?:[.,\u066B\u066C][0-9\u0660-\u0669]+)?)/g, '\u2066$1-$2\u2069');
  const SEV = [['', ''], ['Info', 'معلومة'], ['Caution', 'تنبيه'], ['Warning', 'تحذير'], ['Critical', 'حرج']];
  const sevT = (n) => T(SEV[n] ? SEV[n][0] : '', SEV[n] ? SEV[n][1] : '');
  const DST = { stored: ['stored', 'مخزّن'], pending: ['pending', 'معلّق'], permanent: ['permanent', 'دائم'] };
  const dstT = (s) => (SAD.dtcStatus ? SAD.dtcStatus(s) : (DST[s] ? T(DST[s][0], DST[s][1]) : s));
  const SYSN = { engine: ['Engine (ECM)', 'المحرك (ECM)'], tcm: ['Transmission (TCM)', 'ناقل الحركة (TCM)'], abs: ['ABS / ESP', 'ABS / ESP'], srs: ['Airbag (SRS)', 'الوسادة الهوائية (SRS)'], bcm: ['Body (BCM)', 'الجسم (BCM)'], eps: ['Steering (EPS)', 'التوجيه (EPS)'], hvac: ['A/C (HVAC)', 'التكييف (HVAC)'], tpms: ['Tyres (TPMS)', 'الإطارات (TPMS)'], ev: ['Battery / EV', 'البطارية / EV'], network: ['Network (CAN)', 'الشبكة (CAN)'] };
  const sysName = (k) => T(SYSN[k][0], SYSN[k][1]);
  const needConn = (t) => `<h1>${t}</h1><div class="card empty"><p>${T('Connect to a car or start the demo first.', 'اتصل بسيارة أو ابدأ التجربة أولاً.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'اذهب للاتصال')}</a></div>`;

  /* ---------------- CAR ---------------- */
  let selSys = null;
  V.car = function (root) {
    if (!SAD.session && !SAD.lastScan()) { root.innerHTML = needConn(T('Car parts map', 'خريطة أجزاء السيارة')); return; }
    const sys = SAD.faultSystems(); const labels = {}; SAD.SYSTEMS.forEach((k) => (labels[k] = sysName(k).split(' ')[0] === sysName(k) ? sysName(k) : sysName(k)));
    const v = SAD.vehicle();
    root.innerHTML = `<h1>${T('Car parts map', 'خريطة أجزاء السيارة')}</h1><p class="muted small"><bdi>${esc(SAD.vehicleLabel(v))}</bdi></p>
    <div class="carwrap"><div class="card" id="schem"></div><div class="card" id="sysinfo"></div></div>
    <p class="note">${T('Each code is placed on its system. With a real adapter that is usually only the engine and gearbox; other systems show up when you read them. Red = serious fault, amber = warning, dim = nothing.', 'كل كود بيتحط على النظام بتاعه. مع وصلة حقيقية غالباً المحرك والقير بس، وباقي الأنظمة بتظهر لما تقراها. أحمر = عطل خطير، أصفر = تنبيه، خافت = مفيش.')}</p>`;
    const info = () => {
      const k = selSys; const el = $('#sysinfo', root);
      if (!k) { const n = Object.keys(sys).length; el.innerHTML = `<h3>${T('Systems', 'الأنظمة')}</h3><ul class="plain">${SAD.SYSTEMS.map((s) => `<li><button class="linkbtn" data-s="${s}">${sys[s] ? '<span class="dotbad"></span>' : '<span class="dotok"></span>'} ${sysName(s)}</button> ${sys[s] ? `<b class="code">${sys[s].codes.join(', ')}</b>` : ''}</li>`).join('')}</ul><p class="muted">${n ? T(n + ' system(s) with faults', n + ' نظام فيه أعطال') : T('No faults reported', 'لا توجد أعطال')}</p>`; }
      else { const e = sys[k]; el.innerHTML = `<h3>${sysName(k)} <button class="btn sm" data-s="">×</button></h3>${e ? e.codes.map((c) => { const i = SAD.dtcInfo(c); return `<div class="mini"><b class="code">${c}</b> ${SAD.sevBadge(i.sev)}<br>${esc(SAD.L(i))}<br>${SAD.tagConfirmedCode()}</div>`; }).join('') + `<a class="btn" href="#/diagnose">${T('Open in Diagnose', 'افتح في التشخيص')}</a>` : `<p>${T('No codes reported for this system.', 'لا أكواد لهذا النظام.')}</p>`}`; }
      SAD.$$('[data-s]', el).forEach((b) => (b.onclick = () => { selSys = b.dataset.s || null; draw(); }));
    };
    const draw = () => { SAD.ui.schematic($('#schem', root), sys, labels, selSys, (k) => { selSys = k; draw(); }); info(); };
    draw();
  };

  /* ---------------- FUEL ---------------- */
  V.fuel = function (root) {
    const v = SAD.vehicle();
    if (!v) { root.innerHTML = needConn(T('Fuel economy', 'استهلاك الوقود')); return; }
    const ev = v.fuel === 'ev'; const trips = SAD.db.trips.filter((t) => t.vehicleId === v.id).slice(-12); const fills = SAD.db.fills.filter((f) => f.vehicleId === v.id).sort((a, b) => a.odo - b.odo);
    const unit = ev ? '<bdi dir="ltr">kWh/100 km</bdi>' : '<bdi dir="ltr">L/100 km</bdi>';
    let fillRes = null; const fulls = fills.filter((f) => f.full); if (fulls.length >= 2) { const a = fulls[0], b = fulls[fulls.length - 1]; const lit = fills.filter((f) => f.odo > a.odo && f.odo <= b.odo).reduce((s, f) => s + f.liters, 0); const km = b.odo - a.odo; if (km > 0) fillRes = (lit / km) * 100; }
    /* one app, one currency name per language: an Arabic screen says ج.م, an English one says EGP */
    const cur = SAD.lang === 'ar' ? 'ج.م' : ((SAD.db.settings && SAD.db.settings.currency) || 'EGP');
    /* a quantity a person reads prints in the sheet's own numerals; a price he typed stays as he typed it */
    /* Arabic-Indic digits and the Arabic decimal separator, the same money the invoice prints */
    const arF = (t) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(String(t)).replace('.', '\u066B') : String(t));
    const q = (x, d) => arF(SAD.n(x, d));
    const costOf = (f) => (f.price > 0 && f.liters > 0 ? f.price * f.liters : null);
    const priced = fills.filter((f) => costOf(f) != null);
    const spent = priced.reduce((s2, f) => s2 + costOf(f), 0);
    const odos = fills.map((f) => +f.odo || 0).filter((x) => x > 0);
    const kmSpan = odos.length > 1 ? Math.max.apply(null, odos) - Math.min.apply(null, odos) : 0;
    const mNow = new Date(); const mSpent = priced.filter((f) => { const d = new Date(f.ts); return d.getFullYear() === mNow.getFullYear() && d.getMonth() === mNow.getMonth(); }).reduce((s2, f) => s2 + costOf(f), 0);
    const money = (n, d) => `<bdi>${arF(SAD.n(n, d == null ? 0 : d))} ${esc(cur)}</bdi>`;

    /* ---- cost of a trip and of a kilometre: his own price per litre against the car's own
       consumption. Nothing here is a price the app knows; every number is arithmetic on what he
       typed and on trips or fill-ups already recorded for this car. ---- */
    const allTrips = SAD.db.trips.filter((t) => t.vehicleId === v.id);
    const tFuel = allTrips.reduce((a, t) => a + (+t.fuel || 0), 0);
    const tDist = allTrips.reduce((a, t) => a + (+t.dist || 0), 0);
    const basis = fillRes != null ? { v: fillRes, src: 'fill' }
      : (tDist > 0.5 && tFuel > 0 ? { v: (tFuel / tDist) * 100, src: 'trips', n: allTrips.length } : null);
    const priceSet = (SAD.db.settings && +SAD.db.settings.fuelPrice > 0) ? +SAD.db.settings.fuelPrice : null;
    const priceAt = (SAD.db.settings && SAD.db.settings.fuelPriceAt) || null;
    /* one chain, each figure derived from the one printed above it, so the page can be checked by
       hand with a calculator and come out the same: consumption to 2 places, cost per km from that
       printed consumption to 3 places, the trip from that printed cost per km. */
    const r2 = (x) => Math.round(x * 100) / 100;
    const r3 = (x) => Math.round(x * 1000) / 1000;
    const consP = basis ? r2(basis.v) : null;
    const perKm = (consP != null && priceSet) ? r3((priceSet * consP) / 100) : null;
    const tripKm = (SAD.db.settings && SAD.db.settings.costKm != null) ? +SAD.db.settings.costKm : (allTrips.length ? Math.round((+allTrips[allTrips.length - 1].dist || 0) * 10) / 10 : 0);
    const costCard = `<section class="card"><h3>${T('Cost of a trip and of a kilometre', 'تكلفة المشوار والكيلو')}</h3>
      ${basis ? `<p class="muted small">${basis.src === 'fill'
        ? T('Consumption used: ' + SAD.n(basis.v, 1) + ' <bdi dir="ltr">L/100 km</bdi>, measured from your full-tank fill-ups.', 'الاستهلاك المستخدم: ' + q(basis.v, 1) + ' لتر لكل ١٠٠ كم، محسوب من تفويلات الخزان الممتلئ بتاعتك.')
        : T('Consumption used: ' + SAD.n(basis.v, 1) + ' <bdi dir="ltr">L/100 km</bdi>, averaged over ' + basis.n + ' recorded trip(s).', 'الاستهلاك المستخدم: ' + SAD.n(basis.v, 1) + ' لتر لكل ١٠٠ كم، متوسط على ' + basis.n + ' رحلة مسجلة.')}</p>`
        : `<p class="muted">${T('This needs a consumption figure first: two full-tank fill-ups, or a recorded trip with a distance.', 'الكلام ده محتاج رقم استهلاك الأول: تفويلتين بخزان ممتلئ، أو رحلة مسجلة بمسافة.')}</p>`}
      <form id="costf" class="row wrap">
        <label>${T('Price per litre you pay', 'سعر اللتر اللي انت بتدفعه')}<input name="price" type="number" step="0.01" min="0" inputmode="decimal" value="${priceSet != null ? esc(String(priceSet)) : ''}" placeholder="${T('you type it', 'انت بتكتبه')}"></label>
        <label>${T('Trip distance km', 'مسافة المشوار كم')}<input name="km" type="number" step="0.1" min="0" inputmode="decimal" value="${tripKm ? esc(String(tripKm)) : ''}"></label>
        <button class="btn primary">${T('Work it out', 'احسب')}</button>${perKm != null ? `<button type="button" class="btn noprint" id="costprint">${T('Print', 'اطبع')}</button>` : ''}</form>
      ${perKm != null ? `<div class="stat-row">
          <div class="stat"><b>${money(perKm, 3)}</b><span>${T('per km', 'لكل كيلو')}</span></div>
          ${tripKm > 0 ? `<div class="stat"><b>${money(r2(perKm * tripKm), 2)}</b><span>${T('for ' + SAD.n(tripKm, 1) + ' km', 'لمشوار ' + q(tripKm, 1) + ' كم')}</span></div>` : ''}
        </div>`
        : `<p class="muted small">${T('Write the price you pay per litre and the cost per kilometre appears.', 'اكتب سعر اللتر اللي بتدفعه وتكلفة الكيلو تظهر.')}</p>`}
      ${priceSet != null && priceAt ? `<p class="muted small">${T('The price you wrote on ', 'السعر اللي كتبته في ') + esc(SAD.fmtDate(priceAt))}</p>` : ''}
      <p class="muted small">${T('Multiplication on your own price and this car\'s own consumption. The app has no prices of its own and no market averages, and the car\'s official reports stay in litres.', 'ضرب وقسمة على سعرك انت واستهلاك العربية دي. التطبيق ماعندوش أسعار من عنده ولا متوسطات سوق، وتقارير العربية الرسمية بتفضل باللترات.')}</p></section>`;
    const stt = SAD.stats(['06', '07', '10', '0C', '05'], 60); const lt = stt['07'] ? stt['07'].avg : null, st = stt['06'] ? stt['06'].avg : null;
    const tips = [];
    if (!ev) {
      if (lt != null && lt > 8) tips.push([T('Long fuel trim is high (' + SAD.n(lt, 1) + '%): the engine is running lean and the ECU adds fuel. Check for vacuum leaks, MAF and fuel pressure.', 'تصحيح الوقود الطويل مرتفع (' + SAD.n(lt, 1) + '%): المحرك فقير والكمبيوتر يزيد وقود. افحص تسريب الفاكيوم وMAF وضغط الوقود.'), 'warn']);
      if (lt != null && lt < -8) tips.push([T('Negative long trim (' + SAD.n(lt, 1) + '%): rich condition. Check injectors, MAF, O2 sensor, EVAP purge.', 'تصحيح طويل سالب (' + SAD.n(lt, 1) + '%): خليط غني. افحص البخاخات وMAF وحساس الأكسجين وEVAP.'), 'warn']);
      if (stt['05'] && stt['05'].max < 78 && (SAD.live.last['1F'] || 0) > 300) tips.push([T('Engine runs cold: a stuck-open thermostat raises fuel use.', 'المحرك بارد: ثرموستات عالق مفتوح يزيد الاستهلاك.'), 'warn']);
      if (SAD.allDtcs().some((d) => /^P03/.test(d.code))) tips.push([T('Misfire codes present: unburnt fuel wastes fuel and can damage the catalyst.', 'يوجد أكواد ميسفاير: الوقود غير المحترق يهدر الوقود وقد يتلف الكاتاليزر.'), 'bad']);
      if (!tips.length && lt != null) tips.push([T('Fuel trims are within a normal range. Routine maintenance: air filter, plugs, tyre pressure, oil grade as per the manual.', 'تصحيحات الوقود في المدى الطبيعي. صيانة دورية: فلتر الهواء والبوجيهات وضغط الإطارات ودرجة الزيت حسب الدليل.'), 'ok']);
    } else tips.push([T('Electric car: consumption is shown from the demo drive power. Real consumption data is not available yet.', 'عربية كهربائية: الاستهلاك بيظهر من قدرة الدفع في وضع التجربة. بيانات الاستهلاك الحقيقية مش متاحة لسه.'), 'ok']);
    root.innerHTML = `<h1>${T('Fuel economy', 'استهلاك الوقود')}</h1><p class="muted small"><bdi>${esc(SAD.vehicleLabel(v))}</bdi></p>
    <section class="card"><div class="row between wrap"><h3>${T('Trip recorder', 'مسجل الرحلات')}</h3>${SAD.session ? `<button class="btn ${SAD.live.trip ? 'danger' : 'primary'}" id="trip">${SAD.live.trip ? T('Stop trip', 'إنهاء الرحلة') : T('Start trip', 'بدء رحلة')}</button>` : `<a class="btn" href="#/connect">${T('Connect first', 'اتصل أولاً')}</a>`}</div>
      <p class="muted">${T('Fuel = the car\'s own fuel-rate PID when it has one, otherwise an estimate from the MAF sensor, otherwise from the manifold pressure, the engine speed and the engine size you typed in the car\'s details. It is an estimate: compare it with tank fill-ups. In demo mode set Driving to City or Highway on the Connect screen.', 'الوقود = قراءة معدل الوقود من العربية نفسها لو موجودة، وإلا تقدير من حساس MAF، وإلا من ضغط المانيفولد ولفات المحرك وسعة المحرك اللي كتبتها في بيانات العربية. ده تقدير: قارنه بتعبئة الخزان. في التجربة اختار القيادة مدينة أو سريع من شاشة الاتصال.')}</p>
      ${SAD.live.trip ? `<p><b>${T('Recording', 'جاري التسجيل')}</b> · ${SAD.live.trip.samples.length} ${T('samples', 'عينة')}</p>` : ''}</section>
    <section class="card"><h3>${T('Sensor analysis and suggestions', 'تحليل الحساسات والاقتراحات')}</h3><div class="stat-row"><div class="stat"><b>${SAD.n(st, 1)}</b><span>${T('short trim %', 'تصحيح قصير %')}</span></div><div class="stat ${lt != null && Math.abs(lt) > 8 ? 'bad' : ''}"><b>${SAD.n(lt, 1)}</b><span>${T('long trim %', 'تصحيح طويل %')}</span></div><div class="stat"><b>${SAD.n(stt['10'] ? stt['10'].avg : null, 1)}</b><span><bdi dir="ltr">MAF g/s</bdi></span></div></div>
      ${tips.map((t) => `<p class="note ${t[1]}">${esc(t[0])}</p>`).join('')}<p class="muted">${T('These are probable indicators, not confirmed faults.', 'هذه مؤشرات محتملة وليست أعطالاً مؤكدة.')}</p></section>
    <section class="card"><h3>${T('Trips', 'الرحلات')} (${unit})</h3>${trips.length ? `<div class="tablewrap"><table><thead><tr><th>${T('Date', 'التاريخ')}</th><th>${T('Distance km', 'المسافة كم')}</th><th>${ev ? 'kWh' : T('Fuel L', 'وقود لتر')}</th><th>${unit}</th><th>${T('Avg km/h', 'متوسط كم/س')}</th><th><bdi dir="ltr">LTFT %</bdi></th><th></th></tr></thead><tbody>${trips.map((t, i) => { const prev = trips[i - 1]; const d = prev && prev.l100 && t.l100 ? t.l100 - prev.l100 : null; return `<tr><td>${SAD.fmtDate(t.ts)} ${t.simulated ? SAD.tagSim() : ''}</td><td>${SAD.n(t.dist, 2)}</td><td>${SAD.n(ev ? t.kwh : t.fuel, 2)}</td><td><b>${SAD.n(t.l100, 1)}</b>${d != null ? ` <small class="${d > 0 ? 'bad' : 'good'}">(${d > 0 ? '+' : ''}${SAD.n(d, 1)})</small>` : ''}<br><small class="muted">${esc(T(SAD.fuelSrc(t.method).shortEn, SAD.fuelSrc(t.method).shortAr))}</small></td><td>${SAD.n(t.avgSpeed, 0)}</td><td>${SAD.n(t.ltft, 1)}</td><td><button class="btn sm" data-tdel="${t.id}">×</button></td></tr>`; }).join('')}</tbody></table></div><p class="muted">${T('Bracketed value = change vs previous trip.', 'القيمة بين القوسين = الفرق عن الرحلة السابقة.')}</p>
      <p class="muted small">${T('Under every figure it says where it came from. Three different things, never mixed: «from the car» means the car reported its own fuel rate; «estimated from the sensors» is the app working it out from the air the engine is breathing, and it is a guess; «from your fill-ups» is litres you actually put in at the pump.', 'تحت كل رقم مكتوب جايبينه منين. تلات حاجات مختلفة ومش بنخلطهم: «من العربية» يعني العربية بلّغت معدل الوقود بنفسها، و«تقديري من الحساسات» يعني التطبيق حسبه من الهوا اللي المحرك بياخده وده تخمين، و«من تفويلاتك» يعني لترات حطيتها انت في المحطة.')}</p>` : `<p class="muted">${T('No trips yet.', 'لا توجد رحلات.')}</p>`}</section>
    ${ev ? '' : `<section class="card"><h3>${T('Fill-ups (actual consumption)', 'التعبئة (الاستهلاك الفعلي)')}</h3><form id="fillf" class="row wrap"><label>${T('Odometer km', 'العداد كم')}<input name="odo" type="number" required></label><label>${T('Litres', 'لترات')}<input name="liters" type="number" step="0.01" required></label><label>${T('Price/L', 'سعر اللتر')}<input name="price" type="number" step="0.01"></label><label class="check"><input name="full" type="checkbox" checked> ${T('Full tank', 'خزان ممتلئ')}</label><button class="btn primary">${T('Add', 'إضافة')}</button></form>
      ${fillRes ? `<p><b>${T('Actual consumption', 'الاستهلاك الفعلي')}: ${SAD.n(fillRes, 1)} <bdi dir="ltr">L/100 km</bdi></b></p><p class="muted small">${T('Every litre added between the first full tank and the last full tank, over the distance between them. The fuel that was already in the tank when you started is not counted: it is still in the tank at the end.', 'كل لتر اتزود بين أول تفويلة خزان ممتلئ وآخر تفويلة خزان ممتلئ، على المسافة اللي بينهم. البنزين اللي كان في الخزان وقت ما بدأت مش محسوب: هو لسه في الخزان في الآخر.')}</p>` : `<p class="muted">${T('Add at least two full-tank fill-ups to compute actual consumption.', 'أضف تعبئتين بخزان ممتلئ على الأقل لحساب الاستهلاك الفعلي.')}</p>`}
      ${fills.length ? `<div class="tablewrap"><table><thead><tr><th>${T('Date', 'التاريخ')}</th><th>${T('Odometer km', 'العداد كم')}</th><th>${T('Litres', 'لترات')}</th><th>${T('Cost', 'التكلفة')}</th><th></th></tr></thead><tbody>${fills.map((f) => { const d2 = new Date(f.ts); const ds = f.ts ? d2.getDate() + '/' + (d2.getMonth() + 1) : '-'; return `<tr><td>${ds}</td><td>${esc(f.odo)}</td><td>${esc(f.liters)}${f.full ? '' : ' <small>' + T('partial', 'جزئي') + '</small>'}</td><td class="nw">${costOf(f) != null ? money(costOf(f)) : '-'}</td><td><button class="btn sm" data-fdel="${f.id}">×</button></td></tr>`; }).join('')}</tbody></table></div>` : ''}</section>
    <section class="card"><h3>${T('What you spent on fuel', 'اللي صرفته على الوقود')}</h3>
      ${spent > 0 ? `<div class="stat-row">
        <div class="stat"><b>${money(spent)}</b><span>${T('total', 'الإجمالي')}</span></div>
        <div class="stat"><b>${money(mSpent)}</b><span>${T('this month', 'الشهر ده')}</span></div>
        ${kmSpan > 0 ? `<div class="stat"><b>${money(spent / kmSpan, 2)}</b><span>${T('per km', 'لكل كم')}</span></div>` : `<div class="stat"><b>-</b><span>${T('per km', 'لكل كم')}</span></div>`}
      </div>` : `<p class="muted">${T('Write the price per litre on a fill-up and the totals appear here.', 'اكتب سعر اللتر في تفويلة والإجماليات تظهر هنا.')}</p>`}
      ${spent > 0 && !kmSpan ? `<p class="muted small">${T('Cost per km needs two fill-ups with the odometer reading written on them.', 'تكلفة الكيلومتر محتاجة تفويلتين مكتوب فيهم قراءة العداد.')}</p>` : ''}
      <p class="muted small">${T('Every number here is arithmetic on what you typed: your own price per litre and your own readings. The app has no prices of its own and no market averages.', 'كل رقم هنا حساب على اللي انت كتبته: سعرك انت للتر وقراءاتك انت. التطبيق ماعندوش أسعار من عنده ولا متوسطات سوق.')}</p></section>${costCard}`}`;
    const tb = $('#trip', root); if (tb) tb.addEventListener('click', () => { if (SAD.live.trip) { const r = SAD.stopTrip(); SAD.toast(r ? T('Trip saved: ', 'تم حفظ الرحلة: ') + SAD.n(r.l100, 1) + ' ' + unit + ' — ' + T(SAD.fuelSrc(r.method).en, SAD.fuelSrc(r.method).ar) : T('Trip too short', 'الرحلة قصيرة جداً')); } else SAD.startTrip(); SAD.render(); });
    SAD.$$('[data-tdel]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.trips = SAD.db.trips.filter((t) => t.id !== b.dataset.tdel); SAD.save(); SAD.render(); }));
    SAD.$$('[data-fdel]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.fills = SAD.db.fills.filter((t) => t.id !== b.dataset.fdel); SAD.save(); SAD.render(); }));
    const ff = $('#fillf', root); if (ff) ff.addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(ff); SAD.db.fills.push({ id: SAD.uid(), vehicleId: v.id, odo: +f.get('odo'), liters: +f.get('liters'), price: +f.get('price') || 0, full: !!f.get('full'), ts: Date.now() }); SAD.save(); SAD.render(); });
    const cf = $('#costf', root); if (cf) cf.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(cf);
      SAD.db.settings = SAD.db.settings || {};
      const p = +f.get('price'), km = +f.get('km');
      if (p > 0) { SAD.db.settings.fuelPrice = p; SAD.db.settings.fuelPriceAt = Date.now(); }
      SAD.db.settings.costKm = km > 0 ? km : 0;
      SAD.save(); SAD.render();
    });
    /* the sheet keeps what the figure was made from: the litres and the distance behind the
       consumption, and the price he typed with the day he typed it, so the number can be defended */
    const cp = $('#costprint', root);
    if (cp) cp.addEventListener('click', () => {
      if (perKm == null) return;
      const set2 = SAD.db.settings || {};
      const fulls2 = fills.filter((f) => f.full);
      const a2 = fulls2[0], b2 = fulls2[fulls2.length - 1];
      const lit2 = fills.filter((f) => f.odo > a2.odo && f.odo <= b2.odo).reduce((t, f) => t + (+f.liters || 0), 0);
      const km2 = b2.odo - a2.odo;
      const box = document.createElement('section');
      box.className = 'card report'; box.id = 'cost-printbox';
      box.innerHTML = `<h1>${T('Cost of a trip and of a kilometre', 'تكلفة المشوار والكيلو')}</h1>
        ${SAD.paperHead()}
        <p><b>${T('Car', 'العربية')}:</b> ${esc(SAD.lang === 'ar' && SAD.arNum ? SAD.vehicleLabel(v) : SAD.vehicleLabel(v))} · <b>${T('Sheet date', 'تاريخ الورقة')}:</b> ${esc(SAD.fmtDate(Date.now()))}</p>
        <dl class="kv">
          <dt>${T('Consumption used', 'الاستهلاك المستخدم')}</dt><dd>${q(consP, 2)} ${T('L/100 km', 'لتر لكل ١٠٠ كم')} <small class="muted">${esc(basis && basis.src === 'fill' ? T('from your fill-ups', 'من تفويلاتك') : T('estimated from the sensors', 'تقديري من الحساسات'))}</small></dd>
          <dt>${T('Measured from', 'محسوب من')}</dt><dd>${q(lit2, 1)} ${T('litres over', 'لتر على')} ${q(km2, 0)} ${T('km between two full tanks', 'كم بين تفويلتين بخزان ممتلئ')}</dd>
          <dt>${T('Price per litre you typed', 'سعر اللتر اللي كتبته')}</dt><dd><bdi>${esc(arF(set2.fuelPrice))}</bdi> ${esc(cur)}</dd>
          ${set2.fuelPriceAt ? `<dt>${T('That price was written on', 'السعر ده اتكتب في')}</dt><dd>${esc(SAD.fmtDate(set2.fuelPriceAt))}</dd>` : ''}
          <dt>${T('Cost of one kilometre', 'تكلفة الكيلو')}</dt><dd>${money(perKm, 3)}</dd>
          ${tripKm > 0 ? `<dt>${T('Trip distance', 'مسافة المشوار')}</dt><dd>${q(tripKm, 1)} ${T('km', 'كم')}</dd><dt>${T('Cost of the trip', 'تكلفة المشوار')}</dt><dd>${money(r2(perKm * tripKm), 2)}</dd>` : ''}
          ${tripKm > 0 ? `<dt>${T('The sum on this sheet', 'الحساب اللي في الورقة')}</dt><dd><bdi>${q(perKm, 3)} × ${q(tripKm, 1)} = ${q(r2(perKm * tripKm), 2)}</bdi> ${T('and per km', 'وللكيلو')} <bdi>${q(consP, 2)} × ${esc(arF(set2.fuelPrice))} ÷ ١٠٠</bdi></dd>` : ''}
        </dl>
        ${SAD.sign ? SAD.sign.reportHTML('tripcost', 'tripcost', { cust: false }) : ''}
        <p class="muted small">${T('Multiplication on your own price and this car own consumption. The app has no prices of its own and no market averages, and the official car reports stay in litres. This sheet is for the driver, not for the customer.', 'ضرب وقسمة على سعرك انت واستهلاك العربية دي. التطبيق ماعندوش أسعار من عنده ولا متوسطات سوق، وتقارير العربية الرسمية بتفضل باللترات. الورقة دي للسواق مش للعميل.')}</p>`;
      SAD.printSheet(box);
    });
  };

  /* ---------------- RECORDS ---------------- */
  V.records = function (root, arg) {
    const vs = SAD.db.vehicles;
    root.innerHTML = `<div class="row between wrap"><h1>${T('Vehicle records', 'سجلات السيارات')}</h1><button class="btn primary" id="addv">${T('Add vehicle', 'إضافة سيارة')}</button></div>
    ${vs.length ? `<div class="grid2">${vs.map((v) => `<div class="card inner veh ${v.id === SAD.db.activeVehicleId ? 'active' : ''}"><b>${esc(SAD.vehicleLabel(v))}</b> ${v.simulated ? SAD.tagSim() : ''}<small><bdi>${esc(v.engine || '')}</bdi> <bdi>${esc(v.trans || '')}</bdi></small><small>VIN: ${esc(v.vin || '-')}</small><div class="row wrap"><button class="btn sm primary" data-open="${v.id}">${T('Open file', 'فتح الملف')}</button><button class="btn sm" data-edit="${v.id}">${T('Edit', 'تعديل')}</button></div></div>`).join('')}</div>` : `<div class="card empty"><p>${T('No vehicles yet. Start the demo or add a vehicle manually.', 'لا توجد سيارات. ابدأ التجربة أو أضف سيارة يدوياً.')}</p></div>`}
    <div id="vfile">${SAD.recordsOpen ? fileHTML(SAD.recordsOpen) : ''}</div>`;
    $('#addv', root).addEventListener('click', () => editVehicle());
    SAD.$$('[data-edit]', root).forEach((b) => b.addEventListener('click', () => editVehicle(b.dataset.edit)));
    SAD.$$('[data-open]', root).forEach((b) => b.addEventListener('click', () => { SAD.recordsOpen = b.dataset.open; SAD.db.activeVehicleId = b.dataset.open; SAD.save(); SAD.setStatus(SAD.status); SAD.render(); }));
    bindFile(root);
  };
  /* A table cell date: two lines at most, Latin digits, Arabic month. */
  function dcell(ts) {
    const r = SAD.fmtReportDate ? SAD.fmtReportDate(ts) : null;
    if (!r) return esc(SAD.fmtDate(ts));
    const p = String(r.day).split(' ');
    return `<span class="nw">${esc(p.slice(0, 2).join(' '))}</span><br><small class="nw">${esc(p.slice(2).join(' '))}</small>`;
  }
  function fileHTML(id) {
    const v = SAD.db.vehicles.find((x) => x.id === id); if (!v) return '';
    const scans = SAD.scansOf(id).reverse(), reps = SAD.db.repairs.filter((r) => r.vehicleId === id).sort((a, b) => b.ts - a.ts), recs = SAD.db.recordings.filter((r) => r.vehicleId === id), trips = SAD.db.trips.filter((t) => t.vehicleId === id);
    const hist = {}; scans.forEach((s) => s.dtcs.forEach((d) => { const h = (hist[d.code] = hist[d.code] || { first: s.ts, last: s.ts, n: 0 }); h.first = Math.min(h.first, s.ts); h.last = Math.max(h.last, s.ts); h.n++; }));
    const parts = reps.filter((r) => r.part);
    const clrs = SAD.clearsOf ? SAD.clearsOf(id) : [];
    const sc2 = scans.length >= 2 ? SAD.engine.compare(scans[1], scans[0]) : null;
    return `<section class="card"><h2>${esc(SAD.vehicleLabel(v))}</h2><dl class="kv"><dt>${T('Engine', 'المحرك')}</dt><dd>${esc(v.engine || '-')}</dd><dt>${T('Transmission', 'ناقل الحركة')}</dt><dd>${esc(v.trans || '-')}</dd><dt>VIN</dt><dd>${esc(v.vin || '-')}</dd><dt>${T('Plate / Owner', 'اللوحة / المالك')}</dt><dd>${esc(v.plate || '-')} / ${esc(v.owner || '-')}</dd><dt>${T('Odometer', 'العداد')}</dt><dd>${esc(v.odo || '-')} km</dd></dl>
    ${(() => {
      /* the car log: one entry per visit, and the codes that keep coming back across visits and scans.
         It lives on this phone only; nothing here is uploaded. */
      const logs = (SAD.db.logs || []).filter((l) => l.vehicleId === id).sort((a, b) => b.ts - a.ts);
      const seen = {};
      const note = (code, ts) => { if (!code) return; const h = (seen[code] = seen[code] || { n: 0, last: 0 }); h.n++; h.last = Math.max(h.last, ts); };
      scans.forEach((sc) => (sc.dtcs || []).forEach((d) => note(d.code, sc.ts)));
      logs.forEach((l) => (l.codes || []).forEach((c) => note(c, l.ts)));
      const thrice = Object.keys(seen).filter((c) => seen[c].n >= 3).sort((a, b) => seen[b].n - seen[a].n);
      const warn = thrice.length ? `<div class="card bad"><h3>${T('Codes that came back three times', 'أكواد رجعت ٣ مرات أو أكتر')}</h3><ul class="plain">${thrice.map((c) => `<li><b class="code">${esc(c)}</b> · ${T('came back', 'رجع')} ${esc(SAD.lang === 'ar' ? SAD.arNum(seen[c].n) : seen[c].n)} ${T('times', 'مرات')} · ${T('last seen', 'آخر ظهور')} ${esc(SAD.fmtDate(seen[c].last))}</li>`).join('')}</ul><p class="muted small">${T('A code that comes back after a repair usually means the repair did not reach the cause. Read the freeze frame and test the cause before replacing the same part again.', 'الكود اللي بيرجع بعد الإصلاح معناه عادةً إن الإصلاح ما وصلش للسبب. اقرا إطار التجميد واختبر السبب قبل ما تبدّل نفس القطعة تاني.')}</p></div>` : '';
      const codes0 = ((scans[0] && scans[0].dtcs) || []).map((d) => d.code).join(' ');
      const dayOnly = (ts) => { const r = SAD.fmtReportDate ? SAD.fmtReportDate(ts) : null; return r && r.day ? r.day : SAD.fmtDate(ts); };
      /* the confirmation lives in the flow, under the heading: nothing floats over the page */
      const flash = SAD.logFlash ? `<p class="lg-msg ok">${T('Added to the log.', 'اتضاف للسجل.')}</p>` : '';
      SAD.logFlash = null;
      return `${warn}<h3 class="log-h">${T('Car log', 'سجل العربية')} (${SAD.lang === 'ar' ? SAD.arNum(logs.length) : logs.length})</h3>${flash}
        <p class="muted small">${T('Plate, the codes that were read, what the owner reported and what was done. This log stays on this phone: it is never uploaded and never sent anywhere.', 'اللوحة، والأكواد اللي اتقرت، والأعراض اللي صاحب العربية بيقولها، واللي اتعمل. السجل ده على الموبايل بس: مش بيطلع لأي سيرفر ولا بيتبعت لأي حد.')}</p>
        ${logs.length ? `<div class="loglist">${logs.map((l) => `<div class="mini logitem"><div class="loghead"><span class="log-when"><b>${esc(dayOnly(l.ts))}</b>${l.plate ? ` · <bdi>${esc(l.plate)}</bdi>` : ''}</span><button class="btn sm" data-ldel="${l.id}" aria-label="${T('Delete this entry', 'احذف الزيارة دي')}">×</button></div>${(l.codes || []).length ? `<div class="chips">${l.codes.map((c) => `<span class="chip code">${esc(c)}</span>`).join('')}</div>` : ''}${l.symptoms ? `<p>${esc(l.symptoms)}</p>` : ''}${l.work ? `<p class="muted small">${T('Done', 'اتعمل')}: ${esc(l.work)}</p>` : ''}</div>`).join('')}</div>` : `<p class="muted">${T('No visits logged yet.', 'مفيش زيارات متسجلة لسه.')}</p>`}
        <div class="row wrap" style="margin:.5rem 0 .2rem"><button class="btn primary sm" id="ccbtn">${T('Customer card', 'كارت العميل')}</button><span class="muted small">${T('A short card you can send the owner on WhatsApp. It is built here from this file only.', 'كارت قصير تبعته لصاحب العربية على واتساب. بيتكتب هنا من الملف ده بس.')}</span></div><details><summary>${T('Log a visit', 'سجّل زيارة')}</summary><form id="logf" class="row wrap">
          <label>${T('Plate', 'اللوحة')}<input name="plate" value="${esc(v.plate || '')}"></label>
          <label>${T('Codes read', 'الأكواد اللي اتقرت')}<input name="codes" dir="ltr" value="${esc(codes0)}" placeholder="P0300 P0171"></label>
          <label style="flex:1 1 100%">${T('What the owner reported', 'الأعراض اللي صاحب العربية بيقولها')}<textarea name="symptoms" rows="2"></textarea></label>
          <label style="flex:1 1 100%">${T('What was done', 'اللي اتعمل')}<textarea name="work" rows="2"></textarea></label>
          <button class="btn primary">${T('Add to the log', 'ضيف للسجل')}</button>
        </form></details>`;
    })()}
    <h3>${T('Scans and reports', 'الفحوصات والتقارير')} (${scans.length})</h3>${scans.length ? `<ul class="plain">${scans.map((s) => `<li>${SAD.fmtDate(s.ts)} · ${s.dtcs.length} ${T('codes', 'أكواد')} ${s.simulated ? SAD.tagSim() : ''} <a class="btn sm" href="#/report/${s.id}">${T('Report', 'تقرير')}</a> <button class="btn sm" data-sdel="${s.id}">×</button></li>`).join('')}</ul>` : `<p class="muted">${T('No scans yet.', 'لا توجد فحوصات.')}</p>`}
    ${sc2 ? `<h3>${T('Latest vs previous scan', 'آخر فحص مقابل السابق')}</h3><p>${T('Fixed', 'اختفت')}: ${sc2.fixed.join(', ') || '-'} · ${T('still', 'باقية')}: ${sc2.still.join(', ') || '-'} · ${T('new', 'جديدة')}: ${sc2.added.join(', ') || '-'}</p>` : ''}
    <h3>${T('Code history', 'تاريخ الأكواد')}</h3>${Object.keys(hist).length ? `<div class="tablewrap"><table><thead><tr><th>${T('Code', 'الكود')}</th><th>${T('First seen', 'أول ظهور')}</th><th>${T('Last seen', 'آخر ظهور')}</th><th>${T('Scans', 'فحوصات')}</th></tr></thead><tbody>${Object.keys(hist).map((c) => `<tr><td><b class="code">${c}</b></td><td>${dcell(hist[c].first)}</td><td>${dcell(hist[c].last)}</td><td>${hist[c].n}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">-</p>'}
    ${clrs.length ? `<h3>${T('Code clears', 'مسح الأكواد')} (${clrs.length})</h3><p class="muted small">${T('Every clear keeps a snapshot of what was there before: the codes, their meanings and likely causes, the readiness state, the freeze frame, the odometer and the date.', 'كل مسح بيحفظ لقطة لللي كان موجود قبله: الأكواد بمعانيها وأسبابها المحتملة، وحالة الجاهزية، وإطار التجميد، والعداد والتاريخ.')}</p>${clrs.map((s) => SAD.clearCardHTML(s)).join('')}` : ''}
    <h3>${T('Repairs', 'الإصلاحات')} (${reps.length})</h3>${reps.length ? `<div class="tablewrap"><table><tbody>${reps.map((r) => `<tr><td>${SAD.fmtDate(r.ts)}</td><td>${esc(r.desc)} ${r.code ? `<span class="chip code">${esc(r.code)}</span>` : ''}</td><td>${esc(r.part || '')}</td><td>${r.cost ? r.cost : ''}</td><td><button class="btn sm" data-rdel="${r.id}">×</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">-</p>'}
    <details><summary>${T('Add repair manually', 'إضافة إصلاح يدوياً')}</summary><form id="repf" class="row wrap"><label>${T('Description', 'الوصف')}<input name="desc" required></label><label>${T('Part replaced', 'القطعة المستبدلة')}<input name="part"></label><label>${T('Cost', 'التكلفة')}<input name="cost" type="number"></label><label>${T('Odometer', 'العداد')}<input name="odo" type="number"></label><button class="btn primary">${T('Add', 'إضافة')}</button></form></details>
    <h3>${T('Parts replaced', 'القطع المستبدلة')} (${parts.length})</h3><p>${parts.map((p) => esc(p.part) + ' (' + SAD.fmtDate(p.ts) + ')').join(' · ') || '-'}</p>
    <p class="muted">${T('Recordings', 'التسجيلات')}: ${recs.length} · ${T('Trips', 'الرحلات')}: ${trips.length}</p>
    <div class="row wrap"><button class="btn danger sm" id="delv">${T('Delete this vehicle and its data', 'حذف السيارة وبياناتها')}</button></div></section>`;
  }
  function bindFile(root) {
    const id = SAD.recordsOpen; if (!id) return;
    const cc = $('#ccbtn', root); if (cc) cc.addEventListener('click', () => SAD.custcard && SAD.custcard.open(id));
    SAD.$$('[data-sdel]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.scans = SAD.db.scans.filter((s) => s.id !== b.dataset.sdel); SAD.save(); SAD.render(); }));
    SAD.$$('[data-rdel]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.repairs = SAD.db.repairs.filter((s) => s.id !== b.dataset.rdel); SAD.save(); SAD.render(); }));
    SAD.$$('[data-cdel]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.clears = (SAD.db.clears || []).filter((s) => s.id !== b.dataset.cdel); SAD.save(); SAD.render(); }));
    SAD.$$('[data-clearcopy]', root).forEach((b) => b.addEventListener('click', async () => { const s = (SAD.db.clears || []).find((x) => x.id === b.dataset.clearcopy); if (!s) return; await SAD.copyText(SAD.clearSummaryText(s)); SAD.toast(T('Copied', 'اتنسخ')); }));
    const lf = $('#logf', root);
    if (lf) lf.addEventListener('submit', (e) => {
      e.preventDefault(); const f = new FormData(lf);
      const raw = String(f.get('codes') || '').toUpperCase();
      const codes = raw.split(/[^A-Z0-9]+/).filter((c) => /^[PBCU][0-9A-Z]{4}$/.test(c));
      const symptoms = String(f.get('symptoms') || '').trim(), work = String(f.get('work') || '').trim();
      if (!codes.length && !symptoms && !work) { SAD.toast(T('Write a code, a symptom, or what was done.', 'اكتب كود أو عرض أو اللي اتعمل.'), 'bad'); return; }
      SAD.db.logs = SAD.db.logs || [];
      SAD.db.logs.push({ id: SAD.uid(), vehicleId: id, plate: String(f.get('plate') || '').trim(), ts: Date.now(), codes, symptoms, work });
      SAD.logFlash = true; SAD.save(); SAD.render();
    });
    SAD.$$('[data-ldel]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.logs = (SAD.db.logs || []).filter((l) => l.id !== b.dataset.ldel); SAD.save(); SAD.render(); }));
    const rf = $('#repf', root); if (rf) rf.addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(rf); SAD.db.repairs.push({ id: SAD.uid(), vehicleId: id, ts: Date.now(), desc: f.get('desc'), part: f.get('part'), cost: +f.get('cost') || 0, odo: f.get('odo'), code: '' }); SAD.save(); SAD.render(); });
    const dv = $('#delv', root); if (dv) dv.addEventListener('click', async () => { if (await SAD.modal({ title: T('Delete vehicle?', 'حذف السيارة؟'), html: `<p>${T('All its scans, repairs, recordings and trips will be deleted from this device.', 'كل فحوصاتها وإصلاحاتها وتسجيلاتها ورحلاتها ستُحذف من هذا الجهاز.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Delete', 'حذف'), value: true, danger: true }] })) { ['vehicles'].forEach((k) => (SAD.db[k] = SAD.db[k].filter((x) => x.id !== id))); ['scans', 'repairs', 'recordings', 'trips', 'fills', 'logs'].forEach((k) => (SAD.db[k] = (SAD.db[k] || []).filter((x) => x.vehicleId !== id))); if (SAD.db.activeVehicleId === id) SAD.db.activeVehicleId = null; SAD.recordsOpen = null; SAD.audit({ action: 'Vehicle deleted', module: '-', vehicle: null, newValue: id }); SAD.save(); SAD.render(); } });
  }
  async function editVehicle(id) {
    const v = id ? SAD.db.vehicles.find((x) => x.id === id) : { fuel: 'petrol' }; const makes = SAD.compatMakes();
    const html = `<label>${T('Make', 'الماركة')}<input id="v-make" list="mk" value="${esc(v.make || '')}"><datalist id="mk">${makes.map((m) => `<option>${esc(m)}</option>`).join('')}</datalist></label><label>${T('Model', 'الموديل')}<input id="v-model" value="${esc(v.model || '')}"></label><label>${T('Year', 'سنة الصنع')}<input id="v-year" type="number" value="${esc(v.year || '')}"></label><label>${T('Engine', 'المحرك')}<input id="v-engine" value="${esc(v.engine || '')}"></label><label>${T('Engine size in litres (for the fuel estimate)', 'سعة المحرك باللتر (لحساب الاستهلاك)')}<input id="v-enginel" inputmode="decimal" value="${esc(v.engineL || '')}" placeholder="1.6"></label><label>${T('Transmission', 'ناقل الحركة')}<input id="v-trans" value="${esc(v.trans || '')}"></label>
      <label>${T('Fuel type', 'نوع الوقود')}<select id="v-fuel">${['petrol', 'diesel', 'hybrid', 'ev'].map((f) => `<option ${v.fuel === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label><label>VIN (${T('optional', 'اختياري')})<input id="v-vin" maxlength="17" value="${esc(v.vin || '')}"></label><label>${T('Plate', 'اللوحة')}<input id="v-plate" value="${esc(v.plate || '')}"></label><label>${T('Owner', 'المالك')}<input id="v-owner" value="${esc(v.owner || '')}"></label><label>${T('Odometer km', 'العداد كم')}<input id="v-odo" type="number" value="${esc(v.odo || '')}"></label>`;
    const ok = await SAD.modal({ title: id ? T('Edit vehicle', 'تعديل السيارة') : T('Add vehicle', 'إضافة سيارة'), html, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save', 'حفظ'), value: true, primary: true }] });
    if (!ok) return;
    const g = (k) => String((SAD.modalFields || {})['v-' + k] || '').trim();
    if (!id && SAD.db.vehicles.length >= SAD.license.maxVehicles()) { SAD.toast(T('Vehicle limit reached for your license tier.', 'وصلت للحد الأقصى للسيارات في مستوى ترخيصك.'), 'bad'); return; }
    const nv = Object.assign(v, { make: g('make'), model: g('model'), year: +g('year') || '', engine: g('engine'), engineL: (+String(g('enginel')).replace(/[^\d.]/g, '') > 0 ? +String(g('enginel')).replace(/[^\d.]/g, '') : ''), trans: g('trans'), fuel: g('fuel') || 'petrol', vin: g('vin').toUpperCase(), plate: g('plate'), owner: g('owner'), odo: g('odo') });
    if (!id) { nv.id = SAD.uid(); nv.createdAt = Date.now(); SAD.db.vehicles.push(nv); SAD.db.activeVehicleId = nv.id; }
    SAD.save(); SAD.render();
  }
  /* ---------------- REPORT ---------------- */
  V.report = function (root, id) {
    const sc = SAD.db.scans.find((s) => s.id === id); if (!sc) { root.innerHTML = `<h1>${T('Report', 'التقرير')}</h1><div class="card"><p>${T('This report is not on this phone any more. Run a full scan and the report comes with it.', 'التقرير ده مش موجود على الموبايل. اعمل فحص شامل والتقرير بيطلع معاه.')}</p><a class="btn primary" href="#/diagnose">${T('Go to Diagnose', 'اذهب للتشخيص')}</a></div>`; return; }
    const v = SAD.db.vehicles.find((x) => x.id === sc.vehicleId) || {}; const an = SAD.engine.analyze(sc); const set = SAD.db.settings;
    const prev = SAD.scansOf(sc.vehicleId).filter((s) => s.ts < sc.ts).slice(-1)[0]; const cmp = prev ? SAD.engine.compare(prev, sc) : null;
    const reps = SAD.db.repairs.filter((r) => r.vehicleId === sc.vehicleId).slice(-6);
    const lic = SAD.license.current();
    root.innerHTML = isoRanges(`<div class="noprint row between wrap"><a class="btn" href="#/records"><svg class="arw back" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg> ${T('Back', 'رجوع')}</a><span class="row wrap"><button class="btn primary" id="share">${T('Share the report', 'شارك التقرير')}</button><button class="btn" id="print">${T('Print / Save as PDF', 'طباعة / حفظ PDF')}</button><button class="btn" type="button" data-ask data-ask-code="${esc((sc.dtcs && sc.dtcs[0] && sc.dtcs[0].code) || '')}">${T('Ask the mechanic', 'اسأل الميكانيكي')}</button></span></div>
    <p class="noprint muted small">${T('Sharing sends a self-contained file to WhatsApp or any app you pick. If the print preview comes up blank in the installed app, open the app in Chrome instead, or use Share.', 'المشاركة بتبعت ملف مستقل على واتساب أو أي تطبيق تختاره. لو معاينة الطباعة طلعت فاضية في التطبيق المثبّت، افتح التطبيق من كروم، أو استخدم المشاركة.')}</p>
    <article class="report card">${lic.active ? '' : `<div class="wm">${T('UNLICENSED DEMO', 'نسخة تجريبية غير مرخصة')}</div>`}
    <header><h1>${T('Vehicle diagnostic report', 'تقرير فحص العربية')}</h1>
    ${SAD.reportid ? `<p class="rep-no"><b>${T('Report number', 'رقم التقرير')}:</b> <bdi dir="ltr">${esc(SAD.reportid.numberFor(sc, set))}</bdi></p>` : ''}<div class="rep-shop">${SAD.shopAvatar ? SAD.shopAvatar('rep-av') : ''}<div><p><b>${esc(set.workshop || 'Smart Auto Doctor')}</b>${[set.technician, set.phone].filter(Boolean).length ? `<span class="rep-sep"> · </span><span class="rep-meta">${[set.technician, set.phone].filter(Boolean).map(esc).join(' · ')}</span>` : ''}</p>${set.address ? `<p class="rep-addr">${esc(set.address)}</p>` : ''}<p>${SAD.fmtDatePaper ? SAD.fmtDatePaper(sc.ts) : SAD.fmtDate(sc.ts)}</p></div></div></header>
    ${sc.simulated ? `<p class="note warn"><b>${SAD.SIM_NOTE()}</b></p>` : ''}
    <h2>${T('Vehicle', 'العربية')}</h2>${SAD.paperKv([
      [T('Make / model / year', 'الماركة / الموديل / السنة'), esc(SAD.lang === 'ar' && SAD.arNum ? SAD.vehicleLabel(v) : SAD.vehicleLabel(v))],
      [T('Engine / transmission', 'المحرك / الفتيس'), (v.engine || v.trans) ? `<span dir="ltr">${esc([v.engine, v.trans].filter(Boolean).join(' / '))}</span>` : ''],
      ['VIN', (sc.vin || v.vin) ? `<span dir="ltr">${esc(sc.vin || v.vin)}</span>` : ''],
      [T('Plate / owner', 'اللوحة / المالك'), (v.plate || v.owner) ? `<span dir="ltr">${esc([v.plate, v.owner].filter(Boolean).join(' / '))}</span>` : ''],
      [T('Connection', 'الاتصال'), sc.transport ? `<span dir="ltr">${esc(sc.transport)}${sc.protocol ? ' · ' + esc(sc.protocol) : ''}</span>` : '']
    ])}
    ${SAD.diag ? SAD.diag.html(sc, SAD.scansOf(sc.vehicleId), v) : ''}
    <h2>${T('Fault codes (read from the vehicle)', 'أكواد الأعطال (مقروءة من العربية)')}</h2>${sc.dtcs.length ? `<table class="ftab"><thead><tr><th>${T('Code', 'الكود')}</th><th>${T('Severity', 'الخطورة')}</th><th>${T('Module', 'الوحدة')}</th><th>${T('Status', 'الحالة')}</th><th>${T('Meaning', 'المعنى')}</th></tr></thead><tbody>${sc.dtcs.map((d) => { const i = SAD.dtcInfo(d.code); const LBL = { code: T('Code', 'الكود'), sev: T('Severity', 'الخطورة'), mod: T('Module', 'الوحدة'), st: T('Status', 'الحالة'), mn: T('Meaning', 'المعنى') }; return `<tr><td class="dcode" data-label="${LBL.code}"><b>${esc(d.code)}</b></td><td class="dsev" data-label="${LBL.sev}">${esc(sevT(i.sev))}</td><td class="dmod" data-label="${LBL.mod}">${esc(d.module || '')}</td><td class="dstatus" data-label="${LBL.st}">${esc(dstT(d.status))}</td><td class="dmeaning" data-label="${LBL.mn}">${esc(SAD.L(i))}</td></tr>`; }).join('')}</tbody></table>` : `<p>${T('No fault codes reported by the reachable modules.', 'لا توجد أكواد من الوحدات المتاحة.')}</p>`}
    ${an.causes.length ? `<h2>${T('Probable diagnosis (rule-based analysis, not a confirmed fault)', 'التشخيص المحتمل (تحليل بالقواعد، وليس تشخيصاً مؤكداً)')}</h2><ol>${an.causes.map((c) => `<li><b>${esc(SAD.L(c.cause))}</b> · ${c.status === 'confirmed' ? T('CONFIRMED by verification test', 'مؤكد باختبار تحقق') : T('PROBABLE', 'احتمال') + ' ' + {high: T('high', 'عالي'), medium: T('medium', 'متوسط'), low: T('low', 'منخفض')}[c.level] + ' ' + (SAD.lang === 'ar' ? String(c.score).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : c.score) + '٪'}<br><small>${T('Test', 'اختبار')}: ${esc(SAD.L(c.cause.test))}</small><br><small>${T('Repair', 'إصلاح')}: ${esc(SAD.L(c.cause.fix))}</small>${c.evidence.map((e) => `<br><small>• ${esc(SAD.L(e))}</small>`).join('')}</li>`).join('')}</ol>` : ''}
    ${Object.keys(sc.stats || {}).length ? `<h2>${T('Live data summary', 'ملخص البيانات الحية')}</h2><table class="rtab"><thead><tr><th>${T('Reading', 'القراءة')}</th><th>${T('Average', 'المتوسط')}</th><th>${T('Lowest', 'الأدنى')}</th><th>${T('Highest', 'الأعلى')}</th></tr></thead><tbody>${Object.keys(sc.stats || {}).map((k) => { const p = SAD.pidById(k), s = sc.stats[k]; const u = { 'km': T('km', 'كم'), 'km/h': T('km/h', 'كم/س'), 'L/h': T('L/h', 'لتر/س') }[p.unit] || p.unit; return p ? `<tr><td>${esc(SAD.L(p))} (<bdi dir="ltr">${esc(u)}</bdi>)</td><td data-label="${T('Average', 'المتوسط')}">${esc(SAD.paperNum(s.avg, 1))}</td><td data-label="${T('Lowest', 'الأدنى')}">${esc(SAD.paperNum(s.min, 1))}</td><td data-label="${T('Highest', 'الأعلى')}">${esc(SAD.paperNum(s.max, 1))}</td></tr>` : ''; }).join('')}</tbody></table>` : ''}
    ${cmp ? `<h2>${T('Before / after (vs previous scan)', 'قبل / بعد (مقارنة بالفحص السابق)')}</h2><p>${[[T('Fixed', 'اختفت'), cmp.fixed], [T('still present', 'باقية'), cmp.still], [T('new', 'جديدة'), cmp.added]].filter((x) => x[1] && x[1].length).map((x) => x[0] + ': ' + x[1].join(', ')).join(' · ')}</p>` : ''}
    ${reps.length ? `<h2>${T('Recent repairs', 'إصلاحات حديثة')}</h2><ul>${reps.map((r) => `<li>${SAD.fmtDate(r.ts)}: ${esc(r.desc)} ${esc(r.part || '')}</li>`).join('')}</ul>` : ''}
    ${SAD.sign ? SAD.sign.reportHTML(v.id, 'report', { cust: false }) : ''}
    <p class="disc">${T('This report supports a technician. Fault codes are facts read from the vehicle; causes are probable diagnoses from fixed rules and must be verified by testing. Not a substitute for professional inspection.', 'هذا التقرير يدعم الفني. الأكواد حقائق مقروءة من العربية؛ والأسباب احتمالات من قواعد ثابتة ويجب التأكد منها بالاختبار. لا يغني عن فحص مهني.')}</p></article>`);
    $('#print', root).addEventListener('click', () => {
      const sheet = root.querySelector('.report');
      if (!SAD.printGuard || !SAD.printGuard(sheet)) return;
    });
    const sh = $('#share', root);
    if (sh) sh.addEventListener('click', async () => {
      sh.disabled = true;
      try {
        const idn = SAD.reportid.identity(sc, v, set);
        const body = document.querySelector('.report').outerHTML;
        const title = T('Vehicle diagnostic report', 'تقرير فحص العربية') + ' ' + idn.no;
        const res = await SAD.reportid.deliver(SAD.reportid.documentHtml(title, body, idn), SAD.reportid.slug(idn.no + '-' + idn.car) + '.html', title);
        if (res === 'downloaded') SAD.toast(T('The report file is in your downloads. Send it on WhatsApp or print it.', 'ملف التقرير اتحمّل. ابعته على واتساب أو اطبعه.'));
        if (res === 'printed') SAD.toast(T('This browser cannot share files. The print sheet is open instead.', 'المتصفح ده مش بيدعم مشاركة الملفات. فتحنا ورقة الطباعة بدل منها.'));
      } catch (e) { console.warn(e); SAD.toast(T('Could not prepare the file.', 'مش قادر أجهّز الملف.'), 'bad'); }
      sh.disabled = false;
    });
  };

  /* the manual path: any customer can add a car that is not in the list */
  SAD.addVehicleDialog = function (id) { return editVehicle(id); };

  /* ---------------- COMPAT ---------------- */
  V.compat = function (root) {
    const q = (window._cq || '').toLowerCase(), mk = window._cm || '';
    const pool = SAD.COMPAT.fuelList ? SAD.COMPAT.fuelList() : SAD.COMPAT.list;
    const list = pool.filter((c) => (!mk || c.make === mk) && (!q || (c.make + ' ' + c.model).toLowerCase().includes(q)));
    const st = (s) => `<span class="st ${s}">${{ tested: T('tested', 'مُختبر'), documented: T('documented', 'موثّق'), unverified: T('unverified', 'غير مؤكد') }[s] || s}</span>`;
    const FN = { vin: T('VIN', 'VIN'), dtc: T('Codes', 'الأكواد'), live: T('Live data', 'بيانات حية'), clear: T('Clear', 'مسح'), oemModules: T('ABS/SRS/BCM…', 'ABS/SRS/BCM…'), bidir: T('Bidirectional', 'ثنائي الاتجاه'), coding: T('Coding', 'برمجة'), hv: T('HV system', 'جهد عالي') };
    root.innerHTML = `<h1>${T('Car compatibility', 'توافق السيارات')}</h1>
    <section class="card rb"><b>${T('Read this first:', 'اقرأ هذا أولاً:')}</b> ${T('This list is a starting point from general market knowledge. No entry has been tested on a real car by this app. "documented" means a public standard covers it; "unverified" means no evidence. A function is never promised without a status. You can record your own test result per function on this device.', 'هذه القائمة نقطة بداية من معرفة عامة بالسوق. لا يوجد موديل اختُبر على سيارة حقيقية بواسطة التطبيق. "موثّق" يعني فيه معيار عام بيغطيه؛ و"غير مؤكد" يعني مفيش دليل. لا تُعرض أي وظيفة كمدعومة دون حالة. يمكنك تسجيل نتيجة اختبارك لكل وظيفة على جهازك.')}
      <p style="margin:.5rem 0 0">${T('What this app reaches: the engine computer and, on some cars, the gearbox. ABS, airbag and body modules need the maker\'s own protocol and a workshop-level tool, not a standard adapter, so this app does not reach them on any car and they are not counted as a feature here.', 'اللي التطبيق ده بيوصله: كمبيوتر المحرك، وأحياناً كمبيوتر الفتيس. الفرامل والوسادة الهوائية وكمبيوتر الجسم محتاجين بروتوكول الشركة وأداة ورشة، مش وصلة عادية، عشان كده التطبيق مش بيوصلهم على أي عربية ومش محسوبين ميزة هنا.')}</p></section>
    <div class="row wrap"><input id="cq" type="search" placeholder="${T('Search make or model', 'ابحث بالماركة أو الموديل')}" value="${esc(window._cq || '')}"><select id="cm"><option value="">${T('All makes', 'كل الماركات')}</option>${Array.from(new Set(pool.map((c) => c.make))).sort().map((m) => `<option ${m === mk ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select><span class="muted">${list.length}</span></div>
    ${list.map((c) => { const f = SAD.compatEffective(c); return `<details class="card compat ${c.make === 'BYD' ? 'byd' : ''}" ${c.make === 'BYD' && !mk && !q ? '' : ''}><summary><b>${esc(c.make)} ${esc(c.model)}</b> <small>${SAD.compatHasYears(c) ? c.from + '-' + c.to : T('year not stated', 'غير محدد')}</small> ${st(c.status)}${c.kind !== 'ice' ? ` <span class="chip">${c.kind.toUpperCase()}</span>` : ''}</summary>
      <dl class="kv"><dt>${T('Engine', 'المحرك')}</dt><dd>${c.engine ? esc(c.engine) : T('not stated', 'غير محدد')}</dd><dt>${T('Protocol', 'البروتوكول')}</dt><dd>${esc(c.protocol)}</dd><dt>${T('Reachable modules', 'وحدات متاحة')}</dt><dd>${c.modules.generic.join(', ') || T('none expected', 'لا يُتوقع')}</dd><dt>${T('Needs OEM protocol', 'تحتاج بروتوكول الشركة')}</dt><dd>${c.modules.oem.join(', ')}</dd></dl>
      <div class="chips">${SAD.COMPAT.FUNCS.filter((k) => k !== 'oemModules').map((k) => (f[k] === 'n/a' ? '' : `<span class="chip">${FN[k]}: ${st(f[k])}</span>`)).join('')}</div>
      <p class="muted small">${T('ABS / airbag / body computer: needs the maker\'s protocol and a workshop tool. A standard adapter, and this app, cannot reach them on this car or any car.', 'الفرامل / الوسادة الهوائية / كمبيوتر الجسم: محتاجين بروتوكول الشركة وأداة ورشة. الوصلة العادية، والتطبيق ده، مش بيوصلوهم على العربية دي ولا على أي عربية.')}</p>${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}
      <div class="row wrap"><select data-tf="${c.id}">${SAD.COMPAT.FUNCS.filter((k) => k !== 'oemModules' && f[k] !== 'n/a').map((k) => `<option value="${k}">${FN[k]}</option>`).join('')}</select><button class="btn sm" data-tp="${c.id}">${T('I tested it: works', 'جرّبته: يعمل')}</button><button class="btn sm" data-tc="${c.id}">${T('Clear my test', 'امسح اختباري')}</button></div></details>`; }).join('')}
    <section class="card"><h3>${T('Your car is not in the list?', 'عربيتك مش في القائمة؟')}</h3>
      <p class="muted small">${T('Add it yourself: make, model and year. It then works with the scanner, live data, records and reports like any other car.',
        'ضيّفها بنفسك: الماركة والموديل والسنة. وبعدها بتشتغل مع الماسح والبيانات الحية والسجلات والتقارير زي أي عربية.')}</p>
      <div class="row wrap"><button class="btn primary" id="cmp-add">${T('Add my car', 'ضيّف عربيتي')}</button><a class="btn" href="#/ev">${T('Electric cars', 'عربيات الكهربا')}</a></div></section>`;
    $('#cq', root).addEventListener('input', (e) => { window._cq = e.target.value; clearTimeout(window._ct); window._ct = setTimeout(() => { V.compat(root); const i = $('#cq', root); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    $('#cm', root).addEventListener('change', (e) => { window._cm = e.target.value; V.compat(root); });
    SAD.$$('[data-tp]', root).forEach((b) => b.addEventListener('click', () => { const fn = $(`[data-tf="${b.dataset.tp}"]`, root).value; const t = (SAD.db.compatTests[b.dataset.tp] = SAD.db.compatTests[b.dataset.tp] || {}); t[fn] = { result: 'pass', ts: Date.now() }; SAD.save(); SAD.toast(T('Saved on this device only', 'حُفظ على هذا الجهاز فقط')); V.compat(root); }));
    SAD.$$('[data-tc]', root).forEach((b) => b.addEventListener('click', () => { delete SAD.db.compatTests[b.dataset.tc]; SAD.save(); V.compat(root); }));
    const addBtn = $('#cmp-add', root); if (addBtn) addBtn.addEventListener('click', () => SAD.addVehicleDialog());
  };

  /* ---------------- LICENSE ---------------- */
  /* ---------------- AUDIT ---------------- */
  /* the log is stored with fixed English action names; show them in the app language, including entries already saved */
  const AUDIT_AR = [['Bidirectional test: ', 'اختبار ثنائي الاتجاه: '], ['Clear DTCs (mode 04)', 'مسح الأكواد (مود ٤)'], ['Connect (', 'اتصال ('], ['Disconnect', 'قطع الاتصال'], ['ECU health check', 'فحص صحة الكمبيوتر'], ['Full scan', 'فحص شامل'], ['License activated', 'تم تفعيل الترخيص'], ['License removed by server', 'الترخيص اتشال من السيرفر'], ['License removed', 'الترخيص اتشال'], ['Mode 06 read', 'قراءة مود ٦'], ['Read DTCs', 'قراءة الأكواد'], ['Readiness read', 'قراءة الجاهزية'], ['Repair logged', 'تسجيل إصلاح'], ['Vehicle deleted', 'مسح سيارة'], ['Verification test result', 'نتيجة اختبار التحقق'], ['Write actions ', 'عمليات الكتابة ']];
  const auditText = (a) => { const x = String(a == null ? '' : a); if (SAD.lang !== 'ar') return x; for (const [en, ar] of AUDIT_AR) { if (x === en) return ar; if (x.indexOf(en) === 0) return ar + x.slice(en.length); } return x; };
  V.audit = function (root) {
    const rows = SAD.db.audit.slice().reverse();
    root.innerHTML = `<div class="row between wrap"><h1>${T('Audit log', 'سجل العمليات')}</h1><div class="row"><button class="btn" id="aj">${T('Save as file', 'حفظ كملف')}</button><button class="btn" id="ac">${T('Save as table', 'حفظ كجدول')}</button></div></div><p class="muted">${T('Every action with vehicle, module, old value, new value, user and time. Stored on this device.', 'كل عملية مع السيارة والوحدة والقيمة القديمة والجديدة والمستخدم والوقت. مخزنة على الجهاز.')}</p>
    <div class="card tablewrap"><table><thead><tr><th>${T('Time', 'الوقت')}</th><th>${T('User', 'المستخدم')}</th><th>${T('Vehicle', 'العربية')}</th><th>${T('Module', 'الوحدة')}</th><th>${T('Action', 'العملية')}</th><th>${T('Old', 'القديمة')}</th><th>${T('New', 'الجديدة')}</th><th>${T('Result', 'النتيجة')}</th></tr></thead><tbody>${rows.length ? rows.slice(0, 300).map((r) => `<tr><td>${SAD.fmtDate(r.ts)}</td><td>${esc(r.user)}</td><td>${esc(r.vehicle)}</td><td>${esc(r.module)}</td><td>${esc(auditText(r.action))}</td><td>${esc(r.oldValue)}</td><td>${esc(r.newValue)}</td><td>${esc(r.result)}</td></tr>`).join('') : `<tr><td colspan="8">${T('Empty', 'فارغ')}</td></tr>`}</tbody></table></div>`;
    $('#aj', root).onclick = () => SAD.download('sad-audit.json', JSON.stringify(SAD.db.audit, null, 2), 'application/json');
    $('#ac', root).onclick = () => { const q = (s) => '"' + String(s).replace(/"/g, '""') + '"'; const h = ['ts', 'user', 'vehicle', 'module', 'action', 'oldValue', 'newValue', 'transport', 'result']; SAD.download('sad-audit.csv', '\ufeff' + h.join(',') + '\n' + SAD.db.audit.map((r) => h.map((k) => q(k === 'ts' ? new Date(r.ts).toISOString() : r[k])).join(',')).join('\n'), 'text/csv'); };
  };

  /* ---------------- ABOUT / SETTINGS ---------------- */
  /* ---- custom readings: the list, the form, and a live test of one ---- */
  function cpRows() {
    const CP = SAD.customPids; if (!CP) return '';
    const all = CP.list();
    if (!all.length) return `<p class="muted small">${T('None added yet.', 'لسه مفيش حاجة مضافة.')}</p>`;
    return `<div class="tablewrap"><table><thead><tr><th>${T('Reading', 'القراءة')}</th><th>${T('Request', 'الطلب')}</th><th>${T('Formula', 'المعادلة')}</th><th></th></tr></thead><tbody>${all.map((c) => `<tr><td>${esc(c.nameAr || c.nameEn)}${c.unit ? ' <small class="muted">(' + esc(c.unit) + ')</small>' : ''}</td><td><bdi dir="ltr">${esc(c.mode + ' ' + c.hex)}</bdi></td><td><bdi dir="ltr">${esc(c.formula)}</bdi></td><td class="row wrap"><button class="btn sm" data-cptest="${esc(c.id)}">${T('Test', 'اختبر')}</button><button class="btn sm" data-cpedit="${esc(c.id)}">${T('Edit', 'تعديل')}</button><button class="btn sm danger" data-cpdel="${esc(c.id)}">${T('Delete', 'امسح')}</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  function sppPickHtml() {
    const cap = window.Capacitor;
    const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
    if (!native) return '';
    const set = SAD.db.settings || {};
    const chosen = set.sppName || set.sppAddress || '';
    /* two kinds of Bluetooth, two different procedures: a classic adapter is paired in the phone's own
       settings and then chosen here, a BLE adapter is found from inside the app and is never paired in
       the settings at all. Saying only "classic" left a mechanic with a BLE dongle doing the wrong
       thing and concluding the adapter was broken. */
    return `<p class="small">${T('Bluetooth adapter', 'وصلة بلوتوث')}: <b>${chosen ? esc(chosen) : T('chosen automatically', 'التطبيق بيختارها لوحده')}</b></p>
      <div class="row wrap"><button class="btn sm" id="spppick">${T('Choose a classic adapter', 'اختار وصلة كلاسيك')}</button>${chosen ? `<button class="btn sm" id="sppclr">${T('Choose automatically again', 'رجّع الاختيار التلقائي')}</button>` : ''}</div>
      <p class="muted small">${T('A classic Bluetooth adapter: pair it once in the phone’s Bluetooth settings, then choose it here. A BLE adapter needs none of that: the app finds it when you press connect, and it never appears in the phone’s pairing list.', 'وصلة بلوتوث كلاسيك: اقترن بيها مرة واحدة من إعدادات البلوتوث في التليفون، وبعدين اختارها من هنا. وصلة BLE مش محتاجة ده كله: التطبيق بيلاقيها وقت ما تدوس اتصال، ومش بتظهر في قايمة الأجهزة المقترنة في التليفون.')}</p>`;
  }
  /* Wi-Fi adapters: the address, and a button that looks for one.
     A mechanic should not have to read a manual to fill this in: he sees the address that worked last,
     he can press one button, and he can watch it try. The addresses are the ones these adapters ship
     with; the app never sweeps the network on its own, because a phone probing a subnet the first time
     somebody opens the app is how an app gets reported. */
  const WIFI_TRIES = ['192.168.0.10', '192.168.1.10', '192.168.4.1', '10.0.0.10'];
  function wifiPickHtml() {
    const cap = window.Capacitor;
    const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
    const has = native && cap.Plugins && cap.Plugins.WifiElm327;
    if (!has) return '';
    const set = SAD.db.settings || {};
    const host = set.wifiHost || '192.168.0.10';
    const port = set.wifiPort || 35000;
    return `<p class="small">${T('Wi-Fi adapter', 'وصلة واي فاي')}: <b id="wificur"><bdi dir="ltr">${esc(host)}:${esc(String(port))}</bdi></b></p>
      <div class="row wrap"><label>${T('Address', 'العنوان')}<input id="wifi-host" dir="ltr" inputmode="decimal" value="${esc(host)}" placeholder="192.168.0.10"></label>
      <label>${T('Port', 'المنفذ')}<input id="wifi-port" dir="ltr" inputmode="numeric" value="${esc(String(port))}" placeholder="35000"></label></div>
      <div class="row wrap"><button class="btn sm" id="wififind">${T('Find my adapter', 'دوّر على وصلتي')}</button></div>
      <p id="wifimsg" class="muted small">${T('Join the adapter\'s own Wi-Fi network in the phone settings first. The address is printed on the adapter or in its manual.', 'ادخل على شبكة الوصلة نفسها من إعدادات التليفون الأول. العنوان مكتوب على الوصلة أو في الكتيّب بتاعها.')}</p>`;
  }
  function pidForm(def) {
    const CP = SAD.customPids; if (!CP) return;
    const d = def || { mode: '01', hex: '', nameAr: '', nameEn: '', unit: '', formula: 'A', min: '', max: '', decimals: 1 };
    const html = `<label>${T('Request type', 'نوع الطلب')}<select id="cpm-mode"><option value="01" ${d.mode === '01' ? 'selected' : ''}>${T('Mode 01 - standard', 'مود 01 — قياسي')}</option><option value="22" ${d.mode === '22' ? 'selected' : ''}>${T('Mode 22 - from the car maker', 'مود 22 — من الشركة')}</option></select></label>
      <label>${T('Request bytes', 'أرقام الطلب')}<input id="cpm-hex" dir="ltr" value="${esc(d.hex)}" placeholder="A6 / F40C"></label>
      <label>${T('Name in Arabic', 'الاسم بالعربي')}<input id="cpm-ar" value="${esc(d.nameAr)}"></label>
      <label>${T('Name in English', 'الاسم بالإنجليزي')}<input id="cpm-en" dir="ltr" value="${esc(d.nameEn)}"></label>
      <label>${T('Unit', 'الوحدة')}<input id="cpm-unit" dir="ltr" value="${esc(d.unit)}" placeholder="°C / bar / rpm"></label>
      <label>${T('Formula', 'المعادلة')}<input id="cpm-formula" dir="ltr" value="${esc(d.formula)}" placeholder="A*256+B"></label>
      <p class="muted small">${T('The reply bytes are <bdi dir="ltr">A B C D</bdi>. Numbers and <bdi dir="ltr">+ - * / ( )</bdi> work, and so do <bdi dir="ltr">min max abs round floor ceil sqrt</bdi>. Example: a temperature in one byte is <bdi dir="ltr">A-40</bdi>.', 'بايتات الرد اسمها <bdi dir="ltr">A B C D</bdi>. الأرقام و<bdi dir="ltr">+ - * / ( )</bdi> شغالة، وكذلك <bdi dir="ltr">min max abs round floor ceil sqrt</bdi>. مثال: حرارة في بايت واحد تبقى <bdi dir="ltr">A-40</bdi>.')}</p>
      <label>${T('Lowest sensible value', 'أقل قيمة منطقية')}<input id="cpm-min" inputmode="numeric" value="${d.min == null ? '' : esc(String(d.min))}"></label>
      <label>${T('Highest sensible value', 'أعلى قيمة منطقية')}<input id="cpm-max" inputmode="numeric" value="${d.max == null ? '' : esc(String(d.max))}"></label>
      <label>${T('Decimal places', 'عدد الأرقام العشرية')}<input id="cpm-dec" inputmode="numeric" value="${d.decimals == null ? 1 : d.decimals}"></label>`;
    SAD.modal({
      title: def ? T('Edit a reading', 'تعديل قراءة') : T('Add a reading', 'ضيف قراءة'), html,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save', 'احفظ'), value: true, primary: true }]
    }).then((ok) => {
      if (!ok) return;
      /* the modal hands its fields over on close; the inputs are gone by then */
      const g = (id) => { const f = SAD.modalFields || {}; return f[id] == null ? '' : String(f[id]); };
      const r = CP.save({ mode: g('cpm-mode'), hex: g('cpm-hex'), nameAr: g('cpm-ar'), nameEn: g('cpm-en'), unit: g('cpm-unit'), formula: g('cpm-formula'), min: g('cpm-min'), max: g('cpm-max'), decimals: g('cpm-dec') });
      if (!r.ok) { SAD.toast(T(r.problem.en, r.problem.ar), 'bad'); return; }
      SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); SAD.render();
    });
  }
  /* one reading, asked for right now, with the raw reply kept: the only way to know a formula is right */
  async function testPid(id) {
    const CP = SAD.customPids; const p = SAD.pidById(id);
    if (!CP || !p) return;
    if (!SAD.session || !SAD.session.query) { SAD.toast(T('Connect to the car first, then test.', 'اتصل بالعربية الأول، وبعدين اختبر.'), 'bad'); return; }
    let raw = null;
    try { raw = await SAD.session.query(String(p.mode) + String(p.hex), 5000); } catch (e) { SAD.toast(T('The car did not answer: ' + (e && e.message ? e.message : 'no reply'), 'العربية مردّتش: ' + (e && e.message ? e.message : 'مفيش رد')), 'bad'); return; }
    const want = p.mode === '01' ? 0x41 : 0x62;
    const hit = (raw || []).find((x) => x.data[0] === want && (p.mode === '01' ? x.data[1] === parseInt(p.hex, 16) : x.data[1] === parseInt(p.hex.slice(0, 2), 16) && x.data[2] === parseInt(p.hex.slice(2, 4), 16)));
    const pay = hit ? (p.mode === '01' ? hit.data.slice(2) : hit.data.slice(3)) : [];
    let val = null; try { val = hit ? p.decode(pay[0], pay[1], pay[2], pay[3]) : null; } catch (e) { val = null; }
    const hexline = (raw || []).map((x) => x.data.map((n) => n.toString(16).toUpperCase().padStart(2, '0')).join(' ')).join(' | ');
    SAD.modal({
      title: T('Test: ' + SAD.L(p), 'اختبار: ' + SAD.L(p)),
      html: `<p><b>${T('Request', 'الطلب')}:</b> <bdi dir="ltr">${esc(p.mode + ' ' + p.hex)}</bdi></p>
        <p><b>${T('The car answered', 'العربية ردّت')}:</b> <bdi dir="ltr">${hit ? esc(hexline) : T('nothing', 'مفيش')}</bdi></p>
        <p><b>${T('Reading', 'القراءة')}:</b> ${val == null ? T('no value', 'مفيش قيمة') : '<b>' + esc(String(Math.round(val * 100) / 100)) + '</b> ' + esc(p.unit || '')}</p>
        <p class="muted small">${T('If the car answered but the value is wrong, the formula is wrong. If nothing came back, the car does not have this reading, or the request bytes are not right for it.', 'لو العربية ردّت والقيمة غلط، تبقى المعادلة غلط. ولو مفيش رد، يبقى العربية مفيهاش القراءة دي، أو أرقام الطلب مش صح ليها.')}</p>`,
      buttons: [{ label: T('Close', 'اقفل'), value: true }]
    });
  }
  V.about = function (root) {
    const set = SAD.db.settings; const demoTests = SAD.session && SAD.session.kind === 'sim' && (SAD.SIM_TESTS || []).length > 0;
    const lic0 = SAD.license.current();
    root.innerHTML = `<h1>${T('Settings and help', 'الإعدادات والمساعدة')}</h1>
    <section class="card"><p><b>${lic0.active ? T('License: activated', 'الترخيص: مفعّل') : T('Not activated', 'مش مفعّل')}</b>${lic0.active ? (lic0.expires ? ' · ' + T('expires ', 'ينتهي ') + SAD.fmtDate(lic0.expires) : ' · ' + T('no expiry', 'بلا انتهاء')) : ''}</p>
      ${lic0.active ? `<p class="muted small"><a href="#/license">${T('Remove the license from this device', 'إزالة الترخيص من الجهاز')}</a></p>` : `<a class="btn sm primary" href="#/start">${T('Activate', 'فعّل')}</a>`}
      <p class="muted small" id="buildver">${T('Version', 'الإصدار')} <bdi dir="ltr">${esc(SAD.build || '-')}</bdi></p></section>
    <section class="card"><h3>${T('Workshop details (printed on reports)', 'بيانات الورشة (تُطبع في التقارير)')}</h3>
      <div class="wsav">${SAD.shopAvatar('sav')}<label class="btn sm">${T('Pick a logo', 'اختار لوجو')}<input type="file" id="setlogo" accept="image/*" hidden></label><button type="button" class="btn sm danger" id="setlogo-clr">${T('Remove the logo', 'امسح اللوجو')}</button></div>
      <form id="setf" class="row wrap"><label>${T('Workshop', 'الورشة')}<input name="workshop" value="${esc(set.workshop)}"></label><label>${T('Technician (used in the audit log)', 'الفني (يظهر في سجل العمليات)')}<input name="technician" value="${esc(set.technician)}"></label><label>${T('Phone', 'الهاتف')}<input name="phone" value="${esc(set.phone)}"></label><label>${T('Address (printed on reports)', 'العنوان (يُطبع في التقارير)')}<input name="address" value="${esc(set.address || '')}"></label><button class="btn primary">${T('Save', 'حفظ')}</button></form>
      <p class="muted small">${T('The logo is shrunk to a small avatar and kept on this phone only.', 'اللوجو بيتصغّر عشان يبقى صغير، وبيتحفظ على الموبايل ده بس.')}</p></section>
    <section class="card ${set.writeEnabled ? 'warn' : ''}"><h3>${T('Safety: allowing changes', 'الأمان: السماح بالتغيير')}</h3><p>${T('The app only reads by default. To clear codes or run tests, turn this switch on: each action is confirmed on its own, the car must be stationary, and everything is recorded.', 'التطبيق بيقرأ بس في الأصل. لو عايز تمسح أكواد أو تشغّل اختبارات، فعّل المفتاح ده: كل عملية بتتأكد لوحدها، والسيارة لازم تكون واقفة، وكل حاجة بتتسجل.')}</p>
      <label class="check"><input type="checkbox" id="wr" ${set.writeEnabled ? 'checked' : ''}> ${T('Allow clearing codes and running tests', 'السماح بمسح الأكواد وتشغيل الاختبارات')}</label></section>
    ${SAD.session ? `<section class="card"><h3>${T('Bidirectional tests', 'الاختبارات ثنائية الاتجاه')}</h3>${demoTests ? `<p class="muted">${T('These tests are demo only, and do not work with a real adapter.', 'الاختبارات دي تجريبية، ومش شغالة مع وصلة حقيقية.')}</p>${SAD.SIM_TESTS.map((t) => `<div class="mini row between wrap"><span><b>${esc(t.module)}</b> ${esc(SAD.L(t))}<br><small class="muted">${T('Conditions', 'الشروط')}: ${esc(SAD.L(t.cond))}</small></span><button class="btn sm" data-test="${t.id}">${T('Run…', 'تشغيل…')}</button></div>`).join('')}` : `<p class="note">${T('Not available with a real adapter. The app only reads and clears codes.', 'مش متاح مع وصلة حقيقية. التطبيق بيقرأ ويمسح الأكواد بس.')}</p>`}</section>` : ''}
    <section class="card" data-browser-only><h3>${T('Install on your phone', 'التثبيت على الموبايل')}</h3>${SAD.installEvt ? `<button class="btn primary" id="inst">${T('Install app', 'تثبيت التطبيق')}</button>` : ''}<ul><li><b>${T('Android','أندرويد')} (<bdi dir="ltr">Chrome</bdi>):</b> ${T('menu ⋮ → Install app / Add to Home screen.', 'القائمة ⋮ ← تثبيت التطبيق / إضافة إلى الشاشة الرئيسية.')}</li><li><b><bdi dir="ltr">iPhone / iPad</bdi> (<bdi dir="ltr">Safari</bdi>):</b> ${T('Share → Add to Home Screen. (Bluetooth connection is not available on iOS browsers; demo and records work.)', 'مشاركة ← إضافة إلى الشاشة الرئيسية. (اتصال البلوتوث غير متاح في متصفحات iOS؛ التجربة والسجلات تعمل.)')}</li><li><b>${T('Desktop', 'الكمبيوتر')} (<bdi dir="ltr">Chrome</bdi>/<bdi dir="ltr">Edge</bdi>):</b> ${T('the install button that appears in the browser.', 'زرار التثبيت اللي بيظهر في المتصفح.')}</li></ul><p class="muted">${T('Open the app the first time with the internet on. After that it works without internet.', 'افتح التطبيق أول مرة والنت شغال. بعدها هيشتغل بدون نت.')} <span id="swstate"></span></p></section>
    <section class="card"><h3>${T('What the app does and does not do', 'اللي التطبيق بيعمله واللي مش بيعمله')}</h3><p>${T('It reads faults, live data and reports. It does not program the car or change its settings.', 'التطبيق بيقرأ الأعطال والبيانات الحية ويعمل تقارير. مش بيعمل برمجة للعربية ولا بيغيّر إعداداتها.')}</p></section>
    <section class="card"><h3>${T('The apprentice', 'صبي الورشة')}</h3><label class="check"><input type="checkbox" id="mascotsw" ${set.mascot === 'off' ? '' : 'checked'}> ${T('Show the mascot on the welcome and help screens', 'إظهار الشخصية في شاشات الترحيب والمساعدة')}</label><p class="muted small">${T('It never appears on readings, reports or printouts, and it stops moving on its own if the phone is set to reduce motion.', 'مش بتظهر في القراءات ولا التقارير ولا الطباعة، وبتبطّل حركتها لوحدها لو الموبايل على تقليل الحركة، وبتجمّد خالص لما تشغّل وضع الهدوء.')}</p></section>
    <section class="card"><h3>${T('Sound and touch', 'الصوت واللمس')}</h3>
      <label class="check"><input type="checkbox" id="quietsw" ${SAD.quietOn() ? 'checked' : ''}> <b>${T('Quiet mode: no tone, no shake, nothing moves', 'وضع الهدوء: مفيش صوت ولا اهتزاز ولا حركة')}</b></label>
      <p class="muted small">${T('Quiet mode switches the two below off and freezes the apprentice. The app works the same.', 'وضع الهدوء بيلغي الاتنين اللي تحت ويجمّد صبي الورشة. التطبيق شغال زي ما هو.')}</p>
      <label class="check"><input type="checkbox" id="hapticsw" ${SAD.hapticOn() ? 'checked' : ''}> ${T('A short shake on any alert', 'هزّة قصيرة عند أي تنبيه')}</label>
      <label class="check"><input type="checkbox" id="soundsw" ${SAD.soundOn() ? 'checked' : ''}> ${T('A short tone on any alert', 'نغمة قصيرة عند أي تنبيه')}</label>
      <p class="muted small">${T('Both are made by the phone itself: no sound files, nothing downloaded, and nothing that needs a connection.', 'الاتنين الموبايل بيعملهم بنفسه: مفيش ملفات صوت، ومفيش أي حاجة بتتحمل، ومفيش حاجة محتاجة اتصال.')}</p></section>
    <section class="card" data-browser-only><h3>${T('Speech inside the app (offline)', 'الصوت جوه التطبيق (أوفلاين)')}</h3>
      <p class="muted">${T('The microphone understands Arabic with no internet once this is downloaded. It is one set of files kept on this phone, and an app update does not delete it.', 'المايك بيفهم العربي من غير نت بعد ما تنزّل ده. مجموعة ملفات بتتحفظ على التليفون، وتحديث التطبيق مش بيمسحها.')}</p>
      <label class="check"><input type="radio" name="asrmodel" value="tiny" ${(SAD.db.settings.asrModel === 'base') ? '' : 'checked'}> ${T('Tiny: the faster one', 'تيني: الأسرع')}</label>
      <label class="check"><input type="radio" name="asrmodel" value="base" ${(SAD.db.settings.asrModel === 'base') ? 'checked' : ''}> ${T('Base: a bit more accurate, a bigger download', 'بيز: أدق شوية وتحميل أكبر')}</label>
      <p class="muted small" id="asrstate"></p>
      <div class="row wrap"><button class="btn" id="asrdl" type="button"></button><button class="btn danger" id="asrclr" type="button">${T('Delete the speech files', 'امسح ملفات الصوت')}</button></div></section>
    <section class="card"><h3>${T('Custom readings (PID)', 'قراءات مخصصة (PID)')}</h3>
      <p class="muted small">${T('A reading your car has and the app does not know: you type the request bytes and a small formula, and it appears with the rest of the live readings, records and reports like any other. Mode 01 is the standard one; most manufacturer readings need mode 22 with the numbers from the car maker.', 'قراءة عربيتك فيها والتطبيق مش عارفها: بتكتب أرقام الطلب ومعادلة صغيرة، وبتظهر مع باقي القراءات الحية والتسجيلات والتقارير زي أي قراءة. مود 01 هو القياسي، وأغلب قراءات الشركات بتحتاج مود 22 بالأرقام من الشركة.')}</p>
      ${cpRows()}
      <button class="btn primary" id="cpadd">${T('Add a reading', 'ضيف قراءة')}</button></section>
    <section class="card"><h3>${T('The adapter', 'الوصلة')}</h3>
      ${sppPickHtml()}
      ${wifiPickHtml()}
      <label class="check"><input type="checkbox" id="slowsw" ${set.slowAdapter ? 'checked' : ''}> ${T('Slow adapter: turn the adapter’s own timing off', 'وصلة بطيئة: اقفل ضبط التوقيت في الوصلة')}</label>
      <p class="muted small">${T('Some cheap adapters freeze or drop out when the app polls fast. This makes the app ask at a fixed, slower pace. Turn it on only if the readings freeze or the connection keeps dropping.', 'في وصلات رخيصة بتعلّق أو بتفصل لما التطبيق يسأل بسرعة. الخيار ده بيخلي التطبيق يسأل بإيقاع ثابت وأبطأ. شغّله بس لو القراءات بتعلّق أو الاتصال بيقطع.')}</p></section>
    <section class="card"><h3>${T('Your data', 'بياناتك')}</h3><p class="muted">${T('Everything is stored on this phone. Save a backup from time to time.', 'كل حاجة متخزنة على الموبايل ده. اعمل نسخة احتياطية كل فترة.')}</p><div class="row wrap"><button class="btn" id="exp">${T('Save a backup', 'حفظ نسخة احتياطية')}</button><label class="btn">${T('Restore a backup', 'رجّع نسخة احتياطية')}<input type="file" id="imp" accept=".json" hidden></label><button class="btn danger" id="wipe">${T('Erase all data', 'مسح كل البيانات')}</button></div>
      <p><a class="btn" href="#/backup" id="bk-link">${T('Backup and transfer', 'النسخ الاحتياطي ونقل البيانات')}</a></p><p class="muted"><a href="privacy.html">${T('Privacy policy', 'سياسة الخصوصية')}</a></p></section>`;
    if (SAD.isNativeApp && SAD.isNativeApp()) {
      const only = root.querySelectorAll('[data-browser-only]');
      for (let i = 0; i < only.length; i++) only[i].remove();
      const note = document.createElement('section');
      note.className = 'card';
      note.innerHTML = '<h3>' + T('Speech in this version', 'الصوت في النسخة دي') + '</h3><p class="muted small">' +
        T('The offline speech model is not included in the installed app; it comes with the browser version. Typed questions work here exactly the same.',
          'موديل الصوت الأوفلاين مش مضمّن في التطبيق المثبت؛ بييجي مع نسخة المتصفح. الأسئلة المكتوبة شغالة هنا زي ما هي.') + '</p>';
      root.appendChild(note);
    }
    $('#setf', root).addEventListener('submit', (e) => { e.preventDefault(); if (!SAD.requireActive()) return; const f = new FormData(e.target); ['workshop', 'technician', 'phone', 'address'].forEach((k) => (set[k] = f.get(k))); SAD.save(); SAD.toast(T('Saved', 'تم الحفظ')); });
    const lg = $('#setlogo', root);
    if (lg) lg.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      SAD.readLogo(f, (data) => {
        if (!data) { SAD.toast(T('That image could not be used.', 'الصورة دي مش عارف أستخدمها.'), 'bad'); return; }
        set.logo = data; SAD.save(); SAD.toast(T('Saved', 'تم الحفظ')); SAD.render();
      });
    });
    const lgc = $('#setlogo-clr', root);
    if (lgc) lgc.addEventListener('click', () => { delete set.logo; SAD.save(); SAD.toast(T('Saved', 'تم الحفظ')); SAD.render(); });
    const msw = $('#mascotsw', root); if (msw) msw.addEventListener('change', (e) => { set.mascot = e.target.checked ? 'on' : 'off'; SAD.save(); SAD.render(); });
    const qsw = $('#quietsw', root); if (qsw) qsw.addEventListener('change', (e) => { SAD.setQuiet(e.target.checked); if (!e.target.checked) SAD.beep('ok'); SAD.render(); });
    const hsw = $('#hapticsw', root); if (hsw) hsw.addEventListener('change', (e) => { SAD.setHaptic(e.target.checked); if (e.target.checked) SAD.haptic('ok'); });
    const ssw = $('#soundsw', root); if (ssw) ssw.addEventListener('change', (e) => { SAD.setSound(e.target.checked); if (e.target.checked) SAD.beep('ok'); });
    /* speech model: which one, and whether it is already on this phone */
    const VL = SAD.voiceLocal;
    const asrState = $('#asrstate', root), asrDl = $('#asrdl', root), asrClr = $('#asrclr', root);
    const asrName = () => (VL && VL.model() === 'base' ? T('Base', 'بيز') : T('Tiny', 'تيني'));
    async function asrPaint() {
      if (!VL) { if (asrState) asrState.textContent = T('Speech is not available in this build.', 'الصوت مش متاح في النسخة دي.'); return; }
      const mb = VL.mb();
      const ok = await VL.ready();
      if (asrState) asrState.textContent = ok
        ? T('Ready on this phone: ' + asrName() + ', and it works with no internet.', 'جاهز على التليفون: ' + asrName() + '، وشغال من غير نت.')
        : T('Not on this phone yet: ' + asrName() + ', ' + mb + ' MB, downloaded once.', 'مش على التليفون لسه: ' + asrName() + '، ' + SAD.arNum(mb) + ' ميجا، تتحمّل مرة واحدة.');
      if (asrDl) { asrDl.hidden = !!ok; asrDl.textContent = T('Download (' + mb + ' MB)', 'نزّل (' + SAD.arNum(mb) + ' ميجا)'); }
    }
    SAD.$$('[name=asrmodel]', root).forEach((r) => r.addEventListener('change', async (e) => {
      if (!VL || !e.target.checked) return;
      VL.setModel(e.target.value);
      await asrPaint();
    }));
    if (asrDl) asrDl.onclick = async () => {
      if (!VL) return;
      if (!navigator.onLine) { SAD.toast(T('The download needs internet once.', 'التحميل محتاج نت مرة واحدة.'), 'bad'); return; }
      asrDl.disabled = true;
      const mb = VL.mb();
      try {
        await VL.download((done, total) => {
          const pct = Math.min(100, Math.round((done / total) * 100));
          if (asrState) asrState.textContent = T('Downloading… ' + pct + '% of ' + mb + ' MB', 'بيتحمّل… ' + SAD.arNum(pct) + '٪ من ' + SAD.arNum(mb) + ' ميجا');
        });
        SAD.toast(T('The speech files are on this phone.', 'ملفات الصوت بقت على التليفون.'));
      } catch (e) {
        SAD.toast(T('The download did not finish. Try again on a better connection.', 'التحميل مكملش. جرّب تاني على نت أحسن.'), 'bad');
      }
      asrDl.disabled = false;
      await asrPaint();
    };
    if (asrClr) asrClr.onclick = async () => {
      if (!VL) return;
      const ok = await SAD.modal({ title: T('Delete the speech files?', 'مسح ملفات الصوت؟'), html: `<p>${T('The mic then needs the download again before it works offline. Everything else stays.', 'المايك هيحتاج التحميل تاني قبل ما يشتغل أوفلاين. الباقي كله بيفضل زي ما هو.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Delete', 'امسح'), value: true, danger: true }] });
      if (!ok) return;
      await VL.clear();
      SAD.toast(T('Deleted', 'اتمسحت'));
      await asrPaint();
    };
    asrPaint();
    /* custom readings */
    const cpa = $('#cpadd', root); if (cpa) cpa.addEventListener('click', () => pidForm(null));
    SAD.$$('[data-cpedit]', root).forEach((b) => b.addEventListener('click', () => { const d = (SAD.customPids.list() || []).find((x) => x.id === b.dataset.cpedit); if (d) pidForm(d); }));
    SAD.$$('[data-cpdel]', root).forEach((b) => b.addEventListener('click', async () => {
      const d = (SAD.customPids.list() || []).find((x) => x.id === b.dataset.cpdel);
      const ok = await SAD.modal({ title: T('Delete this reading?', 'مسح القراءة دي؟'), html: `<p>${T('Only the definition goes. Nothing already recorded is touched.', 'التعريف بس هو اللي بيتمسح. أي حاجة اتسجلت قبل كده مش بتتغير.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Delete', 'امسح'), value: true, danger: true }] });
      if (!ok) return; SAD.customPids.remove(b.dataset.cpdel); SAD.save(); SAD.render();
    }));
    SAD.$$('[data-cptest]', root).forEach((b) => b.addEventListener('click', () => testPid(b.dataset.cptest)));
    /* the adapter: which paired device, and the slow-adapter switch */
    const sp = $('#spppick', root);
    if (sp) sp.addEventListener('click', async () => {
      const cap = window.Capacitor; const pl = cap && cap.Plugins && cap.Plugins.BluetoothSpp;
      const ask = pl && pl.listDevices ? () => pl.listDevices() : (cap && cap.nativePromise ? () => cap.nativePromise('BluetoothSpp', 'listDevices', {}) : null);
      if (!ask) { SAD.toast(T('This version cannot list the phone’s Bluetooth devices.', 'النسخة دي مش بتعرف تسرد أجهزة البلوتوث.'), 'bad'); return; }
      let r = null; try { r = await ask(); } catch (e) { SAD.toast(T('Bluetooth refused: ' + (e && e.message ? e.message : 'not allowed'), 'البلوتوث رفض: ' + (e && e.message ? e.message : 'مش مسموح')), 'bad'); return; }
      const devs = (r && r.devices) || [];
      if (!devs.length) { SAD.toast(T('No paired device. Pair the adapter in the phone’s Bluetooth settings first.', 'مفيش جهاز مقترن. اقترن بالوصلة من إعدادات البلوتوث الأول.'), 'bad'); return; }
      const list = devs.map((d) => `<button class="btn sm" data-spdev="${esc(d.address)}" data-spname="${esc(d.name || d.address)}" style="display:block;width:100%;text-align:start;margin:4px 0">${esc(d.name || d.address)} <small class="muted" dir="ltr">${esc(d.address)}</small></button>`).join('');
      SAD.modal({ title: T('Choose the adapter', 'اختار الوصلة'), html: `<p class="muted small">${T('The devices the phone is already paired with.', 'الأجهزة اللي التليفون مقترن بيها بالفعل.')}</p>${list}`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }] });
      setTimeout(() => {
        SAD.$$('[data-spdev]').forEach((b) => b.addEventListener('click', () => {
          set.sppAddress = b.dataset.spdev; set.sppName = b.dataset.spname; SAD.save();
          SAD.toast(T('The app will use this adapter.', 'التطبيق هيستخدم الوصلة دي.')); SAD.render();
        }));
      }, 30);
    });
    /* the Wi-Fi address: saved as it is typed, and the finder says which address it is trying while
       it tries, because a button that sits there doing nothing gets pressed four times */
    const wh = $('#wifi-host', root), wp = $('#wifi-port', root);
    const saveWifi = () => {
      const host = wh && wh.value.trim() ? wh.value.trim() : '192.168.0.10';
      const port = wp && Number(wp.value) ? Math.floor(Number(wp.value)) : 35000;
      set.wifiHost = host; set.wifiPort = port; SAD.save();
    };
    if (wh) wh.addEventListener('change', saveWifi);
    if (wp) wp.addEventListener('change', saveWifi);
    const wf = $('#wififind', root);
    if (wf) wf.addEventListener('click', async () => {
      const msg = $('#wifimsg', root);
      const cap = window.Capacitor;
      const pl = cap && cap.Plugins && cap.Plugins.WifiElm327;
      if (!pl) { if (msg) msg.textContent = T('Finding the adapter works in the installed app only.', 'البحث عن الوصلة شغال في التطبيق بس.'); return; }
      wf.disabled = true;
      try {
        for (const host of WIFI_TRIES) {
          if (msg) msg.textContent = T('Trying ' + host + ' ...', 'بجرّب ' + host + ' ...');
          try {
            const r = await pl.connect({ host: host, port: 35000 });
            try { await pl.disconnect(); } catch (e) { /* silent: we only wanted to know it answers */ }
            const found = (r && r.host) || host;
            set.wifiHost = found; set.wifiPort = (r && r.port) || 35000; SAD.save();
            if (wh) wh.value = found;
            if (wp) wp.value = String(set.wifiPort);
            /* the line above the fields says what the app will use, so it has to change with them */
            const cur = $('#wificur', root);
            if (cur) cur.innerHTML = '<bdi dir="ltr">' + esc(found) + ':' + esc(String(set.wifiPort)) + '</bdi>';
            if (msg) msg.textContent = T('This one answered: ' + found + ':' + set.wifiPort + '. It is saved.', 'الوصلة دي هي اللي ردّت: ' + found + ':' + set.wifiPort + '. اتحفظت.');
            return;
          } catch (e) { /* the next address */ }
        }
        if (msg) msg.textContent = T('None of the usual addresses answered. Check that the phone is joined to the adapter\'s Wi-Fi, then type the address from the adapter\'s own label.', 'مفيش عنوان من العناوين المعتادة ردّ. اتأكد إن التليفون داخل على شبكة الوصلة، وبعدين اكتب العنوان اللي على الوصلة نفسها.');
      } finally { wf.disabled = false; }
    });
    const spc = $('#sppclr', root);
    if (spc) spc.addEventListener('click', () => { delete set.sppAddress; delete set.sppName; SAD.save(); SAD.toast(T('Back to choosing automatically', 'رجع للاختيار التلقائي')); SAD.render(); });
    const sl = $('#slowsw', root);
    if (sl) sl.addEventListener('change', (e) => { set.slowAdapter = !!e.target.checked; SAD.save(); SAD.toast(e.target.checked ? T('Slow adapter mode is on.', 'وضع الوصلة البطيئة شغال.') : T('Slow adapter mode is off.', 'وضع الوصلة البطيئة مقفول.')); });
    $('#wr', root).addEventListener('change', async (e) => { if (e.target.checked) { const ok = await SAD.modal({ title: T('Enable write actions?', 'تفعيل أوامر الكتابة؟'), html: `<p>${T('You can then clear codes and run tests, each with its own confirmation. Everything is logged.', 'بعدها يمكنك مسح الأكواد وتشغيل الاختبارات، كلٌّ منها بتأكيد مستقل. وكل شيء يُسجَّل.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Enable', 'تفعيل'), value: true, danger: true }] }); if (!ok) { e.target.checked = false; return; } } set.writeEnabled = e.target.checked; SAD.audit({ action: 'Write actions ' + (set.writeEnabled ? 'enabled' : 'disabled'), module: 'app', vehicle: null }); SAD.save(); SAD.render(); });
    SAD.$$('[data-test]', root).forEach((b) => b.addEventListener('click', async () => {
      if (!SAD.license.can('bidir')) { SAD.toast(T('Bidirectional tests need a Pro license.', 'الاختبارات ثنائية الاتجاه تحتاج ترخيص Pro.'), 'bad'); return; }
      const t = SAD.SIM_TESTS.find((x) => x.id === b.dataset.test);
      if (!(await SAD.confirmWrite({ title: T('Run test: ', 'تشغيل اختبار: ') + SAD.L(t), bodyHtml: `<p>${esc(SAD.L(t.cond))}</p>` }))) return;
      const r = await SAD.session.runTest(t.id); SAD.audit({ action: 'Bidirectional test: ' + t.en, module: t.module, oldValue: 'off', newValue: 'commanded (simulated)', result: r.ok ? 'ok' : 'fail' }); SAD.toast(T('Test executed (simulated)', 'تم تنفيذ الاختبار (محاكاة)'));
    }));
    const inst = $('#inst', root); if (inst) inst.onclick = () => SAD.installEvt.prompt();
    /* backup: one file with everything, stamped so the user can tell two files apart */
    const dbCounts = (d) => ({ cars: (d.vehicles || []).length, scans: (d.scans || []).length, repairs: (d.repairs || []).length });
    $('#exp', root).onclick = () => {
      const payload = { app: 'smart-auto-doctor', v: 1, exportedAt: Date.now(), data: SAD.db };
      SAD.download('smart-auto-doctor-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(payload), 'application/json');
      SAD.toast(T('The backup is in your downloads', 'النسخة الاحتياطية اتحفظت في التنزيلات'));
    };
    /* restore: say what the file holds and what it will replace, then replace (not merge) */
    $('#imp', root).onchange = (e) => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      f.text().then(async (tx) => {
        let raw = null; try { raw = JSON.parse(tx); } catch (er) { raw = null; }
        const d = raw && raw.data && Array.isArray(raw.data.vehicles) ? raw.data : (raw && Array.isArray(raw.vehicles) ? raw : null);
        if (!d) { SAD.toast(T('This file is not a valid backup', 'الملف ده مش نسخة احتياطية صحيحة'), 'bad'); return; }
        const c = dbCounts(d), now = dbCounts(SAD.db);
        const when = raw && raw.exportedAt ? T(' It was saved on ', ' محفوظة يوم ') + SAD.fmtDate(raw.exportedAt) + '.' : '';
        const ok = await SAD.modal({
          title: T('Restore this backup?', 'استرجاع النسخة دي؟'),
          html: `<p>${T('The file has ', 'الملف فيه ') + c.cars + T(' car(s), ', ' عربية و') + c.scans + T(' scan(s) and ', ' فحص و') + c.repairs + T(' repair(s).', ' إصلاح.')}${when}</p>
            <p class="note warn">${T('Everything on this phone now is replaced: ', 'كل اللي على الموبايل دلوقتي هيتشال ويتحل محله: ') + now.cars + T(' car(s), ', ' عربية و') + now.scans + T(' scan(s) and ', ' فحص و') + now.repairs + T(' repair(s). Save a backup of the current state first if you may need it.', ' إصلاح. احفظ نسخة من الحالة الحالية الأول لو ممكن تحتاجها.')}</p>`,
          buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Restore', 'استرجع'), value: true, primary: true }]
        });
        if (!ok) return;
        const keepLicense = SAD.db.license;
        SAD.db = Object.assign({}, SAD.db, d, { license: d.license || keepLicense });
        if (!SAD.db.maint) SAD.db.maint = {};
        if (!SAD.db.prebuy) SAD.db.prebuy = {};
        SAD.save(); SAD.render();
        SAD.toast(T('Restored: ', 'اترجعت: ') + c.cars + T(' car(s) and ', ' عربية و') + c.scans + T(' scan(s)', ' فحص'));
      });
    };
    $('#wipe', root).onclick = async () => { if (await SAD.modal({ title: T('Erase all data?', 'مسح كل البيانات؟'), html: `<p>${T('Vehicles, scans, repairs, recordings, audit log and license are deleted from this device. Cannot be undone.', 'السيارات والفحوصات والإصلاحات والتسجيلات وسجل العمليات والترخيص ستُحذف من هذا الجهاز. لا يمكن التراجع.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Erase', 'مسح'), value: true, danger: true }] })) { await SAD.disconnect(true); SAD.resetAll(); SAD.render(); } };
    if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then((r) => { const el = $('#swstate', root); if (el) el.textContent = r && r.active ? '✔ ' + T('Ready to work without internet', 'جاهز للعمل بدون نت') : T('Not ready to work without internet yet', 'لسه مش جاهز للعمل بدون نت'); });
  };
})();
