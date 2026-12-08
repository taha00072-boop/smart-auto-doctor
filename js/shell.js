/* Shell: bottom tabs (peers, no history stacking), home tiles, hero. Later modules add tiles with SAD.addTile. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const TABS = [['home', 'home', 'Home', 'الرئيسية'], ['connect', 'plug', 'Connect', 'الاتصال'], ['diagnose', 'pulse', 'Fault scanner', 'ماسح الأعطال'], ['live', 'wave', 'Live data', 'البيانات الحية'], ['more', 'grid', 'More', 'المزيد']];
  SAD.TABS = TABS.map((t) => t[0]);
  SAD.TILES = [
    ['diagnose', 'pulse', 'Fault scanner', 'ماسح الأعطال', 'Codes and causes', 'الأكواد والأسباب والاختبارات'],
    ['live', 'wave', 'Live data', 'البيانات الحية', 'Gauges and recording', 'عدادات وتسجيل'],
    ['analysis', 'list', 'Analysis', 'التحليل', 'Ranked causes', 'الأسباب المحتملة مرتبة'],
    ['car', 'car', 'Car parts map', 'خريطة أجزاء السيارة', 'Where faults sit', 'مكان كل عطل في العربية'],
    ['fuel', 'fuel', 'Fuel', 'استهلاك الوقود', 'Litres and trips', 'اللترات والرحلات'],
    ['records', 'folder', 'Records', 'السجلات', 'Scans, repairs, reports', 'الفحوصات والإصلاحات والتقارير'],
    ['compat', 'check', 'Compatibility', 'التوافق', 'Supported cars', 'السيارات المدعومة'],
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

  /* no library sizes anywhere a customer can see: the tile says what the screen is for, not how big it is */
  const tileHTML = (t) => `<a class="card tile" href="#/${t[0]}">${SAD.icon(t[1], 'ti')}<b>${T(t[2], t[3])}</b><small>${T(t[4], t[5])}</small></a>`;
  V.more = function (root) {
    root.innerHTML = `<h1>${T('All tools', 'كل الأدوات')}</h1>${SAD.install ? SAD.install.bar('row') : ''}<section class="grid3 tiles">${SAD.TILES.map(tileHTML).join('')}</section>
      <section class="principle-q"><h3>${T('Our rule', 'مبدأنا')}</h3><p>${T('The app says what it reads, what it only guesses, and what needs real testing. A code read from the car is a fact. A cause is a probable diagnosis until a test confirms it.', 'التطبيق بيقول إيه اللي بيقراه، وإيه اللي بيخمنه بس، وإيه اللي محتاج اختبار حقيقي. الكود اللي بيتقرا من العربية حقيقة. السبب احتمال لحد ما اختبار يأكده.')}</p></section>`;
  };
  const HERO = `<svg class="hero-ic" viewBox="0 0 200 120" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d27a"/><stop offset="1" stop-color="#b8902a"/></linearGradient><radialGradient id="hglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d4af37" stop-opacity=".35"/><stop offset="1" stop-color="#d4af37" stop-opacity="0"/></radialGradient></defs><ellipse cx="100" cy="64" rx="96" ry="52" fill="url(#hglow)"/><path d="M24 78 Q28 56 52 50 L72 34 Q80 30 92 30 H124 Q138 30 148 38 L166 52 Q182 56 184 78 V88 H24Z" fill="#1c1f27" stroke="url(#hg)" stroke-width="2.5" stroke-linejoin="round"/><path d="M78 40 H118 Q130 40 138 48 L146 54 H66Z" fill="#10151c" stroke="#d4af37" stroke-opacity=".5"/><circle cx="62" cy="88" r="13" fill="#0e1015" stroke="url(#hg)" stroke-width="3"/><circle cx="150" cy="88" r="13" fill="#0e1015" stroke="url(#hg)" stroke-width="3"/><circle cx="62" cy="88" r="4" fill="#d4af37"/><circle cx="150" cy="88" r="4" fill="#d4af37"/><path d="M96 14v10M104 10v14M112 14v10" stroke="#d4af37" stroke-width="2.5" stroke-linecap="round" class="hero-pulse"/></svg>`;
  /* ---------- home: the identity screen ---------- */
  const count = (o) => (o ? Object.keys(o).length : 0);
  const statCard = (href, icon, en, ar, subEn, subAr) => `<a class="ct" href="#/${href}">${SAD.icon(icon, 'ci')}<span>${T(en, ar)}</span><small>${T(subEn, subAr)}</small></a>`;
  V.home = function (root) {
    const s = SAD.session, all = SAD.allDtcs();
    const connected = !!s;
    const goldHref = connected ? '#/diagnose' : '#/connect';
    const goldSub = connected
      ? T('Read the codes and find the cause', 'افتح الماسح واقرأ أكواد عربيتك')
      : T('Plug the OBD-II adapter and read your car', 'وصّل وصلة OBD-II واقرأ أكواد عربيتك');
    const simBadge = (s && s.simulated) ? `<span class="tbdg">${T('Simulated', 'محاكاة')}</span>` : '';
    const codeBadge = all.length ? `<span class="tbdg">${T(all.length === 1 ? '1 code' : all.length + ' codes', SAD.arCount(all.length, {one:'كود واحد',two:'كودين',few:'أكواد',many:'كود'}))}</span>` : '';
    root.innerHTML = `<div class="hx">
      <div class="hphoto" aria-hidden="true"><picture><source srcset="assets/hero-844.webp" type="image/webp"><img src="assets/hero-844.jpg" alt="" width="780" height="1688" decoding="async"></picture><div class="hname">SMART AUTO DOCTOR</div></div>
      <a class="gcard" href="${goldHref}"><div class="gt"><b>${T('Scan your car', 'امسح أعطال عربيتك')}</b><small>${goldSub}</small></div><span class="gchev" aria-hidden="true"><svg class="arw fwd" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
            <button type="button" class="am-entry" data-ask>${SAD.mascot ? SAD.mascot(44, { state: 'talk' }) : ''}<span class="am-et"><b>${T('Ask the mechanic', 'اسأل الميكانيكي')}</b><small>${T('Answers about the codes and the readings, offline', 'ردود عن الأكواد والقراءات، أوفلاين')}</small></span><span class="chev" aria-hidden="true">›</span></button>
      ${SAD.install ? SAD.install.bar('home') : ''}
      <div class="sh"><span class="lab">${T('Your tools', 'أدواتك')}</span><i class="rule"></i><a class="all" href="#/more">${T('View all', 'عرض الكل')}</a></div>
      <div class="g2">
        <a class="tc" href="#/live">${SAD.icon('wave', 'ti')}<b>${T('Live data', 'البيانات الحية')}</b><small>${T('Gauges and recording', 'عدادات وتسجيل')}</small>${simBadge}</a>
        <a class="tc" href="#/records">${SAD.icon('folder', 'ti')}<b>${T('Vehicle records', 'سجلات السيارات')}</b><small>${T('Every scan kept for each car', 'كل فحص محفوظ لكل عربية')}</small>${codeBadge}</a>
        <a class="tc" href="#/car">${SAD.icon('car', 'ti')}<b>${T('Car parts map', 'خريطة أجزاء السيارة')}</b><small>${T('Where faults sit', 'مكان كل عطل في العربية')}</small></a>
        <a class="tc" href="#/analysis">${SAD.icon('list', 'ti')}<b>${T('Analysis', 'التحليل')}</b><small>${T('Ranked causes', 'الأسباب المحتملة مرتبة')}</small></a>
      </div>
      <div class="r2">${statCard('compat', 'check', 'Supported cars', 'السيارات المدعومة', 'Pick your car and connect it', 'اختار عربيتك ووصلها')}${statCard('discover', 'search', 'Fault codes', 'أكواد الأعطال', 'Every code, its meaning and the first test', 'كل كود ومعناه وأول اختبار تعمله')}</div>
      <a class="wide" href="#/ev">${SAD.icon('battery', 'wi')}<span class="wt"><b>${T('Electric cars', 'قسم الكهربا')}</b><small>${T('EV models, EV faults and the 12 V battery', 'موديلات الكهربا وأعطالها وبطارية ١٢ فولت')}</small></span><span class="chev" aria-hidden="true"><svg class="arw fwd" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
      <a class="wide" href="#/prebuy">${SAD.icon('check', 'wi')}<span class="wt"><b>${T('Pre-purchase inspection', 'فحص السيارة قبل الشراء')}</b><small>${T('A report for a car you are about to buy', 'تقرير لعربية هتشتريها')}</small></span><span class="chev" aria-hidden="true"><svg class="arw fwd" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
      <div class="sh"><span class="lab">${T('Quick access', 'وصول سريع')}</span><i class="rule"></i></div>
      <div class="g2">
        <button type="button" class="tc" data-lamps>${SAD.icon('list', 'ti')}<b>${T('All twelve lamps', 'كل اللمبات')}</b><small>${T('What each dashboard lamp means', 'معنى كل لمبة في الطابلوة')}</small></button>
        <a class="tc" href="#/records">${SAD.icon('folder', 'ti')}<b>${T('Vehicle records', 'سجل العربية')}</b><small>${T('Every scan kept for this car', 'كل فحص محفوظ للعربية')}</small></a>
      </div>
      <div class="floor" aria-hidden="true"></div>
    </div>`;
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
