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
  const hasCar = (nq) => CAR_WORDS.some((w) => nq.indexOf(norm(w)) >= 0);

  const SOC = [
    { id: 'morning', keys: ['صباح', 'صباحو'],
      ack: { ar: 'صباح الخير.', en: 'Morning.' },
      lines: [
        { ar: 'صباح الخير. أنا هنا. العربية فيها حاجة مضايقاك النهاردة؟', en: 'Morning. I am here. Is something in the car bothering you today?' },
        { ar: 'صباح النور. قولي إيه اللي في العربية وأنا أبدأ معاك.', en: 'Morning. Tell me what the car is doing and I will start with you.' },
        { ar: 'صباح الفل. تحب نبدأ من الكود اللي على الشاشة ولا من العرض اللي حاسس بيه؟', en: 'Morning. Shall we start from the code on the screen, or from the symptom you feel?' }
      ] },
    { id: 'evening', keys: ['مساء', 'مسا الخير', 'مساءو'],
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
    { id: 'hi', keys: ['اهلا', 'هاي', 'hi', 'hello', 'ازيك', 'ازايك', 'عامل ايه', 'عامل إيه', 'اخبارك', 'أخبارك', 'ايه الاخبار', 'إيه الأخبار', 'ايه الجديد'],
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
        { ar: 'ربنا يكرمك. أنا هنا لو احتجت حاجة تانية في العربية.', en: 'Thank you. I am here if you need anything else on the car.' }
      ] },
    { id: 'bye', keys: ['سلام', 'باي', 'تصبح على خير', 'اشوفك', 'يلا باي', 'bye', 'good night', 'goodnight'],
      lines: [
        { ar: 'سلام. خلي بالك من نفسك، ولو العربية عملت حاجة أنا موجود.', en: 'Bye. Take care, and if the car acts up I am here.' },
        { ar: 'تصبح على خير. تحت أمرك في أي وقت.', en: 'Good night. Here whenever you need.' },
        { ar: 'باي. العربية معاك، وأنا معاك في التطبيق.', en: 'Bye. The car is with you, and I am in the app.' }
      ] },
    { id: 'praise', keys: ['جامد', 'حلو', 'تحفه', 'عاش', 'برافو', 'شاطر', 'بتفهم', 'فاهم حاجه', 'عظيم', 'ممتاز', 'بجد', 'هاتسيب الشغل', 'تشتغل عندي', 'بتشتغل عندي'],
      lines: [
        { ar: 'تسلم. أنا مش بعرف أكتر من اللي في التطبيق، بس بحاول أوصله بسرعة.', en: 'Thanks. I do not know more than what is in the app; I just try to get to it fast.' },
        { ar: 'حبيبي. أنا مكتبة شغالة أوفلاين، مش عبقري. بس جرّبني في العربية.', en: 'Thank you. I am an offline library, not a genius. Try me on the car.' },
        { ar: 'لو جيت أشتغل عندك هجيب معايا المكتبة كلها. بس برّه المكتبة دي مش بعرف حاجة.', en: 'If I came to work for you I would bring the whole library. Outside it I know nothing.' }
      ] },
    { id: 'joke', keys: ['نكته', 'نكتة', 'بتضحك', 'ضحكني', 'قولي نكته', 'tell me a joke'],
      lines: [
        { ar: 'النكت مش شغلتي بصراحة، ومش هخترع واحدة. أنا في العربية: كود، سبب، اختبار. نبدأ؟', en: 'Jokes are not my job honestly, and I will not invent one. On the car I have: code, cause, test. Shall we start?' },
        { ar: 'ضحكتني. طيب نرجع للعربية: فيها إيه دلوقتي؟', en: 'That made me laugh. Now back to the car: what is it doing right now?' },
        { ar: 'لو النكتة هتصلّح العربية، قولها وأنا معاك. غير كده: العربية بتعمل إيه؟', en: 'If the joke fixes the car, tell it and I am with you. Otherwise: what is the car doing?' }
      ] }
  ];

  /* a car question the library does not hold: honest, and softer than a wall */
  const OUT_CAR = [
    { ar: 'الحتة دي مش عندي بصراحة، ومش هخمّن. اللي أعرفه كويس: الأكواد وأسبابها وأول اختبار لكل واحدة.', en: 'I honestly do not have that one, and I will not guess. What I do know well: the codes, their causes and the first test for each.' },
    { ar: 'مش لاقي إجابة عندي للسؤال ده. بس مش هسيبك: اوصفلي العرض اللي في العربية وأنا أدور عليه في اللي عندي.', en: 'I cannot find an answer for that. But I will not leave you there: describe the symptom and I will look for it in what I have.' },
    { ar: 'ده برّه اللي عندي. جرّب تقولي الكود اللي على الشاشة أو تحكي العرض بكلامك.', en: 'That is outside what I hold. Try giving me the code on the screen, or describe the symptom in your own words.' }
  ];
  /* not about the car at all: light, then straight back to it */
  const OUT_OTHER = [
    { ar: 'دي خارج شغلي، وأنا مش هخمّن. بس لو العربية فيها حاجة، أنا هنا.', en: 'That is outside my work and I will not guess. But if the car has something, I am here.' },
    { ar: 'مش هفتي في دي. اللي أنا فيه: أكواد، أسباب، واختبارات. العربية فيها إيه؟', en: 'I will not hold forth on that. What I have is codes, causes and tests. What is the car doing?' },
    { ar: 'مش عارف أرد على دي بجد. خلّينا في اللي ينفع: العربية بتعمل إيه؟', en: 'I cannot really answer that one. Let us do what helps: what is the car doing?' }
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

  const lastPick = {};
  function pick(key, arr) {
    if (!arr || !arr.length) return null;
    if (arr.length === 1) return arr[0];
    let i = Math.floor(Math.random() * arr.length);
    if (lastPick[key] === i) i = (i + 1) % arr.length;
    lastPick[key] = i;
    return arr[i];
  }
  function decorate(text) {
    if (!text || SAFETY_RE.test(text)) return text;
    let out = text;
    if (Math.random() < 0.7) { const o = pick('opener', OPENERS); out = T(o.en, o.ar) + ' ' + out; }
    if (Math.random() < 0.34) { const a = pick('aside', ASIDES); out = out + ' ' + T(a.en, a.ar); }
    return out;
  }
  const hit = (nq, k) => (k.length <= 3 ? (' ' + nq + ' ').indexOf(' ' + k + ' ') >= 0 : nq.indexOf(k) >= 0);
  function socialMatch(nq) {
    if (hasCode(nq) || nq.split(' ').length > 9) return null;
    return SOC.find((c) => c.keys.some((k) => hit(nq, norm(k)))) || null;
  }
  function greetAck(nq) {
    if (nq.split(' ').length > 9) return null;
    const c = SOC.find((x) => x.ack && x.keys.some((k) => hit(nq, norm(k))));
    return c || null;
  }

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

  /* ---- the session: the last few turns, and which branches have already been narrowed ---- */
  let pending = null, turns = [], used = {};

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

  function ask(text, opts) {
    const q = String(text || '').trim();
    const nq = norm(q);
    if (!nq) return SAD.askMech.ask(q, opts);

    /* 0. a greeting, thanks, a goodbye, praise or a joke is not a car question: answer it, and
       leave a way back into the car. Never "I do not know" for one of these. */
    const soc = socialMatch(nq);
    if (soc && !hasCar(nq)) {
      pending = null;
      const line = pick('soc:' + soc.id, soc.lines);
      return { id: 'social:' + soc.id, state: 'talk', text: T(line.en, line.ar), chips: ['start', 'sev'] };
    }

    /* 1. is this the answer to the narrowing question I just asked? */
    if (pending) {
      const b = byId(pending);
      const o = b && b.opts.find((x) => optMatch(x, nq));
      if (o) {
        pending = null;
        const r = answerFor(b, o);
        remember(nq, r.id);
        if (r.id === 'unknown') {
          const line = pick('out:car', OUT_CAR);
          return { id: r.id, state: 'talk', text: T(line.en, line.ar), chips: (r.chips && r.chips.length) ? r.chips : ['start', 'sev'] };
        }
        return Object.assign({}, r, { text: decorate(r.text) });
      }
      if (b && branchScore(b, nq) >= 2) return followOf(b, true);
      pending = null;
    }

    /* 2. a broad question with a branch that has not been used yet: ask the one narrowing question */
    if (!hasCode(nq)) {
      const b = matchBranch(nq);
      if (b && !used[b.id]) {
        used[b.id] = true;
        pending = b.id;
        const f = followOf(b, false);
        const ack0 = greetAck(nq);
        if (ack0) f.text = T(ack0.ack.en, ack0.ack.ar) + ' ' + f.text;
        return f;
      }
    }

    let r = SAD.askMech.ask(q, opts);

    /* 3. nothing in the library: say it softly and keep the way in, instead of a wall */
    if (r && r.id === 'unknown') {
      const car = hasCar(nq);
      const line = pick('out:' + (car ? 'car' : 'other'), car ? OUT_CAR : OUT_OTHER);
      return { id: r.id, state: 'talk', text: T(line.en, line.ar), chips: (r.chips && r.chips.length) ? r.chips : ['start', 'sev'] };
    }

    /* 4. a real answer: the opener and the occasional aside vary, the substance does not */
    r = Object.assign({}, r, { text: decorate(r.text) });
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
    reset() { pending = null; turns = []; used = {}; for (const k in lastPick) delete lastPick[k]; },
    pending: () => pending,
    branches: () => BR.map((b) => b.id),
    chipLabel: (k) => (SAD.askMech && SAD.askMech.chipLabel ? SAD.askMech.chipLabel(k) : k)
  };
})();
