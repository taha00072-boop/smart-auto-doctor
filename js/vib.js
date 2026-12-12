/* Phone vibration check: reads the phone accelerometer, not the car. A relative indicator, not a diagnosis. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  function mag(e) {
    const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return null;
    const x = a.x || 0, y = a.y || 0, z = a.z || 0; return Math.sqrt(x * x + y * y + z * z);
  }
  function analyse(samples, hz) {
    if (samples.length < 20) return null;
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    const dev = samples.map((v) => v - mean);
    const rms = Math.sqrt(dev.reduce((a, b) => a + b * b, 0) / dev.length);
    const peak = Math.max.apply(null, dev.map(Math.abs));
    let best = 0, bestF = 0;
    for (let f = 5; f <= Math.min(120, Math.floor(hz / 2)); f++) {
      let re = 0, im = 0;
      for (let i = 0; i < dev.length; i++) { const w = (2 * Math.PI * f * i) / hz; re += dev[i] * Math.cos(w); im += dev[i] * Math.sin(w); }
      const p = re * re + im * im; if (p > best) { best = p; bestF = f; }
    }
    return { n: samples.length, hz: +hz.toFixed(1), rms: +rms.toFixed(3), peak: +peak.toFixed(3), freq: bestF };
  }
  function startReal(dur, onTick) {
    return new Promise((resolve) => {
      const samples = []; let t0 = 0, stopped = false, iv = null;
      const finish = () => { if (stopped) return; stopped = true; window.removeEventListener('devicemotion', h); if (iv) clearInterval(iv); const hz = samples.length / (((performance.now() - t0) / 1000) || 1); resolve({ samples, hz, real: true }); };
      const h = (e) => { const m = mag(e); if (m == null) return; if (!t0) t0 = performance.now(); samples.push(m); if (performance.now() - t0 > dur * 1000) finish(); };
      window.addEventListener('devicemotion', h);
      iv = setInterval(() => { onTick && onTick(Math.min(1, (performance.now() - t0) / (dur * 1000))); }, 250);
      setTimeout(finish, (dur + 2) * 1000);
    });
  }
  function startSim(dur, onTick) {
    return new Promise((resolve) => {
      const n = dur * 50, samples = [];
      for (let i = 0; i < n; i++) samples.push(9.81 + 0.35 * Math.sin((2 * Math.PI * 12 * i) / 50) + 0.08 * Math.sin((2 * Math.PI * 3 * i) / 50) + (Math.random() - 0.5) * 0.05);
      let k = 0; const iv = setInterval(() => { k += 5; onTick && onTick(Math.min(1, k / n)); if (k >= n) { clearInterval(iv); resolve({ samples, hz: 50, real: false }); } }, 80);
    });
  }
  V.vib = function (root) {
    const v = SAD.vehicle(); const saved = (SAD.db.vibrations || []).filter((x) => v && x.vehicleId === v.id);
    const last = saved.slice(-1)[0];
    root.innerHTML = `<h1>${T('Vibration check', 'فحص الاهتزاز')}</h1>
    <section class="card"><p>${T('This uses the phone sensor to compare vibration before and after a repair, or at idle with the engine running. Put the phone on a steady surface in the car, not in your hand.', 'الفحص ده بيستخدم حساس الموبايل لمقارنة الاهتزاز قبل الإصلاح وبعده، أو على السلانسيه والمحرك شغال. حطّ الموبايل على حاجة ثابتة في العربية، مش في إيدك.')}</p>
      <p class="note warn">${T('It is a phone sensor, not a vibration analyser: no unit like mm/s and no diagnosis. A number that gets smaller after a repair is useful evidence; the number alone means nothing.', 'ده حساس موبايل، مش جهاز تحليل اهتزاز: مفيش وحدة زي mm/s ومفيش تشخيص. رقم بيقل بعد الإصلاح دليل مفيد، لكن الرقم لوحده مش معناه حاجة.')}</p>
      <div class="row wrap"><button class="btn primary" id="vibstart">${T('Start a 10 second measurement', 'ابدأ قياس ١٠ ثواني')}</button>
      ${SAD.session && SAD.session.kind === 'sim' ? `<button class="btn" id="vibsim">${T('Demo measurement (pretend sensor)', 'قياس تجريبي (حساس وهمي)')}</button>` : ''}</div>
      <div id="vibprog" class="hidden"><div class="bar"><i style="width:0%"></i></div><p class="muted" id="vibtxt"></p></div>
      <div id="vibres"></div></section>
    ${saved.length ? `<section class="card"><h3>${T('Saved measurements', 'القياسات المحفوظة')}</h3>${saved.slice(-6).reverse().map((m) => `<div class="acard"><div class="ac-head"><b>${esc(SAD.fmtDate(m.ts))}</b>${m.simulated ? SAD.tagSim() : ''}</div><div class="t-row"><span>${T('roughness', 'الخشونة')} <b>${m.rms}</b></span><span>${T('peak', 'أعلى قيمة')} <b>${m.peak}</b></span><span>${T('dominant', 'التردد الغالب')} <b><bdi>${m.freq} Hz</bdi></b></span></div></div>`).join('')}
      <p class="muted small">${T('Compare like with like: same place, same engine speed, same phone position.', 'قارن نفس الحالة بنفس الحالة: نفس المكان ونفس سرعة المحرك ونفس وضع الموبايل.')}</p></section>` : ''}`;
    const prog = $('#vibprog', root), res = $('#vibres', root);
    const run = async (sim) => {
      prog.classList.remove('hidden'); const bar = prog.querySelector('i'), txt = $('#vibtxt', root);
      txt.textContent = T('Measuring… keep still.', 'بيقس… متتحركش.');
      if (!sim && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        try { const st = await DeviceMotionEvent.requestPermission(); if (st !== 'granted') { prog.classList.add('hidden'); res.innerHTML = `<p class="note bad">${T('The phone refused sensor access. Allow motion sensors in the browser settings and try again.', 'الموبايل رفض الوصول للحساس. اسمح بالحساسات من إعدادات المتصفح وجرّب تاني.')}</p>`; return; } } catch (e) { /* silent: motion permission is optional: the sheet says so and offers the manual path */ }
      }
      const r = await (sim ? startSim(10, (f) => (bar.style.width = Math.round(f * 100) + '%')) : startReal(10, (f) => (bar.style.width = Math.round(f * 100) + '%')));
      prog.classList.add('hidden');
      const a = analyse(r.samples, r.hz);
      if (!a) { res.innerHTML = `<p class="note bad">${T('No motion data arrived. On iPhone the sensor needs permission, and on some phones the browser hides it. Use the demo measurement to see the screen working.', 'مفيش بيانات حركة وصلت. على الآيفون الحساس محتاج إذن، وفي موبايلات المتصفح بيخفيه. استخدم القياس التجريبي عشان تشوف الشاشة شغالة.')}</p>`; return; }
      const cur = { ts: Date.now(), vehicleId: v ? v.id : null, rms: a.rms, peak: a.peak, freq: a.freq, hz: a.hz, n: a.n, simulated: !r.real };
      const cmp = last && last.rms ? Math.round(((a.rms - last.rms) / last.rms) * 100) : null;
      res.innerHTML = `<div class="stat-row"><div class="stat"><b>${a.rms}</b><span>${T('roughness', 'الخشونة')}</span></div><div class="stat"><b>${a.peak}</b><span>${T('peak', 'أعلى قيمة')}</span></div><div class="stat"><b><bdi>${a.freq} Hz</bdi></b><span>${T('dominant', 'التردد الغالب')}</span></div></div>
        ${!r.real ? `<p class="muted small">${SAD.tagSim()} ${T('Pretend sensor: this number is generated, not measured.', 'حساس وهمي: الرقم ده مولّد ومش مقاس.')}</p>` : ''}
        ${cmp != null ? `<p>${T('Compared with your last measurement: ' + (cmp > 0 ? '+' : '') + cmp + '%', 'مقارنة بآخر قياس: ' + (cmp > 0 ? '+' : '') + cmp + '%')}</p>` : ''}
        <p class="muted small">${T('A dominant frequency near half the engine speed in Hz points at something turning at engine speed; much higher points elsewhere. Treat it as a hint, then confirm by hand.', 'لو التردد الغالب قريب من نصف سرعة المحرك بالهرتز، ده بيشاور على حاجة بتلف مع المحرك؛ ولو أعلى بكتير يبقى حاجة تانية. خدها كتلميح، وأكده بإيدك.')}</p>
        <div class="row wrap noprint"><button class="btn" id="vibsave">${T('Save this measurement', 'احفظ القياس ده')}</button></div>`;
      const sb = $('#vibsave', root); if (sb) sb.addEventListener('click', () => { SAD.db.vibrations.push(cur); SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); SAD.render(); });
    };
    $('#vibstart', root).addEventListener('click', () => run(false));
    const bs = $('#vibsim', root); if (bs) bs.addEventListener('click', () => run(true));
  };
  SAD.addTile('vib', 'wave', 'Vibration', 'الاهتزاز', 'Phone sensor, before/after', 'حساس الموبايل، قبل وبعد', 6);
})();
