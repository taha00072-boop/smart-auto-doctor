/* Views part 1: home, connect, diagnose, analysis, live. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const SEV = [['', ''], ['Info', 'معلومة'], ['Caution', 'تنبيه'], ['Warning', 'تحذير'], ['Critical', 'حرج']];
  const sevName = (n) => T(SEV[n][0], SEV[n][1]);
  SAD.tagConfirmedCode = () => `<span class="tag conf" title="${esc(T('This code was read from the vehicle. The code itself is a fact; its cause is not.', 'الكود قُرئ من السيارة. الكود نفسه حقيقة، لكن سببه ليس مؤكداً.'))}">✔ ${T('Code read from vehicle', 'كود مقروء من السيارة')}</span>`;
  SAD.tagProbable = (level, score) => `<span class="tag prob lvl-${level}" title="${esc(T('Probable diagnosis: a ranked hypothesis from rules, not a confirmed fault.', 'احتمال تشخيصي: فرضية مرتبة بالقواعد، وليست عطلاً مؤكداً.'))}">≈ ${T('Probable', 'احتمال')} · ${T({ high: 'strong', medium: 'medium', low: 'weak' }[level], { high: 'قوي', medium: 'متوسط', low: 'ضعيف' }[level])}${score != null ? ' ' + score + '%' : ''}</span>`;
  SAD.tagTestConfirmed = () => `<span class="tag conf">✔ ${T('Confirmed by verification test', 'مؤكد باختبار تحقق')}</span>`;
  SAD.tagSim = () => `<span class="tag sim">${T('SIMULATED', 'محاكاة')}</span>`;
  SAD.sevBadge = (n) => `<span class="sev s${n}">${sevName(n)}</span>`;
  const needVehicle = () => `<div class="card empty"><h3>${T('Not connected', 'غير متصل')}</h3><p>${T('Connect to a car or start the demo to use this screen.', 'اتصل بسيارة أو ابدأ وضع التجربة لاستخدام الشاشة.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'اذهب للاتصال')}</a></div>`;
  const pName = (id) => SAD.L(SAD.pidById(id));

  /* ---------------- HOME ---------------- */
  V.home = function (root) {
    const s = SAD.session, v = SAD.vehicle(), all = SAD.allDtcs();
    const sc = v ? SAD.lastScan(v.id) : null;
    root.innerHTML = `
    <section class="hero card"><div><h1>${T('<bdi dir="ltr">Smart Auto Doctor</bdi>', '<bdi dir="ltr">Smart Auto Doctor</bdi>')}</h1><p class="slogan">${T('Understand your car before you fix it', 'افهم سيارتك قبل أن تصلحها')}</p>
      <p class="muted">${T('Read fault codes, watch live data, get a ranked explanation, and keep a file for every car. Works offline, in Arabic and English.', 'اقرأ أكواد الأعطال، وراقب البيانات الحية، واحصل على شرح مرتب، واحتفظ بملف لكل سيارة. يعمل بدون إنترنت بالعربي والإنجليزي.')}</p>
      <div class="row"><a class="btn primary lg" href="#/connect">${s ? T('Open connection', 'فتح الاتصال') : T('Start demo / Connect', 'ابدأ التجربة أو اتصل')}</a>${s ? `<a class="btn lg" href="#/diagnose">${T('Diagnose', 'التشخيص')}</a>` : ''}</div></div>
      <svg class="hero-ic" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="r1"/><path d="M30 70 Q34 48 50 44 H72 Q88 48 92 70 V80 H30Z" class="r2"/><circle cx="46" cy="80" r="8" class="r3"/><circle cx="76" cy="80" r="8" class="r3"/><path d="M50 30 v10 M60 26 v14 M70 30 v10" class="r4"/></svg></section>
    ${s ? `<section class="card"><div class="row between"><div><h2>${esc(SAD.vehicleLabel(v))}</h2><p class="muted">${esc(s.label)}${s.simulated ? ' · ' : ''}${s.simulated ? SAD.tagSim() : ''}</p></div>
        <div class="stat-row"><div class="stat ${all.length ? 'bad' : 'good'}"><b>${all.length}</b><span>${T('fault codes', 'أكواد أعطال')}</span></div><div class="stat"><b>${SAD.n(SAD.live.last['05'], 0)}</b><span>${T('coolant °C', 'حرارة المياه')}</span></div><div class="stat"><b>${SAD.n(SAD.live.last['42'], 1)}</b><span>${T('volts', 'فولت')}</span></div></div></div>
        ${all.length ? `<ul class="plain">${all.slice(0, 4).map((d) => `<li><b class="code">${d.code}</b> ${SAD.sevBadge(SAD.dtcInfo(d.code).sev)} ${esc(SAD.L(SAD.dtcInfo(d.code)))}</li>`).join('')}</ul>` : `<p>${T('No fault codes reported.', 'لا توجد أكواد أعطال.')}</p>`}</section>` : ''}
    <section class="grid3">${[['diagnose', '✚', 'Diagnose', 'التشخيص', 'Codes, causes, tests, repair steps', 'الأكواد والأسباب والاختبارات وخطوات الإصلاح'], ['live', '∿', 'Live data', 'البيانات الحية', 'Gauges, charts, recording', 'عدادات ورسوم وتسجيل'], ['car', '◎', 'Car parts map', 'خريطة أجزاء السيارة', 'See which system has the fault', 'حدّد النظام المعطّل'], ['fuel', '⛽', 'Fuel economy', 'استهلاك الوقود', 'L/100 km, trims, trips', 'لتر/100 كم والتصحيحات والرحلات'], ['records', '▤', 'Vehicle records', 'سجل السيارات', 'Scans, repairs, reports', 'الفحوصات والإصلاحات والتقارير'], ['compat', '✓', 'Compatibility', 'التوافق', 'Supported cars, honest status', 'سيارات مدعومة وحالة صريحة']].map((c) => `<a class="tile card" href="#/${c[0]}"><span class="ti">${c[1]}</span><b>${T(c[2], c[3])}</b><small>${T(c[4], c[5])}</small></a>`).join('')}</section>
    <section class="card principle"><h3>${T('Our rule', 'مبدأنا')}</h3><p>${T('The app must say exactly what it can read, what it can control, what needs extra equipment, and what it cannot confirm. A code read from the car is a fact. A cause is a probable diagnosis until a test confirms it.', 'يجب أن يوضح التطبيق بدقة ما يستطيع قراءته، وما يستطيع التحكم فيه، وما يحتاج معدات إضافية، وما لا يستطيع تأكيده. الكود المقروء من السيارة حقيقة. أما السبب فهو احتمال تشخيصي إلى أن يؤكده اختبار.')}</p></section>
    ${sc ? '' : ''}`;
  };

  /* ---------------- CONNECT ---------------- */
    /* one line that says what THIS phone and browser can do, in the user's words */
    function statusLine(c) {
      if (c.ios) return T('iPhone / iPad: trial only. The adapter route is not supported here and it may not connect at all. Safari cannot reach the adapter; the Bluefy browser sometimes can, and the app does not promise it. Demo mode always works.', 'آيفون / آيباد: تجربة بس، ومش مدعوم، وممكن ميتوصلش خالص. سفاري مش بيوصل للوصلة، ومتصفح <bdi dir="ltr">Bluefy</bdi> ساعات بيوصل ومش مضمون. وضع التجربة شغال دايمًا.');
      if (c.ble) return c.android
        ? T('Android: this browser can connect to a BLE adapter directly.', 'أندرويد: المتصفح ده بيقدر يتصل بوصلة <bdi dir="ltr">BLE</bdi> مباشرة.')
        : T('Computer: this browser can connect to a BLE adapter directly, and a USB adapter works too.', 'كمبيوتر: المتصفح ده بيقدر يتصل بوصلة <bdi dir="ltr">BLE</bdi> مباشرة، ووصلة <bdi dir="ltr">USB</bdi> بتشتغل كمان.');
      if (c.firefox) return T('Firefox does not support it. Open the app in Chrome or Edge.', 'فايرفوكس مش بيدعمه. افتح التطبيق من كروم أو إيدج.');
      if (c.safari) return T('Safari on a computer does not support it. Use Chrome or Edge.', 'سفاري على الكمبيوتر مش بيدعمه. استخدم كروم أو إيدج.');
      if (!c.secure) return T('Open the app from its own https link.', 'افتح التطبيق من اللينك بتاعه بـhttps.');
      return T('This browser does not support connecting to an adapter.', 'المتصفح ده مش بيدعم الاتصال بالوصلة.');
    }
  V.connect = function (root) {
    const cap = SAD.capabilities(), s = SAD.session;
    /* availability comes from the port registry, so a newly registered adapter shows up here without
       a second edit. cap still supplies the explanation of why a port is unavailable. */
    const ports = SAD.ports ? SAD.ports.list() : [];
    const portOk = (id, fallback) => { const p = ports.find((x) => x.id === id); return p ? p.ok : fallback; };
    const capBle = portOk('ble', cap.ble), capSer = portOk('serial', cap.serial);
    /* Bluetooth Classic only exists inside the installed app: a browser has no SPP at all */
    const capSpp = portOk('spp', false);
    /* Wi-Fi is registered only by the installed app: a page has no socket to open */
    const capWifi = portOk('wifi', false);
    const why = (k) => ({ ios: T('iPhone and iPad: trial only, not supported, and it may not connect at all. Demo mode works.', 'الإيفون والآيباد: تجربة بس، مش مدعومة، وممكن متوصلش خالص. وضع التجربة شغال.'), firefox: T('Firefox does not support it. Use Chrome or Edge.', 'فايرفوكس لا يدعمه. استخدم كروم أو إيدج.'), safari: T('Safari does not support it. Use Chrome or Edge.', 'سفاري لا يدعمه. استخدم كروم أو إيدج.'), insecure: T('Open the app from its own link.', 'افتح التطبيق من اللينك بتاعه.'), phone: T('On a computer only, with Chrome or Edge.', 'على الكمبيوتر بس، بكروم أو إيدج.'), unsupported: T('Not supported by this browser.', 'المتصفح ده مش بيدعمه.') }[k] || '');
    /* a tick must mean "works on the device in front of him", so a phone never ticks the cable:
       Web Serial is desktop only, whatever the browser reports. */
    const isPhone = cap.android || cap.ios;
    const serOk = capSer && !isPhone;
    const whereBt = isPhone ? T('works on Android with Chrome', 'بيشتغل على أندرويد بكروم') : T('works on this computer with Chrome or Edge', 'بيشتغل على الكمبيوتر ده بكروم أو إيدج');
    const capRow = (name, ok, w, okText) => `<li class="${ok ? 'ok' : 'no'}"><b>${ok ? '✔' : '✖'}</b> ${name}: <span>${ok ? okText : why(w)}</span></li>`;
    const firstTime = !(SAD.db.flags && SAD.db.flags.firstConnectDone);
    const lastErr = SAD.lastConnect;
    root.innerHTML = `<h1>${T('Connect to a vehicle', 'الاتصال بسيارة')}</h1>
    ${lastErr ? `<section class="card warn"><h3>${T('The last attempt', 'آخر محاولة')}</h3><p>${esc(T(lastErr.en, lastErr.ar))}</p>${lastErr.step && STEP_LABELS[lastErr.step] ? `<p class="muted small">${T('It stopped at', 'وقفت عند')}: ${T(STEP_LABELS[lastErr.step][0], STEP_LABELS[lastErr.step][1])}</p>` : ''}</section>` : ''}
    ${stepsPanel()}
    ${firstTime ? `<section class="card"><h3>${T('First time: do these in order', 'أول مرة توصل — اعمل الحاجات دي بالترتيب')}</h3>
      <ol class="plain">
        <li>${T('The adapter goes in the OBD-II socket under the steering wheel, not the cigarette lighter.', 'الوصلة بتركب في فيشة <bdi dir="ltr">OBD-II</bdi> تحت الطارة، مش في ولاعة السجاير.')}</li>
        <li>${T('Switch the ignition on so the dashboard lights come on. Reading codes is fine with the engine off; for live readings the engine is better running.', 'افتح الكونتاكت لحد ما لمبات التابلوه تنور. قراءة الأكواد عادي والمحرك مطفأ، والقراءات الحية أحسن والعربية دايرة.')}</li>
        <li>${T('Keep the phone next to the adapter, and switch off any other Bluetooth (headset, watch, speaker) for the first try.', 'خلي الموبايل جنب الوصلة، واقفل أي بلوتوث تاني (سماعة، ساعة، سبيكر) في أول محاولة.')}</li>
        <li>${T('Open the app from its own link, then press the Bluetooth button and pick your adapter from the list the browser shows. Many adapters appear in that list under the name <bdi dir="ltr">OBDII</bdi>.', 'افتح التطبيق من اللينك بتاعه، وبعدين دوس زرار البلوتوث واختار وصلتك من الليستة اللي ' + (SAD.isNativeApp && SAD.isNativeApp() ? 'التطبيق' : 'المتصفح') + ' هيفتحها. في وصلات كتير بتظهر في الليستة دي باسم <bdi dir="ltr">OBDII</bdi>.')}</li>
        <li>${T('The first minute: the app sets the adapter up, asks the car which protocol it speaks, reads the chassis number and the battery voltage, then reads the codes. A slow car can take up to half a minute.', 'أول دقيقة: التطبيق بيظبّط الوصلة، بيسأل العربية بتتكلم أنهي بروتوكول، بيقرا رقم الشاسيه وجهد البطارية، وبعدين بيقرا الأكواد. العربية البطيئة ممكن تاخد لحد نص دقيقة.')}</li>
        <li>${T('If something goes wrong, read the last line on the screen. Every message in the app tells you what to do next.', 'لو حصلت مشكلة، اقرا آخر سطر على الشاشة. كل رسالة في التطبيق بتقولك تعمل إيه بعدها.')}</li>
      </ol></section>` : ''}
    <section class="card"><h3>${T('What this phone can do', 'إيه اللي الموبايل ده يقدر يعمله')}</h3><ul class="caps">
      <li class="ok"><b>✔</b> ${T('Demo mode: works on any phone, without an adapter.', 'وضع التجربة: شغال على أي موبايل من غير وصلة.')}</li>
      ${capRow(T('Bluetooth LE adapter', 'وصلة بلوتوث <bdi dir="ltr">BLE</bdi>'), capBle, cap.why.ble, whereBt)}${capRow(T('USB cable', 'كابل <bdi dir="ltr">USB</bdi>'), serOk, isPhone ? 'phone' : cap.why.serial, T('works on a computer with Chrome or Edge, not on a phone', 'بيشتغل على كمبيوتر بكروم أو إيدج، مش على الموبايل'))}${capWifi ? `<li class="ok"><b>✔</b> ${T('Wi-Fi adapter', 'وصلة واي فاي')}: <span>${T('works in the installed app', 'بتشتغل في التطبيق المثبت')}</span></li>` : ''}</ul>
      <p class="note">${capSpp || capWifi ? T('Classic Bluetooth and Wi-Fi adapters work in the installed app only. A web page cannot open either socket, so in a browser those two do not connect at all.', 'البلوتوث الكلاسيك والواي فاي بيشتغلوا في التطبيق المثبت بس. صفحة الويب مش بتقدر تفتح أي واحد من الاتنين، فمن المتصفح مش بيتصلوا خالص.') : T('Classic Bluetooth 2.0/3.0 adapters and Wi-Fi adapters do not connect through a web browser at all.', 'وصلات البلوتوث الكلاسيك 2.0/3.0 ووصلات الواي فاي مش بتتصل من المتصفح خالص.')}</p></section>
    ${runsCard(cap)}
    <section class="card" id="cguide"><h3>${T('Connection guide', 'دليل التوصيل')}</h3>
      <p class="muted small">${T('What decides it is the chip inside, not the name on the box: OBD-II Bluetooth BLE 4.0 or newer, and the chip is the part that lasts.', 'اللي بيحدد إن الوصلة تشتغل هو الشريحة اللي جواها، مش الاسم اللي على العلبة: <bdi dir="ltr">OBD-II</bdi> بلوتوث <bdi dir="ltr">BLE 4.0</bdi> أو أحدث، والشريحة هي اللي بتفرق.')}</p>
      <p class="small ${capBle ? 'good' : 'warn'}"><b>${capBle ? '✔' : '✖'}</b> ${capBle && !cap.ble ? T('The installed app talks to a Bluetooth LE adapter directly.', 'التطبيق المثبت بيتكلم مع وصلة البلوتوث <bdi dir="ltr">LE</bdi> مباشرة.') : statusLine(cap)}</p>
      <p class="small"><b>${T('The kinds of adapter', 'أنواع الوصلات')}</b></p>
      <div class="bguide">
        <div class="bg-t">${T('Choosing an OBD-II adapter', 'اختيار وصلة <bdi dir="ltr">OBD-II</bdi>')}</div>
        <ol class="bg-list">
          <li><span class="bg-n">${T('1', '١')}</span><b>${T('A Bluetooth BLE 4.0 adapter, or newer', 'وصلة بلوتوث <bdi dir="ltr">BLE 4.0</bdi> أو أحدث')}</b><span class="bg-tag"><bdi dir="ltr">BLE 4.0</bdi></span></li>
          <li><span class="bg-n">${T('2', '٢')}</span><b>${T('A USB cable adapter, on a computer', 'وصلة كابل <bdi dir="ltr">USB</bdi> على كمبيوتر')}</b><span class="bg-tag"><bdi dir="ltr">USB</bdi></span></li>
          <li><span class="bg-n">${T('3', '٣')}</span><b>${T('A clone with the PIC18F25K80 chip, if it is BLE 4.0 or newer', 'كلون بشريحة <bdi dir="ltr">PIC18F25K80</bdi>، لو كان <bdi dir="ltr">BLE 4.0</bdi> أو أحدث')}</b><span class="bg-tag">${T('works', 'بيشتغل')}</span></li>
          <li><span class="bg-n">${T('4', '٤')}</span><b>${T('Classic Bluetooth 2.0/3.0, or Wi-Fi', 'بلوتوث كلاسيك <bdi dir="ltr">2.0/3.0</bdi>، أو واي فاي')}</b><span class="bg-tag">${T('no browser', 'مش بيتصل')}</span></li>
        </ol>
        <div class="bg-f"><b><bdi dir="ltr">OBD-II BLE 4.0+</bdi></b><span>·</span><span>${T('16-pin port', 'فيشة ١٦ طرف')}</span></div>
      </div>
      <p class="muted small">${T('An adapter sold under the maker\u2019s own name is the original. ELM327 is different: the original maker stopped at 1.4b, so “V1.5” is a clone firmware number, and quality differs from seller to seller. On a clone the chip is what matters, and the PIC18F25K80 is the best of them.', 'الوصلة اللي بتتباع باسم الشركة اللي عملتها هي الأصلية. <bdi dir="ltr">ELM327</bdi> حكايته مختلفة: الشركة الأصلية وقفت عند <bdi dir="ltr">1.4b</bdi>، فـ«<bdi dir="ltr">V1.5</bdi>» رقم فيرموير على كلون، والجودة بتختلف من بائع لبائع. في الكلون الشريحة هي اللي تفرق، وأحسن شريحة فيهم هي <bdi dir="ltr">PIC18F25K80</bdi>.')}</p>
      <p class="muted small">${T('Any of them must be BLE 4.0 or newer. A cheap adapter that says only “Bluetooth 2.0/3.0” will not connect from a browser.', 'أي واحدة فيهم لازم تكون <bdi dir="ltr">BLE 4.0</bdi> أو أحدث. الوصلة الرخيصة اللي مكتوب عليها «بلوتوث 2.0/3.0» بس مش هتتصل من المتصفح.')}</p>
      <h4>${T('Three steps', 'تلات خطوات')}</h4>
      <ol class="plain">
        <li>${T('Plug it into the OBD-II socket under the steering wheel, not the cigarette lighter.', 'الوصلة بتركب في فيشة <bdi dir="ltr">OBD-II</bdi> تحت الطارة، مش في ولاعة السجاير.')}</li>
        <li>${T('Switch the ignition on. Leaving the engine off is fine for reading codes.', 'افتح الكونتاكت. المحرك مطفأ عادي لقراءة الأكواد.')}</li>
        <li>${T('Press “Connect a Bluetooth LE adapter” and pick the adapter from the list the browser shows.', 'دوس «اتصال بوصلة بلوتوث BLE» واختار الوصلة من الليستة اللي ' + (SAD.isNativeApp && SAD.isNativeApp() ? 'التطبيق' : 'المتصفح') + ' هيفتحها.')}</li>
      </ol></section>
    <section class="card" id="cdemo"><h3>${T('No adapter? Try the demo car', 'مفيش وصلة؟ جرّب عربية التجربة')}</h3>
      <p class="muted small">${T('A simulated car that answers live readings and faults, so you can see every screen without an adapter. Nothing here comes from a real car, and the app marks it as simulated everywhere.', 'عربية محاكاة بترد على القراءات الحية والأعطال، تشوف بيها كل الشاشات من غير وصلة. مفيش حاجة هنا من عربية حقيقية، والتطبيق بيعلّم عليها إنها محاكاة في كل مكان.')}</p>
      <div class="row wrap"><button class="btn" id="c-sim">${T('Start the demo car', 'شغّل عربية التجربة')}</button></div></section>
    <section class="card"><h3>${T('Real adapter', 'وصلة حقيقية')}</h3>
      ${(() => {
        /* one button, one line under it, in the same order: a note that belongs to a button has to sit
           under that button, and the one he presses first is the one that needs its line most. */
        const inUse = (k) => !!(s && s.kind === k);
        const row = (id, ok, label, note, extra) => (ok ? `<div class="port${inUse(id === 'c-ser' ? 'serial' : id.slice(2)) ? ' on' : ''}">
          <button class="btn${inUse(id === 'c-ser' ? 'serial' : id.slice(2)) ? ' primary' : ''}" id="${id}">${label}${inUse(id === 'c-ser' ? 'serial' : id.slice(2)) ? ` · ${T('in use', 'شغالة دلوقتي')}` : ''}</button>
          ${note ? `<p class="muted small">${note}</p>` : ''}${extra || ''}</div>` : '');
        return row('c-ble', capBle, T('Connect a Bluetooth LE adapter', 'اتصال بوصلة بلوتوث BLE'),
            T('Press it and pick the adapter from the list that appears.', 'دوس، واختار الوصلة من الليستة اللي هتظهر.'))
          + row('c-ser', capSer, T('Connect over a USB cable', 'اتصال بكابل <bdi dir="ltr">USB</bdi>'), '')
          + row('c-spp', capSpp, T('Connect a classic Bluetooth adapter', 'اتصال بوصلة بلوتوث كلاسيك'),
            T('Pair the adapter in the phone’s Bluetooth settings first, then press this.', 'اقترن الوصلة من إعدادات البلوتوث في الموبايل الأول، وبعدين دوس الزرار.'))
          + row('c-wifi', capWifi, T('Connect a Wi-Fi adapter', 'اتصال بوصلة واي فاي'),
            T('Join the adapter’s own Wi-Fi network in the phone settings first, then press this. The address is in Settings, and the app can look for it.', 'ادخل على شبكة الوصلة من إعدادات التليفون الأول، وبعدين دوس الزرار ده. العنوان في الإعدادات، والتطبيق يقدر يدوّر عليه.'));
      })()}
      <details><summary>${T('Advanced: adapter speed', 'متقدم: سرعة الوصلة')}</summary><p class="muted small">${T('Leave it on the default unless the adapter does not answer.', 'سيبها زي ما هي إلا لو الوصلة مش بترد.')}</p><select id="baud" aria-label="${T('Adapter speed', 'سرعة الوصلة')}">${[38400, 115200, 9600, 57600].map((b) => `<option>${b}</option>`).join('')}</select></details>
      ${SAD.license.can('realTransport') ? '' : `<p class="note warn">${T('Real adapters need an activated license. <a href="#/license">Activate the license</a>', 'الوصلات الحقيقية محتاجة ترخيص مفعّل. <a href="#/license">فعّل الترخيص</a>')}</p>`}
      <p class="note">${T('Reading from a real car follows the standards, but has not been tried on real adapters or cars yet. Start with the ignition on and the engine off. The app only reads; clearing needs confirmation.', 'القراءة من سيارة حقيقية اتعملت حسب المعايير، بس لسه ما اتجربتش على وصلات وسيارات فعلية. جرّب الأول والمفتاح على وضع التشغيل والمحرك مطفأ. التطبيق بيقرأ بس، والمسح محتاج تأكيد.')}</p>
</section>    ${s ? connectedCard(s) : ''}
`;
    const bl = $('#c-ble', root); if (bl) bl.addEventListener('click', async () => { if (await SAD.connect('ble')) SAD.go('diagnose'); else SAD.render(); });
    const se = $('#c-ser', root); if (se) se.addEventListener('click', async () => { if (await SAD.connect('serial', { baud: +$('#baud', root).value })) SAD.go('diagnose'); else SAD.render(); });
    const sp = $('#c-spp', root); if (sp) sp.addEventListener('click', async () => { if (await SAD.connect('spp')) SAD.go('diagnose'); else SAD.render(); });
    const wf = $('#c-wifi', root); if (wf) wf.addEventListener('click', async () => { if (await SAD.connect('wifi')) SAD.go('diagnose'); else SAD.render(); });
    const si = $('#c-sim', root); if (si) si.addEventListener('click', async () => { if (await SAD.connect('sim', { def: { simId: 'demo', make: 'Fiat', model: '128', year: 2019, engine: '1100', trans: 'manual', fuel: 'petrol', odo: 120000 } })) SAD.go('diagnose'); else SAD.render(); });
    if (SAD.stepsPaint) SAD.stepsPaint();
    const cc = $('#ccancel', root); if (cc) cc.addEventListener('click', () => SAD.cancelConnect());
    const rt = $('#cretry', root); if (rt) rt.addEventListener('click', async () => { const k = (SAD.lastConnect && SAD.lastConnect.kind) || 'ble'; if (await SAD.connect(k)) SAD.go('diagnose'); else SAD.render(); });
    bindDemoPanel(root);
  };
  /* The steps the connection actually goes through, in order. Each one is reported by the code that
     does the work (js/transports/elm.js), so nothing here ticks on a timer: a step that has not
     happened yet says so. */
  const STEP_LABELS = {
    link: ['Opening the link', 'بفتح الوصلة'],
    adapter: ['The adapter answering', 'الوصلة بترد'],
    protocol: ['Asking the car its protocol', 'بسأل العربية عن البروتوكول'],
    vin: ['Reading the chassis number', 'بقرا رقم الشاسيه'],
    codes: ['Reading the codes', 'بقرا الأكواد']
  };
  /* What runs where. One card, three lines, no brands and no promises: a person deciding which
     device to use should not have to work it out from the capability ticks above. */
  function runsCard(cap) {
    const desktop = !cap.android && !cap.ios;
    const row = (title, body) => `<li><b>${title}</b><span>${body}</span></li>`;
    return `<section class="card" id="cruns"><h3>${T('What runs where', 'إيه اللي بيشتغل فين')}</h3>
      <ul class="runs">
        ${row(T('Android phone or tablet, with the installed app', 'موبايل أو تابلت أندرويد، بالتطبيق المثبت'),
          T('The full path: live diagnosis at the car over classic, BLE and Wi-Fi Bluetooth, with workshop management and reports.', 'المسار الكامل: تشخيص مباشر عند العربية ببلوتوث كلاسيك و<bdi dir="ltr">BLE</bdi> وواي فاي، ومعاه إدارة الورشة والتقارير.'))}
        ${row(T('Laptop or computer, in a browser', 'لابتوب أو كمبيوتر، من المتصفح'),
          T('Workshop management, records, printing and sharing reports and invoices, and a quick try. No classic Bluetooth, and no iPhone adapters, since the iPhone is a trial only and not supported. Only what the browser allows.', 'إدارة الورشة والسجلات، وطباعة التقارير والفواتير ومشاركتها، وتجربة سريعة. مفيش بلوتوث كلاسيك، ومفيش وصلات آيفون، لأن الآيفون تجربة بس ومش مدعوم. وبس اللي المتصفح بيسمح بيه.'))}
        ${row(T('iPhone or iPad', 'آيفون أو آيباد'),
          T('Trial only, not supported, and it may not connect at all.', 'تجربة بس، مش مدعوم، وممكن ميتوصلش خالص.'))}
      </ul>
      ${desktop ? `<p class="note">${T('You are on a computer browser: managing and printing are ready here, and the full diagnosis runs on the Android app.', 'انت فاتح التطبيق من متصفح على كمبيوتر. إدارة الشغل والطباعة جاهزين هنا، والتشخيص الكامل بيشتغل من تطبيق أندرويد.')}</p>` : ''}
    </section>`;
  }
  function stepsPanel() {
    const ids = SAD.STEPS || Object.keys(STEP_LABELS);
    return `<section class="card" id="cprog" hidden><h3>${T('Connecting', 'بوصّل')}</h3>
      <ol class="csteps">${ids.map((id) => {
        const l = STEP_LABELS[id] || [id, id];
        return `<li class="cstep idle" data-step="${id}"><i class="cstep-i" aria-hidden="true"></i><span class="cstep-t">${T(l[0], l[1])}</span><b class="cstep-s"></b><span class="cstep-d"></span></li>`;
      }).join('')}</ol>
      <div class="row wrap"><button class="btn" id="ccancel">${T('Stop the attempt', 'وقّف المحاولة')}</button><button class="btn primary" id="cretry" hidden>${T('Try connecting again', 'جرّب الاتصال تاني')}</button></div>
      <p class="muted small">${T('The device list comes from your phone, so the first step can take a moment.', 'قايمة الأجهزة بتيجي من الموبايل، فالخطوة الأولى ممكن تاخد لحظة.')}</p></section>`;
  }
  function connectedCard(s) {
    const i = s.info || {}, v = SAD.vehicle();
    return `<section class="card ${s.simulated ? '' : 'good'}"><div class="row between"><h3>${T('Connected', 'متصل')}: ${esc(SAD.vehicleLabel(v))} ${s.simulated ? SAD.tagSim() : ''}</h3><button class="btn" id="disc">${T('Disconnect', 'قطع الاتصال')}</button></div>
    <p class="${i.protocol ? 'good' : 'warn'} small"><b>${i.protocol ? '✔' : '✖'}</b> ${i.protocol ? T('The car replied: ' + (i.protocol || ''), 'العربية ردّت: ' + (i.protocol || '')) : T('The car did not reply.', 'العربية مردّتش.')}</p>
    <dl class="kv"><dt>${T('Transport', 'وسيلة الاتصال')}</dt><dd>${esc(s.label)}</dd>${(s.name || s.addr) ? `<dt>${T('Device', 'الجهاز')}</dt><dd>${s.name ? `<bdi dir="ltr">${esc(s.name)}</bdi>` : ''}${s.name && s.addr ? ' · ' : ''}${s.addr ? `<bdi dir="ltr">${esc(s.addr)}</bdi>` : ''}</dd>` : ''}<dt>${T('Adapter', 'الوصلة')}</dt><dd>${esc(i.adapter || T('the adapter did not say', 'الوصلة ما قالتش'))}</dd><dt>${T('Protocol', 'البروتوكول')}</dt><dd>${esc(i.protocol || '-')}</dd><dt>VIN</dt><dd>${esc(i.vin || T('not reported', 'غير مُبلّغ'))}</dd><dt>${T('Supported live PIDs', 'القراءات الحية المدعومة')}</dt><dd>${(i.supported || []).length}</dd></dl>
    <h4>${T('Modules', 'الوحدات')}</h4><div class="chips">${(i.ecus || []).map((e) => `<span class="chip">${esc(e.module)}${e.simulated ? ' *' : ''}</span>`).join('')}</div>${s.simulated ? `<p class="note">* ${T('demo module. With a real adapter you will usually see only the engine and gearbox.', 'وحدة تجريبية. مع وصلة حقيقية غالباً هتشوف المحرك والقير بس.')}</p>` : ''}
    ${s.kind === 'sim' ? `<div class="demo-panel" id="demo-panel"><div class="row" style="align-items:center;gap:.5rem">${SAD.mascot ? SAD.mascot(44) : ''}<h4 style="margin:0">${T('Demo controls', 'تحكم التجربة')}</h4></div>
      <div class="row wrap"><span>${T('Driving', 'القيادة')}:</span>${['idle', 'city', 'highway'].map((m) => `<button class="btn sm ${s.car.mode === m ? 'primary' : ''}" data-mode="${m}">${T({ idle: 'Idle (stopped)', city: 'City', highway: 'Highway' }[m], { idle: 'واقفة (دوران هادئ)', city: 'مدينة', highway: 'سريع' }[m])}</button>`).join('')}
      <button class="btn sm" id="ff">${T('Fast-forward +5 min', 'تقديم ٥ دقائق')}</button></div>
      <div class="row wrap"><span>${T('Inject a fault', 'أضف عطل')}:</span><select id="inj">${['P0300', 'P0171', 'P0128', 'P0420', 'P0562', 'P0741', 'C0035', 'P0455', 'P0113', 'P0335'].map((c) => `<option>${c}</option>`).join('')}</select><button class="btn sm" id="injb">${T('Inject', 'أضف')}</button></div></div>` : ''}</section>`;
  }
  function bindDemoPanel(root) {
    const d = $('#disc', root); if (d) d.addEventListener('click', () => SAD.disconnect());
    SAD.$$('[data-mode]', root).forEach((b) => b.addEventListener('click', () => { SAD.session.setMode(b.dataset.mode); SAD.render(); }));
    const ff = $('#ff', root); if (ff) ff.addEventListener('click', () => { SAD.session.advance(300); SAD.toast(T('Demo time advanced by 5 minutes', 'تم تقديم وقت التجربة ٥ دقائق')); SAD.readCodes(false); });
    const ib = $('#injb', root); if (ib) ib.addEventListener('click', () => { const c = $('#inj', root).value; const fx = { P0300: 'misfire', P0171: 'lean', P0128: 'thermo', P0420: 'cat', P0562: 'lowvolt', P0741: 'tcc' }[c] || 'none'; SAD.session.injectFault(c, fx); SAD.readCodes(false); });
  }

  /* ---------------- DIAGNOSE ---------------- */
  function snapshotScanForAnalysis() { const sc = SAD.lastScan(); return sc; }
  V.diagnose = function (root) {
    if (!SAD.session) { root.innerHTML = `<h1>${T('Diagnose', 'التشخيص')}</h1>` + needVehicle(); return; }
    const v = SAD.vehicle(), all = SAD.allDtcs(), sc = snapshotScanForAnalysis(); const an = sc ? SAD.engine.analyze(sc) : null;
    const mil = SAD.dtcs.stored.length > 0;
    const scans = SAD.scansOf(v.id);
    root.innerHTML = `<div class="row between wrap"><h1>${T('Diagnose', 'التشخيص')}: ${esc(SAD.vehicleLabel(v))}</h1><div class="row wrap"><button class="btn primary" id="scan">${T('Run full scan', 'فحص شامل')}</button><button class="btn" id="reread">${T('Re-read codes', 'إعادة قراءة الأكواد')}</button><button class="btn danger" id="clear">${T('Clear codes…', 'مسح الأكواد…')}</button><a class="btn" href="#/discover">${T('Fault codes', 'أكواد الأعطال')}</a></div></div>
    <div id="scanprog" class="card hidden"></div>
    ${SAD.awakeNow() ? `<p class="muted small noprint">${T('The screen stays on while the app is reading from the car.', 'الشاشة هتفضل شغالة طول ما التطبيق بيقرا من العربية.')}</p>` : ''}
    <section class="card">${SAD.carMapHtml ? SAD.carMapHtml() : ''}</section>
    <section class="card legend"><span>${SAD.tagConfirmedCode()} ${T('= read from the ECU (fact)', '= مقروء من الكمبيوتر (حقيقة)')}</span><span>${SAD.tagProbable('medium')} ${T('= ranked hypothesis, not a confirmed fault', '= فرضية مرتبة، وليست عطلاً مؤكداً')}</span></section>
    ${(SAD.clearReturn && (!SAD.clearReturn.vehicleId || SAD.clearReturn.vehicleId === v.id)) ? `<section class="card" style="border-color:rgba(255,90,90,.45)"><p style="margin:0 0 .3rem"><b>${T('The code came back after clearing: the fault is real.', 'الكود رجع بعد المسح: العطل حقيقي.')}</b></p>
      <p class="muted small" style="margin:0 0 .3rem">${T('Codes', 'الأكواد')}: <bdi>${esc(SAD.clearReturn.codes.join(', '))}</bdi> · ${SAD.fmtDateHTML(SAD.clearReturn.at)}</p>
      <p class="muted small" style="margin:0">${T('Clearing turned the lamp off; it did not fix anything. Repair the cause, then scan again. If this is an airbag code, the airbag may not deploy until the fault is repaired.', 'المسح طفّى اللمبة؛ وهو مش بيصلّح أي حاجة. صلّح السبب وبعدين اعمل فحص تاني. ولو ده كود وسادة هوائية، الوسادة ممكن متفتحش لحد ما العطل يتصلّح.')}</p></section>` : ''}
    <section class="stat-row card"><div class="stat ${mil ? 'bad' : 'good'}"><b>${mil ? 'ON' : 'OFF'}</b><span>MIL</span></div><div class="stat"><b>${SAD.dtcs.stored.length}</b><span>${T('stored', 'مخزّنة')}</span></div><div class="stat"><b>${SAD.dtcs.pending.length}</b><span>${T('pending', 'معلّقة')}</span></div><div class="stat"><b>${SAD.dtcs.permanent.length}</b><span>${T('permanent', 'دائمة')}</span></div><div class="stat"><b>${SAD.n(SAD.live.last['0D'], 0)}</b><span>km/h</span></div></section>
    ${all.length ? all.map((d) => dtcCard(d, an)).join('') : `<div class="card good"><h3>✔ ${T('No fault codes reported', 'لا توجد أكواد أعطال')}</h3><p>${T('The modules we reached have no faults. Brakes and airbag do not show up on most cars.', 'الوحدات المتاحة مفيش فيها أعطال. الفرامل والوسادة الهوائية مش بتظهر في أغلب السيارات.')}</p></div>`}
    ${SAD.dtcs.errors ? `<p class="note warn">${esc(SAD.dtcs.errors.join(' | '))}</p>` : ''}
    <section class="card"><h3>${T('Repair workflow', 'مسار الإصلاح')}</h3><p class="muted">${T('1) Verify the probable cause with its test. 2) Repair. 3) Log the repair. 4) Clear codes (confirmation + stationary vehicle). 5) Re-scan and compare before/after.', '١) تحقق من السبب المحتمل بالاختبار. ٢) أصلح. ٣) سجّل الإصلاح. ٤) امسح الأكواد (تأكيد والعربية واقفة). ٥) أعد الفحص وقارن قبل/بعد.')}</p>
      <div class="row wrap"><button class="btn" id="logrep">${T('Log a repair', 'سجّل إصلاح')}</button><a class="btn" href="#/analysis">${T('Open ranked analysis', 'افتح التحليل المرتب')}</a></div>
      ${SAD.relLinks([{ r: 'repair', en: 'Before / after sheet', ar: 'ورقة قبل وبعد الإصلاح' }, { r: 'ready', en: 'Readiness monitors', ar: 'جاهزية الفحوصات' }, { r: 'freeze', en: 'Freeze frame', ar: 'إطار التجميد' }])}
      ${scans.length >= 2 ? beforeAfter(scans[scans.length - 2], scans[scans.length - 1]) : `<p class="muted">${T('Run a scan before and after the repair to see the comparison here.', 'أجرِ فحصاً قبل الإصلاح وبعده لتشاهد المقارنة هنا.')}</p>`}</section>`;
    $('#scan', root).addEventListener('click', async (e) => {
      const p = $('#scanprog', root); p.classList.remove('hidden'); e.target.disabled = true;
      await SAD.runScan((m, f) => { p.innerHTML = SAD.scanCarHTML(f, m); }); SAD.render();
    });
    $('#reread', root).addEventListener('click', async () => { await SAD.readCodes(false); SAD.audit({ action: 'Read DTCs', module: 'all', newValue: SAD.allDtcs().length + ' codes' }); SAD.render(); });
    $('#clear', root).addEventListener('click', clearFlow);
    $('#logrep', root).addEventListener('click', logRepair);
    if (SAD.carMapWire) SAD.carMapWire(root);
  };
  function dtcCard(d, an) {
    const i = SAD.dtcInfo(d.code); const causes = an ? an.causes.filter((c) => c.codes.indexOf(d.code) >= 0).slice(0, 3) : (i.causes || []).slice(0, 3).map(([id, w]) => ({ id, cause: SAD.CAUSES[id], score: null, level: w >= 40 ? 'medium' : 'low' }));
    const scope = { generic: T('Generic (SAE) code', 'كود عام (SAE)'), common: T('Meaning varies by maker: verify in OEM data', 'المعنى يختلف حسب الشركة: راجع بيانات الشركة'), mfr: T('Manufacturer-specific: ', 'خاص بالشركة: ') + (i.mfr || ''), 'mfr-known': T('Maker code, meaning not verified: ', 'كود خاص بالشركة، معناه مش متحقق: ') + (i.mfr || ''), unknown: T('Not a known code', 'الكود ده مش معروف عندنا') }[i.scope];
    return `<details class="card dtc sv${i.sev}" ${i.sev >= 3 ? 'open' : ''}><summary><b class="code">${d.code}</b><span class="dt">${esc(SAD.L(i))}</span>${SAD.sevBadge(i.sev)}<span class="chip">${T({ stored: 'stored', pending: 'pending', permanent: 'permanent' }[d.status], { stored: 'مخزّن', pending: 'معلّق', permanent: 'دائم' }[d.status])}</span>${d.simulated ? SAD.tagSim() : ''}</summary>
      <div class="dbody"><p>${SAD.tagConfirmedCode()} <span class="chip">${T('Module', 'الوحدة')}: ${esc(d.module || '-')}</span> <span class="chip">${esc(scope)}</span></p><p>${esc(SAD.L(i.desc))}</p>
      ${causes.length ? `<h4>${T('Likely causes (ranked, probable)', 'الأسباب المحتملة (مرتبة، احتمالية)')}</h4><ol class="causes">${causes.map((c) => `<li>${SAD.tagProbable(c.level, c.score)} ${esc(SAD.L(c.cause))}${SAD.egHTML ? SAD.egHTML(c.id) : ''}<br><small class="muted">${T('Verify with', 'تحقق بـ')}: ${esc(SAD.L(c.cause.test))}</small></li>`).join('')}</ol>` : `<p class="note">${T('No causes are recorded for this code.', 'مفيش أسباب مسجلة للكود ده.')}</p>`}
      <p class="noprint"><button type="button" class="btn sm" data-ask data-ask-code="${esc(d.code)}">${T('Ask the mechanic about this code', 'اسأل الميكانيكي عن الكود ده')}</button></p>
      <p class="muted">${T('Severity guide: ', 'مستوى الخطورة: ')}${sevName(i.sev)}${i.sev >= 4 ? ' · ' + T('Do not drive or charge until checked by a qualified technician.', 'لا تقد ولا تشحن قبل الفحص بواسطة فني مؤهل.') : ''}</p></div></details>`;
  }
  function beforeAfter(a, b) {
    const cmp = SAD.engine.compare(a, b); const chips = (l, cls) => (l.length ? l.map((c) => `<span class="chip code ${cls}">${c}</span>`).join('') : '<span class="muted">-</span>');
    return `<h4>${T('Before / after', 'قبل / بعد')}: ${SAD.fmtDateHTML(a.ts)} → ${SAD.fmtDateHTML(b.ts)}</h4><dl class="kv"><dt>${T('Fixed (gone)', 'اختفت')}</dt><dd>${chips(cmp.fixed, 'good')}</dd><dt>${T('Still present', 'ما زالت موجودة')}</dt><dd>${chips(cmp.still, 'bad')}</dd><dt>${T('New', 'جديدة')}</dt><dd>${chips(cmp.added, 'warn')}</dd></dl>
    <div class="tablewrap"><table><thead><tr><th>${T('Reading', 'القراءة')}</th><th>${T('Before', 'قبل')}</th><th>${T('After', 'بعد')}</th><th>Δ</th></tr></thead><tbody>${cmp.rows.filter((r) => ['05', '06', '07', '10', '42', '0C', '14'].indexOf(r.pid) >= 0 || cmp.rows.length < 8).map((r) => `<tr><td>${esc(SAD.L(r.p))}</td><td>${SAD.n(r.before, 1)}</td><td>${SAD.n(r.after, 1)}</td><td class="${Math.abs(r.delta) > 0.5 ? 'hl' : ''}">${r.delta >= 0 ? '+' : ''}${SAD.n(r.delta, 1)} ${esc(r.p.unit)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  async function clearFlow() {
    const codes = SAD.allDtcs().map((d) => d.code);
    const body = SAD.clearWarningHtml ? SAD.clearWarningHtml()
      : `<p>${T('This erases the saved codes and the snapshot taken with them. A real fault will come back.', 'ده هيمسح الأكواد المحفوظة وبيانات لحظتها، والعطل هيظهر تاني لو لسه موجود.')}</p><p><b>${T('Codes', 'الأكواد')}:</b> ${codes.join(', ') || '-'}</p>`;
    const ok = await SAD.confirmWrite({ title: T('Clear fault codes (Mode 04)', 'مسح أكواد الأعطال (مود ٤)'), confirmLabel: T('Clear codes', 'امسح الأكواد'), bodyHtml: body });
    if (!ok) return;
    /* read what the clear is about to erase, so the snapshot is complete */
    if (SAD.session.readReadiness) { try { SAD.readyResult = await SAD.session.readReadiness(); } catch (e) { SAD.softFail('readiness read', e); } }
    if (SAD.session.readFreeze) { try { SAD.freezeResult = await SAD.readFreeze(); } catch (e) { SAD.softFail('freeze read', e); } }
    const snap = SAD.snapshotClear ? SAD.snapshotClear('mode04') : null;
    if (snap) SAD.toast(T('Snapshot saved in the car history', 'اتحفظت لقطة كاملة في سجل العربية'));
    try {
      const r = await SAD.session.clearDTCs();
      SAD.audit({ action: 'Clear DTCs (mode 04)', module: 'ECM (all reachable)', oldValue: codes.join(',') || '(none)', newValue: r.ok ? '(cleared)' : 'no confirmation from ECU', result: r.ok ? 'ok' : 'unconfirmed' });
      await SAD.readCodes(true);
      /* a code that is still there after the clear was not a stale memory: say it plainly */
      const after = SAD.allDtcs().map((d) => d.code);
      const back = codes.filter((c) => after.indexOf(c) >= 0);
      SAD.clearReturn = back.length ? { codes: back, at: Date.now(), vehicleId: (SAD.vehicle() || {}).id || null } : null;
      /* the clear resets the readiness monitors; read them back so the user sees it */
      if (SAD.session.readReadiness) { try { SAD.readyResult = await SAD.session.readReadiness(); } catch (e) { SAD.readyResult = null; } }
      /* start following the car from this clear: drive, read again, verdict */
      if (SAD.resetStart) SAD.resetStart(codes);
      const rd = SAD.readyResult;
      if (snap) { snap.codesAfter = SAD.allDtcs().map((d) => d.code); snap.clearedAt = Date.now(); snap.clearedOk = !!r.ok; snap.readinessAfter = rd && rd.available ? { ready: rd.available.length - rd.notReady.length, total: rd.available.length } : null; SAD.save(); }
      const mon = rd && rd.available ? T(' Monitors now ' + (rd.available.length - rd.notReady.length) + '/' + rd.available.length + ' ready.', ' والفحوصات دلوقتي ' + (rd.available.length - rd.notReady.length) + '/' + rd.available.length + ' جاهزة.') : '';
      SAD.toast(r.ok ? T('Codes cleared. Re-scan to verify the repair.', 'تم مسح الأكواد. أعد الفحص للتأكد من الإصلاح.') + mon : T('No confirmation from the ECU.', 'لا يوجد تأكيد من الكمبيوتر.'), r.ok ? '' : 'bad');
      if (back.length) setTimeout(() => SAD.toast(T('The code came back after clearing: the fault is real.', 'الكود رجع بعد المسح: العطل حقيقي.'), 'bad'), 900);
    } catch (e) { SAD.audit({ action: 'Clear DTCs (mode 04)', module: 'ECM', oldValue: codes.join(','), newValue: 'error', result: 'error: ' + e.message }); SAD.toast(e.message, 'bad'); }
    SAD.render();
  }
  async function logRepair() {
    const v = SAD.vehicle(); const codes = SAD.allDtcs().map((d) => d.code);
    const html = `<label>${T('What was done', 'ما تم عمله')}<input id="r-desc"></label><label>${T('Part replaced (optional)', 'القطعة المستبدلة (اختياري)')}<input id="r-part"></label><label>${T('Cost (optional)', 'التكلفة (اختياري)')}<input id="r-cost" type="number" min="0"></label><label>${T('Odometer km', 'العداد كم')}<input id="r-odo" type="number" value="${esc(v.odo || '')}"></label>
      ${codes.length ? `<label>${T('Related code', 'الكود المرتبط')}<select id="r-code"><option value="">-</option>${codes.map((c) => `<option>${c}</option>`).join('')}</select></label>` : ''}
      ${SAD.session.kind === 'sim' ? `<label class="check"><input type="checkbox" id="r-sim" checked> ${T('Simulate this repair on the demo car (removes the fault)', 'نفّذ الإصلاح في سيارة التجربة (يزيل العطل)')}</label>` : ''}`;
    const p = SAD.modal({ title: T('Log a repair', 'تسجيل إصلاح'), html, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save', 'حفظ'), value: true, primary: true }] });
    const ok = await p; if (!ok) return;
    const F = SAD.modalFields || {}; const g = (id) => F[id] || '';
    const code = g('r-code'); const sim = { checked: !!F['r-sim'] };
    SAD.db.repairs.push({ id: SAD.uid(), vehicleId: v.id, ts: Date.now(), desc: g('r-desc'), part: g('r-part'), cost: +g('r-cost') || 0, odo: g('r-odo'), code });
    if (sim && sim.checked) { if (code) SAD.session.repair(code); else SAD.session.repairAll(); }
    SAD.audit({ action: 'Repair logged', module: '-', newValue: g('r-desc') + (g('r-part') ? ' / ' + g('r-part') : '') }); SAD.save(); SAD.toast(T('Repair logged', 'تم تسجيل الإصلاح'));
  }

  /* ---------------- ANALYSIS ---------------- */
  V.analysis = function (root) {
    if (!SAD.session && !SAD.lastScan()) { root.innerHTML = `<h1>${T('Analysis', 'التحليل')}</h1>` + needVehicle(); return; }
    const sc = SAD.lastScan();
    if (!sc) { root.innerHTML = `<h1>${T('Analysis', 'التحليل')}</h1><div class="card"><p>${T('Run a full scan first. The analysis uses the fault codes together with live data.', 'أجرِ فحصاً شاملاً أولاً. التحليل يستخدم الأكواد مع البيانات الحية.')}</p><a class="btn primary" href="#/diagnose">${T('Go to Diagnose', 'اذهب للتشخيص')}</a></div>`; return; }
    const an = SAD.engine.analyze(sc);
    root.innerHTML = `<div class="row between wrap"><h1>${T('Ranked technical analysis', 'التحليل الفني المرتب')}</h1><a class="btn" href="#/report/${sc.id}">${T('Printable report', 'تقرير للطباعة')}</a></div>
    ${SAD.relLinks([{ r: 'repair', en: 'Before / after sheet', ar: 'ورقة قبل وبعد الإصلاح' }, { r: 'freeze', en: 'Freeze frame', ar: 'إطار التجميد' }, { r: 'live', en: 'Live data', ar: 'البيانات الحية' }])}
    ${SAD.diag ? SAD.diag.html(sc, SAD.scansOf(sc.vehicleId), SAD.vehicle()) : ''}
    <section class="card rb"><b>${T('How the analysis works:', 'إزاي التحليل بيشتغل:')}</b> ${T('It analyses the codes with the live data on the phone, without internet. It only suggests probable causes: a cause becomes confirmed only when you mark its verification test as passed.', 'بيحلل الأكواد مع البيانات الحية على الموبايل، بدون نت. بيطلع احتمالات بس: السبب بيبقى مؤكد لما تحدد إن اختبار التحقق نجح.')}</section>
    <section class="card"><div class="row wrap"><span>${T('Scan', 'الفحص')}: ${SAD.fmtDateHTML(sc.ts)} ${sc.simulated ? SAD.tagSim() : ''}</span><span>${T('Overall confidence', 'الثقة العامة')}: <b>${{ none: T('n/a', 'لا يوجد'), low: T('Low', 'منخفضة'), medium: T('Medium', 'متوسطة'), high: T('High', 'عالية') }[an.overall]}</b></span><span class="muted">${an.hasLive ? T('Live data used', 'استُخدمت البيانات الحية') : T('Codes only: no live data in this scan', 'أكواد فقط: لا بيانات حية في هذا الفحص')}</span></div>
      ${an.warnings.map((w) => `<p class="note bad">⚠ ${esc(SAD.L(w))}</p>`).join('')}</section>
    ${an.causes.length ? an.causes.map((c, idx) => `<article class="card cause ${c.status}"><div class="row between wrap"><h3>${idx + 1}. ${esc(SAD.L(c.cause))}</h3>${c.status === 'confirmed' ? SAD.tagTestConfirmed() : SAD.tagProbable(c.level, c.score)}</div>
      <div class="meter"><i style="width:${c.score}%"></i></div>${SAD.egHTML ? SAD.egHTML(c.id) : ''}<p class="muted">${T('Related codes', 'الأكواد المرتبطة')}: ${c.codes.map((x) => `<span class="chip code">${x}</span>`).join(' ') || '-'}</p>
      ${c.evidence.length ? `<h4>${T('Evidence from live data and rules', 'الأدلة من البيانات الحية والقواعد')}</h4><ul>${c.evidence.map((e) => `<li>${e.kind === 'measured' ? '📊' : '📐'} ${esc(SAD.L(e))}</li>`).join('')}</ul>` : `<p class="muted">${T('No live-data evidence: the ranking is from the codes only.', 'مفيش دليل من البيانات الحية: الترتيب على الأكواد بس.')}</p>`}
      <h4>${T('Verification test', 'اختبار التحقق')}</h4><p>${esc(SAD.L(c.cause.test))}</p>
      <div class="row wrap"><span>${T('Test result', 'نتيجة الاختبار')}:</span><button class="btn sm ${c.tested === 'pass' ? 'primary' : ''}" data-t="pass" data-c="${c.id}">${T('Passed (cause confirmed)', 'نجح (السبب مؤكد)')}</button><button class="btn sm ${c.tested === 'fail' ? 'danger' : ''}" data-t="fail" data-c="${c.id}">${T('Failed (ruled out)', 'فشل (مستبعد)')}</button><button class="btn sm" data-t="" data-c="${c.id}">${T('Not tested', 'لم يُختبر')}</button></div>
      <h4>${T('Repair step', 'خطوة الإصلاح')}</h4><p>${esc(SAD.L(c.cause.fix))}</p><p class="muted">${T('Inspect before replacing parts.', 'افحص قبل استبدال القطع.')}</p></article>`).join('') : `<div class="card good"><p>${T('Nothing to rank: no fault codes in this scan.', 'لا شيء للترتيب: لا توجد أكواد في هذا الفحص.')}</p></div>`}`;
    SAD.$$('[data-t]', root).forEach((b) => b.addEventListener('click', () => { sc.tests = sc.tests || {}; if (b.dataset.t) sc.tests[b.dataset.c] = b.dataset.t; else delete sc.tests[b.dataset.c]; SAD.save(); SAD.audit({ action: 'Verification test result', module: '-', oldValue: b.dataset.c, newValue: b.dataset.t || 'not tested' }); SAD.render(); }));
  };

  /* ---------------- LIVE ---------------- */
  V.live = function (root) {
    if (!SAD.session) { root.innerHTML = `<h1>${T('Live data', 'البيانات الحية')}</h1>` + needVehicle(); return; }
    const sup = SAD.session.info && SAD.session.info.supported; const ev = SAD.vehicle().fuel === 'ev';
    const sim = SAD.session.kind === 'sim';
    const avail = SAD.PIDS.concat(sim && ev ? SAD.PIDS_EV : []).filter((p) => p.custom || !sup || sup.indexOf(p.id) >= 0 || (sim && ev && p.id.startsWith('X')));
    const sel = SAD.livePidList();
    if (!window._chartSel) window._chartSel = ['0C', '05'];
    root.innerHTML = `<div class="row between wrap"><h1>${T('Live data', 'البيانات الحية')} ${SAD.session.simulated ? SAD.tagSim() : ''}</h1><div class="row wrap"><button class="btn ${SAD.live.rec ? 'danger' : 'primary'}" id="rec">${SAD.live.rec ? T('Stop recording', 'إيقاف التسجيل') : T('Record', 'تسجيل')}</button></div></div>
    ${SAD.batt12HTML ? SAD.batt12HTML() : ''}
    <section class="gauges" id="gauges">${sel.slice(0, 8).map((id) => SAD.ui.gaugeHTML(id)).join('')}</section>
    <section class="card"><div class="row between wrap"><h3>${T('Chart', 'الرسم البياني')}</h3><div id="legend" class="legend-lg"></div></div><canvas id="chart" class="chart"></canvas></section>
    <details class="card"><summary><b>${T('Choose readings', 'اختر القراءات')} (${sel.length})</b></summary><p class="muted">${T('More readings = slower refresh on a real adapter.', 'كلما زادت القراءات كان التحديث أبطأ على الوصلة الحقيقية.')}</p><div class="chips" id="pidpick">${avail.map((p) => `<label class="chip pick"><input type="checkbox" data-p="${p.id}" ${sel.indexOf(p.id) >= 0 ? 'checked' : ''}> ${esc(SAD.L(p))}</label>`).join('')}</div></details>
    <section class="card"><div class="tablewrap"><table id="ptable"><thead><tr><th>${T('Reading', 'القراءة')}</th><th>${T('Value', 'القيمة')}</th><th>${T('Min', 'أدنى')}</th><th>${T('Max', 'أعلى')}</th><th>${T('Chart', 'رسم')}</th></tr></thead><tbody></tbody></table></div></section>
    <section class="card"><h3>${T('Recordings and comparison', 'التسجيلات والمقارنة')}</h3>
      <div class="row wrap" style="align-items:center;gap:6px"><span class="small">${T('Save a sample every', 'سجّل عينة كل')}</span><select id="recsec" style="min-width:72px;width:auto">${[1, 2, 5, 10].map((s) => `<option value="${s}" ${(+((SAD.db.settings || {}).recSec) || 1) === s ? 'selected' : ''}>${SAD.lang === 'ar' ? SAD.arNum(s) : s}</option>`).join('')}</select><span class="small">${T('second(s)', 'ثانية')}</span></div>
      <p class="muted small">${T('The app keeps reading at its own pace; this only decides how often a line is stored. A longer interval fits a longer drive in the same space.', 'التطبيق بيفضل يقرأ بإيقاعه، والخيار ده بيحدد كل قد إيه بيتحفظ سطر. الفترة الأطول بتشيل مشوار أطول في نفس المساحة.')}</p>
      ${recList()}</section>`;
    $('#rec', root).addEventListener('click', () => { if (SAD.live.rec) SAD.stopRecording(); else SAD.startRecording(); SAD.render(); });
    SAD.$$('#pidpick input', root).forEach((i) => i.addEventListener('change', () => { const id = i.dataset.p; const set = new Set(SAD.live.pids); if (i.checked) set.add(id); else set.delete(id); SAD.live.pids = Array.from(set); SAD.live.extra.delete(id); SAD.render(); }));
    SAD.$$('[data-rdel]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.recordings = SAD.db.recordings.filter((r) => r.id !== b.dataset.rdel); SAD.save(); SAD.render(); }));
    SAD.$$('[data-rshare]', root).forEach((b) => b.addEventListener('click', () => { const r = SAD.db.recordings.find((x) => x.id === b.dataset.rshare); if (r) shareRec(r); }));
    const rs = $('#recsec', root);
    if (rs) rs.addEventListener('change', (e) => { SAD.db.settings.recSec = Math.max(1, +e.target.value || 1); SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); });
    const cmp = $('#rcmp', root); if (cmp) cmp.addEventListener('click', compareRecs);
    const draw = () => {
      const ids = SAD.livePidList().filter((id) => SAD.pidById(id)); const g = SAD.$$('.gauge', root);
      if (g.length !== Math.min(8, ids.length) || g.some((el, i) => el.dataset.pid !== ids[i])) { $('#gauges', root).innerHTML = ids.slice(0, 8).map((id) => SAD.ui.gaugeHTML(id)).join(''); }
      SAD.$$('.gauge', root).forEach((el) => SAD.ui.gaugeUpdate(el, el.dataset.pid, SAD.live.last[el.dataset.pid]));
      const cs = window._chartSel.filter((x) => ids.indexOf(x) >= 0); const series = cs.map((id) => ({ name: pName(id) + ' (' + SAD.pidById(id).unit + ')', data: SAD.live.buf[id] || [] }));
      const cv = $('#chart', root); if (cv) { SAD.ui.chart(cv, series.slice(0, 3), { len: 300 }); $('#legend', root).innerHTML = SAD.ui.legend(series); }
      $('#ptable tbody', root).innerHTML = ids.map((id) => { const p = SAD.pidById(id), b = (SAD.live.buf[id] || []).filter((x) => x != null), v = SAD.live.last[id]; const bad = SAD.live.alerts[id] != null; return `<tr class="${bad ? 'rowbad' : ''}"><td>${esc(SAD.L(p))}${p.simulated ? ' <small class="muted">(' + T('simulated', 'محاكاة') + ')</small>' : ''}</td><td><b>${SAD.n(v, Math.abs(v) < 100 ? 1 : 0)}</b> ${esc(p.unit)}</td><td>${b.length ? SAD.n(Math.min(...b), 1) : '-'}</td><td>${b.length ? SAD.n(Math.max(...b), 1) : '-'}</td><td><input type="checkbox" data-cs="${id}" ${window._chartSel.indexOf(id) >= 0 ? 'checked' : ''} aria-label="chart"></td></tr>`; }).join('');
      SAD.$$('[data-cs]', root).forEach((c) => (c.onchange = () => { const id = c.dataset.cs; const s = new Set(window._chartSel); if (c.checked) s.add(id); else s.delete(id); window._chartSel = Array.from(s).slice(-3); draw(); }));
    };
    SAD.views._live = draw; draw();
  };
  /* a recording as a file: the samples with their time and every reading, so a workshop can keep it
     or open it in a spreadsheet. Plain CSV, the app's own names in the header. */
  function csvOf(r) {
    const pids = (r.pids || []).filter((id) => SAD.pidById(id));
    const name = (id) => { const p = SAD.pidById(id); return (p ? (SAD.lang === 'ar' ? p.ar : p.en) : id) + (p && p.unit ? ' (' + p.unit + ')' : ''); };
    const head = ['t_s'].concat(pids.map((id) => '"' + name(id).replace(/"/g, '""') + '"'));
    const rows = (r.samples || []).map((x) => [Math.round(x.t / 100) / 10].concat(pids.map((id) => { const v = x.v[id]; return v == null ? '' : Math.round(v * 1000) / 1000; })));
    return '\ufeff' + [head.join(',')].concat(rows.map((row) => row.join(','))).join('\r\n');
  }
  async function shareRec(r) {
    const csv = csvOf(r);
    const fname = 'smart-auto-doctor-' + new Date(r.ts).toISOString().slice(0, 10) + '.csv';
    try {
      const file = new File([csv], fname, { type: 'text/csv' });
      if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: r.name || fname }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    SAD.download(fname, csv, 'text/csv');
    SAD.toast(T('The file is in your downloads', 'الملف في التنزيلات'));
  }
  function recList() {
    const v = SAD.vehicle(); const rs = SAD.db.recordings.filter((r) => r.vehicleId === v.id);
    if (!rs.length) return `<p class="muted">${T('No recordings yet. Press Record, drive or idle for a while, then stop.', 'لا توجد تسجيلات. اضغط تسجيل، وقُد السيارة أو اترك المحرك دائراً لبعض الوقت، ثم أوقف.')}</p>`;
    return `<div class="tablewrap"><table><thead><tr><th></th><th>${T('Name', 'الاسم')}</th><th>${T('Samples', 'عينات')}</th><th></th></tr></thead><tbody>${rs.map((r) => `<tr><td><input type="checkbox" data-rc="${r.id}"></td><td>${esc(r.name)} ${r.simulated ? SAD.tagSim() : ''}</td><td>${r.samples.length}</td><td class="row wrap"><button class="btn sm" data-rshare="${r.id}">${T('Share as CSV', 'شارك CSV')}</button><button class="btn sm" data-rdel="${r.id}">${T('Delete', 'حذف')}</button></td></tr>`).join('')}</tbody></table></div><button class="btn" id="rcmp">${T('Compare selected (pick 2)', 'قارن المحدد (اختر ٢)')}</button><div id="rcout"></div>`;
  }
  function compareRecs() {
    const ids = SAD.$$('[data-rc]:checked').map((c) => c.dataset.rc); if (ids.length !== 2) { SAD.toast(T('Select exactly two recordings', 'اختر تسجيلين فقط'), 'bad'); return; }
    const [a, b] = ids.map((id) => SAD.db.recordings.find((r) => r.id === id)); const common = a.pids.filter((p) => b.pids.indexOf(p) >= 0);
    const out = $('#rcout'); const pid = window._cmpPid && common.indexOf(window._cmpPid) >= 0 ? window._cmpPid : common[0];
    const col = (r, id) => r.samples.map((s) => s.v[id]);
    const st = (arr) => { const x = arr.filter((v) => v != null); return x.length ? { avg: x.reduce((p, q) => p + q, 0) / x.length, min: Math.min(...x), max: Math.max(...x) } : null; };
    out.innerHTML = `<label>${T('Reading', 'القراءة')}: <select id="cmpsel">${common.map((p) => `<option value="${p}" ${p === pid ? 'selected' : ''}>${esc(pName(p))}</option>`).join('')}</select></label><canvas id="cmpc" class="chart"></canvas><div id="cmpl"></div>
    <div class="tablewrap"><table><thead><tr><th>${T('Reading', 'القراءة')}</th><th>${esc(a.name)} (avg)</th><th>${esc(b.name)} (avg)</th><th>Δ</th></tr></thead><tbody>${common.map((p) => { const x = st(col(a, p)), y = st(col(b, p)); if (!x || !y) return ''; return `<tr><td>${esc(pName(p))}</td><td>${SAD.n(x.avg, 1)}</td><td>${SAD.n(y.avg, 1)}</td><td>${SAD.n(y.avg - x.avg, 1)}</td></tr>`; }).join('')}</tbody></table></div>`;
    const draw = (p) => { const series = [{ name: a.name, data: col(a, p) }, { name: b.name, data: col(b, p) }]; SAD.ui.chart($('#cmpc'), series, { len: Math.max(a.samples.length, b.samples.length) }); $('#cmpl').innerHTML = SAD.ui.legend(series); };
    draw(pid); $('#cmpsel').onchange = (e) => { window._cmpPid = e.target.value; draw(e.target.value); };
  }
})();
