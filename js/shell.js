/* Shell: bottom tabs (peers, no history stacking), home tiles, hero. Later modules add tiles with SAD.addTile. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const TABS = [['home', 'home', 'Home', 'الرئيسية'], ['connect', 'plug', 'Connect', 'الاتصال'], ['diagnose', 'pulse', 'Diagnose', 'التشخيص'], ['live', 'wave', 'Live data', 'البيانات الحية'], ['more', 'grid', 'More', 'المزيد']];
  SAD.TABS = TABS.map((t) => t[0]);
  SAD.TILES = [
    ['diagnose', 'pulse', 'Diagnose', 'التشخيص', 'Codes, causes, tests', 'الأكواد والأسباب والاختبارات'],
    ['live', 'wave', 'Live data', 'البيانات الحية', 'Gauges and recording', 'عدادات وتسجيل'],
    ['analysis', 'list', 'Analysis', 'التحليل', 'Ranked probable causes', 'الأسباب المحتملة مرتبة'],
    ['car', 'car', 'Car parts map', 'خريطة أجزاء السيارة', 'Where each fault sits', 'مكان كل عطل في العربية'],
    ['fuel', 'fuel', 'Fuel', 'استهلاك الوقود', 'Litres and trips', 'اللترات والرحلات'],
    ['records', 'folder', 'Records', 'السجلات', 'Scans, repairs, reports', 'الفحوصات والإصلاحات والتقارير'],
    ['compat', 'check', 'Compatibility', 'التوافق', 'Supported cars', 'السيارات المدعومة'],
    ['license', 'key', 'License', 'الترخيص', 'Your key and devices', 'الكود والأجهزة'],
    ['audit', 'clock', 'Audit log', 'سجل العمليات', 'What the app did', 'اللي التطبيق عمله'],
    ['about', 'gear', 'Settings & help', 'الإعدادات والمساعدة', 'Language, sound, privacy', 'اللغة والصوت والخصوصية']
  ];
  /* extra modules register here: SAD.addTile(route, icon, en, ar, subEn, subAr, atIndex) */
  SAD.addTile = function (r, ic, en, ar, se, sa, at) { if (SAD.TILES.some((x) => x[0] === r)) return; const t = [r, ic, en, ar, se, sa]; if (at == null || at > SAD.TILES.length) SAD.TILES.push(t); else SAD.TILES.splice(at, 0, t); };

  SAD.renderNav = function (route) {
    const nav = $('#nav'); const cur = route;
    const wide = window.matchMedia('(min-width:900px)').matches;
    const items = wide ? [['home', 'home', 'Home', 'الرئيسية'], ['connect', 'plug', 'Connect', 'الاتصال']].concat(SAD.TILES.map((t) => [t[0], t[1], t[2], t[3]])) : TABS;
    const onTab = (k) => cur === k || (k === 'more' && !SAD.TABS.includes(cur));
    nav.innerHTML = items.map(([k, ic, en, ar]) => `<a href="#/${k}" data-tab="${k}" class="${onTab(k) ? 'on' : ''}" ${cur === k ? 'aria-current="page"' : ''}>${SAD.icon(ic)}<span class="lb">${T(en, ar)}</span>${k === 'diagnose' ? '<i class="badge" data-badge hidden></i>' : ''}</a>`).join('');
    SAD.$$('a[data-tab]', nav).forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); const k = a.dataset.tab; SAD.beep('tap');
      if (k === SAD.currentRoute()) return;
      SAD.goTab(k);
    }));
  };
  /* tabs replace the current entry so history does not stack; detail screens push */
  SAD.goTab = function (k) {
    const cur = SAD.currentRoute();
    if (k === 'home' || cur !== 'home') location.replace('#/' + k); else location.hash = '#/' + k;
    if (location.hash === '#/' + k) SAD.render();
  };
  SAD.go = function (r) { if (SAD.TABS.includes(r)) SAD.goTab(r); else location.hash = '#/' + r; };

  /* the compatibility tile counts the real list at render time, so the label can never drift from the data */
  const compatSub = () => {
    const n = (SAD.COMPAT && SAD.COMPAT.list) ? SAD.COMPAT.list.length : 0;
    return n ? T(n + ' supported cars', n + ' سيارة مدعومة') : T('Supported cars', 'السيارات المدعومة');
  };
  const tileHTML = (t) => `<a class="card tile" href="#/${t[0]}">${SAD.icon(t[1], 'ti')}<b>${T(t[2], t[3])}</b><small>${t[0] === 'compat' ? compatSub() : T(t[4], t[5])}</small></a>`;
  V.more = function (root) {
    root.innerHTML = `<h1>${T('All tools', 'كل الأدوات')}</h1><section class="grid3 tiles">${SAD.TILES.map(tileHTML).join('')}</section>`;
  };
  const HERO = `<svg class="hero-ic" viewBox="0 0 200 120" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d27a"/><stop offset="1" stop-color="#b8902a"/></linearGradient><radialGradient id="hglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d4af37" stop-opacity=".35"/><stop offset="1" stop-color="#d4af37" stop-opacity="0"/></radialGradient></defs><ellipse cx="100" cy="64" rx="96" ry="52" fill="url(#hglow)"/><path d="M24 78 Q28 56 52 50 L72 34 Q80 30 92 30 H124 Q138 30 148 38 L166 52 Q182 56 184 78 V88 H24Z" fill="#1c1f27" stroke="url(#hg)" stroke-width="2.5" stroke-linejoin="round"/><path d="M78 40 H118 Q130 40 138 48 L146 54 H66Z" fill="#10151c" stroke="#d4af37" stroke-opacity=".5"/><circle cx="62" cy="88" r="13" fill="#0e1015" stroke="url(#hg)" stroke-width="3"/><circle cx="150" cy="88" r="13" fill="#0e1015" stroke="url(#hg)" stroke-width="3"/><circle cx="62" cy="88" r="4" fill="#d4af37"/><circle cx="150" cy="88" r="4" fill="#d4af37"/><path d="M96 14v10M104 10v14M112 14v10" stroke="#d4af37" stroke-width="2.5" stroke-linecap="round" class="hero-pulse"/></svg>`;
  V.home = function (root) {
    const s = SAD.session, v = SAD.vehicle(), all = SAD.allDtcs();
    root.innerHTML = `
    <section class="hero card"><div><h1 dir="ltr">Smart Auto Doctor</h1><p class="slogan">${T('Understand your car before you fix it', 'افهم عربيتك قبل ما تصلحها')}</p>
      <p class="muted">${T('Read fault codes, watch live data, get a ranked explanation, and keep a file for every car. Works offline, in Arabic and English.', 'اقرأ أكواد الأعطال، وراقب البيانات الحية، وخد شرح مرتب، واحتفظ بملف لكل عربية. شغال من غير نت، بالعربي والإنجليزي.')}</p>
      <div class="row wrap"><a class="btn primary lg" href="#/connect">${s ? T('Open connection', 'افتح الاتصال') : T('Start demo / Connect', 'ابدأ التجربة أو اتصل')}</a>${s ? `<a class="btn lg" href="#/diagnose">${T('Diagnose', 'التشخيص')}</a>` : ''}</div></div>${HERO}</section>
    ${s ? `<section class="card"><div class="row between wrap"><div><h2>${esc(SAD.vehicleLabel(v))}</h2><p class="muted">${esc(s.label)} ${s.simulated ? SAD.tagSim() : ''}</p></div>
      <div class="stat-row"><div class="stat ${all.length ? 'bad' : 'good'}"><b>${all.length}</b><span>${T('fault codes', 'أكواد أعطال')}</span></div><div class="stat"><b>${SAD.n(SAD.live.last['05'], 0)}</b><span>${T('coolant', 'حرارة المياه')}</span></div><div class="stat"><b>${SAD.n(SAD.live.last['42'], 1)}</b><span>${T('volts', 'فولت')}</span></div></div></div>
      ${all.length ? `<ul class="plain">${all.slice(0, 4).map((d) => `<li><b class="code">${d.code}</b> ${SAD.sevBadge(SAD.dtcInfo(d.code).sev)} ${esc(SAD.L(SAD.dtcInfo(d.code)))}</li>`).join('')}</ul>` : `<p>${T('No fault codes reported.', 'مفيش أكواد أعطال.')}</p>`}</section>` : ''}
    <section class="grid3 tiles">${SAD.TILES.map(tileHTML).join('')}</section>
    <section class="card principle"><h3>${T('Our rule', 'مبدأنا')}</h3><p>${T('The app says what it reads, what it only guesses, and what needs real testing. A code read from the car is a fact. A cause is a probable diagnosis until a test confirms it.', 'التطبيق بيقول إيه اللي بيقراه، وإيه اللي بيخمنه بس، وإيه اللي محتاج اختبار حقيقي. الكود اللي بيتقرا من العربية حقيقة. السبب احتمال لحد ما اختبار يأكده.')}</p></section>`;
  };
})();
(function () {
  const SAD = window.SAD; const t0 = SAD.toast;
  SAD.toast = function (msg, kind) {
    const k = kind === 'bad' ? 'bad' : kind === 'warn' ? 'warn' : 'ok';
    SAD.beep(k); if (SAD.haptic) SAD.haptic(k);
    return t0.apply(this, arguments);
  };
  const c0 = SAD.connect;
  SAD.connect = async function () { const ok = await c0.apply(this, arguments); if (ok) { SAD.beep('connect'); if (SAD.haptic) SAD.haptic('connect'); } return ok; };
})();
