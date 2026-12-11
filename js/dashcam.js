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
      kar: 'اقرأ الأكواد من شاشة التشخيص في التطبيق. الكود هو اللي بيقول الحكاية، واللمبة لوحدها لأ.',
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
  function revoke() { if (url) { try { URL.revokeObjectURL(url); } catch (e) { /* silent: releasing a temporary URL: a leak at worst, nothing the person sees */ } url = null; } }
  function close() { revoke(); if (host) host.remove(); host = null; state = null; document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') close(); }

  function shell() {
    return `<div class="dc-bg" id="dc-bg"><div class="dc" role="dialog" aria-modal="true" aria-label="${esc(T('Your problem in a photo', 'صور مشكلتك'))}">
      <div class="dc-hd"><b>${T('Your problem in a photo', 'صور مشكلتك')}</b><button type="button" class="dc-x" id="dc-x" aria-label="${esc(T('Close', 'إغلاق'))}">✕</button></div>
      <div class="dc-body" id="dc-body"></div></div></div>`;
  }
  const PRIV = () => T('The picture is saved on this phone only and never leaves it. Nothing is uploaded.', 'الصورة بتتحفظ على التليفون ده بس وعمرها ما بتطلع منه. مفيش أي حاجة بتترفع.');
  /* the honest line: said plainly, in its own block, not whispered */
  const HONEST = () => T('The lamps you marked on your own photo. The app does not read the picture: it gives you the meaning of the lamp you marked, not a diagnosis of your car.',
    'اللمبات اللي انت علّمتها بنفسك على صورتك. التطبيق مش بيقرا الصورة: هو بيقولك معنى اللمبة اللي علّمتها، مش تشخيص لعربيتك.');

  /* the disclosure stays on the photo sheet, but as one quiet line: the full wording lives on
     the «كل اللمبات» screen */
  const QUIET = () => T('You marked these yourself on your own photo. The app does not read the picture.', 'انت علّمت اللمبات دي بنفسك على صورتك. التطبيق مش بيقرا الصورة.');
  const shortOf = (l) => { const m = meaning(l); const i = m.indexOf('. '); return i > 20 ? m.slice(0, i + 1) : m; };
  const sel = () => (state && state.sel) || [];
  const ar = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? few.replace('N', n) : many.replace('N', n));

  function markHtml(m, i) {
    const l = byId(m.id); if (!l) return '';
    const s = SEV[l.sev];
    return `<button type="button" class="dc-mk ${s.c}" data-mk="${i}" style="left:${m.x}%;top:${m.y}%" aria-label="${esc(name(l))}"><span class="dc-mki">${GLYPH[l.g]}</span><i class="dc-mkn">${i + 1}</i></button>`;
  }
  function hintText() {
    const a = state && state.armed ? byId(state.armed) : null;
    if (a) return T('Tap ' + name(a) + ' on the photo. Tap it again in the grid to unarm.', 'دوس على ' + name(a) + ' في الصورة. دوس عليها تاني في المربعات عشان تلغيها.');
    const n = sel().length;
    if (n) return T(n + ' marked. Tap a mark to remove it.', 'علّمت ' + ar(n, 'لمبة واحدة', 'لمبتين', 'N لمبات', 'N لمبة') + '. دوس على أي علامة عشان تشيلها.');
    return T('Pick the lamp, then tap it on the photo.', 'اختار اللمبة من تحت، وبعدها دوس عليها في الصورة.');
  }

  /* the lamps as a grid of big tiles: every lamp on one screen he can read at arm's length,
     and nothing that needs a sideways swipe with the hand holding the phone */
  function trayHtml() {
    const s = sel();
    return LAMPS.map((l) => {
      const i = s.findIndex((m) => m.id === l.id);
      const on = state.armed === l.id;
      return `<button type="button" class="dc-tile${on ? ' on' : ''}${i >= 0 ? ' pl' : ''}" data-l="${l.id}" aria-pressed="${on || i >= 0}"><span class="dc-tile-ic">${GLYPH[l.g]}</span><span class="dc-tile-nm">${esc(name(l))}</span>${i >= 0 ? `<i class="dc-tile-n">${i + 1}</i>` : ''}</button>`;
    }).join('') + `<button type="button" class="dc-tile dc-tile-other" data-other="1"><span class="dc-tile-ic"><span class="q">؟</span></span><span class="dc-tile-nm">${esc(T('A lamp not in this list', 'لمبة مش في القايمة'))}</span></button>`;
  }

  function paintMarks() {
    const box = document.getElementById('dc-mks');
    if (box) { box.innerHTML = sel().map((m, i) => markHtml(m, i)).join(''); if (state && state.syncScale) state.syncScale(); }
  }
  function paintChrome() {
    const t = document.getElementById('dc-grid'); if (t) t.innerHTML = trayHtml();
    const h = document.getElementById('dc-hint'); if (h) h.textContent = hintText();
    const g = document.getElementById('dc-go'); if (g) g.disabled = !sel().length;
  }

  function render() {
    const b = document.getElementById('dc-body'); if (!b) return;
    /* the sheet says what it is showing: the lamp list is not a photo screen */
    const hd = host && host.querySelector('.dc-hd b');
    if (hd) hd.textContent = (state && state.step === 'all') ? T('All twelve lamps', 'كل اللمبات') : T('Your problem in a photo', 'صور مشكلتك');
    /* a new step starts at the top: he scrolled down to reach the button, so the screen he
       opens must not land him in the middle of it */
    const stepKey = (state ? state.step : 'none') + ':' + (state && state.other ? '1' : '0');
    if (b.dataset.step !== stepKey) { b.dataset.step = stepKey; try { b.scrollTop = 0; } catch (e) { /* silent: scrolling is cosmetic */ } }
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
      b.innerHTML = `
        <div class="dc-stagewrap"><div class="dc-stage dc-stage-sm" id="dc-stage">
          <div class="dc-frame" id="dc-frame"><img alt="" id="dc-img" src="${url}"><div class="dc-mks" id="dc-mks">${sel().map((m, i) => markHtml(m, i)).join('')}</div></div>
        </div></div>
        <div class="dc-zrow">
          <button type="button" class="dc-zb" id="dc-zout" aria-label="${esc(T('Smaller', 'صغّر'))}">−</button>
          <span class="dc-zlbl" id="dc-zlbl">×1</span>
          <button type="button" class="dc-zb" id="dc-zin" aria-label="${esc(T('Bigger', 'كبّر'))}">+</button>
          <span class="dc-zsp"></span>
          <button type="button" class="dc-zb dc-zfull" id="dc-zfit">${T('Whole photo', 'كل الصورة')}</button>
          <button type="button" class="dc-zb dc-zfull dc-zre" id="dc-retake">${T('Another photo', 'صوّر تاني')}</button>
        </div>
        <p class="dc-hint" id="dc-hint">${esc(hintText())}</p>
        <div class="dc-gridwrap"><div class="dc-grid" id="dc-grid">${trayHtml()}</div></div>
        <div class="dc-acts">
          <button type="button" class="dc-go" id="dc-go" ${sel().length ? '' : 'disabled'}>${T('Show me what they mean', 'ورّيني معناها')}</button>
        </div>
        <p class="dc-quiet">${esc(QUIET())}</p>
        <button type="button" class="dc-all" id="dc-all"><span>${esc(T('All twelve lamps and what each one means', 'كل اللمبات ومعنى كل واحدة'))}</span><b aria-hidden="true">›</b></button>
        <p class="dc-priv">${esc(PRIV())}</p>
        <input type="file" id="dc-file2" accept="image/*" capture="environment" hidden>`;
      wireStage();
      const tray = document.getElementById('dc-grid');
      tray.addEventListener('click', (e) => {
        const o = e.target.closest('[data-other]');
        if (o) { state.other = true; state.step = 'result'; render(); return; }
        const c = e.target.closest('[data-l]'); if (!c) return;
        const id = c.dataset.l, i = sel().findIndex((m) => m.id === id);
        if (i >= 0) { sel().splice(i, 1); state.armed = null; paintMarks(); paintChrome(); SAD.beep && SAD.beep('tap'); return; }
        state.armed = state.armed === id ? null : id;
        paintChrome(); SAD.beep && SAD.beep('tap');
      });
      const allB = document.getElementById('dc-all');
      if (allB) allB.addEventListener('click', () => { state.prev = 'pick'; state.step = 'all'; render(); });
      document.getElementById('dc-go').addEventListener('click', () => { state.step = 'result'; render(); });
      const rt = document.getElementById('dc-retake');
      rt.addEventListener('click', () => document.getElementById('dc-file2').click());
      document.getElementById('dc-file2').addEventListener('change', onFile);
      return;
    }
    /* كل اللمبات: the twelve lamps with a short meaning each, readable any time without a photo */
    if (state.step === 'all') {
      b.innerHTML = `${state.prev ? `<button type="button" class="dc-alt" id="dc-allback">${T('Back', 'رجوع')}</button>` : ''}
        ${LAMPS.map((l) => `<section class="dc-li ${SEV[l.sev].c}">
          <div class="dc-lit"><span class="dc-lig">${GLYPH[l.g]}</span><div><b>${esc(name(l))}</b><i class="dc-sev">${esc(T(SEV[l.sev].en, SEV[l.sev].ar))}</i></div></div>
          <p class="dc-m">${esc(shortOf(l))}</p>
        </section>`).join('')}
        <p class="dc-honest">${esc(HONEST())}</p>
        <p class="dc-priv">${esc(PRIV())}</p>`;
      const allBack = document.getElementById('dc-allback');
      if (allBack) allBack.addEventListener('click', () => {
        if (state.prev) { state.step = state.prev; state.prev = null; render(); return; }
        state = null; render();
      });
      return;
    }

    /* result: his photo with his marks, then one card per mark, same numbers */
    const picked = sel().filter((m) => byId(m.id));
    const cards = picked.map((m, i) => {
      const l = byId(m.id), s = SEV[l.sev];
      return `<section class="dc-card ${s.c}">
        <div class="dc-t"><span class="dc-num">${i + 1}</span><div><b>${esc(name(l))}</b><i class="dc-sev">${esc(T(s.en, s.ar))}</i></div></div>
        <p class="dc-m">${esc(meaning(l))}</p>
        <div class="dc-dec"><span>${esc(T('What to do', 'القرار العملي'))}</span><b>${esc(T(s.en, s.ar))}</b></div>
        <dl class="dc-dl"><dt>${T('Common causes', 'الأسباب الشائعة')}</dt><dd>${esc(causes(l))}</dd><dt>${T('How to check', 'إزاي تتأكد')}</dt><dd>${esc(check(l))}</dd></dl>
      </section>`;
    }).join('');
    const other = state.other ? `<section class="dc-card watch"><div class="dc-t"><span class="dc-num">؟</span><div><b>${esc(T('A lamp not in this list', 'لمبة مش في القايمة'))}</b></div></div>
      <p class="dc-m">${esc(T('I only know the twelve common lamps. For anything else, describe the shape to the mechanic or send the photo to him: I will not guess at a lamp I do not know.', 'أنا عارف الـ12 لمبة الشائعة بس. لأي حاجة تانية، اوصف شكلها للميكانيكي أو ابعتله الصورة: مش هخمّن لمبة مش عارفها.'))}</p></section>` : '';
    b.innerHTML = `<p class="dc-quiet">${esc(QUIET())}</p>
      ${picked.length ? `<div class="dc-thumb"><img alt="" src="${url}">${picked.map((m, i) => markHtml(m, i)).join('')}</div>` : ''}
      ${cards}${other}
      <div class="dc-acts"><button type="button" class="dc-go" id="dc-save">${T('Save to the car report', 'احفظ في تقرير العربية')}</button>
        <button type="button" class="dc-alt" id="dc-print">${T('Print', 'اطبع')}</button>
        <button type="button" class="dc-alt" id="dc-back">${T('Change the lamps', 'غيّر اللمبات')}</button>
        <button type="button" class="dc-alt" id="dc-all2">${T('All twelve lamps and what each one means', 'كل اللمبات ومعنى كل واحدة')}</button></div>
      <p class="dc-priv">${esc(PRIV())}</p>`;
    document.getElementById('dc-back').addEventListener('click', () => { state.step = 'pick'; state.other = false; render(); });
    const allB2 = document.getElementById('dc-all2');
    if (allB2) allB2.addEventListener('click', () => { state.prev = 'result'; state.step = 'all'; render(); });
    document.getElementById('dc-print').addEventListener('click', printSheet);
    document.getElementById('dc-save').addEventListener('click', saveShot);
  }

  /* the photo stage: his picture at its own proportions, zoom and pan by hand, marks in photo % */
  function wireStage() {
    const st = document.getElementById('dc-stage'), fr = document.getElementById('dc-frame'), img = document.getElementById('dc-img'), mks = document.getElementById('dc-mks');
    if (!st || !fr || !img) return;
    const view = state.view = state.view || { z: 1, tx: 0, ty: 0 };
    let w0 = 0, h0 = 0;
    const stage = () => st.getBoundingClientRect();
    function syncScale() {
      const k = (1 / view.z).toFixed(3);
      mks.querySelectorAll('.dc-mk').forEach((n) => { n.style.transform = `translate(-50%,-50%) scale(${k})`; });
    }
    state.syncScale = syncScale;
    function clampView() {
      const r = stage(), W = w0 * view.z, H = h0 * view.z;
      view.tx = W <= r.width ? (r.width - W) / 2 : Math.min(0, Math.max(r.width - W, view.tx));
      view.ty = H <= r.height ? (r.height - H) / 2 : Math.min(0, Math.max(r.height - H, view.ty));
    }
    function label() { const n = document.getElementById('dc-zlbl'); if (n) n.textContent = '×' + (Math.round(view.z * 10) / 10); }
    function apply() {
      clampView();
      fr.style.transform = `translate(${view.tx}px,${view.ty}px) scale(${view.z})`;
      syncScale(); label();
    }
    /* fit the photo by width and let the stage take the photo's own height, so there are no
       dead bands above and below it; only a very wide panorama gets a floor and a little letterbox */
    function layout() {
      const r = stage();
      const sw = r.width || 320;
      const iw = img.naturalWidth || sw, ih = img.naturalHeight || sw;
      const maxH = Math.max(200, Math.min(window.innerHeight * 0.46, 380));
      let bw = sw, bh = sw * ih / iw;
      if (bh > maxH) { bh = maxH; bw = maxH * iw / ih; }
      bh = Math.max(150, bh);
      w0 = Math.round(bw); h0 = Math.round(bh);
      st.style.height = h0 + 'px';
      fr.style.width = w0 + 'px'; fr.style.height = h0 + 'px';
      apply();
    }
    state.layout = layout;
    if (img.complete && img.naturalWidth) layout(); else img.addEventListener('load', layout);
    layout();
    function zoomAt(px, py, z2) {
      const bx = (px - view.tx) / view.z, by = (py - view.ty) / view.z;
      view.z = Math.min(6, Math.max(1, z2));
      view.tx = px - bx * view.z; view.ty = py - by * view.z;
      apply();
    }
    document.getElementById('dc-zin').addEventListener('click', () => { const r = stage(); zoomAt(r.width / 2, r.height / 2, view.z * 1.7); });
    document.getElementById('dc-zout').addEventListener('click', () => { const r = stage(); zoomAt(r.width / 2, r.height / 2, view.z / 1.7); });
    document.getElementById('dc-zfit').addEventListener('click', () => { view.z = 1; view.tx = 0; view.ty = 0; apply(); });
    st.addEventListener('wheel', (e) => { e.preventDefault(); const r = stage(); zoomAt(e.clientX - r.left, e.clientY - r.top, view.z * (e.deltaY < 0 ? 1.15 : 0.87)); }, { passive: false });

    const pts = new Map();
    let moved = 0, pinch = null, hitMark = false, lastTap = 0, lastXY = null;
    function place(id, x, y) {
      sel().push({ id: id, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
      state.armed = null; paintMarks(); paintChrome(); SAD.beep && SAD.beep('tap');
    }
    function drop(i) { sel().splice(i, 1); paintMarks(); paintChrome(); SAD.beep && SAD.beep('tap'); }
    mks.addEventListener('click', (e) => { const m = e.target.closest('[data-mk]'); if (m) { e.stopPropagation(); drop(+m.dataset.mk); } });
    st.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      hitMark = !!(e.target.closest && e.target.closest('.dc-mk'));
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) moved = 0;
      if (pts.size === 2) {
        const p = [...pts.values()], r = stage();
        pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, z: view.z, tx: view.tx, ty: view.ty, mx: (p[0].x + p[1].x) / 2 - r.left, my: (p[0].y + p[1].y) / 2 - r.top };
      }
    });
    st.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1 && !pinch) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (view.z > 1) { view.tx += dx; view.ty += dy; apply(); }
        return;
      }
      if (pts.size === 2 && pinch) {
        const q = [...pts.values()], r = stage();
        const d = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) || 1;
        const z2 = Math.min(6, Math.max(1, pinch.z * d / pinch.d));
        const bx = (pinch.mx - pinch.tx) / pinch.z, by = (pinch.my - pinch.ty) / pinch.z;
        const mx = (q[0].x + q[1].x) / 2 - r.left, my = (q[0].y + q[1].y) / 2 - r.top;
        view.z = z2; view.tx = mx - bx * z2; view.ty = my - by * z2;
        moved = 99; apply();
      }
    });
    function up(e) {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size) return;
      const wasPinch = !!pinch; pinch = null;
      if (wasPinch || hitMark || moved > 10) { hitMark = false; return; }
      hitMark = false;
      const r = stage(), px = e.clientX - r.left, py = e.clientY - r.top;
      const now = Date.now();
      if (lastXY && now - lastTap < 330 && Math.hypot(px - lastXY.x, py - lastXY.y) < 28 && !state.armed) {
        lastTap = 0; lastXY = null;
        if (view.z > 1.2) { view.z = 1; view.tx = 0; view.ty = 0; apply(); } else zoomAt(px, py, 3);
        return;
      }
      lastTap = now; lastXY = { x: px, y: py };
      if (!state.armed) return;
      const bx = (px - view.tx) / view.z, by = (py - view.ty) / view.z;
      place(state.armed, Math.max(1.5, Math.min(98.5, (bx / w0) * 100)), Math.max(1.5, Math.min(98.5, (by / h0) * 100)));
    }
    st.addEventListener('pointerup', up);
    st.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); if (!pts.size) pinch = null; });
  }

  function onFile(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    revoke();
    url = URL.createObjectURL(f);
    state = { step: 'pick', file: f, sel: [], armed: null, view: { z: 1, tx: 0, ty: 0 }, ts: Date.now() };
    render();
  }

  async function saveShot() {
    if (!state) return;
    const marks = sel().map((m) => ({ id: m.id, x: m.x, y: m.y }));
    const rec = { id: 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind: 'telltales', ts: state.ts || Date.now(), lights: marks.map((m) => m.id), marks: marks, vehicleId: (SAD.vehicle() || {}).id || null };
    const ok = state.file ? await putShot({ ...rec, blob: state.file }) : false;
    logShot(rec);
    /* a scan report already on the phone carries the lamps too, so the car's own report shows them */
    const sc = SAD.lastScan && SAD.lastScan(rec.vehicleId);
    if (sc) { sc.lights = rec.lights.slice(); sc.lightShot = rec.id; SAD.save && SAD.save(); }
    SAD.toast && SAD.toast(T('Saved on this phone' + (ok ? '' : ' (the picture could not be stored)'), 'اتحفظ على التليفون' + (ok ? '' : ' (الصورة مش اتخزنت)')));
  }

  function printSheet() {
    const picked = sel().filter((m) => byId(m.id));
    const rows = picked.map((m, i) => { const l = byId(m.id), s = SEV[l.sev]; return `<tr><td><b>${SAD.arNum(i + 1)}</b></td><td><b>${esc(name(l))}</b></td><td>${esc(T(s.en, s.ar))}</td><td>${esc(meaning(l))}</td><td>${esc(check(l))}</td></tr>`; }).join('');
    const d = new Date();
    const box = el(`<section class="card report dc-print"><h1>${T('Dashboard lamps', 'لمبات الطابلوه')}</h1>${SAD.paperHead()}
      <p>${SAD.fmtDatePaper ? SAD.fmtDatePaper(d.getTime()) : esc(d.toLocaleString())}</p>
      <p class="muted small">${esc(T('The numbers are the lamps the owner marked on his own photo in the app. These are their meanings, not a diagnosis of the car.', 'الأرقام دي هي اللمبات اللي صاحب العربية علّمها على صورته في التطبيق. دي معانيها، مش تشخيص للعربية.'))}</p>
      <table class="rtab"><colgroup><col style="width:5%"><col style="width:17%"><col style="width:16%"><col style="width:36%"><col style="width:26%"></colgroup><thead><tr><th>${T('No.', 'م')}</th><th>${T('Lamp', 'اللمبة')}</th><th>${T('What to do', 'القرار')}</th><th>${T('Meaning', 'المعنى')}</th><th>${T('How to check', 'إزاي تتأكد')}</th></tr></thead><tbody>${rows}</tbody></table>${SAD.sign ? SAD.sign.reportHTML('lamps', 'lamps', { cust: false }) : ''}</section>`);
    box.id = 'dc-printbox';
    SAD.printSheet(box);
  }

  SAD.dashcam.open = function () {
    if (host) return;
    host = el(shell()); document.body.appendChild(host);
    document.getElementById('dc-x').addEventListener('click', close);
    host.addEventListener('click', (e) => { if (e.target === host) close(); });
    document.addEventListener('keydown', onKey);
    state = null; render();
  };
  /* opened on its own, without a photo: the twelve lamps and their meanings, nothing to mark */
  SAD.dashcam.openAll = function () {
    if (host) return;
    host = el(shell()); document.body.appendChild(host);
    document.getElementById('dc-x').addEventListener('click', close);
    host.addEventListener('click', (e) => { if (e.target === host) close(); });
    document.addEventListener('keydown', onKey);
    state = { step: 'all', sel: [], prev: null }; render();
  };
  SAD.dashcam.close = close;
  /* the home screen's quick access opens the list of the twelve lamps with no photo */
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-lamps]') : null;
    if (!b) return;
    e.preventDefault();
    SAD.dashcam.openAll();
  });
})();
