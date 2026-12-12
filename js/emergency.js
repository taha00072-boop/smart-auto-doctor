/* Emergency guide: what to do in the first minute, in the driver's own language.
   No diagnosis, no diagnosis-like guessing, no network. The three numbers are the
   Egyptian ones and they open the phone's dialler; the app never calls by itself. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  const NUMBERS = [
    { ar: 'الشرطة', en: 'Police', n: '122' },
    { ar: 'الإسعاف', en: 'Ambulance', n: '123' },
    { ar: 'المطافي', en: 'Fire', n: '180' }
  ];

  /* every item: what it looks like, what to do now, what not to do, and when to stop and ask */
  const CASES = [
    { id: 'tyre', ar: 'العجلة فرقعت', en: 'A tyre blows out',
      when: ['صوت فرقعة والعربية سحبت على ناحية واحدة', 'الدركسيون بقى تقيل وميل'],
      do: ['امسك الدركسيون بإيدك الاتنين وثبته: متلفّش عكس السحب', 'شيل رجلك من البنزين بالراحة، ومتضربش فرامل مرة واحدة', 'سيّب العربية تنزل سرعتها لوحدها، وبعد كده فرملة هادية', 'ولوّح على اليمين واقف في مكان بعيد عن الطريق، وشغّل الإنذار'],
      dont: ['متفرملش بقوة: العربية تلف', 'متحاولش تصلّح العجلة على الطريق السريع'],
      ask: 'لو مش عارف تغيّر العجلة بأمان، اتصل بالمساعدة على الطريق أو بالنجدة.',
      whenEn: ['A bang, and the car pulls to one side', 'The steering feels heavy and the car leans'],
      doEn: ['Hold the wheel with both hands and keep it steady: do not steer against the pull', 'Take your foot off the accelerator gently, and do not hit the brakes in one go', 'Let the car slow down on its own, then brake gently', 'Signal right and stop well away from the road, and switch on the hazard lights'],
      dontEn: ['Do not brake hard: the car will spin', 'Do not try to change the wheel on the motorway'],
      askEn: 'If you cannot change the wheel safely, call roadside assistance or the police.' },
    { id: 'brakes', ar: 'الفرامل مش بتستجيب', en: 'The brakes do not respond',
      when: ['الدواسة بتنزل للأرض من غير مقاومة', 'الدواسة طرية والعربية مش بتقف'],
      do: ['اضرب الدواسة كذا مرة بسرعة: ممكن يرجّع الضغط', 'انزل غيار واطي بالراحة، ولو أوتوماتيك حط على 2 أو 1', 'استخدم فرامل اليد بالراحة، مش مرة واحدة', 'لو فيه رصيف أو رملة ناعمة، استخدمها تنزّل السرعة'],
      dont: ['متطفيش الموتور وانت ماشي: الدركسيون والباور هيتقلوا', 'متحاولش تكمل للورشة'],
      ask: 'لو الدواسة نزلت للأرض، العربية محتاجة ونش. متسوقهاش.',
      whenEn: ['The pedal goes to the floor with no resistance', 'The pedal is soft and the car does not stop'],
      doEn: ['Pump the pedal a few times quickly: it may bring the pressure back', 'Shift down gently, and on an automatic put it in 2 or 1', 'Use the handbrake gently, not all at once', 'If there is a kerb or soft sand, use it to slow down'],
      dontEn: ['Do not switch the engine off while moving: the steering and the power assist will go heavy', 'Do not try to carry on to the workshop'],
      askEn: 'If the pedal has gone to the floor, the car needs a tow truck. Do not drive it.' },
    { id: 'heat', ar: 'العربية سخنت', en: 'The engine is overheating',
      when: ['مؤشر الحرارة على الآخر', 'بخار أو مية بتنقط من تحت الكبوت'],
      do: ['شيل رجلك من البنزين وابعد عن الطريق واقف', 'اقفل التكييف، ولو الجو مش حر شغّل التدفئة شوية: بتسحب حرارة من الموتور', 'سيب الموتور يبرد على الأقل ربع ساعة قبل ما تفتح الكبوت', 'بعد ما يبرد خالص، شوف المية في الخزان'],
      dont: ['متفتحش غطاء الردياتير وهو سخن: البخار بيحرق', 'متحطش مية باردة على موتور سخن'],
      ask: 'لو المية بتنقص تاني بعد ما زوّدت، فيه تسريب ومحتاج ميكانيكي.',
      whenEn: ['The temperature gauge is at the top', 'Steam or water dripping from under the bonnet'],
      doEn: ['Take your foot off the accelerator and pull off the road to a stop', 'Switch off the air conditioning, and if it is not hot outside turn the heater on a little: it pulls heat out of the engine', 'Let the engine cool for at least a quarter of an hour before you open the bonnet', 'Once it is fully cool, check the water in the tank'],
      dontEn: ['Do not open the radiator cap while it is hot: the steam burns', 'Do not pour cold water on a hot engine'],
      askEn: 'If the water drops again after you top it up, there is a leak and it needs a mechanic.' },
    { id: 'oil', ar: 'لمبة الزيت الحمرا نورت', en: 'The red oil lamp is on',
      when: ['لمبة الزيت نورت والعربية ماشية', 'صوت الموتور بقى أعلى وخشن'],
      do: ['اقف في أمان في أول مكان وقفل الموتور', 'استنى دقيقتين، وبعدين شوف مقياس الزيت', 'لو ناقص زوّد زيت من نفس النوع لو معاك', 'لو اللمبة نورت تاني بعد الزيادة، متكملش'],
      dont: ['متكملش سواقة واللمبة منوّرة: الموتور بيتلف', 'متخلطش أنواع زيت مختلفة'],
      ask: 'لو اللمبة رجعت بعد الزيادة، العربية محتاجة ونش.',
      whenEn: ['The oil lamp came on while driving', 'The engine got louder and rougher'],
      doEn: ['Stop safely at the first place you can and switch the engine off', 'Wait two minutes, then check the dipstick', 'If it is low, top up with the same kind of oil if you have it', 'If the lamp comes on again after topping up, do not carry on'],
      dontEn: ['Do not keep driving with the lamp on: the engine will seize', 'Do not mix different kinds of oil'],
      askEn: 'If the lamp came back after topping up, the car needs a tow truck.' },
    { id: 'stall', ar: 'العربية وقفت في الطريق', en: 'The car stops on the road',
      when: ['الموتور بطل ومش راضي يدور', 'العربية وقفت في نص الطريق'],
      do: ['شغّل الفلاشر وحاول تزقها بعيد عن الحارات', 'شغّل الإنذار (الفلاشر)', 'انزل من ناحية الرصيف، مش من ناحية الطريق', 'حط المثلث العاكس ورا العربية على مسافة كافية'],
      dont: ['متقفش ورا العربية في الحارة', 'متحاولش تدوّر العربية وهي في نص الطريق'],
      ask: 'لو مش قادر تحركها، اتصل بالنجدة أو المساعدة على الطريق.',
      whenEn: ['The engine cut out and will not start', 'The car stopped in the middle of the road'],
      doEn: ['Switch on the hazards and try to push it clear of the lanes', 'Switch on the hazard lights', 'Get out on the pavement side, not the road side', 'Put the warning triangle behind the car at a safe distance'],
      dontEn: ['Do not stand behind the car in the lane', 'Do not try to start it in the middle of the road'],
      askEn: 'If you cannot move it, call the police or roadside assistance.' },
    { id: 'smoke', ar: 'دخان أو ريحة شياط', en: 'Smoke or a burning smell',
      when: ['دخان من الكبوت', 'ريحة شياط أو بلاستيك محروق'],
      do: ['اقف على طول واقفل الموتور', 'انزل وابعد عن العربية، وخلي الناس بعيدين عنها', 'لو الدخان من الكاوتش ابعده عن أي حاجة بتولّع', 'لو اللهب كبير، متحاولش تطفيه بنفسك'],
      dont: ['متفتحش الكبوت لو فيه لهب: الهوا بيولّع النار', 'متستخدمش مية على حريق كهربائي'],
      ask: 'اتصل بالمطافي على 180 لو فيه لهب أو دخان كتير.',
      whenEn: ['Smoke from the bonnet', 'A smell of burning rubber or plastic'],
      doEn: ['Stop at once and switch the engine off', 'Get out and away from the car, and keep people away from it', 'If the smoke is from a tyre, keep it away from anything that can catch fire', 'If the flames are big, do not try to put them out yourself'],
      dontEn: ['Do not open the bonnet if there are flames: the air feeds the fire', 'Do not use water on an electrical fire'],
      askEn: 'Call the fire service on 180 if there are flames or a lot of smoke.' },
    { id: 'water', ar: 'العربية دخلت مياه', en: 'The car is in water',
      when: ['مية غمرت نص العربية أو أكتر', 'الموتور بطل وانت في المياه'],
      do: ['متدورش العربية تاني لو المية وصلت للشكمان أو الموتور', 'انزل وابعد عن المياه لو ينفع بأمان', 'لو المياه بتعلى، اطلب مساعدة على طول', 'بعد ما تطلع من المياه، متدورش غير بعد فحص'],
      dont: ['متدوّرش العربية وهي في المياه: المية بتدخل الموتور', 'متحاولش تشيل العربية بنفسك'],
      ask: 'عربية دخلت مياه محتاجة فحص قبل التشغيل، حتى لو دارت.',
      whenEn: ['Water has covered half the car or more', 'The engine cut out while you are in the water'],
      doEn: ['Do not start the car again if the water reached the exhaust or the engine', 'Get out and away from the water if it is safe to do so', 'If the water is rising, call for help straight away', 'Once you are out of the water, do not start it until it has been checked'],
      dontEn: ['Do not start the car while it is in the water: water gets into the engine', 'Do not try to pull the car out yourself'],
      askEn: 'A car that has been in water needs a check before it is started, even if it started.' },
    { id: 'crash', ar: 'حادثة', en: 'A crash',
      when: ['خبطة أو تصادم', 'العربية اتقلبت أو الأيرباج فتح'],
      do: ['اتأكد إن الناس بخير الأول، واتصل بالإسعاف لو فيه مصاب', 'شغّل الفلاشر وابعد عن الطريق لو تقدر', 'صوّر مكان الحادث والعربيات قبل ما تتحرك لو الوضع آمن', 'خد بيانات الطرف التاني وشهود لو موجودين'],
      dont: ['متحركش حد مصاب إلا لو فيه خطر حريق', 'متمشيش من المكان قبل ما تتأكد إن كله بخير'],
      ask: 'لو فيه إصابات اتصل بالإسعاف على 123، والشرطة على 122.',
      whenEn: ['A knock or a collision', 'The car rolled over or the airbag went off'],
      doEn: ['Make sure people are alright first, and call an ambulance if anyone is hurt', 'Switch on the hazards and get away from the road if you can', 'Photograph the scene and the cars before they move, if it is safe', 'Take the other party details and any witnesses'],
      dontEn: ['Do not move anyone who is injured unless there is a risk of fire', 'Do not leave the place before you are sure everyone is alright'],
      askEn: 'If anyone is hurt call an ambulance on 123, and the police on 122.' }
  ];

  V.emergency = function (root) {
    root.innerHTML = `<h1>${T('Emergency', 'الطوارئ')}</h1>
      <section class="card"><p>${T('What to do in the first minute. Read the card that matches what is happening now.', 'تعمل إيه في أول دقيقة. افتح الكارت اللي يشبه اللي بيحصل دلوقتي.')}</p>
        <div class="row wrap">${NUMBERS.map((x) => `<a class="btn sm" href="tel:${x.n}">${esc(T(x.en, x.ar))} <bdi>${x.n}</bdi></a>`).join('')}</div>
        <p class="muted small">${T('These are the Egyptian numbers. The app only opens the dialler: it does not call, and it does not send anything.', 'دي أرقام مصر. التطبيق بيفتح لوحة الاتصال بس: مش بيتصل ومش بيبعت حاجة.')}</p></section>
      <section class="card"><h3>${T('What is happening', 'اللي بيحصل')}</h3>
        ${CASES.map((c) => `<details class="em-c"><summary><b>${esc(T(c.en, c.ar))}</b></summary>
          <p class="muted small">${T('You may notice', 'ممكن تلاحظ')}: ${esc((SAD.lang === 'ar' ? c.when : (c.whenEn || c.when)).join(' · '))}</p>
          <p><b>${T('Now', 'دلوقتي')}</b></p><ol class="em-do">${(SAD.lang === 'ar' ? c.do : (c.doEn || c.do)).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
          <p><b>${T('Do not', 'متعملش')}</b></p><ul class="em-no">${(SAD.lang === 'ar' ? c.dont : (c.dontEn || c.dont)).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <p class="note warn">${esc(SAD.lang === 'ar' ? c.ask : (c.askEn || c.ask))}</p></details>`).join('')}</section>
      <section class="card"><h4>${T('What this is not', 'ده مش إيه')}</h4><p class="muted small">${T('A guide for the first minute, not a repair and not a diagnosis. If a life is in danger, the phone call comes before anything on this screen.', 'دليل لأول دقيقة، مش إصلاح ومش تشخيص. لو فيه خطر على حد، الاتصال بيجي قبل أي حاجة على الشاشة دي.')}</p></section>`;
  };

  SAD.addTile('emergency', 'shield', 'Emergency', 'الطوارئ', 'First minute, step by step', 'أول دقيقة خطوة بخطوة', 13);
})();
