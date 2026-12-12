/* Ask the mechanic: the conversation layer, on top of the offline library in askmech.js.
   A broad question gets one narrowing question with tappable options drawn from the topic's
   own branches; the answer after it is the precise one. A precise question goes straight
   through. No network, no model, no server: every option leads to a cause, a test and a fix
   that already exist in the library, and nothing here invents a cause the library does not have. */
(function () {
  const SAD = window.SAD, T = SAD.T;
  const norm = (s) => (SAD.askMech && SAD.askMech.normalize ? SAD.askMech.normalize(s) : String(s || '').toLowerCase());
  const cause = (id) => (SAD.CAUSES || {})[id] || null;

  /* ---- the branches: a broad question, the one question that narrows it, and where each
     answer lands. `causes` names ids that exist in SAD.CAUSES; `to` hands the answer to a
     library intent; `say` hands it to the library as a phrase; `note` is a decision with no
     cause attached (safety answers), and it never claims a cause the library does not hold. ---- */
  const BR = [
    { id: 'overheat',
      keys: ['بيسخن', 'بتسخن', 'سخونه', 'سخونة', 'حراره', 'حرارة', 'الميه بتغلي', 'المية بتغلي', 'مؤشر الحراره', 'مؤشر الحرارة', 'overheat', 'overheating'],
      q: { ar: 'العربية بتسخن. ده بيحصل امتى بالظبط؟', en: 'The car overheats. When exactly does it happen?' },
      opts: [
        { ar: 'وانا واقف والمكنة دايرة', en: 'Standing still with the engine running', keys: ['واقف', 'وقوف', 'سلانسيه'],
          lead: { ar: 'سخونة وانت واقف والمكنة دايرة، والهوا مش بيعدي على الردياتير: ده بيشاور على المروحة أو الترموستات أو مياه ناقصة.',
            en: 'Overheating at a standstill, with no air moving through the radiator, points at the fan, the thermostat or a low coolant level.' },
          causes: ['fan', 'thermo', 'coolant'] },
        { ar: 'وانا ماشي على الطريق', en: 'While driving', keys: ['ماشي', 'على الطريق'],
          lead: { ar: 'لو بتسخن وانت ماشي والهوا بيعدي على الردياتير، فالمشكلة مش في المروحة: دي غالبًا دورة التبريد نفسها.',
            en: 'If it heats up while driving, with air already flowing through the radiator, the fan is not the suspect: the cooling circuit itself is.' },
          causes: ['coolant', 'thermo', 'fan'] },
        { ar: 'في الزحمة والوقوف الطويل', en: 'In traffic and long stops', keys: ['زحمه', 'زحمة'],
          lead: { ar: 'في الزحمة العربية بتقف والهوا بيقل، فأي ضعف في المروحة أو كهرباها بيبان فيها الأول.',
            en: 'In traffic the car stands still and the airflow drops, so any weakness in the fan or its wiring shows up there first.' },
          causes: ['fan', 'coolant', 'ect'] },
        { ar: 'الصبح قبل ما تسخن', en: 'In the morning, before it warms up', keys: ['الصبح', 'بارده', 'باردة'],
          lead: { ar: 'سخونة قبل ما المكنة تسخن أصلًا بتحط الترموستات وحساس الحرارة قبل المروحة.',
            en: 'Heat before the engine has warmed up puts the thermostat and the temperature sensor ahead of the fan.' },
          causes: ['thermo', 'ect', 'coolant'] }
      ] },
    { id: 'misfire',
      keys: ['رجه', 'رجة', 'بترعش', 'بترجف', 'تنتيش', 'تقطيع', 'ميسفاير', 'خشن', 'misfire', 'rough'],
      q: { ar: 'في رجة أو تقطيع. بيحصل امتى؟', en: 'There is a shake or a misfire. When does it happen?' },
      opts: [
        { ar: 'وانا واقف والمكنة دايرة', en: 'Standing still with the engine running', keys: ['واقف', 'سلانسيه'],
          lead: { ar: 'رجة على الوقوف من غير حمل بتحط تسريب الهوا والبوجيهات قبل أي حاجة تانية.',
            en: 'A shake at idle, with no load, puts an air leak and the plugs ahead of anything else.' },
          causes: ['vacuum', 'plug', 'maf_dirty'] },
        { ar: 'وانا بزود بنزين', en: 'When I press the accelerator', keys: ['بزود', 'تسارع', 'دعسه'],
          lead: { ar: 'لو الرجة بتزيد مع الدعسة، فالحمل بيكشف ضعف في الإشعال أو نقص في ضغط البنزين.',
            en: 'If the shake grows as you press, load is exposing weak ignition or low fuel pressure.' },
          causes: ['plug', 'coil', 'fuel_press'] },
        { ar: 'على سرعة ثابتة', en: 'At a steady speed', keys: ['ثابته', 'ثابتة'],
          lead: { ar: 'على سرعة ثابتة الإشعال والخلطة بيبانوا أوضح من أي حمل تاني.',
            en: 'At a steady speed, ignition and mixture faults show up more clearly than under any other load.' },
          causes: ['coil', 'plug', 'vacuum'] },
        { ar: 'أول ما أدور والمكنة باردة', en: 'Right after starting, engine cold', keys: ['بارده', 'باردة', 'اول ما ادور'],
          lead: { ar: 'في البرد الخليط بيتغير، وده بيبان فيه البوجيهات والتسريب أكتر من السخن.',
            en: 'When cold the mixture changes, and that exposes the plugs and any leak more than a warm engine does.' },
          causes: ['plug', 'compression', 'ect'] }
      ] },
    { id: 'weak',
      keys: ['مفيش سحب', 'بيسحب', 'ضعيف', 'بطه', 'بطة', 'تعليق', 'مش بيسحب', 'تسارع', 'weak', 'sluggish', 'no power'],
      q: { ar: 'ضعف السحب ده بيبان امتى؟', en: 'When does the loss of power show up?' },
      opts: [
        { ar: 'من أول ما بدور', en: 'From the first start', keys: ['الاول', 'اول ما'],
          lead: { ar: 'ضعف من الأول خالص بيحط الوقود والهوا في المقدمة، مش الكاتاليزر.',
            en: 'Weakness from the very first moment puts fuel and air first, not the catalyst.' },
          causes: ['fuel_press', 'maf_dirty', 'cat'] },
        { ar: 'بعد ما العربية تسخن', en: 'After the car warms up', keys: ['بعد ما تسخن', 'سخنت'],
          lead: { ar: 'لو الضعف بيظهر بعد التسخين، الكاتاليزر والحساسات بيتقدموا في الترتيب.',
            en: 'If the loss appears after warm-up, the catalyst and the sensors move up the list.' },
          causes: ['cat', 'o2_up', 'plug'] },
        { ar: 'على الطلعة والتاني', en: 'On pull-away and in second', keys: ['طلعه', 'طلعة'],
          lead: { ar: 'على الطلعة الحمل عالي، فالضعف هنا بيشاور على إشعال أو خلطة قبل أي حاجة.',
            en: 'Load is highest on pull-away, so weakness there points at ignition or mixture before anything else.' },
          causes: ['plug', 'vacuum', 'fuel_press'] },
        { ar: 'على سرعة عالية', en: 'At high speed', keys: ['سرعه عاليه', 'سرعة عالية', 'عاليه'],
          lead: { ar: 'على السرعات العالية الشك في انسداد العادم أو ضغط الوقود بيزيد.',
            en: 'At high speed the odds shift towards a restricted exhaust or fuel pressure.' },
          causes: ['cat', 'exh_leak', 'fuel_press'] }
      ] },
    { id: 'fueluse',
      keys: ['بتاكل بنزين', 'استهلاك', 'صرفيه', 'صرفية', 'بنزين كتير', 'fuel use', 'economy'],
      q: { ar: 'استهلاك البنزين زاد امتى؟', en: 'When did the fuel use go up?' },
      opts: [
        { ar: 'في الزحمة والوقوف بس', en: 'Only in traffic and at stops', keys: ['زحمه', 'زحمة', 'وقوف'],
          lead: { ar: 'في الزحمة الاستهلاك بيرتفع طبيعي، فالمهم إن الفرق يبقى واضح عن الأول.',
            en: 'In traffic, consumption rises on its own; what matters is a clear difference from before.' },
          causes: ['inj_dirty', 'maf_dirty', 'tyre_low'] },
        { ar: 'على الطريق السريع', en: 'On the open road', keys: ['طريق سريع', 'سريع'],
          lead: { ar: 'زيادة على الطريق السريع مش طبيعية، وبتشاور على خلطة أو كاتاليزر.',
            en: 'Higher use on the open road is not normal and points at mixture or the catalyst.' },
          causes: ['o2_up', 'maf_dirty', 'cat'] },
        { ar: 'زاد من فترة وبقى ثابت كده', en: 'It crept up over time and stayed there', keys: ['من فتره', 'من فترة', 'ثابت'],
          lead: { ar: 'الزيادة اللي بتثبت مع الوقت بتبقى أحيانًا كاوتش ناقص أو ترموستات بيفتح بدري.',
            en: 'A rise that settles in over time is sometimes low tyre pressure or a thermostat opening early.' },
          causes: ['tyre_low', 'thermo', 'inj_dirty'] },
        { ar: 'بعد صيانة أو تصليح', en: 'After a service or a repair', keys: ['صيانه', 'صيانة', 'تصليح'],
          lead: { ar: 'لو الزيادة بدأت بعد شغل في العربية، أول حاجة ترجع لها هي اللي اتلمست.' },
          note: { ar: 'قارن الاستهلاك قبل الشغل وبعده، ولو الفرق كبير ارجع للورشة اللي عملت الشغل تسألهم عملوا إيه بالظبط.',
            en: 'Compare the consumption before and after the work, and if the difference is big go back to the workshop and ask exactly what was done.' } }
      ] },
    { id: 'start',
      keys: ['ابدأ بايه', 'ابدأ منين', 'منين ابدأ', 'ابدأ فين', 'where do i start', 'where to start'],
      q: { ar: 'قبل ما نبدأ: عندك إيه دلوقتي؟', en: 'Before we start: what do you have right now?' },
      opts: [
        { ar: 'فيه كود على شاشة التشخيص', en: 'There is a code on the diagnose screen', keys: ['كود', 'شاشه'], to: 'read' },
        { ar: 'مفيش كود وعندي عرض', en: 'No code, but something feels wrong', keys: ['مفيش كود', 'عرض'],
          lead: { ar: 'مفيش كود معناها إن الكمبيوتر مش شايف عطل كهربائي مسجل، فالبداية تبقى من وصف العرض مش من المسح.' },
          note: { ar: 'اكتب لي العرض زي ما حاسس بيه: رجة، سخونة، ضعف سحب، صوت، دخان. وأنا أقولك النظام والأسباب والاختبار الأول.',
            en: 'Write the symptom the way you feel it: a shake, heat, weak pull, a noise, smoke. I will name the system, the causes and the first test.' },
          chips: ['رجة', 'بيسخن', 'مفيش سحب', 'تقطيع'] },
        { ar: 'مش عارف أوصّل الجهاز', en: 'I cannot connect the adapter', keys: ['اوصل', 'أوصل', 'الجهاز'], to: 'conn' },
        { ar: 'العربية مش بتدور خالص', en: 'The car does not start at all', keys: ['مش بتدور', 'مش بيدور'], say: 'مش بتدور' }
      ] },
    { id: 'brakes',
      keys: ['فرامل', 'الفرامل', 'دواسه الفرامل', 'دواسة الفرامل', 'بترعش في الفرامل', 'brake'],
      q: { ar: 'الفرامل فيها إيه بالظبط؟', en: 'What exactly is the brake doing?' },
      opts: [
        { ar: 'الدواسة واطية أو طرية', en: 'The pedal is low or soft', keys: ['واطيه', 'واطية', 'طريه', 'طرية'],
          lead: { ar: 'الدواسة الواطية أو الطرية مش كود: دي دورة الفرامل نفسها، زيت ناقص أو هوا في الدورة.' },
          note: { ar: 'متسوقش العربية كده. الفرامل آخر حاجة تتجرب على الطريق: عربية إنقاذ أو ميكانيكي، والزيت يتقاس قبل أي مشوار.',
            en: 'Do not drive it like this. Brakes are the last thing to test on the road: a tow or a mechanic, and the fluid level checked before any trip.' } },
        { ar: 'بترعش أو العربية بتحدف', en: 'It shakes or the car pulls to one side', keys: ['بترعش', 'بتحدف', 'حدف'],
          lead: { ar: 'الرعشة أو الحدفان بيربطوا بحساسات العجل والأقراص أكتر من دورة الزيت نفسها.',
            en: 'A shake or a pull links to the wheel sensors and the discs more than to the fluid circuit.' },
          causes: ['wheel_sens', 'tone_ring', 'abs_pump'] },
        { ar: 'لمبة الفرامل منورة على الطابلوة', en: 'The brake lamp is on', keys: ['لمبه', 'لمبة', 'منوره', 'منورة'],
          lead: { ar: 'اللمبة المنورة معناها إن النظام سجل عطل، والقراية اللي بعدها هي اللي تحدد السبب.',
            en: 'A lit lamp means the system stored a fault; the read that follows is what names the cause.' },
          causes: ['brake_sw', 'abs_pump', 'wheel_sens'] },
        { ar: 'صوت صفير أو صوت مع الفرملة', en: 'A squeal or a noise when braking', keys: ['صوت', 'صفير'],
          lead: { ar: 'الصوت غالبًا تيل خلص أو سطح القرص، وده مش كود بيتقرا من الكمبيوتر.' },
          note: { ar: 'بص على سماكة التيل. ولو الصوت معدني وحاد، قلل المشاوير لحد ما يتشاف.',
            en: 'Look at the pad thickness. If the noise is metallic and sharp, keep the trips short until it is looked at.' } }
      ] },
    { id: 'charging',
      keys: ['مش بتشحن', 'الدينامو', 'البطاريه', 'البطارية', 'بتنام', 'charging', 'alternator', 'battery'],
      q: { ar: 'البطارية والشحن: المشكلة بتبان امتى؟', en: 'Battery and charging: when does the problem show?' },
      opts: [
        { ar: 'مش بتدور والمارش بيلف ببطء', en: 'It will not start and the starter turns slowly', keys: ['مارش', 'ببطء'],
          lead: { ar: 'لفة المارش البطيئة بتحط البطارية والأطراف قبل الدينامو.',
            en: 'A slow crank puts the battery and its terminals ahead of the alternator.' },
          causes: ['batt', 'terminal', 'crank'] },
        { ar: 'بتنام لو سبتها يومين', en: 'It goes flat if left for two days', keys: ['بتنام', 'يومين'],
          lead: { ar: 'البطارية اللي بتنام بسرعة: يا عمرها خلص، يا فيه استهلاك وانت واقف، يا الشحن ضعيف.',
            en: 'A battery that goes flat quickly is either at the end of its life, or something drains it while parked, or the charging is weak.' },
          causes: ['batt', 'alt', 'terminal'] },
        { ar: 'لمبة البطارية منورة وانا ماشي', en: 'The battery lamp is on while driving', keys: ['منوره', 'منورة', 'لمبه'],
          lead: { ar: 'لمبة الشحن وانت ماشي بتشاور على الدينامو أو السير أو تنظيم الجهد.',
            en: 'The charging lamp while driving points at the alternator, its belt or the voltage regulation.' },
          causes: ['alt', 'batt', 'terminal'] },
        { ar: 'الأنوار بتضعف بالليل', en: 'The lights dim at night', keys: ['انوار', 'أنوار', 'بتضعف'],
          lead: { ar: 'ضعف الأنوار على السلانسيه بيبان فيه ضعف الشحن أكتر من البطارية نفسها.',
            en: 'Dimming lights at idle show weak charging more than a weak battery.' },
          causes: ['alt', 'terminal', 'batt'] }
      ] },
    { id: 'gearbox',
      keys: ['الفتيس', 'بينقل', 'نقله', 'نقلة', 'نتعه', 'نتعة', 'غيار', 'بيزحلق', 'gearbox', 'transmission'],
      q: { ar: 'الفتيس بيعمل إيه بالظبط؟', en: 'What exactly is the gearbox doing?' },
      opts: [
        { ar: 'بينقل متأخر واللفات بتعلى', en: 'It shifts late and the revs climb', keys: ['متاخر', 'متأخر', 'لفات'],
          lead: { ar: 'تأخير النقل مع لفات عالية بيمسك في الزيت وضغطه وحساسات السرعة.',
            en: 'Late shifting with high revs holds on the fluid, its pressure and the speed sensors.' },
          causes: ['atf', 'vss', 'shift_sol'] },
        { ar: 'بينتش في النقلة', en: 'It jolts on a shift', keys: ['بينتش', 'نتش'],
          lead: { ar: 'النته في النقلة بتشاور على سولينويد أو ضغط زيت مش مظبوط.',
            en: 'A jolt on a shift points at a solenoid or fluid pressure out of range.' },
          causes: ['shift_sol', 'atf', 'tcc'] },
        { ar: 'بيزحلق واللفات تعلى من غير سحب', en: 'It slips: revs rise with no pull', keys: ['بيزحلق', 'زحلق'],
          lead: { ar: 'الزحلقة أخطر علامة في الفتيس: معناها إن القابض مش ماسك، والزيت أول حاجة تتشيك.',
            en: 'Slipping is the most serious gearbox sign: the clutch is not holding, and the fluid is the first thing to check.' },
          causes: ['atf', 'tcc', 'shift_sol'] },
        { ar: 'لمبة الفتيس منورة', en: 'The gearbox lamp is on', keys: ['لمبه', 'لمبة', 'منوره', 'منورة'],
          lead: { ar: 'لمبة الفتيس معناها إن وحدة الفتيس سجلت كود بنفسها.' },
          note: { ar: 'افحص وحدة الفتيس واقرا الكود بتاعها. الكود العام P0700 لوحده بيقول إن فيه كود في الفتيس، مش بيقول السبب.',
            en: 'Scan the transmission module and read its own code. P0700 on its own only says the gearbox has a code, not what caused it.' },
          chips: ['read', 'sev'] }
      ] }
  ];

  /* ---- the social layer: a greeting is not a question about the car, and it never gets
     "I do not know". Short Egyptian lines, three phrasings each, and every one of them ends
     with a way back into the car. Nothing here claims to feel anything or to know anything
     the app does not hold. ---- */
  const CAR_WORDS = ['عربيه', 'عربية', 'مكنه', 'مكنة', 'موتور', 'محرك', 'كود', 'اكواد', 'فتيس', 'فرامل', 'سخونه', 'سخونة', 'رجه', 'رجة', 'بنزين', 'زيت', 'بطاريه', 'بطارية', 'تشخيص', 'فحص', 'حساس', 'دخان', 'عفشه', 'عفشة', 'تكييف', 'دركسيون', 'كاوتش', 'شحن', 'بيسخن', 'بتاكل', 'بتقطع', 'بتنقل', 'عداد', 'شاسيه', 'صيانه', 'صيانة', 'عطل', 'اعطال', 'car', 'engine', 'code', 'abs', 'maf', 'o2'];
  const hasCar = (nq) => CAR_WORDS.some((w) => nq.indexOf(norm(w)) >= 0) || ENGINE.hasCarWord(nq);

  const SOC = [
    { id: 'morning', keys: ['صباح الخير', 'صباح النور', 'صباح الفل', 'صباح الورد', 'صباح الجمال', 'صباح السكر', 'صباح الخيرات', 'صباح الفل والياسمين', 'صباحو', 'صباح'],
      ack: { ar: 'صباح الخير.', en: 'Morning.' },
      lines: [
        { ar: 'صباح الخير. أنا هنا. العربية فيها حاجة مضايقاك النهاردة؟', en: 'Morning. I am here. Is something in the car bothering you today?' },
        { ar: 'صباح النور. قولي إيه اللي في العربية وأنا أبدأ معاك.', en: 'Morning. Tell me what the car is doing and I will start with you.' },
        { ar: 'صباح الفل. تحب نبدأ من الكود اللي على الشاشة ولا من العرض اللي حاسس بيه؟', en: 'Morning. Shall we start from the code on the screen, or from the symptom you feel?' }
      ] },
    { id: 'evening', keys: ['مساء الخير', 'مساء النور', 'مساء الورد', 'مساء الفل', 'مساء الجمال', 'مساء السكر', 'مساء الخيرات', 'مساء الفل والياسمين', 'مسا الخير', 'مسا الفل', 'مساءو', 'مساء'],
      ack: { ar: 'مساء الخير.', en: 'Good evening.' },
      lines: [
        { ar: 'مساء الورد. أنا جاهز. العربية بتعمل إيه معاك؟', en: 'Good evening. I am ready. What is the car doing?' },
        { ar: 'مساء الخير. قولي إيه اللي واقف في دماغك من العربية.', en: 'Good evening. Tell me what is on your mind about the car.' },
        { ar: 'مساء النور. فيه حاجة في العربية محتاجة نتشوفها؟', en: 'Good evening. Is there something in the car we should look at?' }
      ] },
    { id: 'salam', keys: ['سلام عليكم', 'السلام عليكم'],
      ack: { ar: 'وعليكم السلام.', en: 'Peace be with you too.' },
      lines: [
        { ar: 'وعليكم السلام ورحمة الله. أهلاً بيك. العربية فيها إيه؟', en: 'Peace be with you. Welcome. What is the car doing?' },
        { ar: 'وعليكم السلام. أنا هنا. قولي إيه اللي في العربية.', en: 'Peace be with you. I am here. Tell me what the car is doing.' },
        { ar: 'وعليكم السلام. تمام إنك جيت. نبدأ منين في العربية؟', en: 'Peace be with you. Glad you came. Where do we start with the car?' }
      ] },
    { id: 'hi', keys: ['اهلا بيك', 'اهلا', 'اهلين', 'اهلين بيك', 'هلا', 'مرحبا', 'نورت', 'منور', 'هاي', 'hi', 'hello', 'ازيك', 'ازايك', 'عامل ايه', 'عامل إيه', 'اخبارك ايه', 'اخبارك', 'أخبارك', 'ايه الاخبار', 'إيه الأخبار', 'ايه الجديد'],
      ack: { ar: 'أهلاً.', en: 'Hello.' },
      lines: [
        { ar: 'أهلاً بيك. أنا هنا. العربية فيها إيه؟', en: 'Hello. I am here. What is the car doing?' },
        { ar: 'أهلاً. تمام إنك جيت. إيه اللي مضايقك في العربية؟', en: 'Hello. Good that you came. What is bothering you in the car?' },
        { ar: 'أنا شغال. قولي إنت: العربية بتعمل إيه معاك؟', en: 'I am running. You tell me: what is the car doing?' }
      ] },
    { id: 'thanks', keys: ['شكرا', 'شكرًا', 'متشكر', 'تسلم', 'ربنا يكرمك', 'ميرسي', 'thanks', 'thx'],
      lines: [
        { ar: 'العفو. أنا تحت أمرك. فيه حاجة تانية في العربية؟', en: 'You are welcome. Anything else with the car?' },
        { ar: 'ولا يهمك. المهم العربية تبقى تمام. تحب نكمّل في حاجة؟', en: 'No trouble. What matters is the car. Shall we carry on with something?' },
        { ar: 'العفو. أنا هنا لو احتجت حاجة تانية في العربية.', en: 'You are welcome. I am here if you need anything else on the car.' }
      ] },
    { id: 'bye', keys: ['تصبح على خير', 'مع السلامه', 'مع السلامة', 'في رعاية الله', 'الله معاك', 'بالتوفيق', 'يلا باي', 'اشوفك', 'باي', 'سلام', 'bye', 'good night', 'goodnight'],
      lines: [
        { ar: 'سلام. خلي بالك من نفسك، ولو العربية عملت حاجة أنا موجود.', en: 'Bye. Take care, and if the car acts up I am here.' },
        { ar: 'تصبح على خير. تحت أمرك في أي وقت.', en: 'Good night. Here whenever you need.' },
        { ar: 'باي. العربية معاك، وأنا معاك في التطبيق.', en: 'Bye. The car is with you, and I am in the app.' }
      ] },
    { id: 'praise', keys: ['كلامك حلو', 'كلام جميل', 'انت شاطر', 'شاطر', 'جامد', 'حلو', 'تحفه', 'عاش', 'برافو', 'بتفهم', 'فاهم حاجه', 'عظيم', 'ممتاز', 'بجد', 'هاتسيب الشغل', 'تشتغل عندي', 'بتشتغل عندي'],
      lines: [
        { ar: 'تسلم. أنا مش بعرف أكتر من اللي في التطبيق، بس بحاول أوصله بسرعة.', en: 'Thanks. I do not know more than what is in the app; I just try to get to it fast.' },
        { ar: 'حبيبي. أنا مكتبة شغالة أوفلاين، مش عبقري. بس جرّبني في العربية.', en: 'Thank you. I am an offline library, not a genius. Try me on the car.' },
        { ar: 'لو جيت أشتغل عندك هجيب معايا المكتبة كلها. بس برّه المكتبة دي مش بعرف حاجة.', en: 'If I came to work for you I would bring the whole library. Outside it I know nothing.' }
      ] },
    { id: 'joke', keys: ['قولي نكته', 'نكته', 'نكتة', 'بتضحك', 'ضحكني', 'tell me a joke'],
      lines: [
        { ar: 'النكت مش شغلتي بصراحة، ومش هخترع واحدة. أنا في العربية: كود، سبب، اختبار. نبدأ؟', en: 'Jokes are not my job honestly, and I will not invent one. On the car I have: code, cause, test. Shall we start?' },
        { ar: 'مش هعرف أضحكك بصراحة. طيب نرجع للعربية: فيها إيه دلوقتي؟', en: 'I will not be able to make you laugh, honestly. Now back to the car: what is it doing right now?' },
        { ar: 'لو النكتة هتصلّح العربية، قولها وأنا معاك. غير كده: العربية بتعمل إيه؟', en: 'If the joke fixes the car, tell it and I am with you. Otherwise: what is the car doing?' }
      ] }
  ];

  /* a car question the library does not hold: say plainly that it is not one of the things
     the app knows, and name the things it does know. No guessing, no small talk. */
  const OUT_CAR = [
    { ar: 'السؤال ده مش من الحاجات اللي أنا عارفها، ومش هخمّن فيه. اللي أنا عارفه: الأكواد اللي على الشاشة، وخطورة كل كود، وأسبابه، وأول اختبار، ومسح الأكواد والجاهزية، والقراءات الحية. دوس على واحدة من اللي تحت وأنا أكمّل.',
      en: 'That is not one of the things I know, and I will not guess at it. What I do know: the codes on the screen, how serious each one is, its causes, the first test, clearing and readiness, and the live readings. Tap one of the questions below and I will carry on.' },
    { ar: 'مفيش عندي إجابة للسؤال ده. أنا بعرف اللي في التطبيق بس: كود، سبب، اختبار، وقراءة. أوصفلي العرض اللي في العربية أو قولي الكود اللي على الشاشة.',
      en: 'I have no answer for that one. I only know what is in the app: a code, a cause, a test, a reading. Describe the symptom, or give me the code on the screen.' },
    { ar: 'ده برّه اللي أنا عارفه، وهقولك كده على طول بدل ما أفتي. اللي ينفعني: الكود اللي على الشاشة، أو العرض اللي حاسس بيه في العربية.',
      en: 'That is outside what I know, and I will say so instead of making something up. What helps me: the code on the screen, or the symptom you feel in the car.' }
  ];
  /* not about the car at all: say so plainly, and leave the door to the car open */
  const OUT_OTHER = [
    { ar: 'ده مش من شغل التطبيق، ومش هفتي فيه. لو العربية فيها حاجة أنا موجود: أكواد، أسباب، واختبارات.',
      en: 'That is not the app\'s work and I will not hold forth on it. If the car has something, I am here: codes, causes and tests.' },
    { ar: 'مش عندي حاجة أقولها في ده. اللي أنا فيه: أكواد العربية، أسبابها، والاختبار الأول لكل واحدة.',
      en: 'I have nothing to say on that. What I have is the car: codes, their causes, and the first test for each.' },
    { ar: 'السؤال ده برّه اللي بعرفه، ومش هخمّن. لو تحب نتكلم في العربية، قولي فيها إيه.',
      en: 'That one is outside what I know, and I will not guess. If you want to talk about the car, tell me what it is doing.' }
  ];

  /* ---- the variation layer: a vetted opener and, sometimes, one short aside. Never the
     substance: the cause, the test and the fix stay exactly as the library says them, and a
     safety answer gets the same words every single time. ---- */
  const OPENERS = [
    { ar: 'تمام.', en: 'Right.' },
    { ar: 'ماشي.', en: 'OK.' },
    { ar: 'بص.', en: 'Look.' },
    { ar: 'طيب.', en: 'Alright.' },
    { ar: 'حاضر.', en: 'Sure.' },
    { ar: 'خلّينا نمشي بالترتيب.', en: 'Let us take it in order.' }
  ];
  const ASIDES = [
    { ar: 'الاختبار هو اللي بيحسم، مش التخمين.', en: 'The test is what settles it, not a guess.' },
    { ar: 'متغيّرش قطعة قبل ما الاختبار يقول إنها هي.', en: 'Do not change a part before the test says it is the one.' },
    { ar: 'لو الفحص طلع سليم، سيبها زي ما هي واتابع.', en: 'If the check comes back clean, leave it and keep watching.' },
    { ar: 'سجّل اللي عملته في التطبيق، عشان لو رجعت تبقى عارف إنت وقفت فين.', en: 'Record what you did in the app, so you know where you stopped.' },
    { ar: 'أي قياس تعمله، اكتب الرقم اللي طلع عشان تقارن بعدين.', en: 'Whatever you measure, write the number down so you can compare later.' }
  ];
  /* an answer that tells someone to stop driving, or not to do something, is never reworded */
  const SAFETY_RE = /متسوقش|متكملش|اقف فورا|اقف في امان|اقف في مكان|عربية انقاذ|متعملش|متشغّلش|متشغلش|متزودش|متفتحش|متحاولش|خطر/;

  /* One answer per question, always. The old pick() rolled a die, so the same sentence came
     back worded differently, or the same line twice, and on screen that reads as a machine
     guessing at him. Every choice below is now a function of the text it answers: send the
     same words again and the same answer comes back, every time. */
  function hashOf(s) {
    const t = String(s == null ? '' : s);
    let h = 0;
    for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    return h;
  }
  function pick(key, arr, seed) {
    if (!arr || !arr.length) return null;
    if (arr.length === 1) return arr[0];
    return arr[hashOf(seed == null ? key : seed) % arr.length];
  }
  function decorate(text) {
    if (!text || SAFETY_RE.test(text)) return text;
    const h = hashOf(text);
    let out = text;
    if (h % 10 < 7) { const o = pick('opener', OPENERS, text); out = T(o.en, o.ar) + ' ' + out; }
    if ((h >>> 4) % 100 < 34) { const a = pick('aside', ASIDES, text); out = out + ' ' + T(a.en, a.ar); }
    return out;
  }
  /* two words are the same word when one letter slips, either in typing or in the transcript */
  function near(a, b) {
    if (a === b) return true;
    if (!a || !b || a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  /* the words a person puts around a greeting and that carry nothing: "صباح الخير يا باشا" */
  const FILL = new Set(('يا يالا يلا باشا باشمهندس بشمهندس هندسه مهندس مهندسه استاذ اخي حبيبي حبيبى صاحبي كابتن فندم بيه بيك الغالي الغالى ورحمه وبركاته الله جميعا كلكم انت انتي انا قولي قول احكي جدا اوي اوى معلم ريس كلامك ايدك there everyone all بطل نجم اسطورة شامخ عليك عليكي يسعدك يسلمك ربنا يكرمك ويحفظك بخير حالك شغال تمام الحمد لله').split(' ').filter(Boolean));
  /* which tokens of the sentence a category's own phrases cover, and what is left over */
  function covered(nq, keys) {
    const w = nq.split(' ').filter(Boolean);
    const used = new Array(w.length).fill(false);
    let hits = 0;
    keys.forEach((k) => {
      const kt = norm(k).split(' ').filter(Boolean);
      if (!kt.length) return;
      for (let i = 0; i + kt.length <= w.length; i++) {
        let ok = true;
        for (let j = 0; j < kt.length; j++) {
          if (used[i + j] || !(w[i + j] === kt[j] || near(w[i + j], kt[j]))) { ok = false; break; }
        }
        if (ok) { for (let j = 0; j < kt.length; j++) used[i + j] = true; hits += kt.length; return; }
      }
    });
    return { hits, left: w.filter((x, i) => !used[i] && !FILL.has(x)) };
  }
  /* a greeting only when the whole sentence is one. "ازيك عامل ايه" and "صباح الخير يا باشا"
     are; "العربية فيها ايه" and "سلامة الفرامل" are not, and a sentence with a car word in it
     is never small talk, whatever else it holds. */
  function socialMatch(nq) {
    if (hasCode(nq)) return null;
    if (nq.split(' ').filter(Boolean).length > 6) return null;
    let best = null, bestHits = 0;
    SOC.forEach((c) => {
      const r = covered(nq, c.keys);
      if (r.hits && !r.left.length && r.hits > bestHits) { bestHits = r.hits; best = c; }
    });
    return best;
  }
  /* Small talk the app should answer like a person, not like a library that has no entry for it:
     a greeting with a nickname, «إيه الأخبار», «عامل ايه». A short sentence with no car word in it
     and one of these in it is small talk, whatever else it carries. */
  const SMALLTALK = ['عامل ايه', 'عامله ايه', 'ازيك', 'ازايك', 'اخبارك', 'ايه الاخبار', 'إيه الأخبار',
    'ايه الجديد', 'إيه الجديد', 'كيف الحال', 'شخبارك', 'تمام', 'الحمد لله', 'وحشتني', 'نورت',
    'صباح الفل', 'مساء الفل', 'صباح الخير', 'مساء الخير', 'صباح النور', 'مساء النور', 'مساء الورد', 'صباح الورد'];
  function smallTalk(nq) {
    const w = nq.split(' ').filter(Boolean);
    if (!w.length || w.length > 9) return null;
    if (hasCar(nq)) return null;
    if (hasCode(nq)) return null;
    const hit = SMALLTALK.filter((x) => (' ' + nq + ' ').indexOf(' ' + norm(x) + ' ') >= 0);
    if (!hit.length) return null;
    /* the greeting inside the sentence decides the answer, even when the rest of the words
       are not part of it: «مساء الورد عليك» must be answered with the evening greeting */
    return SOC.find((c) => c.ack && c.keys.some((k) => (' ' + nq + ' ').indexOf(' ' + norm(k) + ' ') >= 0)) || null;
  }

  /* the ack that may sit in front of a real answer: only when the sentence opens with a
     greeting, matched word for word so "سلامة" is not read as "سلام" */
  function greetAck(nq) {
    const w = nq.split(' ').filter(Boolean);
    if (!w.length || w.length > 9) return null;
    return SOC.find((x) => x.ack && x.keys.some((k) => {
      const kt = norm(k).split(' ').filter(Boolean);
      return kt.length > 0 && kt.every((t, j) => w[j] === t);
    })) || null;
  }

  /* ---- seven more topics, same shape as the first eight: one narrowing question, options that
     land on causes the library already holds, and a plain note where it holds none. ---- */
  const EXTRA_BR = [
    { id: 'ac',
      keys: ['تكييف', 'التكييف', 'مكيف', 'مبرده', 'الكولد', 'ac', 'aircon'],
      q: { ar: 'التكييف فيه إيه بالظبط؟', en: 'What is the air conditioning doing?' },
      opts: [
        { ar: 'شغال بس مش بيسقّع', en: 'It runs but does not cool', keys: ['مش بيسقع', 'مش بيسقيع', 'مش مبرد', 'هوا سخن'],
          lead: { ar: 'التكييف بيشتغل ومش بيسقّع: الهوا بيمر على المبخّر، فالخلل الأغلب في موتور التحكم أو كهرباه.', en: 'It runs without cooling: air passes the evaporator, so the actuator or its wiring is the usual suspect.' },
          causes: ['hvac_act', 'wiring'] },
        { ar: 'الهوا ضعيف من الفتحات', en: 'The airflow from the vents is weak', keys: ['هوا ضعيف', 'الفتحات', 'مش بيدفع'],
          lead: { ar: 'ضعف الهوا من الفتحات بيحط موتور توزيع الهوا والفيشة قبل الكمبروسر.', en: 'Weak airflow puts the blend/mode actuator and its connector ahead of the compressor.' },
          causes: ['hvac_act', 'wiring'] },
        { ar: 'بيفصل ويشتغل لوحده', en: 'It cuts in and out on its own', keys: ['بيفصل', 'بيقطع', 'لوحده'],
          lead: { ar: 'الفصل والوصل لوحده بيحط الكهربا والحساسات قبل الكمبروسر.', en: 'Cutting in and out puts the wiring and the sensors ahead of the compressor.' },
          causes: ['hvac_act', 'wiring', 'ect'] },
        { ar: 'ريحة وحشة من الفتحات', en: 'A bad smell from the vents', keys: ['ريحه', 'ريحة', 'وحشه'],
          lead: { ar: 'الريحة مالهاش كود في المكتبة: دي بكتيريا أو تراب في مجرى الهوا.', en: 'A smell has no code in the library: it is growth or dust in the air path.' },
          note: { ar: 'المكتبة ماعندهاش سبب مسجّل للريحة: دي حاجة تتنضّف، مش عطل بيتقرا من الكمبيوتر. الفلتر ومجرى الهوا هما اللي يتشوفوا.', en: 'The library holds no stored cause for a smell: it is a cleaning job, not a fault read from the computer. The filter and the air path are what get looked at.' } }
      ] },
    { id: 'tyres',
      keys: ['كاوتش', 'الكاوتش', 'اطار', 'إطار', 'اطارات', 'عجل', 'العجل', 'tyre', 'tire'],
      q: { ar: 'الكاوتش فيه إيه؟', en: 'What is the tyre doing?' },
      opts: [
        { ar: 'ضغط واطي أو بينقص', en: 'Low pressure, or it keeps dropping', keys: ['ضغط', 'بينقص', 'واطي'],
          lead: { ar: 'الضغط الناقص أو اللي بينقص بيربط بالحساس والتسريب قبل أي حاجة تانية.', en: 'Low or falling pressure links to the sensor and a leak before anything else.' },
          causes: ['tyre_low', 'tpms_batt'] },
        { ar: 'لمبة الكاوتش منورة', en: 'The tyre lamp is on', keys: ['لمبه', 'منوره', 'منورة'],
          lead: { ar: 'لمبة الكاوتش بتنوّر من حساس قرا غلط أو بطاريته خلصت، مش من العجلة نفسها بالضرورة.', en: 'The tyre lamp comes on from a sensor reading wrong or a flat sensor battery, not necessarily from the wheel itself.' },
          causes: ['tpms_batt', 'tyre_low'] },
        { ar: 'بترعش على سرعة', en: 'It shakes at speed', keys: ['بترعش', 'رجه', 'اهتزاز'],
          lead: { ar: 'الرجة على سرعة بتربط بالكاوتش وحساسات العجل قبل أي حاجة في المكنة.', en: 'A shake at speed ties to the tyre and the wheel sensors before anything in the engine.' },
          causes: ['tyre_low', 'wheel_sens', 'tone_ring'] },
        { ar: 'الأكل غير منتظم', en: 'The wear is uneven', keys: ['اكل', 'أكل', 'متاكل', 'غير منتظم'],
          lead: { ar: 'الأكل غير المنتظم بيربط بالضغط وحساس العجلة، ومش بيتقرا من الكمبيوتر.', en: 'Uneven wear ties to pressure and the wheel sensor, and it is not read from the computer.' },
          causes: ['tyre_low', 'wheel_sens'] }
      ] },
    { id: 'smoke',
      keys: ['دخان', 'الدخان', 'عادم', 'شكمان', 'smoke', 'exhaust'],
      q: { ar: 'الدخان ده لونه إيه؟', en: 'What colour is the smoke?' },
      opts: [
        { ar: 'دخان أبيض', en: 'White smoke', keys: ['ابيض', 'أبيض'],
          lead: { ar: 'الدخان الأبيض المستمر بيحط دورة التبريد والضغط قبل الزيت.', en: 'Steady white smoke puts the cooling circuit and compression ahead of the oil.' },
          causes: ['coolant', 'compression'] },
        { ar: 'دخان أزرق', en: 'Blue smoke', keys: ['ازرق', 'أزرق'],
          lead: { ar: 'الدخان الأزرق معناه زيت بيتحرق، والضغط والإشعال هما اللي يبانوا فيه.', en: 'Blue smoke means oil is burning, and compression and ignition are where it shows.' },
          causes: ['compression', 'plug'] },
        { ar: 'دخان أسود', en: 'Black smoke', keys: ['اسود', 'أسود'],
          lead: { ar: 'الدخان الأسود خلطة غنية: هوا أقل من البنزين.', en: 'Black smoke is a rich mixture: less air than fuel.' },
          causes: ['maf_dirty', 'inj_dirty', 'o2_up'] },
        { ar: 'ريحة عادم قوية', en: 'A strong exhaust smell', keys: ['ريحه', 'ريحة', 'قويه'],
          lead: { ar: 'الريحة القوية بتحط الكاتالست والحساسات والتسريب قبل أي حاجة تانية.', en: 'A strong smell puts the catalyst, the sensors and a leak ahead of anything else.' },
          causes: ['cat', 'o2_down', 'exh_leak'] }
      ] },
    { id: 'noise',
      keys: ['صوت', 'الصوت', 'صوت غريب', 'بيصفر', 'بيكركع', 'طرقعه', 'noise', 'rattle'],
      q: { ar: 'الصوت جاي من فين؟', en: 'Where is the noise coming from?' },
      opts: [
        { ar: 'من ناحية المكنة', en: 'From the engine side', keys: ['المكنه', 'المكنة', 'الموتور', 'من قدام'],
          lead: { ar: 'صوت من ناحية المكنة بيربط بتسريب الهوا والإشعال قبل أي حاجة ميكانيكية.', en: 'A noise from the engine side ties to an air leak and ignition before anything mechanical.' },
          causes: ['vacuum', 'plug', 'coil'] },
        { ar: 'من العجل أو الفرامل', en: 'From the wheels or brakes', keys: ['العجل', 'الفرامل', 'العجله'],
          lead: { ar: 'صوت من العجل أو الفرامل بيربط بحساس العجل والترس أكتر من دورة الزيت.', en: 'A noise from the wheel or brake ties to the wheel sensor and ring more than the fluid circuit.' },
          causes: ['wheel_sens', 'tone_ring'] },
        { ar: 'من الفتيس', en: 'From the gearbox', keys: ['الفتيس', 'الغيار'],
          lead: { ar: 'صوت من الفتيس بيربط بالزيت والغيار والسولينويد.', en: 'A gearbox noise ties to the fluid, the shifting and the solenoid.' },
          causes: ['atf', 'shift_sol'] },
        { ar: 'صوت وانا ماشي على نقر', en: 'A noise over bumps', keys: ['نقر', 'مطبات', 'مطب'],
          lead: { ar: 'صوت المطبات مش كود في المكتبة: دي حاجة ميكانيكية بتتشاف بالعين والإيد.', en: 'A bump noise has no code in the library: it is a mechanical thing seen and felt.' },
          note: { ar: 'المكتبة ماعندهاش سبب مسجّل لصوت المطبات. ده بيتشاف بالعين والحركة، مش بالقراية. لو الصوت بقى معاه حدفان، شوف موضوع الفرامل.', en: 'The library holds no stored cause for a bump noise. It is found by eye and by hand, not by a read. If it comes with a pull, look at the brake topic.' } }
      ] },
    { id: 'oil',
      keys: ['زيت', 'الزيت', 'بينقص زيت', 'oil'],
      q: { ar: 'الزيت فيه إيه بالظبط؟', en: 'What exactly is the oil doing?' },
      opts: [
        { ar: 'لمبة الزيت الحمرا منورة', en: 'The red oil lamp is on', keys: ['لمبه حمرا', 'لمبة حمرا', 'منوره', 'منورة'],
          lead: { ar: 'لمبة الزيت الحمرا مش كود: دي ضغط زيت واطي، وأخطر لمبة على الطابلوة.', en: 'The red oil lamp is not a code: it is low oil pressure, the most serious lamp on the cluster.' },
          note: { ar: 'اقف في مكان آمن وطفّي المكنة، وبص على الزيت لما تبرد. متكملش مشوار واللمبة منورة.', en: 'Stop somewhere safe and switch the engine off, then check the oil when it is cool. Do not carry on with the lamp lit.' } },
        { ar: 'بينقص ومحتاج تزويد', en: 'It drops and needs topping up', keys: ['بينقص', 'تزويد', 'بزوده'],
          lead: { ar: 'الزيت اللي بينقص بيربط بالضغط والاحتراق، والقراية بتقولك فيه تسريب ولا حرق.', en: 'Oil that drops ties to compression and combustion, and a read tells you whether it leaks or burns.' },
          causes: ['compression', 'plug'] },
        { ar: 'أسود أو ريحته بنزين', en: 'Black, or it smells of fuel', keys: ['اسود', 'أسود', 'بنزين', 'ريحته'],
          lead: { ar: 'زيت أسود بريحة بنزين بيحط الخلطة والحقن قبل أي حاجة تانية.', en: 'Black oil that smells of fuel puts the mixture and the injectors ahead of anything else.' },
          causes: ['inj_dirty', 'maf_dirty', 'o2_up'] },
        { ar: 'تسريب تحت العربية', en: 'A leak under the car', keys: ['تسريب', 'بينقط', 'نقط'],
          lead: { ar: 'التسريب بيتأكد بالعين الأول، والضغط هو اللي يقولك لو المشكلة جوّه.', en: 'A leak is confirmed by eye first, and compression is what tells you if the problem is inside.' },
          causes: ['compression'] }
      ] },
    { id: 'water',
      keys: ['مياه', 'ميه', 'الميه', 'المياه', 'ردياتير', 'coolant'],
      q: { ar: 'المياه فيها إيه؟', en: 'What is the coolant doing?' },
      opts: [
        { ar: 'بتنقص من غير تسريب ظاهر', en: 'It drops with no visible leak', keys: ['بتنقص', 'نقص', 'مش ظاهر'],
          lead: { ar: 'نقص من غير تسريب ظاهر بيربط بدورة التبريد والترموستات قبل المروحة.', en: 'A drop with no visible leak ties to the cooling circuit and the thermostat before the fan.' },
          causes: ['coolant', 'thermo'] },
        { ar: 'تسريب تحت العربية', en: 'A leak under the car', keys: ['تسريب', 'بينقط'],
          lead: { ar: 'التسريب الظاهر بيربط بالدورة والمروحة وكهرباها.', en: 'A visible leak ties to the circuit, the fan and its wiring.' },
          causes: ['coolant', 'fan'] },
        { ar: 'لونها متغير أو فيها زيت', en: 'The colour changed, or there is oil in it', keys: ['لونها', 'زيت', 'عكرة'],
          lead: { ar: 'زيت أو لون غريب في المياه بيربط بالدورة والضغط مع بعض.', en: 'Oil or a strange colour in the coolant ties the circuit and compression together.' },
          causes: ['coolant', 'compression'] },
        { ar: 'بتغلي بسرعة', en: 'It boils quickly', keys: ['بتغلي', 'بغلي', 'غليان'],
          lead: { ar: 'الغليان السريع بيحط الترموستات والمروحة والمياه الناقصة قبل أي حاجة.', en: 'Fast boiling puts the thermostat, the fan and a low level ahead of anything else.' },
          causes: ['thermo', 'fan', 'coolant'] }
      ] },
    { id: 'elec',
      keys: ['كهربا', 'كهرباء', 'فيوز', 'الفيوز', 'ضفيره', 'fuse', 'electrical'],
      q: { ar: 'الكهربا فيها إيه بالظبط؟', en: 'What is the electrical side doing?' },
      opts: [
        { ar: 'فيوز بيضرب على طول', en: 'A fuse keeps blowing', keys: ['بيضرب', 'بيقطع', 'على طول'],
          lead: { ar: 'الفيوز اللي بيضرب على طول معناه قصر في الدايرة، مش فيوز ضعيف.', en: 'A fuse that keeps blowing means a short in the circuit, not a weak fuse.' },
          causes: ['wiring', 'cap'] },
        { ar: 'حاجات بتطفي وتنور لوحدها', en: 'Things cut out and come back on their own', keys: ['بتطفي', 'بتنور', 'لوحدها'],
          lead: { ar: 'اللي بيطفي وينور لوحده بيربط بالضفيرة والأرضي وأطراف البطارية.', en: 'Cutting in and out ties to the wiring, the earth and the battery terminals.' },
          causes: ['wiring', 'terminal'] },
        { ar: 'ريحة شياط أو دخان من الكهربا', en: 'A burning smell or smoke from the wiring', keys: ['شياط', 'دخان', 'ريحه'],
          lead: { ar: 'ريحة الشياط مش كود: دي خطر حريق في الضفيرة.', en: 'A burning smell is not a code: it is a fire risk in the wiring.' },
          note: { ar: 'اقف في مكان آمن وطفّي المكنة وافصل طرف البطارية السالب، ومتشغّلش العربية تاني قبل ما الضفيرة تتشاف.', en: 'Stop somewhere safe, switch the engine off and disconnect the battery negative, and do not start the car again before the wiring is looked at.' } },
        { ar: 'لمبة البطارية منورة', en: 'The battery lamp is on', keys: ['لمبه', 'لمبة', 'منوره', 'منورة'],
          lead: { ar: 'لمبة البطارية وانتَ ماشي بتحط الدينامو وسيره وتنظيم الجهد.', en: 'The battery lamp while driving puts the alternator, its belt and the voltage regulation.' },
          causes: ['alt', 'batt', 'terminal'] }
      ] }
  ];
  EXTRA_BR.forEach((b) => BR.push(b));

  /* ---- the matcher: one small engine, no model, no network. Normalise the sentence, tolerate
     typos, score every topic over the whole of it, and answer only when one topic clearly leads.
     When two lead, it asks which one instead of guessing. ---- */
  const ENGINE = (function () {
    const normE = (s) => SAD.askMech.normalize(String(s || '')).replace(/(.)\1+/g, '$1');
    const ws = (s) => normE(s).split(' ').filter((w) => w.length > 1);
    const tri = (s) => { const o = []; const t = ' ' + s + ' '; for (let i = 0; i + 3 <= t.length; i++) o.push(t.slice(i, i + 3)); return o; };
    const sim = (a, b) => { if (a === b) return 1; const A = tri(a), B = tri(b); let n = 0; A.forEach((x) => { if (B.indexOf(x) >= 0) n++; }); return (2 * n) / (A.length + B.length); };
    function ed1(a, b) {
      if (Math.abs(a.length - b.length) > 1) return false;
      let i = 0, j = 0, d = 0;
      while (i < a.length && j < b.length) {
        if (a[i] === b[j]) { i++; j++; continue; }
        if (++d > 1) return false;
        if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
      }
      return d + (a.length - i) + (b.length - j) <= 1;
    }
    const qual = (w, k) => {
      if (w === k) return 1;
      if (k.length >= 4 && w.length >= 4 && ed1(w, k)) return 0.9;
      if (k.length >= 5 && w.length >= 5 && sim(w, k) >= 0.75) return 0.85;
      return 0;
    };
    function phrase(wsArr, ph) {
      const pw = ph.split(' '); let best = 0;
      for (let i = 0; i + pw.length <= wsArr.length; i++) {
        let s = 0, ok = true;
        for (let j = 0; j < pw.length; j++) { const v = qual(wsArr[i + j], pw[j]); if (!v) { ok = false; break; } s += v; }
        if (ok) best = Math.max(best, s / pw.length);
      }
      return best;
    }
    const TOPICS = {}; const ORDER = [];
    BR.forEach((b) => { TOPICS[b.id] = { id: b.id, b, kw: [] }; ORDER.push(b.id); });
    const addKw = (id, list, w) => { const t = TOPICS[id]; if (!t || !list) return; list.forEach((k) => { const n = normE(k); if (!n) return; const bonus = n.indexOf(' ') >= 0 ? 2 : 0; t.kw.push([n, w + bonus]); }); };
    BR.forEach((b) => { addKw(b.id, b.keys, 3); b.opts.forEach((o) => addKw(b.id, o.keys || [], 1.4)); });
    /* the words people really type, and the spellings and typos that go with them */
    const MORE = {
      overheat: ['بتسخن', 'بيسخن', 'سخنت', 'سخونه', 'سخونة', 'بتغلي', 'الحراره', 'الحرارة', 'حراره', 'الميه بتنقص', 'بتولع حراره', 'مؤشر الحراره', 'over heat'],
      misfire: ['رشه', 'رشة', 'الرشه', 'الرشة', 'رجه', 'رجة', 'رجفه', 'رجفة', 'اهتزاز', 'بتترعش', 'بترتعش', 'بترج', 'بترجرج', 'بتلعب', 'تنتيش', 'تقطيع', 'بتقطع', 'مش مظبوطه', 'خشن', 'بترجف'],
      weak: ['سحب', 'السحب', 'مش بتسحب', 'ضعيف', 'ضعيفه', 'بطحه', 'بطة', 'مخنوقه', 'مخنوقة', 'مش بتجري', 'تعبانه في الطلعه', 'مش بتطلع', 'بحس انها تقيله'],
      fueluse: ['بنزين', 'البنزين', 'استهلاك', 'بتشرب', 'بتاكل بنزين', 'معدل الاستهلاك', 'صرفيه', 'بصرف'],
      start: ['مش بتدور', 'بتدور متاخر', 'بتاخد وقت', 'المارش', 'بطه في الدواره', 'بتلف ومش بتدور', 'مبتدورش', 'مش عايزه تدور'],
      brakes: ['فرامل', 'الفرامل', 'فرملة', 'بريك', 'الدواسه', 'دواسة الفرامل', 'بتزيق', 'بتصفق', 'بتحدف مع الفرامل'],
      charging: ['بطاريه', 'بطارية', 'البطاريه', 'دينامو', 'الدينامو', 'شحن', 'الشحن', 'بتنام', 'مش بتشحن'],
      gearbox: ['فتيس', 'الفتيس', 'غيار', 'الغيار', 'اتوماتيك', 'بيزن', 'بتزحلق', 'بتنقل متاخر', 'نقله'],
      ac: ['تكييف', 'التكييف', 'مكيف', 'بيسقع', 'مش بيسقع', 'الفتحات', 'كمبروسر', 'الكولد'],
      tyres: ['كاوتش', 'الكاوتش', 'اطار', 'الاطار', 'عجل', 'العجل', 'الضغط', 'ضغط الكاوتش', 'بنشر'],
      smoke: ['دخان', 'الدخان', 'عادم', 'شكمان', 'بيطلع دخان', 'دخنه', 'بيطلع عادم'],
      noise: ['صوت', 'الصوت', 'صوت غريب', 'بيصفر', 'صفير', 'طرقعه', 'طقطقه', 'كركعه', 'بيزعق', 'حسه'],
      oil: ['زيت', 'الزيت', 'بينقص زيت', 'تغيير الزيت', 'لمبة الزيت', 'زيت المكنه'],
      water: ['مياه', 'الميه', 'المياه', 'ردياتير', 'الردياتير', 'تنقص ميه', 'بيسرب', 'بيسرب ميه', 'الترموستات'],
      elec: ['كهربا', 'الكهربا', 'كهرباء', 'فيوز', 'الفيوز', 'ضفيره', 'الضفيره', 'قصر', 'بطاريه بتنزل']
    };
    Object.keys(MORE).forEach((id) => addKw(id, MORE[id], 2.6));
    /* phrases that settle a conflict two lone words would tie on */
    const PHRASES = {
      brakes: ['الفرامل ضعيفه', 'فرامل ضعيفه', 'الفرامل مش بتمسك', 'الفرامل بقت وحشه', 'الفرامل بترعش', 'بترعش في الفرامل',
        'صوت صفير مع الفرملة', 'صوت مع الفرملة', 'صوت معدني في الفرامل', 'بتزيق مع الفرملة', 'الفرامل طريه', 'الدواسه واطيه'],
      ac: ['الهوا من الفتحات ضعيف', 'ضعف الهوا', 'الفتحات ضعيفه', 'التكييف بيسخن', 'التكييف مش بيسقع', 'التكييف مش بيسقيع',
        'التكييف بيدفع هوا سخن', 'هوا التكييف', 'التكييف بيفصل'],
      overheat: ['الميه بتغلي بسرعه', 'الميه بتغلي', 'المياه بتغلي', 'بتغلي الميه', 'حرارة المكنه', 'مؤشر الحراره', 'بتسخن جامد'],
      oil: ['تسريب زيت', 'تسريب من تحت', 'تسريب تحت المكنه', 'بينقص زيت', 'لمبة الزيت', 'زيت المكنه', 'زيت بينقص'],
      start: ['بتدور متاخر', 'الدواره تعبانه', 'بتدور بصعوبه', 'بتاخد وقت عشان تدور', 'بتاخد وقت في الدواره', 'مش بتدور', 'المارش', 'مبتدورش', 'بتلف كتير'],
      charging: ['الشحن ضعيف', 'الشحن مش مظبوط', 'لمبة الشحن', 'الدينامو مش بيشحن', 'مش بيشحن', 'لمبة البطاريه', 'البطاريه بتنزل', 'البطارية بتفضى', 'البطاريه بتنام'],
      gearbox: ['الفتيس بيعمل صوت', 'صوت من الفتيس', 'بينقل متاخر', 'النقله بتنتش', 'بتنتش', 'الفتيس بياخد وقت'],
      weak: ['بحس انها تقيله', 'العربيه تقيله', 'العربية تقيله', 'مش عارف اسحب', 'ضعف السحب', 'مفيش سحب', 'السحب ضعيف', 'سحبها وحش', 'سحبها ضعيف', 'سحبها بقى وحش'],
      water: ['الردياتير بيسرب', 'تسريب ميه', 'تنقيط ميه', 'الميه بتنقص', 'المياه بتنقص', 'الميه فيها زيت'],
      elec: ['الكهربا مش مظبوطه', 'فيوز بيضرب', 'الفيوز بيضرب', 'حاجات بتطفي وتنور', 'ريحة شياط', 'قصر في الكهربا'],
      tyres: ['ضغط الكاوتش', 'لمبة الكاوتش', 'الكاوتش بيعمل صوت', 'العجل بترعش', 'الكاوتش بينقص'],
      noise: ['صوت غريب', 'في صوت', 'بسمع صوت', 'صوت طقطقه'],
      smoke: ['بيطلع دخان', 'دخان ابيض', 'دخان اسود', 'دخان ازرق', 'ريحة عادم', 'بيطلع عادم', 'ريحة بنزين في العادم', 'ريحة العادم', 'العادم لونه غريب', 'لون العادم'],
      misfire: ['في رشه', 'في رجه', 'بترعش', 'بتترعش', 'رجفه', 'اهتزاز', 'بتلعب المكنه'],
      fueluse: ['بتاكل بنزين', 'بتشرب بنزين', 'معدل الاستهلاك', 'صرفية البنزين', 'الاستهلاك زاد', 'الاستهلاك عالي']
    };
    Object.keys(PHRASES).forEach((id) => addKw(id, PHRASES[id], 5));
    /* every car word the engine knows, so a sentence with any of them never reads as "not about the car" */
    const CARWORD = new Set();
    Object.keys(TOPICS).forEach((id) => TOPICS[id].kw.forEach(([k]) => k.split(' ').forEach((w) => CARWORD.add(w))));
    const PICK = {
      overheat: 'العربية بتسخن', misfire: 'في رجة أو رشة', weak: 'السحب ضعيف', fueluse: 'بتاكل بنزين',
      start: 'مش بتدور', brakes: 'الفرامل فيها حاجة', charging: 'البطارية أو الشحن', gearbox: 'الفتيس بيعمل حاجة',
      ac: 'التكييف', tyres: 'الكاوتش', smoke: 'بيطلع دخان', noise: 'في صوت غريب', oil: 'الزيت',
      water: 'المياه والردياتير', elec: 'الكهربا والفيوزات'
    };
    function scores(text) {
      const wsArr = ws(text);
      const out = ORDER.map((id) => {
        let s = 0;
        TOPICS[id].kw.forEach(([k, w]) => { const v = phrase(wsArr, k); if (v) s += w * v; });
        return { id, s: Math.round(s * 100) / 100 };
      }).sort((a, b) => b.s - a.s);
      return { wsArr, out };
    }
    /* Words that mean the sentence is not about the car at all. «الماتش» (the match) is one letter
       away from «المارش» (the starter motor), and the fuzzy matcher took it for one: an Arabic
       "who won the match" was answered with "before we start, what do you have" while the English
       got the plain refusal, so the two languages did not carry the same rule. A hand-written
       exception, not a looser guard: it can only ever silence a sentence that carries one of these
       words, and nothing else in the app changes. The general fuzziness stays as it is - see
       docs/audit-notes.md for what a root fix would need. */
    const NOTCAR = new Set(('ماتش الماتش مباراه مباراة كوره كورة نكته نكتة فيلم مسلسل اغنيه أغنية').split(' '));
    function classify(text) {
      const { wsArr, out } = scores(text);
      if (wsArr.some((w) => NOTCAR.has(w))) return { mode: 'none', top: { id: null, s: 0 }, second: { id: null, s: 0 }, out, wsArr };
      const top = out[0] || { id: null, s: 0 }, second = out[1] || { id: null, s: 0 };
      /* a sentence with no car word in it has to earn its topic: one fuzzy word that happens
         to look like another ("حياة" against "مياه") is not a question about the car */
      const min = wsArr.some((w) => CARWORD.has(w)) ? 2.5 : 5.5;
      let mode = 'none';
      if (top.s >= min && second.s >= min && top.s < second.s * 1.35) mode = 'two';
      else if (top.s >= min) mode = 'topic';
      return { mode, top, second, out, wsArr };
    }
    const hasCarWord = (text) => ws(text).some((w) => CARWORD.has(w));
    return { normE, ws, classify, scores, hasCarWord, PICK };
  })();

  const byId = (id) => BR.find((b) => b.id === id) || null;
  const hasCode = (nq) => /(^|\s)[pbcu]\d{4}(\s|$)/.test(nq);

  function branchScore(b, nq) {
    const n = ' ' + nq + ' ';
    let sc = 0;
    b.keys.forEach((k) => {
      const kk = norm(k);
      if (kk && n.indexOf(kk) >= 0) sc += kk.indexOf(' ') >= 0 ? 3 : 2;
    });
    return sc;
  }
  function matchBranch(nq) {
    let best = null, bestScore = 0;
    BR.forEach((b) => { const s = branchScore(b, nq); if (s > bestScore) { bestScore = s; best = b; } });
    return bestScore >= 2 ? best : null;
  }
  function optMatch(o, nq) {
    const lab = norm(T(o.en, o.ar));
    if (lab && lab === nq) return true;
    if (lab.length >= 6 && (nq.indexOf(lab) >= 0 || lab.indexOf(nq) >= 0)) return true;
    return (o.keys || []).some((k) => { const kk = norm(k); return kk.length >= 3 && (' ' + nq + ' ').indexOf(kk) >= 0; });
  }

  /* ---- the answer for one chosen option: the lead, then the library's own cause, test and fix ---- */
  function causeAnswer(b, o) {
    const list = (o.causes || []).map(cause).filter(Boolean);
    const a = list[0], b2 = list[1];
    let ar = (o.lead && o.lead.ar) || '';
    let en = (o.lead && o.lead.en) || '';
    if (a) {
      ar += ' أرجح سبب: ' + a.ar + '. إزاي تتأكد: ' + a.test.ar + ' ولو هو ده: ' + a.fix.ar;
      en += ' Likeliest cause: ' + a.en + '. How to check: ' + a.test.en + ' If it is that: ' + a.fix.en;
    }
    if (b2) {
      ar += ' ولو الاختبار طلع سليم، اللي بعده: ' + b2.ar + '.';
      en += ' If that test comes back clean, next is: ' + b2.en + '.';
    }
    return { id: 'branch:' + b.id + ':' + o.id, state: 'talk', text: T(en, ar), chips: ['causes', 'test', 'sev'] };
  }
  function noteAnswer(b, o) {
    const ar = [(o.lead && o.lead.ar) || '', (o.note && o.note.ar) || ''].filter(Boolean).join(' ');
    const en = [(o.lead && o.lead.en) || '', (o.note && o.note.en) || ''].filter(Boolean).join(' ');
    return { id: 'branch:' + b.id + ':' + o.id, state: 'talk', text: T(en, ar), chips: o.chips || ['sev', 'causes'] };
  }
  function answerFor(b, o) {
    if (o.to && SAD.askMech) {
      const r = SAD.askMech.ask(SAD.askMech.chipLabel ? SAD.askMech.chipLabel(o.to) : o.to, { source: 'branch' });
      return Object.assign({}, r, { id: 'branch:' + b.id + ':' + o.to, follow: null });
    }
    if (o.say && SAD.askMech) {
      const r = SAD.askMech.ask(o.say, { source: 'branch' });
      return Object.assign({}, r, { id: 'branch:' + b.id + ':' + norm(o.say).replace(/\s+/g, '_'), follow: null });
    }
    if (o.causes && o.causes.length) return causeAnswer(b, o);
    return noteAnswer(b, o);
  }

  /* ---- what the car itself is showing ----
     An answer that ignores the car in front of the person is the same answer for a car with a
     code on the screen and a car with nothing. These two sentences put the car's own state into
     the answer: the code that is really present, and the last value of the reading that decides
     the question, with its age and whether it sits inside the range the app prints. Nothing is
     stated that the app does not hold; a reading that is not there is not mentioned. ---- */
  const num = (n) => {
    const d = String(Math.abs(Math.round(n)));
    if (SAD.lang !== 'ar') return String(Math.round(n));
    const ar = '٠١٢٣٤٥٦٧٨٩';
    return d.replace(/[0-9]/g, (c) => ar[+c]);
  };
  const TOPIC_READINGS = {
    overheat: ['coolant', 'iat'], misfire: ['ltft', 'rpm'], weak: ['maf', 'map'],
    fueluse: ['ltft', 'stft'], start: ['volts', 'rpm'], charging: ['volts'],
    gearbox: ['rpm', 'speed'], smoke: ['ltft'], water: ['coolant'], elec: ['volts'],
    noise: ['rpm'], brakes: ['speed'], ac: ['iat'], tyres: ['speed'], oil: ['rpm']
  };
  const TOPIC_CAUSES = {};
  BR.forEach((b) => {
    const ids = [];
    b.opts.forEach((o) => (o.causes || []).forEach((id) => { if (ids.indexOf(id) < 0) ids.push(id); }));
    TOPIC_CAUSES[b.id] = ids;
  });

  /* the code on the screen, when the library's own cause graph for this topic holds it */
  function codeSentence(topicId) {
    const ctx = SAD.askCtx;
    if (!ctx) return '';
    const hit = ctx.codeFor(TOPIC_CAUSES[topicId] || []);
    if (!hit) return '';
    const sevAr = ['', 'معلومة', 'تنبيه', 'تحذير', 'حرج'][hit.sev || 0] || '';
    return T('On the screen you have ' + hit.code + (sevAr ? ', its level is ' + sevAr + '.' : '.'),
      'وعلى الشاشة عندك ' + hit.code + (sevAr ? '، مستواه ' + sevAr + '.' : '.'));
  }

  /* the reading that decides this question, quoted with its age and its range */
  function readingSentence(topicId) {
    const ctx = SAD.askCtx;
    if (!ctx) return '';
    const keys = TOPIC_READINGS[topicId] || [];
    for (let i = 0; i < keys.length; i++) {
      const r = ctx.reading(keys[i]);
      if (!r) continue;
      const age = r.age == null ? '' : (r.age <= 1 ? T(' from a moment ago', ' من لحظة') : T(' from ' + r.age + ' seconds ago', ' من ' + num(r.age) + ' ثواني'));
      const val = num(r.value) + (r.unit ? ' ' + r.unit : '');
      if (r.range === 'high' && r.warn && r.warn[1] != null) {
        return T('Last reading: ' + r.en + ' ' + val + age + ', above the limit the app flags (' + num(r.warn[1]) + ' ' + r.unit + ').',
          'آخر قراية: ' + r.ar + ' ' + val + age + '، وده فوق الحد اللي التطبيق بينبّه عنده (' + num(r.warn[1]) + ' ' + r.unit + ').');
      }
      if (r.range === 'low' && r.warn && r.warn[0] != null) {
        return T('Last reading: ' + r.en + ' ' + val + age + ', below the limit the app flags (' + num(r.warn[0]) + ' ' + r.unit + ').',
          'آخر قراية: ' + r.ar + ' ' + val + age + '، وده تحت الحد اللي التطبيق بينبّه عنده (' + num(r.warn[0]) + ' ' + r.unit + ').');
      }
      return T('Last reading: ' + r.en + ' ' + val + age + ', inside the range the app expects.',
        'آخر قراية: ' + r.ar + ' ' + val + age + '، وجوه المدى اللي التطبيق متوقعه.');
    }
    return '';
  }
  function evidence(topicId) {
    return [codeSentence(topicId), readingSentence(topicId)].filter(Boolean).join(' ');
  }
  /* the answer plus what the car is showing, never the same sentence twice */
  function withEvidence(r, topicId) {
    if (!r || !r.text || !topicId) return r;
    const ev = evidence(topicId);
    if (!ev || r.text.indexOf(ev) >= 0) return r;
    return Object.assign({}, r, { text: r.text + ' ' + ev });
  }

  /* ---- the session: the last few turns, and which branches have already been narrowed ----
     The thread itself lives in SAD.askDlg so it outlives one call; the variables here mirror it
     so the rest of this file reads the same way it always did. ---- */
  let pending = null, turns = [], used = {};
  let lastTopic = null, lastCtx = null;
  const DLG = () => SAD.askDlg || null;
  function setPending(id) {
    pending = id || null;
    const d = DLG(); if (!d) return;
    if (id) d.ask(id); else d.clearAsked();
  }
  function setTopic(id) {
    lastTopic = id || null;
    const d = DLG(); if (d && id) d.setTopic(id);
  }
  function setCtx(topic, causes, note) {
    lastCtx = { topic: topic || lastTopic, causes: (causes || []).slice(), note: note || null };
    const d = DLG(); if (!d) return;
    if (topic) d.setTopic(topic);
    d.setCauses((causes || []).slice(), note || null);
  }

  /* One sentence can carry two things. «مساء الفل، العربية بتسخن» is a greeting and a question,
     and dropping either half is what made a greeting look ignored and a question look answered
     twice. Split on punctuation and on the conjunctions that join clauses, then read each part. */
  function splitClauses(q) {
    return String(q || '')
      .split(/[،,؛;؟?!.]+|\s+(?:و|ثم|بس|لكن)\s+/)
      .map((x) => x.trim())
      .filter(Boolean);
  }

  /* a follow-up with no subject of its own: it belongs to the topic that is already open */
  const FOLLOW = {
    meaning: ['يعني ايه', 'يعنى ايه', 'ايه معنى', 'معنى', 'معناها', 'ايه يعنى'],
    when: ['امتى', 'امتي', 'بيحصل امتى', 'بتحصل امتى', 'وقت ايه', 'فى اى وقت', 'في أي وقت'],
    why: ['ليه', 'ليه كده', 'السبب', 'اسباب', 'أسباب', 'ليه بيحصل'],
    test: ['اعمل ايه', 'أعمل إيه', 'افحص ايه', 'أفحص إيه', 'اختبار ايه', 'الاختبار', 'ابدأ بايه', 'أبدأ بإيه', 'اطمن ازاي'],
    more: ['تاني', 'حاجة تانية', 'وبعدين', 'بعد كده', 'بعدين', 'ايه تاني', 'إيه تاني', 'وبعد']
  };
  function followKind(nq) {
    /* «وامتى؟» is the same question as «امتى»: the conjunction and the question mark are not
       part of it, and reading them as part of the word is why a follow-up used to miss. */
    const strip = (x) => norm(x).replace(/[؟?!.،,؛;]/g, '').replace(/^و/, '');
    const toks = String(nq).split(' ').map(strip).filter(Boolean);
    if (!toks.length || toks.length > 5) return null;
    const flat = ' ' + toks.join(' ') + ' ';
    const has = (arr) => arr.some((x) => flat.indexOf(' ' + strip(x) + ' ') >= 0);
    if (has(FOLLOW.meaning)) return 'meaning';
    if (has(FOLLOW.when)) return 'when';
    if (has(FOLLOW.why)) return 'why';
    if (has(FOLLOW.test)) return 'test';
    if (has(FOLLOW.more)) return 'more';
    return null;
  }

  function followOf(b, again) {
    const head = again
      ? T('I am still on the same question. Pick one of these so the answer fits your case:', 'لسه مستني منك الاختيار. اختار واحدة من دول عشان الإجابة تبقى على مقاس حالتك:')
      : T(b.q.en, b.q.ar);
    return { id: 'ask:' + b.id, state: 'listen', text: head, chips: b.opts.map((o) => T(o.en, o.ar)), follow: { id: b.id } };
  }
  function remember(nq, id) {
    const seen = turns.filter((t) => t.nq === nq && t.id === id).length;
    turns.push({ nq: nq, id: id });
    if (turns.length > 6) turns.shift();
    return seen;
  }

  /* a short answer about the last thing we were on, instead of starting the conversation over */
  const SHORT_WORDS = {
    yes: ['ايوه', 'ايوا', 'اه', 'تمام', 'مظبوط', 'صح', 'بالظبط', 'ايوه كده'],
    no: ['لا', 'لاء', 'غلط', 'مش كده', 'مش صح'],
    next: ['طب اعمل ايه', 'اعمل ايه', 'وبعدين', 'بعدين', 'ايه تاني', 'ايه الحل', 'اعمل ايه دلوقتي', 'وبعد كده'],
    danger: ['ده خطر', 'خطر', 'خطير', 'ده خطير', 'ينفع امشي']
  };
  function shortKind(nq) {
    const w = nq.split(' ').filter(Boolean);
    if (!w.length || w.length > 4) return null;
    for (const k in SHORT_WORDS) if (SHORT_WORDS[k].some((x) => (' ' + nq + ' ').indexOf(' ' + norm(x) + ' ') >= 0)) return k;
    return null;
  }

  function ask(text, opts) {
    const q = String(text || '').trim();
    const nq = norm(q);
    if (!nq) return SAD.askMech.ask(q, opts);
    /* the question we left open, read before anything in this turn can clear it: steps below clear the
       pending state as soon as a new subject looks likely, and a turn that turns out to be the ANSWER
       to our own question would then have nothing left to check against */
    const openAtEntry = pending || (SAD.askDlg && SAD.askDlg.asked ? SAD.askDlg.asked() : null);

    /* 0. safety, before any branch decides anything. A person with smoke coming out of the bonnet does
       not need a narrowing question first: they need to be out of the car. These lines are fixed, are
       never reworded by the hash, and are the same words every time, because a changing instruction
       about stopping reads as doubt about the instruction. They do not diagnose either: stop safely,
       then the one question that narrows it. */
    const URGENT = [
      { id: 'smoke', re: /دخان|بيدخن|بتدخن|حريق|حريقة|شياط|بيحرق|ريحة شياط|burning|smok|fire/,
        ar: 'دخان أو ريحة شياط: اقف في مكان آمن، طفّي العربية، وابعد عنها. متكملش مشوار.',
        en: 'Smoke or a burning smell: stop somewhere safe, switch the engine off and step away from the car. Do not carry on driving.',
        topic: 'overheat' },
      { id: 'brakes', re: /(الفرامل|فرامل).*(مش شغال|مش بتمسك|بتضرب|لتحت|للارض|اسفنجي|بتهرب)|(مفيش|مافيش) فرامل|brakes?.*(fail|not work|floor|spongy)/,
        ar: 'الفرامل مش بتمسك أو البدال بينزل للأرض: متسوقش العربية. عربية إنقاذ أو ميكانيكي، والفرامل آخر حاجة تتجرب على الطريق.',
        en: 'Brakes that do not hold, or a pedal that sinks to the floor: do not drive the car. Recovery or a mechanic, and brakes are the last thing to test on the road.' },
      { id: 'steering', re: /(الدركسيون|التوجيه).*(تقيل|قفل|مش بيرد|فقدت)|steering.*(heavy|locked|lost|fail)/,
        ar: 'الدركسيون بقى تقيل أو فقدت السيطرة: اقف في أمان على طول ومتكملش.',
        en: 'Steering gone heavy, or control lost: stop somewhere safe now and do not carry on.' },
      { id: 'fuel', re: /ريحة بنزين|ريحة وقود|بنزين بيسيل|تسريب بنزين|fuel smell|petrol smell|smell of fuel/,
        ar: 'ريحة بنزين قوية: اقف في مكان آمن بعيد عن أي مصدر نار، وطفّي العربية، ومتشغّلهاش تاني قبل ما تتشاف.',
        en: 'A strong fuel smell: stop somewhere safe and away from any source of ignition, switch the engine off, and do not start it again before it is looked at.' }
    ];
    for (const u of URGENT) {
      if (!u.re.test(nq) && !u.re.test(String(q).toLowerCase())) continue;
      const ub = u.topic ? byId(u.topic) : null;
      let tail = '';
      if (ub) { setTopic(ub.id); setPending(ub.id); tail = ' ' + T(ub.q.en, ub.q.ar); }
      else tail = ' ' + T('What is the car doing right now?', 'العربية بتعمل إيه دلوقتي بالظبط؟');
      return { id: 'safety:' + u.id, state: 'listen', safety: true, text: T(u.en, u.ar) + tail, chips: ['sev', 'start'] };
    }

    /* 0. a greeting, thanks, a goodbye, praise or a joke is not a car question: answer it, and
       leave a way back into the car. Never "I do not know" for one of these. */
    const soc = socialMatch(nq);
    if (soc) {
      setPending(null);
      const line = pick('soc:' + soc.id, soc.lines, nq);
      return { id: 'social:' + soc.id, state: 'talk', text: T(line.en, line.ar), chips: ['start', 'sev'] };
    }

    /* 0.5 one sentence, two jobs: a greeting and a question. Both are answered, in that order,
       and the greeting is never dropped just because the sentence also asks something. */
    const parts = splitClauses(q);
    if (parts.length > 1) {
      const socPart = parts.find((x) => socialMatch(norm(x)));
      const rest = parts.filter((x) => x !== socPart);
      if (socPart && rest.length) {
        const sc = socialMatch(norm(socPart));
        const r = ask(rest.join(' '), opts);
        const lead = sc.ack ? T(sc.ack.en, sc.ack.ar) : T(pick('soc:' + sc.id, sc.lines, norm(q)).en, pick('soc:' + sc.id, sc.lines, norm(q)).ar);
        return Object.assign({}, r, { id: r.id, text: lead + ' ' + r.text });
      }
    }

    /* 0.7 small talk with a nickname or a how-are-you attached: answer like a person would and
       turn the conversation to the car, instead of reading it as a question the library lacks. */
    if (!soc) {
      const st = smallTalk(nq);
      const warm = T('Good to hear from you. Tell me what the car is doing and I will take it from there.',
        'يسعدني كلامك. قولي العربية بتعمل إيه وأنا أكمّل معاك من هناك.');
      const greet = st && st.ack ? T(st.ack.en, st.ack.ar) + ' ' : '';
      if (st || /(عامل ايه|ازيك|ازايك|اخبارك|الاخبار|الحال|الجديد)/.test(nq)) {
        setPending(null);
        return { id: 'social:smalltalk', state: 'talk', chips: ['start', 'sev'], text: greet + warm };
      }
    }

    /* 1. is this the answer to the narrowing question I just asked? */
    if (pending) {
      const b = byId(pending);
      const o = b && b.opts.find((x) => optMatch(x, nq));
      if (o) {
        setPending(null);
        const r = answerFor(b, o);
        setCtx(b.id, o.causes, o.note);
        remember(nq, r.id);
        if (r.id === 'unknown') {
          const line = pick('out:car', OUT_CAR, nq);
          return { id: r.id, state: 'talk', text: T(line.en, line.ar), chips: (r.chips && r.chips.length) ? r.chips : ['start', 'sev'] };
        }
        return withEvidence(Object.assign({}, r, { text: decorate(r.text) }), b.id);
      }
      if (b && branchScore(b, nq) >= 2) return followOf(b, true);
      setPending(null);
    }

    /* 1.4 a follow-up with no subject of its own stays on the open topic: «وامتى؟», «ليه؟»,
       «أعمل إيه؟», «وبعدين؟». Without this it fell back to the opening line, which reads as the
       machine forgetting what was just said. */
    const fk = followKind(nq);
    const dlg = DLG();
    const openTopic = (dlg && dlg.topic()) || lastTopic;
    if (fk && openTopic) {
      const ob = byId(openTopic);
      const openCauses = (dlg && dlg.causes().length ? dlg.causes() : (lastCtx && lastCtx.causes) || []);
      const optCauses = ob && ob.opts && ob.opts[0] ? (ob.opts[0].causes || []) : [];
      const ids = openCauses.length ? openCauses : optCauses;
      if (fk === 'when' && ob) {
        const f = followOf(ob, false);
        f.id = 'follow:when';
        f.text = T('The timing is what separates the causes. ' + f.text, 'الوقت هو اللي بيفرق بين الأسباب. ' + f.text);
        return f;
      }
      if (fk === 'why') {
        const cs = ids.map(cause).filter(Boolean).slice(0, 3);
        if (cs.length) {
          return withEvidence({ id: 'follow:why', state: 'talk', chips: ['test', 'sev'],
            text: T('The causes the library holds for this: ' + cs.map((c) => c.en).join(' · ') + '.',
              'الأسباب المرجحة في المكتبة للحالة دي: ' + cs.map((c) => c.ar).join(' · ') + '.') }, openTopic);
        }
      }
      if (fk === 'test') {
        const c = cause(ids[0]);
        if (c) {
          return withEvidence({ id: 'follow:test', state: 'talk', chips: ['sev', 'causes'],
            text: T('The first test: ' + c.test.en + ' If it passes: ' + c.fix.en,
              'أول اختبار: ' + c.test.ar + ' ولو عدّى: ' + c.fix.ar) }, openTopic);
        }
      }
      if (fk === 'more') {
        /* nothing answered yet (the topic is still a question): start from the branch's own
           first cause instead of claiming the library has nothing to add */
        if (dlg && !dlg.causes().length && ids.length) dlg.setCauses(ids, null), dlg.seedCauses(ids);
        const nextId = dlg ? dlg.nextCause() : null;
        const c2 = cause(nextId);
        if (c2) {
          return withEvidence({ id: 'follow:more', state: 'talk', chips: ['test', 'sev'],
            text: T('The next cause in the library: ' + c2.en + '. Test: ' + c2.test.en,
              'السبب اللي بعده في المكتبة: ' + c2.ar + '. الاختبار: ' + c2.test.ar) }, openTopic);
        }
        return { id: 'follow:more', state: 'talk', chips: ['start', 'sev'],
          text: T('That is every cause the library holds for this one. The next step is the test above.',
            'دي كل الأسباب اللي المكتبة شايلاها للحالة دي. الخطوة اللي بعدها هي الاختبار اللي فوق.') };
      }
      if (fk === 'meaning') {
        const term = nq.replace(/^(يعني ايه|يعنى ايه|ايه معنى|ايه يعنى|معنى|معناها)\s*/, '');
        if (term) {
          const r = SAD.askMech.ask(term, opts);
          if (r && r.id !== 'unknown') return Object.assign({}, r, { id: 'follow:meaning' });
        }
      }
    }

    /* 1.5 «أيوه» / «لأ» / «وبعدين» / «ده خطر؟» about the last thing we said, not a new question */
    const sr = shortKind(nq);
    if (sr && lastCtx) {
      if (sr === 'next') {
        const c = lastCtx.causes && lastCtx.causes.length ? cause(lastCtx.causes[0]) : null;
        if (c) return { id: 'next', state: 'talk', chips: ['start', 'sev'],
          text: T('First check: ' + c.test.en + ' Then: ' + c.fix.en,
            'أول حاجة تتأكد منها: ' + c.test.ar + ' وبعد كده: ' + c.fix.ar) };
        return { id: 'next', state: 'talk', chips: ['start', 'sev'],
          text: T('I have no further step in the library for this one. What I gave you is what I have.',
            'مفيش عندي خطوة تانية في المكتبة للحالة دي. اللي قلته هو اللي عندي.') };
      }
      if (sr === 'danger') {
        if (lastCtx.note) return { id: 'danger', state: 'talk', chips: ['sev', 'start'], text: T(lastCtx.note.en, lastCtx.note.ar) };
        const c = lastCtx.causes && lastCtx.causes.length ? cause(lastCtx.causes[0]) : null;
        return { id: 'danger', state: 'talk', chips: ['sev', 'start'],
          text: c ? T('I do not rate this case on its own: my rating is per code, and no code is known yet. The safe next step: ' + c.test.en,
            'الحالة دي مش متصنفة عندي لوحدها: التصنيف عندي لكل كود، والكود لسه مش معروف. الخطوة الآمنة اللي بعدها: ' + c.test.ar)
            : T('I do not rate this case on its own, and no code is known yet.', 'الحالة دي مش متصنفة عندي لوحدها، والكود لسه مش معروف.') };
      }
      const lt = byId(lastTopic);
      if (lt) {
        used[lt.id] = true;
        setPending(lt.id);
        const f = followOf(lt, false);
        f.text = T((sr === 'yes' ? 'Right. ' : 'OK, not that. ') + f.text, (sr === 'yes' ? 'تمام. ' : 'طيب مش كده. ') + f.text);
        return f;
      }
    }

    /* 2. which topic is he on about? scored over the whole sentence, never first match only */
    if (!hasCode(nq)) {
      const m = ENGINE.classify(q);
      if (m.mode === 'topic') {
        const b = byId(m.top.id);
        if (b) {
          setTopic(b.id);
          if (!used[b.id]) {
            used[b.id] = true;
            setPending(b.id);
            const f = followOf(b, false);
            const ack0 = greetAck(nq);
            if (ack0) f.text = T(ack0.ack.en, ack0.ack.ar) + ' ' + f.text;
            return withEvidence(f, b.id);
          }
        }
      } else if (m.mode === 'two') {
        const A = byId(m.top.id), B2 = byId(m.second.id);
        if (A && B2) {
          setTopic(A.id);
          return { id: 'which', state: 'talk', chips: [ENGINE.PICK[A.id], ENGINE.PICK[B2.id]],
            text: T('Do you mean: ' + A.q.en + ' Or: ' + B2.q.en + ' Tap one and I take it from there.',
              'تقصد إيه بالظبط: ' + ENGINE.PICK[A.id] + ' ولا ' + ENGINE.PICK[B2.id] + '؟ دوس على واحدة وأنا أكمّل.') };
        }
      }
      const b2 = matchBranch(nq);
      if (b2 && !used[b2.id]) {
        setTopic(b2.id);
        used[b2.id] = true;
        setPending(b2.id);
        const f2 = followOf(b2, false);
        const ack1 = greetAck(nq);
        if (ack1) f2.text = T(ack1.ack.en, ack1.ack.ar) + ' ' + f2.text;
        return withEvidence(f2, b2.id);
      }
    }

    /* our own question is still open and this reply matched none of its options: say so and put the
       options back, instead of refusing the answer to the question we just asked.
       The open question lives in two places - this module's `pending` and the dialog's `asked` - and
       they drift: the probe (tests/probe-pending.mjs) shows the dialog still holding «noise» while
       `pending` is empty, which is why a guard on `pending` alone never fired. The dialog's copy is the
       one that survives the turn boundary, so it is read here as well. */
    const openQ = pending || openAtEntry;
    if (openQ) {
      const pb = byId(openQ);
      if (pb && pb.opts) { setPending(openQ); return followOf(pb, true); }
    }

    let r = SAD.askMech.ask(q, opts);

    /* 3. nothing in the library: say it softly and keep the way in, instead of a wall */
    if (r && r.id === 'unknown') {
      const car = hasCar(nq);
      const line = pick('out:' + (car ? 'car' : 'other'), car ? OUT_CAR : OUT_OTHER, nq);
      return { id: r.id, state: 'talk', text: T(line.en, line.ar), chips: (r.chips && r.chips.length) ? r.chips : ['start', 'sev'] };
    }

    /* 4. a real answer: the opener and the occasional aside vary, the substance does not */
    r = Object.assign({}, r, { text: decorate(r.text) });
    lastCtx = lastCtx || { topic: lastTopic, causes: [], note: null };
    const ack = greetAck(nq);
    if (ack) r.text = T(ack.ack.en, ack.ack.ar) + ' ' + r.text;
    const seen = remember(nq, r.id);
    if (seen) {
      r.text = r.text + ' ' + T('(You asked this before in this conversation, so it is the same answer: I have nothing new to add to it.)',
        '(سألتني السؤال ده قبل كده في المحادثة دي، فالإجابة هي هي: مفيش عندي حاجة جديدة أضيفها.)');
    }
    return r;
  }

  SAD.askFlow = {
    ask: ask,
    reset() { pending = null; turns = []; used = {}; lastTopic = null; lastCtx = null; const d = DLG(); if (d) d.reset(); },
    classify: (t) => ENGINE.classify(t),
    pending: () => pending,
    branches: () => BR.map((b) => b.id),
    chipLabel: (k) => (SAD.askMech && SAD.askMech.chipLabel ? SAD.askMech.chipLabel(k) : k)
  };
})();
