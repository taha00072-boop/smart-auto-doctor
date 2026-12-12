/* Fault codes: one card per code, in plain Arabic, with the likely causes and how to
   check each one before buying any part. Everything comes from the code library that
   ships with the app; the only thing that leaves the phone is a web search you tap. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  const STATUS = { stored: ['stored', 'مخزّن'], pending: ['pending', 'معلّق'], permanent: ['permanent', 'دائم'] };
  const stName = (s) => T(STATUS[s] ? STATUS[s][0] : s, STATUS[s] ? STATUS[s][1] : s);

  function causesOf(info) {
    const list = (info.causes || []).map(([id, w]) => ({ id, w, c: SAD.CAUSES[id] })).filter((x) => x.c);
    list.sort((a, b) => b.w - a.w);
    return list.slice(0, 4);
  }

  function searchURL(code, v) {
    const car = v ? [v.make, v.model, v.year ? SAD.localNum(String(v.year)) : ''].filter(Boolean).join(' ') : '';
    return 'https://www.google.com/search?q=' + encodeURIComponent(code + ' ' + car).trim().replace(/\s+/g, '+');
  }


  /* ---- a code the library does not hold ----
     Two cases, and they are different: a maker-specific range (P1/P2/P3, B1/B2, C1, U1/U2/U3)
     belongs to one maker and its meaning changes from maker to maker, so it is never given one.
     A generic-range code that is simply not in the library is said to be missing, not invented. */
  const MFR_RANGE = (code) => {
    const c = String(code || '').toUpperCase();
    if (!/^[PCBU][0-9A-F]{4}$/.test(c)) return false;
    const d = c[1];
    return d === '1' || d === '2' || d === '3';
  };
  function unknownLog() {
    SAD.db.unknownCodes = SAD.db.unknownCodes || [];
    return SAD.db.unknownCodes;
  }
  function logUnknown(code, v) {
    const list = unknownLog();
    const at = list.find((x) => x.code === code && (!v || x.vehicleId === v.id));
    if (at) { at.lastSeen = Date.now(); at.seen = (at.seen || 1) + 1; }
    else list.push({ code, ts: Date.now(), lastSeen: Date.now(), seen: 1, vehicleId: v ? v.id : null, make: v ? v.make : '', model: v ? v.model : '', year: v ? v.year : '' });
    SAD.save();
    return list;
  }
  function waLink(code, v) {
    const car = v ? [v.make, v.model, v.year ? SAD.localNum(String(v.year)) : ''].filter(Boolean).join(' ') : T('make and year not set', 'الماركة والسنة مش متسجلين');
    const body = T('Code ' + code + ' from a ' + car + '. The app does not have its meaning in the library.',
      'كود ' + code + ' من عربية ' + car + '. التطبيق مفيهوش معناه في المكتبة.');
    return 'https://wa.me/201115978012?text=' + encodeURIComponent(body);
  }
  /* what the read itself tells us, with no meaning claimed: the module that answered, and the
     system the code letter belongs to. Both are facts from the car, not a guess. */
  function readFacts(code, mod) {
    const SYS = {
      P: ['powertrain', 'نظام الدفع'],
      B: ['body', 'الهيكل'],
      C: ['chassis and brakes', 'الشاسيه والفرامل'],
      U: ['the computers network', 'شبكة الكمبيوترات']
    }[String(code || '')[0].toUpperCase()];
    const bits = [];
    if (mod) bits.push(T('module that answered: ' + mod, 'الوحدة اللي ردّت: ' + mod));
    if (SYS) bits.push(T('system: ' + SYS[0], 'النظام: ' + SYS[1]));
    if (!bits.length) return '';
    return `<p class="muted small" style="margin:.3rem 0 0"><b>${T('What we read from the car:', 'اللي عرفناه من القراءة:')}</b> ${esc(bits.join(' · '))}</p>`;
  }
  function verifiedCard(code, v, mod, vm) {
    const FAMN = T(vm.label, vm.labelAr || vm.label);
    return `<section class="card dtc sv2">
      <div class="ac-head"><span><b class="code" dir="ltr">${esc(code)}</b> <b>${T('Maker code for', 'كود خاص بـ')} <bdi>${esc(FAMN)}</bdi></b></span><span class="chip ok">${T('meaning checked', 'المعنى متأكد')}</span></div>
      <p style="margin:.4rem 0 .3rem"><b>${T('What it means on this maker:', 'معناه عند الصانع ده:')}</b> ${esc(vm.ar)}</p>
      <p class="muted small" style="margin:0 0 .4rem">${T('Two independent public sources say the same thing about this code (CarCoding and obd-codes.com). It is shown for this maker only, because the same code can mean something different on another maker.',
        'مصدرين مستقلين قالوا نفس الكلام عن الكود ده (CarCoding و obd-codes.com). بيظهر للصانع ده بس، لأن نفس الكود عند شركة تانية ممكن يعني حاجة تانية.')}</p>
      <p class="muted small" style="margin:0 0 .4rem">${T('This is a description of the code, not a diagnosis. Confirm with a test before replacing any part.', 'ده وصف للكود، مش تشخيص. أكّده باختبار قبل ما تبدّل أي قطعة.')}</p>
      ${readFacts(code, mod)}
      ${SAD.codeSuggest ? SAD.codeSuggest.html({ code: code, make: v ? v.make : '', model: v ? v.model : '', year: v ? v.year : '' }, { compact: true }) : ''}
    </section>`;
  }
  function unknownCard(code, v, mod) {
    logUnknown(code, v);
    const knownFam = SAD.mfrKnown ? SAD.mfrKnown(code) : null;
    if (knownFam) {
      const F = SAD.MFR.families[knownFam];
      const FAMN = T(F.label, F.labelAr || F.label);
      return `<section class="card dtc sv2">
      <div class="ac-head"><span><b class="code" dir="ltr">${esc(code)}</b> <b>${T('Maker-specific code for', 'كود خاص بـ')} <bdi>${esc(FAMN)}</bdi>: ${T('meaning not in the library', 'معناه مش في المكتبة')}</b></span><span class="chip warn">${T('maker-specific', 'خاص بالشركة')}</span></div>
      <p class="muted small" style="margin:.3rem 0 .6rem">${T('We know this code is used on', 'إحنا عارفين إن الكود ده مستخدم في عربيات')} <bdi>${esc(FAMN)}</bdi>. ${T('We do not have a verified meaning for it, so the app gives none. Ask the dealer, or a workshop with the maker tool.', 'بس ماليناش معنى متحقق منه، عشان كده التطبيق مش بيدي معنى. اسأل التوكيل، أو ورشة عندها أداة الشركة.')}</p>
      ${readFacts(code, mod)}
      ${SAD.codeSuggest ? SAD.codeSuggest.html({ code: code, make: v ? v.make : '', model: v ? v.model : '', year: v ? v.year : '' }, { compact: true }) : ''}
      </section>`;
    }
    const mfr = MFR_RANGE(code);
    const carMake = v && v.make ? String(v.make) : '';
    const carFam = SAD.mfrFamilyOf ? SAD.mfrFamilyOf(carMake) : null;
    const head = mfr
      ? T('Maker-specific code: its meaning is not in the library', 'كود خاص بالشركة المصنعة: معناه مش في المكتبة')
      : T('This code is not in the library', 'الكود ده مش في المكتبة');
    let body;
    if (mfr && carMake) {
      body = T('Your car is a ' + carMake + '. This code is not in the ' + carMake + ' list we hold, and the same code can mean different things on different makers, so the app does not guess a meaning. That means it is either new, rare, or comes from a module this app does not reach.',
        'عربيتك ' + carMake + '. الكود ده مش في قائمة ' + carMake + ' اللي عندنا، ونفس الكود ممكن يعني حاجة مختلفة عند شركة تانية، فالتطبيق مش بيخمّن معناه. يعني إما كود جديد، أو نادر، أو جاي من وحدة التطبيق مش بيوصلها.');
    } else if (mfr) {
      body = T('This code is specific to the car maker. The same code can mean different things on different makers, and the app does not guess a meaning for it.',
        'الكود ده خاص بالشركة المصنعة. نفس الكود ممكن يعني حاجة مختلفة عند شركة تانية، والتطبيق مش بيخمّن معناه.');
    } else {
      body = T('It was read from the car, but the app has no description for it. Nothing is invented here.',
        'اتقرا من العربية، بس التطبيق مالوش وصف ليه. مفيش تخمين هنا.');
    }
    /* the code may be a maker code we hold for a different family than this car */
    let other = '';
    if (carMake && carFam && mfr) {
      const anyFam = Object.keys(SAD.MFR.families).find((k) => k !== carFam);
      if (anyFam) other = '';
    }
    return `<section class="card dtc sv2">
      <div class="ac-head"><span><b class="code" dir="ltr">${esc(code)}</b> <b>${esc(head)}</b></span><span class="chip warn">${mfr ? T('maker-specific', 'خاص بالشركة') : T('not in library', 'مش في المكتبة')}</span></div>
      <p class="muted small" style="margin:.3rem 0 .6rem">${esc(body)}</p>
      ${readFacts(code, mod)}
      ${SAD.codeSuggest ? SAD.codeSuggest.html({ code: code, make: v ? v.make : '', model: v ? v.model : '', year: v ? v.year : '' }, { compact: true }) : ''}
    </section>`;
  }

  function unknownSection(v) {
    const list = (SAD.db.unknownCodes || []).filter((x) => !v || x.vehicleId === v.id);
    if (!list.length) return '';
    return `<section class="card"><h3>${T('Codes from this car that are not in the library', 'أكواد من العربية دي مش في المكتبة')}</h3>
      <p class="muted small">${T('Saved on this phone only. Every code here is a candidate to add to the library after it is checked.',
        'محفوظة على الموبايل ده بس. كل كود هنا مرشح يتضاف للمكتبة بعد ما يتأكد.')}</p>
      ${list.slice().reverse().map((x) => `<div class="acard"><div class="ac-head"><b class="code" dir="ltr">${esc(x.code)}</b><span class="muted small">${esc(SAD.fmtDate ? SAD.fmtDate(x.ts) : '')}</span></div>
        <div class="row wrap noprint" style="margin-top:.3rem"><a class="btn sm" href="${SAD.codeSuggest ? SAD.codeSuggest.link({ code: x.code, make: x.make, model: x.model, year: x.year }) : waLink(x.code, { make: x.make, model: x.model, year: x.year })}" target="_blank" rel="noopener">${T('Send to be added', 'ابعت يتضاف')}</a></div></div>`).join('')}
    </section>`;
  }

  V.discover = function (root) {
    if (!SAD.session) {
      root.innerHTML = `<h1>${T('Fault codes', 'أكواد الأعطال')}</h1>
      <section class="card"><p>${T('Connect the adapter and read the codes first, then every code gets its own card here.', 'وصّل الوصلة واقرأ الأكواد الأول، وبعدين كل كود بياخد كارت لوحده هنا.')}</p>
      <a class="btn primary" href="#/connect">${T('Connect', 'اتصل')}</a></section>`;
      return;
    }
    const v = SAD.vehicle(); const all = SAD.allDtcs();
    const crit = all.filter((d) => (SAD.dtcInfo(d.code) || {}).sev >= 3);
    const uniq = [];
    const seen = {};
    all.forEach((d) => { if (seen[d.code]) return; seen[d.code] = 1; uniq.push(d); });

    root.innerHTML = `<div class="row between wrap"><h1>${T('Fault codes', 'أكواد الأعطال')}</h1>${v ? `<span class="chip">${esc(SAD.vehicleLabel(v))}</span>` : ''}</div>
    ${all.length ? `<section class="card"><div class="stat-row">
        <div class="stat"><b>${all.length}</b><span>${T('codes', 'كود')}</span></div>
        <div class="stat ${crit.length ? 'bad' : 'good'}"><b>${crit.length}</b><span>${T('need attention first', 'محتاج انتباه أول')}</span></div>
        <div class="stat"><b>${uniq.length}</b><span>${T('different codes', 'كود مختلف')}</span></div></div>
      <p class="muted small">${T('A code names the system that complained, not the part that failed. Each card below gives the likely causes in order, and how to check each one before you buy anything.', 'الكود بيسمّي النظام اللي اشتكى، مش القطعة اللي باظت. كل كارت تحت بيدي الأسباب المحتملة بالترتيب، وإزاي تتأكد من كل سبب قبل ما تشتري أي حاجة.')}</p></section>`
      : `<section class="card"><p>${T('No codes are stored right now. If the engine light is on, run a full scan.', 'مفيش أكواد مخزّنة دلوقتي. لو لمبة المحرك شغالة، اعمل فحص شامل.')}</p><a class="btn primary" href="#/diagnose">${T('Diagnose', 'التشخيص')}</a></section>`}
    ${uniq.map((d) => {
      const known = !!(SAD.DTC && SAD.DTC[d.code]);
      const i = SAD.dtcInfo(d.code) || { sev: 1, en: d.code, ar: d.code, desc: {}, causes: [] };
      const cs = causesOf(i);
      /* a code the mechanic added himself answers here, before the library is asked */
      if (!known && SAD.myCodes && SAD.myCodes.find(d.code)) return SAD.myCodes.card(d);
      const vm = (!known && SAD.mfrMeaning) ? SAD.mfrMeaning(d.code, v && v.make) : null;
      if (vm) return verifiedCard(d.code, v, d.module, vm);
      if (!known) return unknownCard(d.code, v, d.module);
      return `<section class="card dtc sv${i.sev}">
        <div class="ac-head"><span><b class="code" dir="ltr">${esc(d.code)}</b> <b>${esc(SAD.L(i))}</b></span>${SAD.sevBadge(i.sev)}</div>
        <p class="muted small" style="margin:.3rem 0 .6rem">${esc(SAD.L(i.desc) || '')} ${d.status ? `<span class="chip">${esc(stName(d.status))}</span>` : ''}</p>
        <h4>${T('Check this first', 'ابدأ بإيه')}</h4>
        ${cs.length ? cs.map((x, n) => `<div class="acard"><p style="margin:0 0 .2rem"><b>${n + 1}. ${esc(SAD.L(x.c))}</b></p>
          <p class="muted small" style="margin:0"><b>${T('How to check:', 'إزاي تتأكد:')}</b> ${esc(SAD.L(x.c.test))}</p>
          <p class="muted small" style="margin:.2rem 0 0"><b>${T('If it is the cause:', 'لو ده السبب:')}</b> ${esc(SAD.L(x.c.fix))}</p>
          ${SAD.egHTML ? SAD.egHTML(x.id) : ''}</div>`).join('')
          : `<p class="muted small">${T('The library has no causes for this code yet. Use the search below, or read the workshop manual.', 'المكتبة لسه مفيهاش أسباب للكود ده. استخدم البحث تحت، أو ارجع لكتيب الورشة.')}</p>`}
        <p class="muted small">${T('The order is by how often each cause produces this code. Start with the check that costs nothing before the one that costs a part.', 'الترتيب على حسب تكرار كل سبب للكود ده. ابدأ بالفحص اللي مش بيكلف حاجة قبل اللي بيحتاج قطعة.')}</p>
        <div class="row wrap noprint"><a class="btn sm" href="${searchURL(d.code, v)}" target="_blank" rel="noopener">${T('Search this code online', 'دوّر على الكود على النت')}</a></div>
        <p class="muted small">${T('The search opens the browser outside the app and sends the code and the car model only.', 'البحث بيفتح المتصفح بره التطبيق وبيبعت الكود وموديل العربية بس.')}</p>
      </section>`;
    }).join('')}
    ${unknownSection(v)}
    ${SAD.codeSuggest ? SAD.codeSuggest.html({ make: v ? v.make : '', model: v ? v.model : '', year: v ? v.year : '' }) : ''}
    <p class="muted small">${T('This is a starting point from the code library, not a diagnosis. Confirm with a test before replacing any part.', 'دي نقطة بداية من مكتبة الأكواد، مش تشخيص. أكّدها باختبار قبل ما تبدّل أي قطعة.')}</p>`;
    if (SAD.codeSuggest) SAD.codeSuggest.bind(root);
  };

  if (SAD.addTile) SAD.addTile('discover', 'list', 'Fault codes', 'أكواد الأعطال', 'One card per code', 'كارت لكل كود', 3);
})();
