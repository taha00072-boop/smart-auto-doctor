/* Smart Auto Doctor - core: namespace, i18n, storage, audit, UI helpers */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  SAD.VERSION = '1.0.0';
  SAD.strings = { en: {}, ar: {} };
  SAD.addStrings = (lang, obj) => Object.assign(SAD.strings[lang], obj);

  /* ---------- i18n ---------- */
  let stored = null;
  try { stored = localStorage.getItem('sad.lang'); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ }
  SAD.lang = stored === 'en' || stored === 'ar' ? stored : 'ar';
  SAD.t = function (key, vars) {
    let s = SAD.strings[SAD.lang][key];
    if (s === undefined) s = SAD.strings.en[key];
    if (s === undefined) s = key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    return s;
  };
  SAD.L = (o) => (o == null ? '' : typeof o === 'string' ? o : o[SAD.lang] || o.en || '');
  SAD.isRTL = () => SAD.lang === 'ar';
  SAD.applyLang = function () {
    const d = document.documentElement;
    d.lang = SAD.lang; d.dir = SAD.isRTL() ? 'rtl' : 'ltr';
    document.title = SAD.t('app.name') + ' - ' + SAD.t('app.tagline');
  };
  SAD.setLang = function (l) {
    if (SAD.track && SAD.lang !== l) SAD.track.action('lang', { to: l });
    SAD.lang = l;
    try { localStorage.setItem('sad.lang', l); } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ }
    SAD.applyLang();
    window.dispatchEvent(new Event('sad:lang'));
  };
  /* number formatting: keep Western digits in both languages for technical data (clear on gauges), localize separators lightly */
  SAD.n = (v, d = 0) => (v == null || isNaN(v) ? '-' : Number(v).toFixed(d));
  /* Arabic-Indic digits for anything the app narrates about itself; a value read
     from the car stays Latin so it matches the scan tool. */
  SAD.arNum = (n) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  /* Digits are localised only when the whole token is a number. A grade like 5W-30, a plate, a VIN,
     a part number or a phone number keeps the digits and the order the workshop typed: localising
     inside a mixed token and then letting the bidi algorithm reorder it turns 5W-30 into 30-5W. */
  SAD.isNumberToken = (s) => /^[0-9][0-9.,٬٫]*$/.test(String(s == null ? '' : s).trim());
  SAD.localNum = (s) => (SAD.lang === 'ar' && SAD.isNumberToken(s) ? SAD.arNum(s) : String(s == null ? '' : s));
  /* a number on paper: Arabic-Indic with the Arabic thousands mark and decimal separator when the
     app speaks Arabic, Latin otherwise. Empty when there is no number, so a sheet never prints a dash. */
  SAD.paperNum = (v, d = 0) => {
    const num = Number(v);
    if (v == null || v === '' || isNaN(num)) return '';
    const parts = num.toFixed(d).split('.');
    const grouped = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    if (SAD.lang !== 'ar') return num.toFixed(d);
    return SAD.arNum(grouped) + (parts[1] ? '٫' + SAD.arNum(parts[1]) : '');
  };
  /* Egyptian counted noun: ١ كود واحد، ٢ كودين، ٣-١٠ ٣ أكواد، ١١+ ١١ كود */
  SAD.arCount = (n, f) => { n = Number(n) || 0; return n === 1 ? f.one : n === 2 ? f.two : n <= 10 ? SAD.arNum(n) + ' ' + f.few : SAD.arNum(n) + ' ' + f.many; };
  SAD.fmtDate = (ts) => {
    try {
      const d = new Date(ts), ar = SAD.lang === 'ar'; const loc = ar ? 'ar-EG-u-nu-arab' : 'en-GB';
      const day = d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
      /* English carries AM or PM: 7:42 alone cannot be told from morning or night */
      const tm = d.toLocaleTimeString(ar ? loc : 'en-US', { hour: 'numeric', minute: '2-digit' }).replace(/[\s\u202f]+(?=(ص|م|AM|PM|am|pm)$)/, '\u00a0');
      return day + (ar ? '، ' : ', ') + tm;
    } catch (e) { return new Date(ts).toISOString(); }
  };


  /* Paper form of a timestamp: the date and the clock are two isolated pieces with a comma between
     them, so «م» can only ever read as part of the clock and never as part of the year. */
  SAD.fmtDatePaper = (ts) => {
    const o = SAD.fmtDate(ts);
    const m = /^(.*?)[،,]\s*([0-9\u0660-\u0669]{1,2}[:.][0-9\u0660-\u0669]{2}\s*[صمAPMapm]{1,2})$/.exec(o);
    const sep = SAD.lang === 'ar' ? '، الساعة ' : ', at ';
    return m ? '<bdi>' + SAD.esc(m[1]) + '</bdi>' + sep + '<bdi class="nw">' + SAD.esc(m[2]) + '</bdi>' : SAD.esc(o);
  };

  /* HTML form of a timestamp: the clock and its ص/م stay on one line. */
  SAD.fmtDateHTML = (ts) => {
    const o = SAD.fmtDate(ts); const m = /^(.*?)([0-9\u0660-\u0669]{1,2}[:.][0-9\u0660-\u0669]{2}\s*[\u0635\u0645AP]{1,2})$/.exec(o);
    return m ? m[1] + '<span class="nw">' + m[2] + '</span>' : o;
  };
  /* Report date: Arabic month name and Arabic-Indic digits, because the report narrates its date.
     Identifiers (report number, VIN, fault codes) keep Latin digits; this is prose, not an identifier. */
  SAD.fmtReportDate = (ts) => {
    try {
      const d = new Date(ts); const loc = SAD.lang === 'ar' ? 'ar-EG' : 'en-GB';
      const day = d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
      const tm = d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' }).replace(/[\s\u202f]+(?=(ص|م|AM|PM|am|pm)$)/, '\u00a0');
      return { day, time: tm, html: day + '<br><small class="nw">' + tm + '</small>' };
    } catch (e) { const o = new Date(ts).toISOString(); return { day: o.slice(0, 10), time: o.slice(11, 16), html: o.slice(0, 16).replace('T', ' ') }; }
  };
  SAD.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* A failure the app chooses to survive. Not a log sink: a call here means "this step failed,
     the app carries on, and the failure is kept where it can be read". The buffer is bounded so
     a loop cannot grow it, and nothing here reaches the screen on its own. */
  SAD.diagnostics = [];
  SAD.softFail = function (where, err) {
    const entry = { at: Date.now(), where: String(where || ''), msg: String((err && (err.message || err.name)) || err || '') };
    SAD.diagnostics.push(entry);
    if (SAD.diagnostics.length > 60) SAD.diagnostics.shift();
    try { if (window.console && console.warn) console.warn('[sad] soft fail:', entry.where, entry.msg); } catch (e) { /* console absent: the buffer above is the record */ }
    return entry;
  };

  SAD.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  SAD.$ = (sel, root) => (root || document).querySelector(sel);
  SAD.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- storage ---------- */
  const KEY = 'sad.db.v1';
  const fresh = () => ({
    v: 1, vehicles: [], activeVehicleId: null, scans: [], repairs: [], recordings: [], trips: [], fills: [], vibrations: [], clears: [], prebuy: {}, logs: [],
    audit: [], compatTests: {}, license: null, staff: [], att: [], jobs: [], ded: [], payroll: {},
    paySettings: { restDay: 0, hours: 8, monthDays: 26 },
    settings: { workshop: '', technician: '', phone: '', address: '', logo: '', unitsDist: 'km', writeEnabled: false, fuelPrice: 0, currency: 'EGP' }
  });
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const d = JSON.parse(raw); return Object.assign(fresh(), d, { settings: Object.assign(fresh().settings, d.settings || {}) }); }
    } catch (e) { console.warn('db load failed', e); }
    return fresh();
  }
  /* one wording for the simulation warning, used everywhere it appears */
  SAD.SIM_NOTE = () => SAD.T('SIMULATED DATA: this report comes from demo mode, not from a real car.', 'بيانات محاكاة: التقرير ده من وضع التجربة، مش من عربية حقيقية.');
  SAD.db = load();
  if (!SAD.db.vibrations) SAD.db.vibrations = [];
  if (!SAD.db.prebuy) SAD.db.prebuy = {};
  if (!SAD.db.maint) SAD.db.maint = {};
  if (!SAD.db.staff) SAD.db.staff = [];
  if (!SAD.db.att) SAD.db.att = [];
  if (!SAD.db.jobs) SAD.db.jobs = [];
  if (!SAD.db.ded) SAD.db.ded = [];
  if (!SAD.db.payroll) SAD.db.payroll = {};
  /* ---- the workshop record: the five things his reports carry ---- */
  /* a phone number is dialled, never converted: on every sheet it prints in Latin digits whatever
     was typed into the settings, so the same number reads the same on the invoice and on the report */
  SAD.latinDigits = (x) => String(x == null ? '' : x).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  SAD.shop = function () {
    const s = (SAD.db && SAD.db.settings) || {};
    const g = (k) => String(s[k] == null ? '' : s[k]).trim();
    return { name: g('workshop'), tech: g('technician'), phone: g('phone'), address: g('address'), logo: g('logo') };
  };
  /* the logo as an avatar; the first letter of the workshop name shows through when there is no
     logo, and stays there if the stored image fails to load */
  /* every printed sheet starts the same way: the workshop that hands it over, then its phone and
     address. A sheet with no workshop name stored simply prints without this block rather than with
     an empty line. Same markup as the diagnostic report, so the paper matches the app. */
  /* Printing isolates the sheet. The sheet is moved into one top-level print root and, in print
     media, everything else in the document is not rendered: the app shell, the screen behind it,
     and every form control with it. A rule that says «only this prints» cannot be defeated by
     forgetting to mark something as screen-only. */
  SAD.printSheet = function (box) {
    if (!box) return;
    const root = document.createElement('div');
    root.id = 'print-root';
    root.appendChild(box);
    document.body.appendChild(root);
    document.documentElement.classList.add('printing');
    const done = () => { try { if (SAD.unpaperize) SAD.unpaperize(); } catch (e) { /* silent: print mode cleanup: a class on the body */ } document.documentElement.classList.remove('printing'); if (root.parentNode) root.remove(); };
    try { if (SAD.paperize) SAD.paperize(); } catch (e) { /* silent: print mode: a class on the body */ }
    try { window.print(); } finally { setTimeout(done, 900); }
  };
  /* One door for every sheet, and a refusal instead of a wrong sheet. If the document has no report
     box to hand over, the app does not print the screen behind it: the screen carries the app shell,
     the buttons and the gold headings, none of which belongs on paper, and a customer holding that
     would think it was the document. It says one short line instead and leaves the screen alone. */
  SAD.printGuard = function (box) {
    const b = box && box.nodeType === 1
      ? (box.classList.contains('report') ? box : (box.querySelector ? box.querySelector('.report') : null))
      : null;
    if (b && SAD.printSheet) { SAD.printSheet(b.cloneNode(true)); return true; }
    if (SAD.toast) SAD.toast(SAD.T ? SAD.T('This sheet is not ready to print yet.', 'الورقة دي مش جاهزة للطبع لسه.') : 'This sheet is not ready to print yet.');
    return false;
  };
  /* a fault-code status reaches paper in Arabic whatever the scan carries: an adapter may hand us
     'confirmed' or anything else, and Latin text on an Arabic sheet is a defect. Unknown values print
     as غير معروف rather than passing through raw. The raw value stays in the data. */
  SAD.dtcStatus = function (v) {
    const k = String(v == null ? '' : v).trim().toLowerCase();
    if (!k) return '';
    const M = {
      stored: ['stored', 'مخزّن'], pending: ['pending', 'معلّق'], permanent: ['permanent', 'دائم'],
      confirmed: ['confirmed', 'مؤكد'], active: ['active', 'نشط'], present: ['present', 'موجود'],
      historic: ['historic', 'قديم'], cleared: ['cleared', 'اتمسح']
    };
    return M[k] ? SAD.T(M[k][0], M[k][1]) : SAD.T('unknown', 'غير معروف');
  };
  /* a sheet carries only what actually happened: a label with no value is dropped, never printed as a dash */
  SAD.paperKv = function (pairs) {
    const rows = (pairs || []).filter((x) => x && x[1] != null && String(x[1]).trim() !== '' && String(x[1]).trim() !== '-');
    if (!rows.length) return '';
    return '<dl class="kv">' + rows.map((x) => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('') + '</dl>';
  };
  SAD.paperLine = function (label, value) {
    const v = value == null ? '' : String(value).trim();
    return v && v !== '-' ? `<p><b>${label}:</b> ${value}</p>` : '';
  };
  SAD.paperHead = function () {
    const s = SAD.shop();
    if (!s.name) return '';
    return `<p class="rep-shop">${SAD.shopAvatar('rep-av')}<span><b>${SAD.T('Workshop', 'الورشة')}:</b> ${SAD.esc(s.name)}` +
      (s.phone ? ' · <bdi>' + SAD.esc(SAD.latinDigits(s.phone)) + '</bdi>' : '') +
      (s.address ? '<br>' + SAD.esc(s.address) : '') + '</span></p>';
  };
  SAD.shopAvatar = function (cls) {
    const s = SAD.shop();
    const letter = SAD.esc((s.name || 'S').trim().charAt(0).toUpperCase());
    const img = s.logo ? `<img src="${SAD.esc(s.logo)}" alt="" onerror="this.remove()">` : '';
    return `<span class="sav ${cls || ''}">${img}<i>${letter}</i></span>`;
  };
  /* a picked image is resized here, before it is stored: one small square-ish avatar, capped in bytes */
  SAD.readLogo = function (file, done) {
    if (!file || !/^image\//.test(file.type || '')) { done(null); return; }
    const fr = new FileReader();
    fr.onerror = () => done(null);
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => done(null);
      im.onload = () => {
        try {
          const max = 192;
          const r = Math.min(1, max / Math.max(im.width || 1, im.height || 1));
          const w = Math.max(1, Math.round((im.width || 1) * r)), h = Math.max(1, Math.round((im.height || 1) * r));
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const g = c.getContext('2d');
          g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
          g.drawImage(im, 0, 0, w, h);
          let out = c.toDataURL('image/jpeg', 0.82);
          if (out.length > 60000) out = c.toDataURL('image/jpeg', 0.55);
          if (out.length > 90000) { done(null); return; }
          done(out);
        } catch (e) { done(null); }
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  };
  /* the workshop picks the type size its sheets print at: صغير / عادي / كبير, saved once and applied
     to every sheet it prints. The attribute is read by the print stylesheet, so the size follows the
     workshop and not the screen. */
  /* every printed sheet follows the workshop's own paper settings: type size, type weight, frame
     weight, an Arabic face, how the header band is filled, and what a sheet carries at all. Values
     are clamped here, so a stored value can never reach the stylesheet out of range. */
  const PRINT_DEF = { size: 'md', weight: 'normal', frame: 'normal', face: 'cairo', head: 'both', fit: false, sig: true, notes: true, costs: true };
  SAD.printCfg = function () {
    const st = (SAD.db && SAD.db.settings) || {};
    const p = Object.assign({}, PRINT_DEF, st.print || {});
    /* the old single setting still counts when the new block has never been written */
    if (st.printSize && !(st.print && st.print.size)) p.size = st.printSize;
    const one = (v, ok, d) => (ok.indexOf(v) >= 0 ? v : d);
    return {
      size: one(p.size, ['sm', 'md', 'lg'], 'md'),
      weight: one(p.weight, ['normal', 'bold'], 'normal'),
      frame: one(p.frame, ['thin', 'normal', 'thick'], 'normal'),
      face: one(p.face, ['cairo', 'naskh', 'kufi'], 'cairo'),
      head: one(p.head, ['both', 'logo', 'name', 'none'], 'both'),
      fit: !!p.fit,
      sig: p.sig !== false,
      notes: p.notes !== false,
      costs: p.costs !== false
    };
  };
  SAD.applyPrintSize = function () {
    const c = SAD.printCfg(), h = document.documentElement;
    h.setAttribute('data-printsize', c.size);
    h.setAttribute('data-printweight', c.weight);
    h.setAttribute('data-printframe', c.frame);
    h.setAttribute('data-printface', c.face);
    h.setAttribute('data-printhead', c.head);
  };
  SAD.save = function () {
    try { SAD.applyPrintSize(); } catch (e) { /* silent: print size: a CSS variable */ }
    try { localStorage.setItem(KEY, JSON.stringify(SAD.db)); return true; }
    catch (e) {
      // quota: drop oldest recordings and retry once
      if (SAD.db.recordings.length > 1) { SAD.db.recordings.shift(); return SAD.save(); }
      SAD.toast(SAD.t('toast.storageFull'), 'bad'); return false;
    }
  };
  SAD.resetAll = function () { localStorage.removeItem(KEY); SAD.db = fresh(); };
  SAD.vehicle = () => SAD.db.vehicles.find((v) => v.id === SAD.db.activeVehicleId) || null;
  /* the car's name as the app says it: the year is a number the app narrates, so it follows the
     language (٢٠١٦ in Arabic, 2016 in English) instead of always printing Latin digits */
  SAD.vehicleLabel = (v) => (v ? [v.make, v.model, v.year ? SAD.localNum(String(v.year)) : ''].filter(Boolean).join(' ') : '-');

  /* ---------- audit log ---------- */
  SAD.audit = function (e) {
    const v = e.vehicle === undefined ? SAD.vehicle() : e.vehicle;
    const rec = {
      id: SAD.uid(), ts: Date.now(),
      user: SAD.db.settings.technician || 'local-user',
      vehicleId: v ? v.id : null, vehicle: v ? SAD.vehicleLabel(v) + (v.vin ? ' / ' + v.vin : '') : '-',
      module: e.module || '-', action: e.action, oldValue: e.oldValue == null ? '-' : String(e.oldValue),
      newValue: e.newValue == null ? '-' : String(e.newValue), transport: e.transport || (SAD.session ? SAD.session.label : '-'),
      result: e.result || 'ok'
    };
    SAD.db.audit.push(rec);
    if (SAD.db.audit.length > 2000) SAD.db.audit.splice(0, SAD.db.audit.length - 2000);
    SAD.save();
    return rec;
  };

  /* ---------- UI helpers ---------- */
  /* Toasts: at most two on screen at once, the rest wait their turn, so a burst of
     messages can never bury a button under a stack of boxes. */
  const toastQ = []; let toastLive = 0;
  function toastPump() {
    const host = SAD.$('#toasts'); if (!host) return;
    while (toastLive < 1 && toastQ.length) {
      const [msg, kind] = toastQ.shift();
      const el = document.createElement('div');
      el.className = 'toast ' + kind;
      el.setAttribute('role', 'status');
      el.textContent = msg; host.appendChild(el); toastLive++;
      setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); toastLive--; toastPump(); }, 400); }, 3800);
    }
  }
  SAD.toast = function (msg, kind) {
    if (!SAD.$('#toasts')) return;
    if (toastQ.length > 4) toastQ.shift();
    toastQ.push([msg, kind === 'bad' ? 'bad' : kind === 'warn' ? 'warn' : kind || '']);
    toastPump();
  };
  /* A Latin name inside an Arabic sentence gets its own bidi island, so the browser cannot
     reorder it or glue it to the Arabic around it. The words are not touched: each Latin run
     only gets a <bdi dir="ltr"> wrapper around it. */
  SAD.isolateLatin = function (root) {
    try {
      if (!root || !document.createTreeWalker) return;
      const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, OPTION: 1, TITLE: 1, BDI: 1, INPUT: 1, SVG: 1 };
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          const p = n.parentNode;
          if (!p || SKIP[p.nodeName] || p.namespaceURI !== 'http://www.w3.org/1999/xhtml') return NodeFilter.FILTER_REJECT;
          const v = n.nodeValue;
          if (!v || !/[\u0600-\u06FF]/.test(v) || !/[A-Za-z]/.test(v)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const hits = []; while (walker.nextNode()) hits.push(walker.currentNode);
      hits.forEach((node) => {
        const v = node.nodeValue, frag = document.createDocumentFragment();
        /* one island per run of Latin words: 'Toyota Corolla 2018' must stay one unit,
           otherwise RTL reorders the separate words. */
        const re = new RegExp('[A-Za-z0-9][A-Za-z0-9+.#\\/:_-]*(?:[ \\t]+[A-Za-z0-9][A-Za-z0-9+.#\\/:_-]*)*', 'g');
        let last = 0, m, cut = false;
        while ((m = re.exec(v))) {
          let run = m[0], tail = '';
          if (!/[A-Za-z]/.test(run)) continue;
          const t = run.match(/[.,;:!?]+$/);
          if (t) { tail = t[0]; run = run.slice(0, -tail.length); }
          frag.appendChild(document.createTextNode(v.slice(last, m.index)));
          const b = document.createElement('bdi'); b.setAttribute('dir', 'ltr'); b.textContent = run;
          frag.appendChild(b);
          if (tail) frag.appendChild(document.createTextNode(tail));
          last = m.index + m[0].length; cut = true;
        }
        if (!cut) return;
        frag.appendChild(document.createTextNode(v.slice(last)));
        node.parentNode.replaceChild(frag, node);
      });
    } catch (e) { /* silent: language preference: storage is optional in private mode */ }
  };
  SAD.modal = function ({ title, html, buttons, wide }) {
    return new Promise((resolve) => {
      const host = SAD.$('#modal-host');
      const wrap = document.createElement('div'); wrap.className = 'modal-bg';
      wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><h2>${SAD.esc(title)}</h2><div class="modal-body">${html}</div><div class="modal-actions"></div></div>`;
      SAD.isolateLatin(wrap);
      const acts = SAD.$('.modal-actions', wrap);
      const close = (val) => { wrap.remove(); resolve(val); };
      (buttons || [{ label: SAD.t('common.ok'), value: true, primary: true }]).forEach((b) => {
        const btn = document.createElement('button');
        btn.className = 'btn ' + (b.primary ? 'primary' : '') + (b.danger ? ' danger' : '');
        btn.textContent = b.label; btn.dataset.val = b.value;
        btn.addEventListener('click', () => { SAD.modalFields = {}; SAD.$$('input,select,textarea', wrap).forEach((el) => { if (el.id) SAD.modalFields[el.id] = el.type === 'checkbox' ? el.checked : el.value; }); close(b.value); });
        acts.appendChild(btn);
      });
      wrap.addEventListener('click', (ev) => { if (ev.target === wrap) close(false); });
      host.appendChild(wrap);
      wrap._close = close;
      const first = SAD.$('input,button', wrap); if (first) first.focus();
    });
  };
  /* Explicit confirmation required for every write action. */
  SAD.confirmWrite = async function ({ title, bodyHtml, confirmLabel }) {
    if (!SAD.db.settings.writeEnabled) {
      await SAD.modal({ title: SAD.t('safety.locked.title'), html: `<p>${SAD.t('safety.locked.body')}</p>` });
      return false;
    }
    const spd = SAD.live && SAD.live.last ? SAD.live.last['0D'] : null;
    if (spd != null && spd > 1) {
      await SAD.modal({ title: SAD.t('safety.moving.title'), html: `<p>${SAD.t('safety.moving.body', { v: SAD.n(spd) })}</p>` });
      return false;
    }
    return new Promise((resolve) => {
      const host = SAD.$('#modal-host');
      const wrap = document.createElement('div'); wrap.className = 'modal-bg';
      wrap.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true"><h2>⚠ ${SAD.esc(title)}</h2>
        <div class="modal-body">${bodyHtml}</div>
        <div class="modal-foot">
        <label class="check"><input type="checkbox" id="cw1"> ${SAD.t('safety.chk.stationary')}</label>
        <label class="check"><input type="checkbox" id="cw2"> ${SAD.t('safety.chk.understand')}</label>
        <div class="modal-actions"><button class="btn" id="cw-no">${SAD.t('common.cancel')}</button>
        <button class="btn danger" id="cw-yes" disabled>${SAD.esc(confirmLabel || SAD.t('common.confirm'))}</button></div></div></div>`;
      SAD.isolateLatin(wrap);
      const yes = SAD.$('#cw-yes', wrap), upd = () => (yes.disabled = !(SAD.$('#cw1', wrap).checked && SAD.$('#cw2', wrap).checked));
      SAD.$('#cw1', wrap).onchange = upd; SAD.$('#cw2', wrap).onchange = upd;
      SAD.$('#cw-no', wrap).onclick = () => { wrap.remove(); resolve(false); };
      yes.onclick = () => { wrap.remove(); resolve(true); };
      host.appendChild(wrap);
    });
  };
  SAD.download = function (name, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  SAD.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  /* seeded RNG for the simulator */
  SAD.rng = function (seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
})();
