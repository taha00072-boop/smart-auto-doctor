/* Battery and charging test: reads the voltage the car reports (PID 42) at rest, while cranking and while charging. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function sample(sec, onTick) {
    const arr = []; const t0 = Date.now();
    while (Date.now() - t0 < sec * 1000) { const v = SAD.live.last['42']; if (v != null) arr.push(v); onTick && onTick((Date.now() - t0) / (sec * 1000)); await wait(200); }
    if (!arr.length) return null;
    return { min: Math.min.apply(null, arr), max: Math.max.apply(null, arr), avg: arr.reduce((a, b) => a + b, 0) / arr.length, n: arr.length };
  }
  V.battery = function (root) {
    const v = SAD.vehicle(); const res = SAD.battResult;
    const saved = (SAD.db.batt || []).filter((x) => !v || x.vehicleId === v.id).slice(-4).reverse();
    const verdict = (r) => {
      if (!r || !r.rest) return null;
      const rest = r.rest.avg, crank = r.crank ? r.crank.min : null, charge = r.charge ? r.charge.avg : null;
      const out = [];
      out.push([rest >= 12.6 ? 'good' : rest >= 12.2 ? 'warn' : 'bad', T('At rest: ' + rest.toFixed(2) + ' V. ', 'العربية واقفة على ' + rest.toFixed(2) + ' فولت، ') + (rest >= 12.6 ? T('A full battery.', 'بطارية مشحونة.') : rest >= 12.2 ? T('Half charged or a small drain. Charge it and read again.', 'نص مشحونة أو في تسريب صغير. اشحنها واقرأ تاني.') : T('Low. Charge it first, then test again.', 'ضعيفة. اشحنها الأول وبعدين اختبر تاني.'))]);
      if (crank != null) out.push([crank >= 10 ? 'good' : crank >= 9.2 ? 'warn' : 'bad', T('While cranking it dropped to ' + crank.toFixed(2) + ' V. ', 'وقت الدوارة نزلت لـ ' + crank.toFixed(2) + ' فولت، ') + (crank >= 10 ? T('Normal drop.', 'النزول طبيعي.') : T('A deep drop points at a weak battery or a bad earth or starter cable, not the alternator.', 'النزول الكبير بيشاور على بطارية ضعيفة أو أرضي أو كابل مارش وحش، مش على الدينامو.'))]);
      if (charge != null) out.push([charge >= 13.2 && charge <= 14.9 ? 'good' : 'bad', T('Charging at ' + charge.toFixed(2) + ' V. ', 'الشحن على ' + charge.toFixed(2) + ' فولت، ') + (charge >= 13.2 && charge <= 14.9 ? T('The alternator is charging.', 'الدينامو بيشحن.') : charge < 13.2 ? T('Too low: the alternator, its belt or its wiring.', 'واطي: الدينامو أو السير أو الأسلاك.') : T('Too high: the regulator.', 'عالي: منظم الجهد.'))]);
      return out;
    };
    const vv = verdict(res);
    root.innerHTML = `<h1>${T('Battery and charging test', 'اختبار البطارية والشحن')}</h1>
    <section class="card"><p>${T('This reads the voltage the car reports on the diagnostic socket, at three moments: engine off, while cranking, and while the engine runs.', 'الاختبار ده بيقرا الجهد اللي العربية بتبلّغ عنه على فيشة الفحص، في تلات لحظات: المحرك واقف، ووقت الدوارة، والمحرك شغال.')}</p>
      <p class="note warn">${T('A voltmeter on the battery posts is more accurate than the socket reading, which loses a little in the wiring. Use this to decide whether to have the battery tested, not to certify it.', 'الأفوميتر على أطراف البطارية أدق من قراءة الفيشة، لأن الفيشة بتفقد شوية في الأسلاك. استخدمه عشان تقرر تعمل اختبار بطارية ولا لأ، مش عشان تشهد إنها سليمة.')}</p>
      ${!SAD.session ? `<p class="note">${T('Connect first: the test needs the car answering.', 'اتصل الأول: الاختبار محتاج العربية ترد.')}</p>` : `<ol class="steps"><li>${T('Engine off, everything switched off: press rest test.', 'المحرك واقف وكل حاجة مقفولة: اضغط اختبار السكون.')}</li><li>${T('Then crank the engine while the app is reading, or press crank test and start it at once.', 'بعدين دوّر المحرك والتطبيق بيقرا، أو اضغط اختبار الدوارة ودوّر في نفس اللحظة.')}</li><li>${T('With the engine running, press charging test.', 'والمحرك شغال اضغط اختبار الشحن.')}</li></ol>
        <div class="row wrap"><button class="btn" data-bt="rest">${T('Rest test (5 s)', 'اختبار السكون (5 ثواني)')}</button><button class="btn" data-bt="crank">${T('Crank test (6 s)', 'اختبار الدوارة (6 ثواني)')}</button><button class="btn" data-bt="charge">${T('Charging test (5 s)', 'اختبار الشحن (5 ثواني)')}</button></div>`}
      <div id="bprog" class="hidden"><div class="bar"><i style="width:0%"></i></div></div></section>
    ${vv ? `<section class="card"><h3>${T('Result', 'النتيجة')} ${res.simulated ? SAD.tagSim() : ''}</h3>${vv.map(([k, txt]) => `<p><span class="chip ${k}">${k === 'good' ? T('normal', 'طبيعي') : k === 'warn' ? T('watch', 'راقب') : T('problem', 'مشكلة')}</span> ${esc(txt)}</p>`).join('')}
      <div class="row wrap noprint"><button class="btn" id="bsave">${T('Save this test', 'احفظ الاختبار')}</button></div>
      <p class="muted small">${T('Thresholds: 12.6 V at rest is full, 12.2 V about half, below 10 V while cranking is a deep drop, charging between 13.2 and 14.9 V. These are the usual figures for a 12 V lead battery, not a maker specification.', 'الحدود: 12.6 فولت سكون معناها مشحونة، و12.2 نص، وأقل من 10 وقت الدوارة نزول كبير، والشحن بين 13.2 و14.9. دي الأرقام المتعارف عليها لبطارية رصاص 12 فولت، مش مواصفة شركة.')}</p></section>` : ''}
    ${saved.length ? `<section class="card"><h3>${T('Saved tests', 'اختبارات محفوظة')}</h3>${saved.map((r) => `<div class="acard"><div class="ac-head"><b>${SAD.fmtDateHTML(r.ts)}</b>${r.simulated ? SAD.tagSim() : ''}</div><div class="t-row">${r.rest ? `<span>${T('rest', 'سكون')} <b>${r.rest.avg.toFixed(2)} V</b></span>` : ''}${r.crank ? `<span>${T('crank min', 'أقل قيمة في الدوارة')} <b>${r.crank.min.toFixed(2)} V</b></span>` : ''}${r.charge ? `<span>${T('charging', 'الشحن')} <b>${r.charge.avg.toFixed(2)} V</b></span>` : ''}</div></div>`).join('')}</section>` : ''}`;
    const prog = $('#bprog', root);
    SAD.$$('[data-bt]', root).forEach((b) => b.addEventListener('click', async () => {
      const kind = b.dataset.bt; prog.classList.remove('hidden'); const bar = prog.querySelector('i'); b.disabled = true;
      const r = await sample(kind === 'crank' ? 6 : 5, (f) => (bar.style.width = Math.round(f * 100) + '%'));
      b.disabled = false; prog.classList.add('hidden');
      if (!r) { SAD.toast(T('No voltage reading arrived. Is the ignition on?', 'مفيش قراءة جهد وصلت. الكونتاكت مفتوح؟'), 'bad'); return; }
      SAD.battResult = SAD.battResult || { ts: Date.now(), vehicleId: v ? v.id : null, simulated: !!(SAD.session && SAD.session.simulated) };
      SAD.battResult[kind] = r; SAD.battResult.ts = Date.now(); SAD.render();
    }));
    const sb = $('#bsave', root); if (sb) sb.addEventListener('click', () => { SAD.db.batt = SAD.db.batt || []; SAD.db.batt.push(SAD.battResult); SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); SAD.render(); });
  };
  SAD.addTile('battery', 'battery', 'Battery test', 'اختبار البطارية', 'Rest, cranking, charging', 'سكون ودوارة وشحن', 13);
})();
