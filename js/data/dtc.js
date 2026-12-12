/* DTC knowledge base. Generic SAE J2012 P0xxx codes, a few B/C/U codes, and a few manufacturer-specific examples.
   scope: 'generic' (SAE standard meaning) | 'common' (meaning varies by maker, verify with OEM data) | 'mfr' (single-maker code).
   Causes are library items (with their own verification test + repair step) weighted per code (prior likelihood, 0-100).
   This is a starter database: it is NOT exhaustive and must be reviewed by a qualified technician. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const C = {};
  const c = (id, en, ar, tEn, tAr, fEn, fAr) => (C[id] = { id, en, ar, test: { en: tEn, ar: tAr }, fix: { en: fEn, ar: fAr } });
  c('vacuum', 'Vacuum / intake air leak (hoses, intake gasket, PCV)', 'تسريب هوا أو فاكيوم (خراطيم، جوان المانيفولد، PCV)',
    'Smoke-test the intake or spray carb-cleaner at joints with engine idling (RPM change = leak). Compare long fuel trim at idle vs 2500 rpm: a leak is worse at idle.', 'اعمل اختبار دخان على مسار السحب، أو رش منظف كاربوريتر على الوصلات والمحرك داير (لو اللفات اتغيرت يبقى فيه تسريب). وقارن تصحيح الوقود الطويل على السلانسيه وعند ٢٥٠٠ لفة: التسريب بيبان أوضح على السلانسيه.',
    'Replace cracked hoses / gaskets or reseat loose connections, then clear codes and re-scan.', 'غيّر الخراطيم أو الجوانات المشرشرة، واحكم الوصلات، وبعد كده امسح الأكواد واعمل الفحص تاني.');
  c('maf_dirty', 'Dirty or drifting MAF sensor', 'حساس MAF متوسّخ أو قرايته مزيحة',
    'Compare MAF g/s at idle with the engine spec (about 2-5 g/s for 1.5-2.0 L). Unplug MAF briefly: if the engine runs better, suspect the sensor.', 'قارن قراية MAF على السلانسيه بالمواصفات (حوالي ٢-٥ جم/ث لمحرك ١.٥-٢.٠ لتر). افصل الحساس لحظة: لو المحرك اتحسن يبقى الحساس مشبوه.',
    'Clean with MAF-safe cleaner only; replace if readings stay wrong.', 'نضّفه بمنظف مخصص لـ MAF بس، ولو القراية لسه غلط غيّره.');
  c('fuel_press', 'Low fuel pressure (pump, filter, regulator)', 'ضغط بنزين واطي (طلمبة، فلتر، منظم)',
    'Measure fuel pressure with a gauge at idle and under load against the spec.', 'قيس ضغط البنزين بمانومتر على السلانسيه وتحت الحمل، وقارنه بالمواصفات.',
    'Replace the filter, then pump or regulator as the measurement shows.', 'غيّر الفلتر الأول، وبعدها الطلمبة أو المنظم حسب اللي القياس قاله.');
  c('inj_dirty', 'Clogged or leaking fuel injector', 'بخاخ بنزين مسدود أو بيرشّح',
    'Injector resistance and balance test; listen with a stethoscope; compare cylinder contribution.', 'قيس مقاومة البخاخ، واعمل اختبار توازن، واسمع بالسماعة، وقارن أداء الأسطوانات.',
    'Ultrasonic clean or replace the injector.', 'نضّفه بالموجات فوق الصوتية، أو غيّره.');
  c('o2_up', 'Faulty or slow upstream O2 / A-F sensor', 'حساس أكسجين أمامي ضعيف أو بطيء',
    'Graph B1S1 voltage: it should switch between about 0.1 and 0.9 V roughly once per second at warm idle. Check heater resistance and wiring.', 'ارسم جهد B1S1: المفروض يتبدل بين ٠.١ و٠.٩ فولت تقريباً مرة كل ثانية والمحرك سخن. وافحص مقاومة السخان والتوصيلات.',
    'Replace the sensor with a correct-spec part.', 'غيّر الحساس بواحد مطابق للمواصفات.');
  c('o2_down', 'Faulty downstream O2 sensor or its wiring', 'حساس أكسجين خلفي أو توصيلاته تعبانة',
    'Check B1S2 voltage trace and heater circuit; inspect harness for heat damage.', 'افحص منحنى جهد B1S2 ودائرة السخان، وشوف الضفيرة واخداها حرارة ولا لأ.',
    'Repair the harness or replace the sensor.', 'صلّح الضفيرة أو غيّر الحساس.');
  c('exh_leak', 'Exhaust leak before the sensor', 'تسريب في العادم قبل الحساس',
    'Inspect manifold, flex pipe and joints for soot marks or ticking sound on cold start.', 'افحص المانيفولد والمرن والوصلات، ودوّر على سخام أو طقطقة عند التشغيل على البارد.',
    'Replace gasket or damaged pipe section.', 'غيّر الجوان أو الجزء التالف من الماسورة.');
  c('cat', 'Worn catalytic converter', 'الكاتاليزر (المحول الحفاز) ضعيف',
    'Rule out misfire, leaks and sensor faults first. Then compare B1S2 with B1S1: if downstream switches like upstream, the catalyst is not storing oxygen. Check temperature difference across it.', 'استبعد الأول الميسفاير والتسريب وأعطال الحساسات. وبعدها قارن B1S2 مع B1S1: لو الخلفي بيتبدل زي الأمامي يبقى الكاتاليزر مش بيخزن أكسجين. وقيس فرق الحرارة قبله وبعده.',
    'Replace the catalytic converter only after the root cause is fixed.', 'غيّر الكاتاليزر بعد ما تصلّح السبب الأصلي بس.');
  c('plug', 'Worn or fouled spark plug', 'بوجيه متآكل أو متوسّخ',
    'Pull the plug and inspect gap and electrode; swap with a neighbour cylinder and see if the misfire follows.', 'اسحب البوجيه وافحص الفتحة والأقطاب، وبدّله مع أسطوانة جنبه وشوف الميسفاير بينتقل معاه ولا لأ.',
    'Replace the full set of plugs with the specified type.', 'غيّر طقم البوجيهات كله بالنوع المحدد.');
  c('coil', 'Failing ignition coil', 'كويل إشعال ضعيف',
    'Swap the coil with another cylinder: if the code moves, the coil is faulty. Check primary resistance.', 'بدّل الكويل مع أسطوانة تانية: لو الكود انتقل يبقى الكويل تالف. وقيس المقاومة الابتدائية.',
    'Replace the coil (and check the plug).', 'غيّر الكويل (وافحص البوجيه معاه).');
  c('compression', 'Mechanical problem (valve, ring, head gasket)', 'مشكلة ميكانيكية (صمام، شنابر، جوان وش)',
    'Compression and leak-down test on the affected cylinder.', 'اعمل اختبار كبس واختبار تسريب على الأسطوانة اللي فيها المشكلة.',
    'Engine repair as indicated by the test.', 'صلّح المحرك حسب اللي الاختبار قاله.');
  c('egr', 'EGR valve or passages clogged / stuck', 'صمام EGR مسدود أو عالق أو مجاريه مسدودة',
    'Command or vacuum-apply the EGR valve at idle: the engine should stumble. Inspect carbon build-up.', 'شغّل صمام EGR أو وصّله فاكيوم على السلانسيه: المفروض المحرك يتأثر. وافحص الكربون اللي متراكم.',
    'Clean passages / replace the valve.', 'نضّف المجاري أو غيّر الصمام.');
  c('thermo', 'Thermostat stuck open', 'ترموستات عالق مفتوح',
    'Watch coolant temperature on live data: after 10 minutes of driving it should reach about 85-95 °C. If it stays low and the upper hose is warm early, the thermostat is open.', 'راقب حرارة المياه في البيانات الحية: بعد ١٠ دقايق مشي المفروض توصل لحوالي ٨٥-٩٥ °م. لو فضلت واطية والخرطوم العلوي دافي بدري يبقى الترموستات مفتوح.',
    'Replace thermostat and bleed the cooling system.', 'غيّر الترموستات وطلّع هوا دائرة التبريد.');
  c('ect', 'Coolant temperature sensor faulty or wiring issue', 'حساس حرارة المياه أو توصيلاته تعبانة',
    'Compare the sensor reading with a scan-tool value on a cold engine (should equal ambient) and with an infrared thermometer when warm.', 'قارن القراية بحرارة الجو والمحرك بارد، وبترمومتر ليزر والمحرك سخن.',
    'Replace the sensor or repair the connector.', 'غيّر الحساس أو صلّح الفيشة.');
  c('coolant', 'Low coolant or air in the cooling system', 'مياه تبريد ناقصة أو هوا في الدائرة',
    'Check level when cold and look for leaks; pressure-test the system.', 'افحص المستوى والمحرك بارد، ودوّر على تسريب، واختبر ضغط الدائرة.',
    'Fix the leak, refill and bleed.', 'صلّح التسريب، وزوّد الميه، وطلّع الهوا.');
  c('fan', 'Cooling fan / relay / fuse fault', 'مروحة تبريد أو ريلاي أو فيوز تعبان',
    'Command the fan on (bidirectional test) or bridge the relay and check current draw.', 'شغّل المروحة (اختبار ثنائي الاتجاه)، أو اعمل توصيل مباشر للريلاي وقيس التيار.',
    'Replace the relay, fuse or fan motor.', 'غيّر الريلاي أو الفيوز أو موتور المروحة.');
  c('wiring', 'Wiring or connector problem (open, short, corrosion)', 'مشكلة في التوصيلات أو الفيشة (قطع، ماس، صدأ)',
    'Check connector pins, measure supply 5 V / ground and signal at the sensor with a multimeter; wiggle-test the harness.', 'افحص أطراف الفيشة، وقيس ٥ فولت والأرضي والإشارة عند الحساس بالأفوميتر، وحرّك الضفيرة عشان تكتشف القطع.',
    'Repair or replace the damaged wire / connector.', 'صلّح أو غيّر السلك أو الفيشة التعبانة.');
  c('iat', 'Intake air temperature sensor fault', 'حساس حرارة هوا السحب تعبان',
    'Compare IAT with ambient on a cold engine; they should match within a few degrees.', 'قارن IAT بحرارة الجو والمحرك بارد: المفروض يبقوا زي بعض تقريباً.',
    'Replace the sensor / connector.', 'غيّر الحساس أو الفيشة.');
  c('map', 'MAP sensor fault or vacuum line problem', 'حساس MAP تعبان أو خط الفاكيوم فيه مشكلة',
    'Key-on engine-off MAP should equal barometric pressure (~100 kPa at sea level). At idle expect about 30-45 kPa.', 'الكونتاكت على وضع التشغيل والمحرك مطفأ: MAP بيساوي الضغط الجوي (حوالي ١٠٠ كيلو باسكال). وعلى السلانسيه حوالي ٣٠-٤٥.',
    'Replace the sensor or the vacuum line.', 'غيّر الحساس أو صلّح خط الفاكيوم.');
  c('tps', 'Throttle body dirty or throttle position sensor fault', 'جسم الخانق متوسّخ أو حساس الخانق تعبان',
    'Watch throttle % on live data: about 0-15 % closed and smooth rise to ~100 %. Look for jumps or dead spots.', 'راقب نسبة الخانق: حوالي ٠-١٥٪ وهو مقفول، وبتطلع بنعومة لحد ١٠٠٪. دوّر على قفزات أو نقط ميتة.',
    'Clean the throttle body and perform idle relearn; replace if the sensor trace is erratic.', 'نضّف جسم الخانق واعمل Relearn للسلانسيه، وغيّره لو الإشارة مش مستقرة.');
  c('crank', 'Crankshaft position sensor or reluctor wheel', 'حساس عمود المرفق أو ترس الإشارة',
    'Scope or graph the signal while cranking; check air gap and connector.', 'افحص الإشارة بالأوسيلوسكوب وأنت بتدوّر، وتأكد من الفجوة والفيشة.',
    'Replace the sensor; inspect the reluctor wheel.', 'غيّر الحساس وافحص ترس الإشارة.');
  c('cam', 'Camshaft position sensor or timing correlation', 'حساس عمود الكامات أو تزامن الكامات',
    'Check the sensor signal and verify timing marks / chain stretch.', 'افحص إشارة الحساس، وتأكد من علامات التوقيت وتمدد السلسلة.',
    'Replace the sensor; correct the timing if it is off.', 'غيّر الحساس، وظبط التوقيت لو منحرف.');
  c('knock', 'Knock sensor or its wiring', 'حساس الدق أو توصيلاته',
    'Measure sensor resistance / output while tapping the block; check torque of the sensor bolt.', 'قيس مقاومة الحساس وخرجه وأنت بتخبط خفيف على البلوك، وتأكد من عزم ربط الحساس.',
    'Replace sensor, tighten properly.', 'غيّر الحساس واربطه بالعزم الصح.');
  c('alt', 'Alternator / voltage regulator weak', 'دينامو أو منظم شحن ضعيف',
    'Measure battery voltage at idle and 2500 rpm with lights on: expect about 13.8-14.7 V. Perform a ripple/diode test.', 'قيس جهد البطارية على السلانسيه وعند ٢٥٠٠ لفة والأنوار شغالة: المتوقع ١٣.٨-١٤.٧ فولت. واختبر الدايودات.',
    'Repair or replace the alternator.', 'صلّح أو غيّر الدينامو.');
  c('batt', 'Weak battery', 'بطارية ضعيفة',
    'Load-test the battery and measure resting voltage (about 12.6 V when healthy).', 'اختبر البطارية تحت حمل، وقيس الجهد وهي مرتاحة (حوالي ١٢.٦ فولت لو سليمة).',
    'Replace the battery if it fails the load test.', 'غيّر البطارية لو فشلت في اختبار الحمل.');
  c('terminal', 'Corroded or loose battery / ground connections', 'أقطاب البطارية أو الأرضي مفكوك أو مصدّي',
    'Voltage-drop test across battery clamps and main ground strap (should be under 0.2 V while cranking).', 'اعمل اختبار هبوط جهد على الأقطاب والأرضي الرئيسي (أقل من ٠.٢ فولت وأنت بتدوّر).',
    'Clean and tighten or replace cables.', 'نضّف واربط، أو غيّر الكابلات.');
  c('cap', 'Loose or damaged fuel cap', 'غطاء بنزين مفكوك أو تالف',
    'Inspect the cap and its seal. Tighten until it clicks, clear the code and drive 2-3 cycles.', 'افحص الغطاء والجوان، واربطه لحد ما تسمع النقرة، وامسح الكود وامشي بالعربية مشوارين تلاتة.',
    'Replace the cap if the seal is damaged.', 'غيّر الغطاء لو الجوان تالف.');
  c('evap', 'EVAP hose, canister or purge/vent valve leak', 'تسريب في خراطيم EVAP أو الفحمة أو صمام التنقية أو التهوية',
    'Smoke-test the EVAP system; command purge and vent valves.', 'اعمل اختبار دخان على دائرة EVAP، وشغّل صمامي التنقية والتهوية.',
    'Replace the leaking hose or valve.', 'غيّر الخرطوم أو الصمام اللي بيرشّح.');
  c('tcc', 'Torque converter clutch or its solenoid', 'قابض محول العزم أو سولينويد التحكم',
    'Compare engine rpm with turbine speed at cruise; check ATF level / condition and solenoid resistance.', 'قارن لفات المحرك بسرعة التوربين وأنت ماشي، وافحص مستوى وحالة زيت ناقل الحركة ومقاومة السولينويد.',
    'Change fluid; replace the solenoid or converter if confirmed.', 'غيّر الزيت، وغيّر السولينويد أو المحول بعد ما تتأكد.');
  c('atf', 'Low or degraded transmission fluid', 'زيت ناقل الحركة قليل أو متدهور',
    'Check level and condition (colour, burnt smell) at operating temperature.', 'افحص المستوى والحالة (اللون والريحة) وناقل الحركة سخن.',
    'Top up / service with the specified ATF.', 'كمّل أو غيّر الزيت بالنوع المحدد.');
  c('shift_sol', 'Shift solenoid or valve-body fault', 'سولينويد تعشيق أو فالف بدي تعبان',
    'Measure solenoid resistance and check commanded vs actual gear.', 'قيس مقاومة السولينويد وقارن الغيار المطلوب باللي حصل فعلاً.',
    'Replace solenoid / service valve body.', 'غيّر السولينويد أو اعمل صيانة للفالف بدي.');
  c('vss', 'Vehicle / output speed sensor fault', 'حساس سرعة العربية أو خرج ناقل الحركة تعبان',
    'Compare scan-tool speed with GPS speed; check the sensor signal while rolling the wheels.', 'قارن السرعة المقروءة بسرعة GPS، وافحص إشارة الحساس وأنت بتلف العجل.',
    'Replace the sensor / repair connector.', 'غيّر الحساس أو صلّح الفيشة.');
  c('wheel_sens', 'Wheel speed sensor or its cable', 'حساس سرعة العجلة أو كابله',
    'Check the live speed of each wheel on a lift; the faulty one reads zero or erratic. Inspect cable and air gap.', 'افحص سرعة كل عجلة والعربية على الرافعة؛ العجلة التعبانة بتظهر صفر أو مش مستقرة. وافحص الكابل والفجوة.',
    'Clean / replace the sensor and repair the cable.', 'نضّف أو غيّر الحساس وصلّح الكابل.');
  c('tone_ring', 'Damaged or dirty ABS tone ring / hub bearing', 'ترس إشارة ABS تالف أو متوسّخ أو رولمان',
    'Inspect the reluctor ring for cracks or debris; check wheel-bearing play.', 'افحص ترس الإشارة من الشروخ والأتربة، وتأكد من خلوص الرولمان.',
    'Clean or replace the ring / bearing.', 'نضّف أو غيّر الترس أو الرولمان.');
  c('abs_pump', 'ABS pump motor, relay or fuse', 'موتور طلمبة ABS أو الريلاي أو الفيوز',
    'Check the pump fuse/relay and supply voltage; run the pump test if the tool supports it.', 'افحص فيوز وريلاي الطلمبة وجهد التغذية، وشغّل اختبار الطلمبة لو متاح.',
    'Replace the relay / pump or the ABS unit.', 'غيّر الريلاي أو الطلمبة أو وحدة ABS.');
  c('airbag_conn', 'Airbag connector or clock spring fault', 'فيشة الوسادة الهوائية أو الكلوك سبرنج تعبانة',
    'With the battery disconnected and waiting the specified time, inspect under-seat connectors and measure squib circuit resistance with the proper tool only.', 'افصل البطارية واستنى المدة المحددة، وبعدها افحص الفيش اللي تحت الكراسي، وقيس مقاومة دائرة المفجّر بالأداة الصح بس.',
    'Reseat or replace the connector / clock spring. SRS work must be done by a qualified technician.', 'ركّب الفيشة تاني أو غيّرها أو غيّر الكلوك سبرنج. شغل SRS لازم يعمله فني مؤهل.');
  c('airbag_unit', 'Airbag module or squib fault', 'وحدة الوسادة الهوائية أو المفجّر تعبانة',
    'Read SRS freeze-frame; test circuit resistance with the manufacturer procedure.', 'اقرأ بيانات SRS المجمّدة، واختبر مقاومة الدائرة بإجراء الشركة.',
    'Replace per OEM procedure only.', 'غيّر حسب إجراء الشركة بس.');
  c('steer_sens', 'Steering angle / torque sensor fault or calibration', 'حساس زاوية أو عزم التوجيه تعبان أو محتاج معايرة',
    'Check the live steering-angle value centred at zero when driving straight.', 'تأكد إن قراية زاوية التوجيه صفر والعربية مستقيمة.',
    'Recalibrate; replace the sensor if it fails.', 'اعمل معايرة، وغيّر الحساس لو المعايرة ما نفعتش.');
  c('eps_motor', 'EPS motor / module or low supply voltage', 'موتور أو وحدة EPS أو جهد تغذية واطي',
    'Check supply voltage at the EPS connector and fuse; rule out weak battery/alternator first.', 'قيس جهد التغذية عند فيشة EPS والفيوز، واستبعد البطارية والدينامو الأول.',
    'Repair the supply / replace the unit per OEM guidance.', 'صلّح التغذية أو غيّر الوحدة حسب الشركة.');
  c('hvac_act', 'HVAC blend / mode actuator or sensor', 'موتور تحكم أو حساس في التكييف',
    'Command the actuator through its range and listen for clicking / sticking.', 'شغّل الموتور على مداه واسمع لو فيه طقطقة أو تعليق.',
    'Replace the actuator.', 'غيّر الموتور.');
  c('tpms_batt', 'TPMS sensor battery depleted or sensor failed', 'بطارية حساس TPMS خلصت أو الحساس تالف',
    'Trigger each sensor with a TPMS tool and check ID, pressure and battery state.', 'نشّط كل حساس بجهاز TPMS وتأكد من الـID والضغط وحالة البطارية.',
    'Replace the sensor and relearn IDs.', 'غيّر الحساس واعمل Relearn.');
  c('tyre_low', 'Actually low tyre pressure', 'ضغط الإطار واطي فعلاً',
    'Measure all tyre pressures with a gauge.', 'قيس ضغط كل الإطارات بمانومتر.',
    'Inflate to placard pressure and look for a slow puncture.', 'انفخ للضغط المكتوب، ودوّر على ثقب بطيء.');
  c('hv_insul', 'HV insulation (isolation) leak', 'تسريب عزل في دائرة الجهد العالي',
    'High-voltage work: only qualified technicians with insulation-rated tools. Isolation resistance test per OEM procedure, typically isolating the battery, DC/DC, charger and motor one by one.', 'جهد عالي: فنيين مؤهلين بس وبأدوات معزولة. اعمل اختبار مقاومة العزل حسب الشركة، واعزل البطارية والـDC/DC والشاحن والموتور واحد واحد.',
    'Repair the leaking component or harness. Do not drive or charge if the HV warning is on.', 'صلّح المكوّن أو الضفيرة اللي بترشّح. ما تقديش وما تشحنيش والعربية فيها تحذير جهد عالي.');
  c('hv_cells', 'HV battery cell imbalance / degradation', 'خلايا بطارية الجهد العالي مش متزانة أو بتدهور',
    'Read cell voltages and SOH with OEM-level tools; compare max-min cell delta.', 'اقرأ جهد الخلايا وSOH بجهاز بمستوى الشركة، وقارن فرق أعلى خلية وأقل خلية.',
    'Balance or service the pack at an authorised centre.', 'موازنة أو صيانة الحزمة في مركز معتمد.');
  c('hv_cool', 'HV battery cooling or thermal fault', 'خلل في تبريد بطارية الجهد العالي',
    'Check coolant level / pump operation and temperature spread.', 'افحص مستوى سائل التبريد وشغل الطلمبة وتوزيع الحرارة.',
    'Service the cooling loop.', 'اعمل صيانة لدائرة التبريد.');
  c('dcdc', 'DC/DC converter fault', 'عطل في محول DC/DC',
    'Measure 12 V output with the car ready; compare with the scan-tool voltage.', 'قيس خرج ١٢ فولت والعربية على وضع Ready وقارنه بقراية الجهاز.',
    'Repair or replace the converter.', 'صلّح أو غيّر المحول.');
  c('can', 'CAN bus wiring, termination or a node pulling the bus down', 'سلك CAN أو المقاومات النهائية أو وحدة بتعطّل الشبكة',
    'Measure about 60 ohm across CAN-H/CAN-L at the OBD connector (key off). Unplug modules one at a time to find the one loading the bus.', 'قيس حوالي ٦٠ أوم بين CAN-H وCAN-L عند فيشة OBD (الكونتاكت مطفأ). وافصل الوحدات واحدة واحدة عشان تعرف مين فيهم بيعطّل الشبكة.',
    'Repair wiring or replace the offending module.', 'صلّح السلك أو غيّر الوحدة اللي بتبوّظ الشبكة.');
  c('mod_pwr', 'Module power / ground / fuse missing', 'تغذية أو أرضي أو فيوز الوحدة ناقص',
    'Check the module fuse, supply and ground pins with a multimeter.', 'افحص فيوز الوحدة وأطراف التغذية والأرضي بالأفوميتر.',
    'Repair the supply, then re-scan.', 'صلّح التغذية واعمل الفحص تاني.');
  c('ecu', 'Control module internal fault (least likely)', 'عطل داخلي في الكمبيوتر (احتمال ضعيف)',
    'Only after all wiring, sensors and power supply have been proven good; check for software updates.', 'ما تحكمش غير بعد ما تتأكد إن التوصيلات والحساسات والتغذية سليمة، وتشوف تحديثات البرمجة.',
    'Repair / replace and code the module per OEM procedure.', 'صلّح أو غيّر وبرمج الوحدة حسب الشركة.');
  c('brake_sw', 'Brake switch / pedal sensor misadjusted', 'مفتاح الفرامل أو حساس الدواسة مش مضبوط',
    'Check that the brake-light switch changes state in live data when pressing the pedal.', 'تأكد إن مفتاح الفرامل بيتغير في البيانات الحية وأنت بتدوس على الدواسة.',
    'Adjust or replace the switch.', 'اضبط أو غيّر مفتاح الفرامل.');
  c('idle', 'Idle control / dirty throttle body', 'تحكم السلانسيه أو جسم خانق متوسّخ',
    'Check idle rpm vs target; clean the throttle body and run idle relearn.', 'قارن لفات السلانسيه بالمطلوب، ونضّف جسم الخانق واعمل Relearn.',
    'Clean / replace the idle valve or throttle body.', 'نضّف أو غيّر صمام السلانسيه أو جسم الخانق.');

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
  d('P0128', 2, ['engine'], 'generic', 'Coolant thermostat below regulating temperature', 'الترموستات: حرارة المحرك أقل من المنظم', 'Coolant does not reach regulating temperature in the expected time.', 'المياه لا تصل لحرارة التنظيم في الوقت المتوقع.', [['thermo', 60], ['ect', 25], ['coolant', 10], ['fan', 5]]);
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
  d('P0700', 2, ['tcm'], 'generic', 'Transmission control system malfunction', 'عطل في نظام التحكم بناقل الحركة', 'The TCM has stored its own code(s): read the transmission module for details.', 'وحدة ناقل الحركة سجلت أكواد خاصة بها: اقرأ وحدة ناقل الحركة للتفاصيل.', [['shift_sol', 30], ['atf', 25], ['wiring', 25], ['vss', 20]]);
  d('P0715', 3, ['tcm'], 'generic', 'Input / turbine speed sensor circuit', 'دائرة حساس سرعة الدخول / التوربين', 'Transmission input speed signal missing.', 'إشارة سرعة دخول ناقل الحركة غائبة.', [['vss', 50], ['wiring', 35], ['atf', 15]]);
  d('P0730', 3, ['tcm'], 'generic', 'Incorrect gear ratio', 'نسبة التروس غير صحيحة', 'Output/input speed ratio does not match the selected gear.', 'نسبة السرعات لا تتطابق مع الغيار المختار.', [['atf', 35], ['shift_sol', 30], ['tcc', 15], ['compression', 5]]);
  d('P0741', 3, ['tcm'], 'generic', 'Torque converter clutch circuit performance / stuck off', 'أداء قابض محول العزم (عالق مفصول)', 'The converter clutch does not lock when commanded: rpm stays high at cruise.', 'القابض لا يمسك عند الطلب: تبقى الدورات عالية في الرحلة.', [['tcc', 40], ['atf', 35], ['shift_sol', 20]]);
  d('P0750', 3, ['tcm'], 'generic', 'Shift solenoid A malfunction', 'عطل سولينويد التعشيق A', 'Solenoid A circuit or function fault.', 'عطل في دائرة أو عمل سولينويد A.', [['shift_sol', 55], ['wiring', 25], ['atf', 20]]);
  d('P0A7F', 3, ['ev'], 'generic', 'Hybrid / EV battery pack deterioration', 'تدهور حزمة بطارية الهايبرد / الكهربائيةء', 'Battery capacity is below the manufacturer threshold.', 'سعة البطارية أقل من حد الشركة.', [['hv_cells', 70], ['hv_cool', 20], ['wiring', 10]]);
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
  d('U0101', 3, ['network', 'tcm'], 'generic', 'Lost communication with TCM', 'فقد الاتصال مع وحدة ناقل الحركة', 'Other modules cannot talk to the transmission computer.', 'الوحدات الأخرى لا تستطيع الاتصال بكمبيوتر ناقل الحركة.', [['mod_pwr', 40], ['can', 40], ['ecu', 20]]);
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
    /* a maker code we know exists for a maker we cover, but whose meaning we have not verified:
       that is different information from "we know nothing", and the customer is told which one it is */
    const fam = SAD.mfrKnown ? SAD.mfrKnown(code) : null;
    if (fam && SAD.MFR && SAD.MFR.families[fam]) {
      const F = SAD.MFR.families[fam];
      const L = F.label;
      return { code, sev: 2, systems: [f[0]], scope: 'mfr-known', knownOnly: true, mfr: L, src: F.src,
        en: 'Maker-specific code for ' + L + ': meaning not in the library',
        ar: 'كود خاص بـ' + (F.labelAr || L) + ': معناه مش في المكتبة',
        desc: {
          en: 'This code is used on ' + L + ' cars, but the app has no verified meaning for it. Ask the dealer, or a workshop with the maker tool. Nothing is guessed here.',
          ar: 'الكود ده مستخدم في عربيات ' + (F.labelAr || L) + '، بس التطبيق مالوش معنى متحقق منه ليه. اسأل التوكيل، أو ورشة عندها أداة الشركة. مفيش تخمين هنا.'
        }, causes: [] };
    }
    return { code, sev: 2, systems: [f[0]], scope: 'unknown', unknown: true, mfr: null,
      en: f[1] + ' code not in the local database' + (mfr ? ', and it is a code the car maker defines' : ''),
      ar: 'كود ' + f[2] + ' غير موجود في قاعدة البيانات المحلية' + (mfr ? '، وهو كود بتعرّفه الشركة المصنعة' : ''),
      desc: { en: 'This code was read from the vehicle but is not described in this app. Look it up in the maker documentation. Nothing is guessed here.', ar: 'الكود قُرئ من العربية لكنه غير مشروح في التطبيق. ارجع لبيانات الشركة المصنعة. لا يوجد تخمين هنا.' }, causes: [] };
  };
})();
