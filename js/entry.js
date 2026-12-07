/* Entry screen: free trial, activation code, WhatsApp and support. No prices and no packages:
   activation and renewal happen outside the app, and the app only reads the state on this phone. */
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
      const d = new Date(ts); const loc = SAD.lang === 'ar' ? 'ar-EG-u-nu-arab' : 'en-GB';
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
    const r = await call('public_config', {});
    if (r && (Array.isArray(r.plans) || r.welcome)) { putCache(r); return { at: Date.now(), data: r }; }
    return c;
  };

  SAD.isTrial = function () {
    const t = SAD.db.trial; if (!t || !t.until) return false;
    return t.until > Date.now() && SAD.license.current().active;
  };

  V.start = function (root) {
    const e = SAD.db.entry; const cfg = cached(); const d = cfg ? cfg.data : null;
    /* panel shape (public_config): welcome{title,subtitle,note,trial_days,trial_readonly}, plans[{id,label,price,note,active}],
       offers[{text,active}], whatsapp (digits, no +), support (text). Any missing key falls back; only an explicit false hides an item. */
    const wel = (d && d.welcome && typeof d.welcome === 'object') ? d.welcome : {};
    const plans = ((d && Array.isArray(d.plans)) ? d.plans : []).filter((p) => p && p.active !== false);
    const offers = ((d && Array.isArray(d.offers)) ? d.offers : []).filter((o) => o && o.text && o.active !== false);
    const pays = [];
    const waDigits = d && d.whatsapp ? String(d.whatsapp).replace(/[^\d]/g, '') : '';
    const wa = waDigits.length >= 8 ? waDigits : DEFAULT_WA;
    const supportText = d && typeof d.support === 'string' ? d.support.trim() : '';
    const support = {}; const supWa = wa;
    const roNote = wel.trial_readonly !== false;
    /* the panel writes one language per text field; use it only in that language, otherwise fall back to the app's own text */
    const AR = /[\u0600-\u06FF]/; const pick = (t) => { const x = typeof t === 'string' ? t.trim() : ''; if (!x) return ''; const hasAr = AR.test(x); return (SAD.lang === 'ar') === hasAr || !/[A-Za-z\u0600-\u06FF]/.test(x) ? x : ''; };
    const wTitle = pick(wel.title); const wSub = pick(wel.subtitle); const wNote = pick(wel.note);
    const offText = offers.map((o) => pick(o.text)).filter(Boolean); const supText = pick(supportText);
    const lic = SAD.license.current();
    /* an activated phone has nothing to do on this screen: no trial, no code, no packages */
    if (lic.active) {
      const rec = SAD.db.license || {};
      const dev = SAD.licenseClient && SAD.licenseClient.deviceId ? SAD.licenseClient.deviceId() : '';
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
    root.innerHTML = `<h1>${T('Welcome', 'أهلاً بيك')}</h1>
    <section class="card"><div class="row wrap" style="align-items:center;gap:12px">${SAD.mascot ? SAD.mascot(96) : ''}<div style="flex:1;min-width:180px">${wTitle || wSub ? `${wTitle ? `<p style="margin:0"><b>${esc(wTitle)}</b></p>` : ''}${wSub ? `<p style="margin:.2rem 0 0">${esc(wSub)}</p>` : ''}` : `<p style="margin:0">${T('Smart Auto Doctor reads your car, explains the fault and keeps the record. Start with a free trial, or activate with a code.', 'Smart Auto Doctor بيقرأ عربيتك، ويفسّر العطل، ويحفظ السجل. ابدأ بتجربة مجانية، أو فعّل بكود.')}</p>`}</div></div>
      ${wNote ? `<p class="muted small">${esc(wNote)}</p>` : ''}
      ${lic.active ? `<p class="note">${T('This phone is activated: ', 'الموبايل ده مفعّل: ')}<b>${esc(SAD.license.tier().toUpperCase())}</b>${lic.expires ? ' · ' + T('expires ', 'ينتهي ') + SAD.fmtDate(lic.expires) : ''}</p>` : ''}
      ${SAD.isTrial() ? `<p class="note warn">${T('Trial version: reading and viewing only. Changing the car settings stays locked until activation.', 'نسخة تجريبية: قراءة واطلاع بس. التحكم في إعدادات العربية مقفول لحد التفعيل.')}</p>` : ''}
    </section>

    <section class="card"><h3>${T('Free trial', 'تجربة مجانية')}</h3>
    ${SAD.isTrial() ? `<p class="muted small">${T('Your trial runs until ' + rdate(SAD.db.trial.until).day + '.', 'التجربة شغالة لحد ' + rdate(SAD.db.trial.until).day + '.')}</p>
      <p class="muted small">${T('To keep going after it ends, activate with a code from us.', 'لو عايز تكمّل بعد ما تخلص، فعّل بكود من عندنا.')}</p>` : `
      <p class="muted small">${T('Write your name and phone, and the trial starts on this device.', 'اكتب اسمك ورقم تليفونك، والتجربة تبدأ على الجهاز ده.')}${wel.trial_days ? ' ' + T('The trial lasts ' + wel.trial_days + ' days.', 'مدة التجربة ' + SAD.arCount(wel.trial_days, {one:'يوم واحد',two:'يومين',few:'أيام',many:'يوم'}) + '.') : ''}</p>
      <div class="row wrap"><label>${T('Name', 'الاسم')}<input id="tname" value="${esc(e.name)}" autocomplete="name"></label>
      <label>${T('Phone', 'رقم التليفون')}<input id="tphone" inputmode="tel" dir="ltr" value="${esc(e.phone)}" placeholder="01xxxxxxxxx" autocomplete="tel"></label></div>
      ${roNote ? `<label class="check"><input type="checkbox" id="tok"> ${T('I agree to the trial terms: viewing only, no control over the app settings.', 'موافق على شروط التجربة: اطلاع بس، ومن غير تحكم في إعدادات التطبيق.')}</label>` : `<input type="checkbox" id="tok" checked hidden>`}
      <div class="row wrap noprint"><button class="btn primary" id="tstart">${T('Start the trial', 'ابدأ التجربة')}</button></div>
      <p id="tmsg" class="note warn" hidden></p>
      ${roNote ? `<p class="muted small">${T('The trial is read-only on purpose: it shows you the app without changing the car.', 'التجربة للاطّلاع فقط عن قصد: بتوريك التطبيق من غير ما تغيّر حاجة في العربية.')}</p>` : ''}`}
    </section>

    <section class="card"><h3>${T('I have an activation code', 'عندي كود تفعيل')}</h3>
      <div class="row wrap"><label>${T('Activation code', 'كود التفعيل')}<input id="akey" placeholder="SAD-XXXX-XXXX-XXXX" dir="ltr" autocomplete="off"></label></div>
      <div class="row wrap noprint"><button class="btn primary" id="ago">${T('Activate', 'فعّل')}</button></div>
      <p id="amsg" class="muted small"></p></section>

    <section class="card"><h3>${T('Support', 'الدعم الفني')}</h3>
      <div class="row wrap">${supWa ? `<a class="btn wa" href="https://wa.me/${supWa}" target="_blank" rel="noopener">${waIcon()}<span>${T('WhatsApp support', 'واتساب الدعم')}</span></a>` : ''}${support.email ? `<a class="btn" href="mailto:${esc(support.email)}">${esc(support.email)}</a>` : ''}</div>
      ${supText ? `<p class="muted small">${esc(supText)}</p>` : ''}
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
      const tm = $('#tmsg', root);
      if (!r || !r.ok || !r.key) {
        /* the panel refuses with HTTP 200 and { ok:false, reason }; no answer at all means no connection */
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
      SAD.db.trial = { name: e.name, phone: e.phone, until: r.expires ? Date.parse(r.expires) : Date.now() + (r.days || 7) * 864e5, readonly: r.readonly !== false, tier: r.tier || '', plan: r.plan || '' };
      const a = await SAD.license.activate(r.key);
      SAD.save();
      if (a.ok) { if (SAD.syncActivationTile) SAD.syncActivationTile(); SAD.toast(T('The trial started. Reading and viewing only.', 'التجربة بدأت. قراءة واطلاع بس.'), 'good'); location.hash = '#/home'; }
      else SAD.toast(T('The trial code came back but the app could not store it: ', 'كود التجربة وصل بس التطبيق مش قادر يخزنه: ') + SAD.licenseClient.reasonText(a.reason, T), 'bad');
    });

    $('#ago', root).addEventListener('click', async () => {
      const b = $('#ago', root); b.disabled = true;
      const r = await SAD.license.activate($('#akey', root).value);
      b.disabled = false;
      if (r.ok) { SAD.db.trial = null; SAD.save(); if (SAD.syncActivationTile) SAD.syncActivationTile(); SAD.toast(T('Activated', 'تم التفعيل'), 'good'); location.hash = '#/home'; }
      else $('#amsg', root).textContent = T('Invalid key: ', 'كود غير صالح: ') + SAD.licenseClient.reasonText(r.reason, T);
    });
    $('#skip', root).addEventListener('click', () => { e.skip = true; SAD.save(); });
    /* read the panel on every open so an edit there shows at once; draw again only if something changed */
    SAD.entryConfig(true).then((c) => { if (c && JSON.stringify(c.data) !== JSON.stringify(d)) SAD.render(); });
  };

  /* A trial key is read-only: the write switch stays off and any write action is refused with a reason. */
  const origConfirm = SAD.confirmWrite;
  if (origConfirm) SAD.confirmWrite = async function (o) {
    if (SAD.isTrial() && !(SAD.db.trial && SAD.db.trial.readonly === false)) { SAD.toast(T('The trial is read-only. Activate to change the car.', 'التجربة للاطّلاع بس. فعّل عشان تغيّر في العربية.'), 'warn'); return false; }
    return origConfirm.call(SAD, o);
  };

  /* The activation card belongs in More only while the phone is not activated. An activated
     user sees one small line in Settings instead: no trial, no packages, no payment. */
  function syncTile() {
    /* one Activation card in More for every state: it opens on the license state, whatever it is.
       The separate License tile is gone: it showed the same thing twice. */
    if (SAD.TILES.some((t) => t[0] === 'license')) SAD.TILES = SAD.TILES.filter((t) => t[0] !== 'license');
    if (!SAD.TILES.some((t) => t[0] === 'start') && SAD.addTile) SAD.addTile('start', 'key', 'Activation', 'التفعيل', 'License state and code', 'حالة الترخيص والكود', 9);
  }
  SAD.syncActivationTile = syncTile;
  syncTile();
})();
