/* Drive mode: a big readable screen with spoken alerts. Everything is computed from the live readings. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  if (!SAD.db.drive) SAD.db.drive = { limit: 100, cool: 105, voice: true, idle: 180 };
  const D = () => SAD.db.drive;

  function speak(text) {
    try {
      if (!D().voice || !window.speechSynthesis) return false;
      const u = new SpeechSynthesisUtterance(text);
      const vs = window.speechSynthesis.getVoices() || [];
      const ar = vs.find((v) => /^ar/i.test(v.lang));
      u.lang = ar ? ar.lang : 'ar-EG'; if (ar) u.voice = ar;
      u.rate = 1; u.pitch = 1;
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  V.drive = function (root) {
    const st = D();
    const running = !!(SAD._drive && SAD._drive.on);
    const s = SAD._drive || { on: false, t0: 0, dist: 0, max: 0, sum: 0, n: 0, idle: 0, alerts: 0, last: {} };
    const spd = SAD.live.last['0D'], rpm = SAD.live.last['0C'], cool = SAD.live.last['05'], thr = SAD.live.last['11'];
    root.innerHTML = `<div class="row between wrap"><h1>${T('Drive mode', 'وضع القيادة')}</h1><span class="chip ${running ? 'good' : ''}">${running ? T('running', 'شغال') : T('stopped', 'متوقف')}</span></div>
    ${!SAD.session ? `<section class="card"><p class="muted">${T('Connect the adapter first and the screen reads the car.', 'وصّل الوصلة الأول والشاشة هتقرأ العربية.')}</p><a class="btn primary" href="#/connect">${T('Connect', 'اتصل')}</a></section>` : ''}
    <section class="card" style="text-align:center">
      <div style="font-size:64px;font-weight:700;line-height:1"><bdi dir="ltr">${SAD.n(spd == null ? 0 : spd)}</bdi></div>
      <div class="muted">${T('km/h', 'كم/س')}</div>
      <div class="row wrap" style="justify-content:center;margin-top:8px"><span class="chip" id="dchips"><bdi dir="ltr">${SAD.n(rpm == null ? 0 : rpm)} rpm · ${SAD.n(cool == null ? 0 : cool, 1)} °C · ${SAD.n(thr == null ? 0 : thr, 1)} %</bdi></span></div>
    </section>
    <section class="card" id="dalert" aria-live="polite"></section>
    <section class="card"><h4>${T('The drive so far', 'المشوار لحد دلوقتي')}</h4>
      <div class="acard"><div class="ac-head"><span>${T('Distance (estimated)', 'المسافة (تقديري)')}</span><b class="nw" id="ddist"><bdi dir="ltr">${SAD.n(s.dist, 1)}</bdi> ${T('km', 'كم')}</b></div></div>
      <div class="acard"><div class="ac-head"><span>${T('Highest speed', 'أعلى سرعة')}</span><b class="nw" id="dmax"><bdi dir="ltr">${SAD.n(s.max)}</bdi> ${T('km/h', 'كم/س')}</b></div></div>
      <div class="acard"><div class="ac-head"><span>${T('Alerts', 'التنبيهات')}</span><b id="dcount">${s.alerts}</b></div></div>
      <p class="muted small">${T('The distance is the speed added up over time, so it is an estimate and not a replacement for the trip meter.', 'المسافة محسوبة بجمع السرعة مع الوقت، فهي تقديرية ومش بديل لعدّاد المشوار.')}</p>
      <div class="row wrap noprint"><button class="btn ${running ? 'danger' : 'primary'}" id="dtoggle">${running ? T('Stop', 'وقّف') : T('Start the drive', 'ابدأ المشوار')}</button>${running ? `<button class="btn" id="dtest">${T('Test the voice', 'جرّب الصوت')}</button>` : ''}</div></section>
    <section class="card"><h4>${T('Alerts', 'التنبيهات')}</h4>
      <div class="row wrap"><label>${T('Speed limit (km/h)', 'حد السرعة (كم/س)')}<input id="dlimit" inputmode="numeric" value="${st.limit}"></label>
      <label>${T('Coolant warning (°C)', 'تحذير حرارة المياه (°C)')}<input id="dcool" inputmode="numeric" value="${st.cool}"></label>
      <label>${T('Idle warning (minutes)', 'تحذير الوقوف (دقايق)')}<input id="didle" inputmode="numeric" value="${Math.round((st.idle || 180) / 60)}"></label></div>
      <label class="check"><input type="checkbox" id="dvoice" ${st.voice ? 'checked' : ''}> ${T('Speak the alerts out loud', 'قول التنبيهات بصوت')}</label>
      <p class="muted small">${T('The voice is the phone voice. If the phone has no Arabic voice, the alert still shows on the screen and the phone reads it in the closest voice it has.', 'الصوت هو صوت الموبايل. لو الموبايل مفيهوش صوت عربي، التنبيه هيظهر على الشاشة والموبايل هيقراه بأقرب صوت عنده.')}</p>
      <p class="muted small">${T('Alerts here are for you, not a replacement for watching the road. Do not touch the phone while driving.', 'التنبيهات دي ليك، مش بديل عن متابعة الطريق. متلمسش الموبايل وإنت سايق.')}</p></section>`;
    const save = () => { st.limit = Math.max(40, Math.min(200, parseInt($('#dlimit', root).value, 10) || 100)); st.cool = Math.max(90, Math.min(130, parseInt($('#dcool', root).value, 10) || 105)); st.idle = Math.max(1, Math.min(30, parseInt($('#didle', root).value, 10) || 3)) * 60; st.voice = $('#dvoice', root).checked; SAD.save(); };
    ['#dlimit', '#dcool', '#didle', '#dvoice'].forEach((sel) => { const el = $(sel, root); if (el) el.addEventListener('change', save); });
    const show = (msg, kind) => { const el = $('#dalert', root); if (!el) return; el.className = 'card'; el.innerHTML = `<p class="note ${kind === 'bad' ? 'warn' : ''}" style="font-size:18px">${esc(msg)}</p>`; };

    $('#dtoggle', root).addEventListener('click', () => {
      if (running) { SAD._drive.on = false; SAD.render(); return; }
      SAD._drive = { on: true, t0: Date.now(), dist: 0, max: 0, sum: 0, n: 0, idle: 0, alerts: 0, last: {}, still: 0 };
      if (!SAD.session) SAD.toast(T('No adapter yet: the numbers will stay at zero.', 'مفيش وصلة لسه: الأرقام هتفضل صفر.'), 'warn');
      speak(T('Drive mode started.', 'وضع القيادة بدأ.'));
      SAD.render();
    });
    const tst = $('#dtest', root); if (tst) tst.addEventListener('click', () => { const ok = speak(T('This is the alert voice.', 'ده صوت التنبيه.')); if (!ok) show(T('The phone did not speak. Check the volume and the silent mode.', 'الموبايل ما اتكلمش. بص على الصوت والوضع الصامت.'), 'bad'); });

    const tick = () => {
      if (!SAD._drive || !SAD._drive.on) return;
      const d = SAD._drive; const now = Date.now(); const dt = Math.min(5, (now - (d.lastT || now)) / 1000); d.lastT = now;
      const v = SAD.live.last['0D'], r = SAD.live.last['0C'], c = SAD.live.last['05'];
      if (v != null) { d.dist += (v * dt) / 3600; d.max = Math.max(d.max, v); d.sum += v; d.n++; }
      if (r != null && r > 300 && (v == null || v < 2)) d.still += dt; else d.still = 0;
      const fire = (key, msg, kind) => { if (now - (d.last[key] || 0) < 45000) return; d.last[key] = now; d.alerts++; show(msg, kind); speak(msg); };
      if (v != null && v > D().limit + 4) fire('spd', T('Slow down. You are over ' + D().limit + ' km/h.', 'هدّي. إنت فوق ' + D().limit + ' كم/س.'), 'bad');
      if (c != null && c >= D().cool) fire('cool', T('The coolant is hot: ' + SAD.n(c, 1) + ' degrees. Stop safely and let it cool.', 'حرارة المياه عالية: ' + SAD.n(c, 1) + ' درجة. قف في مكان آمن وسيبها تبرد.'), 'bad');
      if (d.still >= (D().idle || 180)) fire('idle', T('The engine has been idling for ' + Math.round(d.still / 60) + ' minutes. Switch it off if you are waiting.', 'المحرك واقف شغال من ' + SAD.arCount(Math.round(d.still / 60), {one:'دقيقة واحدة',two:'دقيقتين',few:'دقايق',many:'دقيقة'}) + '. اطفي لو مستني.'), 'warn');
      const sp = $('.card [style*="font-size:64px"]', root); if (sp) sp.innerHTML = `<bdi dir="ltr">${SAD.n(v == null ? 0 : v)}</bdi>`;
      const ch = $('#dchips', root); if (ch) ch.innerHTML = `<bdi dir="ltr">${SAD.n(r == null ? 0 : r)} rpm · ${SAD.n(c == null ? 0 : c, 1)} °C · ${SAD.n(SAD.live.last['11'] == null ? 0 : SAD.live.last['11'], 1)} %</bdi>`;
      const dd = $('#ddist', root); if (dd) dd.innerHTML = `<bdi dir="ltr">${SAD.n(d.dist, 1)}</bdi> ${T('km', 'كم')}`;
      const dm = $('#dmax', root); if (dm) dm.innerHTML = `<bdi dir="ltr">${SAD.n(d.max)}</bdi> ${T('km/h', 'كم/س')}`;
      const dc = $('#dcount', root); if (dc) dc.textContent = d.alerts;
    };
    SAD.views._tick = tick;
  };
  SAD.addTile('drive', 'bell', 'Drive mode', 'وضع القيادة', 'Big numbers, spoken alerts', 'أرقام كبيرة وتنبيهات بالصوت', 16);
})();
