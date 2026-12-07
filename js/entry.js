/* The entry screen: the identity, one box for an activation code, and how to get a key back.
   Nothing else. No trial, no demo, no packages, no prices: activation and renewal happen
   outside the app, and the app only reads the state of the license on this phone. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  /* Contact number for a lost key. The same number is published on the privacy page. */
  const WA = '201115978012';
  /* An older build cached the panel's plans and prices here. The app reads none of it now. */
  try { localStorage.removeItem('sad.entrycfg.v1'); } catch (e) {}
  let waN = 0;
  const WA_ICON_PATHS = { cut: 'M68.772 55.603c-1.378-3.061-2.828-3.123-4.137-3.176l-3.524-.043c-1.226 0-3.218.46-4.902 2.3s-6.435 6.287-6.435 15.332 6.588 17.785 7.506 19.013 12.718 20.381 31.405 27.75c15.529 6.124 18.689 4.906 22.061 4.6s10.877-4.447 12.408-8.74 1.532-7.971 1.073-8.74-1.685-1.226-3.525-2.146-10.877-5.367-12.562-5.981-2.91-.919-4.137.921-4.746 5.979-5.819 7.206-2.144 1.381-3.984.462-7.76-2.861-14.784-9.124c-5.465-4.873-9.154-10.891-10.228-12.73s-.114-2.835.808-3.751c.825-.824 1.838-2.147 2.759-3.22s1.224-1.84 1.836-3.065.307-2.301-.153-3.22-4.032-10.011-5.666-13.647', body: 'M87.184 25.227c-33.733 0-61.166 27.423-61.178 61.13a60.98 60.98 0 0 0 9.349 32.535l1.455 2.313-6.179 22.558 23.146-6.069 2.235 1.324c9.387 5.571 20.15 8.517 31.126 8.523h.023c33.707 0 61.14-27.426 61.153-61.135a60.75 60.75 0 0 0-17.895-43.251 60.75 60.75 0 0 0-43.235-17.928z' };
  /* The WhatsApp mark, one colour (currentColor), drawn inline so no image is fetched. Each use gets its own mask id. */
  function waIcon() { const id = 'wa-cut-' + (++waN); return '<svg class="wa-ic" viewBox="21 20 134 134" width="26" height="26" aria-hidden="true" focusable="false"><defs><mask id="' + id + '"><rect x="0" y="0" width="175.216" height="175.552" fill="#fff"/><path fill="#000" d="' + WA_ICON_PATHS.cut + '"/></mask></defs><path fill="currentColor" mask="url(#' + id + ')" d="' + WA_ICON_PATHS.body + '"/></svg>'; }

  const deviceId = () => (SAD.licenseClient && SAD.licenseClient.deviceId ? SAD.licenseClient.deviceId() : '');

  /* IANA time zone of the phone, sent with the trial request. */
  function tz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } }
  /* One public server call. No prices and no packages are read here any more: only the trial. */
  async function call(fn, body) {
    const c = (SAD.config && SAD.config.supabase) || {};
    if (!c.url || !c.anonKey) return null;
    const headers = { 'Content-Type': 'application/json', apikey: c.anonKey };
    if (/^eyJ/.test(c.anonKey)) headers.Authorization = 'Bearer ' + c.anonKey;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 8000) : null;
    try {
      const res = await fetch(c.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(body || {}), signal: ctl ? ctl.signal : undefined });
      if (!res.ok) return null;
      const j = await res.json();
      return j && typeof j === 'object' ? j : null;
    } catch (e) { return null; } finally { if (timer) clearTimeout(timer); }
  }
  /* A trial is a real key from the server with a short life. It opens the app for browsing
     only: the same five screens a phone with no key sees, and nothing that reads or saves. */
  SAD.isTrial = function () {
    const t = SAD.db.trial; if (!t || !t.until) return false;
    return t.until > Date.now() && SAD.license.current().active;
  };

  V.start = function (root) {
    const lic = SAD.license.current();
    const rec = SAD.db.license || {};
    const dev = deviceId();
    const trial = SAD.isTrial();

    /* a real key, confirmed on the server for this device: the whole app */
    if (lic.active && !trial) {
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
          <a class="btn primary" href="#/home">${T('Go to the app', 'افتح التطبيق')}</a>
        </section>`;
      return;
    }

    const waMsg = T('I want to activate Smart Auto Doctor. Device id: ', 'عايز أفعّل Smart Auto Doctor. معرف الجهاز: ') + dev;
    const waHref = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(waMsg);
    const left = trial ? Math.max(0, Math.ceil((SAD.db.trial.until - Date.now()) / 864e5)) : 0;

    root.innerHTML = `<h1>${T('Activation', 'التفعيل')}</h1>
    <section class="card"><div class="row wrap" style="align-items:center;gap:12px">${SAD.mascot ? SAD.mascot(96, { state: 'talk' }) : ''}<div style="flex:1;min-width:180px">
      <p style="margin:0"><b>Smart Auto Doctor</b></p>
      <p style="margin:.2rem 0 0">${T('Car fault diagnosis from your phone', 'تشخيص أعطال العربية من موبايلك')}</p>
    </div></div></section>

    <section class="card"><h3>${T('Free trial', 'تجربة مجانية')}</h3>
      ${trial ? `<p><b>${T('The trial is running', 'التجربة شغالة')}</b>${SAD.db.trial.until ? ' · ' + T('until ', 'لحد ') + SAD.fmtDate(SAD.db.trial.until) : ''}${left ? ' · ' + T('days left: ', 'باقي: ') + '<bdi>' + left + '</bdi>' : ''}</p>
        <p class="muted small">${T('The trial is browsing only: the fault codes, the emergency steps, the mechanic, the car parts map and the pre-purchase page. It reads nothing from a car, saves nothing, prints nothing and exports nothing. Activate with a code for the whole app.', 'التجربة للتصفح بس: أكواد الأعطال، وخطوات الطوارئ، والميكانيكي، وخريطة أجزاء العربية، وصفحة الفحص قبل الشراء. مش بتقرأ من عربية، ومش بتحفظ، ومش بتطبع، ومش بتصدّر. فعّل بكود عشان التطبيق كله.')}</p>
        <div class="row wrap"><a class="btn primary" href="#/home">${T('Browse the open screens', 'اتفرج على الشاشات المتاحة')}</a></div>` : `
        <p class="muted small">${T('Write your name and phone, and the trial starts on this device for 7 days. The trial is browsing only: it reads nothing from a car and saves nothing.', 'اكتب اسمك ورقم تليفونك، والتجربة تبدأ على الجهاز ده ٧ أيام. التجربة للتصفح بس: مش بتقرأ من عربية ومش بتحفظ حاجة.')}</p>
        <div class="row wrap"><label>${T('Name', 'الاسم')}<input id="tname" autocomplete="name"></label>
        <label>${T('Phone', 'رقم التليفون')}<input id="tphone" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" autocomplete="tel"></label></div>
        <label class="check"><input type="checkbox" id="tok"> ${T('I agree to the trial terms: browsing only, no reading from the car and no saving.', 'موافق على شروط التجربة: تصفح بس، ومن غير قراءة من العربية ومن غير حفظ.')}</label>
        <div class="row wrap noprint"><button class="btn primary" id="tstart">${T('Start the trial', 'ابدأ التجربة')}</button></div>
        <p id="tmsg" class="note warn" hidden></p>`}</section>

    <section class="card"><h3>${T('Activate with a code', 'فعّل بكود')}</h3>
      <form id="actf" autocomplete="off">
        <div class="row wrap"><label>${T('Activation code', 'كود التفعيل')}<input id="akey" placeholder="SAD-XXXX-XXXX-XXXX" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label></div>
        <div class="row wrap noprint"><button class="btn primary" type="submit" id="ago">${T('Activate with a code', 'فعّل بكود')}</button></div>
      </form>
      <p id="amsg" class="muted small" role="status"></p></section>

    <section class="card"><h3>${T('Getting the key back', 'استعادة الكود')}</h3>
      <p class="muted small">${T('If you changed the browser or the phone, send your number and a picture of the payment and we will send you a new key. The old one stops.', 'لو غيّرت المتصفح أو التليفون، ابعت رقمك وصورة الدفع وهنبعتلك كود جديد والقديم يتوقف.')}</p>
      <dl class="kv"><dt>${T('Device id', 'معرف الجهاز')}</dt><dd><bdi>${esc(dev)}</bdi></dd></dl>
      <div class="row wrap"><a class="btn wa" id="wa" href="${waHref}" target="_blank" rel="noopener">${waIcon()}<span>${T('WhatsApp with the device id', 'واتساب بمعرف الجهاز')}</span></a></div></section>`;

    /* start the trial: name and phone go to the panel, which answers with a short key */
    const tb = $('#tstart', root);
    if (tb) tb.addEventListener('click', async () => {
      const name = ($('#tname', root) || {}).value || '';
      const phone = ($('#tphone', root) || {}).value || '';
      if (!name.trim() || phone.replace(/\D/g, '').length < 8) { SAD.toast(T('Write your name and phone first.', 'اكتب اسمك ورقمك الأول.'), 'warn'); return; }
      if (!$('#tok', root).checked) { SAD.toast(T('Tick the trial terms first.', 'علّم على شروط التجربة الأول.'), 'warn'); return; }
      tb.disabled = true;
      const r = await call('public_start_trial', { p_name: name.trim(), p_phone: phone.trim(), p_device: deviceId(), p_timezone: tz() });
      tb.disabled = false;
      const tm = $('#tmsg', root);
      if (!r || !r.ok || !r.key) {
        const why = r && r.reason ? ({
          bad_name: T('The name is not valid. Write your name.', 'الاسم مش صحيح. اكتب اسمك.'),
          bad_phone: T('The phone number is not valid. Write it like 01xxxxxxxxx.', 'رقم التليفون مش صحيح. اكتبه زي 01xxxxxxxxx.'),
          bad_request: T('The request was not complete. Try again.', 'الطلب مش مكتمل. جرّب تاني.'),
          trial_exists: T('This number already had a trial. To continue, activate with a code or message us on WhatsApp.', 'الرقم ده عمل تجربة قبل كده. لو عايز تكمّل، فعّل بكود أو كلّمنا على واتساب.'),
          rate_limited: T('Too many tries in a short time. Wait a little and try again.', 'محاولات كتير في وقت قصير. استنى شوية وجرّب تاني.')
        }[r.reason] || T('The trial could not be started now. Message us on WhatsApp and we will start it for you.', 'التجربة ما اشتغلتش دلوقتي. كلّمنا على واتساب وهنفعّلها لك.'))
          : (r ? T('The trial could not be started now. Message us on WhatsApp and we will start it for you.', 'التجربة ما اشتغلتش دلوقتي. كلّمنا على واتساب وهنفعّلها لك.') : T('No connection. The trial needs the internet once to start.', 'مفيش اتصال. التجربة محتاجة نت مرة واحدة عشان تبدأ.'));
        if (tm) { tm.textContent = why; tm.hidden = false; }
        SAD.toast(why, 'bad');
        return;
      }
      if (tm) tm.hidden = true;
      SAD.db.trial = { name: name.trim(), phone: phone.trim(), until: r.expires ? Date.parse(r.expires) : Date.now() + (r.trial_days || r.days || 7) * 864e5, tier: r.tier || '', plan: r.plan || '' };
      const a = await SAD.license.activate(r.key);
      if (a.ok) { SAD.save(); if (SAD.syncActivationTile) SAD.syncActivationTile(); SAD.toast(T('The trial started: browsing only.', 'التجربة بدأت: تصفح بس.'), 'good'); location.hash = '#/home'; SAD.render(); }
      else SAD.toast(T('The trial code came back but the app could not store it: ', 'كود التجربة وصل بس التطبيق مش قادر يخزنه: ') + SAD.licenseClient.reasonText(a.reason, T), 'bad');
    });

    const form = $('#actf', root);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = $('#ago', root); b.disabled = true;
      const r = await SAD.license.activate($('#akey', root).value);
      b.disabled = false;
      if (r.ok) { SAD.db.trial = null; SAD.save(); if (SAD.syncActivationTile) SAD.syncActivationTile(); SAD.toast(T('Activated', 'تم التفعيل'), 'good'); SAD.render(); return; }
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
