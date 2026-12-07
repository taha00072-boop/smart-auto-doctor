/* Comparison rules. Pure functions over (currentScan, previousScans, vehicle, trips).
   A rule compares two readings the car gave us and reports whether they agree. It never names a
   part as the answer: the most a rule may say is that two numbers do not agree and which test
   would settle it. Every rule can return "insufficient" and does so rather than guess. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const L = (en, ar) => ({ en, ar });
  /* R4 and R9 are written but held: on the simulated car they fired on a healthy engine, and a rule
     that is confident and wrong is worse than no rule. They stay at "insufficient" until they are
     calibrated against a real car's recordings. */
  const CALIBRATED = { R4: false, R9: false };
  const HELD = L('This comparison is not switched on yet. It is being calibrated against real cars, and until then it says nothing rather than guess.', 'المقارنة دي لسه مش شغالة. بنظبطها على عربيات حقيقية، ولحد ما تظبط مش هتقول حاجة أحسن ما تخمّن.');

  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : null);
  const samples = (scan) => (scan && Array.isArray(scan.samples) ? scan.samples.filter((s) => s && s.v) : []);
  const pick = (arr, id) => arr.map((s) => ({ t: s.t, rpm: num(s.v['0C']), v: num(s.v[id]), speed: num(s.v['0D']), ect: num(s.v['05']), run: num(s.v['1F']) })).filter((x) => x.v != null);
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);

  function base(id, title, why, test, fp) {
    return { id, title, status: 'insufficient', evidence: [], confidence: 'low', test, whyMatters: why, falsePositiveNote: fp };
  }
  function insufficient(rule, reason) { rule.status = 'insufficient'; rule.reason = reason; return rule; }

  /* R1 - long fuel trim at idle against long fuel trim at a steady ~2500 rpm. */
  function R1(ctx) {
    const rule = base('R1',
      L('Fuel trim at idle against fuel trim at 2500 rpm', 'تصحيح الخليط (trim) على السلانسيه مقابل ٢٥٠٠ لفة'),
      L('If unmetered air is entering after the air measurement, the correction the computer applies changes with engine speed: it is large at idle and smaller as the engine breathes faster.', 'لو فيه هوا بيدخل بعد ما العربية قاست الهوا، الكمبيوتر بيزود بنزين أكتر على السلانسيه وأقل كل ما المحرك يسحب أسرع. الفرق بين الاتنين هو اللي بنشوفه هنا.'),
      L('A smoke test of the intake after the air measurement settles it.', 'اختبار الدخان على مسار السحب بعد مكان قياس الهوا هو اللي يحسمها.'),
      L('A contaminated air-flow sensor and a leak in the exhaust before the oxygen sensor both shift the trim with engine speed in the same direction.', 'حساس الهوا لو متوسّخ، أو تسريب في الشكمان قبل حساس الأكسجين، الاتنين بيحركوا التصحيح مع اللفات في نفس الاتجاه.'));
    const s = samples(ctx.currentScan);
    const lt = pick(s, '07');
    if (lt.length < 6) return insufficient(rule, L('Fewer than six live samples in this scan.', 'القراءات الحية في الفحص ده أقل من ٦.'));
    const idle = lt.filter((x) => x.rpm != null && x.rpm > 400 && x.rpm < 950).map((x) => x.v);
    const fast = lt.filter((x) => x.rpm != null && x.rpm > 2200 && x.rpm < 2800).map((x) => x.v);
    if (idle.length < 3 || fast.length < 3) return insufficient(rule, L('Needs at least three steady samples at idle and three at about 2500 rpm. Rev the engine steadily and scan again.', 'محتاج ٣ قراءات ثابتة والعربية على السلانسيه، و٣ تانيين والدواسة مثبتة على ٢٥٠٠ لفة. ثبّت رجلك على ٢٥٠٠ واعمل الفحص تاني.'));
    const a = avg(idle), b = avg(fast), d = a - b;
    rule.evidence = [{ label: L('Long fuel trim, idle vs 2500 rpm', 'تصحيح الخليط الطويل: على السلانسيه، وعند ٢٥٠٠ لفة'), valueA: r1(a), valueB: r1(b) }];
    if (Math.abs(d) >= 10) { rule.status = 'suspect'; rule.confidence = Math.abs(d) >= 15 ? 'medium' : 'low'; }
    else rule.status = 'ok';
    rule.delta = r1(d);
    return rule;
  }

  /* R2 - the total correction the computer is applying, sustained. */
  function R2(ctx) {
    const rule = base('R2',
      L('Total fuel correction, sustained', 'إجمالي تصحيح الخليط، وهو مستمر'),
      L('A total correction beyond about 25% means the computer is compensating for something it cannot measure, and the engine is running outside the range the manufacturer intended.', 'لما إجمالي التصحيح يعدي ٢٥٪، يبقى الكمبيوتر بيزوّد أو بيقلل بنزين أكتر من المسموح عشان يعوّض حاجة مش شايفها. يعني المحرك شغال بره المدى اللي المصنع ظبطه.'),
      L('Check fuel pressure and look for air entering after the air measurement, in that order.', 'افحص ضغط البنزين الأول، وبعده دوّر على هوا بيدخل بعد مكان قياس الهوا.'),
      L('Fuel quality, ethanol content and very cold weather all push the total correction up without a fault being present.', 'بنزين وحش، أو بنزين فيه نسبة كحول عالية، أو برد قارس: كلهم بيرفعوا التصحيح من غير أي عطل.'));
    const s = samples(ctx.currentScan);
    const st = pick(s, '06'), lt = pick(s, '07');
    if (!st.length || !lt.length) return insufficient(rule, L('The car did not report both short and long fuel trim in this scan.', 'العربية ما بلّغتش عن التصحيح القصير والطويل الاتنين في الفحص ده.'));
    const tot = [];
    st.forEach((x) => { const y = lt.find((z) => z.t === x.t); if (y) tot.push(x.v + y.v); });
    if (tot.length < 8) return insufficient(rule, L('Needs at least eight paired samples.', 'محتاج ٨ قراءات على الأقل الاتنين مع بعض.'));
    const over = tot.filter((v) => Math.abs(v) > 25).length;
    const a = avg(tot);
    rule.evidence = [{ label: L('Total correction, average and worst', 'إجمالي التصحيح: المتوسط، وأسوأ قراءة'), valueA: r1(a), valueB: r1(tot.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0)) }];
    if (over >= Math.ceil(tot.length * 0.6)) { rule.status = 'suspect'; rule.confidence = 'medium'; }
    else if (over > 0) { rule.status = 'watch'; rule.confidence = 'low'; }
    else rule.status = 'ok';
    return rule;
  }

  /* R6 - how fast the coolant warms up. */
  function R6(ctx) {
    const rule = base('R6',
      L('Warm-up rate', 'المحرك بيسخن بسرعة ولا ببطء'),
      L('An engine that takes much longer than usual to reach running temperature is losing heat it should be keeping.', 'المحرك اللي بياخد وقت أطول بكتير عشان يوصل لحرارة التشغيل بيبقى بيفقد حرارة كان المفروض يحتفظ بيها.'),
      L('Compare the temperature rise with the engine idling from cold and watch whether it holds at running temperature afterwards.', 'دوّر العربية وهي باردة وسيبها على السلانسيه، وشوف الحرارة بتطلع قد إيه وبعدين بتثبت ولا لأ.'),
      L('Very cold weather, a short trip and a cold start with the heater on full all slow the rise without a fault.', 'برد قارس، أو مشوار قصير، أو تدوير والدفاية شغالة على الآخر: كلهم بيبطّوا التسخين من غير أي عطل.'));
    const s = samples(ctx.currentScan);
    const ect = pick(s, '05');
    if (ect.length < 8) return insufficient(rule, L('Fewer than eight coolant samples in this scan.', 'قراءات حرارة المياه في الفحص ده أقل من ٨.'));
    const start = ect[0], max = Math.max(...ect.map((x) => x.v));
    const windowS = (ect[ect.length - 1].t - ect[0].t) / 1000;
    const firstWarm = ect.find((x) => x.v >= 70);
    rule.evidence = [{ label: L('Coolant, start vs highest in the window', 'حرارة المياه أول ما بدأنا وآخر أعلى قراءة'), valueA: r1(start.v), valueB: r1(max) }];
    if (windowS < 300) return insufficient(rule, L('The window is shorter than five minutes; warm-up cannot be judged yet.', 'مدة القياس أقل من ٥ دقايق؛ لسه مينفعش نحكم على التسخين.'));
    if (firstWarm && (firstWarm.t - start.t) / 1000 <= 300) rule.status = 'ok';
    else if (max >= 70) { rule.status = 'ok'; }
    else { rule.status = 'suspect'; rule.confidence = max < 60 ? 'medium' : 'low'; }
    rule.windowS = Math.round(windowS);
    return rule;
  }

  /* R10 - fuel the sender says left the tank, against fuel the engine calculated it burned. */
  function R10(ctx) {
    const rule = base('R10',
      L('Fuel level against calculated consumption', 'مستوى البنزين في التانك مقابل اللي المحرك حسبه'),
      L('The tank sender and the engine\u2019s own fuel calculation describe the same fuel twice. When they stop agreeing, one of them is wrong, and the size of the disagreement says which.', 'عوّام التانك وحساب المحرك بيوصفوا نفس البنزين مرتين. لما يختلفوا، واحد فيهم غلط، وحجم الفرق بينهم هو اللي يقول مين.'),
      L('Fill the tank to the same point twice and compare the litres added with the litres the app calculated.', 'فوّل العربية لنفس النقطة مرتين، وقارن اللترات اللي دخلت باللترات اللي التطبيق حسبها.'),
      L('The tank is not a straight-sided box, fuel moves under braking and cornering, a car parked on a slope reads wrong, and some cars report the level from the instrument cluster rather than the tank.', 'التانك مش صندوق مستقيم، والبنزين بيتحرك مع الفرملة والملفات، والعربية على منحدر بتقرأ غلط، وبعض العربيات بتاخد القراءة من التابلوه مش من التانك.'));
    const v = ctx.vehicle || {};
    const tank = num(v.tankL);
    const trips = (ctx.trips || []).slice().sort((a, b) => a.ts - b.ts);
    if (!tank || tank <= 0) return insufficient(rule, L('Enter the tank size for this car once, in litres.', 'اكتب سعة التانك للعربية دي مرة واحدة، باللتر.'));
    if (trips.length < 2) return insufficient(rule, L('Needs at least two recorded trips with fuel level.', 'محتاج مشوارين مسجلين على الأقل ومعاهم قراءة مستوى البنزين.'));
    const withLevel = trips.filter((t) => t.fuelLevelStart != null && t.fuelLevelEnd != null);
    if (withLevel.length < 2) return insufficient(rule, L('The recorded trips do not carry a fuel-level reading at both ends.', 'المشاوير المسجلة مش معاها قراءة مستوى البنزين في أولها وآخرها.'));
    const last = withLevel[withLevel.length - 1];
    const litresBurned = last.fuel || 0;
    const litresFromSender = ((last.fuelLevelStart - last.fuelLevelEnd) / 100) * tank;
    if (litresBurned <= 0.2) return insufficient(rule, L('Too little fuel was burned in the last trip to compare.', 'البنزين اللي اتحرق في آخر مشوار قليل أوي على المقارنة.'));
    const diffPct = ((litresFromSender - litresBurned) / litresBurned) * 100;
    rule.evidence = [{ label: L('Litres burned against litres the sender says left', 'لترات المحرك حسبها، مقابل اللي العوّام قال إنها خرجت'), valueA: r1(litresBurned), valueB: r1(litresFromSender) }];
    if (Math.abs(diffPct) >= 15) { rule.status = 'suspect'; rule.confidence = 'low'; }
    else if (Math.abs(diffPct) >= 10) rule.status = 'watch';
    else rule.status = 'ok';
    rule.deltaPct = r1(diffPct);
    return rule;
  }


  /* --- guards shared by several rules: a rule that cannot tell says so --- */
  function has(scan, id) { return !!(scan && scan.stats && scan.stats[id] && scan.stats[id].n > 0); }
  function widebandLikely(scan) {
    /* a commanded-lambda PID means the car is telling us about a wideband strategy; a narrowband
       sensor swings between roughly 0.1 and 0.9 V and a wideband output does not */
    if (has(scan, '44')) return true;
    const st = scan && scan.stats && scan.stats['14'];
    if (st && st.max - st.min < 0.25 && st.avg > 0.2 && st.avg < 0.8) return true;
    return false;
  }
  const GUARD = {
    wideband: L('This car reports a wideband oxygen sensor. The switching-rate and two-sensor comparisons only mean something on a narrowband sensor, so this rule does not fire here.', 'العربية دي بتبلّغ عن حساس أكسجين عريض المدى. مقارنة سرعة التبديل ومقارنة الحساسين معناها بيبان على الحساس الضيق بس، فالقاعدة دي مش بتشتغل هنا.'),
    cvt: L('The engine speed and road speed do not hold a fixed ratio on this car, which is normal for a continuously variable transmission or a slipping converter. The comparison cannot be judged, so it does not fire.', 'سرعة المحرك وسرعة العربية مش بيمشوا بنسبة ثابتة على العربية دي، وده طبيعي في فتيس CVT أو كونفرتر بيفلت. مش ممكن نحكم على المقارنة دي، فمش بتشتغل.'),
    smartCharge: L('The charging voltage stays in a range a smart charging system holds on purpose. Without knowing the car\u2019s charging strategy this cannot be called a fault.', 'جهد الشحن ثابت في المدى اللي أنظمة الشحن الذكية بتحافظ عليه بقصد. من غير معرفة استراتيجية شحن العربية، مش ممكن نسميه عطل.')
  };

  /* R3 - how fast the upstream sensor switches. Narrowband only. */
  function R3(ctx) {
    const rule = base('R3', L('Upstream sensor switching rate', 'سرعة قلب حساس الأكسجين الأمامي'),
      L('A narrowband sensor should cross its middle voltage many times a second at a steady cruise. A slow sensor makes the computer correct late.', 'الحساس العادي (narrowband) المفروض جهدُه يقلب فوق وتحت نص القيمة مرات كتير في الثانية على سرعة ثابتة. لو بقى بطيء، الكمبيوتر بيصحح متأخر.'),
      L('Hold a steady 2500 rpm and count the crossings in the live chart.', 'ثبّت على ٢٥٠٠ لفة وعدّ بنفسك كام مرة الحساس بيقلب في الرسم.'),
      L('A sensor that has been contaminated, or one that is simply old, slows down gradually and does not set a code.', 'الحساس المتوسّخ أو القديم بيبطأ شوية بشوية، وما بيعملش كود.'));
    const scan = ctx.currentScan; const s = samples(scan);
    const o2 = pick(s, '14');
    if (!o2.length) return insufficient(rule, L('The car did not report the upstream sensor in this scan.', 'العربية ما بلّغتش عن الحساس الأمامي في الفحص ده.'));
    if (widebandLikely(scan)) { rule.reason = GUARD.wideband; rule.status = 'insufficient'; return rule; }
    const windowS = (o2[o2.length - 1].t - o2[0].t) / 1000;
    if (windowS < 8) return insufficient(rule, L('The window is shorter than eight seconds.', 'مدة القياس أقل من ٨ ثواني.'));
    const mid = 0.45; let crossings = 0;
    for (let i = 1; i < o2.length; i++) if ((o2[i - 1].v - mid) * (o2[i].v - mid) < 0) crossings++;
    const perSec = crossings / windowS;
    rule.evidence = [
      { label: L('How many times the sensor crosses its middle voltage, per second', 'كام مرة الحساس بيقلب في الثانية'), valueA: r1(perSec), valueB: null },
      { label: L('Length of the window it was counted over, in seconds', 'مدة القياس اللي اتحسبت عليها، بالثواني'), valueA: Math.round(windowS), valueB: null }
    ];
    rule.status = perSec >= 1 ? 'ok' : perSec >= 0.4 ? 'watch' : 'suspect';
    rule.confidence = perSec < 0.4 ? 'low' : 'low';
    return rule;
  }

  /* R4 - downstream against upstream. Narrowband only. */
  function R4(ctx) {
    const rule = base('R4', L('Downstream sensor against upstream', 'حساس الأكسجين اللي بعد الكاتاليزر مقابل اللي قبله'),
      L('The sensor after the catalyst should move far less than the one before it. When both move the same way, the catalyst is not storing oxygen the way it should.', 'الحساس اللي بعد الكاتاليزر المفروض يتحرك أقل بكتير من اللي قبله. لو الاتنين بيتحركوا بنفس الشكل، يبقى الكاتاليزر مش بيخزن الأكسجين زي ما المفروض.'),
      L('Compare the two traces on the live chart at a steady 2500 rpm.', 'قارن الخطين على الرسم والمحرك مثبت على ٢٥٠٠ لفة.'),
      L('A tired catalyst, an exhaust leak before the rear sensor and a rear sensor that has drifted all look like this.', 'كاتاليزر تعبان، أو تسريب في الشكمان قبل الحساس الخلفي، أو حساس خلفي اتزحزح: كلهم بيبانوا كده.'));
    if (!CALIBRATED.R4) { rule.reason = HELD; return rule; }
    const scan = ctx.currentScan; const s = samples(scan);
    const up = pick(s, '14'), down = pick(s, '15');
    if (up.length < 8 || down.length < 8) return insufficient(rule, L('The car did not report both oxygen sensors with enough samples.', 'العربية ما بلّغتش عن الحساسين الاتنين بقراءات كفاية.'));
    if (widebandLikely(scan)) { rule.reason = GUARD.wideband; rule.status = 'insufficient'; return rule; }
    const spread = (a) => Math.max(...a.map((x) => x.v)) - Math.min(...a.map((x) => x.v));
    const su = spread(up), sd = spread(down);
    rule.evidence = [{ label: L('Swing of the upstream against the downstream sensor', 'الحساس الأمامي بيتحرك قد إيه مقابل الخلفي'), valueA: r1(su), valueB: r1(sd) }];
    if (su < 0.25) return insufficient(rule, L('The upstream sensor did not move enough in this window to compare.', 'الحساس الأمامي ما اتحركش كفاية في المدة دي عشان نقارن.'));
    const ratio = sd / su;
    rule.status = ratio > 0.7 ? 'suspect' : ratio > 0.45 ? 'watch' : 'ok';
    rule.confidence = 'low';
    return rule;
  }

  /* R5 - the three temperatures at a cold start should agree. */
  function R5(ctx) {
    const rule = base('R5', L('Cold-soak agreement', 'العربية باتت باردة: درجات الحرارة المفروض تبقى زي بعض'),
      L('After a night standing, the engine, the intake air and the outside air are all at the same temperature. A reading that is far off says that sensor is not telling the truth.', 'بعد ما العربية تبيت واقفة، الموتور وهوا السحب والجو برة كلهم على نفس الحرارة. أي قراءة بعيدة عنهم معناها إن الحساس ده مش بيقول الحقيقة.'),
      L('Leave the car standing overnight and read all three before starting it.', 'سيب العربية واقفة ليلة كاملة، واقرأ التلاتة قبل ما تدوّر.'),
      L('A warm engine bay, sun on one side of the car and a sensor mounted where it soaks heat all break the assumption.', 'لو الكبوت لسه سخن، أو الشمس ضاربة على ناحية واحدة، أو الحساس مركّب في مكان بياخد حرارة: الافتراض ده مابيبقاش صح.'));
    const scan = ctx.currentScan; const st = (scan && scan.stats) || {};
    const ect = st['05'] && st['05'].avg, iat = st['0F'] && st['0F'].avg, amb = st['46'] && st['46'].avg;
    if (ect == null || (iat == null && amb == null)) return insufficient(rule, L('The car does not report enough temperatures for this comparison.', 'العربية ما بتبلّغش عن درجات حرارة كفاية للمقارنة دي.'));
    const others = [iat, amb].filter((x) => x != null);
    const ref = avg(others);
    if (ect > 45) return insufficient(rule, L('The engine was already warm, so this is not a cold start.', 'المحرك كان سخن أصلاً، فده مش بدء بارد.'));
    rule.evidence = [{ label: L('Coolant against the air temperatures', 'حرارة مياه التبريد مقابل حرارة الجو'), valueA: r1(ect), valueB: r1(ref) }];
    const d = Math.abs(ect - ref);
    rule.status = d <= 5 ? 'ok' : d <= 10 ? 'watch' : 'suspect';
    rule.confidence = 'low';
    return rule;
  }

  /* R7 - what the computer asked for against what it got. Wideband only. */
  function R7(ctx) {
    const rule = base('R7', L('Commanded mixture against measured', 'الخليط اللي الكمبيوتر طالبه مقابل اللي الحساس شايفه'),
      L('On a wideband car the computer states the mixture it wants and the sensor states the mixture it sees. A steady gap between them means the correction has run out of range.', 'في العربية اللي فيها حساس عريض المدى (wideband)، الكمبيوتر بيقول عايز خليط قد إيه، والحساس بيقول شايف قد إيه. لو فيه فرق ثابت بينهم، يبقى التصحيح خلص مداه.'),
      L('Compare the commanded value with the measured value at idle and at 2500 rpm.', 'قارن الرقمين على السلانسيه، وتاني على ٢٥٠٠ لفة.'),
      L('A sensor that has aged, a small air leak and a fuel pressure that sags all open the same gap.', 'حساس قدم، أو تسريب هوا صغير، أو ضغط بنزين ضعيف: كلهم بيفتحوا نفس الفرق.'));
    const scan = ctx.currentScan; const s = samples(scan);
    const cmd = pick(s, '44');
    if (!cmd.length) return insufficient(rule, L('The car does not report a commanded mixture.', 'العربية ما بتبلّغش عن الخليط اللي الكمبيوتر طالبه.'));
    if (!has(scan, '24') && !has(scan, '2B') && !has(scan, '34')) return insufficient(rule, L('The car reports what it commanded but not what it measured, so there is nothing to compare.', 'العربية بتقول عايزة خليط قد إيه، بس مش بتقول شايفة قد إيه، فمفيش حاجة نقارنها.'));
    return insufficient(rule, L('Measured mixture is read from a wideband sensor PID this build does not decode yet.', 'الخليط المقاس بيتقرأ من PID بتاع الحساس العريض، والنسخة دي لسه ما بتفكّوش.'));
  }

  /* R8 - charging voltage against what the engine is doing. */
  function R8(ctx) {
    const rule = base('R8', L('Charging voltage against engine state', 'جهد الشحن والمحرك داير'),
      L('With the engine running the charging system should hold a voltage above the battery\u2019s own resting voltage. Below that, the battery is supplying what the car is using.', 'والمحرك داير، الدينامو المفروض يخلي الجهد أعلى من جهد البطارية وهي واقفة. لو نزل تحت كده، يبقى البطارية هي اللي بتغذي العربية.'),
      L('Read the voltage at idle and again at 2000 rpm with the lights and the air conditioning on.', 'اقرأ الجهد على السلانسيه، وتاني على ٢٠٠٠ لفة والنور والتكييف شغالين.'),
      L('Some cars hold the voltage down on purpose to save fuel, and a battery that is nearly full also pulls the voltage down.', 'بعض العربيات بتنزّل الجهد بقصد عشان توفر بنزين، والبطارية اللي شبه مليانة كمان بتنزّله.'));
    const scan = ctx.currentScan; const st = (scan && scan.stats) || {};
    const v = st['42'] && st['42'].avg, rpm = st['0C'] && st['0C'].avg;
    if (v == null) return insufficient(rule, L('The car does not report module voltage.', 'العربية ما بتبلّغش عن جهد الكهربا.'));
    if (rpm == null) return insufficient(rule, L('The engine speed was not read, so the state is unknown.', 'لفات المحرك ما اتقريتش، فمش عارفين المحرك داير ولا واقف.'));
    rule.evidence = [{ label: L('Voltage, and the engine speed it was read at', 'الجهد بالڤولت، ولفات المحرك وقت القراءة'), valueA: r1(v), valueB: Math.round(rpm) }];
    if (rpm < 400) { rule.status = v >= 11.9 ? 'ok' : 'watch'; rule.confidence = 'low'; return rule; }
    if (v >= 13.4) { rule.status = 'ok'; return rule; }
    if (v >= 12.9) { rule.status = 'watch'; rule.confidence = 'low'; return rule; }
    if (v >= 12.2 && has(scan, '5B')) { rule.reason = GUARD.smartCharge; rule.status = 'insufficient'; return rule; }
    rule.status = 'suspect'; rule.confidence = 'medium';
    return rule;
  }

  /* R9 - idle quality. */
  function R9(ctx) {
    const rule = base('R9', L('Idle quality', 'ثبات السلانسيه'),
      L('A healthy engine holds a steady idle. A rhythm in the engine speed at idle is the shape a misfire makes before it sets a code.', 'المحرك السليم بيثبت على السلانسيه. لو اللفات بتطلع وتنزل بإيقاع والعربية واقفة، ده شكل الميسفاير قبل ما يعمل كود.'),
      L('Watch the engine speed on the live chart for a minute at idle with everything switched off.', 'راقب لفات المحرك على الرسم دقيقة كاملة على السلانسيه وكل حاجة مقفولة.'),
      L('A cold engine, the air conditioning cutting in and out, and a fan starting all make the idle move without a fault.', 'محرك لسه بارد، أو التكييف بيفصل ويوصل، أو المروحة قامت: كلهم بيحركوا السلانسيه من غير عطل.'));
    if (!CALIBRATED.R9) { rule.reason = HELD; return rule; }
    const scan = ctx.currentScan; const s = samples(scan);
    const idle = pick(s, '0C').filter((x) => x.speed != null && x.speed < 2 && x.rpm != null && x.rpm > 400);
    if (idle.length < 10) return insufficient(rule, L('Needs ten samples at a standstill with the engine running.', 'محتاج ١٠ قراءات والعربية واقفة والمحرك داير.'));
    const rpms = idle.map((x) => x.rpm);
    const spread = Math.max(...rpms) - Math.min(...rpms);
    rule.evidence = [{ label: L('Idle speed, lowest against highest', 'أقل لفات وأعلى لفات على السلانسيه'), valueA: Math.round(Math.min(...rpms)), valueB: Math.round(Math.max(...rpms)) }];
    rule.status = spread <= 60 ? 'ok' : spread <= 150 ? 'watch' : 'suspect';
    rule.confidence = spread > 150 ? 'medium' : 'low';
    rule.spread = Math.round(spread);
    return rule;
  }

  /* R11 - road speed against engine speed. */
  function R11(ctx) {
    const rule = base('R11', L('Road speed against engine speed', 'سرعة العربية مقابل لفات المحرك'),
      L('In a fixed gear the two rise and fall together. If the engine speed climbs while the road speed does not, something between them is not holding.', 'في غيار ثابت، الاتنين بيطلعوا وينزلوا مع بعض. لو اللفات طلعت وسرعة العربية ما طلعتش، يبقى فيه حاجة بينهم مش ماسكة.'),
      L('Hold a steady speed on a flat road in one gear and compare the two on the chart.', 'امشي على سرعة ثابتة على طريق مستوي وفي غيار واحد، وقارن الاتنين على الرسم.'),
      L('A continuously variable transmission and a converter that has not locked change the ratio on purpose, and a wheel-speed signal that is wrong moves it too.', 'فتيس CVT والكونفرتر قبل ما يقفل بيغيّروا النسبة بقصد، وإشارة سرعة عجلة غلط بتحركها كمان.'));
    const scan = ctx.currentScan; const s = samples(scan);
    const pts = s.map((x) => ({ rpm: num(x.v['0C']), spd: num(x.v['0D']) })).filter((x) => x.rpm > 900 && x.spd > 25);
    if (pts.length < 10) return insufficient(rule, L('Needs ten samples at speed above 25 km/h.', 'محتاج ١٠ قراءات والعربية ماشية أسرع من ٢٥ كم/س.'));
    const ratios = pts.map((x) => x.rpm / x.spd);
    const rAvg = avg(ratios);
    const dev = ratios.map((r) => Math.abs(r - rAvg) / rAvg);
    const worst = Math.max(...dev);
    rule.evidence = [{ label: L('Engine speed per km/h, steady against the worst moment', 'لفات لكل كم/س: النسبة الثابتة، وأسوأ لحظة'), valueA: r1(rAvg), valueB: r1(worst * 100) }];
    if (worst > 0.35) { rule.reason = GUARD.cvt; rule.status = 'insufficient'; return rule; }
    rule.status = worst <= 0.12 ? 'ok' : 'watch';
    rule.confidence = 'low';
    return rule;
  }

  /* R12 - manifold pressure against barometric pressure before the engine starts. */
  function R12(ctx) {
    const rule = base('R12', L('Manifold pressure against outside pressure at key-on', 'ضغط المانيفولد مقابل ضغط الجو والكونتاكت مفتوح'),
      L('Before the engine starts, the manifold is at the same pressure as the air outside. A reading that does not match says one of the two is offset.', 'قبل ما المحرك يدور، المانيفولد على نفس ضغط الهوا اللي برة. لو القراءة مش مطابقة، يبقى واحد من الاتنين مزحزح.'),
      L('Switch the ignition on without starting the engine and read both.', 'افتح الكونتاكت من غير ما تدوّر، واقرأ الاتنين.'),
      L('A car at high altitude, a sensor that was fitted without being zeroed and a manifold pressure read after the engine has started all read differently.', 'العربية على ارتفاع عالي، أو حساس اتركب من غير ما يتصفّر، أو قراءة اتعملت بعد ما المحرك دار: كلهم بيقروا بشكل مختلف.'));
    const scan = ctx.currentScan; const st = (scan && scan.stats) || {};
    const map = st['0B'] && st['0B'].avg, baro = st['33'] && st['33'].avg, rpm = st['0C'] && st['0C'].avg;
    if (map == null || baro == null) return insufficient(rule, L('The car does not report both pressures.', 'العربية ما بتبلّغش عن الضغطين.'));
    if (rpm != null && rpm > 300) return insufficient(rule, L('This comparison needs the key on and the engine off. Switch the ignition on without starting the engine, then scan again.', 'المقارنة دي محتاجة الكونتاكت مفتوح والمحرك واقف. افتح الكونتاكت من غير ما تدوّر، واعمل الفحص تاني.'));
    rule.evidence = [{ label: L('Manifold against outside pressure', 'ضغط المانيفولد مقابل ضغط الجو'), valueA: r1(map), valueB: r1(baro) }];
    const d = Math.abs(map - baro);
    rule.status = d <= 4 ? 'ok' : d <= 8 ? 'watch' : 'suspect';
    rule.confidence = 'low';
    return rule;
  }

  SAD.diagRules = {
    all: [R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11, R12],
    run(ctx) { return this.all.map((f) => { try { return f(ctx); } catch (e) { console.warn('rule', e); return null; } }).filter(Boolean); }
  };
})();
