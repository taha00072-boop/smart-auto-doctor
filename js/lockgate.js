/* Usage lock for the app: fingerprint or face through WebAuthn, a four-digit PIN as the way in
   when the phone has no biometric or the browser refuses, and a clear way out for someone who
   forgot. This is a lock on USING the app on this device. It encrypts nothing: whoever can read
   the app's files can still read the data. The screen says so in the same words. */
(function () {
  if (!window.SAD) return;
  const KEY = 'sad.lockgate';
  const IDLE_MS = 5 * 60 * 1000;
  const T = (en, ar) => (SAD.T ? SAD.T(en, ar) : ((document.documentElement.lang === 'en') ? en : ar));

  const b64 = (buf) => {
    const u = new Uint8Array(buf); let s = '';
    for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const unb64 = (str) => {
    const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(s + (s.length % 4 ? '='.repeat(4 - s.length % 4) : ''));
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  };
  const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ } };

  async function hashPin(pin, salt) {
    const data = new TextEncoder().encode(salt + ':' + pin);
    const d = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  const secure = () => !!window.isSecureContext;
  const canWebAuthn = () => !!(secure() && window.PublicKeyCredential && navigator.credentials && navigator.credentials.create);
  async function bioAvailable() {
    if (!canWebAuthn()) return false;
    try { return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch (e) { return false; }
  }

  /* ---------- state ---------- */
  const gate = {
    state() { return read() || { on: false, credId: null, pin: null }; },
    enabled() { return !!this.state().on; },
    hasPin() { return !!this.state().pin; },
    hasBio() { return !!this.state().credId; },

    async setPin(pin) {
      const st = this.state();
      const salt = Array.from(rnd(16)).map((b) => b.toString(16).padStart(2, '0')).join('');
      st.pin = { salt, hash: await hashPin(pin, salt) };
      write(st);
    },

    async checkPin(pin) {
      const st = this.state();
      if (!st.pin) return false;
      return (await hashPin(pin, st.pin.salt)) === st.pin.hash;
    },

    /* register this phone's platform authenticator; returns true when a credential was stored */
    async registerBio() {
      if (!(await bioAvailable())) return false;
      try {
        const cred = await navigator.credentials.create({
          publicKey: {
            challenge: rnd(32),
            rp: { id: location.hostname, name: 'Smart Auto Doctor' },
            user: { id: rnd(16), name: 'owner', displayName: 'Smart Auto Doctor' },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
            authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
            timeout: 60000,
            attestation: 'none'
          }
        });
        if (!cred) return false;
        const st = this.state();
        st.credId = b64(cred.rawId);
        write(st);
        return true;
      } catch (e) { return false; }
    },

    async unlockBio() {
      const st = this.state();
      if (!st.credId) return false;
      try {
        const got = await navigator.credentials.get({
          publicKey: {
            challenge: rnd(32),
            timeout: 60000,
            userVerification: 'required',
            allowCredentials: [{ id: unb64(st.credId), type: 'public-key' }]
          }
        });
        return !!got;
      } catch (e) { return false; }
    },

    async enable(pin) {
      await this.setPin(pin);
      const st = this.state();
      st.on = true; st.since = Date.now();
      write(st);
      return await this.registerBio();
    },

    disable() { write({ on: false, credId: null, pin: null }); },
    locked: false
  };

  /* ---------- the gate ---------- */
  let el = null, buf = '';
  function build() {
    if (el) return el;
    el = document.createElement('div');
    el.className = 'lg-gate';
    el.hidden = true;
    el.innerHTML = `<div class="lg-card" role="dialog" aria-modal="true" aria-label="${T('App lock', 'قفل التطبيق')}">
      <div class="lg-mk">${SAD.mascot ? SAD.mascot(54, { state: 'idle' }) : ''}</div>
      <h2>${T('App lock', 'قفل التطبيق')}</h2>
      <p class="lg-sub" id="lg-sub">${T('Unlock to continue', 'افتح القفل عشان تكمل')}</p>
      <button type="button" class="lg-bio" id="lg-bio">${T('Unlock with fingerprint or face', 'افتح بالبصمة أو الوش')}</button>
      <div class="lg-pin" id="lg-pin">
        <div class="lg-dots" id="lg-dots"><i></i><i></i><i></i><i></i></div>
        <div class="lg-pad" id="lg-pad">
          ${[1,2,3,4,5,6,7,8,9].map((n) => `<button type="button" data-k="${n}">${n}</button>`).join('')}
          <button type="button" class="lg-del" data-k="del">⌫</button>
          <button type="button" data-k="0">0</button>
          <button type="button" class="lg-ok" data-k="ok">✓</button>
        </div>
      </div>
      <p class="lg-err" id="lg-err" hidden></p>
      <button type="button" class="lg-forgot" id="lg-forgot">${T('I forgot the PIN', 'نسيت الـPIN')}</button>
      <p class="lg-forgot-note">${T('The digits cannot be read back. This button removes the lock and opens the app, so you are never shut out - and anyone holding the phone can do the same.', 'الأرقام مفيش طريقة ترجعها. الزرار ده بيشيل القفل ويدخّلك، يعني مش هتقفل عليك أبداً — وأي حد ماسك الموبايل يقدر يعمل نفس الحاجة.')}</p>
      <p class="lg-note">${T('This is a usage lock on this device, not encryption: it does not encrypt the data inside the app.', 'ده قفل استخدام على الجهاز ده، مش تشفير: بيانات التطبيق نفسها مش مشفّرة بيه.')}</p>
    </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', onGateClick);
    return el;
  }

  function paintDots() {
    const d = el && el.querySelector('#lg-dots');
    if (!d) return;
    [].forEach.call(d.children, (n, i) => n.classList.toggle('on', i < buf.length));
  }
  function err(msg) {
    const e = el.querySelector('#lg-err');
    if (!e) return;
    e.textContent = msg || '';
    e.hidden = !msg;
  }

  function show() {
    build();
    gate.locked = true;
    buf = '';
    paintDots();
    err('');
    const st = gate.state();
    const bioBtn = el.querySelector('#lg-bio');
    const bio = !!st.credId && canWebAuthn();
    bioBtn.hidden = !bio;
    el.querySelector('#lg-pin').hidden = !st.pin;
    el.querySelector('#lg-forgot').hidden = false;
    el.querySelector('#lg-sub').textContent = bio
      ? T('Unlock to continue', 'افتح القفل عشان تكمل')
      : (st.pin ? T('Enter your four-digit PIN', 'اكتب الـPIN بتاعك (٤ أرقام)') : T('Unlock to continue', 'افتح القفل عشان تكمل'));
    el.hidden = false;
    document.body.classList.add('lg-on');
    if (bio) setTimeout(() => { try { bioBtn.focus(); } catch (e) { /* silent: focus is cosmetic: the field still works without it */ } }, 60);
  }

  function hide() {
    if (!el) return;
    el.hidden = true;
    gate.locked = false;
    buf = '';
    document.body.classList.remove('lg-on');
  }

  async function tryBio() {
    err('');
    const ok = await gate.unlockBio();
    if (ok) hide();
    else err(T('The fingerprint was not accepted. Use the PIN.', 'البصمة ماتقبلتش. استخدم الـPIN.'));
  }

  async function tryPin() {
    if (buf.length !== 4) return;
    const ok = await gate.checkPin(buf);
    if (ok) { hide(); return; }
    buf = '';
    paintDots();
    err(T('Wrong PIN', 'الـPIN غلط'));
  }

  function forgot() {
    const sure = window.confirm(T('Remove the app lock and open the app? You will need to set it up again if you want it back.', 'نشيل قفل التطبيق وندخل؟ لو عايز القفل تاني هتظبطه من الأول.'));
    if (!sure) return;
    gate.disable();
    hide();
    if (SAD.toast) SAD.toast(T('The app lock was removed', 'قفل التطبيق اتشال'));
    const root = document.querySelector('#view');
    if (root && SAD.currentRoute && SAD.currentRoute() === 'more') SAD.render();
  }

  function onGateClick(e) {
    const t = e.target.closest('[data-k],#lg-bio,#lg-forgot');
    if (!t) return;
    if (t.id === 'lg-bio') { tryBio(); return; }
    if (t.id === 'lg-forgot') { forgot(); return; }
    const k = t.getAttribute('data-k');
    if (k === 'del') { buf = buf.slice(0, -1); paintDots(); err(''); return; }
    if (k === 'ok') { tryPin(); return; }
    if (buf.length >= 4) return;
    buf += k;
    paintDots();
    err('');
    if (buf.length === 4) setTimeout(tryPin, 120);
  }

  /* ---------- when it locks ---------- */
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (!gate.enabled()) return;
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > IDLE_MS) show();
    hiddenAt = 0;
  });

  /* ---------- the settings card on the all-tools screen ---------- */
  /* collapsed by default: one gold button, nothing else. Tapping it opens the whole panel in
     place. The control is a real button with aria-expanded/aria-controls so it is not an
     invisible wall for a keyboard or a screen reader. */
  function card() {
    const st = gate.state();
    const on = !!st.on;
    const bio = !!st.credId;
    const sum = on
      ? (bio ? T('App lock is on - fingerprint + PIN', 'قفل التطبيق مفعّل — بصمة + PIN') : T('App lock is on - PIN only', 'قفل التطبيق مفعّل — PIN بس'))
      : T('Turn on the app lock', 'فعّل قفل التطبيق');
    return `<section class="card lg-set" id="lg-set">
      <button type="button" class="lg-toggle ${on ? 'is-on' : ''}" id="lg-toggle" aria-expanded="false" aria-controls="lg-panel">
        <span class="lg-toggle-txt">${sum}</span><span class="lg-caret" aria-hidden="true"></span>
      </button>
      <div class="lg-panel" id="lg-panel" role="region" aria-label="${T('App lock', 'قفل التطبيق')}">
        <small class="lg-eyebrow">${T('App lock fingerprint', 'بصمة قفل التطبيق')}</small>
        <b class="lg-title">${T('App lock', 'قفل التطبيق')}</b>
        <small class="lg-sub">${T('Fingerprint or face, asked for when the app opens after five minutes away.', 'البصمة أو الوش، بيطلبه بعد خمس دقايق بره التطبيق.')}</small>
        <p class="lg-truth">${T('Protection from a curious bystander - not from whoever is holding the unlocked phone.', 'حماية من الفضولي — مش من اللي ماسك الموبايل مفتوح.')}</p>
        ${on
          ? `<div class="row wrap"><button type="button" class="btn" id="lg-now">${T('Lock now', 'اقفل دلوقتي')}</button><button type="button" class="btn" id="lg-off">${T('Turn the lock off', 'شيل القفل')}</button>${bio ? '' : `<button type="button" class="btn" id="lg-addbio">${T('Add fingerprint', 'ضيف البصمة')}</button>`}</div>`
          : `<div class="lg-setup" id="lg-setup">
               <p class="lg-why">${T('The four digits are the backup for the fingerprint: you choose them, and none come from us.', 'الأربع أرقام بديل للبصمة: انت اللي بتختارهم، ومفيش أرقام جاهزة مننا.')}</p>
               <div class="lg-pinbox">
                 <label class="lg-lbl" for="lg-p1">${T('The four digits', 'الأربع أرقام')}</label>
                 <input class="lg-in lg-in-full" id="lg-p1" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••">
                 <label class="lg-lbl" for="lg-p2">${T('Type them again', 'اكتبهم تاني')}</label>
                 <input class="lg-in lg-in-full" id="lg-p2" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••">
                 <small class="lg-hint">${T('Forgot them later? The lock screen has “I forgot the PIN”.', 'نسيتهم بعدين؟ في شاشة القفل زرار «نسيت الـPIN».')}</small>
               </div>
               <button type="button" class="btn primary lg-full" id="lg-on">${T('Confirm and turn it on', 'تأكيد التفعيل')}</button>
               <p class="lg-msg" id="lg-msg"></p>
             </div>`}
        <p class="lg-note">${T('This is a usage lock on this device, not encryption.', 'ده قفل استخدام على الجهاز ده، مش تشفير.')}</p>
      </div>
    </section>`;
  }

  function bind(root) {
    const host = root.querySelector('#lg-set');
    if (!host) return;
    const tog = host.querySelector('#lg-toggle');
    const panel = host.querySelector('#lg-panel');
    if (tog && panel) {
      /* open in place, animated, and pull the panel into view when it grows past the fold */
      const setOpen = (want) => {
        tog.setAttribute('aria-expanded', want ? 'true' : 'false');
        host.classList.toggle('open', want);
        panel.setAttribute('aria-hidden', want ? 'false' : 'true');
        if (!want) return;
        setTimeout(() => {
          const r = host.getBoundingClientRect();
          if (r.bottom > window.innerHeight - 8) host.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          const f = panel.querySelector('#lg-p1'); if (f && !gate.enabled()) { try { f.focus({ preventScroll: true }); } catch (e) { /* silent: focus is cosmetic: the field still works without it */ } }
        }, 300);
      };
      tog.addEventListener('click', () => setOpen(tog.getAttribute('aria-expanded') !== 'true'));
      panel.setAttribute('aria-hidden', 'true');
    }
    const msg = (t, ok) => { const m = host.querySelector('#lg-msg'); if (m) { m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad'); } };
    const onBtn = host.querySelector('#lg-on');
    if (onBtn) onBtn.addEventListener('click', async () => {
      const p1 = (host.querySelector('#lg-p1').value || '').trim();
      const p2 = (host.querySelector('#lg-p2').value || '').trim();
      if (!/^\d{4}$/.test(p1)) { const f = host.querySelector('#lg-p1'); if (f) f.focus(); return msg(T('Type the four backup digits first: they are the way in if the fingerprint fails.', 'اكتب الأربع أرقام البديلة الأول: هي اللي بتفتحلك لو البصمة ماشتغلتش.'), false); }
      if (p1 !== p2) { const f = host.querySelector('#lg-p2'); if (f) f.focus(); return msg(T('The two sets of digits are not the same', 'الأرقام مش زي بعض في الخانتين'), false); }
      onBtn.disabled = true;
      msg(T('Waiting for the fingerprint…', 'مستني البصمة…'), true);
      const bio = await gate.enable(p1);
      onBtn.disabled = false;
      msg(bio ? T('On. Fingerprint and PIN are both set.', 'اتفعّل. البصمة والـPIN جاهزين.')
              : T('On, with the PIN only: this device did not give a fingerprint.', 'اتفعّل بالـPIN بس: الجهاز ماعطاش بصمة.'), true);
      setTimeout(() => { if (SAD.currentRoute && SAD.currentRoute() === 'more') SAD.render(); }, 900);
    });
    const offBtn = host.querySelector('#lg-off');
    if (offBtn) offBtn.addEventListener('click', () => {
      if (!window.confirm(T('Turn the app lock off?', 'نشيل قفل التطبيق؟'))) return;
      gate.disable(); SAD.render();
    });
    const nowBtn = host.querySelector('#lg-now');
    if (nowBtn) nowBtn.addEventListener('click', show);
    const addBio = host.querySelector('#lg-addbio');
    if (addBio) addBio.addEventListener('click', async () => {
      addBio.disabled = true;
      const ok = await gate.registerBio();
      addBio.disabled = false;
      if (ok) SAD.render(); else msg(T('This device did not give a fingerprint.', 'الجهاز ماعطاش بصمة.'), false);
    });
  }

  SAD.lockgate = {
    enabled: () => gate.enabled(),
    lock: show,
    show,
    hide,
    state: () => gate.state(),
    enable: (pin) => gate.enable(pin),
    disable: () => gate.disable(),
    bioAvailable,
    canWebAuthn,
    /* the same card the «المزيد» screen shows, so the «قفل التطبيق» screen is not a second copy */
    card,
    bind
  };

  /* hook the all-tools screen, which is where settings live */
  function hook() {
    const v = SAD.views && SAD.views.more;
    if (!v || v.__lgHooked) return;
    const wrapped = function (root) {
      v.call(this, root);
      try {
        /* first card on the screen: this is the one he has to find once and set up once */
        const grid = root.querySelector('.grid3.tiles');
        if (grid) grid.insertAdjacentHTML('beforebegin', card()); else root.insertAdjacentHTML('beforeend', card());
        bind(root);
      } catch (e) { SAD.softFail('lock card render', e); }
    };
    wrapped.__lgHooked = true;
    SAD.views.more = wrapped;
  }

  function boot() {
    hook();
    if (gate.enabled()) show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
