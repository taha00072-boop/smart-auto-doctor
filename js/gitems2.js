/* Small items: ignition indicator from readings, maintenance schedule per car. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  SAD.ignition = function () {
    const l = SAD.live.last || {}; const rpm = l['0C'], v = l['42'];
    if (!SAD.session) return { key: 'off', en: 'Not connected', ar: 'مش متصل', cls: '' };
    if (rpm != null && rpm > 100) return { key: 'run', en: 'Engine running', ar: 'المحرك شغال', cls: 'good' };
    if (v != null && v > 12.2) return { key: 'on', en: 'Ignition on, engine off', ar: 'الكونتاكت مفتوح والمحرك واقف', cls: 'warn' };
    if (v != null) return { key: 'low', en: 'Ignition on, low battery', ar: 'الكونتاكت مفتوح والبطارية ضعيفة', cls: 'bad' };
    return { key: 'on', en: 'Ignition on', ar: 'الكونتاكت مفتوح', cls: 'warn' };
  };
  const chipHTML = () => { const i = SAD.ignition(); return `<p class="ign"><span class="chip ${i.cls}">${T(i.en, i.ar)}</span> <span class="muted small">${T('(inferred from RPM and battery)', '(مستنتج من سرعة المحرك والبطارية)')}</span></p>`; };
  ['home', 'live'].forEach((r) => { const o = V[r]; if (!o) return; V[r] = function (root, arg) { o(root, arg); if (SAD.session) root.insertAdjacentHTML('afterbegin', chipHTML()); }; });

  /* the item names and the common intervals, so the early warning can name a due item in Arabic
     instead of showing the stored key */
  const ITEMS = [
    ['oil', 'Engine oil and filter', 'زيت المحرك والفلتر', 10000, '10,000 km is common in Egypt; the manual wins.', '١٠ آلاف كم شائعة في مصر، والكتيب هو المرجع.'],
    ['air', 'Air filter', 'فلتر الهواء', 20000, '', ''],
    ['plugs', 'Spark plugs', 'البوجيهات', 40000, 'Copper plugs are often 20,000-30,000 km.', 'البوجيهات النحاس غالباً من ٢٠ لـ٣٠ ألف كم.'],
    ['fuel', 'Fuel filter', 'فلتر البنزين', 40000, '', ''],
    ['cabin', 'Cabin (AC) filter', 'فلتر التكييف', 20000, '', ''],
    ['brake', 'Brake fluid', 'زيت الفرامل', 40000, 'Or every 2 years.', 'أو كل سنتين.'],
    ['coolant', 'Coolant', 'مياه التبريد', 60000, '', ''],
    ['trans', 'Gearbox oil', 'زيت الفتيس', 60000, 'Automatic: follow the manual; many are 60,000-80,000 km.', 'الفتيس الأوتوماتيك: اتبع الكتيب، وكثير منها من ٦٠ لـ٨٠ ألف كم.'],
    ['belt', 'Drive belt', 'سير المجموعة', 60000, '', ''],
    ['tyres', 'Tyres (inspect)', 'الكاوتش (فحص)', 10000, 'Also check pressure monthly.', 'وكمان افحص الضغط كل شهر.']
  ];
  SAD.maintItems = ITEMS;
  V.maint = function (root) {
    const v = SAD.vehicle();
    if (!v) { root.innerHTML = `<h1>${T('Maintenance', 'الصيانة')}</h1><div class="card empty"><p>${T('Pick a car first.', 'اختار عربية الأول.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'روح للاتصال')}</a></div>`; return; }
    const st = (SAD.db.maint && SAD.db.maint[v.id]) || {};
    const cus = (SAD.db.maintIv && SAD.db.maintIv[v.id]) || {};
    const odo = +v.odo || 0;
    root.innerHTML = `<h1>${T('Maintenance', 'الصيانة')}</h1><p class="muted small"><bdi>${esc(SAD.vehicleLabel(v))}</bdi></p>
      <section class="card"><div class="row wrap"><label>${T('Current odometer (km)', 'العداد الحالي (كم)')}<input id="mtodo" autocomplete="off" inputmode="numeric" value="${odo || ''}" placeholder="120000"></label></div>
      <p class="muted small">${T('Intervals here are the common ones in Egypt, not a maker schedule. Change any of them to match your manual: it knows your engine and your driving.', 'المسافات هنا هي الشائعة في مصر، مش جدول الشركة. غيّر أي واحدة زي ما في كتالوجك: هو اللي يعرف محركك وسواقتك.')}</p></section>
      <section class="card"><h3>${T('Items', 'البنود')}</h3>${ITEMS.map(([k, en, ar, defKm, note, noteAr]) => {
        const km = +cus[k] || defKm; const last = st[k] || ''; const left = odo && last ? km - (odo - +last) : null;
        return `<div class="acard"><div class="ac-head"><span>${esc(T(en, ar))}</span>${left == null ? `<span class="chip">${T('no record', 'مفيش سجل')}</span>` : left <= 0 ? `<span class="chip bad">${T('due now', 'مستحق الآن')}</span>` : `<span class="chip ${left < 1500 ? 'warn' : 'good'}">${T(left + ' km left', 'فاضل ' + left + ' كم')}</span>`}</div>
          <div class="row wrap"><label>${T('Last done at (km)', 'اتعمل عند (كم)')}<input data-mk="${k}" autocomplete="off" inputmode="numeric" value="${esc(last)}" placeholder="90000"></label><label>${T('Every (km)', 'كل كام كم')}<input data-mi="${k}" autocomplete="off" inputmode="numeric" min="500" step="500" value="${km}" placeholder="${defKm}"></label></div>
          ${note ? `<p class="muted small">${esc(T(note, noteAr))}</p>` : ''}</div>`; }).join('')}
      <div class="row wrap noprint"><button class="btn primary" id="mtsave">${T('Save', 'احفظ')}</button></div></section>`;
    $('#mtsave', root).addEventListener('click', () => {
      const o = +$('#mtodo', root).value || 0; if (o) { v.odo = o; }
      const m = {}, iv = {};
      SAD.$$('[data-mk]', root).forEach((x) => { if (x.value) m[x.dataset.mk] = +x.value; });
      SAD.$$('[data-mi]', root).forEach((x) => { const n = +x.value; if (n >= 500) iv[x.dataset.mi] = n; });
      SAD.db.maint = SAD.db.maint || {}; SAD.db.maint[v.id] = m;
      SAD.db.maintIv = SAD.db.maintIv || {}; SAD.db.maintIv[v.id] = iv;
      SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); SAD.render();
    });
  };
  SAD.addTile('maint', 'wrench', 'Maintenance', 'الصيانة', 'What is due, by kilometres', 'المستحق بالكيلومترات', 10);
})();
