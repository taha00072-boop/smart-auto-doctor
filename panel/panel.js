/* Smart Auto Doctor - license panel, phase 2 (core).
   Plain static page: no build step, no server of its own.
   Login: a real Supabase account (email + password).
   Every privileged call goes to a Postgres function that first checks the
   caller's login email against the admin_users allowlist.
   The public key here cannot read, create or revoke anything by itself.

   What is new in phase 2 (needs migration-003-insight.sql):
   per-device and per-event detail, plans (monthly / yearly / lifetime) with
   one-tap switching, one-tap suspend of a license or of a single device,
   announcements that the app picks up in its license check, and reports.
   If that migration has not been run, the panel says so in a banner and
   keeps working with what phase 1 had. It never pretends to have saved
   something it did not. */
(function () {
  'use strict';

  const CFG = window.SAD_PANEL || {};
  const SB = CFG.supabase || {};
  const URL = String(SB.url || '').replace(/\/$/, '');
  const KEY = SB.anonKey || '';
  const SKEY = 'sad.admin.session.v1';

  const P = (window.P = {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  P.$ = $; P.$$ = $$;
  P.el = function (tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  P.clear = function (node) { while (node && node.firstChild) node.removeChild(node.firstChild); return node; };

  let sess = null;
  P.caps = { v3: false, v2: false, v4: false, statusAll: true };
  P.me = '';
  P.state = { view: 'overview', filter: 'paid', q: '', akind: '', aq: '', customers: [], overview: null,
              trialSel: {}, blockedFilter: '', staffQ: '', settings: null };
  P.who = null;   // who is signed in, and what they may do (migration-004)

  P.PAY = { cash: 'كاش', vodafone: 'فودافون كاش', instapay: 'انستاباي' };
  P.PLAN = { monthly: 'شهري', yearly: 'سنوي', lifetime: 'مدى الحياة', trial: 'تجربة', custom: 'مخصص' };
  P.TIER = { basic: 'أساسية', pro: 'احترافية', advanced: 'متقدمة' };
  P.KIND = {
    activate: 'تفعيل', check: 'فحص', denied: 'رفض', notice: 'إشعار',
    'admin:issue': 'إصدار كود', 'admin:issue_trial': 'إصدار تجربة', 'admin:plan': 'تغيير الباقة',
    'admin:status': 'إيقاف/تشغيل', 'admin:block': 'إيقاف نسخة', 'admin:unblock': 'تشغيل نسخة',
    'admin:extend': 'تمديد', 'admin:free_devices': 'فك الأجهزة', 'admin:update': 'تعديل بيانات',
    'admin:announce': 'إشعار عام'
  };
  P.REASON = {
    unknown: 'الكود غير موجود', expired: 'منتهي', revoked: 'موقوف', device_limit: 'زيادة أجهزة',
    device_blocked: 'نسخة موقوفة', not_activated: 'مش مفعّل', format: 'صيغة غلط',
    rate_limited: 'محاولات كتير', bad_request: 'طلب غلط'
  };

  /* ---------- formatting ---------- */
  const AR = 'ar-EG-u-nu-latn';
  P.fmt = function (ts) {
    if (!ts) return '—';
    try { return new Date(ts).toLocaleDateString(AR, { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return String(ts).slice(0, 10); }
  };
  // the meridiem must never drop to its own line: glue it with a no-break space
  // \b does not work on Arabic letters, so anchor on a space or the end instead
  const glue = (s) => String(s).replace(/\s+([صم])(?=\s|$)/g, '\u00A0$1');
  P.fmtTime = function (ts) {
    if (!ts) return '—';
    try { return glue(new Date(ts).toLocaleString(AR, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })); }
    catch (e) { return glue(String(ts).slice(0, 16).replace('T', ' ')); }
  };
  P.ago = function (ts) {
    if (!ts) return '—';
    const d = Date.now() - Date.parse(ts);
    if (!isFinite(d)) return '—';
    const m = Math.round(d / 60000);
    if (m < 1) return 'الآن';
    if (m < 60) return 'قبل ' + m + ' دقيقة';
    const h = Math.round(m / 60);
    if (h < 24) return 'قبل ' + h + ' ساعة';
    const dd = Math.round(h / 24);
    if (dd <= 60 && dd >= 1) return 'قبل ' + P.nDays(dd);
    return P.fmt(ts);
  };
  // a time value that can never drop its ص/م onto a line of its own:
  // two nowrap parts (date, clock) inside one wrapping box
  P.timeNode = function (ts) {
    const box = P.el('span', 'twhen');
    const str = P.fmtTime(ts);
    const i = str.lastIndexOf('،');
    if (i > 0) {
      box.appendChild(P.el('span', 'tpart', str.slice(0, i + 1)));
      box.appendChild(P.el('span', 'tpart', str.slice(i + 1).trim()));
    } else box.appendChild(P.el('span', 'tpart', str));
    return box;
  };

  P.money = function (n) {
    if (n == null || n === '') return '—';
    return Number(n).toLocaleString(AR) + ' ج';
  };
  // Arabic counts a day, two days and 3-10 days differently, and 11+ takes
  // the singular accusative. "باقي 2 يوم" is wrong; this gets it right.
  P.nDays = function (n) {
    const v = Math.abs(Number(n) || 0);
    if (v === 1) return 'يوم';
    if (v === 2) return 'يومين';
    if (v >= 3 && v <= 10) return v + ' أيام';
    return v + ' يومًا';
  };
  P.daysText = function (row) {
    if (!row) return '—';
    if (row.expires_at == null) return 'بدون انتهاء';
    const dl = row.days_left != null ? row.days_left
      : Math.ceil((Date.parse(row.expires_at) - Date.now()) / 86400000);
    if (dl < 0) return 'منتهي (' + P.fmt(row.expires_at) + ')';
    if (dl === 0) return 'بينتهي النهاردة';
    if (dl <= 60) return 'باقي ' + P.nDays(dl);
    return P.fmt(row.expires_at);
  };
  P.statusOf = function (r) {
    if (r.status === 'revoked') return ['revoked', 'موقوف'];
    if (r.expires_at && Date.parse(r.expires_at) < Date.now()) return ['expired', 'منتهي'];
    return ['active', 'نشط'];
  };
  P.planOf = function (r) {
    if (r.plan) return r.plan;
    if (r.is_trial) return 'trial';
    if (!r.expires_at) return 'lifetime';
    const days = (Date.parse(r.expires_at) - Date.parse(r.created_at || Date.now())) / 86400000;
    if (days <= 45) return 'monthly';
    if (days <= 400) return 'yearly';
    return 'custom';
  };

  /* ---------- session ---------- */
  function loadSess() { try { const r = sessionStorage.getItem(SKEY); sess = r ? JSON.parse(r) : null; } catch (e) { sess = null; } }
  function saveSess(s) { sess = s; try { s ? sessionStorage.setItem(SKEY, JSON.stringify(s)) : sessionStorage.removeItem(SKEY); } catch (e) {} }

  async function authCall(path, body, token) {
    const headers = { 'Content-Type': 'application/json', apikey: KEY };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(URL + '/auth/v1/' + path, { method: 'POST', headers, body: JSON.stringify(body) });
    const text = await res.text();
    let j = null; try { j = text ? JSON.parse(text) : null; } catch (e) {}
    if (!res.ok) {
      const msg = (j && (j.error_description || j.msg || j.error || j.message)) || text || ('HTTP ' + res.status);
      const err = new Error(msg); err.status = res.status; throw err;
    }
    return j;
  }

  function store(j) {
    saveSess({
      access: j.access_token, refresh: j.refresh_token,
      exp: Date.now() + ((j.expires_in || 3600) * 1000) - 30000,
      email: (j.user && j.user.email) || ''
    });
    P.me = (j.user && j.user.email) || P.me;
  }

  async function login(email, pass) {
    const j = await authCall('token?grant_type=password', { email, password: pass });
    store(j);
  }
  async function refreshToken() {
    if (!sess || !sess.refresh) throw new Error('no session');
    const j = await authCall('token?grant_type=refresh_token', { refresh_token: sess.refresh });
    store(j);
  }

  P.signOut = function (msg) {
    const token = sess && sess.access;
    saveSess(null);
    if (token) fetch(URL + '/auth/v1/logout', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + token } }).catch(() => {});
    $('#app').hidden = true; $('#login').hidden = false;
    $('#pass').value = '';
    if (msg) { const m = $('#loginmsg'); m.textContent = msg; m.hidden = false; }
  };

  /* ---------- RPC ---------- */
  async function rpc(fn, args, retried) {
    if (!sess) throw new Error('not signed in');
    if (Date.now() > sess.exp) {
      try { await refreshToken(); } catch (e) { P.signOut('انتهت الجلسة، سجّل دخول تاني.'); throw new Error('انتهت الجلسة'); }
    }
    const res = await fetch(URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + sess.access },
      body: JSON.stringify(args || {})
    });
    const text = await res.text();
    let j = null; try { j = text ? JSON.parse(text) : null; } catch (e) {}
    if (res.status === 401 && !retried) { await refreshToken(); return rpc(fn, args, true); }
    if (!res.ok) {
      const msg = (j && (j.message || j.hint || j.details)) || text || ('HTTP ' + res.status);
      // name the call that failed: "admin_customers: ..." is diagnosable,
      // a bare server sentence is not
      const err = new Error(fn + ': ' + msg); err.status = res.status; err.code = (j && j.code) || ''; throw err;
    }
    return j;
  }
  P.rpc = rpc;

  // PostgREST answers PGRST202 when the function does not exist in the schema cache
  const isMissingFn = (e) => e && (e.code === 'PGRST202' || e.code === '42883' || e.status === 404);
  P.isMissingFn = isMissingFn;

  const NOT_ADMIN = 'الحساب ده مش في قائمة الأدمن.\nضيف إيميلك في جدول admin_users بالسطر اللي في آخر ملف admin.sql، وبعدها سجّل دخول تاني.';

  async function isAdmin() {
    try {
      const me = await rpc('admin_me');
      P.who = me || {};
      P.caps.v4 = !!(me && Number(me.v) >= 4);
      return true;
    } catch (e) { if (e.status === 403 || e.code === '42501') return false; throw e; }
  }

  // may this signed-in person do X? the owner may do everything.
  // The server checks the same thing again; this only hides what would fail.
  P.can = function (perm) {
    if (!P.who) return false;
    if (P.who.owner) return true;
    const p = P.who.perms || {};
    return p[perm] === true;
  };

  // newest first, whatever order the server sent: what just happened goes on top
  // in every list a person scans. Unparseable or missing dates sink to the bottom.
  P.newestFirst = function (arr, field) {
    return (arr || []).slice().sort(function (a, b) {
      const x = a && a[field] ? Date.parse(a[field]) : NaN;
      const y = b && b[field] ? Date.parse(b[field]) : NaN;
      return (isNaN(y) ? 0 : y) - (isNaN(x) ? 0 : x);
    });
  };

  // hide the tabs and disable the buttons this person has no permission for
  P.applyPerms = function () {
    const tab = (v) => document.querySelector('.tab[data-view="' + v + '"]');
    const setTab = (v, ok) => { const b = tab(v); if (b) b.hidden = !ok; };
    setTab('pricing', P.can('prices'));
    setTab('staff', P.can('staff'));
    setTab('trials', P.can('manage') || P.can('issue_trial') || P.can('delete'));
    setTab('blocked', P.can('manage') || P.can('block'));
    const gen = $('#genbtn'); if (gen) gen.disabled = !P.can('issue_paid');
    const tri = $('#trialbtn'); if (tri) tri.disabled = !P.can('issue_trial');
    const nb = $('#noticebtn'); if (nb) nb.disabled = !P.can('announce');
    const cur = tab(P.state.view);
    if (cur && cur.hidden) P.go('overview');
  };

  /* ---------- toast ---------- */
  P.toast = function (msg, bad, action) {
    const t = $('#toast');
    P.clear(t);
    const span = P.el('span', null, msg);
    t.appendChild(span);
    if (action) {
      const b = P.el('button', 'btn sm gold', action.label);
      b.type = 'button';
      b.style.marginInlineStart = '.6rem';
      b.onclick = function () { t.hidden = true; clearTimeout(t._h); action.run(); };
      t.appendChild(b);
    }
    // an error stays on screen until it is read and dismissed: a message that
    // disappears in four seconds is the same as no message at all
    if (bad && !action) {
      const x = P.el('button', 'btn sm ghost', '✕');
      x.type = 'button';
      x.setAttribute('aria-label', 'إغلاق');
      x.style.marginInlineStart = '.6rem';
      x.onclick = function () { t.hidden = true; clearTimeout(t._h); };
      t.appendChild(x);
    }
    t.className = 'toast' + (bad ? ' bad' : '');
    t.hidden = false;
    clearTimeout(t._h);
    if (bad && !action) return;
    t._h = setTimeout(() => { t.hidden = true; }, action ? 9000 : 4200);
  };

  // one render at a time: a slow earlier render must not paint over a newer one
  P.renderToken = function () { P._t = (P._t || 0) + 1; const t = P._t; return function () { return t === P._t; }; };

  P.live = function (on) { const d = $('#live'); if (d) d.className = 'dot' + (on ? '' : ' off'); };

  /* ---------- actions ---------- */
  P.act = async function (fn, args, okMsg) {
    try {
      const r = await rpc(fn, args);
      if (r && r.ok === false) { P.toast('مش نافع: ' + (P.REASON[r.reason] || r.reason || 'سبب غير معروف'), true); return r; }
      if (okMsg) P.toast(okMsg);
      await P.reload();
      return r;
    } catch (e) {
      P.toast('فشل: ' + e.message, true);
      return null;
    }
  };

  // one tap, then a few seconds to undo it
  P.actUndo = async function (fn, args, okMsg, undo, undoArgs, undoMsg) {
    try {
      const r = await rpc(fn, args);
      if (r && r.ok === false) { P.toast('مش نافع: ' + (P.REASON[r.reason] || r.reason || 'سبب غير معروف'), true); return r; }
      await P.reload();
      P.toast(okMsg, false, {
        label: 'رجّع',
        run: async function () {
          try { await rpc(undo, undoArgs); await P.reload(); P.toast(undoMsg || 'تم الرجوع'); }
          catch (e) { P.toast('الرجوع فشل: ' + e.message, true); }
        }
      });
      return r;
    } catch (e) {
      P.toast('فشل: ' + e.message, true);
      return null;
    }
  };

  /* ---------- router ---------- */
  P.go = function (view) {
    P.state.view = view;
    $$('.tab').forEach((t) => t.classList.toggle('on', t.dataset.view === view));
    $$('.view').forEach((v) => { v.hidden = v.id !== 'v-' + view; });
    if (view !== 'customers') P.closeSheet && P.closeSheet();
    P.renderView();
    if (P.priceCheck) P.priceCheck();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  };

  P.renderView = function () {
    const v = P.state.view;
    if (v === 'overview') P.renderOverview && P.renderOverview();
    if (v === 'customers') P.renderCustomers && P.renderCustomers();
    if (v === 'money') P.renderMoney && P.renderMoney();
    if (v === 'notices') P.renderNotices && P.renderNotices();
    if (v === 'activity') P.renderActivity && P.renderActivity();
    if (v === 'trials') P.renderTrials && P.renderTrials();
    if (v === 'pricing') P.renderPricing && P.renderPricing();
    if (v === 'staff') P.renderStaff && P.renderStaff();
    if (v === 'blocked') P.renderBlocked && P.renderBlocked();
  };

  /* ---------- capabilities + reload ---------- */
  function capBanner() {
    const box = $('#capmsg');
    if (P.caps.v4) { box.hidden = true; return; }
    if (P.caps.v3) {
      box.textContent = 'الموظفون والأسعار والتجارب والحجب محتاجين إنك تشغّل ملف migration-004-staff-and-pricing.sql مرة واحدة في Supabase > SQL Editor. لحد ما يتشغّل، باقي اللوحة نشطة عادي.';
      box.hidden = false;
      return;
    }
    box.textContent = 'النسخة الكاملة (الأجهزة، النشاط، الباقات بضغطة، الإشعارات، التقارير) محتاجة إنك تشغّل ملف migration-003-insight.sql مرة واحدة في Supabase > SQL Editor. الملف ده بيعيد بناء دالتين الترخيص اللي التطبيق بينادي عليهم (check_license و activate_license) بنفس الاسم ونفس الشكل، وبيضيف عليهم بارامتر اختياري، فالتطبيق القديم مش هيتأثر. لحد ما يتشغّل، اللوحة نشطة باللي موجود: إصدار الأكواد، الإيقاف، التمديد، والبحث.';
    box.hidden = false;
  }

  async function detectCaps() {
    try { await rpc('admin_overview'); P.caps.v3 = true; }
    catch (e) { P.caps.v3 = !isMissingFn(e); }
    if (!P.caps.v3) {
      try { await rpc('admin_revenue'); P.caps.v2 = true; }
      catch (e) { P.caps.v2 = !isMissingFn(e); }
    } else P.caps.v2 = true;
    // migration-011: «وقفه» على كارت العميل بيوقف الترخيص وأجهزته مع بعض.
    // A made-up key answers ok:false instead of an error, so this only asks "does the function exist".
    try { await rpc('admin_set_status_all', { p_key: 'SAD-0000-0000-0000', p_status: 'active' }); P.caps.statusAll = true; }
    catch (e) { P.caps.statusAll = !isMissingFn(e); }
    capBanner();
  }

  P.reload = async function () {
    try {
      if (P.caps.v3) {
        P.state.overview = await rpc('admin_overview');
        P.state.customers = await rpc('admin_customers', {
          p_query: P.state.q || null, p_filter: P.state.filter || 'paid', p_limit: 300
        });
      } else if (P.caps.v2) {
        P.state.overview = null;
        P.state.customers = await rpc('admin_list2', { p_query: P.state.q || null, p_limit: 300 });
      } else {
        P.state.overview = null;
        P.state.customers = await rpc('admin_list', { p_query: P.state.q || null, p_limit: 300 });
      }
      P.live(true);
      P.renderView();
    } catch (e) {
      P.live(false);
      P.toast('مشكلة في التحميل: ' + e.message, true);
    }
  };

  // the plan names and prices come from the pricing tab, so the issue form
  // and the app's start screen always say the same thing
  function applyPlanLabels() {
    const d = P.state.settings || {};
    const plans = d.plans || [];
    const sel = $('#plan');
    if (sel) {
      Array.prototype.forEach.call(sel.options, function (o) {
        const p = plans.filter(function (x) { return x.id === o.value; })[0];
        if (p) o.textContent = (p.label || o.value) + (p.price != null ? ' — ' + P.money(p.price) : '');
      });
    }
    const w = d.welcome || {};
    if (w.trial_days && $('#tdays') && !$('#tdays').dataset.touched) $('#tdays').value = w.trial_days;
  }

  function amountFromPlan() {
    const d = P.state.settings || {};
    const plans = d.plans || [];
    const sel = $('#plan');
    if (!sel || !$('#amount')) return;
    const p = plans.filter(function (x) { return x.id === sel.value; })[0];
    if (p && p.price != null) $('#amount').value = String(p.price);
  }

  async function enter() {
    $('#login').hidden = true; $('#app').hidden = false;
    await detectCaps();
    P.applyPerms();
    if (P.caps.v4) {
      try { const r = await rpc('admin_settings_get'); P.state.settings = (r && r.data) || null; } catch (e) {}
    }
    applyPlanLabels();
    await P.reload();
  }

  /* ---------- issue ---------- */
  let lastKey = '';
  let pay = '';

  function monthsFromPlan(plan) { return plan === 'monthly' ? 1 : plan === 'yearly' ? 12 : 0; }

  function waText(row, f) {
    const lines = ['كود تفعيل Smart Auto Doctor (' + String(row.tier || f.tier).toUpperCase() + '): ' + lastKey];
    lines.push(row.expires_at ? 'ينتهي: ' + P.fmt(row.expires_at) : 'بدون تاريخ انتهاء');
    const nd = row.max_devices || f.devices;
    lines.push('بيشتغل على ' + (nd === 1 ? 'جهاز واحد' : nd + ' أجهزة'));
    if (f.customer) lines.unshift('أهلاً ' + f.customer + '،');
    return lines.join('\n');
  }

  function showKey(row, f, label) {
    lastKey = (row && row.key) || '';
    if (!lastKey) { P.toast('اتولد الكود بس مش رجع من السيرفر. حدّث الصفحة وشوف قائمة العملاء.', true); return; }
    $('#genwhat').textContent = label || 'الكود الجديد:';
    $('#newkey').textContent = lastKey;
    $('#wakey').href = 'https://wa.me/?text=' + encodeURIComponent(waText(row || {}, f));
    $('#genout').hidden = false;
    try { $('#genout').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
  }

  async function issuePaid(btn) {
    btn.disabled = true;
    try {
      const plan = $('#plan').value;
      const months = monthsFromPlan(plan);
      const devices = parseInt($('#devices').value, 10);
      const amount = $('#amount').value === '' ? null : Number($('#amount').value);
      const fp = ($('#fingerprint').value || '').trim();
      const customer = ($('#customer').value || '').trim() || null;
      if (!(devices >= 1 && devices <= 100)) throw new Error('عدد الأجهزة من 1 لـ 100');
      if (amount != null && !(amount >= 0)) throw new Error('المبلغ لازم يكون صفر أو أكتر');
      if (fp && (fp.length < 8 || fp.length > 100)) throw new Error('معرّف الجهاز لازم يكون من 8 لـ 100 حرف');
      const tier = $('#tier').value;
      let row;
      if (P.caps.v2) {
        const rows = await rpc('admin_issue', {
          p_tier: tier, p_months: months, p_customer: customer, p_max_devices: devices,
          p_timezone: $('#tz').value, p_payment: pay || null,
          p_note: ($('#note').value || '').trim() || null, p_amount: amount, p_fingerprint: fp || null
        });
        row = (rows && rows[0]) || {};
      } else {
        const rows = await rpc('admin_generate', {
          p_tier: tier, p_months: months, p_max_devices: devices,
          p_note: [customer, pay ? (P.PAY[pay] + (amount != null ? ' ' + amount + ' ج' : '')) : null]
            .filter(Boolean).join(' | ') || null
        });
        row = (rows && rows[0]) || {};
        P.toast('اتولد بالطريقة القديمة: بيانات الدفع مش متسجلة', true);
      }
      showKey(row, { tier: tier, devices: devices, customer: customer });
      P.toast('تم إنشاء الكود');
      $('#note').value = ''; $('#customer').value = ''; $('#fingerprint').value = '';
      await P.reload();
    } catch (err) { P.toast('فشل: ' + err.message, true); }
    finally { btn.disabled = false; }
  }

  async function issueTrial(btn) {
    btn.disabled = true;
    try {
      const devices = parseInt($('#tdevices').value, 10);
      const days = parseInt($('#tdays').value, 10);
      const customer = ($('#tcustomer').value || '').trim() || null;
      if (!(devices >= 1 && devices <= 10)) throw new Error('عدد الأجهزة من 1 لـ 10');
      if (!(days >= 1 && days <= 90)) throw new Error('مدة التجربة من 1 لـ 90 يوم');
      if (!P.caps.v2) throw new Error('التجارب محتاجة migration-002-issuance.sql');
      const rows = await rpc('admin_issue_trial', {
        p_customer: customer, p_days: days, p_max_devices: devices, p_timezone: $('#tz').value, p_note: null
      });
      const row = (rows && rows[0]) || {};
      showKey(row, { tier: 'pro', devices: devices, customer: customer }, 'كود التجربة:');
      P.toast('تم إنشاء كود التجربة');
      $('#tcustomer').value = '';
      await P.reload();
    } catch (err) { P.toast('فشل: ' + err.message, true); }
    finally { btn.disabled = false; }
  }

  /* ---------- events ---------- */
  function wire() {
    $('#loginf').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#loginbtn'); btn.disabled = true;
      const m = $('#loginmsg'); m.hidden = true;
      try {
        await login($('#email').value.trim(), $('#pass').value);
        if (!(await isAdmin())) { P.signOut(NOT_ADMIN); return; }
        await enter();
      } catch (err) {
        m.className = 'note bad';
        m.textContent = 'الدخول مش ناجح: ' + (err.message || 'خطأ');
        m.hidden = false;
      } finally { btn.disabled = false; }
    });

    $('#out').addEventListener('click', () => P.signOut());

    const fg = $('#forgot');
    if (fg) fg.addEventListener('click', async () => {
      const typed = ($('#email').value || '').trim();
      const email = typed || (prompt('اكتب الإيميل بتاعك:') || '').trim();
      if (!email) return;
      const m = $('#loginmsg');
      try {
        const res = await fetch(URL + '/auth/v1/recover', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: KEY },
          body: JSON.stringify({ email: email })
        });
        m.className = 'note info';
        m.textContent = res.ok
          ? 'بعتنالك إيميل فيه لينك تغيير كلمة السر. لو مش لاقيه، بص في السبام.'
          : 'مش قادر أبعت الإيميل دلوقتي (' + res.status + ').';
        m.hidden = false;
      } catch (e) {
        m.className = 'note bad';
        m.textContent = 'مش قادر أبعت الإيميل دلوقتي: ' + e.message;
        m.hidden = false;
      }
    });
    $('#refresh').addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true;
      await P.reload(); b.disabled = false; P.toast('تم التحديث');
    });

    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.tab'); if (!b) return;
      P.go(b.dataset.view);
    });
    document.addEventListener('click', (e) => {
      const g = e.target.closest('[data-goto]'); if (!g) return;
      P.go(g.dataset.goto);
    });

    $('#filters').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      P.state.filter = b.dataset.f;
      $$('#filters .chip').forEach((c) => c.classList.toggle('on', c === b));
      P.reload();
    });

    let tq = null;
    $('#q').addEventListener('input', (e) => {
      clearTimeout(tq);
      tq = setTimeout(() => { P.state.q = e.target.value.trim(); P.reload(); }, 250);
    });

    $('#akinds').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      P.state.akind = b.dataset.k;
      $$('#akinds .chip').forEach((c) => c.classList.toggle('on', c === b));
      P.renderActivity();
    });
    let taq = null;
    $('#aq').addEventListener('input', (e) => {
      clearTimeout(taq);
      taq = setTimeout(() => { P.state.aq = e.target.value.trim(); P.renderActivity(); }, 250);
    });

    const planSel = $('#plan');
    if (planSel) planSel.addEventListener('change', amountFromPlan);
    const tdays = $('#tdays');
    if (tdays) tdays.addEventListener('input', function () { tdays.dataset.touched = '1'; });

    $('#paychips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      pay = pay === b.dataset.pay ? '' : b.dataset.pay;
      $$('#paychips .chip').forEach((c) => c.classList.toggle('on', c.dataset.pay === pay));
    });

    const nt = $('#ntarget');
    if (nt) nt.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      $$('#ntarget .chip').forEach((c) => c.classList.toggle('on', c === b));
    });

    $('#lvlchips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      $$('#lvlchips .chip').forEach((c) => c.classList.toggle('on', c === b));
    });

    $('#pastefp').addEventListener('click', async () => {
      try {
        const t = await navigator.clipboard.readText();
        if (t) { $('#fingerprint').value = t.trim(); P.toast('تم اللصق'); }
        else P.toast('الحافظة فاضية', true);
      } catch (e) {
        const t = prompt('الصق معرّف الجهاز هنا:');
        if (t) $('#fingerprint').value = t.trim();
      }
    });

    $('#issuef').addEventListener('submit', (e) => { e.preventDefault(); issuePaid($('#genbtn')); });
    $('#trialf').addEventListener('submit', (e) => { e.preventDefault(); issueTrial($('#trialbtn')); });

    $('#copykey').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(lastKey); P.toast('تم النسخ'); }
      catch (e) { P.toast('انسخه بإيدك: ' + lastKey); }
    });

    $('#sheetbg').addEventListener('click', () => P.closeSheet());
    $('#shclose').addEventListener('click', () => P.closeSheet());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') P.closeSheet(); });

    const nf = $('#noticef');
    if (nf) nf.addEventListener('submit', (e) => { e.preventDefault(); P.sendNotice && P.sendNotice(); });

    /* trials */
    const trq = $('#trialq');
    if (trq) {
      let trt = null;
      trq.addEventListener('input', (e) => {
        clearTimeout(trt);
        trt = setTimeout(() => { P.state.trialQ = e.target.value.trim(); P.renderTrials && P.renderTrials(); }, 220);
      });
    }
    const ta = $('#trialall');
    if (ta) ta.addEventListener('click', () => P.trialSelectAll && P.trialSelectAll(true));
    const tn = $('#trialnone');
    if (tn) tn.addEventListener('click', () => P.trialSelectAll && P.trialSelectAll(false));
    const ts = $('#trialstop');
    if (ts) ts.addEventListener('click', () => P.trialBulk && P.trialBulk('stop'));
    const tst = $('#trialstart');
    if (tst) tst.addEventListener('click', () => P.trialBulk && P.trialBulk('start'));
    const te = $('#trialextend');
    if (te) te.addEventListener('click', () => P.trialBulk && P.trialBulk('extend', null, 7));
    const td = $('#trialdel');
    if (td) td.addEventListener('click', () => P.trialBulk && P.trialBulk('delete'));

    /* pricing */
    const pf = $('#pricingf');
    if (pf) pf.addEventListener('submit', (e) => { e.preventDefault(); P.savePricing && P.savePricing(); });
    const ao = $('#addoffer');
    if (ao) ao.addEventListener('click', () => P.addOffer && P.addOffer());

    /* pricing: the bottom bar, and never lose an edit on a tab switch */
    const pa = $('#priceapply'), pu = $('#priceundo'), pv = $('#v-pricing');
    if (pa) pa.addEventListener('click', () => P.savePricing && P.savePricing());
    if (pu) pu.addEventListener('click', () => P.priceUndo && P.priceUndo());
    if (pv) {
      const chk = () => { P.priceCheck && P.priceCheck(); };
      pv.addEventListener('input', chk);
      pv.addEventListener('change', chk);
    }

    /* staff */
    const sf = $('#stafff');
    if (sf) sf.addEventListener('submit', (e) => { e.preventDefault(); P.addStaff && P.addStaff(); });
    const sp = $('#sperms');
    if (sp) sp.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      b.classList.toggle('on');
    });
    let stq = null;
    const sq = $('#staffq');
    if (sq) sq.addEventListener('input', (e) => {
      clearTimeout(stq);
      stq = setTimeout(() => { P.state.staffQ = e.target.value.trim(); P.renderStaffLog && P.renderStaffLog(); }, 250);
    });

    /* blocked */
    const bf = $('#blockedf');
    if (bf) bf.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      P.state.blockedFilter = b.dataset.bf || '';
      $$('#blockedf .chip').forEach((c) => c.classList.toggle('on', c === b));
      P.renderBlocked && P.renderBlocked();
    });
  }

  /* ---------- collapsible overview sections ---------- */
  // the header keeps its title and its count, so he sees how much is inside without opening it
  function foldToggle(head) {
    const body = document.getElementById(head.dataset.fold);
    if (!body) return;
    const open = head.getAttribute('aria-expanded') === 'true';
    head.setAttribute('aria-expanded', open ? 'false' : 'true');
    body.hidden = open;
  }
  document.addEventListener('click', function (e) {
    const head = e.target.closest ? e.target.closest('.cardhead[data-fold]') : null;
    if (!head || (e.target.closest && e.target.closest('[data-goto]'))) return;
    foldToggle(head);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const head = e.target.closest ? e.target.closest('.cardhead[data-fold]') : null;
    if (!head || (e.target.closest && e.target.closest('[data-goto]'))) return;
    e.preventDefault();
    foldToggle(head);
  });

  /* ---------- boot ---------- */
  (function boot() {
    if (!URL || !KEY) {
      $('#login').hidden = false;
      const m = $('#loginmsg'); m.textContent = 'config.js ناقص: حط رابط مشروع Supabase والمفتاح العام.'; m.hidden = false;
      return;
    }
    wire();
    $('#noticelimits').textContent = 'الإشعار بيوصل للتطبيق وقت فحص الترخيص، ومحتاج نت. التطبيق بيفحص الترخيص على الأكثر مرة كل ٢٤ ساعة، فالعميل اللي مش بيفتح التطبيق مش هيشوفه. العرض نفسه جوه التطبيق محتاج تحديث التطبيق اللي فيه سطر عرض الإشعار (ملف docs/APP-NOTICE-PATCH.md في الريبو)؛ لحد ما ينزل، الإشعار بيتسجل إنه اتسلّم ومحدش شافه.';
    loadSess();
    if (sess && sess.access) {
      P.me = sess.email || '';
      isAdmin().then((ok) => {
        if (ok) enter(); else P.signOut(NOT_ADMIN);
      }).catch(() => { $('#login').hidden = false; $('#app').hidden = true; });
    }
  })();
})();
