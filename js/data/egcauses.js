/* Egyptian conditions as first-class causes, not a footnote.
   Every line here answers one question about a cause the library already carries: why does it turn up
   more often on an Egyptian road? Heat, dust, fuel quality, stop-and-go traffic and road surface.
   Nothing is invented: no percentages, no promises, no parts recommended. It is context for the
   technician, and the verification test in the cause itself stays the only thing that confirms it. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const EG = { causes: {} };
  const e = (id, en, ar) => (EG.causes[id] = { en, ar });

  /* dust */
  e('maf_dirty',
    'Dust reaches the sensor faster here: unpaved roads, building sites and the fine sand that hangs after a khamsin. A dirty MAF reads low and leans the mixture out.',
    'التراب بيوصل للحساس أسرع عندنا: طرق ترابية ومواقع بناء والغبار الناعم اللي بيفضل معلق بعد الخماسين. الحساس المتّسخ بيقرأ أقل من الحقيقة ويفقّر الخليط.');
  e('egr',
    'Stop-and-go traffic keeps exhaust gas recirculating at low load, and dust in the intake air turns into soot that cakes the valve and its passages.',
    'الزحمة بتخلي غاز العادم يرجع للمحرك على الأحمال الصغيرة، والتراب في هواء السحب بيتحول هباب يتكتل على الصمام ومجاريه.');
  e('tps',
    'Dust settles on the throttle plate and around the shaft, so the plate sticks slightly and the sensor reads a position the engine did not ask for.',
    'التراب بيستقر على بوابة الفراشة وحول محورها، فالفراشة بتلزق شوية والحساس يقرأ وضع مش اللي المحرك طلبه.');
  e('idle',
    'The same dust film on the throttle body makes idle hunt, and the traffic means the engine spends most of its life at idle where that shows first.',
    'نفس طبقة التراب على جسم الفراشة بتخلي السلانسيه يلعب، والزحمة معناها إن المحرك بيقضي معظم عمره على السلانسيه، فالمشكلة بتبان هناك الأول.');
  e('tone_ring',
    'Road grit and hub dust get between the tone ring and the sensor, and a ring that has been hit by a kerb or a pothole gives a signal the ABS cannot trust.',
    'حصى الطريق وتراب العجل بيدخلوا بين حلقة النبض والحساس، والحلقة اللي اتخبطت في رصيف أو مطب بتدي إشارة ABS ما يقدرش يثق فيها.');
  e('wheel_sens',
    'The sensor and its cable live in the dirtiest place on the car: dust, water from washing and road salt shorten the cable and fill the connector.',
    'الحساس والكابل بتاعه في أوسخ مكان في العربية: تراب ومياه غسيل وملح الطريق بيقصّروا الكابل ويملّوا الفيشة.');
  e('terminal',
    'Heat and dust together corrode battery posts and ground straps faster, and a ground that looks tight can still be a poor connection.',
    'الحرارة والتراب مع بعض بيبوظوا أطراف البطارية وأسلاك الأرضي أسرع، والأرضي اللي شكله محكم ممكن يكون توصيله ضعيف.');

  /* heat */
  e('thermo',
    'A thermostat that sticks open shows up hardest in winter mornings, but the summer heat is what warps it in the first place.',
    'الترموستات اللي بيفضل مفتوح بيبان أوضح في صباح الشتا، لكن حرارة الصيف هي اللي بتلوّحه من الأصل.');
  e('coolant',
    'Long summer idling with the air conditioning on is the hardest thing the cooling system does here, and a small leak that never shows on a short trip empties it.',
    'الوقوف الطويل في عز الصيف والتكييف شغال هو أقسى حاجة على نظام التبريد عندنا، والتسريب الصغير اللي مش بيبان في مشوار قصير بيفضّيه.');
  e('fan',
    'The fan works far more hours a year here than in a mild climate, so its relay and connector wear out sooner than the schedule suggests.',
    'المراوح بتشتغل ساعات في السنة أكتر بكتير من البلاد الباردة، فالكتاوت والفيشة بيستهلكوا أسرع من الجدول.');
  e('ect',
    'A coolant temperature sensor that drifts reads plausible numbers, and in this heat the difference between a real and a false reading is what decides the fan and the mixture.',
    'حساس حرارة المياه اللي بيزيح بيقرأ أرقام معقولة، وفي الحر ده الفرق بين قراءة حقيقية وقراءة غلط هو اللي بيحدد المروحة والخليط.');
  e('coil',
    'Coils and their boots sit on top of the engine and bake: the heat cycle cracks the insulation long before the coil is old.',
    'الكويلات وأكياسها فوق المحرك وبتستوي: دورات الحر والبرد بتشقّ العزل قبل ما الكويل يقدم أصلاً.');
  e('batt',
    'A battery that starts the car every morning in 40°C gives up earlier than its rated life: heat is harder on it than cold.',
    'بطارية بتدوّر العربية كل صباح في ٤٠ درجة بتسلم قبل عمرها المكتوب: الحر عليها أقسى من البرد.');
  e('atf',
    'Traffic with no airflow under the car cooks the transmission fluid, and burnt fluid is the start of most of the shift faults in this list.',
    'الزحمة من غير هوا تحت العربية بتطبخ زيت الفتيس، والزيت المحروق بداية معظم أعطال النقل في القايمة دي.');
  e('hv_cool',
    'The hybrid battery cooling fan pulls the same dusty air the cabin gets, and in this heat a blocked duct raises the pack temperature quickly.',
    'مروحة تبريد بطارية الهايبرد بتسحب نفس الهوا التراب اللي بيدخل الكابينة، وفي الحر ده مجرى مسدود بيرفع حرارة البطارية بسرعة.');
  e('tyre_low',
    'Road temperature here can add real pressure to a tyre that was set cold, so a reading taken at noon is not the same as the one the car expects in the morning.',
    'حرارة الأسفلت عندنا بتزود ضغط حقيقي في الإطار اللي متظبط بارد، فالقراءة اللي بتاخدها الضهر مش زي اللي العربية مستنياها الصبح.');

  /* fuel */
  e('inj_dirty',
    'Fuel that carries water or grit leaves a film on the injector nozzle, and a partly blocked injector shows as a misfire that moves between cylinders.',
    'البنزين اللي فيه مياه أو شوائب بيسيب طبقة على فونية البخاخ، والبخاخ المسدود جزئياً بيبان كـ missfire بيتنقل بين السلندرات.');
  e('fuel_press',
    'A pump and filter that have drunk years of fuel with sediment deliver less pressure at load, and the car feels fine at idle and flat on the road.',
    'طلمبة وفلتر شربوا سنين بنزين فيه رواسب بيوصّلوا ضغط أقل مع الحمل، فالعربية تبقى تمام على السلانسيه وضعيفة على الطريق.');
  e('cat',
    'A converter that has run on rich mixture or on fuel that did not burn fully ends up coated, and the coating is what the downstream sensor sees.',
    'المحول الحفزي اللي اشتغل بخليط غني أو ببنزين محترقش كويس بيتغلف، والتغليف ده هو اللي حساس الشكمان التاني بيشوفه.');
  e('plug',
    'Short trips in traffic never let the plug reach its cleaning temperature, so deposits build up and the gap erodes unevenly.',
    'المشاوير القصيرة في الزحمة مش بتخلي البوجيهة توصل لحرارة التنضيف، فالرواسب بتتراكم والخلوص بيقصر بشكل غير متساوي.');
  e('knock',
    'Low-octane fuel in summer heat is exactly the condition a knock sensor is there to catch, and a sensor that has been knocked about reports noise that is not there.',
    'بنزين أوكتان أقل في حر الصيف هو بالظبط الحالة اللي حساس السفقة موجود عشانها، والحساس اللي اتخبط بيبلّغ عن صوت مش موجود.');
  e('vacuum',
    'Rubber hoses harden faster in this heat and crack at the clamps, and the dust that gets in through the crack is what makes the leak grow.',
    'خراطيم الكاوتش بتتقصف أسرع في الحر ده وبتتشقق عند الأفايز، والتراب اللي بيدخل من الشق هو اللي بيكبّر التسريب.');
  e('evap',
    'A tank that is filled to the brim in the heat pushes liquid into the canister, and a canister soaked once does not recover its ability to hold vapour.',
    'التنك اللي بيتفول لآخره في الحر بيدفع بنزين سايل للكانستر، والكانستر اللي اتغرق مرة مش بيرجع يستوعب البخار زي الأول.');

  EG.causesCount = Object.keys(EG.causes).length;
  SAD.EG = EG;
  /* the local line for one cause, or '' when this cause has no local context worth adding */
  SAD.egCause = function (id) { return (EG.causes[id] || null); };
  SAD.egHTML = function (id) {
    const c = EG.causes[id]; if (!c) return '';
    const ar = (SAD.lang === 'ar');
    return '<small class="eg"><b>' + (ar ? 'في مصر' : 'In Egypt') + '</b> ' + SAD.esc(ar ? c.ar : c.en) + '</small>';
  };
})();
