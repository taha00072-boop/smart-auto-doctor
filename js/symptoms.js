/* Guided symptom wizards: a few questions, then what to check first. No diagnosis is claimed. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  /* each symptom: id, name, questions [text, {answer: {advice, codes}}] */
  const S = [
    { id: 'rough', en: 'Rough idle or shaking while stopped', ar: 'اهتزاز أو رجّة والمحرك واقف',
      q: [
        [['Does it shake more when cold, and calm down when warm?', 'بيرجّ أكتر والمحرك بارد ويهدى لما يسخن؟'], { yes: 'misfire', no: 'vacuum' }],
        [['Is the engine light on?', 'لمبة المحرك شغالة؟'], { yes: 'codes', no: 'mounts' }],
        [['Did it start after refuelling or after washing the engine?', 'بدأت بعد تفويل بنزين أو بعد غسيل المحرك؟'], { yes: 'fuel', no: 'mounts' }]
      ] },
    { id: 'nostart', en: 'Engine cranks but does not start', ar: 'المارش بيلف والمحرك مش بيدور',
      q: [
        [['Does the engine turn over at normal speed, not slow?', 'المارش بيلف بسرعة عادية مش بطيء؟'], { yes: 'fuel', no: 'battery' }],
        [['Can you hear the fuel pump for two seconds when you turn the key on?', 'بتسمع طرمبة البنزين ثانيتين لما تفتح الكونتاكت؟'], { yes: 'ignition', no: 'pump' }]
      ] },
    { id: 'overheat', en: 'Temperature rises or the gauge goes high', ar: 'الحرارة بتعلى أو المؤشر بيطلع',
      q: [
        [['Is the coolant level low, or do you see a leak?', 'مياه التبريد ناقصة أو في تسريب باين؟'], { yes: 'leak', no: 'fan' }],
        [['Does the fan come on when the temperature rises?', 'المراوح بتشتغل لما الحرارة تعلى؟'], { yes: 'thermo', no: 'fan' }]
      ] },
    { id: 'power', en: 'Loss of power or hesitation when accelerating', ar: 'ضعف سحب أو تقطيع وقت التسريع',
      q: [
        [['Does it happen at one speed range only?', 'بيحصل في نطاق سرعة معين بس؟'], { yes: 'ignition', no: 'fuel' }],
        [['Is there black smoke or a strong fuel smell?', 'في دخان أسود أو ريحة بنزين قوية؟'], { yes: 'rich', no: 'air' }]
      ] },
    { id: 'smoke', en: 'Smoke from the exhaust', ar: 'دخان من الشكمان',
      q: [
        [['What colour is it?', 'لونه إيه؟'], { white: 'coolant', blue: 'oil', black: 'rich' }]
      ] },
    { id: 'ac', en: 'Air conditioning not cold', ar: 'التكييف مش بيسقع',
      q: [
        [['Does the compressor click on when you switch the AC on?', 'الكمبروسر بيفصل ويشتغل لما تشغل التكييف؟'], { yes: 'gas', no: 'power' }],
        [['Is the cooling fan running while the AC is on?', 'مروحة التبريد شغالة والتكييف شغال؟'], { yes: 'gas', no: 'fan' }]
      ] }
  ];
  const A = {
    misfire: [T('Start with the spark plugs and coils, and read the codes: a misfire code names the cylinder.', 'ابدأ بالبوجيهات والكويلات، واقرأ الأكواد: كود الميسفاير بيسمّي الأسطوانة.'), ['P0300', 'P0301', 'P0302', 'P0303', 'P0304']],
    vacuum: [T('Look for an air leak after the air meter: hoses, intake gasket, brake booster hose. Long fuel trim at idle tells you a lot.', 'دوّر على تسريب هوا بعد حساس الهواء: الخراطيم وجوان المانيفولد وخرطوم السيرفو. تصحيح الوقود الطويل على السلانسيه بيقولك كتير.'), ['P0171', 'P0174']],
    codes: [T('Read the codes first, then work from what the car actually reported.', 'اقرأ الأكواد الأول، وبعدين اشتغل على اللي العربية قالته فعلاً.'), []],
    mounts: [T('If the engine is smooth but the car shakes, look at the engine and gearbox mounts, and at the exhaust touching the body.', 'لو المحرك ناعم والعربية بترجّ، بص على كراسي المحرك والفتيس، وعلى الشكمان لامس الجسم.'), []],
    fuel: [T('Bad fuel or water in the tank shows up as a lean or rich mixture. Finish the tank, fill from a known station, and read the fuel trims.', 'بنزين وحش أو مياه في التنك بيبان كخليط فقير أو غني. خلّص التنك، فوّل من محطة معروفة، واقرأ تصحيحات الوقود.'), ['P0171', 'P0172']],
    battery: [T('A slow crank is a battery or cable problem before anything else: check the battery, the earth strap and the starter cable.', 'الدوارة البطيئة مشكلة بطارية أو كابل قبل أي حاجة: افحص البطارية وشريط الأرضي وكابل المارش.'), []],
    pump: [T('No pump sound points at the pump, its relay or its fuse. Check the fuse and relay first, then the pump pressure.', 'مفيش صوت طرمبة بيشاور على الطرمبة أو الكتاوت أو الفيوز. افحص الفيوز والكتاوت الأول، وبعدين ضغط الطرمبة.'), []],
    ignition: [T('Check for spark at a plug while cranking, and read the codes for a crank or cam sensor.', 'افحص وجود شرارة في بوجيه وانت بتدوّر، واقرأ الأكواد عشان حساس المرفق أو الكامات.'), ['P0335', 'P0340']],
    leak: [T('Find the leak before adding anything: a pressure test on the cooling system shows where it goes.', 'لاقي التسريب قبل ما تضيف أي حاجة: اختبار ضغط على دورة التبريد بيبين رايح فين.'), []],
    fan: [T('The fan not coming on points at the fan relay, the fan itself or its temperature switch.', 'المراوح مش بتشتغل بيشاور على كتاوت المراوح أو المراوح نفسها أو حساس الحرارة.'), []],
    thermo: [T('If the fan runs and the temperature still climbs, suspect the thermostat, a blocked radiator or a weak pump.', 'لو المراوح شغالة والحرارة لسه بتعلى، شك في الثرموستات أو الردياتير مسدود أو الطرمبة ضعيفة.'), ['P0128']],
    rich: [T('Black smoke or a fuel smell means too much fuel: air filter, air meter, injectors and the purge valve.', 'الدخان الأسود أو ريحة البنزين معناها وقود زيادة: فلتر الهواء وحساس الهواء والبخاخات وصمام التنفيس.'), ['P0172']],
    air: [T('Check the air filter and the intake for a blockage, and read the air meter reading at idle.', 'افحص فلتر الهواء والسحب لو في سدد، واقرأ حساس الهواء على السلانسيه.'), []],
    coolant: [T('White smoke that smells sweet is coolant burning: head gasket or a cracked head. Stop driving and pressure-test the cooling system.', 'الدخان الأبيض بريحة حلوة معناها مياه بتتحرق: جوان وش سلندر أو وش مشقوق. وقّف القيادة واعمل اختبار ضغط للتبريد.'), []],
    oil: [T('Blue smoke is oil burning: valve seals, piston rings or the turbo. Watch the oil level weekly.', 'الدخان الأزرق معناها زيت بيتحرق: جلد الصبابات أو الشنابر أو التيربو. راقب مستوى الزيت كل أسبوع.'), []],
    gas: [T('If the compressor runs and the air is warm, the gas charge or the condenser fan is the usual reason. A workshop gauges test settles it.', 'لو الكمبروسر شغال والهوا سخن، الشحنة أو مروحة الكوندنسر هما السبب المعتاد. اختبار بمقاييس في ورشة بيحسم الموضوع.'), []],
    power: [T('No compressor click points at the clutch, its fuse or the pressure switch.', 'مفيش فصل للكمبروسر بيشاور على الكلتش أو الفيوز أو مفتاح الضغط.'), []]
  };
  let cur = null, answers = {};
  V.symptom = function (root, id) {
    if (id && id !== cur) { cur = id; answers = {}; }
    const sym = S.find((x) => x.id === cur);
    if (!sym) {
      root.innerHTML = `<h1>${T('What is the car doing?', 'العربية بتعمل إيه؟')}</h1>
      <section class="card"><div class="row wrap" style="align-items:center;gap:.7rem">${SAD.mascot ? SAD.mascot(64) : ''}<p style="flex:1;min-width:180px;margin:0">${T('Pick the closest symptom. The app asks two or three questions, then tells you what to check first and which codes to look for. It does not name a faulty part from a symptom.', 'اختار أقرب عرض. التطبيق بيسأل سؤالين أو تلاتة، وبعدين يقولك تبدأ بإيه وأنهي أكواد تدور عليها. مش بيسمّي قطعة بايظة من عرض.')}</p></div>
      ${S.map((x) => `<a class="card tile" href="#/symptom/${x.id}" style="text-decoration:none">${SAD.icon('pulse', 'ti')}<b>${esc(T(x.en, x.ar))}</b><small>${x.q.length} ${T(x.q.length === 1 ? 'question' : 'questions', x.q.length === 1 ? 'سؤال' : 'أسئلة')}</small></a>`).join('')}</section>`;
      return;
    }
    const done = sym.q.every((_, i) => answers[i]);
    root.innerHTML = `<h1>${esc(T(sym.en, sym.ar))}</h1><section class="card"><div class="row" style="align-items:center;gap:.6rem">${SAD.mascot ? SAD.mascot(48) : ''}<p class="muted small" style="margin:0">${T('Answer, and the apprentice tells you what to check first.', 'جاوب، وصبي الورشة يقولك تبدأ بإيه.')}</p></div>
      ${sym.q.map(([q, opts], i) => `<div class="acard"><p><b>${i + 1}. ${esc(T(q[0], q[1]))}</b></p><div class="row wrap">${Object.keys(opts).map((k) => `<button class="btn sm ${answers[i] === k ? 'primary' : ''}" data-q="${i}" data-a="${k}">${esc(T({ yes: 'Yes', no: 'No', white: 'White', blue: 'Blue', black: 'Black' }[k], { yes: 'أيوه', no: 'لأ', white: 'أبيض', blue: 'أزرق', black: 'أسود' }[k]))}</button>`).join('')}</div></div>`).join('')}
      ${done ? `<h4>${T('What to check first', 'تبدأ بإيه')}</h4>${sym.q.map((_, i) => { const a = A[sym.q[i][1][answers[i]]]; if (!a) return ''; return `<div class="acard"><p>${esc(a[0])}</p>${a[1].length ? `<p class="muted small">${T('Codes to look for', 'أكواد تدور عليها')}: <bdi dir="ltr" style="unicode-bidi:isolate">${a[1].map((c) => `<b class="code">${c}</b>`).join(' ')}</bdi></p>` : ''}</div>`; }).join('')}
        <p class="note warn">${T('This is a starting point from the answers you gave, not a diagnosis. Confirm with a test or a scan before replacing any part.', 'دي نقطة بداية من إجاباتك، مش تشخيص. أكّدها باختبار أو فحص قبل ما تبدّل أي قطعة.')}</p>
        <div class="row wrap noprint"><button class="btn" id="sreset">${T('Start over', 'من الأول')}</button><a class="btn" href="#/diagnose">${T('Read the codes', 'اقرأ الأكواد')}</a></div>` : `<p class="muted small">${T('Answer the questions and the advice appears here.', 'جاوب على الأسئلة والنصيحة هتظهر هنا.')}</p>`}
    </section>`;
    SAD.$$('[data-q]', root).forEach((b) => b.addEventListener('click', () => { answers[+b.dataset.q] = b.dataset.a; SAD.render(); }));
    const rs = $('#sreset', root); if (rs) rs.addEventListener('click', () => { answers = {}; SAD.render(); });
  };
  SAD.addTile('symptom', 'search', 'Symptoms', 'الأعراض', 'Answer a few questions', 'جاوب على كام سؤال', 15);
})();
