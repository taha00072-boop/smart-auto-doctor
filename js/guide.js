/* Guided layer, works with no internet: a handful of questions in the driver's
   own words, then what the answers point at, where the story and the car's own
   readings disagree, and a short list of questions to take to the workshop.
   Everything here is labelled as guidance, never as a diagnosis, and nothing
   leaves the phone. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  if (!SAD.db.guide) SAD.db.guide = {};

  const QS = [
    { id: 'cold', en: 'It starts first time from cold?', ar: 'بتدور عادي من أول مرة وهي باردة؟' },
    { id: 'shake', en: 'It cuts out or shakes while driving?', ar: 'لما تسوق، بتحس إنها بتقطع أو بترعش؟' },
    { id: 'hot', en: 'The temperature gauge goes past the middle?', ar: 'مؤشر الحرارة بيطلع فوق النص؟' },
    { id: 'smell', en: 'You smell fuel or see smoke?', ar: 'في ريحة بنزين أو خروج دخان؟' },
    { id: 'lamp', en: 'The engine light is on, or comes on and off?', ar: 'لمبة المحرك مولعة أو بتنور وتطفي؟' }
  ];

  const valText = (x) => (x == null ? '-' : (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1)));

  function readings() {
    const g = (id) => (SAD.live.last[id] != null ? SAD.live.last[id] : null);
    const codes = SAD.allDtcs().map((d) => ({ code: d.code, status: d.status }));
    return { codes, ect: g('05'), ltft: g('07'), stft: g('06'), batt: g('42'), rpm: g('0C') };
  }

  /* where the driver's story and the car's own readings do not agree */
  function contradictions(a, r) {
    const out = [];
    if (a.hot === 'yes' && r.ect != null && r.ect < 100) out.push(T('You say it runs hot, but the coolant temperature the car reported is ' + valText(r.ect) + ' °C, which is inside its normal range. Either it was not hot at that moment, or the gauge is not reading water temperature.', 'بتقول بتسخن، بس حرارة مياه التبريد اللي العربية قالتها ' + valText(r.ect) + ' °م، ودي في مداها الطبيعي. يا إما مكانتش سخنة في اللحظة دي، يا إما المؤشر مش بيقرا حرارة المياه.'));
    if (a.hot === 'no' && r.ect != null && r.ect > 105) out.push(T('You say it does not run hot, but the coolant temperature is ' + valText(r.ect) + ' °C. That is high; check the cooling system even if the gauge looks normal.', 'بتقول مش بتسخن، بس حرارة المياه ' + valText(r.ect) + ' °م. دي عالية؛ افحص دورة التبريد حتى لو المؤشر شكله عادي.'));
    if (a.lamp === 'yes' && !r.codes.length) out.push(T('You say the engine light is on, but no code is stored in this read. A light can be on with the code cleared, or the module may not answer. Read again with the engine running.', 'بتقول لمبة المحرك مولعة، بس مفيش كود مخزّن في القراءة دي. اللمبة ممكن تكون مولعة والكود اتمسح، أو الوحدة مش بترد. اقرأ تاني والمحرك شغال.'));
    if (a.lamp === 'no' && r.codes.length) out.push(T('You say the light is not on, but the car has ' + (r.codes.length === 1 ? '1 code stored' : r.codes.length + ' codes stored') + '. Some codes do not turn the light on, and some cars turn it off while the fault is still stored.', 'بتقول اللمبة مش مولعة، بس العربية مخزّنة ' + SAD.arCount(r.codes.length, {one:'كود واحد',two:'كودين',few:'أكواد',many:'كود'}) + '. فيه أكواد مش بتنوّر اللمبة، وفيه عربيات بتطفيها والكود لسه مخزّن.'));
    if (a.shake === 'yes' && !r.codes.some((c) => /^P030[0-9]$/.test(c.code))) out.push(T('You describe shaking or cutting out, and no misfire code is stored. A misfire does not always reach the code threshold, especially when it is light. Watch the misfire counters while it happens.', 'بتقول بترعش أو بتقطع، ومفيش كود ميسفاير مخزّن. الميسفاير مش دايمًا بيوصل لحد الكود، خصوصًا لو خفيف. راقب عدادات الميسفاير وقت ما تحصل.'));
    if (a.cold === 'no' && r.batt != null && r.batt >= 12.4) out.push(T('You say it does not start first time, and the battery reads ' + valText(r.batt) + ' V, which is fine. That makes the battery a weaker suspect; look at fuel pressure, the coolant sensor when cold, and the starter.', 'بتقول مش بتدور من أول مرة، وجهد البطارية ' + valText(r.batt) + ' فولت وده تمام. ده بيقلل احتمال البطارية؛ بص على ضغط الوقود وحساس الحرارة وقت البرودة والمارش.'));
    return out;
  }

  function systems(a) {
    const out = [];
    if (a.cold === 'no') out.push({ en: 'Hard cold start: battery, starter, fuel pressure, coolant temperature sensor when cold.', ar: 'صعوبة بدء التشغيل وهي باردة: البطارية، المارش، ضغط الوقود، حساس حرارة المياه وقت البرودة.' });
    if (a.shake === 'yes') out.push({ en: 'Shaking or cutting out: plugs, coils, injectors, compression, and the misfire counters per cylinder.', ar: 'رعشة أو تقطيع: بوجيهات، كويلات، بخاخات، ضغط اسطوانات، وعدادات الميسفاير لكل سلندر.' });
    if (a.hot === 'yes') out.push({ en: 'Running hot: thermostat, fan and its relay, system pressure, radiator cap, and whether the gauge matches the sensor.', ar: 'سخونة: الترموستات، المروحة والكتاوت بتاعها، ضغط الدورة، غطاء الرادياتير، وهل المؤشر مطابق للحساس.' });
    if (a.smell === 'yes') out.push({ en: 'Fuel smell or smoke: fuel trims first, then injectors and the EVAP system; a rich mixture shows in the long trim.', ar: 'ريحة بنزين أو دخان: تصحيحات الوقود الأول، وبعدها البخاخات ونظام EVAP؛ الخليط الغني بيبان في التصحيح الطويل.' });
    if (a.lamp === 'yes') out.push({ en: 'Engine light: read the codes with the freeze frame, then the readiness state. The code is the starting point, not the answer.', ar: 'لمبة المحرك: اقرأ الأكواد مع إطار التجميد، وبعدها حالة الجاهزية. الكود بداية الطريق مش الإجابة.' });
    return out;
  }

  function questions(a, r) {
    const L = [];
    L.push(T('When exactly does it happen: cold, hot, at idle, or at speed?', 'امتى بالظبط بيحصل: وهي باردة، وهي سخنة، على السلانسيه، ولا على السرعة؟'));
    L.push(T('Does it happen every day or now and then?', 'بيحصل كل يوم ولا على فترات؟'));
    L.push(T('When was the last service: plugs, oil, filters?', 'آخر صيانة كانت امتى: بوجيهات وزيت وفلاتر؟'));
    if (a.lamp === 'yes' || r.codes.length) L.push(T('Which code came up, and was the battery or any part changed before it started?', 'الكود اللي ظهر كان إيه، وهل البطارية أو أي قطعة اتغيرت قبل ما يبدأ؟'));
    if (a.shake === 'yes') L.push(T('Can you feel which cylinder is missing, or is it the whole engine?', 'بتحس أنهي سلندر اللي بيقطع، ولا المحرك كله؟'));
    return L.slice(0, 5);
  }

  function driverSummary(a) {
    const said = QS.map((q) => (a[q.id] ? (a[q.id] === 'yes' ? T('yes', 'أيوه') : T('no', 'لأ')) : T('not answered', 'ما جاوبتش')));
    return QS.map((q, i) => SAD.L({ en: q.en, ar: q.ar }) + ' ' + said[i]);
  }

  function fullSummary(a, r) {
    const L = [T('Guided check', 'فحص إرشادي') + ' · ' + SAD.fmtDate(Date.now())];
    driverSummary(a).forEach((x) => L.push('- ' + x));
    L.push(T('Codes', 'الأكواد') + ': ' + (r.codes.map((c) => c.code + (c.status === 'pending' ? ' (' + T('pending', 'مستني تأكيد') + ')' : '')).join(', ') || '-'));
    if (r.ect != null) L.push(T('Coolant', 'حرارة المياه') + ': ' + valText(r.ect) + ' °C');
    if (r.ltft != null) L.push(T('Long fuel trim', 'التصحيح الطويل') + ': ' + valText(r.ltft) + ' %');
    if (r.batt != null) L.push(T('Battery', 'البطارية') + ': ' + valText(r.batt) + ' V');
    const c = contradictions(a, r);
    if (c.length) { L.push(T('Where the story and the readings disagree', 'اللي بيتعارض بين كلامك وقراءات العربية') + ':'); c.forEach((x) => L.push('- ' + x)); }
    const q = questions(a, r);
    if (q.length) { L.push(T('Ask the workshop', 'اسأل الورشة') + ':'); q.forEach((x, i) => L.push((i + 1) + '. ' + x)); }
    L.push(T('Guidance, not a diagnosis: a cause is confirmed only by a test.', 'ده إرشاد مش تشخيص: السبب بيتأكد بالاختبار.'));
    return L.join('\n');
  }

  V.guide = function (root) {
    const h = T('Guided check', 'فحص إرشادي');
    const v = SAD.vehicle(); const key = v ? v.id : 'none';
    const st = SAD.db.guide[key] || { answers: {}, done: false };
    const r = readings();
    const a = st.answers || {};

    if (!st.done) {
      root.innerHTML = `<h1>${h}</h1>
      <section class="card"><div class="row wrap" style="align-items:center;gap:.7rem">${SAD.mascot ? SAD.mascot(56) : ''}<p style="flex:1;min-width:12rem">${T('Five questions in your own words. The app compares your answers with what the car reports, and tells you where they disagree. It works with no internet.', 'خمس أسئلة بكلامك. التطبيق بيقارن كلامك باللي العربية بتقوله، ويقولك فين بيتعارضوا. بيشتغل من غير نت.')}</p></div>
        ${QS.map((q) => `<div class="acard"><div class="ac-head"><span>${esc(SAD.L(q))}</span></div>
          <div class="row wrap" style="gap:.4rem;margin-top:.4rem">
            <button class="btn sm ${a[q.id] === 'yes' ? 'primary' : ''}" data-q="${q.id}" data-v="yes">${T('Yes', 'أيوه')}</button>
            <button class="btn sm ${a[q.id] === 'no' ? 'primary' : ''}" data-q="${q.id}" data-v="no">${T('No', 'لأ')}</button>
          </div></div>`).join('')}
        <div class="row wrap noprint"><button class="btn primary" id="gdone">${T('See what it points at', 'شوف بيشاور على إيه')}</button><button class="btn" id="greset">${T('Clear', 'امسح')}</button></div>
        <p class="muted small">${T('Your answers stay on this phone with the rest of the car file.', 'إجاباتك بتفضل على الموبايل ده مع باقي ملف العربية.')}</p></section>`;
      SAD.$$('[data-q]', root).forEach((b) => b.addEventListener('click', () => {
        const s = SAD.db.guide[key] || { answers: {}, done: false };
        s.answers = s.answers || {}; s.answers[b.dataset.q] = b.dataset.v; s.done = false;
        SAD.db.guide[key] = s; SAD.save(); SAD.render();
      }));
      $('#gdone', root).addEventListener('click', () => {
        const s = SAD.db.guide[key] || { answers: {}, done: false };
        s.answers = s.answers || {}; s.done = true; s.ts = Date.now();
        SAD.db.guide[key] = s; SAD.save();
        SAD.audit({ action: 'Guided check answers', module: '-', newValue: QS.filter((q) => s.answers[q.id]).length + ' answers' });
        SAD.render();
      });
      $('#greset', root).addEventListener('click', () => { SAD.db.guide[key] = { answers: {}, done: false }; SAD.save(); SAD.render(); });
      return;
    }

    const cons = contradictions(a, r);
    const sys = systems(a);
    const qs = questions(a, r);
    root.innerHTML = `<h1>${h}</h1>
    <section class="card"><h3>${T('What you told me', 'اللي قلته لي')}</h3>
      <ul class="plain">${driverSummary(a).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="row wrap noprint"><button class="btn" id="gback">${T('Change an answer', 'غيّر إجابة')}</button><button class="btn" id="gcopyall">${T('Copy the whole summary', 'انسخ الملخص كله')}</button></div></section>
    ${cons.length ? `<section class="card warn"><h3>${T('Where your story and the car disagree', 'فين بيتعارض كلامك مع قراءات العربية')}</h3>
      ${cons.map((x) => `<p>${esc(x)}</p>`).join('')}
      <p class="muted small">${T('This is not the app calling you wrong. It is two pieces of evidence that do not fit yet, and that is worth knowing before money is spent.', 'ده مش معناه إن التطبيق بيقولك غلط. دي حاجتين لسه مش متوافقين، ومعرفة الفرق بتوفر فلوس قبل ما تتصرف.')}</p></section>`
      : `<section class="card good"><h3>${T('Your story and the readings agree so far', 'كلامك وقراءات العربية متوافقين لحد دلوقتي')}</h3><p class="muted small">${T('No contradiction showed up between the answers and the codes, temperature, trims and battery. That does not clear the car; it just means nothing is fighting yet.', 'مفيش تعارض ظهر بين إجاباتك والأكواد والحرارة والتصحيحات والبطارية. ده مش معناه إن العربية سليمة؛ معناه إن مفيش حاجة بتتعارض لحد دلوقتي.')}</p></section>`}
    <section class="card"><h3>${T('Where to look, as guidance', 'بص على إيه، على سبيل الإرشاد')}</h3>
      ${sys.length ? `<ul class="plain">${sys.map((x) => `<li>${esc(SAD.L(x))}</li>`).join('')}</ul>` : `<p class="muted small">${T('Nothing in the answers points at a system yet.', 'مفيش حاجة في الإجابات بتشاور على نظام معيّن لحد دلوقتي.')}</p>`}
      <p class="muted small">${T('Guidance, not a diagnosis. A cause is confirmed only by its test.', 'ده إرشاد مش تشخيص. السبب بيتأكد بالاختبار بتاعه.')}</p></section>
    <section class="card"><h3>${T('Ask the workshop', 'اسأل الورشة')}</h3>
      <ol class="causes">${qs.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <div class="row wrap noprint"><button class="btn" id="gcopyq">${T('Copy the questions', 'انسخ الأسئلة')}</button></div></section>
    ${SAD.relLinks([{ r: 'quick', en: '60-second quick check', ar: 'الفحص السريع ٦٠ ثانية' }, { r: 'diagnose', en: 'Fault codes', ar: 'أكواد الأعطال' }, { r: 'repair', en: 'Before / after sheet', ar: 'ورقة قبل وبعد الإصلاح' }])}`;
    $('#gback', root).addEventListener('click', () => { const s = SAD.db.guide[key]; s.done = false; SAD.save(); SAD.render(); });
    $('#gcopyq', root).addEventListener('click', () => SAD.copyText(qs.map((x, i) => (i + 1) + '. ' + x).join('\n')).then(() => SAD.toast(T('Copied', 'اتنسخ'))));
    $('#gcopyall', root).addEventListener('click', () => SAD.copyText(fullSummary(a, r)).then(() => SAD.toast(T('Copied', 'اتنسخ'))));
  };

  SAD.addTile('guide', 'list', 'Guided check', 'فحص إرشادي', 'Questions, then what they point at', 'أسئلة وبعدها بيشاور على إيه', 11);
})();
