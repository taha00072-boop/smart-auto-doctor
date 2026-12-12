/* Every reading the car actually gives, with a verdict, and an honest edge around it.
   Three rules hold this file together:
   - a value is called سليم only when the app has a grounded band for it; no band means no verdict,
     never a green tick that means nothing;
   - a sensor the car does not answer is named as not given by this car, never shown as 0 or blank;
   - nothing here claims to measure what OBD-II cannot see: a plug, compression, oil, pads, tyres. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  const supportedSet = () => {
    const s = SAD.session && SAD.session.info && SAD.session.info.supported;
    return s && s.length ? new Set(s.map((x) => String(x).toUpperCase())) : null;
  };
  const bandText = (p) => {
    const w = p.warn; if (!w || (w[0] == null && w[1] == null)) return '';
    if (w[0] != null && w[1] != null) return T('expected ' + w[0] + ' to ' + w[1], 'المتوقع من ' + w[0] + ' لـ ' + w[1]);
    if (w[1] != null) return T('expected below ' + w[1], 'المتوقع أقل من ' + w[1]);
    return T('expected above ' + w[0], 'المتوقع أعلى من ' + w[0]);
  };
  /* a rule of thumb, never a verdict: it only holds at idle, and it moves with throttle, load and altitude.
     The cell keeps the short form; the sentence lives under the table so the row stays one line high. */
  const HINTS = {
    '0B': {
      short: ['about 30-40 kPa at idle', 'حوالي ٣٠–٤٠ kPa على السلانسية'],
      long: ['Why 30-40 kPa at idle: on a healthy engine at Cairo altitude, idle manifold pressure sits roughly there, and a reading near 100 kPa at idle means almost no vacuum. It is not a verdict because the number moves with throttle, load and altitude: 34 kPa at idle and 95 kPa at full throttle are both normal on the same car.',
        'ليه ٣٠–٤٠ kPa على السلانسية: على محرك سليم في ارتفاع القاهرة، ضغط المانيفولد على السلانسية بيبقى في الحدود دي تقريباً، وقراءة قرب ١٠٠ kPa على السلانسية معناها مفيش تفريغ تقريباً. وهي مش حكم لأن الرقم بيتغير مع البوابة والحمل والارتفاع: ٣٤ kPa على السلانسية و٩٥ kPa على البوابة بالآخر الاتنين طبيعيين على نفس العربية.']
    }
  };
  const hintShort = (p) => (HINTS[p.id] ? T(HINTS[p.id].short[0], HINTS[p.id].short[1]) : '');
  function hintNotes() {
    const ids = Object.keys(HINTS).filter((id) => SAD.PIDS.some((p) => p.id === id));
    if (!ids.length) return '';
    return ids.map((id) => `<p class="muted small" style="margin:.45rem 0 0"><bdi dir="auto"><b>${esc(SAD.L(SAD.pidById(id)))}</b></bdi>: ${esc(T(HINTS[id].long[0], HINTS[id].long[1]))}</p>`).join('');
  }

  function verdict(p, v) {
    if (v == null) return { k: 'wait', ar: 'مفيش قراءة لسه', en: 'no reading yet', cls: '' };
    const w = p.warn;
    if (!w || (w[0] == null && w[1] == null)) return { k: 'noband', ar: 'مفيش نطاق مرجعي', en: 'no reference band', cls: '' };
    const out = (w[0] != null && v < w[0]) || (w[1] != null && v > w[1]);
    return out ? { k: 'out', ar: 'خارج المعدل', en: 'out of range', cls: 'bad' } : { k: 'ok', ar: 'سليم', en: 'within range', cls: 'good' };
  }

  function rowsHTML() {
    const live = SAD.liveIsLive();
    const sup = supportedSet();
    const sel = new Set(SAD.livePidList());
    const rows = SAD.PIDS.filter((p) => p.kind !== 'bits' && p.kind !== 'enum').map((p) => {
      const given = sup ? sup.has(p.id) : null;
      const v = SAD.live.last[p.id];
      const vd = verdict(p, v);
      const chip = !live && v != null
        ? `<span class="chip">${T('stopped', 'القراءة وقفت')}</span>`
        : given === false
        ? `<span class="chip">${T('this car does not give it', 'عربيتك مش بتديه')}</span>`
        : vd.k === 'wait'
          ? `<span class="chip">${given === true && !sel.has(p.id) ? T('supported, not being read now', 'مدعوم، مش مقروء دلوقتي') : T('no reading yet', 'مفيش قراءة لسه')}</span>`
          : `<span class="chip ${vd.cls}">${esc(T(vd.en, vd.ar))}</span>`;
      const val = given === false ? '—' : (v == null ? '—' : SAD.n(v, Math.abs(v) < 100 ? 1 : 0) + ' ' + p.unit);
      const dim = (!live && v != null) ? ' class="muted"' : '';
      return `<tr${dim}><td>${esc(SAD.L(p))}</td><td><b>${esc(val)}</b></td><td>${chip}</td><td class="muted small">${esc(bandText(p) || hintShort(p))}</td></tr>`;
    }).join('');
    return rows;
  }
  function allReadings() {
    if (!SAD.session) return '';
    const sup = supportedSet();
    const sel = new Set(SAD.livePidList());
    const notGiven = sup ? SAD.PIDS.filter((p) => !sup.has(p.id) && p.kind !== 'bits' && p.kind !== 'enum') : [];
    return `<section class="card" id="allread"><h3>${T('Every reading, and what your car gives', 'كل القراءات، وعربيتك بتدي إيه')}</h3>
      <p class="muted small">${T('A reading is called clean only where the app has a reference band for it. No band means no verdict: the number is still real, it just has no line to judge it against. A sensor this car does not answer is named, never shown as zero.', 'القراءة بتتسمى «سليم» بس لما التطبيق عنده نطاق مرجعي ليها. مفيش نطاق يعني مفيش حكم: الرقم حقيقي بس مفيش خط نقيس عليه. والحساس اللي العربية مش بترد عليه بيتسمى، ومش بيتعرض صفر.')}</p>
      ${sup ? '' : `<p class="note warn">${T('The car has not reported which readings it supports yet. Reconnect the adapter and the list fills itself.', 'العربية لسه ما قالتش بتدعم أنهي قراءات. افصل الوصلة ووصلها تاني والقايمة هتتملى.')}</p>`}
      <div class="tablewrap"><table><thead><tr><th>${T('Reading', 'القراءة')}</th><th>${T('Value', 'القيمة')}</th><th>${T('Verdict', 'الحكم')}</th><th>${T('Reference', 'المرجع')}</th></tr></thead><tbody>${rowsHTML()}</tbody></table></div>
      ${notGiven.length ? `<p class="muted small" style="margin-top:.5rem">${T('Sensors this car does not give (' + notGiven.length + '): ', 'حساسات عربيتك مش بتديها (' + notGiven.length + '): ')}${notGiven.map((p) => esc(SAD.L(p))).join('، ')}. ${T('The adapter is not at fault: the car answers only what it was built to answer.', 'الوصلة مش السبب: العربية بترد على اللي اتبنت عشان ترد عليه بس.')}</p>` : ''}
      ${hintNotes()}
      <div class="row wrap noprint" style="margin-top:.5rem">${sup && SAD.PIDS.some((p) => sup.has(p.id) && !sel.has(p.id) && p.kind !== 'bits' && p.kind !== 'enum') ? `<button class="btn sm" id="readall">${T('Read every reading this car gives', 'اقرا كل اللي العربية بتديه')}</button>` : ''}</div></section>`;
  }

  /* acceleration from vehicle speed over time. 1 km/h resolution, so the number is a guide. */
  function accelCard() {
    if (!SAD.session) return '';
    const tk = (SAD.live.ticks || []).filter((x) => x.v && x.v['0D'] != null);
    const runs = [];
    for (let i = 0; i < tk.length; i++) {
      if (tk[i].v['0D'] > 3) continue;
      for (let j = i + 1; j < tk.length; j++) {
        const s = tk[j].v['0D'];
        if (s >= 100) { runs.push({ from: tk[i].t, to: tk[j].t, s0: tk[i].v['0D'], s1: s }); break; }
        if (tk[j].t - tk[i].t > 45000) break;
      }
    }
    const best = runs.sort((a, b) => (a.to - a.from) - (b.to - b.from))[0];
    /* a pull: 40 to 80 km/h in one gear, the number that survives a 1 km/h speed signal best */
    let pull = null;
    for (let i = 0; i < tk.length; i++) {
      if (tk[i].v['0D'] < 38 || tk[i].v['0D'] > 42) continue;
      for (let j = i + 1; j < tk.length; j++) {
        if (tk[j].v['0D'] >= 80) { const d = tk[j].t - tk[i].t; if (d < 30000 && (!pull || d < pull.d)) pull = { d, rpm0: tk[i].v['0C'], rpm1: tk[j].v['0C'] }; break; }
        if (tk[j].t - tk[i].t > 30000) break;
      }
    }
    const rows = [];
    if (best) rows.push(`<div class="stat"><b>${(best.to - best.from) / 1000 < 10 ? ((best.to - best.from) / 1000).toFixed(1) : Math.round((best.to - best.from) / 1000)}</b><span>${T('0-100 km/h, seconds', '٠-١٠٠ كم/س، ثانية')}</span></div>`);
    if (pull) rows.push(`<div class="stat"><b>${(pull.d / 1000).toFixed(1)}</b><span>${T('40-80 km/h pull, seconds', 'سحب ٤٠-٨٠ كم/س، ثانية')}</span></div>`);
    return `<section class="card"><h3>${T('Acceleration', 'التسارع')}</h3><div id="accbox">
      ${rows.length ? `<div class="stat-row">${rows.join('')}</div>` : `<p class="muted">${T('No run recorded yet. Stand still, then accelerate at full throttle and keep the screen open: the app needs the speed reading from the car, so this only works while connected.', 'مفيش مشوار متسجل لسه. قف ثابت وبعدين اسحب على الآخر وسيب الشاشة مفتوحة: التطبيق محتاج قراءة السرعة من العربية، فده بيشتغل وهو متصل بس.')}</p>`}
      <p class="muted small">${T('Approximate by construction: the car sends speed in whole km/h, and the adapter refreshes about once a second, so the real time can differ by up to half a second. There is no G-force here: the phone is not strapped to the car and the speed signal cannot give it.', 'تقريبي بطبيعته: العربية بتبعت السرعة بأرقام صحيحة بالكيلومتر في الساعة، والوصلة بتتحدث حوالي مرة كل ثانية، فالزمن الحقيقي ممكن يختلف بنص ثانية. ومفيش هنا قوة تسارع G: الموبايل مش مربوط بالعربية وإشارة السرعة مش بتديها.')}</p></div></section>`;
  }

  const CANNOT = [
    ['plug gap or plug condition', 'فتحة البوجيه أو حالته',
      'Nothing reads a plug. The most the app can show is a misfire counter (Mode 6) or a misfire code, and the plug itself has to come out and be looked at.',
      'مفيش حاجة بتقرا البوجيه. أقصى دليل عندنا عدّاد الميسفاير في مود ٦ أو كود ميسفاير. والبوجيه نفسه لازم يتفك ويتشاف بعينك.'],
    ['compression', 'الكبس',
      'Compression is measured with a gauge screwed into the plug hole. Nothing on the diagnostic socket reports it.',
      'الكبس بيتقاس بجهاز كبس في مكان البوجيه. مفيش حاجة على فيشة التشخيص بتقول رقمه.'],
    ['oil condition', 'حالة الزيت',
      'Oil temperature is read. Oil condition and how much life is left are not: the dipstick and the service book are the answer.',
      'حرارة الزيت بتتقرا. أما حالة الزيت وعمره الباقي فمش بتتقرا: المقاس والكتيب هما الجواب.'],
    ['brake pads and discs', 'تيل الفرامل والأقراص',
      'The wheel has to come off to see the pads and discs. Some cars have a pad wear sensor, and that only lights a lamp: it does not say how much pad is left.',
      'العجلة لازم تتفك عشان تشوف التيل والأقراص. وفي عربيات فيها حساس تآكل للتيل، وده بينوّر لمبة بس، ومش بيقول التيل فاضل فيه كام.'],
    ['tyre condition and tread', 'حالة الكاوتش ونقشته',
      'Some cars report tyre pressure. Tread depth and the state of the sidewall never reach the diagnostic socket.',
      'بعض العربيات بتبلّغ عن ضغط الكاوتش. أما النقشة وحالة الجناب فمش بتوصل لفيشة التشخيص.']
  ];

  function cannotCard() {
    return `<section class="card"><h3>${T('What OBD cannot measure at all', 'اللي OBD مش بيقيسه خالص')}</h3>
      <p class="muted small">${T('This app reads what the car computer knows. The five below are physical: no adapter at any price reads them from the socket, and any app that shows a number for one of them is guessing.', 'التطبيق ده بيقرا اللي كمبيوتر العربية عارفه. الخمسة اللي تحت مادية: مفيش وصلة تشخيص بأي سعر بتقراها من الفيشة، وأي تطبيق بيعرض رقم لواحد منهم بيبقى بيخمّن.')}</p>
      ${CANNOT.map(([en, ar, why, whyAr]) => `<div class="acard"><div class="ac-head"><span>${esc(T(en, ar))}</span><span class="chip">${T('physical check', 'فحص يدوي')}</span></div><p class="muted small" style="margin:.2rem 0 0">${esc(T(why, whyAr))}</p></div>`).join('')}</section>`;
  }

  /* Numbers that stopped updating must never look live: this card says the reading stopped, when it
     stopped, and offers the one button that reconnects and reads again. */
  function liveStateCard() {
    const st = SAD.liveStale();
    if (SAD.liveIsLive()) {
      const secs = Math.max(1, Math.round(st / 1000));
      return `<section class="card good" id="livestate" style="animation:none">
        <h3>${T('Reading now', 'القراءة شغالة')}</h3>
        <p class="small" style="margin:0">${T('Last update ' + secs + ' s ago', 'آخر تحديث قبل ' + SAD.arCount(secs, { one: 'ثانية واحدة', two: 'ثانيتين', few: 'ثواني', many: 'ثانية' }))}</p>
        ${SAD.awakeNow() ? `<p class="muted small" style="margin:.3rem 0 0">${T('The screen stays on while reading.', 'الشاشة هتفضل شغالة طول القراءة.')}</p>` : ''}
      </section>`;
    }
    const since = SAD.live.lastT ? (SAD.fmtDate ? SAD.fmtDate(SAD.live.lastT) : new Date(SAD.live.lastT).toLocaleTimeString()) : null;
    return `<section class="card warn" id="livestate" style="animation:none">
      <h3>${T('The reading has stopped', 'القراءة وقفت')}</h3>
      <p>${SAD.session
        ? T('The numbers below are the last ones the car sent, and they are greyed out because they are not updating now.', 'الأرقام اللي تحت هي آخر حاجة العربية بعتتها، ومطفيّة لأنها مش بتتحدث دلوقتي.')
        : T('The adapter is not connected. The numbers below are the last ones the car sent, and they are not live.', 'الوصلة مش متوصلة. الأرقام اللي تحت هي آخر حاجة العربية بعتتها، ومش حية.')}</p>
      ${since ? `<p class="muted small">${T('Last update:', 'آخر تحديث:')} ${esc(since)}</p>` : ''}
      <div class="row wrap noprint"><a class="btn primary" href="#/connect">${T('Connect again and read', 'اتصل تاني واقرا')}</a></div>
    </section>`;
  }

  const origLive = V.live;
  if (origLive) V.live = function (root, arg) {
    origLive(root, arg);
    if (!SAD.session) return;
    /* the stopped/reading card goes first, above the gauges, so it is the first thing seen,
       and the numbers themselves fade while they are not updating */
    /* below the screen title, above the gauges: same place and same weight in both states */
    const head = root.querySelector('.row.between');
    if (head) head.insertAdjacentHTML('afterend', liveStateCard()); else root.insertAdjacentHTML('afterbegin', liveStateCard());
    root.classList.toggle('reading-stopped', !SAD.liveIsLive());
    root.insertAdjacentHTML('beforeend', allReadings() + accelCard() + cannotCard());
    const prev = SAD.views._live;
    SAD.views._live = function () {
      if (prev) { try { prev(); } catch (e) { /* silent: a previous handler: the new one still runs */ } }
      const tb = document.querySelector('#allread tbody'); if (tb) tb.innerHTML = rowsHTML();
      const ls = document.querySelector('#livestate');
      if (ls) { const box = document.createElement('div'); box.innerHTML = liveStateCard(); const inner = box.firstElementChild; if (inner) ls.replaceWith(inner); }
      const ab = document.querySelector('#accbox');
      if (ab) { const box = document.createElement('div'); box.innerHTML = accelCard(); const inner = box.querySelector('#accbox'); if (inner) ab.innerHTML = inner.innerHTML; }
    };
    const b = $('#readall', root);
    if (b) b.addEventListener('click', () => {
      const sup = supportedSet(); if (!sup) return;
      const set = new Set(SAD.live.pids);
      SAD.PIDS.forEach((p) => { if (sup.has(p.id) && p.kind !== 'bits' && p.kind !== 'enum') { set.add(p.id); SAD.live.extra.delete(p.id); } });
      SAD.live.pids = Array.from(set);
      SAD.toast(T('Reading every supported sensor. Refresh gets slower on a real adapter.', 'بيقرا كل الحساسات المدعومة. التحديث بيبطأ على وصلة حقيقية.'));
      SAD.render();
    });
  };

  /* Mode 6 misfire counters are evidence toward a cylinder, not a measurement of the plug. */
  const origM06 = SAD.mode06Card;
  if (origM06) SAD.mode06Card = function (r) {
    const html = origM06(r);
    if (!r || !r.tests || !r.tests.length) return html;
    const mis = r.tests.filter((t) => t.mid >= 0xA1 && t.mid <= 0xAC);
    if (!mis.length) return html;
    const over = mis.filter((t) => t.value > t.max);
    return html.replace('</section>', `<div class="acard"><p style="margin:0 0 .2rem"><b>${T('What the misfire counters say', 'عدّادات الميسفاير بتقول إيه')}</b></p>
      <p class="muted small" style="margin:0">${over.length
        ? T('Cylinder ' + over.map((t) => (t.mid - 0xA0)).join(', ') + ' passed its own misfire limit. That points at that cylinder: plug, coil, injector or compression. It does not say which of them.', 'الأسطوانة ' + over.map((t) => (t.mid - 0xA0)).join('، ') + ' عدّت حد الميسفاير بتاعها. ده بيشاور على الأسطوانة دي: بوجيه أو كويل أو رشاش أو كبس. وهو مش بيقول أنهي فيهم.')
        : T('Every cylinder is inside its own misfire limit right now. A plug can still be worn; this only says the engine is not misfiring enough to count.', 'كل الأسطوانات في حدود الميسفاير بتاعتها دلوقتي. البوجيه ممكن يكون مستهلك برضه؛ ده بيقول بس إن المحرك مش بيعمل ميسفاير كفاية يتعد.')}</p>
      <p class="muted small" style="margin:.3rem 0 0">${T('These are real counters from the engine computer. They are evidence toward plugs or coils, not a measurement of a plug.', 'دي عدّادات حقيقية من كمبيوتر المحرك. هي دليل على البوجيهات أو الكويلات، مش قياس للبوجيه نفسه.')}</p></div></section>`);
  };
})();
