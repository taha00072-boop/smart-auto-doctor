/* Shell: bottom tabs (peers, no history stacking), home tiles, hero. Later modules add tiles with SAD.addTile. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  /* the tabs, the tools and addTile live in js/routes.js now: one table names every path.
     This file only draws them. */
  const TABS = SAD.routes.tabs();
  const HOME = 'home', MORE = 'more';

  SAD.renderNav = function (route) {
    const nav = $('#nav'); const cur = route;
    /* one navigation on every screen size: the same five tabs, read from the registry */
    const items = TABS.map((k) => { const e = SAD.routes.get(k) || {}; return [k, e.icon || 'grid', e.en || k, e.ar || k, e.barEn || '', e.barAr || '']; });
    const onTab = (k) => cur === k || (k === 'more' && !SAD.TABS.includes(cur));
    nav.innerHTML = items.map(([k, ic, en, ar, ben, bar]) => `<a href="${SAD.routes.href(k)}" data-tab="${k}" class="${onTab(k) ? 'on' : ''}${bar ? ' shrt' : ''}" ${cur === k ? 'aria-current="page"' : ''}>${SAD.icon(ic)}<span class="lb">${T(en, ar)}</span>${bar ? `<span class="lb2">${T(ben || en, bar)}</span>` : ''}${k === 'diagnose' ? '<i class="badge" data-badge hidden></i>' : ''}</a>`).join('');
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
  const tileHTML = (t) => `<a class="card tile" href="${SAD.routes.href(t[0])}">${SAD.icon(t[1], 'ti')}<b>${T(t[2], t[3])}</b><small>${T(t[4], t[5])}</small></a>`;
  V.more = function (root) {
    root.innerHTML = `<h1>${T('All tools', 'كل الأدوات')}</h1>${SAD.install ? SAD.install.bar('row') : ''}<section class="grid3 tiles">${SAD.TILES.map(tileHTML).join('')}</section>
      <section class="principle-q"><h3>${T('Our rule', 'مبدأنا')}</h3><p>${T('The app says what it reads, what it only guesses, and what needs real testing. A code read from the car is a fact. A cause is a probable diagnosis until a test confirms it.', 'التطبيق بيقول إيه اللي بيقراه، وإيه اللي بيخمنه بس، وإيه اللي محتاج اختبار حقيقي. الكود اللي بيتقرا من العربية حقيقة. السبب احتمال لحد ما اختبار يأكده.')}</p></section>`;
  };
  /* a hash the app does not know: one short page in the app's own styling, one way back */
  V.notfound = function (root) {
    root.innerHTML = `<div class="row between wrap"><h1>${T('This page is not here', 'الصفحة مش موجودة')}</h1></div>
      <section class="card"><p class="muted">${T('The link you opened does not lead to a screen in the app. It may be from an older version.', 'اللينك اللي فتحته مش بيوصّل لشاشة في التطبيق. ممكن يكون من نسخة قديمة.')}</p>
      <p><a class="btn" href="${SAD.routes.href(HOME)}">${T('Go to the home screen', 'ارجع للرئيسية')}</a></p></section>`;
  };
  const HERO = `<svg class="hero-ic" viewBox="0 0 200 120" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d27a"/><stop offset="1" stop-color="#b8902a"/></linearGradient><radialGradient id="hglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d4af37" stop-opacity=".35"/><stop offset="1" stop-color="#d4af37" stop-opacity="0"/></radialGradient></defs><ellipse cx="100" cy="64" rx="96" ry="52" fill="url(#hglow)"/><path d="M24 78 Q28 56 52 50 L72 34 Q80 30 92 30 H124 Q138 30 148 38 L166 52 Q182 56 184 78 V88 H24Z" fill="#1c1f27" stroke="url(#hg)" stroke-width="2.5" stroke-linejoin="round"/><path d="M78 40 H118 Q130 40 138 48 L146 54 H66Z" fill="#10151c" stroke="#d4af37" stroke-opacity=".5"/><circle cx="62" cy="88" r="13" fill="#0e1015" stroke="url(#hg)" stroke-width="3"/><circle cx="150" cy="88" r="13" fill="#0e1015" stroke="url(#hg)" stroke-width="3"/><circle cx="62" cy="88" r="4" fill="#d4af37"/><circle cx="150" cy="88" r="4" fill="#d4af37"/><path d="M96 14v10M104 10v14M112 14v10" stroke="#d4af37" stroke-width="2.5" stroke-linecap="round" class="hero-pulse"/></svg>`;
  /* ---------- home: the identity screen ---------- */
  const count = (o) => (o ? Object.keys(o).length : 0);
  const statCard = (href, icon, en, ar, subEn, subAr) => `<a class="ct" href="${SAD.routes.href(href)}">${SAD.icon(icon, 'ci')}<span>${T(en, ar)}</span><small>${T(subEn, subAr)}</small></a>`;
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
      <div class="sh"><span class="lab">${T('Your tools', 'أدواتك')}</span><i class="rule"></i><a class="all" href="${SAD.routes.href(MORE)}">${T('View all', 'عرض الكل')}</a></div>
      <div class="g2 tiles-uni">
        ${SAD.routes.home().map((k) => {
          const e = SAD.routes.get(k); if (!e) return '';
          const ic = SAD.icon(e.icon, 'ti'), b = T(e.en, e.ar), sm = T(e.subEn, e.subAr);
          if (e.action) return `<button type="button" class="tc" data-${k}>${ic}<b>${b}</b><small>${sm}</small></button>`;
          const badge = k === 'live' ? simBadge : (k === 'records' ? codeBadge : '');
          return `<a class="tc" href="${SAD.routes.href(k)}">${ic}<b>${b}</b><small>${sm}</small>${badge}</a>`;
        }).join('\n        ')}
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
