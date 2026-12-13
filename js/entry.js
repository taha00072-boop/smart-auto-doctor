/* The entry screen. One thing opens this app: an activation code.
   No trial, no demo, no simulation, no packages and no prices. Above the code box the page
   says what the app does and answers the questions people ask before they pay for a key. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  /* Contact number for a key. The same number is published on the privacy page. */
  const WA = '201115978012';
  /* older builds cached a trial panel with prices here; nothing reads it now */
  try { localStorage.removeItem('sad.entrycfg.v1'); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ }
  let waN = 0;
  const WA_ICON_PATHS = { cut: 'M68.772 55.603c-1.378-3.061-2.828-3.123-4.137-3.176l-3.524-.043c-1.226 0-3.218.46-4.902 2.3s-6.435 6.287-6.435 15.332 6.588 17.785 7.506 19.013 12.718 20.381 31.405 27.75c15.529 6.124 18.689 4.906 22.061 4.6s10.877-4.447 12.408-8.74 1.532-7.971 1.073-8.74-1.685-1.226-3.525-2.146-10.877-5.367-12.562-5.981-2.91-.919-4.137.921-4.746 5.979-5.819 7.206-2.144 1.381-3.984.462-7.76-2.861-14.784-9.124c-5.465-4.873-9.154-10.891-10.228-12.73s-.114-2.835.808-3.751c.825-.824 1.838-2.147 2.759-3.22s1.224-1.84 1.836-3.065.307-2.301-.153-3.22-4.032-10.011-5.666-13.647', body: 'M87.184 25.227c-33.733 0-61.166 27.423-61.178 61.13a60.98 60.98 0 0 0 9.349 32.535l1.455 2.313-6.179 22.558 23.146-6.069 2.235 1.324c9.387 5.571 20.15 8.517 31.126 8.523h.023c33.707 0 61.14-27.426 61.153-61.135a60.75 60.75 0 0 0-17.895-43.251 60.75 60.75 0 0 0-43.235-17.928z' };
  /* The WhatsApp mark, one colour (currentColor), drawn inline so no image is fetched. Each use gets its own mask id. */
  function waIcon() { const id = 'wa-cut-' + (++waN); return '<svg class="wa-ic" viewBox="21 20 134 134" width="26" height="26" aria-hidden="true" focusable="false"><defs><mask id="' + id + '"><rect x="0" y="0" width="175.216" height="175.552" fill="#fff"/><path fill="#000" d="' + WA_ICON_PATHS.cut + '"/></mask></defs><path fill="currentColor" mask="url(#' + id + ')" d="' + WA_ICON_PATHS.body + '"/></svg>'; }

  const deviceId = () => (SAD.licenseClient && SAD.licenseClient.deviceId ? SAD.licenseClient.deviceId() : '');

  /* what a key opens: ten cards, icon + name + one honest line */
  const FEATURES = [
    ['scan', 'Fault scanner', 'ماسح الأعطال', 'Reads the fault codes from your car over OBD-II', 'بيقرأ أكواد عربيتك من وصلة OBD-II'],
    ['wave', 'Live data', 'بيانات حية', 'Sensor readings that keep updating', 'قراءات حساسات بتتحدث وهي شغالة'],
    ['pulse', 'Fault codes', 'أكواد الأعطال', 'Each code, its meaning and the first test', 'كل كود ومعناه وأول اختبار تعمله'],
    ['shield', 'Emergency', 'الطوارئ', 'The first minute of a fault, step by step', 'أول دقيقة في العطل، خطوة بخطوة'],
    ['mic', 'Ask the mechanic', 'اسأل الميكانيكي', 'Ask by voice or text, answers from the app', 'اسأل بالصوت أو الكتابة، ويرد من التطبيق'],
    ['folder', 'Car notebook', 'دفتر العربية', 'Licence, insurance, inspection and dates', 'الرخصة والتأمين والفحص والتواريخ'],
    ['fuel', 'Fuel', 'الوقود', 'Fill-ups and L/100 km from your own numbers', 'تفويلات واستهلاك من أرقامك إنت'],
    ['wrench', 'Maintenance', 'الصيانة', 'What is due, by kilometres, per car', 'المستحق بالكيلومترات لكل عربية'],
    ['grid', 'Workshop mode', 'وضع الورشة', 'Customers, jobs and invoices for a shop', 'عملاء وشغل وفواتير لورشة'],
    ['printer', 'Reports', 'التقارير', 'A scan report you print or share', 'تقرير فحص تطبعه أو تشاركه']
  ];
  const featCard = (f) => `<div class="sq">${SAD.icon(f[0], 'ci')}<b>${T(f[1], f[2])}</b><small>${T(f[3], f[4])}</small></div>`;

  /* the questions people ask before they buy a key, answered plainly */
  const ANSWERS = [
    ['car', 'About the app', 'عن التطبيق',
      'It reads the fault codes from the car over an OBD-II adapter, explains them in Arabic and keeps a record for every car. Reading needs the adapter; explaining, saving and printing work offline after activation.',
      'بيقرأ أكواد الأعطال من العربية عن طريق وصلة OBD-II، ويفسّرها بالعربي، ويحفظ سجل لكل عربية. القراءة نفسها محتاجة وصلة؛ الشرح والحفظ والطباعة شغالين أوفلاين بعد التفعيل.'],
    ['search', 'Common questions', 'الأسئلة الشائعة',
      'No internet? The app works offline after activation. Adapter? OBD-II, Bluetooth or classic. Any car? Any car with an OBD-II port, and how much it can read depends on the car: the app says so when it cannot read something.',
      'محتاج نت؟ لأ، بعد التفعيل التطبيق شغال أوفلاين. الوصلة؟ OBD-II بلوتوث أو كلاسيك. أي عربية؟ أي عربية فيها منفذ OBD-II، وقد إيه يقدر يقرأ بيختلف حسب العربية، والتطبيق بيقول الحقيقة لما ميقدرش يقرأ حاجة.'],
    ['list', 'How to use it', 'دليل الاستخدام',
      '1) Activate the code. 2) Plug the adapter and pick the car. 3) Run a scan. 4) Read the report and share it.',
      '١) فعّل الكود. ٢) وصّل الوصلة واختار العربية. ٣) اعمل فحص. ٤) اقرأ التقرير وشاركه.'],
    ['check', 'Terms of use', 'شروط الاستخدام',
      'The key is tied to your device, works on a limited number of devices, and stops if it is cancelled. The app is a helper, not a replacement for a specialist inspection. Do not use it while driving.',
      'الكود بيتربط بجهازك، وبيشتغل على عدد محدود من الأجهزة، وبيتوقف لو اتلغى. التطبيق أداة مساعدة ومش بديل عن فحص متخصص. متستخدمهوش وإنت سايق.'],
    ['shield', 'Privacy', 'الخصوصية',
      'The workshop\'s records stay on this phone. What leaves is the licence check and a usage count with no names in it (which screen opened, which action ran). Nothing anyone types is sent. The full privacy page is in Settings.',
      'سجلات الورشة بتفضل على الموبايل ده. اللي بيطلع: التأكد من الترخيص، وإحصائية استخدام من غير أسماء (أنهي شاشة اتفتحت، وأنهي زرار اشتغل). مفيش أي كلام حد كتبه بيتبعت. صفحة الخصوصية كاملة في الإعدادات.'],
    ['clock', 'Getting a new key', 'استرجاع الكود',
      'If the key does not work, message us on WhatsApp and we will look at it with you. If you changed the phone or the browser, send your number and a picture of the payment and we will send a new key; the old one stops.',
      'لو الكود مشتغلش، كلّمنا على واتساب وهنراجعه معاك. ولو غيّرت التليفون أو المتصفح، ابعت رقمك وصورة الدفع وهنبعتلك كود جديد والقديم يتوقف.']
  ];
  let licAsked = false;
  const ansCard = (a) => `<details class="card inner ans"><summary>${SAD.icon(a[0], 'ci')}<b>${T(a[1], a[2])}</b></summary><p class="muted small">${T(a[3], a[4])}</p></details>`;

  V.start = function (root) {
    const lic = SAD.license.current();
    const rec = SAD.db.license || {};
    const dev = deviceId();

    if (lic.active) {
      const tierName = ({ basic: T('Basic', 'أساسي'), pro: T('Pro', 'احترافي'), advanced: T('Advanced', 'متقدم') })[lic.tier] || String(lic.tier || '').toUpperCase();
      const permanent = !lic.expires;
      const soon = lic.expires && (lic.expires - Date.now() < 30 * 864e5);
      root.innerHTML = `<h1>${T('Activation', 'التفعيل')}</h1>
        <section class="card good">
          <h3>${T('The full version is activated', 'النسخة الكاملة مفعّلة')}</h3>
          <p class="muted small">${T('This phone carries a license, and every feature of the app is open on it. Nothing here sells anything: the app only reads the state of the license on this device.', 'الموبايل ده عليه ترخيص، وكل مميزات التطبيق مفتوحة عليه. مفيش هنا أي بيع: التطبيق بيقرأ حالة الترخيص على الجهاز ده بس.')}</p>
          <dl class="kv">
            <dt>${T('License type', 'نوع الترخيص')}</dt><dd>${permanent ? T('Full version, permanent', 'نسخة كاملة دائمة') : T('Full version until ', 'نسخة كاملة حتى ') + SAD.fmtDate(lic.expires)}</dd>
            <dt>${T('Level', 'المستوى')}</dt><dd><bdi>${esc(tierName)}</bdi></dd>
            <dt>${T('How it was activated', 'طريقة التفعيل')}</dt><dd>${rec.provider === 'supabase' ? T('Activation code', 'كود تفعيل') : T('Manual activation code', 'كود تفعيل يدوي')}</dd>
            ${rec.activatedAt ? `<dt>${T('Activated on', 'تاريخ التفعيل')}</dt><dd>${SAD.fmtDate(rec.activatedAt)}</dd>` : ''}
            ${lic.expires ? `<dt>${T('Expires', 'ينتهي')}</dt><dd>${SAD.fmtDate(lic.expires)}</dd>` : ''}
            <dt>${T('Device id', 'معرف الجهاز')}</dt><dd><bdi>${esc(dev)}</bdi></dd>
          </dl>
          ${soon ? `<p class="note warn">${T('This license ends on ', 'الترخيص ده بينتهي في ')}${SAD.fmtDate(lic.expires)}. ${T('Renewal happens outside the app.', 'التجديد بيحصل برة التطبيق.')}</p>` : ''}
          <div class="row wrap"><a class="btn primary" href="#/home">${T('Go to the app', 'افتح التطبيق')}</a>
          ${rec.provider === 'supabase' ? `<button class="btn" id="lref" type="button">${T('Check the license now', 'حدّث حالة الترخيص')}</button>` : ''}</div>
          <p class="muted small" id="lrefmsg">${rec.checkedAt ? T('Last check with the server: ', 'آخر تحقق مع السيرفر: ') + SAD.fmtDate(rec.checkedAt) : ''}</p>
        </section>`;
      /* A plan change on the server shows up the moment this screen opens, not a day later: the
         periodic check only runs once every recheckHours. Asked once per visit, so a phone with no
         internet is not asked again on every render. */
      const lb = $('#lref', root);
      const ask = async (manual) => {
        const msg = $('#lrefmsg', root);
        if (msg) msg.textContent = T('Checking...', 'بيتحقق...');
        const r = await SAD.license.forceRefresh();
        if (r && r.ok) { if (manual) SAD.toast(T('The license was updated', 'الترخيص اتحدّث'), 'good'); SAD.render(); return; }
        if (r && r.offline) {
          if (msg) msg.textContent = T('No internet right now. The license on this phone still works.', 'مفيش نت دلوقتي. الترخيص اللي على الموبايل شغال زي ما هو.');
          if (manual) SAD.toast(T('No internet right now', 'مفيش نت دلوقتي'), 'warn');
          return;
        }
        SAD.render();
      };
      if (lb) lb.addEventListener('click', () => { lb.disabled = true; ask(true); });
      if (!licAsked && rec.provider === 'supabase' && navigator.onLine && (!rec.checkedAt || Date.now() - rec.checkedAt > 120000)) { licAsked = true; ask(false); }
      return;
    }

    const waMsg = T('I want a code for Smart Auto Doctor. Device id: ', 'عايز كود لـSmart Auto Doctor. معرف الجهاز: ') + dev;
    const waHref = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(waMsg);
    root.innerHTML = `<h1>${T('Activation', 'التفعيل')}</h1>

    <section class="card"><div class="row wrap" style="align-items:center;gap:12px">${SAD.mascot ? SAD.mascot(96, { state: 'talk' }) : ''}<div style="flex:1;min-width:180px">
      <p style="margin:0"><b><bdi dir="ltr">Smart Auto Doctor</bdi></b></p>
      <p style="margin:.2rem 0 0">${T('Car fault diagnosis from your phone', 'تشخيص أعطال العربية من موبايلك')}</p>
      <p class="muted small" style="margin:.35rem 0 0">${T('One code opens the whole app on this phone. Before that you can browse the fault codes, the emergency steps, the car parts map and the pre-purchase page.', 'كود واحد بيفتح التطبيق كله على الموبايل ده. قبل كده بتتصفح أكواد الأعطال، وخطوات الطوارئ، وخريطة أجزاء العربية، وصفحة الفحص قبل الشراء. أي ميزة تلمسها بتطلب كود التفعيل.')}</p>
    </div></div></section>

    <section class="keybox"><h3>${T('Activation code', 'كود التفعيل')}</h3>
      <form id="actf" autocomplete="off">
        <input id="akey" placeholder="SAD-XXXX-XXXX-XXXX" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${T('Activation code', 'كود التفعيل')}" required>
        <button class="btn primary" type="submit" id="ago">${T('Activate', 'فعّل')}</button>
      </form>
      <p id="amsg" class="muted small" role="status"></p></section>

    <section class="card"><h3>${T('Order a code on WhatsApp', 'اطلب الكود عبر واتساب')}</h3>
      <p class="muted small">${T('The message already carries your device id, so the key comes back tied to this phone.', 'الرسالة فيها معرف الجهاز جاهز، عشان الكود يرجع مربوط بالموبايل ده.')}</p>
      <p class="devid"><span>${T('Device id', 'معرف الجهاز')}:</span> <bdi>${esc(dev)}</bdi></p>
      <div class="row wrap"><a class="btn wa" id="wa" href="${waHref}" target="_blank" rel="noopener">${waIcon()}<span>${T('WhatsApp', 'واتساب')}</span></a></div>
      <p class="muted small" style="margin:.85rem 0 .35rem">${T('Want to look around first? Browsing is open, and nothing is saved or computed until the code is in.', 'عايز تتفرج الأول؟ التصفح مفتوح، ومفيش أي حفظ أو حساب قبل الكود.')}</p>
      <div class="row wrap"><a class="btn browse-in" id="browse-in" href="#/home">${T('Browse', 'تصفح')}</a></div></section>

    ${SAD.push ? SAD.push.card(T, esc) : ''}
    ${SAD.reminders ? SAD.reminders.card(T, esc) : ''}

    <section class="card"><h3>${T('What you get', 'إيه اللي هتاخده')}</h3><div class="featgrid">${FEATURES.map(featCard).join('')}</div></section>

    <section class="card"><h3>${T('Clear answers before you activate', 'إجابات واضحة قبل التفعيل')}</h3><div class="grid2">${ANSWERS.map(ansCard).join('')}</div></section>

    ${SAD.codeSuggest ? SAD.codeSuggest.html((() => { const v = SAD.vehicle && SAD.vehicle(); return v ? { make: v.make, model: v.model, year: v.year } : {}; })()) : ''}`;

    if (SAD.codeSuggest) SAD.codeSuggest.bind(root);
    if (SAD.push) SAD.push.bind(root);
    if (SAD.reminders) SAD.reminders.bind(root);

    const form = $('#actf', root);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = $('#ago', root); b.disabled = true;
      const r = await SAD.license.activate($('#akey', root).value);
      b.disabled = false;
      if (r.ok) { if (SAD.syncActivationTile) SAD.syncActivationTile(); SAD.toast(T('Activated', 'تم التفعيل'), 'good'); SAD.render(); return; }
      $('#amsg', root).textContent = T('Invalid key: ', 'كود غير صالح: ') + SAD.licenseClient.reasonText(r.reason, T);
    });
    const k = $('#akey', root); if (k) k.focus();
  };

  /* One activation screen for the whole app: #/start and the older #/license are the same page. */
  V.license = V.start;

  /* The Activation card in More opens on the license state, whatever it is. */
  function syncTile() {
    if (SAD.TILES.some((t) => t[0] === 'license')) SAD.TILES = SAD.TILES.filter((t) => t[0] !== 'license');
    if (!SAD.TILES.some((t) => t[0] === 'start') && SAD.addTile) SAD.addTile('start', 'key', 'Activation', 'التفعيل', 'License state and code', 'حالة الترخيص والكود', 9);
  }
  SAD.syncActivationTile = syncTile;
  syncTile();
})();


/* Screens that exist in the shell but hold the app's own library. Without a code they show the
   screen's title and an empty state: browsing shows the shape of the app and none of its content. */
(function () {
  const SAD = window.SAD; if (!SAD || !SAD.views) return;
  const T = SAD.T;
  const EMPTY = [
    ['discover', T('Fault codes', 'أكواد الأعطال'), T('the code library', 'مكتبة الأكواد')],
    ['emergency', T('Emergency', 'الطوارئ'), T('the first-minute steps', 'خطوات أول دقيقة')],
    ['car', T('Car parts map', 'خريطة أجزاء السيارة'), T('the parts and where faults sit', 'أجزاء العربية وأماكن الأعطال')],
    ['compat', T('Supported cars', 'السيارات المدعومة'), T('the list of supported cars', 'قائمة السيارات المدعومة')],
    ['analysis', T('Analysis', 'التحليل'), T('the ranked causes', 'الأسباب المحتملة')],
    ['audit', T('Audit log', 'سجل العمليات'), T('the log', 'سجل العمليات')]
  ];
  EMPTY.forEach(function (e) {
    const route = e[0], title = e[1], what = e[2], fn = SAD.views[route];
    if (!fn) return;
    SAD.views[route] = function (root) {
      if (SAD.isActive()) return fn.apply(this, arguments);
      root.innerHTML = '<h1>' + title + '</h1><section class="card"><h3>' +
        T('This content opens with a code', 'المحتوى ده بيتفتح بكود') + '</h3><p class="muted">' +
        T('The screen is here, but ' + what + ' opens with an activation code. Without the code you see the shape of the app only.',
          'الشاشة موجودة في التطبيق، لكن ' + what + ' بتتفتح بكود التفعيل. من غير الكود بتشوف شكل التطبيق بس.') +
        '</p><div class="row wrap"><a class="btn primary" href="#/start">' +
        T('Ask for an activation code', 'اطلب كود تفعيل') + '</a><a class="btn" href="#/home" data-lock-home>' +
        T('Back to home', 'رجوع للرئيسية') + '</a></div></section>';
      document.body.classList.add('route-empty');
      if (SAD.isolateLatin) SAD.isolateLatin(root);
    };
  });
})();
