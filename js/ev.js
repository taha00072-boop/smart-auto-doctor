/* EV section: every electric model sold in Egypt, the EV fault library, the 12 V battery reading,
   and the safety steps. Honest boundaries: the traction pack's health is NOT readable over generic
   OBD-II, so this app never shows a state-of-health number. The 12 V battery IS readable (PID 42). */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  /* ---- the 12 V battery: the one battery every car reports on the socket ---- */
  SAD.batt12 = function () {
    const raw = (SAD.live && SAD.live.last) ? SAD.live.last['42'] : null;
    const v = (raw == null || raw === '') ? null : Number(raw);
    if (v == null || isNaN(v)) {
      return { v: null, cls: 'muted', line: T('Connect the adapter: the voltage appears here.', 'وصّل الوصلة والجهد هيظهر هنا.'),
        sub: T('A weak 12 V battery is behind most strange electrical faults.', 'بطارية ١٢ فولت ضعيفة وراء أغلب الأعطال الكهربائية الغريبة.') };
    }
    const n = v.toFixed(2) + ' V';
    if (v >= 13.2 && v <= 14.9) return { v, cls: 'good', line: T('Charging: ' + n + '. The charging system is working.', 'الشحن شغال: ' + n + '. منظومة الشحن تمام.') };
    if (v > 14.9) return { v, cls: 'warn', line: T('Charging high: ' + n + '. Have the charging system checked.', 'الشحن عالي: ' + n + '. افحص منظومة الشحن.') };
    if (v >= 12.6) return { v, cls: 'good', line: T('At rest: ' + n + '. The battery is full.', 'واقفة على ' + n + '. البطارية مليانة.') };
    if (v >= 12.2) return { v, cls: 'warn', line: T('At rest: ' + n + '. About half full. Watch it.', 'واقفة على ' + n + '. نص تقريبًا. راقبها.') };
    return { v, cls: 'bad', line: T('The battery is weak: ' + n + '. Replace it.', 'البطارية ضعيفة: ' + n + '. غيّرها.') };
  };
  SAD.batt12HTML = function () {
    const b = SAD.batt12();
    return `<section class="card batt12" id="batt12"><div class="row between wrap"><h3>${T('12 V battery', 'بطارية ١٢ فولت')}</h3>
      <span class="chip ${b.cls}">${b.v == null ? T('not read', 'مش مقروءة') : '<bdi dir="ltr">' + b.v.toFixed(2) + ' V</bdi>'}</span></div>
      <p style="margin:.2rem 0 0"><b>${esc(b.line)}</b></p>
      <p class="muted small" style="margin:.25rem 0 0">${esc(b.sub)}</p>
      <div class="row wrap noprint" style="margin-top:.5rem"><a class="btn sm" href="#/battery">${T('Full test: rest, cranking, charging', 'اختبار كامل: سكون ودوارة وشحن')}</a></div></section>`;
  };

  /* ---- the section ---- */
  const SEV = (n) => `<span class="chip ${n >= 3 ? 'bad' : n === 2 ? 'warn' : ''}">${n >= 3 ? T('stop and check', 'قف وافحص') : n === 2 ? T('check soon', 'افحص قريب') : T('watch', 'راقب')}</span>`;

  V.ev = function (root) {
    const active = SAD.isActive ? SAD.isActive() : true;
    const cars = (SAD.COMPAT && SAD.COMPAT.evList) ? SAD.COMPAT.evList() : [];
    const makes = Array.from(new Set(cars.map((c) => c.make)));
    const codes = (SAD.evCodes ? SAD.evCodes() : []);
    const names = cars.map((c) => `<span class="chip"><bdi dir="ltr">${esc(c.make)}</bdi> <bdi dir="ltr">${esc(c.model)}</bdi></span>`).join('');

    const head = `<h1>${T('Electric cars', 'عربيات الكهربا')}</h1>
      <section class="card"><p style="margin:0"><b>${T('Everything electric in one place', 'كل حاجة كهربا في مكان واحد')}</b></p>
      <p class="muted small" style="margin:.35rem 0 0">${T('The electric models sold in Egypt, the meaning of their fault codes, the 12 V battery reading, and the safety steps. Petrol and diesel cars stay in the main list.',
        'عربيات الكهربا اللي بتتباع في مصر، ومعنى أكواد أعطالها، وقراية بطارية ١٢ فولت، وخطوات الأمان. عربيات البنزين والديزل مكانها القائمة الرئيسية.')}</p></section>`;

    if (!active) {
      /* a visitor sees that the section exists and which cars are in it, and nothing else */
      root.innerHTML = head + `<section class="card"><h3>${T('The cars in this section', 'العربيات اللي في القسم ده')}</h3>
        <div class="chips" style="margin-top:.4rem">${names}</div></section>
        <section class="card"><h3>${T('What is inside', 'اللي جوه القسم')}</h3>
        <p class="muted small">${T('The electric models with their honest status, an EV fault library (battery, charging, isolation, cooling), the 12 V battery reading and the safety steps.',
          'عربيات الكهربا وحالة كل واحدة بصراحة، ومكتبة أعطال كهربا (بطارية، شحن، عزل، تبريد)، وقراية بطارية ١٢ فولت، وخطوات الأمان.')}</p>
        <div class="row wrap"><a class="btn primary" href="#/start">${T('Ask for an activation code', 'اطلب كود تفعيل')}</a><a class="btn" href="#/home" data-lock-home>${T('Back to home', 'رجوع للرئيسية')}</a></div></section>`;
      if (SAD.isolateLatin) SAD.isolateLatin(root);
      document.body.classList.add('route-ev');
      return;
    }
    document.body.classList.remove('route-ev');

    const carCard = (c) => {
      const f = SAD.compatEffective(c);
      const st = (s) => `<span class="st ${s}">${{ tested: T('tested', 'مُختبر'), documented: T('documented', 'موثّق'), unverified: T('unverified', 'غير مؤكد') }[s] || s}</span>`;
      const FN = { vin: 'VIN', dtc: T('Codes', 'الأكواد'), live: T('Live data', 'بيانات حية'), clear: T('Clear', 'مسح'), oemModules: T('ABS/SRS/BCM…', 'ABS/SRS/BCM…'), bidir: T('Bidirectional', 'ثنائي الاتجاه'), coding: T('Coding', 'برمجة'), hv: T('High voltage', 'جهد عالي') };
      return `<details class="card compat"><summary><b><bdi dir="ltr">${esc(c.make)}</bdi> <bdi dir="ltr">${esc(c.model)}</bdi></b> <small>${SAD.compatHasYears(c) ? c.from + '–' + c.to : T('year not stated', 'السنة غير محددة')}</small> <span class="chip">${c.kind === 'ev' ? T('electric', 'كهربا') : T('plug-in hybrid / range extender', 'هجين قابل للشحن / ممدد المدى')}</span></summary>
        <dl class="kv"><dt>${T('Battery', 'البطارية')}</dt><dd>${c.kind === 'ev' ? T('traction battery, size not stated', 'بطارية جر، السعة غير مذكورة') : T('petrol engine + electric motor', 'محرك بنزين + موتور كهربا')}</dd>
        <dt>${T('Protocol', 'البروتوكول')}</dt><dd>${SAD.carsProto ? SAD.carsProto(c) : esc(c.protocol)}</dd></dl>
        <div class="chips">${SAD.COMPAT.FUNCS.filter((k) => k !== 'oemModules').map((k) => (f[k] === 'n/a' ? '' : `<span class="chip">${FN[k]}: ${st(f[k])}</span>`)).join('')}</div>
      <p class="muted small">${T('ABS / airbag / body computer: needs the maker\'s protocol and a workshop tool. A standard adapter, and this app, cannot reach them on this car or any car.', 'الفرامل / الوسادة الهوائية / كمبيوتر الجسم: محتاجين بروتوكول الشركة وأداة ورشة. الوصلة العادية، والتطبيق ده، مش بيوصلوهم على العربية دي ولا على أي عربية.')}</p>
        ${c.note ? `<p class="note">${esc(SAD.carsNote ? SAD.carsNote(c) : c.note)}</p>` : ''}</details>`;
    };

    const codeCard = (d) => {
      const cs = (d.causes || []).map(([cid, w]) => SAD.CAUSES[cid]).filter(Boolean);
      return `<details class="card dtc sv${d.sev}"><summary><b class="code" dir="ltr">${esc(d.code)}</b> <b>${esc(SAD.L(d))}</b> ${SEV(d.sev)}</summary>
        <p class="muted small" style="margin:.3rem 0 .5rem">${esc(SAD.L(d.desc) || '')}</p>
        ${cs.length ? cs.map((x, n) => `<div class="acard"><p style="margin:0 0 .2rem"><b>${n + 1}. ${esc(SAD.L(x))}</b></p>
          <p class="muted small" style="margin:0"><b>${T('How to check:', 'إزاي تتأكد:')}</b> ${esc(SAD.L(x.test))}</p>
          <p class="muted small" style="margin:.2rem 0 0"><b>${T('If it is the cause:', 'لو ده السبب:')}</b> ${esc(SAD.L(x.fix))}</p></div>`).join('')
          : `<p class="muted small">${T('No causes in the library for this code yet.', 'المكتبة لسه مفيهاش أسباب للكود ده.')}</p>`}
        <p class="muted small">${T('Standard SAE meaning. A maker may use the same number for something narrower: confirm in the maker data before replacing a part.',
          'المعنى من المعيار العام. الصانع ممكن يستخدم نفس الرقم لمعنى أضيق: اتأكد من بيانات الصانع قبل ما تغيّر أي قطعة.')}</p></details>`;
    };

    root.innerHTML = head + SAD.batt12HTML() + `
      <section class="card"><h3>${T('The traction battery', 'بطارية الجر')}</h3>
        <p class="muted small" style="margin:.2rem 0 0">${T('State of health, cell balance and remaining life are the maker\u2019s data, not something a generic OBD-II adapter can read. This app does not show a health percentage for the traction pack, because it would be a guess. Your dealer reads it with their own equipment.',
          'صحة البطارية وتوازن الخلايا والعمر المتبقي بيانات الصانع، مش حاجة وصلة OBD عامة تقراها. التطبيق مش بيعرض نسبة صحة لبطارية الجر لأنها هتبقى تخمين. الوكيل بيقراها بأجهزته.')}</p></section>

      <section class="card"><h3>${T('What the app reads on an electric car', 'التطبيق بيقرا إيه في عربية كهربا')}</h3>
        <ul class="plain"><li>${T('Fault codes the car exposes on the socket: network (U), body (B) and chassis (C) codes are common on electric cars.', 'الأكواد اللي العربية بتطلعها على الوصلة: أكواد الشبكة (U) والهيكل (B) والشاسيه (C) شائعة في الكهربا.')}</li>
        <li>${T('The meaning of each code, how serious it is, and what to check.', 'معنى كل كود وخطورته واللي لازم تفحصه.')}</li>
        <li>${T('The 12 V battery voltage, and whether it needs replacing.', 'جهد بطارية ١٢ فولت، وهل محتاجة تغيير.')}</li>
        <li>${T('Car records, documents, reports and service history.', 'سجلات العربية والأوراق والتقارير وسجل الصيانة.')}</li></ul></section>

      <section class="card"><h3>${T('Safety first: three situations', 'الأمان الأول: تلات مواقف')}</h3>
        <details><summary><b>${T('The battery is hot, or there is a burning smell', 'البطارية سخنة أو فيه ريحة شياط')}</b></summary>
          <ol class="steps"><li>${T('Stop in the open, away from buildings and other cars.', 'قف في مكان مفتوح بعيد عن المباني والعربيات.')}</li>
          <li>${T('Switch off, get everyone out and stay upwind.', 'اطفي، نزّل كل اللي معاك، وخليك في اتجاه الهوا.')}</li>
          <li>${T('Do not open the bonnet and do not try to put out a battery fire with water.', 'متفتحش الكابوت ومتحاولش تطفّي حريق بطارية بماية.')}</li>
          <li>${T('Call the fire service and tell them it is an electric car.', 'اتصل بالمطافي وقولهم إنها عربية كهربا.')}</li></ol></details>
        <details><summary><b>${T('The car stops and will not move', 'العربية وقفت ومش بتمشي')}</b></summary>
          <ol class="steps"><li>${T('Shift to park, switch on the hazard lights.', 'حط الفتيس على P وشغّل الإنذار.')}</li>
          <li>${T('If it is safe, get out and stand away from the traffic lane.', 'لو آمن، انزل وقف بعيد عن حارة السير.')}</li>
          <li>${T('Do not work under the car and do not touch the orange cables.', 'متدخلش تحت العربية ومتلمسش الكابلات البرتقالي.')}</li>
          <li>${T('Call roadside assistance that handles electric cars.', 'اتصل بخدمة إنقاذ بتتعامل مع عربيات الكهربا.')}</li></ol></details>
        <details><summary><b>${T('An isolation or high-voltage warning appears', 'ظهر تحذير عزل أو جهد عالي')}</b></summary>
          <ol class="steps"><li>${T('Stop safely and switch off. Do not charge the car.', 'قف بأمان واطفي. متشحنش العربية.')}</li>
          <li>${T('Do not touch orange cables or any part that carries the high-voltage label.', 'متلمسش الكابلات البرتقالي ولا أي جزء عليه علامة جهد عالي.')}</li>
          <li>${T('Have the car moved to a qualified workshop, not a normal garage.', 'خلّي العربية تروح ورشة مؤهلة، مش ورشة عادية.')}</li></ol></details></section>

      <section class="card"><h3>${T('Electric cars sold in Egypt (' + cars.length + ')', 'عربيات الكهربا اللي بتتباع في مصر (' + cars.length + ')')}</h3>
        <p class="muted small">${T('Same honesty as the main list: no entry is marked tested. "documented" means a public standard covers it, "unverified" means there is no evidence either way yet.',
          'نفس الأمانة زي القائمة الرئيسية: مفيش موديل متعلم «مُختبر». «موثّق» يعني معيار عام بيغطيه، و«غير مؤكد» يعني مفيش دليل لحد الآن.')}</p>
        <div class="chips" style="margin:.3rem 0 .6rem">${makes.map((m) => `<span class="chip"><bdi dir="ltr">${esc(m)}</bdi></span>`).join('')}</div>
        ${cars.map(carCard).join('')}</section>

      <section class="card"><h3>${T('EV fault library (' + codes.length + ')', 'مكتبة أعطال الكهربا (' + codes.length + ')')}</h3>
        <p class="muted small">${T('Battery, charging, isolation, cooling and motor electronics. These are the standard hybrid/EV range (P0Axx, P0Cxx) plus the two network codes that matter on an electric car.',
          'بطارية وشحن وعزل وتبريد وإلكترونيات الموتور. دي أكواد نطاق الهجين/الكهربا القياسية (P0Axx وP0Cxx) وكمان كودين شبكة مهمين في الكهربا.')}</p>
        ${codes.map(codeCard).join('')}</section>

      <section class="card"><h3>${T('Your car is not in the list?', 'عربيتك مش في القائمة؟')}</h3>
        <p class="muted small">${T('Add it yourself: make, model and year. It works with the scanner, live data, records and reports like any other car.',
          'ضيّفها بنفسك: الماركة والموديل والسنة. بتشتغل مع الماسح والبيانات الحية والسجلات والتقارير زي أي عربية.')}</p>
        <div class="row wrap"><button class="btn primary" id="ev-add">${T('Add my car', 'ضيّف عربيتي')}</button></div></section>`;
    if (SAD.isolateLatin) SAD.isolateLatin(root);
    const add = $('#ev-add', root);
    if (add) add.addEventListener('click', () => { if (SAD.addVehicleDialog) SAD.addVehicleDialog(); else if (SAD.nav) SAD.nav('#/records'); else location.hash = '#/records'; });
  };

  if (SAD.addTile) SAD.addTile('ev', 'battery', 'Electric cars', 'عربيات الكهربا', 'EV models, EV faults, 12 V battery', 'موديلات الكهربا وأعطالها وبطارية ١٢ فولت', 2);
})();
