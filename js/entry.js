/* Entry screen: free trial, packages and prices from the panel, activation code, WhatsApp and support.
   Nothing here invents a price or a trial: what the panel sends is what is shown, and when it cannot be
   reached the screen says so and offers WhatsApp. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const CFG_KEY = 'sad.entrycfg.v1';
  /* Contact number used until the panel gives its own. It is the same number published on the privacy page. */
  const DEFAULT_WA = '201115978012';
  /* The WhatsApp glyph, drawn inline so no image is fetched. */
  const WA_ICON = '<svg class="wa-ic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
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
      <div class="row wrap noprint">${wa ? `<a class="btn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(T('Hello, I want to know the packages and subscriptions.', 'السلام عليكم، عايز أعرف الباقات والاشتراكات.'))}" target="_blank" rel="noopener">${WA_ICON}<span>${T('WhatsApp: packages and subscriptions', 'واتساب: الباقات والاشتراكات')}</span></a>` : `<p class="muted small">${T('The WhatsApp number is set in the panel. Open Support below to reach us.', 'رقم الواتساب بيتحدد من اللوحة. افتح الدعم تحت عشان توصلنا.')}</p>`}</div>
    </section>

    <section class="card"><h3>${T('I have an activation code', 'عندي كود تفعيل')}</h3>
      <div class="row wrap"><label>${T('Activation code', 'كود التفعيل')}<input id="akey" placeholder="SAD-XXXX-XXXX-XXXX" dir="ltr" autocomplete="off"></label></div>
      <div class="row wrap noprint"><button class="btn primary" id="ago">${T('Activate', 'فعّل')}</button></div>
      <p id="amsg" class="muted small"></p></section>

    <section class="card"><h3>${T('Support', 'الدعم الفني')}</h3>
      <div class="row wrap">${supWa ? `<a class="btn wa" href="https://wa.me/${supWa}" target="_blank" rel="noopener">${WA_ICON}<span>${T('WhatsApp support', 'واتساب الدعم')}</span></a>` : ''}${support.email ? `<a class="btn" href="mailto:${esc(support.email)}">${esc(support.email)}</a>` : ''}</div>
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
      const r = await call('start_trial', { p_name: e.name, p_phone: e.phone, p_device: SAD.licenseClient.deviceId() });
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
