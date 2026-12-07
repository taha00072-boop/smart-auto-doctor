/* Dashboard lights: the user photographs the cluster, then taps the lamps that are lit.
   The app answers with what each lamp means and what to do about it, from its own data.
   Nothing here reads the picture: no vision model, no upload, no network. The photo stays
   on this phone in IndexedDB and never leaves it. */
(function () {
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc;
  const IC = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ST = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const GLYPH = {
    mil: IC(`<path d="M4 14v-3l3-1 2-3h5l2 3h4v5h-2" ${ST}/><circle cx="12" cy="15" r="1.4" ${ST}/>`),
    oil: IC(`<path d="M4 13h9l4-2h3v4H4z" ${ST}/><path d="M7 13V9h4v4" ${ST}/><path d="M9 7h4" ${ST}/>`),
    bat: IC(`<rect x="3" y="8" width="18" height="9" rx="2" ${ST}/><path d="M7 8V6h3v2M14 8V6h3v2M8 12.5h3M15.5 12.5h2" ${ST}/>`),
    temp: IC(`<path d="M10 4a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0z" ${ST}/><path d="M12 9v6" ${ST}/>`),
    brake: IC(`<circle cx="12" cy="12" r="8.5" ${ST}/><path d="M12 7v6M12 16.2v.2" ${ST}/>`),
    abs: IC(`<circle cx="12" cy="12" r="8.5" ${ST}/><path d="M8 14l1.2-4h1.1l1 2.4L12.4 10h1.1L14.6 14M16.4 10h1.6v4" ${ST}/>`),
    tyre: IC(`<path d="M5 16a7 7 0 1 1 14 0" ${ST}/><path d="M5 16h14M9 16v2M15 16v2M12 3v3" ${ST}/>`),
    airbag: IC(`<circle cx="12" cy="8" r="3" ${ST}/><path d="M6 21c0-4 2.7-6 6-6s6 2 6 6" ${ST}/><path d="M18 5l2-2M20 9h2" ${ST}/>`),
    eps: IC(`<circle cx="12" cy="12" r="8.5" ${ST}/><circle cx="12" cy="12" r="2.4" ${ST}/><path d="M12 3.5v6M4.5 15l6-2M19.5 15l-6-2" ${ST}/>`),
    gear: IC(`<path d="M7 4v16M12 4v10M17 4v10M7 9h10M12 14h5" ${ST}/><circle cx="17" cy="17.5" r="2.2" ${ST}/>`),
    tc: IC(`<path d="M4 15h3l2-3h6l2 3h3" ${ST}/><circle cx="7.5" cy="17.5" r="1.6" ${ST}/><circle cx="16.5" cy="17.5" r="1.6" ${ST}/><path d="M3 10l2-2M8 9L10 7" ${ST}/>`),
    glow: IC(`<path d="M8 3v7M12 2v8M16 3v7" ${ST}/><path d="M6 13h12v3a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z" ${ST}/>`)
  };
  /* twelve lamps, the ones that actually show up. Every meaning is the plain reading of the
     lamp; nothing here names a part to replace and nothing here is a diagnosis. */
  const LAMPS = [
    { id: 'mil', g: 'mil', sev: 'soon', ar: 'لمبة المحرك', en: 'Check engine',
      mar: 'الكمبيوتر لقى حاجة مش مظبوطة في الموتور أو الانبعاثات وسجّلها. طول ما اللمبة ثابتة مش معناها إن العربية هتقف دلوقتي.',
      men: 'The engine computer found something out of range in the engine or emissions and stored it. A steady lamp does not mean the car is about to stop.',
      car: ['حساس مش مبين قراءة مظبوطة', 'خلل في الاشتعال أو البنزين', 'تهوية أو خرطوم مفكوك'],
      cen: ['A sensor reading out of range', 'An ignition or fuelling fault', 'A loose hose or a small air leak'],
      kar: 'اقرا الأكواد من شاشة التشخيص في التطبيق. الكود هو اللي بيقول الحكاية، واللمبة لوحدها لأ.',
      ken: 'Read the codes on the app\'s diagnose screen. The code tells the story; the lamp on its own does not.' },
    { id: 'oil', g: 'oil', sev: 'stop', ar: 'ضغط الزيت', en: 'Oil pressure',
      mar: 'ضغط زيت الموتور واطي. ده أخطر لمبة في الطابلوه: الزيت هو اللي بيمنع الموتور إنه يلحم على بعضه.',
      men: 'Engine oil pressure is low. This is the most serious lamp on the cluster: oil is what keeps the engine from grinding itself apart.',
      car: ['زيت ناقص', 'طرمبة الزيت تعبانة', 'حساس الضغط نفسه بايظ'],
      cen: ['Low oil level', 'A weak oil pump', 'A faulty pressure sensor'],
      kar: 'اقف في أمان واقفل الموتور، وبعد ما يبرد شوف مقياس الزيت. متكملش سواقة واللمبة منوّرة.',
      ken: 'Stop somewhere safe and switch the engine off, then check the dipstick when it is cool. Do not keep driving with the lamp on.' },
    { id: 'bat', g: 'bat', sev: 'soon', ar: 'البطارية والشحن', en: 'Battery charging',
      mar: 'الدينامو مش بيشحن البطارية زي اللازم. العربية هتفضل ماشية على اللي في البطارية لحد ما تقف.',
      men: 'The alternator is not charging the battery properly. The car runs on whatever is left in the battery until it stops.',
      car: ['سير الدينامو مرتخي أو مقطوع', 'الدينامو نفسه', 'البطارية أو الأطراف بايظة'],
      cen: ['A loose or broken alternator belt', 'The alternator itself', 'The battery or its terminals'],
      kar: 'لو السير مقطوع ده واضح بالعين. غير كده روح لحد بتاع بطاريات يقيس الشحن، ومتشغّلش أجهزة زيادة.',
      ken: 'A broken belt is visible by eye. Otherwise have a battery shop measure the charging, and switch off extra electrics meanwhile.' },
    { id: 'temp', g: 'temp', sev: 'stop', ar: 'حرارة الموتور', en: 'Coolant temperature',
      mar: 'حرارة الموتور عدّت الحد. لو كمّلت واللمبة حمرا الموتور ممكن يتلف.',
      men: 'Engine temperature is past its limit. Driving on with a red lamp can destroy the engine.',
      car: ['مياه أو مبرد ناقص', 'تسريب في دورة التبريد', 'الترموستات أو مروحة التبريد'],
      cen: ['Low coolant', 'A leak in the cooling system', 'The thermostat or the cooling fan'],
      kar: 'اقف فورًا وسيب الموتور يبرد قبل ما تفتح أي غطاء. شوف مستوى المبرد بعد ما يبرد خالص.',
      ken: 'Stop at once and let it cool before opening any cap. Check the coolant level once it is fully cold.' },
    { id: 'brake', g: 'brake', sev: 'stop', ar: 'الفرامل', en: 'Brake system',
      mar: 'في مشكلة في دورة الفرامل نفسها (مش فرامل اليد). لو الدواسة واطية أو طرية متسوقش.',
      men: 'Something is wrong in the brake circuit itself (not the parking brake). If the pedal is low or soft, do not drive.',
      car: ['زيت فرامل ناقص أو تسريب', 'تيل أو أقراص خلصانة', 'حساس أو مفتاح فرامل اليد'],
      cen: ['Low or leaking brake fluid', 'Worn pads or discs', 'A sensor or the handbrake switch'],
      kar: 'بص على مستوى زيت الفرامل. لو ناقص أو الدواسة طرية: عربية إنقاذ، مش سواقة.',
      ken: 'Check the brake fluid level. If it is low or the pedal is soft, call a tow, do not drive.' },
    { id: 'abs', g: 'abs', sev: 'soon', ar: 'الفرامل المانعة للانغلاق', en: 'ABS',
      mar: 'الفرامل شغالة عادي، بس ABS مش هيمنع الانغلاق في الفرملة القوية.',
      men: 'The brakes still work, but ABS will not stop the wheels locking in a hard stop.',
      car: ['حساس سرعة على عجلة', 'سلك الحساس مقطوع', 'وحدة ABS'],
      cen: ['A wheel speed sensor', 'A damaged sensor wire', 'The ABS unit'],
      kar: 'جرّب فرملة هادية في مكان فاضي وشوف لو العجل بيزحلق. الفحص بيقول أنهي عجلة.',
      ken: 'Try a gentle stop in an empty place and see whether a wheel locks. A scan shows which wheel it is.' },
    { id: 'tyre', g: 'tyre', sev: 'soon', ar: 'ضغط الكاوتش', en: 'Tyre pressure',
      mar: 'كاوتش واحد أو أكتر ضغطه واطي عن اللي العربية متوقعة.',
      men: 'One or more tyres are below the pressure the car expects.',
      car: ['نقص طبيعي مع الوقت', 'خرم صغير أو مسمار', 'حساس ضغط بايظ'],
      cen: ['Normal loss over time', 'A small puncture or a nail', 'A faulty pressure sensor'],
      kar: 'قيس الضغط بمقياس في محطة. لو ناقص زوّده، ولو بيرجع تاني يبقى فيه خرم.',
      ken: 'Check the pressure with a gauge at a station. Top it up, and if it drops again there is a puncture.' },
    { id: 'airbag', g: 'airbag', sev: 'soon', ar: 'الوسائد الهوائية', en: 'Airbag (SRS)',
      mar: 'نظام الوسائد الهوائية مش جاهز. العربية ماشية عادي، بس الوسادة ممكن متفتحش في حادثة.',
      men: 'The airbag system is not armed. The car drives normally, but a bag may not fire in a crash.',
      car: ['فيشة تحت الكرسي مفكوكة', 'حساس صدمة', 'وحدة SRS'],
      cen: ['A connector under a seat', 'A crash sensor', 'The SRS unit'],
      kar: 'بص على الفيش اللي تحت الكراسي الأول. لو كله متوصل، الفحص بيقول الحكاية.',
      ken: 'Check the connectors under the seats first. If they are all connected, a scan tells the rest.' },
    { id: 'eps', g: 'eps', sev: 'soon', ar: 'الدركسيون الكهربا', en: 'Power steering',
      mar: 'الباور الكهربا مش مساعد زي اللازم، فالدركسيون بيبقى أتقل في اللف.',
      men: 'Electric power steering is not helping as it should, so the wheel feels heavier to turn.',
      car: ['حساس عزم الدركسيون', 'موتور الباور', 'البطارية ضعيفة'],
      cen: ['The steering torque sensor', 'The power steering motor', 'A weak battery'],
      kar: 'لاحظ لو الدركسيون بقى تقيل في اللف على مكان فاضي. الفحص بيقول لو الحساس ولا الموتور.',
      ken: 'Notice whether the wheel is heavy when turning in an empty place. A scan separates the sensor from the motor.' },
    { id: 'gear', g: 'gear', sev: 'soon', ar: 'الفتيس', en: 'Transmission',
      mar: 'كمبيوتر الفتيس سجّل مشكلة، وممكن تحس بنتشة أو تأخير في النقل.',
      men: 'The gearbox computer stored a fault; you may feel a jerk or a delay in shifting.',
      car: ['زيت فتيس محتاج تغيير', 'حساس سرعة أو ضغط', 'مشكلة في الكلتش أو السولينويد'],
      cen: ['Gearbox oil due for a change', 'A speed or pressure sensor', 'A clutch or solenoid issue'],
      kar: 'لو النقل بقى بينتش متقرصش. الفحص بيقرا أكواد الفتيس لوحده في غالب العربيات.',
      ken: 'If shifting is jerky, do not push it. A scan reads the gearbox codes on most cars.' },
    { id: 'tc', g: 'tc', sev: 'watch', ar: 'التحكم في الجر', en: 'Traction control',
      mar: 'التحكم في الجر اتفصل. اللمبة المنوّرة على طول معناها إن النظام مش شغال، مش إنه بيشتغل.',
      men: 'Traction control is off. A lamp that stays on means the system is not working, not that it is working.',
      car: ['زرار الفصل متداس', 'حساس عجلة', 'خلل في الموتور بيأثر عليه'],
      cen: ['The switch was pressed', 'A wheel sensor', 'An engine fault affecting it'],
      kar: 'دوس زرار الفصل مرة وشوف لو اللمبة طفت. لو رجعت، الفحص بيقول السبب.',
      ken: 'Press the switch once and see whether the lamp goes out. If it comes back, a scan shows why.' },
    { id: 'glow', g: 'glow', sev: 'watch', ar: 'شمعة التوهج (ديزل)', en: 'Glow plug (diesel)',
      mar: 'في عربيات الديزل: التسخين الأولي مش مظبوط. في البرد الدوارة بتبقى أصعب.',
      men: 'On a diesel: pre-heating is not right, so cold starts are harder.',
      car: ['شمعة توهج واحدة بايظة', 'ريلاي التوهج', 'حساس حرارة'],
      cen: ['One failed glow plug', 'The glow relay', 'A temperature sensor'],
      kar: 'لو الدوارة في البرد بقت تقيلة واللمبة بتفضل شوية، الفحص بيقول أنهي شمعة.',
      ken: 'If cold starts got heavy and the lamp lingers, a scan names the plug.' }
  ];
  const SEV = { stop: { c: 'bad', ar: 'توقف فورًا', en: 'Stop now' }, soon: { c: 'warn', ar: 'روح لميكانيكي قريب', en: 'See a mechanic soon' }, watch: { c: 'ok', ar: 'كمّل واتابعه', en: 'Carry on and watch it' } };
  const byId = (id) => LAMPS.find((l) => l.id === id) || null;
  const name = (l) => T(l.en, l.ar), meaning = (l) => T(l.men, l.mar), causes = (l) => { const a = T(l.cen, l.car); return Array.isArray(a) ? a.join(T(', ', '\u060c ')) : a; }, check = (l) => T(l.ken, l.kar);

  /* ---- the phone's own store: the picture never goes anywhere ---- */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('sad-photos', 1);
        r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('shots')) d.createObjectStore('shots', { keyPath: 'id' }); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
    return dbp;
  }
  async function putShot(rec) { try { const d = await db(); return await new Promise((res, rej) => { const tx = d.transaction('shots', 'readwrite'); tx.objectStore('shots').put(rec); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); }); } catch (e) { return false; } }
  async function getShot(id) { try { const d = await db(); return await new Promise((res) => { const tx = d.transaction('shots', 'readonly'); const q = tx.objectStore('shots').get(id); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch (e) { return null; } }

  /* the log keeps the id, the lamps and the date, never the bytes: the picture lives in IndexedDB */
  function logShot(rec) {
    SAD.db.photos = SAD.db.photos || [];
    SAD.db.photos.push({ id: rec.id, kind: rec.kind, lights: rec.lights.slice(), ts: rec.ts, vehicleId: rec.vehicleId || null });
    if (SAD.db.photos.length > 60) SAD.db.photos = SAD.db.photos.slice(-60);
    SAD.save && SAD.save();
  }
  SAD.dashcam = {
    lamps: LAMPS,
    sev: SEV,
    meaningOf: (id) => { const l = byId(id); return l ? { name: name(l), sev: l.sev, decision: T(SEV[l.sev].en, SEV[l.sev].ar), meaning: meaning(l), causes: causes(l), check: check(l) } : null; },
    async last() { const a = (SAD.db.photos || []).slice(-1)[0]; return a ? await getShot(a.id) : null; },
    /* the store is shared: other screens save their own pictures with their own kind */
    put: putShot,
    get: getShot,
    drop: async (id) => { try { const d = await db(); return await new Promise((res) => { const tx = d.transaction('shots', 'readwrite'); tx.objectStore('shots').delete(id); tx.oncomplete = () => res(true); tx.onerror = () => res(false); }); } catch (e) { return false; } }
  };

  /* ---- the sheet ---- */
  let host = null, state = null, url = null;
  function el(h) { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild; }
  function revoke() { if (url) { try { URL.revokeObjectURL(url); } catch (e) {} url = null; } }
  function close() { revoke(); if (host) host.remove(); host = null; state = null; document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') close(); }

  function shell() {
    return `<div class="dc-bg" id="dc-bg"><div class="dc" role="dialog" aria-modal="true" aria-label="${esc(T('Your problem in a photo', 'صور مشكلتك'))}">
      <div class="dc-hd"><b>${T('Your problem in a photo', 'صور مشكلتك')}</b><button type="button" class="dc-x" id="dc-x" aria-label="${esc(T('Close', 'إغلاق'))}">✕</button></div>
      <div class="dc-body" id="dc-body"></div></div></div>`;
  }
  const PRIV = () => T('The picture is saved on this phone only and never leaves it. Nothing is uploaded.', 'الصورة بتتحفظ على التليفون ده بس وعمرها ما بتطلع منه. مفيش أي حاجة بتترفع.');

  function render() {
    const b = document.getElementById('dc-body'); if (!b) return;
    if (!state) {
      b.innerHTML = `<button type="button" class="dc-shot" id="dc-pick">
          <span class="dc-ic">${GLYPH.mil}</span>
          <b>${T('Photograph your dashboard', 'صوّر الطابلوه')}</b>
          <small>${T('or pick a photo from the gallery', 'أو اختار صورة من المعرض')}</small>
        </button>
        <p class="dc-priv">${esc(PRIV())}</p>
        <input type="file" id="dc-file" accept="image/*" capture="environment" hidden>`;
      document.getElementById('dc-pick').addEventListener('click', () => document.getElementById('dc-file').click());
      document.getElementById('dc-file').addEventListener('change', onFile);
      return;
    }
    if (state.step === 'pick') {
      const sel = state.sel || (state.sel = []);
      b.innerHTML = `<div class="dc-prev"><img alt="" src="${url}"></div>
        <p class="dc-lead">${esc(T('These are the common lamps in most cars. Your car may have other shapes, or fewer.', 'دي اللمبات الشائعة في أغلب العربيات، عربيتك ممكن يكون فيها أشكال تانية أو أنقص.'))}</p>
        <div class="dc-grid" id="dc-grid">${LAMPS.map((l) => `<button type="button" class="dc-l${sel.includes(l.id) ? ' on' : ''}" data-l="${l.id}">${GLYPH[l.g]}<span>${esc(name(l))}</span></button>`).join('')}
          <button type="button" class="dc-l dc-other" data-other><span class="q">؟</span><span>${esc(T('A lamp not in this list', 'لمبة مش في القايمة'))}</span></button></div>
        <div class="dc-acts"><button type="button" class="dc-go" id="dc-go" ${sel.length ? '' : 'disabled'}>${T('Show me what they mean', 'ورّيني معناها')}</button></div>
        <p class="dc-priv">${esc(PRIV())}</p>`;
      b.querySelectorAll('[data-l]').forEach((n) => n.addEventListener('click', () => {
        const id = n.dataset.l, i = sel.indexOf(id);
        if (i >= 0) sel.splice(i, 1); else sel.push(id);
        n.classList.toggle('on', sel.includes(id));
        const go = document.getElementById('dc-go'); if (go) go.disabled = !sel.length;
        SAD.beep && SAD.beep('tap');
      }));
      b.querySelector('[data-other]').addEventListener('click', () => { state.other = true; state.step = 'result'; state.sel = state.sel || []; render(); });
      document.getElementById('dc-go').addEventListener('click', () => { state.step = 'result'; render(); });
      return;
    }
    /* result */
    const sel = (state.sel || []).filter((id) => byId(id));
    const cards = sel.map((id) => {
      const l = byId(id), s = SEV[l.sev];
      return `<section class="dc-card ${s.c}">
        <div class="dc-t"><span class="dc-g">${GLYPH[l.g]}</span><div><b>${esc(name(l))}</b><i class="dc-sev">${esc(T(s.en, s.ar))}</i></div></div>
        <p class="dc-m">${esc(meaning(l))}</p>
        <div class="dc-dec"><span>${esc(T('What to do', 'القرار العملي'))}</span><b>${esc(T(s.en, s.ar))}</b></div>
        <dl class="dc-dl"><dt>${T('Common causes', 'الأسباب الشائعة')}</dt><dd>${esc(causes(l))}</dd><dt>${T('How to check', 'إزاي تتأكد')}</dt><dd>${esc(check(l))}</dd></dl>
      </section>`;
    }).join('');
    const other = state.other ? `<section class="dc-card watch"><div class="dc-t"><span class="dc-g">؟</span><div><b>${esc(T('A lamp not in this list', 'لمبة مش في القايمة'))}</b></div></div>
      <p class="dc-m">${esc(T('I only know the twelve common lamps. For anything else, describe the shape to the mechanic or send the photo to him: I will not guess at a lamp I do not know.', 'أنا عارف الـ12 لمبة الشائعة بس. لأي حاجة تانية، اوصف شكلها للميكانيكي أو ابعتله الصورة: مش هخمّن لمبة مش عارفها.'))}</p></section>` : '';
    b.innerHTML = `<p class="dc-fixed">${esc(T('These are the meanings of the lamps you picked, not a diagnosis of your car.', 'دي معاني اللمبات اللي انت اخترتها، مش تشخيص لعربيتك.'))}</p>
      ${cards}${other}
      <div class="dc-acts"><button type="button" class="dc-go" id="dc-save">${T('Save to the car report', 'احفظ في تقرير العربية')}</button>
        <button type="button" class="dc-alt" id="dc-print">${T('Print', 'اطبع')}</button>
        <button type="button" class="dc-alt" id="dc-back">${T('Change the lamps', 'غيّر اللمبات')}</button></div>
      <p class="dc-priv">${esc(PRIV())}</p>`;
    document.getElementById('dc-back').addEventListener('click', () => { state.step = 'pick'; state.other = false; render(); });
    document.getElementById('dc-print').addEventListener('click', () => printSheet());
    document.getElementById('dc-save').addEventListener('click', saveShot);
  }

  function onFile(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    revoke();
    url = URL.createObjectURL(f);
    state = { step: 'pick', file: f, sel: [], ts: Date.now() };
    render();
  }

  async function saveShot() {
    if (!state) return;
    const rec = { id: 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind: 'telltales', ts: state.ts || Date.now(), lights: (state.sel || []).slice(), vehicleId: (SAD.vehicle() || {}).id || null };
    const ok = state.file ? await putShot({ ...rec, blob: state.file }) : false;
    logShot(rec);
    /* a scan report already on the phone carries the lamps too, so the car's own report shows them */
    const sc = SAD.lastScan && SAD.lastScan(rec.vehicleId);
    if (sc) { sc.lights = rec.lights.slice(); sc.lightShot = rec.id; SAD.save && SAD.save(); }
    SAD.toast && SAD.toast(T('Saved on this phone' + (ok ? '' : ' (the picture could not be stored)'), 'اتحفظ على التليفون' + (ok ? '' : ' (الصورة مش اتخزنت)')));
  }

  function printSheet() {
    const sel = (state.sel || []).filter((id) => byId(id));
    const rows = sel.map((id) => { const l = byId(id), s = SEV[l.sev]; return `<tr><td><b>${esc(name(l))}</b></td><td>${esc(T(s.en, s.ar))}</td><td>${esc(meaning(l))}</td><td>${esc(check(l))}</td></tr>`; }).join('');
    const d = new Date();
    const box = el(`<section class="card report dc-print"><h1>${T('Dashboard lamps', 'لمبات الطابلوه')}</h1>
      <p>${esc(SAD.fmtDate ? SAD.fmtDate(d.getTime()) : d.toLocaleString())}</p>
      <p class="muted small">${esc(T('These are the meanings of the lamps the owner picked, not a diagnosis of the car.', 'دي معاني اللمبات اللي صاحب العربية اختارها، مش تشخيص للعربية.'))}</p>
      <table class="rtab"><thead><tr><th>${T('Lamp', 'اللمبة')}</th><th>${T('What to do', 'القرار')}</th><th>${T('Meaning', 'المعنى')}</th><th>${T('How to check', 'إزاي تتأكد')}</th></tr></thead><tbody>${rows}</tbody></table></section>`);
    box.id = 'dc-printbox';
    document.body.appendChild(box);
    try { window.print(); } finally { setTimeout(() => box.remove(), 800); }
  }

  SAD.dashcam.open = function () {
    if (host) return;
    host = el(shell()); document.body.appendChild(host);
    document.getElementById('dc-x').addEventListener('click', close);
    host.addEventListener('click', (e) => { if (e.target === host) close(); });
    document.addEventListener('keydown', onKey);
    state = null; render();
  };
  SAD.dashcam.close = close;
})();
