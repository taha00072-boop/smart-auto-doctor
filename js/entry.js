/* Entry screen: free trial, packages and prices from the panel, activation code, WhatsApp and support.
   Nothing here invents a price or a trial: what the panel sends is what is shown, and when it cannot be
   reached the screen says so and offers WhatsApp. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const CFG_KEY = 'sad.entrycfg.v1';
  /* Contact number used until the panel gives its own. It is the same number published on the privacy page. */
  const DEFAULT_WA = '201115978012';
  /* IANA time zone of the phone, sent with the trial request. */
  function tz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } }
  let waN = 0;
  const WA_ICON_PATHS = { cut: 'M68.772 55.603c-1.378-3.061-2.828-3.123-4.137-3.176l-3.524-.043c-1.226 0-3.218.46-4.902 2.3s-6.435 6.287-6.435 15.332 6.588 17.785 7.506 19.013 12.718 20.381 31.405 27.75c15.529 6.124 18.689 4.906 22.061 4.6s10.877-4.447 12.408-8.74 1.532-7.971 1.073-8.74-1.685-1.226-3.525-2.146-10.877-5.367-12.562-5.981-2.91-.919-4.137.921-4.746 5.979-5.819 7.206-2.144 1.381-3.984.462-7.76-2.861-14.784-9.124c-5.465-4.873-9.154-10.891-10.228-12.73s-.114-2.835.808-3.751c.825-.824 1.838-2.147 2.759-3.22s1.224-1.84 1.836-3.065.307-2.301-.153-3.22-4.032-10.011-5.666-13.647', body: 'M87.184 25.227c-33.733 0-61.166 27.423-61.178 61.13a60.98 60.98 0 0 0 9.349 32.535l1.455 2.313-6.179 22.558 23.146-6.069 2.235 1.324c9.387 5.571 20.15 8.517 31.126 8.523h.023c33.707 0 61.14-27.426 61.153-61.135a60.75 60.75 0 0 0-17.895-43.251 60.75 60.75 0 0 0-43.235-17.928z' };
  /* The WhatsApp mark, one colour (currentColor), drawn inline so no image is fetched. Each use gets its own mask id. */
  function waIcon() { const id = 'wa-cut-' + (++waN); return '<svg class="wa-ic" viewBox="21 20 134 134" width="26" height="26" aria-hidden="true" focusable="false"><defs><mask id="' + id + '"><rect x="0" y="0" width="175.216" height="175.552" fill="#fff"/><path fill="#000" d="' + WA_ICON_PATHS.cut + '"/></mask></defs><path fill="currentColor" mask="url(#' + id + ')" d="' + WA_ICON_PATHS.body + '"/></svg>'; }
  if (!SAD.db.entry) SAD.db.entry = { name: '', phone: '', plan: '', pay: '', skip: false };

  const cached = () => { try { const c = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); return c && c.data ? c : null; } catch (e) { return null; } };
  const putCache = (data) => { try { localStorage.setItem(CFG_KEY, JSON.stringify({ at: Date.now(), data })); } catch (e) {} };

  /* Day and time with Latin digits, the same shape the reports use. Kept local so the screen
     works whatever build of core.js it lands on. */
  function rdate(ts) {
    try {
      const d = new Date(ts); const loc = SAD.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
      const day = d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
      const time = d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' }).replace(/[\s\u202f]+(?=(ص|م|AM|PM|am|pm)$)/, '\u00a0');
      return { day, time };
    } catch (e) { const o = new Date(ts).toISOString(); return { day: o.slice(0, 10), time: o.slice(11, 16) }; }
  }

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

  /* The panel owns the prices, the offers and the welcome text. Cached for six hours so the screen opens
     offline with the last thing the panel said, and says how old it is. */
  SAD.entryConfig = async function (force) {
    const c = cached();
    if (!force && c && Date.now() - c.at < 6 * 3600 * 1000) return c;
    const r = await call('app_config', {});
    if (r && r.ok) { putCache(r); return { at: Date.now(), data: r }; }
    return c;
  };

  SAD.isTrial = function () {
    const t = SAD.db.trial; if (!t || !t.until) return false;
    return t.until > Date.now() && SAD.license.current().active;
  };

  V.start = function (root) {
    const e = SAD.db.entry; const cfg = cached(); const d = cfg ? cfg.data : null;
    const plans = (d && d.plans) || []; const pays = (d && d.payments) || []; const wa = d && d.whatsapp ? String(d.whatsapp).replace(/[^\d]/g, '') : DEFAULT_WA;
    const support = (d && d.support) || {};
    const supWa = support.whatsapp ? String(support.whatsapp).replace(/[^\d]/g, '') : wa;
    const lic = SAD.license.current();
    root.innerHTML = `<h1>${T('Welcome', 'أهلاً بيك')}</h1>
    <section class="card"><div class="row wrap" style="align-items:center;gap:12px">${SAD.mascot ? SAD.mascot(96) : ''}<p style="flex:1;min-width:180px;margin:0">${esc(d && (SAD.lang === 'ar' ? d.welcome_ar || d.welcome : d.welcome) || T('Smart Auto Doctor reads your car, explains the fault and keeps the record. Start with a free trial, or activate with a code.', 'Smart Auto Doctor بيقرأ عربيتك، ويفسّر العطل، ويحفظ السجل. ابدأ بتجربة مجانية، أو فعّل بكود.'))}</p></div>
      ${lic.active ? `<p class="note">${T('This phone is activated: ', 'الموبايل ده مفعّل: ')}<b>${esc(SAD.license.tier().toUpperCase())}</b></p>` : ''}
      ${SAD.isTrial() ? `<p class="note warn">${T('Trial version: reading and viewing only. Changing the car settings stays locked until activation.', 'نسخة تجريبية: قراءة واطلاع بس. التحكم في إعدادات العربية مقفول لحد التفعيل.')}</p>` : ''}
    </section>

    <section class="card"><h3>${T('Free trial', 'تجربة مجانية')}</h3>
    ${SAD.isTrial() ? `<p class="muted small">${T('Your trial runs until ' + rdate(SAD.db.trial.until).day + '.', 'التجربة شغالة لحد ' + rdate(SAD.db.trial.until).day + '.')}</p>
      <p class="muted small">${T('To keep going after it ends, activate with a code from us.', 'لو عايز تكمّل بعد ما تخلص، فعّل بكود من عندنا.')}</p>` : `
      <p class="muted small">${T('Write your name and phone, and the trial starts on this device.', 'اكتب اسمك ورقم تليفونك، والتجربة تبدأ على الجهاز ده.')}${d && d.trial_days ? ' ' + T('The panel sets it at ' + d.trial_days + ' days.', 'المدة من اللوحة: ' + d.trial_days + ' يوم.') : ''}</p>
      <div class="row wrap"><label>${T('Name', 'الاسم')}<input id="tname" value="${esc(e.name)}" autocomplete="name"></label>
      <label>${T('Phone', 'رقم التليفون')}<input id="tphone" inputmode="tel" dir="ltr" value="${esc(e.phone)}" placeholder="01xxxxxxxxx" autocomplete="tel"></label></div>
      <label class="check"><input type="checkbox" id="tok"> ${T('I agree to the trial terms: viewing only, no control over the app settings.', 'موافق على شروط التجربة: اطلاع بس، ومن غير تحكم في إعدادات التطبيق.')}</label>
      <div class="row wrap noprint"><button class="btn primary" id="tstart">${T('Start the trial', 'ابدأ التجربة')}</button></div>
      <p class="muted small">${T('The trial is read-only on purpose: it shows you the app without changing the car.', 'التجربة للاطلاع فقط عن قصد: بتوريك التطبيق من غير ما تغيّر حاجة في العربية.')}</p>`}
    </section>

    <section class="card"><h3>${T('Packages and prices', 'الباقات والأسعار')}</h3>
      ${plans.length ? `${plans.map((p) => `<label class="acard" style="display:block"><div class="ac-head"><span><input type="radio" name="plan" value="${esc(p.id)}" ${e.plan === p.id ? 'checked' : ''}> <b>${esc(SAD.lang === 'ar' ? p.ar || p.en || p.id : p.en || p.ar || p.id)}</b></span><span class="chip">${esc(String(p.price))} ${esc(p.currency === 'EGP' ? (SAD.lang === 'ar' ? 'ج.م' : 'EGP') : (p.currency || ''))}</span></div>${p.note ? `<small class="muted">${esc(p.note)}</small>` : ''}</label>`).join('')}
        ${(d.offers || []).length ? `<p class="note">${(d.offers || []).map((o) => esc(SAD.lang === 'ar' ? o.ar || o.en : o.en || o.ar)).join(' · ')}</p>` : ''}
        ${pays.length ? `<h4>${T('How you pay', 'طريقة الدفع')}</h4><div class="chips">${pays.map((p) => `<label class="chip pick"><input type="radio" name="pay" value="${esc(p.id)}" ${e.pay === p.id ? 'checked' : ''}> ${esc(SAD.lang === 'ar' ? p.ar || p.en || p.id : p.en || p.ar || p.id)}</label>`).join('')}</div>` : ''}`
        : `<p class="note warn">${T('The prices are set in the licensing panel and were not reachable now.', 'الأسعار بتتحدد من لوحة التراخيص، ومش متاحة دلوقتي.')}</p><p class="muted small">${T('Send us a message on WhatsApp and we will tell you the current price and how to pay.', 'كلّمنا على واتساب وهنقولك السعر الحالي وطريقة الدفع.')}</p>`}
      ${cfg ? `<p class="muted small">${T('Prices last updated: ' + rdate(cfg.at).day + ' · ' + rdate(cfg.at).time, 'آخر تحديث للأسعار: ' + rdate(cfg.at).day + ' · ' + rdate(cfg.at).time)}</p>` : ''}
      <div class="row wrap noprint">${wa ? `<a class="btn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(T('Hello, I want to know the packages and subscriptions.', 'السلام عليكم، عايز أعرف الباقات والاشتراكات.'))}" target="_blank" rel="noopener">${waIcon()}<span>${T('WhatsApp: packages and subscriptions', 'واتساب: الباقات والاشتراكات')}</span></a>` : `<p class="muted small">${T('The WhatsApp number is set in the panel. Open Support below to reach us.', 'رقم الواتساب بيتحدد من اللوحة. افتح الدعم تحت عشان توصلنا.')}</p>`}</div>
    </section>

    <section class="card"><h3>${T('I have an activation code', 'عندي كود تفعيل')}</h3>
      <div class="row wrap"><label>${T('Activation code', 'كود التفعيل')}<input id="akey" placeholder="SAD-XXXX-XXXX-XXXX" dir="ltr" autocomplete="off"></label></div>
      <div class="row wrap noprint"><button class="btn primary" id="ago">${T('Activate', 'فعّل')}</button></div>
      <p id="amsg" class="muted small"></p></section>

    <section class="card"><h3>${T('Support', 'الدعم الفني')}</h3>
      <div class="row wrap">${supWa ? `<a class="btn wa" href="https://wa.me/${supWa}" target="_blank" rel="noopener">${waIcon()}<span>${T('WhatsApp support', 'واتساب الدعم')}</span></a>` : ''}${support.email ? `<a class="btn" href="mailto:${esc(support.email)}">${esc(support.email)}</a>` : ''}</div>
      ${!supWa && !support.email ? `<p class="muted small">${T('Support contacts are set in the panel.', 'بيانات الدعم بتتحدد من اللوحة.')}</p>` : ''}
      <p class="muted small"><a href="#/about">${T('Settings, install and privacy', 'الإعدادات والتثبيت والخصوصية')}</a></p></section>

    <p class="muted small"><a href="#/home" id="skip">${T('Look around in simulation without a trial', 'اتفرج على وضع المحاكاة من غير تجربة')}</a></p>`;

    const keep = () => { const n = $('#tname', root), ph = $('#tphone', root); if (n) e.name = n.value.trim(); if (ph) e.phone = ph.value.trim(); const pl = root.querySelector('input[name=plan]:checked'); const pa = root.querySelector('input[name=pay]:checked'); e.plan = pl ? pl.value : ''; e.pay = pa ? pa.value : ''; SAD.save(); };
    ['#tname', '#tphone'].forEach((s) => { const el = $(s, root); if (el) el.addEventListener('change', keep); });
    root.querySelectorAll('input[name=plan],input[name=pay]').forEach((i) => i.addEventListener('change', keep));

    const tbtn = $('#tstart', root);
    if (tbtn) tbtn.addEventListener('click', async () => {
      keep();
      if (!e.name || e.phone.replace(/\D/g, '').length < 8) { SAD.toast(T('Write your name and phone first.', 'اكتب اسمك ورقمك الأول.'), 'warn'); return; }
      if (!$('#tok', root).checked) { SAD.toast(T('Tick the trial terms first.', 'علّم على شروط التجربة الأول.'), 'warn'); return; }
      const b = $('#tstart', root); b.disabled = true;
      const r = await call('public_start_trial', { p_name: e.name, p_phone: e.phone, p_device: SAD.licenseClient.deviceId(), p_timezone: tz() });
      b.disabled = false;
      if (!r || !r.ok || !r.key) {
        SAD.toast(T('The trial could not be started now. Use WhatsApp and we will start it for you.', 'التجربة ما اشتغلتش دلوقتي. كلّمنا على واتساب وهنفعّلها لك.'), 'bad');
        return;
      }
      SAD.db.trial = { name: e.name, phone: e.phone, until: r.expires ? Date.parse(r.expires) : Date.now() + 7 * 864e5 };
      const a = await SAD.license.activate(r.key);
      SAD.save();
      if (a.ok) { SAD.toast(T('The trial started. Reading and viewing only.', 'التجربة بدأت. قراءة واطلاع بس.'), 'good'); location.hash = '#/home'; }
      else SAD.toast(T('The trial code came back but the app could not store it: ', 'كود التجربة وصل بس التطبيق مش قادر يخزنه: ') + SAD.licenseClient.reasonText(a.reason, T), 'bad');
    });

    $('#ago', root).addEventListener('click', async () => {
      const b = $('#ago', root); b.disabled = true;
      const r = await SAD.license.activate($('#akey', root).value);
      b.disabled = false;
      if (r.ok) { SAD.db.trial = null; SAD.save(); SAD.toast(T('Activated', 'تم التفعيل'), 'good'); location.hash = '#/home'; }
      else $('#amsg', root).textContent = T('Invalid key: ', 'كود غير صالح: ') + SAD.licenseClient.reasonText(r.reason, T);
    });
    $('#skip', root).addEventListener('click', () => { e.skip = true; SAD.save(); });
    SAD.entryConfig(false).then((c) => { if (c && (!cfg || c.at !== cfg.at)) SAD.render(); });
  };

  /* A trial key is read-only: the write switch stays off and any write action is refused with a reason. */
  const origConfirm = SAD.confirmWrite;
  if (origConfirm) SAD.confirmWrite = async function (o) {
    if (SAD.isTrial()) { SAD.toast(T('The trial is read-only. Activate to change the car.', 'التجربة للاطلاع بس. فعّل عشان تغيّر في العربية.'), 'warn'); return false; }
    return origConfirm.call(SAD, o);
  };

  if (SAD.addTile) SAD.addTile('start', 'key', 'Activation', 'التفعيل', 'Trial, packages, code', 'تجربة وباقات وكود', 9);
})();
