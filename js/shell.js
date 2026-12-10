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
  /* Navigation never grows the browser's history: the address is replaced and the app keeps its own
     stack, so a back press undoes one screen and the exit question is always one press away. */
  /* one tap, one navigation: a second call inside the same instant is a double tap on the same
     button, not a second thing he asked for */
  let navAt = 0;
  SAD.nav = function (h) {
    const now = Date.now();
    if (now - navAt < 220) return;
    navAt = now;
    const to = String(h || '').charAt(0) === '#' ? String(h) : '#/' + String(h || '');
    if (location.hash === to) { SAD.render(); return; }
    if (SAD.stackPush) SAD.stackPush(to);
    try { history.replaceState({ sad: 'route' }, '', to); } catch (e) { try { location.replace(to); } catch (e2) {} }
    if (SAD.rearmGuard) SAD.rearmGuard();
    SAD.render();
  };
  SAD.goTab = function (k) { SAD.nav(k); };
  SAD.go = function (r) { SAD.nav(r); };

  /* no library sizes anywhere a customer can see: the tile says what the screen is for, not how big it is */
  const tileHTML = (t) => `<a class="card tile" href="${SAD.routes.href(t[0])}">${SAD.icon(t[1], 'ti')}<b>${T(t[2], t[3])}</b><small>${T(t[4], t[5])}</small></a>`;
  /* «المزيد»: his workshop first, then every screen in the app inside named groups.
     One row per screen, two to a line so the page stays short, and a tile no group names falls
     into «اعرف» so a new tool can never disappear from here. */
  const MORE_SECTIONS = [
    { h: ['Read your car', 'اقرأ عربيتك'], k: ['diagnose', 'live', 'discover', 'analysis', 'postclear', 'baseline', 'ecu', 'car', 'freeze'] },
    { h: ['Test and confirm', 'اختبر وأتأكد'], k: ['quick', 'pretrip', 'vib', 'ready', 'guide', 'battery', 'drive', 'o2', 'symptom'] },
    { h: ['My car', 'عربيتي'], k: ['records', 'carnet', 'maint', 'trips', 'odo', 'fuel', 'prebuy', 'compat'] },
    { h: ['Workshop and reports', 'الورشة والتقارير'], k: ['wshop', 'staff', 'jobs', 'workshop', 'carreport', 'repair', 'handover', 'delivery', 'emit', 'dash', 'reset', 'emergency'] },
    { h: ['Learn', 'اعرف'], k: ['ev', 'backup'] },
    { h: ['Settings and help', 'الإعدادات والمساعدة'], k: ['about', 'audit', 'license'] }
  ];
  const moreCell = (k) => {
    const e = SAD.routes.get(k); if (!e) return '';
    return `<a class="mcell" href="${SAD.routes.href(k)}"><span class="mi">${SAD.icon(e.icon)}</span><span class="mt">${T(e.en, e.ar)}</span></a>`;
  };
  /* his workshop, where he can see it and fill it in: the same three fields the reports print */
  function wsEdit() {
    if (SAD.requireActive && !SAD.requireActive()) return;
    const s = SAD.shop();
    let draft;                       /* undefined = keep what is stored, '' = remove it */
    const pr = SAD.modal({
      title: T('Your workshop details', 'بيانات ورشتك'),
      html: `<p class="muted small">${T('These print on your reports and appear in the audit log.', 'دي بتتطبع في تقاريرك وبتظهر في سجل العمليات.')}</p>
        <div class="wsav"><span class="sav" id="wsw-av">${s.logo ? `<img src="${esc(s.logo)}" alt="">` : `<i>${esc((s.name || 'S').charAt(0).toUpperCase())}</i>`}</span>
          <label class="btn sm">${T('Pick a logo', 'اختار لوجو')}<input type="file" id="wsw-logo" accept="image/*" hidden></label>
          <button type="button" class="btn sm danger" id="wsw-logo-clr">${T('Remove', 'امسح')}</button></div>
        <label>${T('Workshop', 'الورشة')}<input id="wsw-name" value="${esc(s.name)}"></label>
        <label>${T('Technician', 'الفني')}<input id="wsw-tech" value="${esc(s.tech)}"></label>
        <label>${T('Phone', 'الهاتف')}<input id="wsw-phone" type="tel" inputmode="tel" value="${esc(s.phone)}"></label>
        <label>${T('Address (printed on reports)', 'العنوان (يُطبع في التقارير)')}<input id="wsw-addr" value="${esc(s.address)}"></label>
        <p class="muted small">${T('The logo is shrunk to a small avatar and kept on this phone only.', 'اللوجو بيتصغّر عشان يبقى صغير، وبيتحفظ على الموبايل ده بس.')}</p>`,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save', 'احفظ'), value: true, primary: true }]
    });
    const paint = (data) => {
      const box = SAD.$('#wsw-av'); if (!box) return;
      const nm = SAD.$('#wsw-name');
      box.innerHTML = data ? `<img src="${esc(data)}" alt="">` : `<i>${esc(((nm && nm.value) || 'S').trim().charAt(0).toUpperCase())}</i>`;
    };
    const li = SAD.$('#wsw-logo');
    if (li) li.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      SAD.readLogo(f, (data) => {
        if (!data) { SAD.toast(T('That image could not be used.', 'الصورة دي مش عارف أستخدمها.'), 'bad'); return; }
        draft = data; paint(data);
      });
    });
    const clr = SAD.$('#wsw-logo-clr');
    if (clr) clr.addEventListener('click', () => { draft = ''; paint(''); });
    pr.then((ok) => {
      if (!ok) return;
      const f = SAD.modalFields || {};
      const st = SAD.db.settings;
      st.workshop = String(f['wsw-name'] || '').trim();
      st.technician = String(f['wsw-tech'] || '').trim();
      st.phone = String(f['wsw-phone'] || '').trim();
      st.address = String(f['wsw-addr'] || '').trim();
      if (draft !== undefined) { if (draft) st.logo = draft; else delete st.logo; }
      SAD.save();
      SAD.audit({ module: 'settings', action: 'بيانات الورشة', oldValue: '-', newValue: st.workshop || '-' });
      SAD.toast(T('Saved', 'اتحفظ'));
      SAD.render();
    });
  }
  const wsCard = () => {
    const s = SAD.shop();
    const empty = !s.name && !s.tech && !s.phone && !s.address && !s.logo;
    const line = [s.tech, s.phone].filter(Boolean).map((x) => esc(x)).join(' · ');
    return `<section class="wscard">${SAD.shopAvatar('wsi')}
      <span class="wst"><b>${esc(s.name || T('Your workshop', 'ورشتك'))}</b>${empty ? `<small>${T('Add the name and phone that print on your reports', 'ضيف الاسم والتليفون اللي بيتطبعوا في تقاريرك')}</small>` : (line ? `<small>${line}</small>` : '')}${s.address ? `<small class="wsa">${esc(s.address)}</small>` : ''}</span>
      <button type="button" class="btn sm" id="ws-edit">${empty ? T('Add', 'ضيف') : T('Change', 'تعديل')}</button></section>`;
  };
  V.more = function (root) {
    const active = SAD.isActive ? SAD.isActive() : false;
    const hide = active ? ['start'] : [];
    const used = Object.create(null);
    MORE_SECTIONS.forEach((s) => s.k.forEach((k) => { used[k] = 1; }));
    const extra = SAD.TILES.map((t) => t[0]).filter((k) => !used[k] && hide.indexOf(k) < 0);
    const secs = MORE_SECTIONS.map((s) => ({ h: s.h, k: s.k.slice() }));
    if (extra.length) secs[secs.length - 2].k = secs[secs.length - 2].k.concat(extra);
    const num = (n) => (SAD.lang === 'ar' ? SAD.arNum(n) : String(n));
    let seq = 0;
    const body = secs.map((s) => {
      const cells = s.k.filter((k) => hide.indexOf(k) < 0).map(moreCell).join('');
      if (!cells) return '';
      seq += 1;
      return `<section class="mcard"><div class="mhead"><span class="mnum">${num(seq)}</span><h2>${T(s.h[0], s.h[1])}</h2></div><div class="mgrid">${cells}</div></section>`;
    }).join('');
    root.innerHTML = `<h1>${T('More', 'المزيد')}</h1>
      <p class="muted small msub">${T('Your workshop, then every screen in the app, grouped the way the work goes.', 'ورشتك، وبعدها كل شاشات التطبيق مقسّمة زي ما الشغل بيمشي.')}</p>
      ${wsCard()}
      ${SAD.install ? SAD.install.bar('row') : ''}
      ${body}`;
    const b = SAD.$('#ws-edit', root);
    if (b) b.addEventListener('click', wsEdit);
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
