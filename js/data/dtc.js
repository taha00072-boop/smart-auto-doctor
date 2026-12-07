/* DTC knowledge base. Generic SAE J2012 P0xxx codes, a few B/C/U codes, and a few manufacturer-specific examples.
   scope: 'generic' (SAE standard meaning) | 'common' (meaning varies by maker, verify with OEM data) | 'mfr' (single-maker code).
   Causes are library items (with their own verification test + repair step) weighted per code (prior likelihood, 0-100).
   This is a starter database: it is NOT exhaustive and must be reviewed by a qualified technician. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const C = {};
  const c = (id, en, ar, tEn, tAr, fEn, fAr) => (C[id] = { id, en, ar, test: { en: tEn, ar: tAr }, fix: { en: fEn, ar: fAr } });
  c('vacuum', 'تسريب هوا أو فاكيوم (خراطيم، جوان المانيفولد، PCV)', 'اعمل اختبار دخان على مسار السحب، أو رش منظف كاربوريتر على الوصلات والمحرك داير (لو اللفات اتغيرت يبقى فيه تسريب). وقارن تصحيح الوقود الطويل على السلانسيه وعند ٢٥٠٠ لفة: التسريب بيبان أوضح على السلانسيه.', 'غيّر الخراطيم أو الجوانات المشرشرة، واحكم الوصلات، وبعد كده امسح الأكواد واعمل الفحص تاني.', 'اختبار دخان للمانيفولد أو رش منظف كاربوريتر على الوصلات والمحرك دائر (تغير الدوران = تسريب). قارن تصحيح الوقود الطويل على السلانسيه وعند ٢٥٠٠ دورة/د: التسريب يكون أسوأ على السلانسيه.',
    'Replace cracked hoses / gaskets or reseat loose connections, then clear codes and re-scan.', 'استبدال الخراطيم أو الجوانات المشروخة وإحكام الوصلات ثم مسح الأكواد وإعادة الفحص.');
  c('maf_dirty', 'حساس MAF متوسّخ أو قرايته مزيحة', 'قارن قراية MAF على السلانسيه بالمواصفات (حوالي ٢-٥ جم/ث لمحرك ١.٥-٢.٠ لتر). افصل الحساس لحظة: لو المحرك اتحسن يبقى الحساس مشبوه.', 'نضّفه بمنظف مخصص لـ MAF بس، ولو القراية لسه غلط غيّره.', 'قارن قراءة MAF على السلانسيه بالمواصفات (حوالي ٢-٥ جم/ث لمحرك ١.٥-٢.٠ لتر). افصل الحساس لحظة: لو المحرك أفضل فالحساس مشبوه.',
    'Clean with MAF-safe cleaner only; replace if readings stay wrong.', 'تنظيف بمنظف مخصص لـ MAF فقط، واستبداله لو القراءة ما زالت خاطئة.');
  c('fuel_press', 'ضغط بنزين واطي (طلمبة، فلتر، منظم)', 'قيس ضغط البنزين بمانومتر على السلانسيه وتحت الحمل، وقارنه بالمواصفات.', 'غيّر الفلتر الأول، وبعدها الطلمبة أو المنظم حسب اللي القياس قاله.', 'قياس ضغط الوقود بمانومتر على السلانسيه وتحت الحمل ومقارنته بالمواصفات.',
    'Replace the filter, then pump or regulator as the measurement shows.', 'تغيير الفلتر ثم الطلمبة أو المنظم حسب نتيجة القياس.');
  c('inj_dirty', 'بخاخ بنزين مسدود أو بيرشّح', 'قيس مقاومة البخاخ، واعمل اختبار توازن، واسمع بالسماعة، وقارن أداء الأسطوانات.', 'نضّفه بالموجات فوق الصوتية، أو غيّره.', 'قياس مقاومة البخاخ واختبار التوازن والاستماع بسماعة ومقارنة أداء الأسطوانات.',
    'Ultrasonic clean or replace the injector.', 'تنظيف بالموجات فوق الصوتية أو استبدال البخاخ.');
  c('o2_up', 'حساس أكسجين أمامي ضعيف أو بطيء', 'ارسم جهد B1S1: المفروض يتبدل بين ٠.١ و٠.٩ فولت تقريباً مرة كل ثانية والمحرك سخن. وافحص مقاومة السخان والتوصيلات.', 'غيّر الحساس بواحد مطابق للمواصفات.', 'ارسم جهد B1S1: يجب أن يتبدل بين ٠.١ و٠.٩ فولت تقريباً مرة كل ثانية والمحرك ساخن. افحص مقاومة السخان والتوصيلات.',
    'Replace the sensor with a correct-spec part.', 'استبدال الحساس بقطعة مطابقة للمواصفات.');
  c('o2_down', 'حساس أكسجين خلفي أو توصيلاته تعبانة', 'افحص منحنى جهد B1S2 ودائرة السخان، وشوف الضفيرة واخداها حرارة ولا لأ.', 'صلّح الضفيرة أو غيّر الحساس.', 'افحص منحنى جهد B1S2 ودائرة السخان وحالة الضفيرة من الحرارة.',
    'Repair the harness or replace the sensor.', 'إصلاح الضفيرة أو استبدال الحساس.');
  c('exh_leak', 'تسريب في العادم قبل الحساس', 'افحص المانيفولد والمرن والوصلات، ودوّر على سخام أو طقطقة عند التشغيل على البارد.', 'غيّر الجوان أو الجزء التالف من الماسورة.', 'افحص المانيفولد والمرن والوصلات بحثاً عن سخام أو طرق عند التشغيل على البارد.',
    'Replace gasket or damaged pipe section.', 'تغيير الجوان أو الجزء التالف من الماسورة.');
  c('cat', 'الكاتاليزر (المحول الحفاز) ضعيف', 'استبعد الأول الميسفاير والتسريب وأعطال الحساسات. وبعدها قارن B1S2 مع B1S1: لو الخلفي بيتبدل زي الأمامي يبقى الكاتاليزر مش بيخزن أكسجين. وقيس فرق الحرارة قبله وبعده.', 'غيّر الكاتاليزر بعد ما تصلّح السبب الأصلي بس.', 'استبعد أولاً الميسفاير والتسريب وأعطال الحساسات. ثم قارن B1S2 مع B1S1: إذا كان الخلفي يتبدل مثل الأمامي فالكاتاليزر لا يخزن أكسجين. وقِس فرق الحرارة قبله وبعده.',
    'Replace the catalytic converter only after the root cause is fixed.', 'استبدال الكاتاليزر بعد إصلاح السبب الأصلي فقط.');
  c('plug', 'بوجيه متآكل أو متوسّخ', 'اسحب البوجيه وافحص الفتحة والأقطاب، وبدّله مع أسطوانة جنبه وشوف الميسفاير بينتقل معاه ولا لأ.', 'غيّر طقم البوجيهات كله بالنوع المحدد.', 'اسحب البوجيه وافحص الفتحة والأقطاب؛ بدّله مع أسطوانة مجاورة وراقب هل ينتقل الميسفاير معه.',
    'Replace the full set of plugs with the specified type.', 'تغيير طقم البوجيهات بالنوع المحدد.');
  c('coil', 'كويل إشعال ضعيف', 'بدّل الكويل مع أسطوانة تانية: لو الكود انتقل يبقى الكويل تالف. وقيس المقاومة الابتدائية.', 'غيّر الكويل (وافحص البوجيه معاه).', 'بدّل الكويل مع أسطوانة أخرى: لو الكود انتقل فالكويل تالف. قِس المقاومة الابتدائية.',
    'Replace the coil (and check the plug).', 'استبدال الكويل (مع فحص البوجيه).');
  c('compression', 'مشكلة ميكانيكية (صمام، شنابر، جوان وش)', 'اعمل اختبار كبس واختبار تسريب على الأسطوانة اللي فيها المشكلة.', 'صلّح المحرك حسب اللي الاختبار قاله.', 'اختبار الضغط (الكومبريشن) والتسريب على الأسطوانة المعنية.',
    'Engine repair as indicated by the test.', 'إصلاح المحرك حسب نتيجة الاختبار.');
  c('egr', 'صمام EGR مسدود أو عالق أو مجاريه مسدودة', 'شغّل صمام EGR أو وصّله فاكيوم على السلانسيه: المفروض المحرك يتأثر. وافحص الكربون اللي متراكم.', 'نضّف المجاري أو غيّر الصمام.', 'شغّل صمام EGR أو طبّق عليه فاكيوم على السلانسيه: يجب أن يتأثر المحرك. افحص الكربون المتراكم.',
    'Clean passages / replace the valve.', 'تنظيف المجاري أو استبدال الصمام.');
  c('thermo', 'ثرموستات عالق مفتوح', 'راقب حرارة المياه في البيانات الحية: بعد ١٠ دقايق مشي المفروض توصل لحوالي ٨٥-٩٥ °م. لو فضلت واطية والخرطوم العلوي دافي بدري يبقى الثرموستات مفتوح.', 'غيّر الثرموستات وطلّع هوا دايرة التبريد.', 'راقب حرارة المياه في البيانات الحية: بعد ١٠ دقائق من القيادة يجب أن تصل إلى حوالي ٨٥-٩٥ °م. إذا بقيت منخفضة والخرطوم العلوي دافئ مبكراً فالثرموستات مفتوح.',
    'Replace thermostat and bleed the cooling system.', 'استبدال الثرموستات وتفريغ هواء دائرة التبريد.');
  c('ect', 'حساس حرارة المياه أو توصيلاته تعبانة', 'قارن القراية بحرارة الجو والمحرك بارد، وبترمومتر ليزر والمحرك سخن.', 'غيّر الحساس أو صلّح الفيشة.', 'قارن القراءة بحرارة الجو والمحرك بارد وبترمومتر ليزر وهو ساخن.',
    'Replace the sensor or repair the connector.', 'استبدال الحساس أو إصلاح الفيشة.');
  c('coolant', 'مياه تبريد ناقصة أو هوا في الدايرة', 'افحص المستوى والمحرك بارد، ودوّر على تسريب، واختبر ضغط الدايرة.', 'صلّح التسريب، وزوّد الميه، وطلّع الهوا.', 'افحص المستوى والمحرك بارد وابحث عن تسريب؛ اختبر ضغط الدائرة.',
    'Fix the leak, refill and bleed.', 'إصلاح التسريب وإعادة التعبئة وتفريغ الهواء.');
  c('fan', 'مروحة تبريد أو ريلاي أو فيوز تعبان', 'شغّل المروحة (اختبار ثنائي الاتجاه)، أو اعمل توصيل مباشر للريلاي وقيس التيار.', 'غيّر الريلاي أو الفيوز أو موتور المروحة.', 'شغّل المروحة (اختبار ثنائي الاتجاه) أو أجرِ توصيلاً مباشراً (جمبر) للريلاي وقِس التيار.',
    'Replace the relay, fuse or fan motor.', 'استبدال الريلاي أو الفيوز أو موتور المروحة.');
  c('wiring', 'مشكلة في التوصيلات أو الفيشة (قطع، ماس، صدأ)', 'افحص أطراف الفيشة، وقيس ٥ فولت والأرضي والإشارة عند الحساس بالأفوميتر، وحرّك الضفيرة عشان تكتشف القطع.', 'صلّح أو غيّر السلك أو الفيشة التعبانة.', 'افحص أطراف الفيشة، وقِس ٥ فولت والأرضي والإشارة عند الحساس بالأفوميتر، وحرّك الضفيرة لاكتشاف القطع.',
    'Repair or replace the damaged wire / connector.', 'إصلاح أو استبدال السلك أو الفيشة التالفة.');
  c('iat', 'حساس حرارة هوا السحب تعبان', 'قارن IAT بحرارة الجو والمحرك بارد: المفروض يبقوا زي بعض تقريباً.', 'غيّر الحساس أو الفيشة.', 'قارن IAT بحرارة الجو والمحرك بارد: يجب أن تتطابق تقريباً.',
    'Replace the sensor / connector.', 'استبدال الحساس أو الفيشة.');
  c('map', 'حساس MAP تعبان أو خط الفاكيوم فيه مشكلة', 'الكونتاكت على وضع التشغيل والمحرك مطفأ: MAP بيساوي الضغط الجوي (حوالي ١٠٠ كيلو باسكال). وعلى السلانسيه حوالي ٣٠-٤٥.', 'غيّر الحساس أو صلّح خط الفاكيوم.', 'الكونتاكت على وضع التشغيل والمحرك مطفأ: MAP يساوي الضغط الجوي (~١٠٠ كيلو باسكال). على السلانسيه حوالي ٣٠-٤٥.',
    'Replace the sensor or the vacuum line.', 'استبدال الحساس أو خط الفاكيوم.');
  c('tps', 'جسم الخانق متوسّخ أو حساس الخانق تعبان', 'راقب نسبة الخانق: حوالي ٠-١٥٪ وهو مقفول، وبتطلع بنعومة لحد ١٠٠٪. دوّر على قفزات أو نقط ميتة.', 'نضّف جسم الخانق واعمل Relearn للسلانسيه، وغيّره لو الإشارة مش مستقرة.', 'راقب نسبة الخانق: حوالي ٠-١٥٪ مقفول وترتفع بنعومة حتى ~١٠٠٪. ابحث عن قفزات أو نقاط ميتة.',
    'Clean the throttle body and perform idle relearn; replace if the sensor trace is erratic.', 'تنظيف جسم الخانق وعمل Relearn للسلانسيه؛ واستبداله لو الإشارة غير مستقرة.');
  c('crank', 'حساس عمود المرفق أو ترس الإشارة', 'افحص الإشارة بالأوسيلوسكوب وأنت بتدوّر، وتأكد من الفجوة والفيشة.', 'غيّر الحساس وافحص ترس الإشارة.', 'افحص الإشارة بالأوسيلوسكوب أثناء التدوير؛ تحقق من الفجوة والفيشة.',
    'Replace the sensor; inspect the reluctor wheel.', 'استبدال الحساس وفحص ترس الإشارة.');
  c('cam', 'حساس عمود الكامات أو تزامن الكامات', 'افحص إشارة الحساس، وتأكد من علامات التوقيت وتمدد السلسلة.', 'غيّر الحساس، وظبط التوقيت لو منحرف.', 'افحص إشارة الحساس وتأكد من علامات التوقيت وتمدد السلسلة.',
    'Replace the sensor; correct the timing if it is off.', 'استبدال الحساس وتصحيح التوقيت لو منحرف.');
  c('knock', 'حساس الدق أو توصيلاته', 'قيس مقاومة الحساس وخرجه وأنت بتخبط خفيف على البلوك، وتأكد من عزم ربط الحساس.', 'غيّر الحساس واربطه بالعزم الصح.', 'قِس مقاومة الحساس وخرجه مع الطرق الخفيف على البلوك؛ وتأكد من عزم ربط الحساس.',
    'Replace sensor, tighten properly.', 'استبدال الحساس وربطه بالعزم الصحيح.');
  c('alt', 'دينامو أو منظم شحن ضعيف', 'قيس جهد البطارية على السلانسيه وعند ٢٥٠٠ لفة والأنوار شغالة: المتوقع ١٣.٨-١٤.٧ فولت. واختبر الدايودات.', 'صلّح أو غيّر الدينامو.', 'قِس جهد البطارية على السلانسيه وعند ٢٥٠٠ دورة/د والأنوار مشغلة: المتوقع ١٣.٨-١٤.٧ فولت. اختبر الدايودات.',
    'Repair or replace the alternator.', 'إصلاح أو استبدال الدينامو.');
  c('batt', 'بطارية ضعيفة', 'اختبر البطارية تحت حمل، وقيس الجهد وهي مرتاحة (حوالي ١٢.٦ فولت لو سليمة).', 'غيّر البطارية لو فشلت في اختبار الحمل.', 'اختبر البطارية تحت حمل وقِس الجهد وهي مرتاحة (حوالي ١٢.٦ فولت لو سليمة).',
    'Replace the battery if it fails the load test.', 'استبدال البطارية لو فشلت في اختبار الحمل.');
  c('terminal', 'أقطاب البطارية أو الأرضي مفكوك أو مصدّي', 'اعمل اختبار هبوط جهد على الأقطاب والأرضي الرئيسي (أقل من ٠.٢ فولت وأنت بتدوّر).', 'نضّف واربط، أو غيّر الكابلات.', 'اختبار هبوط الجهد على الأقطاب والأرضي الرئيسي (أقل من ٠.٢ فولت أثناء التدوير).',
    'Clean and tighten or replace cables.', 'تنظيف وربط أو استبدال الكابلات.');
  c('cap', 'غطاء بنزين مفكوك أو تالف', 'افحص الغطاء والجوان، واربطه لحد ما تسمع النقرة، وامسح الكود وامشي بالعربية مشوارين تلاتة.', 'غيّر الغطاء لو الجوان تالف.', 'افحص الغطاء والجوان. اربطه حتى تسمع صوت النقر، امسح الكود وقُد العربية لدورتي أو ثلاث دورات قيادة.',
    'Replace the cap if the seal is damaged.', 'استبدال الغطاء لو الجوان تالف.');
  c('evap', 'تسريب في خراطيم EVAP أو الفحمة أو صمام التنقية أو التهوية', 'اعمل اختبار دخان على دايرة EVAP، وشغّل صمامي التنقية والتهوية.', 'غيّر الخرطوم أو الصمام اللي بيرشّح.', 'اختبار دخان لدائرة EVAP؛ وتشغيل صمامي التنقية والتهوية.',
    'Replace the leaking hose or valve.', 'استبدال الخرطوم أو الصمام المسرّب.');
  c('tcc', 'قابض محول العزم أو سولينويد التحكم', 'قارن لفات المحرك بسرعة التوربين وأنت ماشي، وافحص مستوى وحالة زيت الفتيس ومقاومة السولينويد.', 'غيّر الزيت، وغيّر السولينويد أو المحول بعد ما تتأكد.', 'قارن دورات المحرك بسرعة التوربين أثناء الرحلة؛ وافحص مستوى وحالة زيت الفتيس ومقاومة السولينويد.',
    'Change fluid; replace the solenoid or converter if confirmed.', 'تغيير الزيت؛ واستبدال السولينويد أو المحول عند التأكد.');
  c('atf', 'زيت الفتيس قليل أو متدهور', 'افحص المستوى والحالة (اللون والريحة) والفتيس سخن.', 'كمّل أو غيّر الزيت بالنوع المحدد.', 'افحص المستوى والحالة (اللون والرائحة) والفتيس ساخن.',
    'Top up / service with the specified ATF.', 'تكملة أو تغيير الزيت بالنوع المحدد.');
  c('shift_sol', 'سولينويد تعشيق أو فالف بدي تعبان', 'قيس مقاومة السولينويد وقارن الغيار المطلوب باللي حصل فعلاً.', 'غيّر السولينويد أو اعمل صيانة للفالف بدي.', 'قِس مقاومة السولينويد وقارن الغيار المطلوب بالفعلي.',
    'Replace solenoid / service valve body.', 'استبدال السولينويد أو صيانة الفالف بدي.');
  c('vss', 'حساس سرعة العربية أو خرج الفتيس تعبان', 'قارن السرعة المقروءة بسرعة GPS، وافحص إشارة الحساس وأنت بتلف العجل.', 'غيّر الحساس أو صلّح الفيشة.', 'قارن السرعة المقروءة بسرعة GPS؛ وافحص إشارة الحساس أثناء دوران العجلات.',
    'Replace the sensor / repair connector.', 'استبدال الحساس أو إصلاح الفيشة.');
  c('wheel_sens', 'حساس سرعة العجلة أو كابله', 'افحص سرعة كل عجلة والعربية على الرافعة؛ العجلة التعبانة بتظهر صفر أو مش مستقرة. وافحص الكابل والفجوة.', 'نضّف أو غيّر الحساس وصلّح الكابل.', 'افحص سرعة كل عجلة على الرافعة؛ العجلة المعيبة تظهر صفر أو غير مستقرة. افحص الكابل والفجوة.',
    'Clean / replace the sensor and repair the cable.', 'تنظيف أو استبدال الحساس وإصلاح الكابل.');
  c('tone_ring', 'ترس إشارة ABS تالف أو متوسّخ أو رولمان', 'افحص ترس الإشارة من الشروخ والأتربة، وتأكد من خلوص الرولمان.', 'نضّف أو غيّر الترس أو الرولمان.', 'افحص ترس الإشارة من الشروخ والأتربة؛ وتحقق من خلوص الرولمان.',
    'Clean or replace the ring / bearing.', 'تنظيف أو استبدال الترس أو الرولمان.');
  c('abs_pump', 'موتور طلمبة ABS أو الريلاي أو الفيوز', 'افحص فيوز وريلاي الطلمبة وجهد التغذية، وشغّل اختبار الطلمبة لو متاح.', 'غيّر الريلاي أو الطلمبة أو وحدة ABS.', 'افحص فيوز وريلاي الطلمبة وجهد التغذية؛ وشغّل اختبار الطلمبة لو متاح.',
    'Replace the relay / pump or the ABS unit.', 'استبدال الريلاي أو الطلمبة أو وحدة ABS.');
  c('airbag_conn', 'فيشة الوسادة الهوائية أو الكلوك سبرنج تعبانة', 'افصل البطارية واستنى المدة المحددة، وبعدها افحص الفيش اللي تحت الكراسي، وقيس مقاومة دايرة المفجّر بالأداة الصح بس.', 'ركّب الفيشة تاني أو غيّرها أو غيّر الكلوك سبرنج. شغل SRS لازم يعمله فني مؤهل.', 'مع فصل البطارية والانتظار للمدة المحددة، افحص فيشات تحت الكراسي، وقِس مقاومة دائرة المُفجّر بالأداة الصحيحة فقط.',
    'Reseat or replace the connector / clock spring. SRS work must be done by a qualified technician.', 'إعادة تركيب أو استبدال الفيشة أو الكلوك سبرنج. يجب أن يقوم بأعمال SRS فني مؤهل.');
  c('airbag_unit', 'وحدة الوسادة الهوائية أو المفجّر تعبانة', 'اقرأ بيانات SRS المجمّدة، واختبر مقاومة الدايرة بإجراء الشركة.', 'غيّر حسب إجراء الشركة بس.', 'اقرأ بيانات SRS المجمدة؛ واختبر مقاومة الدائرة بإجراء الشركة.',
    'Replace per OEM procedure only.', 'استبدال حسب إجراء الشركة فقط.');
  c('steer_sens', 'حساس زاوية أو عزم التوجيه تعبان أو محتاج معايرة', 'تأكد إن قراية زاوية التوجيه صفر والعربية مستقيمة.', 'اعمل معايرة، وغيّر الحساس لو المعايرة ما نفعتش.', 'تأكد أن قراءة زاوية التوجيه صفر والعربية مستقيمة.',
    'Recalibrate; replace the sensor if it fails.', 'عمل معايرة؛ واستبدال الحساس لو لم ينجح.');
  c('eps_motor', 'موتور أو وحدة EPS أو جهد تغذية واطي', 'قيس جهد التغذية عند فيشة EPS والفيوز، واستبعد البطارية والدينامو الأول.', 'صلّح التغذية أو غيّر الوحدة حسب الشركة.', 'قِس جهد التغذية عند فيشة EPS والفيوز؛ واستبعد البطارية والدينامو أولاً.',
    'Repair the supply / replace the unit per OEM guidance.', 'إصلاح التغذية أو استبدال الوحدة حسب الشركة.');
  c('hvac_act', 'موتور تحكم أو حساس في التكييف', 'شغّل الموتور على مداه واسمع لو فيه طقطقة أو تعليق.', 'غيّر الموتور.', 'شغّل الموتور على مداه واسمع أي طقطقة أو تعليق.',
    'Replace the actuator.', 'استبدال الموتور.');
  c('tpms_batt', 'بطارية حساس TPMS خلصت أو الحساس تالف', 'نشّط كل حساس بجهاز TPMS وتأكد من الـID والضغط وحالة البطارية.', 'غيّر الحساس واعمل Relearn.', 'نشّط كل حساس بجهاز TPMS وتأكد من الـ ID والضغط وحالة البطارية.',
    'Replace the sensor and relearn IDs.', 'استبدال الحساس وعمل Relearn.');
  c('tyre_low', 'ضغط الإطار واطي فعلاً', 'قيس ضغط كل الإطارات بمانومتر.', 'انفخ للضغط المكتوب، ودوّر على ثقب بطيء.', 'قِس ضغط كل الإطارات بمانومتر.',
    'Inflate to placard pressure and look for a slow puncture.', 'النفخ للضغط المكتوب والبحث عن ثقب بطيء.');
  c('hv_insul', 'تسريب عزل في دايرة الجهد العالي', 'جهد عالي: فنيين مؤهلين بس وبأدوات معزولة. اعمل اختبار مقاومة العزل حسب الشركة، واعزل البطارية والـDC/DC والشاحن والموتور واحد واحد.', 'صلّح المكوّن أو الضفيرة اللي بترشّح. ما تقديش وما تشحنيش والعربية فيها تحذير جهد عالي.', 'جهد عالي: فنيون مؤهلون فقط بأدوات معزولة. اختبار مقاومة العزل حسب الشركة مع عزل البطارية والـDC/DC والشاحن والموتور واحداً واحداً.',
    'Repair the leaking component or harness. Do not drive or charge if the HV warning is on.', 'إصلاح المكوّن أو الضفيرة المسرّبة. لا تقد ولا تشحن مع تحذير الجهد العالي.');
  c('hv_cells', 'خلايا بطارية الجهد العالي مش متزانة أو بتدهور', 'اقرأ جهد الخلايا وSOH بجهاز بمستوى الشركة، وقارن فرق أعلى خلية وأقل خلية.', 'موازنة أو صيانة الحزمة في مركز معتمد.', 'اقرأ جهد الخلايا وSOH بجهاز بمستوى الشركة؛ وقارن فرق أعلى وأقل خلية.',
    'Balance or service the pack at an authorised centre.', 'موازنة أو صيانة الحزمة في مركز معتمد.');
  c('hv_cool', 'خلل في تبريد بطارية الجهد العالي', 'افحص مستوى سائل التبريد وشغل الطلمبة وتوزيع الحرارة.', 'اعمل صيانة لدايرة التبريد.', 'افحص مستوى سائل التبريد وعمل الطلمبة وتوزيع الحرارة.',
    'Service the cooling loop.', 'صيانة دائرة التبريد.');
  c('dcdc', 'عطل في محول DC/DC', 'قيس خرج ١٢ فولت والعربية على وضع Ready وقارنه بقراية الجهاز.', 'صلّح أو غيّر المحول.', 'قِس خرج ١٢ فولت والعربية في وضع Ready وقارنه بقراءة الجهاز.',
    'Repair or replace the converter.', 'إصلاح أو استبدال المحول.');
  c('can', 'سلك CAN أو المقاومات النهائية أو وحدة بتعطّل الشبكة', 'قيس حوالي ٦٠ أوم بين CAN-H وCAN-L عند فيشة OBD (الكونتاكت مطفأ). وافصل الوحدات واحدة واحدة عشان تعرف مين فيهم بيعطّل الشبكة.', 'صلّح السلك أو غيّر الوحدة اللي بتبوّظ الشبكة.', 'قِس حوالي ٦٠ أوم بين CAN-H وCAN-L عند فيشة OBD (الكونتاكت مطفأ). افصل الوحدات واحدة واحدة لتعرف أيها تعطل الشبكة.',
    'Repair wiring or replace the offending module.', 'إصلاح السلك أو استبدال الوحدة المسببة.');
  c('mod_pwr', 'تغذية أو أرضي أو فيوز الوحدة ناقص', 'افحص فيوز الوحدة وأطراف التغذية والأرضي بالأفوميتر.', 'صلّح التغذية واعمل الفحص تاني.', 'افحص فيوز الوحدة وأطراف التغذية والأرضي بالأفوميتر.',
    'Repair the supply, then re-scan.', 'إصلاح التغذية ثم إعادة الفحص.');
  c('ecu', 'عطل داخلي في الكمبيوتر (احتمال ضعيف)', 'ما تحكمش غير بعد ما تتأكد إن التوصيلات والحساسات والتغذية سليمة، وتشوف تحديثات البرمجة.', 'صلّح أو غيّر وبرمج الوحدة حسب الشركة.', 'بعد التأكد من سلامة التوصيلات والحساسات والتغذية فقط؛ وتحقق من تحديثات البرمجة.',
    'Repair / replace and code the module per OEM procedure.', 'إصلاح أو استبدال وبرمجة الوحدة حسب الشركة.');
  c('brake_sw', 'مفتاح الفرامل أو حساس الدواسة مش مضبوط', 'تأكد إن مفتاح الفرامل بيتغير في البيانات الحية وأنت بتدوس على الدواسة.', 'اضبط أو غيّر مفتاح الفرامل.', 'تأكد أن مفتاح الفرامل يتغير في البيانات الحية عند الضغط على الدواسة.',
    'Adjust or replace the switch.', 'ضبط أو استبدال المفتاح.');
  c('idle', 'تحكم السلانسيه أو جسم خانق متوسّخ', 'قارن لفات السلانسيه بالمطلوب، ونضّف جسم الخانق واعمل Relearn.', 'نضّف أو غيّر صمام السلانسيه أو جسم الخانق.', 'قارن لفات السلانسيه بالمطلوب؛ نظف جسم الخانق واعمل Relearn.',
    'Clean / replace the idle valve or throttle body.', 'تنظيف أو استبدال صمام السلانسيه أو جسم الخانق.');

  const D = [];
  const d = (code, sev, sys, scope, en, ar, dEn, dAr, causes, mfr) => D.push({ code, sev, systems: sys, scope, en, ar, desc: { en: dEn, ar: dAr }, causes, mfr: mfr || null });

  d('P0016', 3, ['engine'], 'generic', 'Crankshaft / camshaft position correlation (Bank 1 Sensor A)', 'عدم تطابق إشارة عمود المرفق مع عمود الكامات', 'The ECU sees the crank and cam signals out of step.', 'الكمبيوتر يرى إشارتي المرفق والكامات غير متزامنتين.', [['cam', 40], ['crank', 30], ['wiring', 15], ['compression', 15]]);
  d('P0100', 2, ['engine'], 'generic', 'Mass air flow circuit malfunction', 'عطل في دائرة حساس تدفق الهواء MAF', 'The MAF signal is outside the expected electrical range.', 'إشارة MAF خارج المدى الكهربائي المتوقع.', [['wiring', 45], ['maf_dirty', 40], ['ecu', 5]]);
  d('P0101', 2, ['engine'], 'generic', 'Mass air flow performance', 'أداء حساس MAF غير منطقي', 'MAF reading does not match throttle/rpm expectations.', 'قراءة MAF لا تتطابق مع الخانق والدورات.', [['maf_dirty', 40], ['vacuum', 30], ['exh_leak', 10], ['wiring', 15]]);
  d('P0106', 2, ['engine'], 'generic', 'MAP sensor range / performance', 'أداء حساس MAP خارج المدى', 'Manifold pressure does not match expected values.', 'ضغط المانيفولد لا يتطابق مع المتوقع.', [['map', 40], ['vacuum', 35], ['wiring', 25]]);
  d('P0110', 2, ['engine'], 'generic', 'Intake air temperature circuit malfunction', 'عطل في دائرة حساس حرارة الهواء', 'The IAT signal is open or shorted.', 'إشارة حساس حرارة الهواء مقطوعة أو ماس.', [['iat', 45], ['wiring', 45], ['ecu', 3]]);
  d('P0113', 2, ['engine'], 'generic', 'Intake air temperature circuit high', 'إشارة حساس حرارة الهواء عالية (دائرة مفتوحة غالباً)', 'IAT reads a very low temperature (circuit open).', 'الحساس يقرأ حرارة منخفضة جداً (دائرة مفتوحة).', [['wiring', 50], ['iat', 40]]);
  d('P0115', 2, ['engine'], 'generic', 'Engine coolant temperature circuit malfunction', 'عطل دائرة حساس حرارة المياه', 'ECT signal is open or shorted.', 'إشارة حرارة المياه مقطوعة أو ماس.', [['ect', 45], ['wiring', 45]]);
  d('P0117', 3, ['engine'], 'generic', 'Engine coolant temperature circuit low', 'إشارة حرارة المياه منخفضة (ماس غالباً)', 'ECT reads extremely hot (short to ground).', 'الحساس يقرأ حرارة عالية جداً (ماس أرضي).', [['ect', 50], ['wiring', 40]]);
  d('P0118', 2, ['engine'], 'generic', 'Engine coolant temperature circuit high', 'إشارة حرارة المياه عالية (دائرة مفتوحة)', 'ECT reads extremely cold (open circuit).', 'الحساس يقرأ برودة شديدة (دائرة مفتوحة).', [['wiring', 50], ['ect', 45]]);
  d('P0121', 2, ['engine'], 'generic', 'Throttle position sensor A range / performance', 'أداء حساس الخانق A غير منطقي', 'Throttle position does not agree with MAF/MAP.', 'وضع الخانق لا يتفق مع MAF/MAP.', [['tps', 55], ['wiring', 30], ['vacuum', 10]]);
  d('P0125', 2, ['engine'], 'generic', 'Insufficient coolant temperature for closed-loop fuel control', 'حرارة المحرك لا تكفي للتحكم المغلق بالوقود', 'The engine takes too long to warm up.', 'المحرك يتأخر في الوصول لحرارة التشغيل.', [['thermo', 55], ['ect', 30], ['coolant', 15]]);
  d('P0128', 2, ['engine'], 'generic', 'Coolant thermostat below regulating temperature', 'الثرموستات: حرارة المحرك أقل من المنظم', 'Coolant does not reach regulating temperature in the expected time.', 'المياه لا تصل لحرارة التنظيم في الوقت المتوقع.', [['thermo', 60], ['ect', 25], ['coolant', 10], ['fan', 5]]);
  d('P0130', 2, ['engine'], 'generic', 'O2 sensor circuit (Bank 1 Sensor 1)', 'دائرة حساس الأكسجين (B1S1)', 'Upstream O2 signal is erratic or out of range.', 'إشارة الأكسجين الأمامي غير مستقرة أو خارج المدى.', [['o2_up', 50], ['wiring', 30], ['exh_leak', 20]]);
  d('P0133', 2, ['engine'], 'generic', 'O2 sensor slow response (Bank 1 Sensor 1)', 'استجابة بطيئة لحساس الأكسجين B1S1', 'The upstream sensor switches too slowly.', 'الحساس الأمامي يتبدل ببطء.', [['o2_up', 60], ['exh_leak', 20], ['wiring', 20]]);
  d('P0135', 2, ['engine'], 'generic', 'O2 sensor heater circuit (Bank 1 Sensor 1)', 'دائرة سخان حساس الأكسجين B1S1', 'Sensor heater current out of range.', 'تيار سخان الحساس خارج المدى.', [['o2_up', 55], ['wiring', 40]]);
  d('P0141', 2, ['engine'], 'generic', 'O2 sensor heater circuit (Bank 1 Sensor 2)', 'دائرة سخان حساس الأكسجين B1S2', 'Downstream sensor heater out of range.', 'سخان الحساس الخلفي خارج المدى.', [['o2_down', 55], ['wiring', 40]]);
  d('P0171', 2, ['engine'], 'generic', 'System too lean (Bank 1)', 'خليط فقير (بنك ١)', 'The ECU is adding fuel beyond its normal limit and the mixture is still lean.', 'الكمبيوتر يزيد الوقود فوق الحد الطبيعي والخليط ما زال فقيراً.', [['vacuum', 35], ['maf_dirty', 25], ['fuel_press', 20], ['inj_dirty', 10], ['exh_leak', 5], ['o2_up', 5]]);
  d('P0172', 2, ['engine'], 'generic', 'System too rich (Bank 1)', 'خليط غني (بنك ١)', 'The ECU is removing fuel beyond its normal limit.', 'الكمبيوتر يقلل الوقود فوق الحد الطبيعي.', [['inj_dirty', 30], ['maf_dirty', 25], ['o2_up', 20], ['fuel_press', 15], ['evap', 10]]);
  d('P0174', 2, ['engine'], 'generic', 'System too lean (Bank 2)', 'خليط فقير (بنك ٢)', 'Same as P0171 for the second bank.', 'نفس P0171 للبنك الثاني.', [['vacuum', 35], ['maf_dirty', 25], ['fuel_press', 25], ['inj_dirty', 10], ['o2_up', 5]]);
  d('P0300', 3, ['engine'], 'generic', 'Random / multiple cylinder misfire detected', 'ميسفاير عشوائي أو في عدة أسطوانات', 'Misfires are detected on more than one cylinder or move around.', 'ميسفاير في أكثر من أسطوانة أو ينتقل.', [['plug', 30], ['vacuum', 20], ['fuel_press', 20], ['coil', 15], ['inj_dirty', 10], ['compression', 5]]);
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].forEach((n) => d('P03' + (n < 10 ? '0' + n : String(n)), 3, ['engine'], 'generic', 'Cylinder ' + n + ' misfire detected', 'ميسفاير في الأسطوانة ' + n, 'The ECU detects crankshaft speed dips matching cylinder ' + n + '. A flashing MIL means stop driving: raw fuel can destroy the catalyst.', 'الكمبيوتر يلتقط هبوط في سرعة المرفق يطابق الأسطوانة ' + n + '. لو مصباح المحرك يومض فأوقف القيادة: الوقود الخام يدمر الكاتاليزر.', [['coil', 35], ['plug', 30], ['inj_dirty', 15], ['compression', 10], ['vacuum', 10]]));
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].forEach((n) => d('P02' + (n < 10 ? '0' + n : String(n)), 2, ['engine'], 'generic', 'Injector circuit, cylinder ' + n, 'دائرة بخاخ الأسطوانة ' + n, 'The ECU sees an open or shorted injector circuit on cylinder ' + n + '. This is about the electrical circuit, not proof that the injector itself is bad.', 'الكمبيوتر شايف دائرة بخاخ الأسطوانة ' + n + ' مفتوحة أو فيها قصر. ده كلام عن الدائرة الكهربية، ومش دليل إن البخاخ نفسه بايظ.', [['wiring', 55], ['inj_dirty', 35], ['ecu', 5]]));
  d('P0325', 2, ['engine'], 'generic', 'Knock sensor 1 circuit (Bank 1)', 'دائرة حساس الدق ١', 'Knock sensor signal missing or out of range.', 'إشارة حساس الدق غائبة أو خارج المدى.', [['knock', 50], ['wiring', 45]]);
  d('P0335', 3, ['engine'], 'generic', 'Crankshaft position sensor A circuit', 'دائرة حساس عمود المرفق', 'No crank signal or erratic signal; the engine may crank but not start.', 'لا توجد إشارة مرفق أو غير مستقرة؛ وقد يدور المحرك دون أن يشتغل.', [['crank', 55], ['wiring', 35], ['ecu', 5]]);
  d('P0340', 3, ['engine'], 'generic', 'Camshaft position sensor circuit (Bank 1)', 'دائرة حساس عمود الكامات', 'Cam signal missing or out of range.', 'إشارة الكامات غائبة أو خارج المدى.', [['cam', 50], ['wiring', 40]]);
  d('P0401', 2, ['engine'], 'generic', 'EGR flow insufficient', 'تدفق EGR غير كافٍ', 'Commanded EGR flow is not detected.', 'تدفق EGR المطلوب غير ملحوظ.', [['egr', 65], ['map', 15], ['wiring', 15]]);
  d('P0420', 2, ['engine'], 'generic', 'Catalyst system efficiency below threshold (Bank 1)', 'كفاءة الكاتاليزر أقل من الحد (بنك ١)', 'The downstream O2 sensor trace looks too similar to the upstream sensor.', 'منحنى الأكسجين الخلفي قريب جداً من الأمامي.', [['cat', 40], ['o2_down', 25], ['exh_leak', 15], ['o2_up', 10], ['plug', 10]]);
  d('P0430', 2, ['engine'], 'generic', 'Catalyst system efficiency below threshold (Bank 2)', 'كفاءة الكاتاليزر أقل من الحد (بنك ٢)', 'Same as P0420 for the second bank.', 'نفس P0420 للبنك الثاني.', [['cat', 40], ['o2_down', 25], ['exh_leak', 15], ['o2_up', 10]]);
  d('P0441', 1, ['engine'], 'generic', 'EVAP incorrect purge flow', 'تدفق تنقية EVAP غير صحيح', 'Purge flow is not as commanded.', 'تدفق التنقية مختلف عن المطلوب.', [['evap', 60], ['wiring', 25], ['cap', 15]]);
  d('P0442', 1, ['engine'], 'generic', 'EVAP small leak detected', 'تسريب صغير في نظام EVAP', 'A small leak (about 1 mm) in the fuel vapour system.', 'تسريب صغير (حوالي ١ مم) في نظام أبخرة الوقود.', [['cap', 45], ['evap', 50]]);
  d('P0455', 1, ['engine'], 'generic', 'EVAP large leak detected', 'تسريب كبير في نظام EVAP', 'A large leak or the fuel cap is missing / loose.', 'تسريب كبير أو غطاء البنزين ناقص أو مفكوك.', [['cap', 55], ['evap', 40]]);
  d('P0456', 1, ['engine'], 'generic', 'EVAP very small leak detected', 'تسريب صغير جداً في EVAP', 'A very small leak in the fuel vapour system.', 'تسريب صغير جداً في نظام أبخرة الوقود.', [['cap', 50], ['evap', 45]]);
  d('P0500', 2, ['engine', 'abs'], 'generic', 'Vehicle speed sensor malfunction', 'عطل حساس سرعة العربية', 'Speed signal missing or implausible.', 'إشارة السرعة غائبة أو غير منطقية.', [['vss', 45], ['wheel_sens', 25], ['wiring', 25]]);
  d('P0505', 2, ['engine'], 'generic', 'Idle control system malfunction', 'عطل نظام التحكم على السلانسيه', 'Idle speed cannot be held at target.', 'لا يمكن ضبط السلانسيه على المطلوب.', [['idle', 40], ['vacuum', 35], ['tps', 25]]);
  d('P0562', 3, ['engine', 'ev'], 'generic', 'System voltage low', 'جهد النظام منخفض', 'Battery / charging voltage is below the expected range with the engine running.', 'جهد البطارية أو الشحن أقل من المتوقع والمحرك دائر.', [['alt', 35], ['batt', 30], ['terminal', 30], ['wiring', 5]]);
  d('P0563', 3, ['engine', 'ev'], 'generic', 'System voltage high', 'جهد النظام مرتفع', 'Charging voltage is above the expected range.', 'جهد الشحن أعلى من المتوقع.', [['alt', 70], ['terminal', 15], ['batt', 10]]);
  d('P0571', 1, ['engine'], 'generic', 'Brake switch A circuit', 'دائرة مفتاح الفرامل A', 'Brake switch signal implausible (cruise control may be disabled).', 'إشارة مفتاح الفرامل غير منطقية (قد يتعطل الكروز).', [['brake_sw', 60], ['wiring', 35]]);
  d('P0606', 4, ['engine'], 'generic', 'Control module processor fault', 'عطل معالج الكمبيوتر', 'ECU internal self-test failed.', 'فشل الاختبار الذاتي الداخلي للكمبيوتر.', [['mod_pwr', 30], ['ecu', 55], ['terminal', 15]]);
  d('P0700', 2, ['tcm'], 'generic', 'Transmission control system malfunction', 'عطل في نظام التحكم بالفتيس', 'The TCM has stored its own code(s): read the transmission module for details.', 'وحدة الفتيس سجلت أكواد خاصة بها: اقرأ وحدة الفتيس للتفاصيل.', [['shift_sol', 30], ['atf', 25], ['wiring', 25], ['vss', 20]]);
  d('P0715', 3, ['tcm'], 'generic', 'Input / turbine speed sensor circuit', 'دائرة حساس سرعة الدخول / التوربين', 'Transmission input speed signal missing.', 'إشارة سرعة دخول الفتيس غائبة.', [['vss', 50], ['wiring', 35], ['atf', 15]]);
  d('P0730', 3, ['tcm'], 'generic', 'Incorrect gear ratio', 'نسبة التروس غير صحيحة', 'Output/input speed ratio does not match the selected gear.', 'نسبة السرعات لا تتطابق مع الغيار المختار.', [['atf', 35], ['shift_sol', 30], ['tcc', 15], ['compression', 5]]);
  d('P0741', 3, ['tcm'], 'generic', 'Torque converter clutch circuit performance / stuck off', 'أداء قابض محول العزم (عالق مفصول)', 'The converter clutch does not lock when commanded: rpm stays high at cruise.', 'القابض لا يمسك عند الطلب: تبقى الدورات عالية في الرحلة.', [['tcc', 40], ['atf', 35], ['shift_sol', 20]]);
  d('P0750', 3, ['tcm'], 'generic', 'Shift solenoid A malfunction', 'عطل سولينويد التعشيق A', 'Solenoid A circuit or function fault.', 'عطل في دائرة أو عمل سولينويد A.', [['shift_sol', 55], ['wiring', 25], ['atf', 20]]);
  d('P0A7F', 3, ['ev'], 'generic', 'Hybrid / EV battery pack deterioration', 'تدهور حزمة بطارية الهايبرد / الكهرباء', 'Battery capacity is below the manufacturer threshold.', 'سعة البطارية أقل من حد الشركة.', [['hv_cells', 70], ['hv_cool', 20], ['wiring', 10]]);
  d('P0A80', 4, ['ev'], 'generic', 'Replace hybrid battery pack', 'استبدال حزمة بطارية الهايبرد', 'The battery management system flags the pack as degraded.', 'نظام إدارة البطارية بلّغ بأن الحزمة متدهورة.', [['hv_cells', 70], ['hv_cool', 20], ['wiring', 10]]);
  d('P0A94', 3, ['ev'], 'generic', 'DC/DC converter performance', 'أداء محول DC/DC', 'The 12 V supply from the HV system is not as commanded.', 'تغذية ١٢ فولت من نظام الجهد العالي ليست كما هو مطلوب.', [['dcdc', 55], ['terminal', 20], ['batt', 20], ['wiring', 5]]);
  d('P0AA6', 4, ['ev'], 'generic', 'Hybrid / EV battery voltage system isolation fault', 'عطل عزل جهد البطارية العالي', 'Insulation resistance between the HV system and chassis is too low. Electric shock risk.', 'مقاومة العزل بين الجهد العالي والشاسيه منخفضة. خطر صعق كهربي.', [['hv_insul', 70], ['hv_cool', 10], ['dcdc', 10], ['wiring', 10]]);
  d('P0AFA', 3, ['ev'], 'generic', 'Hybrid / EV battery system voltage low', 'جهد نظام بطارية الهايبرد منخفض', 'Pack voltage is below the expected range.', 'جهد الحزمة أقل من المتوقع.', [['hv_cells', 65], ['wiring', 20], ['hv_cool', 15]]);
  d('B0001', 4, ['srs'], 'generic', 'Driver frontal stage 1 deployment control', 'تحكم نشر الوسادة الهوائية الأمامي للسائق (مرحلة ١)', 'SRS circuit fault for the driver airbag. The airbag may not deploy.', 'عطل في دائرة وسادة هوائية السائق. وقد لا تنفتح الوسادة الهوائية.', [['airbag_conn', 55], ['airbag_unit', 30], ['wiring', 15]]);
  d('C0035', 3, ['abs'], 'generic', 'Left front wheel speed sensor circuit', 'دائرة حساس سرعة العجلة الأمامية اليسرى', 'ABS/ESP loses the left-front wheel speed signal and may switch off.', 'فقد ABS/ESP إشارة العجلة الأمامية اليسرى وقد يتعطل.', [['wheel_sens', 45], ['tone_ring', 25], ['wiring', 25], ['abs_pump', 5]]);
  d('C0040', 3, ['abs'], 'generic', 'Right front wheel speed sensor circuit', 'دائرة حساس سرعة العجلة الأمامية اليمنى', 'ABS/ESP loses the right-front wheel speed signal.', 'ABS/ESP فقد إشارة العجلة الأمامية اليمنى.', [['wheel_sens', 45], ['tone_ring', 25], ['wiring', 25]]);
  d('C0110', 3, ['abs'], 'generic', 'ABS pump motor circuit', 'دائرة موتور طلمبة ABS', 'ABS pump motor circuit fault.', 'عطل في دائرة موتور طلمبة ABS.', [['abs_pump', 55], ['wiring', 25], ['terminal', 20]]);
  d('C0455', 2, ['eps'], 'common', 'Steering position sensor circuit', 'دائرة حساس وضع التوجيه', 'Steering angle signal fault (meaning varies by maker).', 'عطل إشارة زاوية التوجيه (المعنى يختلف حسب الشركة).', [['steer_sens', 55], ['wiring', 30], ['eps_motor', 15]]);
  d('C0545', 3, ['eps'], 'common', 'Electric power steering assist fault / low supply', 'عطل مساعدة التوجيه الكهربائي أو جهد منخفض', 'Meaning varies by maker: assist reduced or supply voltage low.', 'المعنى يختلف حسب الشركة: المساعدة قلّت أو الجهد منخفض.', [['eps_motor', 40], ['batt', 25], ['alt', 20], ['terminal', 15]]);
  d('B1471', 1, ['hvac'], 'common', 'HVAC actuator / sensor circuit', 'دائرة موتور أو حساس التكييف', 'Climate-control actuator or sensor fault (meaning varies by maker).', 'عطل موتور أو حساس التكييف (المعنى يختلف حسب الشركة).', [['hvac_act', 55], ['wiring', 40]]);
  d('C0750', 2, ['tpms'], 'common', 'Tyre pressure sensor circuit / low pressure', 'دائرة حساس ضغط الإطار أو ضغط منخفض', 'TPMS warning (code numbering varies by maker).', 'تحذير TPMS (ترقيم الكود يختلف حسب الشركة).', [['tyre_low', 45], ['tpms_batt', 45], ['wiring', 10]]);
  d('B1000', 1, ['bcm'], 'common', 'Body control module internal / configuration fault', 'عطل داخلي أو إعدادات في وحدة BCM', 'Meaning varies by maker.', 'المعنى يختلف حسب الشركة.', [['mod_pwr', 40], ['batt', 30], ['ecu', 30]]);
  d('U0001', 3, ['network'], 'generic', 'High-speed CAN communication bus', 'ناقل بيانات CAN السريع', 'Network communication fault.', 'عطل في اتصال الشبكة.', [['can', 70], ['mod_pwr', 20], ['batt', 10]]);
  d('U0073', 3, ['network'], 'generic', 'Control module communication bus off', 'ناقل الاتصال مفصول', 'A module has taken itself off the CAN bus.', 'وحدة فصلت نفسها عن شبكة CAN.', [['can', 60], ['batt', 20], ['mod_pwr', 20]]);
  d('U0100', 3, ['network', 'engine'], 'generic', 'Lost communication with ECM / PCM', 'فقد الاتصال مع كمبيوتر المحرك', 'Other modules cannot talk to the engine computer.', 'الوحدات الأخرى لا تستطيع الاتصال بكمبيوتر المحرك.', [['mod_pwr', 40], ['can', 35], ['batt', 15], ['ecu', 10]]);
  d('U0101', 3, ['network', 'tcm'], 'generic', 'Lost communication with TCM', 'فقد الاتصال مع وحدة الفتيس', 'Other modules cannot talk to the transmission computer.', 'الوحدات الأخرى لا تستطيع الاتصال بكمبيوتر الفتيس.', [['mod_pwr', 40], ['can', 40], ['ecu', 20]]);
  d('U0121', 3, ['network', 'abs'], 'generic', 'Lost communication with ABS control module', 'فقد الاتصال مع وحدة ABS', 'Other modules cannot talk to the ABS computer.', 'الوحدات الأخرى لا تستطيع الاتصال بكمبيوتر ABS.', [['mod_pwr', 40], ['can', 40], ['ecu', 20]]);
  d('U0140', 2, ['network', 'bcm'], 'generic', 'Lost communication with body control module', 'فقد الاتصال مع وحدة BCM', 'Other modules cannot talk to the BCM.', 'الوحدات الأخرى لا تستطيع الاتصال بـ BCM.', [['mod_pwr', 45], ['can', 35], ['batt', 20]]);
  /* manufacturer-specific examples (verify against OEM data before relying on them) */
  d('P1135', 2, ['engine'], 'mfr', 'Air/fuel sensor heater circuit (Bank 1 Sensor 1)', 'دائرة سخان حساس الهواء/الوقود (B1S1)', 'Toyota/Lexus-specific code: A/F sensor heater circuit malfunction.', 'كود خاص بتويوتا/لكزس: عطل دائرة سخان حساس A/F.', [['o2_up', 60], ['wiring', 35]], 'Toyota');
  d('P1604', 2, ['engine'], 'mfr', 'Startability malfunction', 'مشكلة في قابلية التشغيل', 'Toyota-specific code: engine start was difficult or took too long.', 'كود خاص بتويوتا: التشغيل كان صعباً أو استغرق وقتاً طويلاً.', [['fuel_press', 30], ['plug', 25], ['crank', 25], ['batt', 20]], 'Toyota');
  d('P1000', 1, ['engine'], 'mfr', 'OBD-II monitor testing not complete', 'اختبارات المراقبة لم تكتمل', 'Ford-specific: readiness monitors have not completed after a reset. Drive cycles are required.', 'خاص بفورد: مراقبات الجاهزية لم تكتمل بعد المسح. تلزم دورات قيادة.', [['batt', 50], ['wiring', 10]], 'Ford');

  SAD.CAUSES = C;
  SAD.DTC = {}; D.forEach((x) => (SAD.DTC[x.code] = x));
  SAD.SYSTEMS = ['engine', 'tcm', 'abs', 'srs', 'bcm', 'eps', 'hvac', 'tpms', 'ev', 'network'];
  SAD.MODULE_NAMES = { engine: 'ECM/PCM', tcm: 'TCM', abs: 'ABS/ESP', srs: 'SRS', bcm: 'BCM', eps: 'EPS', hvac: 'HVAC', tpms: 'TPMS', ev: 'BMS/VCU', network: 'Gateway/CAN' };
  /* Fallback for codes missing from the database: only decode the family from the code letter. Nothing is guessed. */
  SAD.dtcInfo = function (code) {
    if (SAD.DTC[code]) return SAD.DTC[code];
    const f = { P: ['engine', 'Powertrain', 'نظام الدفع'], B: ['bcm', 'Body', 'الهيكل'], C: ['abs', 'Chassis', 'الشاسيه'], U: ['network', 'Network', 'الشبكة'] }[code[0]] || ['engine', 'Unknown', 'غير معروف'];
    const mfr = code[1] === '1' || code[1] === '3';
    return { code, sev: 2, systems: [f[0]], scope: 'unknown', unknown: true, mfr: null,
      en: f[1] + ' code not in the local database' + (mfr ? ' (manufacturer-specific range)' : ''),
      ar: 'كود ' + f[2] + ' غير موجود في قاعدة البيانات المحلية' + (mfr ? ' (نطاق خاص بالشركة)' : ''),
      desc: { en: 'This code was read from the vehicle but is not described in this app. Look it up in the maker documentation. Nothing is guessed here.', ar: 'الكود قُرئ من العربية لكنه غير مشروح في التطبيق. ارجع لبيانات الشركة المصنعة. لا يوجد تخمين هنا.' }, causes: [] };
  };
})();
