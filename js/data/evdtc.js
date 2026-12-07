/* EV fault library: the generic SAE J2012 hybrid/electric range (P0Axx, P0Cxx) and the two network
   codes that matter on an electric car. These are standard meanings, not manufacturer codes: a maker
   may use the same number for something narrower, so every card says so.
   Nothing here measures battery health. No state-of-health figure exists in this app. */
(function () {
  const SAD = window.SAD; if (!SAD || !SAD.CAUSES || !SAD.DTC) return;
  const C = SAD.CAUSES;
  const c = (id, en, ar, tEn, tAr, fEn, fAr) => { if (!C[id]) C[id] = { id, en, ar, test: { en: tEn, ar: tAr }, fix: { en: fEn, ar: fAr } }; };

  c('hv_iso', 'Insulation (isolation) fault in the high-voltage system', 'تسريب عزل في منظومة الجهد العالي',
    'Only a technician trained for high-voltage work may test this: read the isolation value with the maker\'s tool and inspect the orange HV cables for chafing, moisture or damage. Never probe HV connectors with a normal multimeter.',
    'فحص العزل بيتعمل بفني مؤهل للجهد العالي بس: قراية قيمة العزل بأداة الصانع، وفحص كابلات الجهد العالي البرتقالي للتأكد من عدم وجود احتكاك أو رطوبة أو تلف. ممنوع قياس فيش الجهد العالي بأفوميتر عادي.',
    'Repair or replace the damaged cable or component and clear the code. Until then do not charge and do not drive the car.',
    'صلّح أو غيّر الكابل أو المكوّن التالف وامسح الكود. لحد ما يحصل ده: مفيش شحن ومفيش سواقة.');
  c('hv_contactor', 'Battery contactor stuck or open (main relay inside the pack)', 'كونتاكتور البطارية معلّق أو مفتوح (الكونتاكتور الرئيسي جوه البطارية)',
    'The pack must be opened by a qualified high-voltage technician; a scan tool can show whether the contactor closes and what voltage appears on each side.',
    'فتح البطارية بيتعمل بفني جهد عالي مؤهل؛ جهاز الفحص بيوضح هل الكونتاكتور بيقفل وإيه الجهد على كل ناحية.',
    'Replace the contactor or the battery junction board as the test shows. Do not bypass it.',
    'غيّر الكونتاكتور أو بورد التوصيل حسب نتيجة الاختبار. ممنوع تعمله باي-باس.');
  c('hv_pack', 'Traction battery pack degraded or failed', 'بطارية الجر ضعيفة أو تالفة',
    'Compare the block voltages the BMS reports with the maker\'s tool. A pack that is out of balance or below the maker\'s threshold needs replacement, not a reset.',
    'قارن جهود الخلايا اللي الـ BMS بيقولها بأداة الصانع. البطارية غير المتوازنة أو اللي تحت حد الصانع محتاجة تغيير، مش ريست.',
    'Replace or recondition the pack at a qualified centre. This app cannot measure battery health itself.',
    'غيّر أو أعد تأهيل البطارية في مركز مؤهل. التطبيق نفسه مش بيقيس صحة البطارية.');
  c('bms_comm', 'Battery management module communication or power supply', 'وحدة إدارة البطارية BMS: اتصال أو تغذية',
    'Check the BMS supply, ground and the CAN wiring to it; a scan tool shows whether the module answers at all.',
    'افحص تغذية الـ BMS والأرضي وسلك الـ CAN اللي رايح له؛ جهاز الفحص بيوضح هل الوحدة بترد أصلًا.',
    'Repair the wiring or replace the module and re-register it with the maker\'s tool.',
    'صلّح الضفيرة أو غيّر الوحدة وسجّلها بأداة الصانع.');
  c('hv_coolant', 'Cooling loop for the battery or power electronics (pump, level, air lock)', 'دورة تبريد البطارية أو إلكترونيات القدرة (طلمبة، مستوى، هوى)',
    'Check coolant level and pump operation, bleed the loop, and read the temperature sensors with the maker\'s tool.',
    'افحص مستوى سائل التبريد وتشغيل الطلمبة، واعمل تنفيس للدورة، واقرأ حساسات الحرارة بأداة الصانع.',
    'Top up or replace the coolant, replace the pump or bleed the loop as the test shows.',
    'زوّد أو غيّر سائل التبريد، وغيّر الطلمبة أو نفّس الدورة حسب الاختبار.');
  c('hv_inverter', 'Motor inverter or its power electronics', 'إنفرتر الموتور أو إلكترونيات القدرة',
    'This needs the maker\'s diagnostic tool and high-voltage training: check inverter temperature, its cooling and the fault history before any part is replaced.',
    'ده محتاج أداة الصانع وتدريب جهد عالي: افحص حرارة الإنفرتر والتبريد وسجل الأعطال قبل تغيير أي قطعة.',
    'Repair or replace the inverter assembly at an authorised centre.',
    'صلّح أو غيّر مجموعة الإنفرتر في مركز معتمد.');
  c('hv_dcdc', 'DC/DC converter (charges the 12 V battery from the traction pack)', 'محول DC/DC (بيشحن بطارية ١٢ فولت من بطارية الجر)',
    'Measure the 12 V battery voltage with the car on: it should sit around 13.5-14.5 V. If it falls while driving, the converter or its fuse is suspect.',
    'قيس جهد بطارية ١٢ فولت والعربية شغالة: المفروض حوالي ١٣.٥-١٤.٥ فولت. لو بينزل وهو ماشي، اشتبه في المحول أو الفيوز.',
    'Replace the converter or its fuse; a weak 12 V battery is replaced too.',
    'غيّر المحول أو الفيوز، وبطارية ١٢ فولت الضعيفة بتتغير كمان.');
  c('hv_charger', 'On-board charger or charging circuit', 'شاحن العربية الداخلي أو دائرة الشحن',
    'Try a known-good AC charger and cable, check the charging port pins for heat or corrosion, then read the charger fault memory with the maker\'s tool.',
    'جرّب شاحن وكابل سليمين، وافحص أطراف مخرج الشحن من حرارة أو تآكل، وبعدها اقرأ أعطال الشاحن بأداة الصانع.',
    'Repair the port or replace the on-board charger at an authorised centre.',
    'صلّح المخرج أو غيّر الشاحن الداخلي في مركز معتمد.');
  c('hv_sensor', 'Voltage or temperature sensor inside the pack', 'حساس جهد أو حرارة جوه البطارية',
    'Compare the sensor readings across modules with the maker\'s tool; a single sensor far from the rest points to that sensor or its harness.',
    'قارن قرايات الحساسات بين الوحدات بأداة الصانع؛ حساس واحد بعيد عن الباقي بيشير ليه أو لضفيرته.',
    'Replace the sensor or its harness inside the pack, at a qualified centre.',
    'غيّر الحساس أو ضفيرته جوه البطارية في مركز مؤهل.');
  c('hv_fuse', 'High-voltage fuse or service disconnect', 'فيوز الجهد العالي أو مفتاح فصل الخدمة',
    'Never bridge it: test continuity only after the system is proven dead by a qualified technician.',
    'ممنوع تعمله جسر: اختبر الاستمرارية بعد التأكد من فصل المنظومة بفني مؤهل بس.',
    'Replace the fuse with the exact rated part.',
    'غيّر الفيوز بنفس المقنن بالظبط.');
  c('hv_wiring', 'Damaged or corroded high-voltage wiring or connector', 'ضفيرة أو فيشة جهد عالي تالفة أو متآكلة',
    'Inspect the orange cables and connectors for heat marks, green corrosion or loose locking. Do not pull or probe them.',
    'افحص كابلات وفيشات الجهد العالي البرتقالي من آثار حرارة أو تآكل أخضر أو قفل مش محكم. ممنوع تشدها أو تقيس فيها.',
    'Replace the damaged section or connector at a qualified centre.',
    'غيّر الجزء أو الفيشة التالفة في مركز مؤهل.');
  c('hv_thermal', 'Overheating in the pack, motor or power electronics', 'سخونة زيادة في البطارية أو الموتور أو إلكترونيات القدرة',
    'Stop safely and let it cool. Check coolant level and fan operation. A hot pack after charging or fast driving needs a qualified inspection.',
    'قف بأمان وسيبها تبرد. افحص مستوى التبريد وتشغيل المروحة. بطارية سخنة بعد شحن أو سرعة عالية محتاجة فحص مؤهل.',
    'Fix the cooling fault before driving again; do not charge a hot pack.',
    'صلّح عطل التبريد قبل ما تسوق تاني؛ ومتشحنش بطارية سخنة.');
  c('hv_interlock', 'High-voltage interlock loop open (service plug, cover, connector)', 'دايرة قفل الجهد العالي مفتوحة (فيشة الخدمة، الغطا، الفيشة)',
    'The interlock is a safety loop: it opens when a HV cover or connector is not fully seated. Check that every service plug and cover is clicked in.',
    'دايرة القفل دي أمان: بتفتح لما غطا أو فيشة جهد عالي مش مقفولة للآخر. اتأكد إن كل فيشة خدمة وغطا مقفولين صح.',
    'Reseat the connector or replace the damaged interlock pin. Never bypass it.',
    'اقفل الفيشة صح أو غيّر بنهايتها التالفة. ممنوع تعملها باي-باس.');

  const list = [];
  const add = (code, sev, en, ar, dEn, dAr, causes) => {
    const e = { code, sev, systems: ['ev'], scope: 'generic', en, ar, desc: { en: dEn, ar: dAr }, causes, mfr: null };
    SAD.DTC[code] = e; list.push(code);
  };

  add('P0A0A', 3, 'High-voltage system interlock circuit', 'دايرة قفل أمان الجهد العالي',
    'The safety loop that proves every high-voltage cover and connector is closed is open. The car may refuse to start or to charge.',
    'دايرة الأمان اللي بتتأكد إن كل غطا وفيشة جهد عالي مقفولة مفتوحة. العربية ممكن ترفض تدور أو تشحن.',
    [['hv_interlock', 60], ['hv_wiring', 25], ['hv_contactor', 15]]);
  add('P0A0D', 3, 'High-voltage system interlock circuit high', 'دايرة قفل أمان الجهد العالي عالية',
    'The interlock signal reads higher than expected: a connector is not fully seated or its pin is damaged.',
    'إشارة قفل الأمان أعلى من المتوقع: فيشة مش مقفولة للآخر أو بنهايتها تالفة.',
    [['hv_interlock', 65], ['hv_wiring', 25], ['hv_sensor', 10]]);
  add('P0A08', 2, 'DC/DC converter status circuit', 'دايرة حالة محول DC/DC',
    'The car cannot confirm the converter that charges the 12 V battery is working.',
    'العربية مش متأكدة إن المحول اللي بيشحن بطارية ١٢ فولت شغال.',
    [['hv_dcdc', 55], ['hv_wiring', 30], ['hv_fuse', 15]]);
  add('P0A09', 2, 'DC/DC converter status circuit low', 'دايرة حالة محول DC/DC منخفضة',
    'The converter status signal is low: the converter is off or its circuit is broken.',
    'إشارة حالة المحول منخفضة: المحول مقفول أو دايرته مقطوعة.',
    [['hv_dcdc', 50], ['hv_wiring', 35], ['hv_fuse', 15]]);
  add('P0A0F', 2, 'Engine failed to start (hybrid)', 'المحرك مادارش (هجين)',
    'On a hybrid the starter motor is fed from the high-voltage side: the engine did not start within the expected time.',
    'في الهجين مارش التشغيل بيتغذى من ناحية الجهد العالي: المحرك مادرش في الوقت المتوقع.',
    [['hv_pack', 35], ['hv_contactor', 30], ['hv_inverter', 20], ['hv_wiring', 15]]);
  add('P0A1F', 3, 'Battery energy control module fault', 'عطل في وحدة التحكم في طاقة البطارية',
    'The module that manages the traction battery reported an internal fault or lost its supply.',
    'الوحدة اللي بتدير بطارية الجر بلّغت عن عطل داخلي أو فقدت تغذيتها.',
    [['bms_comm', 55], ['hv_wiring', 30], ['hv_pack', 15]]);
  add('P0A3E', 2, 'Drive motor position sensor circuit', 'دايرة حساس وضع الموتور',
    'The inverter cannot read the motor rotor position reliably, so it limits power.',
    'الإنفرتر مش قادر يقرأ وضع عضو الموتور بشكل موثوق، فبيحد من القدرة.',
    [['hv_inverter', 50], ['hv_wiring', 35], ['hv_sensor', 15]]);
  add('P0A3F', 2, 'Drive motor position sensor range or performance', 'حساس وضع الموتور خارج المدى أو أداؤه ضعيف',
    'The position signal is present but does not match what the inverter expects while the motor turns.',
    'إشارة الوضع موجودة بس مش متطابقة مع اللي الإنفرتر متوقعه والموتور بيلف.',
    [['hv_inverter', 45], ['hv_sensor', 35], ['hv_wiring', 20]]);
  add('P0A40', 2, 'Drive motor position sensor circuit range', 'حساس وضع الموتور خارج المدى',
    'The position sensor signal goes outside its allowed range.',
    'إشارة حساس الوضع بتخرج عن المدى المسموح.',
    [['hv_sensor', 50], ['hv_wiring', 30], ['hv_inverter', 20]]);
  add('P0A43', 1, 'Drive motor position sensor circuit intermittent', 'حساس وضع الموتور إشارته بتقطع',
    'The signal drops out now and then: usually a connector or a chafed wire.',
    'الإشارة بتقطع على فترات: غالبًا فيشة أو سلك محتك.',
    [['hv_wiring', 60], ['hv_sensor', 30], ['hv_inverter', 10]]);
  add('P0A78', 3, 'Drive motor inverter performance', 'أداء إنفرتر موتور الدفع',
    'The inverter that drives the traction motor reported a performance fault; power is limited or cut.',
    'الإنفرتر اللي بيشغّل موتور الجر بلّغ عن عطل في الأداء؛ القدرة بتتحد أو بتتقفل.',
    [['hv_inverter', 55], ['hv_coolant', 20], ['hv_wiring', 15], ['hv_sensor', 10]]);
  add('P0A7A', 3, 'Generator inverter performance', 'أداء إنفرتر المولّد',
    'The generator side of the power electronics reported a performance fault.',
    'ناحية المولّد في إلكترونيات القدرة بلّغت عن عطل في الأداء.',
    [['hv_inverter', 55], ['hv_coolant', 25], ['hv_wiring', 20]]);
  add('P0A7F', 2, 'Traction battery pack deterioration', 'تدهور في بطارية الجر',
    'The battery management system decided the pack no longer meets its performance threshold.',
    'نظام إدارة البطارية قرر إن البطارية مابقيتش تحقق حد الأداء المطلوب.',
    [['hv_pack', 70], ['hv_sensor', 20], ['bms_comm', 10]]);
  add('P0A80', 3, 'Replace traction battery pack', 'بطارية الجر محتاجة تغيير',
    'The maker\'s criteria for replacing the pack have been met. This is a decision for a qualified centre, not a reset.',
    'معايير الصانع لتغيير البطارية اتحققت. القرار ده لمركز مؤهل، مش ريست.',
    [['hv_pack', 80], ['hv_sensor', 15], ['bms_comm', 5]]);
  add('P0A93', 2, 'Inverter cooling system performance', 'أداء تبريد الإنفرتر',
    'The power electronics are running hotter than they should: coolant level, pump or a blocked radiator.',
    'إلكترونيات القدرة بتسخن أكتر من اللازم: مستوى التبريد أو الطلمبة أو ردياتير مسدود.',
    [['hv_coolant', 70], ['hv_inverter', 20], ['hv_wiring', 10]]);
  add('P0A94', 2, 'DC/DC converter performance', 'أداء محول DC/DC',
    'The converter cannot hold its output: the 12 V battery may not charge while driving.',
    'المحول مش قادر يحافظ على خرجه: بطارية ١٢ فولت ممكن متتشحنش وهو ماشي.',
    [['hv_dcdc', 65], ['hv_fuse', 20], ['hv_wiring', 15]]);
  add('P0A95', 3, 'High-voltage fuse', 'فيوز الجهد العالي',
    'A high-voltage fuse has opened: the car will not run or charge until it is found and replaced.',
    'فيوز جهد عالي اتقطع: العربية مش هتمشي ولا هتشحن لحد ما يتلاقى ويتغير.',
    [['hv_fuse', 70], ['hv_wiring', 20], ['hv_contactor', 10]]);
  add('P0AA1', 3, 'Traction battery positive contactor circuit', 'دايرة كونتاكتور البطارية الموجب',
    'The main positive contactor did not close or open as commanded.',
    'الكونتاكتور الموجب الرئيسي ماقفلش أو مافتحش زي ما اتطلب منه.',
    [['hv_contactor', 65], ['hv_wiring', 20], ['bms_comm', 15]]);
  add('P0AA6', 3, 'High-voltage system isolation fault', 'عطل عزل في منظومة الجهد العالي',
    'The car measured leakage between the high-voltage system and the body. This is a shock risk: stop, do not charge, and call a qualified technician.',
    'العربية قاست تسريب بين منظومة الجهد العالي والهيكل. ده خطر صعق: قف، متشحنش، واتصل بفني مؤهل.',
    [['hv_iso', 70], ['hv_wiring', 20], ['hv_thermal', 10]]);
  add('P0AC4', 1, 'Hybrid/EV control module requested the warning lamp', 'وحدة التحكم في الهجين طلبت لمبة التحذير',
    'A supporting fault made the main controller switch on the warning lamp. Read the other stored codes first.',
    'عطل مساعد خلّى الوحدة الرئيسية تشغّل لمبة التحذير. اقرأ باقي الأكواد المخزنة الأول.',
    [['bms_comm', 40], ['hv_inverter', 30], ['hv_dcdc', 30]]);
  add('P0AFC', 2, 'Traction battery pack sensor module', 'وحدة حساسات بطارية الجر',
    'The module that reads pack voltage and temperature reported a fault or lost its supply.',
    'الوحدة اللي بتقرأ جهد وحرارة البطارية بلّغت عن عطل أو فقدت تغذيتها.',
    [['hv_sensor', 55], ['hv_wiring', 30], ['bms_comm', 15]]);
  add('P0AFA', 2, 'Traction battery system voltage low', 'جهد منظومة البطارية منخفض',
    'The pack voltage is below the level the car needs; it may refuse to start or to give full power.',
    'جهد البطارية أقل من اللي العربية محتاجاه؛ ممكن ترفض تدور أو تدي قدرة كاملة.',
    [['hv_pack', 50], ['hv_sensor', 25], ['hv_contactor', 25]]);
  add('P0C76', 2, 'High-voltage system discharge time too long', 'وقت تفريغ منظومة الجهد العالي طويل',
    'After switching off, the high-voltage system took too long to discharge to a safe level.',
    'بعد الإطفاء، منظومة الجهد العالي خدت وقت أطول من اللازم لحد ما تنزل لمستوى آمن.',
    [['hv_inverter', 45], ['hv_wiring', 30], ['hv_contactor', 25]]);
  add('U0111', 2, 'Lost communication with the battery energy control module', 'فقد الاتصال مع وحدة التحكم في البطارية',
    'Another module stopped hearing the battery manager on the network.',
    'وحدة تانية بطّلت تسمع وحدة إدارة البطارية على الشبكة.',
    [['bms_comm', 60], ['hv_wiring', 30], ['hv_fuse', 10]]);
  add('U0293', 2, 'Lost communication with the hybrid/EV control module', 'فقد الاتصال مع وحدة التحكم في الهجين/الكهربا',
    'The vehicle control module that coordinates the electric drive stopped answering.',
    'وحدة التحكم اللي بتنسّق الدفع الكهربائي بطّلت ترد.',
    [['bms_comm', 50], ['hv_wiring', 35], ['hv_fuse', 15]]);
  SAD.EVDTC = list;
  SAD.evCodes = () => list.map((c) => SAD.DTC[c]).sort((a, b) => b.sev - a.sev || a.code.localeCompare(b.code));
  if (SAD.SYSTEMS && SAD.SYSTEMS.indexOf('ev') < 0) SAD.SYSTEMS.push('ev');
})();
