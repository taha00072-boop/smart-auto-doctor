/* Cylinder-specific decoding: misfire P0300-P0312, injector circuit P0201-P0212, O2 sensor P0130-P0167, fuel trim by bank. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc;
  SAD.cyl = {};
  const ORD = { 1: 'الأولى', 2: 'التانية', 3: 'التالتة', 4: 'الرابعة', 5: 'الخامسة', 6: 'السادسة', 7: 'السابعة', 8: 'التامنة', 9: 'التاسعة', 10: 'العاشرة', 11: 'الحادية عشرة', 12: 'الثانية عشرة' };
  const cylName = (n) => T('Cylinder ' + n, 'الأسطوانة ' + ORD[n]);
  SAD.cyl.decode = function (code) {
    const m = /^P0(\d{3})$/.exec(String(code || '').toUpperCase()); if (!m) return null; const n = +m[1];
    if (n === 300) return { kind: 'misfire', cyl: 0 };
    if (n >= 301 && n <= 312) return { kind: 'misfire', cyl: n - 300 };
    if (n >= 201 && n <= 212) return { kind: 'injector', cyl: n - 200 };
    if (n >= 130 && n <= 167) {
      let bank, rel;
      if (n >= 130 && n <= 147) { bank = 1; rel = n - 130; } else if (n >= 150 && n <= 167) { bank = 2; rel = n - 150; } else return null;
      const sensor = Math.floor(rel / 6) + 1; const kind = rel % 6;
      const what = ['circuit', 'low voltage', 'high voltage', 'slow response', 'no activity', 'heater circuit'][kind];
      return { kind: 'o2', bank, sensor, front: sensor === 1, what, heater: kind === 5 };
    }
    if (n === 171 || n === 172) return { kind: 'trim', bank: 1, lean: n === 171 };
    if (n === 174 || n === 175) return { kind: 'trim', bank: 2, lean: n === 174 };
    return null;
  };
  const WHAT_AR = { circuit: 'دائرة الحساس', 'low voltage': 'جهد واطي', 'high voltage': 'جهد عالي', 'slow response': 'استجابة بطيئة', 'no activity': 'مفيش نشاط', 'heater circuit': 'دائرة السخان' };
  const cost = (t) => `<span class="chip cost c${t}">${['', T('no cost', 'من غير فلوس'), T('low cost', 'تكلفة قليلة'), T('medium', 'تكلفة متوسطة'), T('high', 'تكلفة عالية')][t]}</span>`;
  const step = (en, ar, tier) => `<li>${cost(tier)} ${esc(T(en, ar))}</li>`;
  SAD.cylCard = function (code) {
    const d = SAD.cyl.decode(code); if (!d) return '';
    const honest = `<p class="muted small">${T('The code names the cylinder the ECU measured. It does not say which part is bad: the steps are ordered cheapest first so you spend least before you know.', 'الكود بيسمّي الأسطوانة اللي الكمبيوتر قاسها. مش بيقول أنهي قطعة بايظة: الخطوات مترتبة من الأرخص عشان تصرف أقل قبل ما تتأكد.')} ${T('Cylinder numbering differs by maker: check the position in your manual.', 'ترقيم الأسطوانات بيختلف من شركة لشركة: راجع مكانها في كتيب العربية.')}</p>`;
    if (d.kind === 'misfire') {
      if (!d.cyl) return `<div class="cylc"><h4>${T('Misfire without a single cylinder', 'ميسفاير من غير أسطوانة محددة')}</h4><p>${T('The misfire moves between cylinders or hits several. Look for something shared before replacing any single part: air leaks, fuel pressure, a weak battery or bad earth, one bad coil pack feeding several cylinders.', 'الميسفاير بيتنقل بين الأسطوانات أو في أكتر من واحدة. دوّر على حاجة مشتركة قبل ما تبدّل أي قطعة لوحدها: تسريب هواء، ضغط بنزين، بطارية ضعيفة أو أرضي سيء، أو مجموعة كويلات واحدة بتغذي كذا أسطوانة.')}</p></div>`;
      const n = d.cyl;
      return `<div class="cylc"><h4>${cylName(n)} · ${T('misfire', 'ميسفاير')}</h4><ol class="steps">
        ${step('Swap the coil of this cylinder with a neighbour, clear, drive. If the code follows the coil, the coil is the cause.', 'بدّل كويل الأسطوانة دي مع كويل جارتها، امسح الكود وسوق. لو الكود راح مع الكويل، يبقى الكويل هو السبب.', 1)}
        ${step('Pull the plug of this cylinder: wet, oily, white or worn electrode tells the story. Replace the set if worn.', 'اسحب بوجيه الأسطوانة دي: الإلكترود الغرقان أو المزيّت أو الأبيض أو المتآكل بيحكي الحكاية. بدّل الطقم لو متآكل.', 2)}
        ${step('Replace the coil of this cylinder if the swap proved it.', 'بدّل كويل الأسطوانة لو التبديل أثبت إنه السبب.', 3)}
        ${step('Test or clean the injector of this cylinder (resistance, spray pattern); replace if it fails.', 'اختبر أو نضّف بخاخ الأسطوانة دي (المقاومة ونمط الرش)، وبدّله لو فشل.', 3)}
        ${step('Compression or leak-down test on this cylinder if the plug, coil and injector are fine.', 'اختبار ضغط أو تسريب على الأسطوانة دي لو البوجيه والكويل والبخاخ سليمين.', 4)}</ol>${honest}</div>`;
    }
    if (d.kind === 'injector') {
      const n = d.cyl;
      return `<div class="cylc"><h4>${cylName(n)} · ${T('injector circuit', 'دائرة البخاخ')}</h4><ol class="steps">
        ${step('Check the injector plug on this cylinder: loose, corroded or burnt pins.', 'افحص فيشة البخاخ عند الأسطوانة دي: أطراف مرتخية أو عليها صدا أو محروقة.', 1)}
        ${step('Measure the injector resistance with the plug off and compare with the manual.', 'قيس مقاومة البخاخ والفيشة مفصولة وقارنها بالكتيب.', 2)}
        ${step('Check the wire to the computer for a break or a short to ground.', 'افحص السلك لحد الكمبيوتر: قطع أو قصر على الأرضي.', 2)}
        ${step('Replace the injector only if its resistance is out of range.', 'بدّل البخاخ بس لو المقاومة خارج المدى.', 3)}</ol>${honest}</div>`;
    }
    if (d.kind === 'o2') {
      const where = T('Bank ' + d.bank + ' sensor ' + d.sensor, 'بنك ' + d.bank + ' حساس ' + d.sensor) + ' · ' + (d.front ? T('before the catalyst', 'قبل الكاتاليزر') : T('after the catalyst', 'بعد الكاتاليزر'));
      return `<div class="cylc"><h4>${where}</h4><p>${T('Problem type: ' + d.what, 'نوع المشكلة: ' + WHAT_AR[d.what])}</p><ol class="steps">
        ${step('Check the sensor plug and wire for heat damage, oil or a rubbed cable.', 'افحص فيشة وسلك الحساس: حرارة أو زيت أو سلك محتك.', 1)}
        ${step('Look for exhaust leaks before the sensor: they feed false air and mislead it.', 'دوّر على تسريب عادم قبل الحساس: بيدخل هوا غلط ويضلل الحساس.', 1)}
        ${d.heater ? step('Measure the heater resistance and the fuse, compare with the manual.', 'قيس مقاومة السخان والفيوز وقارن بالكتيب.', 2) : step('Watch this sensor on live data: it should swing between low and high at idle (front sensor).', 'راقب الحساس ده في البيانات الحية: المفروض يتأرجح بين واطي وعالي على السلانسيه (الحساس الأمامي).', 1)}
        ${step('Replace the sensor only after the wiring, the leaks and the heater are cleared.', 'بدّل الحساس بعد ما تتأكد من السلك والتسريب والسخان.', 3)}</ol>${honest}</div>`;
    }
    if (d.kind === 'trim') {
      return `<div class="cylc"><h4>${T('Bank ' + d.bank + (d.lean ? ' · lean mixture' : ' · rich mixture'), 'بنك ' + d.bank + (d.lean ? ' · خليط فقير' : ' · خليط غني'))}</h4><ol class="steps">
        ${d.lean ? step('Look for an air leak after the air meter: hoses, intake gasket, brake booster hose.', 'دوّر على تسريب هوا بعد حساس الهواء: الخراطيم وجوان المانيفولد وخرطوم السيرفو.', 1) : step('Check the air filter and the air meter reading at idle.', 'افحص فلتر الهواء وقراءة حساس الهواء على السلانسيه.', 1)}
        ${step('Compare the long fuel trim of both banks: one bank only points to that side, both banks point to something shared (air meter, fuel pressure).', 'قارن تصحيح الوقود الطويل للبنكين: بنك واحد معناها المشكلة في الجنب ده، والاتنين معناها حاجة مشتركة (حساس الهواء أو ضغط البنزين).', 1)}
        ${d.lean ? step('Test fuel pressure and injector flow on the affected bank.', 'اختبر ضغط البنزين وتدفق البخاخات في البنك المتأثر.', 3) : step('Test injectors for leaking on the affected bank and the purge valve.', 'اختبر البخاخات للتنقيط في البنك المتأثر وصمام التنفيس.', 3)}</ol>${honest}</div>`;
    }
    return '';
  };
})();
