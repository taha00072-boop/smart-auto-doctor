/* Smart Auto Doctor - license panel, phase 2 (views).
   Everything that draws: overview, customers, the customer sheet, money,
   announcements, activity. Reads the same window.P core. */
(function () {
  'use strict';
  const P = window.P;
  const { $, $$, el, clear, fmt, fmtTime, ago, money, planOf, statusOf, toast } = P;

  function badge(text, cls) { return el('span', 'badge ' + (cls || ''), text); }

  function planBadge(r) {
    const pl = planOf(r);
    return badge(P.PLAN[pl] || pl, 'plan-' + pl);
  }

  function rowLine(when, who, what, cls) {
    const line = el('div', 'rowline' + (cls ? ' ' + cls : ''));
    line.appendChild(el('span', 'when nowrap', when));
    if (who) line.appendChild(el('span', 'who', who));
    line.appendChild(el('span', 'what', what));
    return line;
  }

  function evRow(e) {
    const row = el('div', 'evrow');
    const top = el('div', 'evtop');
    top.appendChild(el('span', 'evwho', e.customer_name || e.key || '—'));
    top.appendChild(el('span', 'evkind', (P.KIND[e.kind] || e.kind) + (e.reason ? ' — ' + (P.REASON[e.reason] || e.reason) : '')));
    top.appendChild(el('span', 'spacer'));
    top.appendChild(el('span', 'evwhen nowrap', fmtTime(e.ts)));
    row.appendChild(top);
    const bits = [];
    if (e.key) bits.push(e.key);
    if (e.device) bits.push('جهاز ' + String(e.device).slice(0, 12) + '…');
    if (e.ip) bits.push(e.ip);
    if (bits.length) row.appendChild(el('div', 'evmeta', bits.join(' · ')));
    return row;
  }

  /* ================= overview ================= */
  P.renderOverview = async function () {
    const box = $('#ovstats'), need = $('#ovneed'), feed = $('#ovfeed');
    if (!box) return;
    clear(box); clear(need); clear(feed);
    const ov = P.state.overview;
    const cur = P.renderToken();

    if (!P.caps.v3) {
      const rows = P.state.customers || [];
      const paid = rows.filter((r) => !r.is_trial).length;
      [['الأكواد', rows.length], ['مدفوعة', paid], ['تجارب', rows.length - paid]]
        .forEach(([k, v]) => { const d = el('div', 'stat'); d.appendChild(el('b', null, String(v))); d.appendChild(el('span', null, k)); box.appendChild(d); });
      need.appendChild(el('p', 'muted small', 'التفاصيل الكاملة (الأجهزة، النشاط، الباقات بضغطة) بتبان بعد تشغيل migration-003-insight.sql.'));
      return;
    }

    const stats = [
      [String(ov.active), 'ترخيص نشط'],
      [String(ov.expiring_30d), 'بينتهي خلال ٣٠ يوم'],
      [String(ov.devices_7d), 'جهاز نشط آخر ٧ أيام'],
      [String(ov.trials), 'كود تجريبي']
    ];
    stats.forEach(([v, k]) => { const d = el('div', 'stat'); d.appendChild(el('b', null, v)); d.appendChild(el('span', null, k)); box.appendChild(d); });

    // what needs attention: expiring soon, then suspended
    let rows = P.state.customers || [];
    if (P.state.filter !== 'all' || P.state.q) {
      try { rows = await P.rpc('admin_customers', { p_query: null, p_filter: 'all', p_limit: 300 }); } catch (e) { rows = P.state.customers || []; }
      if (!cur()) return;
    }
    const expiring = rows.filter((r) => r.status === 'active' && r.days_left != null && r.days_left >= 0 && r.days_left <= 30)
      .sort((a, b) => a.days_left - b.days_left);
    const stopped = rows.filter((r) => r.status === 'revoked');
    const blocked = rows.filter((r) => (r.blocked_devices || 0) > 0);
    $('#ovneedcount').textContent = expiring.length + stopped.length + blocked.length + ' حالة';

    expiring.slice(0, 6).forEach((r) => {
      const line = rowLine(P.daysText(r), r.customer_name || 'بدون اسم', '— ' + r.key, 'warnline');
      line.appendChild(badge(P.PLAN[planOf(r)] || '', 'plan-' + planOf(r)));
      line.style.cursor = 'pointer';
      line.onclick = () => P.openCustomer(r.key);
      need.appendChild(line);
    });
    stopped.slice(0, 4).forEach((r) => {
      const line = rowLine('موقوف', r.customer_name || 'بدون اسم', '— ' + r.key);
      line.appendChild(badge('موقوف', 'revoked'));
      line.style.cursor = 'pointer';
      line.onclick = () => P.openCustomer(r.key);
      need.appendChild(line);
    });
    blocked.slice(0, 4).forEach((r) => {
      const line = rowLine('نسخة موقوفة', r.customer_name || 'بدون اسم', '— ' + r.key);
      line.appendChild(badge((r.blocked_devices || 0) + ' جهاز موقوف', 'revoked'));
      line.style.cursor = 'pointer';
      line.onclick = () => P.openCustomer(r.key);
      need.appendChild(line);
    });
    if (!need.children.length) need.appendChild(el('p', 'muted small', 'مفيش حاجة محتاجة تدخل دلوقتي.'));

    try {
      const evs = P.newestFirst(await P.rpc('admin_activity', { p_limit: 12, p_kind: null, p_key: null }), 'ts');
      if (!cur()) return;
      if (!evs.length) { feed.appendChild(el('p', 'muted small', 'مفيش نشاط لسه.')); return; }
      evs.forEach((e) => {
        const who = e.customer_name || (e.key ? e.key : '—');
        const what = (P.KIND[e.kind] || e.kind) + (e.reason ? ' — ' + (P.REASON[e.reason] || e.reason) : '');
        feed.appendChild(rowLine(ago(e.ts), who, what));
      });
    } catch (e) { feed.appendChild(el('p', 'muted small', 'سجل النشاط محتاج migration-003-insight.sql.')); }
  };

  /* ================= customers ================= */
  function segPlan(r) {
    const wrap = el('span', 'seg');
    ['monthly', 'yearly', 'lifetime'].forEach((pl) => {
      const b = el('button', planOf(r) === pl ? 'on' : '', P.PLAN[pl]);
      b.type = 'button';
      if (!P.caps.v3) b.disabled = true;
      b.onclick = function (ev) {
        ev.stopPropagation();
        if (planOf(r) === pl) return;
        P.actUndo('admin_set_plan', { p_key: r.key, p_plan: pl, p_keep_remaining: true },
          'الباقة بقت ' + P.PLAN[pl],
          'admin_set_plan', { p_key: r.key, p_plan: planOf(r), p_keep_remaining: false },
          'رجعت الباقة زي ما كانت');
      };
      wrap.appendChild(b);
    });
    return wrap;
  }

  function custRow(r, why) {
    const card = el('div', 'cust');
    const head = el('div', 'chead');
    const name = el('span', 'cname' + (r.customer_name ? '' : ' empty'), r.customer_name || 'بدون اسم');
    head.appendChild(name);
    head.appendChild(planBadge(r));
    // the plan badge already reads «تجربة» for a trial; only add the flag when it says something else
    if (r.is_trial && planOf(r) !== 'trial') head.appendChild(badge('تجربة', 'trial'));
    if ((r.blocked_devices || 0) > 0) head.appendChild(badge(r.blocked_devices + ' جهاز موقوف', 'revoked'));
    card.appendChild(head);
    card.appendChild(el('div', 'ckey', r.key));

    const meta = el('div', 'cmeta');
    const add = (k, v) => { const s = el('span', null, k + ': '); s.appendChild(el('b', null, v)); meta.appendChild(s); };
    add('ينتهي', P.daysText(r));
    add('المبلغ', r.amount != null ? money(r.amount) + (r.payment_method ? ' · ' + (P.PAY[r.payment_method] || r.payment_method) : '') : 'مش متسجل');
    add('الأجهزة', (r.devices_used || 0) + ' من ' + (r.max_devices || 1));
    add('آخر ظهور', ago(r.last_device_at || r.last_check_at));
    card.appendChild(meta);
    // stopped cards carry the reason on the card itself: no tap, no sheet
    if (why) card.appendChild(whyLine(why));

    const acts = el('div', 'cacts');
    acts.appendChild(segPlan(r));

    const stop = el('button', 'btn sm state ' + (r.status === 'revoked' ? 'halt' : 'live'), r.status === 'revoked' ? 'موقوف' : 'نشط');
    stop.type = 'button';
    // one button for the whole licence: the status and every device on it, so a device
    // left stopped cannot outlive the licence coming back (that was the trap).
    stop.onclick = function (ev) {
      ev.stopPropagation();
      const to = r.status === 'revoked' ? 'active' : 'revoked';
      const fn = P.caps.statusAll === false ? 'admin_set_status' : 'admin_set_status_all';
      P.actUndo(fn, { p_key: r.key, p_status: to },
        to === 'revoked' ? 'اتوقف الترخيص وأجهزته' : 'رجع شغال بكل أجهزته',
        fn, { p_key: r.key, p_status: r.status },
        'رجعت زي ما كان');
    };
    acts.appendChild(stop);

    const trk = el('button', 'btn sm', 'تتبع');
    trk.type = 'button';
    trk.title = 'الشاشات والأفعال وجلسات الاستخدام';
    trk.onclick = function (ev) { ev.stopPropagation(); P.openTrack(r.key); };
    acts.appendChild(trk);

    const det = el('button', 'btn sm gold', 'تفاصيل');
    det.type = 'button';
    det.onclick = function (ev) { ev.stopPropagation(); P.openCustomer(r.key); };
    acts.appendChild(det);

    card.appendChild(acts);
    return card;
  }

  P.renderCustomers = async function () {
    const box = $('#cust'), msg = $('#listmsg');
    if (!box) return;
    clear(box);
    const rows = P.newestFirst(P.state.customers, 'created_at');
    msg.textContent = rows.length ? rows.length + ' عميل' : (P.state.q ? 'مفيش نتائج للبحث ده.' : 'مفيش عملاء لسه. اعمل كود من تبويب «إصدار».');
    // one call, and only when some card actually needs it
    const needWhy = rows.some((r) => r.status === 'revoked' || (r.blocked_devices || 0) > 0);
    const why = needWhy ? await P.whyMap() : {};
    if (P.state.view !== 'customers') return;
    rows.forEach((r) => box.appendChild(custRow(r, why[r.key])));
  };

  /* ================= customer sheet ================= */
  P.closeSheet = function () { const s = $('#sheet'); if (s) s.hidden = true; };

  // the one short line a stopped card carries: reason, who, when
  function whyLine(x) {
    return el('p', 'wholine', 'اتوقف: ' + (x.reason || 'من غير سبب مسجل') + ' · ' +
      (x.actor || '—') + ' · ' + fmtTime(x.ts));
  }

  // what kind of device is this? last_ua is stored per device; one short Arabic label
  function uaLabel(ua) {
    const s = String(ua || '');
    if (/iPhone|iPod/i.test(s)) return 'آيفون';
    if (/iPad/i.test(s)) return 'آيباد · تابلت';
    if (/Android/i.test(s)) return /Mobile/i.test(s) ? 'أندرويد · موبايل' : 'أندرويد · تابلت';
    if (/Windows NT|Windows Phone/i.test(s)) return 'كمبيوتر · ويندوز';
    if (/CrOS/i.test(s)) return 'كمبيوتر · كروم';
    if (/Macintosh|Mac OS X/i.test(s)) return 'كمبيوتر · ماك';
    if (/Linux/i.test(s)) return 'كمبيوتر · لينكس';
    return 'جهاز مش معروف';
  }
  P.uaLabel = uaLabel;

  // newest block row per key, in one call, for the whole list
  P.whyMap = async function () {
    try {
      const r = await P.rpc('admin_blocked');
      const m = {};
      P.newestFirst((r && r.rows) || [], 'ts').forEach((x) => { if (x.key && !m[x.key]) m[x.key] = x; });
      return m;
    } catch (e) { return {}; }
  };

  P.whyFor = async function (key) {
    const m = await P.whyMap();
    return m[key] || null;
  };

  /* ================= customer sheet ================= */
  /* One page about one customer, in the order he reads it:
     who he is and what state he is in → what he does inside the app → what I can do to him,
     from the everyday buttons to the ones that can hurt, each with a line saying what it does. */

  // a phone in the sheet is a person: one tap opens his WhatsApp, as the owner asked for
  function waHref(phone) {
    const d = String(phone || '').replace(/[^\d]/g, '');
    if (!d) return '';
    if (d.startsWith('0')) return 'https://wa.me/20' + d.slice(1);
    if (d.startsWith('20')) return 'https://wa.me/' + d;
    return 'https://wa.me/' + d;
  }

  // the one sentence that says where this customer stands right now
  function stateBanner(l) {
    const box = el('div', 'statebanner');
    const exp = l.expires_at ? Date.parse(l.expires_at) : null;
    const dead = exp && exp < Date.now();
    let cls = 'live', title = 'شغال', sub = 'التطبيق بيفتح على أجهزته عادي.';
    if (l.status === 'revoked') { cls = 'halt'; title = 'موقوف'; sub = 'التطبيق مقفول على كل أجهزته لحد ما تشغّله.'; }
    else if (dead) { cls = 'expired'; title = 'منتهي'; sub = 'الوقت خلص — التطبيق مقفول. مدّده وهو هيرجع يفتح لوحده.'; }
    else if (l.is_trial) { cls = 'trial'; title = 'تجربة'; sub = 'شغالة' + (l.expires_at ? ' لحد ' + fmt(l.expires_at) : '') + (l.readonly ? ' — اطلاع فقط.' : '.'); }
    else if (exp) { sub = 'التطبيق بيفتح عادي، والترخيص بينتهي ' + fmt(l.expires_at) + '.'; }
    box.className = 'statebanner ' + cls;
    box.appendChild(el('b', null, title));
    box.appendChild(el('span', null, sub));
    return box;
  }

  // one action button: what it does, and under it what happens to the customer
  function actBtn(label, sub, cls, fn) {
    const b = el('button', 'actbtn ' + (cls || ''));
    b.type = 'button';
    b.appendChild(el('b', null, label));
    if (sub) b.appendChild(el('small', null, sub));
    b.onclick = fn;
    return b;
  }

  function zone(title, note, cls) {
    const z = el('div', 'zone ' + (cls || ''));
    z.appendChild(el('h4', null, title));
    if (note) z.appendChild(el('p', 'muted small', note));
    return z;
  }

  P.openCustomer = async function (key) {
    const sheet = $('#sheet');
    sheet.hidden = false;
    $('#shtitle').textContent = 'جاري التحميل...';
    $('#shkey').textContent = key;
    clear($('#shbody'));
    if (!P.caps.v3) {
      $('#shtitle').textContent = 'التفاصيل الكاملة بعد الترقية';
      $('#shbody').appendChild(el('p', 'muted small', 'شغّل migration-003-insight.sql مرة واحدة في Supabase عشان تشوف الأجهزة والنشاط وكل حاجة عن العميل ده.'));
      return;
    }
    let d;
    try { d = await P.rpc('admin_customer', { p_key: key }); }
    catch (e) { $('#shtitle').textContent = 'مش قادر أجيب البيانات'; $('#shbody').appendChild(el('p', 'note bad', e.message)); return; }
    if (!d || d.ok === false) { $('#shtitle').textContent = 'الكود مش موجود'; return; }

    const l = d.license || {};
    $('#shtitle').textContent = l.customer_name || 'بدون اسم';
    $('#shkey').textContent = l.key;
    const body = clear($('#shbody'));
    const refresh = refreshSheet(l.key);

    /* -- 1. where he stands -- */
    body.appendChild(stateBanner(l));
    if (l.status === 'revoked') {
      const whyBox = el('div');
      body.appendChild(whyBox);
      P.whyFor(l.key).then((x) => whyBox.appendChild(x ? whyLine(x) : el('p', 'muted small', 'مفيش سجل حجب للكود ده.')));
    }

    /* -- 2. who he is -- */
    const kv = el('div', 'kv');
    const add = (k, v) => {
      const s = el('span', null, k + ': ');
      if (v && v.nodeType) s.appendChild(v);
      else s.appendChild(el('b', null, v == null || v === '' ? '—' : String(v)));
      kv.appendChild(s);
    };
    add('الباقة', P.PLAN[planOf(l)] || '—');
    if (l.is_trial) add('النوع', 'تجربة' + (l.readonly ? ' — اطلاع فقط' : ''));
    if (l.phone) {
      const w = el('span');
      w.appendChild(el('b', null, String(l.phone)));
      const href = waHref(l.phone);
      if (href) {
        const a = el('a', 'wabtn');
        a.href = href; a.target = '_blank'; a.rel = 'noopener';
        a.setAttribute('aria-label', 'كلّمه على واتساب');
        a.textContent = 'واتساب';
        w.appendChild(a);
      }
      add('الموبايل', w);
    }
    add('المستوى', P.TIER[l.tier] || l.tier);
    add('الأجهزة', (l.devices_used || 0) + ' من ' + l.max_devices);
    add('أول تفعيل', l.activated_at ? P.timeNode(l.activated_at) : 'لسه');
    add('ينتهي', l.expires_at ? fmt(l.expires_at) : 'بدون انتهاء');
    add('آخر فحص', l.last_check_at ? ago(l.last_check_at) : '—');
    add('المبلغ', l.amount != null ? money(l.amount) : 'مش متسجل');
    add('الدفع', l.payment_method ? (P.PAY[l.payment_method] || l.payment_method) : '—');
    add('ملاحظة', l.note);
    body.appendChild(kv);

    /* -- 3. what he does inside the app -- */
    const trackBox = el('div');
    body.appendChild(trackBox);
    fillTrackBlock(trackBox, l);

    /* -- 4. what I can do -- */
    body.appendChild(el('h3', null, 'إجراءات'));

    // 4a. everyday: extend and edit, nothing breaks
    const daily = zone('كل يوم', null, 'safe');
    const ext = el('div', 'actgrid');
    ext.appendChild(actBtn('مدّد شهر', '+٣٠ يوم على نهاية الترخيص', '', () =>
      P.act('admin_extend', { p_key: l.key, p_months: 1 }, 'اتمدد شهر').then(refresh)));
    ext.appendChild(actBtn('مدّد ٣ شهور', '+٩٠ يوم', '', () =>
      P.act('admin_extend', { p_key: l.key, p_months: 3 }, 'اتمدد ٣ شهور').then(refresh)));
    ext.appendChild(actBtn('مدّد سنة', '+٣٦٥ يوم', '', () =>
      P.act('admin_extend', { p_key: l.key, p_months: 12 }, 'اتمدد سنة').then(refresh)));
    ext.appendChild(actBtn('الاسم والمبلغ', 'تعديل اسم العميل والمبلغ المدفوع والملاحظة', 'gold', () => editCustomer(l)));
    daily.appendChild(ext);
    body.appendChild(daily);

    // 4b. access: does he get in or not
    const access = zone('الدخول', 'ده اللي بيحدد إذا كان التطبيق بيفتح ولا مقفول عليه.');
    const acc = el('div', 'actgrid');
    if (l.status === 'revoked') {
      acc.appendChild(actBtn('شغّل الترخيص', 'التطبيق يرجع يفتح على كل أجهزته', 'ok', () =>
        P.act(P.caps.statusAll === false ? 'admin_set_status' : 'admin_set_status_all',
          { p_key: l.key, p_status: 'active' }, 'رجع شغال بكل أجهزته').then(refresh)));
    } else {
      acc.appendChild(actBtn('أوقف الترخيص', 'التطبيق يتقفل على كل أجهزته فورًا، والكود بيفضل معاه', 'danger', () => {
        if (!confirm('أوقف ترخيص ' + (l.customer_name || l.key) + '؟\n\nالتطبيق هيتقفل على كل أجهزته فورًا. الكود بيفضل على الموبايل، وأول ما تشغّله تاني بيرجع يفتح لوحده من غير ما العميل يكتب حاجة.')) return;
        P.act(P.caps.statusAll === false ? 'admin_set_status' : 'admin_set_status_all',
          { p_key: l.key, p_status: 'revoked' }, 'اتوقف الترخيص وأجهزته').then(refresh);
      }));
    }
    access.appendChild(acc);
    body.appendChild(access);

    /* -- 5. devices -- */
    body.appendChild(el('h3', null, 'الأجهزة (' + (d.devices || []).length + ')'));
    const mx = el('div', 'withbtn');
    const mxIn = el('input');
    mxIn.type = 'number'; mxIn.min = '1'; mxIn.max = '100'; mxIn.inputMode = 'numeric';
    mxIn.value = String(l.max_devices || 1);
    mxIn.setAttribute('aria-label', 'عدد الأجهزة المسموح');
    mx.appendChild(mxIn);
    const mxBtn = el('button', 'btn sm', 'حفظ العدد');
    mxBtn.type = 'button';
    mxBtn.onclick = function () {
      const n = parseInt(mxIn.value, 10);
      if (!(n >= 1 && n <= 100)) { toast('العدد من ١ لـ ١٠٠', true); return; }
      P.act('admin_update', { p_key: l.key, p_note: null, p_max_devices: n, p_customer: null, p_amount: null, p_payment: null },
        'عدد الأجهزة بقى ' + n).then(refresh);
    };
    mx.appendChild(mxBtn);
    body.appendChild(el('label', null, 'عدد الأجهزة المسموح'));
    body.appendChild(mx);
    body.appendChild(el('p', 'muted small', 'تقليل العدد مش بيطرد جهاز شغال — بيمنع تفعيل جهاز جديد زيادة.'));
    if (!(d.devices || []).length) body.appendChild(el('p', 'muted small', 'لسه محدش فعّل الكود على جهاز.'));
    (d.devices || []).forEach((dev) => {
      const row = el('div', 'devrow' + (dev.blocked ? ' blocked' : ''));
      const h = el('div', 'dhead');
      h.appendChild(el('span', 'mono', String(dev.device).slice(0, 16) + '…'));
      if (dev.blocked) h.appendChild(badge('موقوف', 'revoked'));
      h.appendChild(el('span', 'spacer'));
      const b = el('button', 'btn sm ' + (dev.blocked ? 'ok' : 'danger'), dev.blocked ? 'رجّع الجهاز ده' : 'وقّف الجهاز ده');
      b.type = 'button';
      b.title = dev.blocked ? 'يرجع يفتح على الجهاز ده بس' : 'الجهاز ده بس يتقفل، والباقي بيفضل شغال';
      b.onclick = () => {
        if (!dev.blocked && !confirm('أوقف الجهاز ده بس؟\n\nالترخيص بيفضل شغال على باقي أجهزته، والجهاز ده بس هيتقفل.')) return;
        P.act('admin_block_device', { p_key: l.key, p_device: dev.device, p_blocked: !dev.blocked },
          dev.blocked ? 'النسخة رجعت شغالة' : 'النسخة اتوقفت').then(refresh);
      };
      h.appendChild(b);
      row.appendChild(h);
      const m = el('div', 'dmeta');
      m.appendChild(el('span', null, 'أول مرة: ' + fmtTime(dev.first_seen) + ' · آخر مرة: ' + ago(dev.last_seen)));
      m.appendChild(el('span', null, 'فحوصات: ' + (dev.checks || 0) + (dev.last_ip ? ' · IP: ' + dev.last_ip : '')));
      const kind = uaLabel(dev.last_ua);
      m.appendChild(el('span', 'devua', kind));
      row.title = dev.last_ua || '';
      if (kind === 'جهاز مش معروف' && dev.last_ua) {
        m.appendChild(el('span', 'muted small', String(dev.last_ua).slice(0, 60)));
      }
      row.appendChild(m);
      body.appendChild(row);
    });

    /* -- 6. the ones that need thinking -- */
    const risky = zone('بحذر', 'الإجراءات دي بتغيّر حاجة مش بترجع بضغطة. كل واحدة بتسألك الأول.', 'risky');
    const rg = el('div', 'actgrid');
    rg.appendChild(actBtn('فكّ كل الأجهزة', 'العميل يفعّل الكود من جديد على جهازه', '', () => {
      if (!confirm('أفك ربط كل الأجهزة بالكود ده؟\n\nالعميل هيفعّل الكود من جديد على جهازه اللي معاه. الكود والاسم والباقة مش بيتغيروا.')) return;
      P.act('admin_free_devices', { p_key: l.key }, 'اتفكت الأجهزة').then(refresh);
    }));
    rg.appendChild(actBtn('كود جديد مكانه', 'الكود القديم يبطل، والاسم والباقة والدفع بيفضلوا', '', () => {
      if (!confirm('أعمل كود جديد مكان ده؟\n\nالكود القديم هيبطل على طول، والعميل لازم ياخد الجديد. الاسم والباقة والتاريخ والدفع بيفضلوا زي ما هم، والأجهزة بتتفك.')) return;
      P.rpc('admin_replace_key', { p_key: l.key }).then(function (r) {
        if (r && r.ok) {
          P.toast('الكود الجديد: ' + r.key);
          P.reload();
          P.openCustomer(r.key);
        } else P.toast('مش نافع: ' + ((r && r.reason) || 'سبب غير معروف'), true);
      }).catch(function (e) { P.toast('فشل: ' + e.message, true); });
    }));
    risky.appendChild(rg);
    body.appendChild(risky);

    /* -- 7. delete, alone at the bottom -- */
    const del = zone('حذف', 'الترخيص بيختفي من القائمة، وبيرجع تاني من تبويب «الحجب» لو غلطت.', 'danger-zone');
    del.appendChild(actBtn('احذف الترخيص', 'بيتشال خالص من القائمة — ويرجع من «الحجب»', 'danger', () => {
      if (!confirm('أحذف ترخيص ' + (l.customer_name || l.key) + ' خالص؟\n\nبيتشال من القائمة، والتطبيق بيقف على أجهزته. لو غيرت رأيك بيرجع من تبويب «الحجب» بالاسم والموبايل.')) return;
      P.act('admin_bulk', { p_keys: [l.key], p_action: 'delete', p_months: null, p_days: null }, 'اتحذف')
        .then(function () { P.closeSheet(); });
    }));
    body.appendChild(del);

    /* -- 8. the licence log -- */
    body.appendChild(el('h3', null, 'سجل الترخيص'));
    const tl = el('ul', 'tl');
    const evs = d.events || [];
    if (!evs.length) tl.appendChild(el('li', null, 'مفيش نشاط لسه.'));
    evs.forEach((e) => {
      const li = el('li', e.kind === 'denied' ? 'bad' : (e.kind.indexOf('admin') === 0 ? 'admin' : 'ok'));
      li.appendChild(el('span', 'dot2'));
      li.appendChild(el('div', null, (P.KIND[e.kind] || e.kind) + (e.reason ? ' — ' + (P.REASON[e.reason] || e.reason) : '')));
      const bits = [fmtTime(e.ts)];
      if (e.device) bits.push('جهاز ' + String(e.device).slice(0, 10) + '…');
      if (e.ip) bits.push('IP ' + e.ip);
      li.appendChild(el('div', 't', bits.join(' · ')));
      tl.appendChild(li);
    });
    body.appendChild(tl);
  };

  function refreshSheet(key) { return function () { if ($('#sheet') && !$('#sheet').hidden) P.openCustomer(key); }; }

  function editCustomer(l) {
    const name = prompt('اسم العميل:', l.customer_name || '');
    if (name === null) return;
    const amount = prompt('المبلغ المدفوع (جنيه) — سيبه فاضي لو مش عايز تغيّره:', l.amount != null ? String(l.amount) : '');
    if (amount === null) return;
    const note = prompt('ملاحظة:', l.note || '');
    if (note === null) return;
    const amt = amount.trim() === '' ? null : Number(amount);
    if (amt != null && !(amt >= 0)) { toast('المبلغ لازم يكون رقم موجب', true); return; }
    P.act('admin_update', { p_key: l.key, p_note: note, p_max_devices: null, p_customer: name.trim() || null, p_amount: amt, p_payment: null },
      'اتعدل').then(refreshSheet(l.key));
  }

  /* ================= money ================= */
  P.renderMoney = async function () {
    const st = $('#moneystats'), bars = $('#monthbars'), byplan = $('#byplan'), bypay = $('#bypay'), recent = $('#recentpay');
    if (!st) return;
    clear(st); clear(bars); clear(byplan); clear(bypay); clear(recent);

    if (!P.caps.v3) {
      st.appendChild(el('p', 'muted small', 'التقارير الكاملة بتبان بعد تشغيل migration-003-insight.sql.'));
      const row = el('div', 'stats');
      st.appendChild(row);
      try {
        const r = await P.rpc('admin_revenue');
        const d = el('div', 'stat'); d.appendChild(el('b', null, money(r.total_sales))); d.appendChild(el('span', null, 'إجمالي المبيعات')); row.appendChild(d);
        const d2 = el('div', 'stat'); d2.appendChild(el('b', null, String(r.code_count || 0))); d2.appendChild(el('span', null, 'عدد الأكواد')); row.appendChild(d2);
      } catch (e) {}
      return;
    }

    const cur = P.renderToken();
    let r;
    try { r = await P.rpc('admin_revenue2'); } catch (e) { st.appendChild(el('p', 'note bad', e.message)); return; }
    if (!cur()) return;
    const s = r.summary || {};
    // one clean summary on top: the two figures he asked for, nothing repeated from below
    const top = el('div', 'stats');
    [[money(s.this_month), 'مبيعات الشهر ده'], [money(s.total_sales), 'إجمالي المبيعات']].forEach(([v, k]) => {
      const d = el('div', 'stat'); d.appendChild(el('b', null, v)); d.appendChild(el('span', null, k)); top.appendChild(d);
    });
    st.appendChild(top);
    // the two that are not shown anywhere else on this tab («الشهر اللي فات» is already in the bars below)
    const rest = el('div', 'stats');
    [[String(s.paid_count || 0), 'عميل دافع'], [money(s.avg), 'متوسط الفاتورة']].forEach(([v, k]) => {
      const d = el('div', 'stat'); d.appendChild(el('b', null, v)); d.appendChild(el('span', null, k)); rest.appendChild(d);
    });
    st.appendChild(rest);

    const months = r.months || [];
    const max = Math.max.apply(null, months.map((m) => Number(m.total) || 0).concat([1]));
    if (!months.length) bars.appendChild(el('p', 'muted small', 'مفيش مبيعات متسجلة لسه.'));
    months.forEach((m) => {
      const row = el('div', 'bar');
      row.appendChild(el('span', null, m.month));
      const track = el('div', 'track'); const fill = el('div', 'fill');
      fill.style.width = Math.round((Number(m.total) || 0) / max * 100) + '%';
      track.appendChild(fill); row.appendChild(track);
      row.appendChild(el('b', null, money(m.total)));
      bars.appendChild(row);
    });

    const plans = { monthly: 0, yearly: 0, lifetime: 0 };
    (P.state.overview && P.state.overview.by_plan ? P.state.overview.by_plan : {});
    const bp = (P.state.overview && P.state.overview.by_plan) || {};
    Object.keys(bp).forEach((k) => { plans[k] = bp[k]; });
    Object.keys(plans).forEach((k) => {
      const line = rowLine(P.PLAN[k] || k, null, String(plans[k] || 0) + ' عميل');
      byplan.appendChild(line);
    });

    (r.payments || []).forEach((p) => {
      bypay.appendChild(rowLine(P.PAY[p.method] || (p.method === 'none' ? 'مش متسجل' : p.method),
        null, p.n + ' عملية · ' + money(p.total)));
    });

    const recents = P.newestFirst(r.recent || [], 'created_at');
    if (!recents.length) recent.appendChild(el('p', 'muted small', 'مفيش مدفوعات متسجلة لسه.'));
    recents.forEach((p) => {
      const line = rowLine(fmt(p.created_at), p.customer_name || p.key,
        money(p.amount) + (p.payment_method ? ' · ' + (P.PAY[p.payment_method] || p.payment_method) : '') +
        ' · ' + (P.PLAN[p.plan] || ''));
      recent.appendChild(line);
    });
  };

  /* ================= notices ================= */
  P.renderNotices = async function () {
    const box = $('#noticelist'), stats = $('#noticestats');
    if (!box) return;
    clear(box);
    if (!P.caps.v3) {
      box.appendChild(el('p', 'muted small', 'الإشعارات محتاجة migration-003-insight.sql.'));
      $('#noticebtn').disabled = true;
      return;
    }
    $('#noticebtn').disabled = false;
    const cur = P.renderToken();
    let r;
    try { r = await P.rpc('admin_announce_list'); } catch (e) { box.appendChild(el('p', 'note bad', e.message)); return; }
    if (!cur()) return;
    stats.textContent = (r.devices_total || 0) + ' جهاز معروف · ' + (r.devices_30d || 0) + ' نشط آخر ٣٠ يوم';
    if (!$('#noticehow')) {
      const how = el('p', 'note info tiny');
      how.id = 'noticehow';
      how.textContent = '«اتسلّم» = الفحص اللي شال الإشعار. «اتشاف» = التطبيق عرضه وبلّغنا في أول فحص بعده، فممكن يتأخر لحد ٢٤ ساعة، ومش بيوصل لو الجهاز بطّل يفتح التطبيق.';
      stats.parentNode.insertAdjacentElement('afterend', how);
    }

    const list = P.newestFirst(r.announcements || [], 'created_at');
    if (!list.length) { box.appendChild(el('p', 'muted small', 'مفيش إشعارات لسه.')); return; }
    list.forEach((a) => {
      const card = el('div', 'cust');
      const head = el('div', 'chead');
      head.appendChild(el('span', 'cname', a.title));
      head.appendChild(badge(a.active ? 'نشط' : 'موقوف', a.active ? 'active' : 'revoked'));
      if (a.target && a.target !== 'all') {
        head.appendChild(badge(a.target === 'trial' ? 'للتجارب' : 'للمدفوعين', 'plan-custom'));
      }
      head.appendChild(badge(a.level === 'critical' ? 'مهم' : a.level === 'warn' ? 'تنبيه' : 'عادي',
        a.level === 'critical' ? 'expired' : a.level === 'warn' ? 'trial' : 'plan-monthly'));
      card.appendChild(head);
      card.appendChild(el('div', 'cbody', a.body));
      const m = el('div', 'cmeta');
      const add = (k, v) => {
        const s = el('span', null, k + ': ');
        if (v && v.nodeType) s.appendChild(v); else s.appendChild(el('b', null, v));
        m.appendChild(s);
      };
      add('اتسلّم', (a.handed_out || 0) + ' جهاز');
      add('اتشاف', (a.seen || 0) + ' جهاز');
      add('اتعمل', P.timeNode(a.created_at));
      add('الحالة', a.active ? 'بيتبعت' : 'متوقف');
      card.appendChild(m);
      const acts = el('div', 'cacts');
      const t = el('button', 'btn sm ' + (a.active ? 'danger' : ''), a.active ? 'وقفه' : 'شغّله');
      t.type = 'button';
      t.onclick = () => P.act('admin_announce_toggle', { p_id: a.id, p_active: !a.active },
        a.active ? 'الإشعار اتوقف' : 'الإشعار رجع شغال').then(() => P.renderNotices());
      acts.appendChild(t);
      card.appendChild(acts);
      box.appendChild(card);
    });
  };

  P.sendNotice = async function () {
    if (!P.caps.v3) { toast('محتاج migration-003-insight.sql الأول', true); return; }
    const title = ($('#ntitle').value || '').trim();
    const body = ($('#nbody').value || '').trim();
    const lvlBtn = $('#lvlchips .chip.on');
    const level = lvlBtn ? lvlBtn.dataset.lvl : 'info';
    const tBtn = $('#ntarget .chip.on');
    const target = tBtn ? tBtn.dataset.t : 'all';
    if (!title || !body) { toast('اكتب العنوان والنص', true); return; }
    const btn = $('#noticebtn'); btn.disabled = true;
    try {
      const r = await P.rpc('admin_announce', { p_title: title, p_body: body, p_level: level, p_expires_at: null, p_target: target });
      if (r && r.ok) {
        toast('الإشعار اتبعت. هيوصل لكل جهاز في أول فحص ترخيص.');
        $('#ntitle').value = ''; $('#nbody').value = '';
        await P.reload();
      } else toast('مش نافع', true);
    } catch (e) { toast('فشل: ' + e.message, true); }
    finally { btn.disabled = false; }
  };

  /* ================= activity ================= */
  /* ================= trials ================= */
  const PERM_LIST = [
    ['issue_paid', 'إصدار مدفوع'],
    ['issue_trial', 'أكواد تجربة'],
    ['manage', 'إيقاف وباقة وتمديد'],
    ['block', 'إيقاف نسخة'],
    ['announce', 'إشعارات'],
    ['prices', 'الأسعار والنصوص'],
    ['delete', 'حذف']
  ];

  const ACT = {
    issue: 'إصدار كود', issue_trial: 'إصدار تجربة', extend: 'تمديد', delete: 'حذف',
    settings: 'تعديل الأسعار والنصوص', staff_add: 'إضافة موظف', staff_update: 'تعديل موظف',
    staff_remove: 'حذف موظف', replace_key: 'استبدال كود', block_device: 'إيقاف نسخة',
    unblock_device: 'تشغيل نسخة', announce: 'إشعار عام', announce_on: 'تشغيل إشعار',
    announce_off: 'إيقاف إشعار'
  };
  function actLabel(a) {
    if (!a) return '—';
    if (ACT[a]) return ACT[a];
    if (a.indexOf('status:') === 0) return a.endsWith('revoked') ? 'إيقاف ترخيص' : 'تشغيل ترخيص';
    if (a.indexOf('plan:') === 0) return 'تغيير الباقة لـ' + (P.PLAN[a.slice(5)] || a.slice(5));
    return a;
  }

  P.trialSelMsg = function () {
    const n = Object.keys(P.state.trialSel || {}).length;
    const p = $('#trialsel');
    if (p) p.textContent = n ? n + ' محدد' : 'مفيش تحديد';
  };

  P.trialSelectAll = function (on) {
    P.state.trialSel = {};
    if (on) (P.state.trials || []).forEach((t) => { P.state.trialSel[t.key] = 1; });
    P.renderTrials();
  };

  P.trialBulk = async function (action, months, days) {
    const keys = Object.keys(P.state.trialSel || {});
    if (!keys.length) { toast('حدد تجربة الأول', true); return; }
    if (action === 'delete' && !confirm('أحذف ' + keys.length + ' تجربة؟ الحذف بيتسجل في الحجب.')) return;
    const label = { stop: 'اتوقف', start: 'رجع شغال', extend: 'اتمدد', delete: 'اتحذف' }[action] || action;
    const r = await P.act('admin_bulk',
      { p_keys: keys, p_action: action, p_months: months || null, p_days: days || null },
      label + ' ' + keys.length + ' تجربة');
    if (r && r.ok) { P.state.trialSel = {}; P.renderTrials(); }
  };

  P.renderTrials = async function () {
    const box = $('#triallist'), stats = $('#trialstats');
    if (!box) return;
    clear(box);
    if (!P.caps.v4) {
      box.appendChild(el('p', 'muted small', 'قسم التجارب محتاج migration-004-staff-and-pricing.sql.'));
      return;
    }
    const cur = P.renderToken();
    let r;
    try { r = await P.rpc('admin_trials'); }
    catch (e) { box.appendChild(el('p', 'note bad', e.message)); return; }
    if (!cur()) return;
    const all = P.newestFirst((r && r.trials) || [], 'created_at');
    P.state.trials = all;
    const live = all.filter((t) => t.status === 'active' && (t.days_left == null || t.days_left >= 0)).length;
    if (stats) stats.textContent = 'نشطة: ' + live + ' · تجارب: ' + all.length;
    if (!all.length) { box.appendChild(el('p', 'muted small', 'مفيش تجارب لسه.')); P.trialSelMsg(); return; }

    // search by name or by phone, digits only for the number
    const q = (P.state.trialQ || '').trim().toLowerCase();
    const digits = q.replace(/[^0-9]/g, '');
    const rows = q ? all.filter((t) => (t.customer_name || '').toLowerCase().indexOf(q) >= 0 ||
      (digits && String(t.phone || '').replace(/[^0-9]/g, '').indexOf(digits) >= 0)) : all;
    if (!rows.length) {
      box.appendChild(el('p', 'muted small', 'مفيش تجربة بالاسم أو الرقم ده.'));
      P.trialSelMsg();
      return;
    }

    rows.forEach((t) => {
      const card = el('div', 'cust');
      const head = el('div', 'chead');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.className = 'pick';
      cb.checked = !!P.state.trialSel[t.key];
      cb.onchange = function () {
        if (cb.checked) P.state.trialSel[t.key] = 1; else delete P.state.trialSel[t.key];
        P.trialSelMsg();
      };
      head.appendChild(cb);
      head.appendChild(el('span', 'cname' + (t.customer_name ? '' : ' empty'), t.customer_name || 'بدون اسم'));
      const over = t.days_left != null && t.days_left < 0;
      head.appendChild(badge(t.status === 'revoked' ? 'موقوف' : over ? 'منتهي' : 'نشطة',
        t.status === 'revoked' ? 'revoked' : over ? 'expired' : 'active'));
      if (t.readonly) head.appendChild(badge('اطلاع فقط', 'trial'));
      card.appendChild(head);

      const m = el('div', 'cmeta');
      const add = (k, v) => { const s = el('span', null, k + ': '); s.appendChild(el('b', null, v)); m.appendChild(s); };
      add('الموبايل', t.phone || '—');
      add('المدة', P.daysText(t));
      add('بدأت', fmt(t.created_at));
      add('آخر فتح', t.last_seen ? ago(t.last_seen) : 'لسه');
      const kind = uaLabel(t.last_ua);
      const ksp = el('span', null, 'الجهاز: ');
      ksp.appendChild(el('b', 'devua', kind));
      m.appendChild(ksp);
      card.appendChild(m);
      if (kind === 'جهاز مش معروف' && t.last_ua) card.appendChild(el('p', 'muted small', String(t.last_ua).slice(0, 60)));
      card.appendChild(el('div', 'ckey', t.key));

      const acts = el('div', 'cacts');
      const mk = (label, cls, fn) => { const b = el('button', 'btn sm ' + (cls || ''), label); b.type = 'button'; b.onclick = fn; acts.appendChild(b); };
      mk('+ ٧ أيام', '', () => P.act('admin_bulk', { p_keys: [t.key], p_action: 'extend', p_months: null, p_days: 7 }, 'اتمددت ٧ أيام').then(() => P.renderTrials()));
      mk(t.status === 'revoked' ? 'شغّلها' : 'وقّفها', t.status === 'revoked' ? '' : 'danger',
        () => P.act('admin_bulk', { p_keys: [t.key], p_action: t.status === 'revoked' ? 'start' : 'stop', p_months: null, p_days: null },
          t.status === 'revoked' ? 'رجعت شغالة' : 'اتوقفت').then(() => P.renderTrials()));
      mk('تفاصيل', 'gold', () => P.openCustomer(t.key));
      card.appendChild(acts);
      box.appendChild(card);
    });
    P.trialSelMsg();
  };

  /* ================= pricing and welcome texts ================= */
  P.renderPricing = async function () {
    const box = $('#planrows');
    if (!box) return;
    if (!P.caps.v4) {
      clear(box);
      box.appendChild(el('p', 'muted small', 'قسم الأسعار محتاج migration-004-staff-and-pricing.sql.'));
      return;
    }
    let r;
    P.state.pricingRendering = true;
    try { r = await P.rpc('admin_settings_get'); }
    catch (e) { P.state.pricingRendering = false; toast('مش قادر أجيب الإعدادات: ' + e.message, true); return; }
    const d = (r && r.data) || {};
    d.welcome = d.welcome || {};
    d.plans = d.plans || [];
    d.offers = d.offers || [];
    P.state.settings = d;

    $('#wtitle').value = d.welcome.title || '';
    $('#wsub').value = d.welcome.subtitle || '';
    $('#wnote').value = d.welcome.note || '';
    $('#ptdays').value = d.welcome.trial_days != null ? d.welcome.trial_days : 7;
    $('#tronly').checked = d.welcome.trial_readonly !== false;
    $('#wa').value = d.whatsapp || '';
    $('#wsup').value = d.support || '';

    clear(box);
    d.plans.forEach((p, i) => box.appendChild(planRow(p, i)));
    renderOffers();
    renderPreview(d);

    // what the server has, so we can tell a saved value from an edit still in the form
    P.state.pricingBase = priceSnap();
    // edits he typed before switching tabs come back instead of being thrown away
    if (P.state.pricingPending) priceApply(P.state.pricingPending);
    P.state.pricingRendering = false;
    P.priceCheck();

    const when = $('#pricingwhen');
    if (when) {
      when.textContent = r && r.updated_at
        ? 'آخر تعديل: ' + fmtTime(r.updated_at) + (r.updated_by ? ' — ' + r.updated_by : '')
        : 'لسه متعدلش من اللوحة، دي القيم الافتراضية.';
    }
  };

  function planRow(p, i) {
    const row = el('div', 'cust');
    const head = el('div', 'chead');
    head.appendChild(el('span', 'cname', p.label || p.id || ('باقة ' + (i + 1))));
    const on = el('input');
    on.type = 'checkbox';
    on.className = 'pick';
    on.checked = p.active !== false;
    on.onchange = function () { p.active = on.checked; };
    head.appendChild(on);
    head.appendChild(el('span', 'muted small', 'ظاهرة'));
    row.appendChild(head);
    const g = el('div', 'grid2');
    const f1 = el('div');
    f1.appendChild(el('label', null, 'الاسم'));
    const lab = el('input'); lab.type = 'text'; lab.value = p.label || ''; lab.maxLength = 30;
    lab.oninput = function () { p.label = lab.value; };
    f1.appendChild(lab);
    const f2 = el('div');
    f2.appendChild(el('label', null, 'السعر (جنيه)'));
    const pr = el('input'); pr.type = 'number'; pr.min = '0'; pr.step = '1'; pr.inputMode = 'numeric';
    pr.value = p.price != null ? p.price : '';
    pr.oninput = function () { p.price = pr.value === '' ? null : Number(pr.value); };
    f2.appendChild(pr);
    g.appendChild(f1); g.appendChild(f2);
    row.appendChild(g);
    const f3 = el('div');
    f3.appendChild(el('label', null, 'سطر تحت السعر (اختياري)'));
    const nt = el('input'); nt.type = 'text'; nt.maxLength = 80; nt.value = p.note || '';
    nt.oninput = function () { p.note = nt.value; };
    f3.appendChild(nt);
    row.appendChild(f3);
    return row;
  }

  function renderOffers() {
    const box = $('#offerrows');
    if (!box) return;
    clear(box);
    const d = P.state.settings || {};
    d.offers = d.offers || [];
    if (!d.offers.length) { box.appendChild(el('p', 'muted small', 'مفيش عروض. زوّد عرض لو عايز جملة عرض تظهر في التطبيق.')); return; }
    d.offers.forEach((o, i) => {
      const row = el('div', 'cust');
      const head = el('div', 'chead');
      head.appendChild(el('span', 'cname', 'عرض ' + (i + 1)));
      const on = el('input');
      on.type = 'checkbox'; on.className = 'pick'; on.checked = o.active !== false;
      on.onchange = function () { o.active = on.checked; renderPreview(P.state.settings); };
      head.appendChild(on);
      head.appendChild(el('span', 'muted small', 'ظاهر'));
      const del = el('button', 'btn sm danger', 'امسح');
      del.type = 'button';
      del.onclick = function () { d.offers.splice(i, 1); renderOffers(); renderPreview(d); };
      head.appendChild(el('span', 'spacer'));
      head.appendChild(del);
      row.appendChild(head);
      const t = el('input'); t.type = 'text'; t.maxLength = 90; t.value = o.text || '';
      t.oninput = function () { o.text = t.value; };
      row.appendChild(t);
      box.appendChild(row);
    });
    if (P.state.pricingBase) P.priceCheck();
  }

  P.addOffer = function () {
    const d = P.state.settings;
    if (!d) return;
    d.offers = d.offers || [];
    d.offers.push({ text: '', active: true });
    renderOffers();
  };

  /* ---------- unsaved edits on this tab: never lost, never silent ---------- */
  // everything the form holds right now: the texts, the plan rows, the offers
  function priceSnap() {
    const d = P.state.settings || {};
    return {
      t: $('#wtitle').value || '', s: $('#wsub').value || '', n: $('#wnote').value || '',
      days: $('#ptdays').value || '', ro: !!$('#tronly').checked,
      wa: $('#wa').value || '', sup: $('#wsup').value || '',
      plans: JSON.parse(JSON.stringify(d.plans || [])),
      offers: JSON.parse(JSON.stringify(d.offers || []))
    };
  }

  function priceApply(snap) {
    const d = P.state.settings || (P.state.settings = {});
    $('#wtitle').value = snap.t; $('#wsub').value = snap.s; $('#wnote').value = snap.n;
    $('#ptdays').value = snap.days; $('#tronly').checked = snap.ro;
    $('#wa').value = snap.wa; $('#wsup').value = snap.sup;
    d.plans = JSON.parse(JSON.stringify(snap.plans || []));
    d.offers = JSON.parse(JSON.stringify(snap.offers || []));
    const box = $('#planrows');
    if (box) { clear(box); d.plans.forEach((p, i) => box.appendChild(planRow(p, i))); }
    renderOffers();
    renderPreview(d);
  }

  // is there anything typed here that is not saved yet? drives the bottom bar
  P.priceCheck = function () {
    const bar = $('#pricebar'), warn = $('#pricewarn');
    if (!bar) return false;
    // while the tab is being rebuilt from the server, the form and the base are
    // mid-flight: judging dirtiness now would throw his edit away
    if (P.state.pricingRendering) return false;
    const base = P.state.pricingBase;
    if (!base) { bar.hidden = true; if (warn) warn.hidden = true; document.body.classList.remove('pricebar'); return false; }
    const dirty = JSON.stringify(priceSnap()) !== JSON.stringify(base);
    P.state.pricingPending = dirty ? priceSnap() : null;
    bar.hidden = !dirty;
    if (warn) warn.hidden = !dirty;
    document.body.classList.toggle('pricebar', dirty && P.state.view === 'pricing');
    return dirty;
  };

  // back to the last saved values, in one tap, no dialog
  P.priceUndo = function () {
    if (!P.state.pricingBase) return;
    P.state.pricingPending = null;
    priceApply(P.state.pricingBase);
    P.priceCheck();
    toast('رجعنا لآخر حفظ');
  };

  function renderPreview(d) {
    const box = $('#preview');
    if (!box) return;
    clear(box);
    const w = d.welcome || {};
    const card = el('div', 'appprev-in');
    card.appendChild(el('div', 'pvtitle', w.title || 'Smart Auto Doctor'));
    if (w.subtitle) card.appendChild(el('div', 'pvsub', w.subtitle));
    if (w.note) card.appendChild(el('p', 'pvnote', w.note));

    const tb = el('div', 'pvbox');
    tb.appendChild(el('div', 'pvhead', 'جرّب مجاناً'));
    const days = w.trial_days != null ? w.trial_days : 7;
    tb.appendChild(el('p', 'pvsmall', 'الاسم ورقم الموبايل · ' + P.nDays(days) +
      (w.trial_readonly !== false ? ' · اطلاع فقط' : '')));
    card.appendChild(tb);

    const plans = (d.plans || []).filter((p) => p.active !== false);
    if (plans.length) {
      const pb = el('div', 'pvbox');
      pb.appendChild(el('div', 'pvhead', 'الباقات'));
      plans.forEach((p) => {
        const line = el('div', 'pvplan');
        line.appendChild(el('span', null, p.label || p.id || ''));
        line.appendChild(el('b', null, p.price != null ? money(p.price) : '—'));
        pb.appendChild(line);
        if (p.note) pb.appendChild(el('p', 'pvsmall', p.note));
      });
      card.appendChild(pb);
    }

    const offers = (d.offers || []).filter((o) => o.active !== false && (o.text || '').trim());
    offers.forEach((o) => card.appendChild(el('p', 'pvoffer', o.text)));

    const kb = el('div', 'pvbox');
    kb.appendChild(el('div', 'pvhead', 'عندي كود تفعيل'));
    kb.appendChild(el('p', 'pvsmall', 'خانة الكود + اختيار طريقة الدفع'));
    card.appendChild(kb);

    if (d.whatsapp) card.appendChild(el('p', 'pvsmall', 'واتساب: ' + d.whatsapp));
    if (d.support) card.appendChild(el('p', 'pvsmall', d.support));
    box.appendChild(card);
  }

  P.savePricing = async function () {
    const d = P.state.settings;
    if (!d) return;
    d.welcome = d.welcome || {};
    d.welcome.title = ($('#wtitle').value || '').trim();
    d.welcome.subtitle = ($('#wsub').value || '').trim();
    d.welcome.note = ($('#wnote').value || '').trim();
    const days = parseInt($('#ptdays').value, 10);
    d.welcome.trial_days = (days >= 1 && days <= 90) ? days : 7;
    d.welcome.trial_readonly = $('#tronly').checked;
    d.whatsapp = ($('#wa').value || '').trim();
    d.support = ($('#wsup').value || '').trim();

    const btn = $('#pricingbtn'), pbtn = $('#priceapply');
    if (btn) btn.disabled = true;
    if (pbtn) pbtn.disabled = true;
    try {
      await P.rpc('admin_save_settings', { p_data: d });
      toast('اتحفظ واتطبق على التطبيق');
      P.state.pricingPending = null;
      P.state.pricingBase = null;
      P.renderPricing();
    } catch (e) { toast('فشل: ' + e.message, true); }
    finally { if (btn) btn.disabled = false; if (pbtn) pbtn.disabled = false; }
  };

  /* ================= staff ================= */
  P.renderStaff = async function () {
    const box = $('#stafflist'), msg = $('#staffmsg');
    if (!box) return;
    clear(box);
    if (!P.caps.v4) {
      box.appendChild(el('p', 'muted small', 'قسم الموظفين محتاج migration-004-staff-and-pricing.sql.'));
      return;
    }
    let r;
    try { r = await P.rpc('admin_staff_list'); }
    catch (e) { box.appendChild(el('p', 'note bad', e.message)); return; }
    // newest first, and the owner's own row stays at the top
    const rows = P.newestFirst((r && r.staff) || [], 'created_at')
      .sort((a, b) => (b.owner ? 1 : 0) - (a.owner ? 1 : 0));
    if (msg) msg.textContent = rows.length + ' حساب';
    rows.forEach((s) => {
      const card = el('div', 'cust');
      const head = el('div', 'chead');
      head.appendChild(el('span', 'cname', s.name || s.email));
      head.appendChild(badge(s.owner ? 'المالك' : (s.status === 'active' ? 'نشط' : 'موقوف'),
        s.owner ? 'plan-lifetime' : (s.status === 'active' ? 'active' : 'revoked')));
      if (!s.owner && s.auth_ready === false) head.appendChild(badge('لسه مفيش حساب', 'expired'));
      card.appendChild(head);
      card.appendChild(el('div', 'ckey', s.email));

      const m = el('div', 'cmeta');
      const add = (k, v) => { const s2 = el('span', null, k + ': '); s2.appendChild(el('b', null, v)); m.appendChild(s2); };
      add('أكواد أصدرها', String(s.issued || 0));
      add('إجراءات', String(s.actions || 0));
      add('آخر إجراء', s.last_at ? ago(s.last_at) : '—');
      card.appendChild(m);

      if (!s.owner) {
        const chips = el('div', 'chips');
        const have = s.perms || {};
        PERM_LIST.forEach(([k, label]) => {
          const b = el('span', 'chip' + (have[k] === true ? ' on' : ''), label);
          chips.appendChild(b);
        });
        card.appendChild(chips);
      }

      const acts = el('div', 'cacts');
      if (!s.owner) {
        const ed = el('button', 'btn sm gold', 'تعديل الصلاحيات');
        ed.type = 'button';
        const holder = el('div');
        holder.hidden = true;
        ed.onclick = function () {
          holder.hidden = !holder.hidden;
          if (!holder.hidden && !holder.firstChild) holder.appendChild(permsEditor(s));
        };
        acts.appendChild(ed);
        const st = el('button', 'btn sm ' + (s.status === 'active' ? 'danger' : ''), s.status === 'active' ? 'وقفه' : 'شغّله');
        st.type = 'button';
        st.onclick = () => P.act('admin_staff_update',
          { p_email: s.email, p_status: s.status === 'active' ? 'suspended' : 'active', p_name: null, p_perms: null, p_note: null },
          s.status === 'active' ? 'الموظف اتوقف' : 'الموظف رجع شغال').then(() => P.renderStaff());
        acts.appendChild(st);
        const rm = el('button', 'btn sm danger', 'احذفه');
        rm.type = 'button';
        rm.onclick = function () {
          if (!confirm('أحذف ' + (s.name || s.email) + ' من اللوحة؟ حسابه في Supabase بيفضل موجود.')) return;
          P.act('admin_staff_remove', { p_email: s.email }, 'اتحذف').then(() => P.renderStaff());
        };
        acts.appendChild(rm);
        card.appendChild(acts);
        card.appendChild(holder);
      }
      box.appendChild(card);
    });
    P.renderStaffLog();
  };

  function permsEditor(s) {
    const wrap = el('div', 'permrow');
    const state = Object.assign({}, s.perms || {});
    const row = el('div', 'chips');
    PERM_LIST.forEach(([k, label]) => {
      const b = el('button', 'chip' + (state[k] === true ? ' on' : ''), label);
      b.type = 'button';
      b.onclick = function () {
        state[k] = state[k] !== true;
        b.classList.toggle('on', state[k] === true);
      };
      row.appendChild(b);
    });
    wrap.appendChild(row);
    const save = el('button', 'btn sm gold', 'حفظ الصلاحيات');
    save.type = 'button';
    save.onclick = () => P.act('admin_staff_update', { p_email: s.email, p_perms: state }, 'اتحفظت الصلاحيات')
      .then(() => P.renderStaff());
    wrap.appendChild(save);
    return wrap;
  }

  P.addStaff = async function () {
    const name = ($('#sname').value || '').trim();
    const email = ($('#semail').value || '').trim();
    if (!name) { toast('اكتب اسم الموظف', true); return; }
    if (!email) { toast('اكتب إيميل الموظف', true); return; }
    const perms = {};
    $$('#sperms .chip.on').forEach((c) => { perms[c.dataset.perm] = true; });
    const btn = $('#staffbtn');
    if (btn) btn.disabled = true;
    try {
      const r = await P.rpc('admin_staff_add', { p_email: email, p_name: name, p_perms: perms, p_note: null });
      if (r && r.ok) {
        toast(r.auth_ready === false
          ? 'اتضاف. فاضل تعمله حساب في Authentication ← Users بنفس الإيميل عشان يدخل.'
          : 'اتضاف ويقدر يدخل بحسابه.');
        $('#sname').value = ''; $('#semail').value = '';
        $$('#sperms .chip').forEach((c) => c.classList.remove('on'));
        P.renderStaff();
      } else toast('مش نافع', true);
    } catch (e) { toast('فشل: ' + e.message, true); }
    finally { if (btn) btn.disabled = false; }
  };

  P.renderStaffLog = async function () {
    const feed = $('#stafflog');
    if (!feed) return;
    clear(feed);
    if (!P.caps.v4) return;
    let rows;
    try { rows = await P.rpc('admin_log_recent', { p_limit: 200, p_actor: P.state.staffQ || null }); }
    catch (e) { feed.appendChild(el('p', 'note bad', e.message)); return; }
    rows = P.newestFirst(rows, 'ts');
    if (!rows || !rows.length) { feed.appendChild(el('p', 'muted small', 'مفيش إجراءات مسجلة.')); return; }
    rows.forEach((g) => {
      const line = el('div', 'evrow');
      const top = el('div', 'evtop');
      top.appendChild(el('span', 'evwho', g.staff_name || g.actor || '—'));
      top.appendChild(el('span', 'evkind', actLabel(g.action) + (g.key ? ' — ' + g.key : '')));
      top.appendChild(el('span', 'spacer'));
      top.appendChild(el('span', 'evwhen nowrap', fmtTime(g.ts)));
      line.appendChild(top);
      feed.appendChild(line);
    });
  };

  /* ================= blocked ================= */
  P.renderBlocked = async function () {
    const box = $('#blockedlist'), msg = $('#blockedmsg');
    if (!box) return;
    clear(box);
    if (!P.caps.v4) {
      box.appendChild(el('p', 'muted small', 'سجل الحجب محتاج migration-004-staff-and-pricing.sql.'));
      return;
    }
    const cur = P.renderToken();
    let r;
    try { r = await P.rpc('admin_blocked'); }
    catch (e) { if (cur()) { clear(box); box.appendChild(el('p', 'note bad', e.message)); } return; }
    if (!cur()) return;
    const all = (r && r.rows) || [];
    const f = P.state.blockedFilter || '';
    // the rows he cleared: findable, so they can be put back
    if (f === 'cleared') {
      let c;
      try { c = await P.rpc('admin_blocked_cleared'); }
      catch (e) { clear(box); box.appendChild(el('p', 'note bad', e.message)); return; }
      if (!cur()) return;
      const gone = P.newestFirst((c && c.rows) || [], 'dismissed_at');
      if (msg) msg.textContent = gone.length + ' صف شلته';
      if (!gone.length) { box.appendChild(el('p', 'muted small', 'مفيش صفوف شلتها. اللي بتمسحه من «الكل» بيظهر هنا.')); return; }
      gone.forEach((x) => {
        const kind = x.kind === 'license' ? ['ترخيص موقوف', 'revoked']
          : x.kind === 'device' ? ['نسخة موقوفة', 'revoked'] : ['محذوف', 'plan-custom'];
        const card = el('div', 'cust');
        const head = el('div', 'chead');
        head.appendChild(el('span', 'cname', x.customer_name || 'بدون اسم'));
        head.appendChild(badge(kind[0], kind[1]));
        card.appendChild(head);
        const m = el('div', 'cmeta');
        const add = (k, v) => {
          const sp = el('span', null, k + ': ');
          if (v && v.nodeType) sp.appendChild(v);
          else sp.appendChild(el('b', null, v == null || v === '' ? '—' : String(v)));
          m.appendChild(sp);
        };
        add('اتشال', P.timeNode(x.dismissed_at));
        add('اللي شاله', x.dismissed_by || '—');
        if (x.device) add('الجهاز', String(x.device).slice(0, 14) + '…');
        card.appendChild(m);
        card.appendChild(el('div', 'ckey', x.key));
        const acts = el('div', 'cacts');
        const back = el('button', 'btn sm', 'رجّع للحجب');
        back.type = 'button';
        back.onclick = () => P.act('admin_blocked_restore',
          { p_kind: x.kind, p_key: x.key, p_device: x.device || null }, 'رجع للحجب')
          .then(() => P.renderBlocked());
        acts.appendChild(back);
        card.appendChild(acts);
        box.appendChild(card);
      });
      return;
    }
    const rows = P.newestFirst(f ? all.filter((x) => x.kind === f) : all, 'ts');
    if (msg) msg.textContent = all.length + ' حالة';
    if (!rows.length) { box.appendChild(el('p', 'muted small', 'مفيش حجب مسجل.')); return; }
    rows.forEach((x) => {
      const kind = x.kind === 'license' ? ['ترخيص موقوف', 'revoked']
        : x.kind === 'device' ? ['نسخة موقوفة', 'revoked'] : ['محذوف', 'plan-custom'];
      const card = el('div', 'cust');
      const head = el('div', 'chead');
      head.appendChild(el('span', 'cname', x.customer_name || 'بدون اسم'));
      head.appendChild(badge(kind[0], kind[1]));
      card.appendChild(head);
      const m = el('div', 'cmeta');
      const add = (k, v) => {
        const s = el('span', null, k + ': ');
        if (v && v.nodeType) s.appendChild(v); else s.appendChild(el('b', null, String(v)));
        m.appendChild(s);
      };
      // the DB stores «مسح من اللوحة» as the default reason; the panel says «محذوف» everywhere else
      add('السبب', x.kind === 'deleted' && (!x.reason || x.reason === 'مسح من اللوحة')
        ? 'محذوف من اللوحة' : (x.reason || '—'));
      add('التاريخ', P.timeNode(x.ts));
      add('اللي عملها', x.actor || '—');
      if (x.device) add('الجهاز', String(x.device).slice(0, 14) + '…');
      card.appendChild(m);
      if (x.kind !== 'deleted') card.appendChild(el('div', 'ckey', x.key));
      const acts = el('div', 'cacts');
      if (x.kind !== 'deleted') {
        const b = el('button', 'btn sm', 'رجّعه');
        b.type = 'button';
        b.onclick = () => P.act('admin_bulk',
          { p_keys: [x.key], p_action: 'start', p_months: null, p_days: null }, 'رجع شغال')
          .then(() => P.renderBlocked());
        acts.appendChild(b);
      }
      // clearing a row from this view, the owner only, and it cannot be undone
      if (P.who && P.who.owner) {
        const del = el('button', 'btn sm danger', 'امسح');
        del.type = 'button';
        del.onclick = function () {
          if (!confirm('أشيل الصف ده من الحجب؟ تقدر ترجّعه من «اللي شيلته» أو من «تراجع» اللي هيظهر.')) return;
          P.actUndo('admin_blocked_dismiss',
            { p_kind: x.kind, p_key: x.key, p_device: x.device || null }, 'اتشال من الحجب',
            'admin_blocked_restore', { p_kind: x.kind, p_key: x.key, p_device: x.device || null },
            'رجع للحجب');
        };
        acts.appendChild(del);
      }
      if (acts.children.length) card.appendChild(acts);
      box.appendChild(card);
    });
  };

  /* ================= inside the app: activity, screens, usage (migration-013) ================= */

  // the one line that tells him what to run, with a page that copies it for him
  function needTrack() {
    const p = el('p', 'muted small');
    p.appendChild(document.createTextNode('التتبع جوه التطبيق محتاج تشغيل migration-013 مرة واحدة في Supabase. '));
    const a = el('a', 'gold', 'افتح صفحة التشغيل');
    a.href = 'migrate-013.html';
    a.style.color = 'var(--gold)';
    p.appendChild(a);
    if (P.caps.v5err) p.appendChild(el('span', 'muted small', ' · اللي رجع من السيرفر: ' + P.caps.v5err));
    return p;
  }
  // is the tracking migration in place? asked every time and never cached: an
  // answer cached at page load kept telling him to run a migration that is in
  async function v5ok() {
    P.caps.v5err = '';
    try { await P.rpc('admin_app_summary'); return true; }
    catch (e) {
      P.caps.v5err = e.message || '';
      // an error raised inside the function is not a missing migration: let the
      // real call below show what the server actually said
      return !P.isMissingFn(e);
    }
  }
  P.hasTrack = v5ok;

  const SCR_AR = {
    home: 'الرئيسية', more: 'كل الأدوات', connect: 'الاتصال', diagnose: 'ماسح الأعطال',
    live: 'البيانات الحية', start: 'التفعيل', license: 'الترخيص', report: 'تقرير الفحص',
    workshoprep: 'تقرير الورشة', lamps: 'كل اللمبات', backup: 'النسخ الاحتياطي', battery: 'اختبار البطارية',
    carnet: 'دفتر العربية', carreport: 'تقرير العربية', dash: 'الداشبورد', discover: 'أكواد الأعطال',
    drive: 'وضع القيادة', emergency: 'الطوارئ', emit: 'تقرير الانبعاثات', ev: 'قسم الكهربا',
    maint: 'الصيانة', trips: 'الرحلات', guide: 'فحص إرشادي', handover: 'تصوير قبل التسليم',
    o2: 'الأكسجين والكاتاليزر', odo: 'فحص العداد', quick: 'الفحص السريع', repair: 'قبل وبعد الإصلاح',
    reset: 'فصل البطارية', symptom: 'الأعراض', vib: 'الاهتزاز', ecu: 'فحص الكمبيوتر',
    ready: 'جاهزية الفحوصات', freeze: 'إطار التجميد', prebuy: 'فحص قبل الشراء', workshop: 'تقرير الورشة',
    wshop: 'وضع الورشة', about: 'الإعدادات والمساعدة', car: 'خريطة أجزاء السيارة', records: 'السجلات',
    compat: 'التوافق', askmech: 'اسأل الميكانيكي', scancar: 'مسح العربية', carview: 'عرض العربية',
    repairsheet: 'ورقة الإصلاح', readings: 'القراءات', ask: 'اسأل الميكانيكي', voice: 'الصوت',
    settings: 'الإعدادات', help: 'المساعدة', privacy: 'سياسة الخصوصية'
  };
  const ACT_AR = {
    connect_ok: 'اتصل بعربية', connect_fail: 'فشل الاتصال', scan_done: 'خلص مسح الأعطال',
    report_print: 'طبع تقرير', report_share: 'شارك تقرير', backup_done: 'رفع نسخة احتياطية',
    backup_restore: 'استعاد نسخة احتياطية', ask_mech: 'سأل الميكانيكي', voice_use: 'استخدم الصوت',
    car_added: 'ضاف عربية', adapter_suggest: 'اقترح وصلة', lang: 'غيّر اللغة', theme: 'غيّر الوضع',
    clear_codes: 'مسح الأكواد', drive_start: 'بدأ وضع القيادة', trip_saved: 'حفظ رحلة',
    export_csv: 'صدّر CSV', print_sheet: 'طبع ورقة', install: 'ثبّت التطبيق'
  };
  const FEAT_AR = { scan: 'مسح الأعطال', report: 'التقارير', ai: 'أسئلة الميكانيكي', voice: 'الصوت',
    backup: 'النسخ الاحتياطي', export: 'التصدير', drive: 'وضع القيادة' };
  const FEATURES = ['scan', 'report', 'ai', 'voice', 'backup', 'export'];

  const scrText = (s) => SCR_AR[s] || s || '—';
  const actText = (a) => ACT_AR[a] || a || '—';
  const featText = (f) => FEAT_AR[f] || f || '—';

  // "باقي ٣ أيام" reads better than a date when the date is close
  function when(ts) { return ts ? ago(ts) : '—'; }

  // one line for one event inside the app
  function appRow(e) {
    const row = el('div', 'evrow');
    const top = el('div', 'evtop');
    top.appendChild(el('span', 'evwho', e.customer_name || e.key || '—'));
    let what = '';
    if (e.kind === 'open') what = 'فتح التطبيق';
    else if (e.kind === 'screen') what = 'دخل شاشة ' + scrText(e.screen);
    else if (e.kind === 'action') what = actText(e.action) + (e.detail && e.detail.n ? ' (' + e.detail.n + ')' : '');
    else if (e.kind === 'usage') what = 'استخدم ' + featText(e.detail && e.detail.feature);
    else if (e.kind === 'error') what = 'خطأ: ' + actText(e.action);
    else what = e.kind;
    const cls = e.kind === 'error' ? 'evkind bad' : 'evkind';
    top.appendChild(el('span', cls, what));
    top.appendChild(el('span', 'spacer'));
    top.appendChild(el('span', 'evwhen nowrap', fmtTime(e.ts)));
    row.appendChild(top);
    const bits = [];
    if (e.key) bits.push(e.key);
    if (e.device) bits.push('جهاز ' + String(e.device).slice(0, 10) + '…');
    if (e.app_build) bits.push('نسخة ' + e.app_build);
    if (e.platform) bits.push(e.platform);
    if (bits.length) row.appendChild(el('div', 'evmeta', bits.join(' · ')));
    return row;
  }

  function tiles(list) {
    const box = el('div', 'stats');
    list.forEach(([v, k]) => {
      const d = el('div', 'stat');
      d.appendChild(el('b', null, String(v)));
      d.appendChild(el('span', null, k));
      box.appendChild(d);
    });
    return box;
  }

  // small bar chart of the last N days, no library
  function dayBars(series, days) {
    const box = el('div', 'daybars');
    const map = {};
    (series || []).forEach((d) => { map[String(d.day).slice(0, 10)] = d; });
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const dt = new Date(Date.now() - i * 86400000);
      const key = dt.toISOString().slice(0, 10);
      const row = map[key] || null;
      out.push({ key, sessions: row ? Number(row.sessions) : 0, minutes: row ? Number(row.minutes) : 0 });
    }
    const max = Math.max(1, ...out.map((o) => o.sessions));
    out.forEach((o) => {
      const b = el('div', 'daybar');
      const fillEl = el('i');
      fillEl.style.height = Math.round((o.sessions / max) * 100) + '%';
      b.appendChild(fillEl);
      b.title = o.key + ' · ' + o.sessions + ' جلسة · ' + o.minutes + ' دقيقة';
      box.appendChild(b);
    });
    return box;
  }

  /* ---------- the tracking block inside the customer sheet ---------- */
  async function fillTrackBlock(box, l) {
    const head = el('div', 'row between wrap');
    head.appendChild(el('h3', null, 'استخدام التطبيق'));
    const open = el('button', 'btn sm gold', 'تتبع كامل');
    open.type = 'button';
    open.onclick = function () { P.openTrack(l.key); };
    head.appendChild(open);
    box.appendChild(head);

    if (!(await v5ok())) {
      box.appendChild(needTrack());
      return;
    }
    let t;
    try { t = await P.rpc('admin_user_track', { p_key: l.key, p_days: 30 }); }
    catch (e) { box.appendChild(el('p', 'note bad', e.message)); return; }
    if (!t || t.ok === false) { box.appendChild(el('p', 'muted small', 'مفيش بيانات تتبع للكود ده.')); return; }
    const s = t.summary || {};
    if (!s.first_seen) {
      box.appendChild(el('p', 'muted small', 'لسه ما فتحش النسخة اللي فيها التتبع. أول ما يفتح التطبيق هتظهر هنا كل حركة.'));
      return;
    }
    box.appendChild(tiles([
      [s.opens != null ? s.opens : 0, 'فتحة في ٣٠ يوم'],
      [s.opens_today != null ? s.opens_today : 0, 'فتحة النهاردة'],
      [s.minutes != null ? s.minutes : 0, 'دقيقة استخدام'],
      [when(s.last_seen), 'آخر مرة فتح']
    ]));
    box.appendChild(dayBars(t.days_series, 14));

    const scr = (t.screens || []).slice(0, 6);
    if (scr.length) {
      box.appendChild(el('h4', null, 'أكتر شاشات دخلها'));
      const chips = el('div', 'chips');
      scr.forEach((x) => chips.appendChild(el('span', 'chip', scrText(x.screen) + ' · ' + x.n)));
      box.appendChild(chips);
    }
    const acts = (t.actions || []).slice(0, 6);
    if (acts.length) {
      box.appendChild(el('h4', null, 'أكتر حاجة عملها'));
      const chips2 = el('div', 'chips');
      acts.forEach((x) => chips2.appendChild(el('span', 'chip', actText(x.action) + ' · ' + x.n)));
      box.appendChild(chips2);
    }
    if ((t.errors || []).length) {
      box.appendChild(el('h4', null, 'أخطاء واجهها'));
      const chips3 = el('div', 'chips');
      t.errors.slice(0, 5).forEach((x) => chips3.appendChild(el('span', 'chip bad', actText(x.action) + ' · ' + x.n)));
      box.appendChild(chips3);
    }

    // today's counters, and the cap right next to the number
    box.appendChild(el('h4', null, 'استخدام النهاردة والحد'));
    const lim = {};
    (t.limits || []).forEach((x) => { lim[x.feature] = x.max_per_day; });
    const used = {};
    (t.usage_today || []).forEach((x) => { used[x.feature] = x.used; });
    const feats = FEATURES.filter((f) => used[f] != null || lim[f] != null);
    if (!feats.length) {
      box.appendChild(el('p', 'muted small', 'مفيش ميزة مستخدمة النهاردة، ومفيش حد متسجل.'));
    }
    feats.forEach((f) => {
      const row = el('div', 'userow');
      row.appendChild(el('span', 'uname', featText(f)));
      row.appendChild(el('span', 'uval', (used[f] || 0) + (lim[f] != null ? ' من ' + (lim[f] < 0 ? '∞' : lim[f]) : '')));
      const inp = el('input');
      inp.type = 'number'; inp.min = '-1'; inp.max = '9999'; inp.inputMode = 'numeric';
      inp.value = String(lim[f] != null ? lim[f] : -1);
      inp.setAttribute('aria-label', 'الحد اليومي لـ ' + featText(f));
      row.appendChild(inp);
      const save = el('button', 'btn sm', 'حفظ');
      save.type = 'button';
      save.onclick = function () {
        const n = parseInt(inp.value, 10);
        P.act('admin_usage_set', { p_scope: 'key', p_ref: l.key, p_feature: f, p_max: isNaN(n) ? -1 : n },
          'حد ' + featText(f) + ' بقى ' + (n < 0 ? 'بلا حد' : n)).then(() => { if ($('#sheet') && !$('#sheet').hidden) P.openCustomer(l.key); });
      };
      row.appendChild(save);
      box.appendChild(row);
    });
    box.appendChild(el('p', 'muted small', 'الحد اليومي لكل ميزة لهذا العميل. -1 يعني بلا حد. الحد بيتطبق في التطبيق نفسه من النسخة الجديدة.'));
  }

  /* ---------- the full tracking sheet for one customer ---------- */
  P.openTrack = async function (key) {
    const sheet = $('#sheet');
    sheet.hidden = false;
    $('#shtitle').textContent = 'تتبع';
    $('#shkey').textContent = key;
    const body = clear($('#shbody'));
    if (!(await v5ok())) {
      $('#shbody').appendChild(needTrack());
      return;
    }
    let t;
    try { t = await P.rpc('admin_user_track', { p_key: key, p_days: 30 }); }
    catch (e) { body.appendChild(el('p', 'note bad', e.message)); return; }
    if (!t || t.ok === false) { body.appendChild(el('p', 'note bad', 'الكود مش موجود.')); return; }
    const s = t.summary || {};
    $('#shtitle').textContent = 'تتبع ' + (s.customer_name || '');
    if (!s.first_seen) {
      body.appendChild(el('p', 'muted small', 'لسه ما فتحش النسخة اللي فيها التتبع.'));
      return;
    }

    body.appendChild(tiles([
      [s.opens || 0, 'فتحة'], [s.sessions || 0, 'جلسة'], [s.minutes || 0, 'دقيقة'], [s.events || 0, 'حدث']
    ]));
    body.appendChild(el('p', 'muted small', 'آخر ' + (t.days || 30) + ' يوم · آخر مرة فتح ' + when(s.last_seen) +
      (s.build ? ' · نسخة ' + s.build : '') + (s.platform ? ' · ' + s.platform : '')));

    body.appendChild(el('h3', null, 'كل يوم'));
    body.appendChild(dayBars(t.days_series, 30));

    body.appendChild(el('h3', null, 'الشاشات'));
    const scr = t.screens || [];
    if (!scr.length) body.appendChild(el('p', 'muted small', 'مفيش.'));
    scr.forEach((x) => {
      const row = el('div', 'userow');
      row.appendChild(el('span', 'uname', scrText(x.screen)));
      row.appendChild(el('span', 'uval', x.n + ' مرة'));
      row.appendChild(el('span', 'muted small', when(x.last_at)));
      body.appendChild(row);
    });

    body.appendChild(el('h3', null, 'الأفعال'));
    const acts = t.actions || [];
    if (!acts.length) body.appendChild(el('p', 'muted small', 'مفيش.'));
    acts.forEach((x) => {
      const row = el('div', 'userow');
      row.appendChild(el('span', 'uname', actText(x.action)));
      row.appendChild(el('span', 'uval', x.n + ' مرة'));
      row.appendChild(el('span', 'muted small', when(x.last_at)));
      body.appendChild(row);
    });

    if ((t.errors || []).length) {
      body.appendChild(el('h3', null, 'أخطاء'));
      t.errors.forEach((x) => {
        const row = el('div', 'userow');
        row.appendChild(el('span', 'uname', actText(x.action)));
        row.appendChild(el('span', 'uval', x.n + ' مرة'));
        row.appendChild(el('span', 'muted small', when(x.last_at)));
        body.appendChild(row);
      });
    }

    body.appendChild(el('h3', null, 'الجلسات'));
    const ses = (t.sessions || []).slice(0, 20);
    if (!ses.length) body.appendChild(el('p', 'muted small', 'مفيش.'));
    ses.forEach((x) => {
      const row = el('div', 'userow');
      row.appendChild(el('span', 'uname', fmtTime(x.started_at)));
      row.appendChild(el('span', 'uval', (x.minutes || 0) + ' دقيقة · ' + (x.screens || 0) + ' شاشة'));
      row.appendChild(el('span', 'muted small', 'جهاز ' + String(x.device || '').slice(0, 8) + '…'));
      body.appendChild(row);
    });

    body.appendChild(el('h3', null, 'آخر الأحداث'));
    const feed = el('div', 'feed');
    (t.events || []).slice(0, 200).forEach((e) => feed.appendChild(appRow(e)));
    if (!(t.events || []).length) feed.appendChild(el('p', 'muted small', 'مفيش أحداث.'));
    body.appendChild(feed);
  };

  /* ---------- the activity tab ---------- */
  P.renderActivity = async function () {
    const root = $('#actroot');
    if (!root) return;
    clear(root);
    const cur = P.renderToken();
    const st = (P.state.act = P.state.act || { src: 'app', kind: '', q: '' });
    const v5 = await v5ok();
    if (!cur()) return;

    /* summary */
    const sum = el('section', 'card');
    const head = el('div', 'row between wrap');
    head.appendChild(el('h2', null, 'النشاط'));
    if (v5) {
      try {
        const s = await P.rpc('admin_app_summary');
        if (!cur()) return;
        if (s && s.ok !== false) {
          sum.appendChild(tiles([
            [s.online_15m || 0, 'داخل التطبيق دلوقتي'],
            [s.active_today || 0, 'فتحوا النهاردة'],
            [s.opens_7d || 0, 'فتحة آخر ٧ أيام'],
            [s.minutes_7d || 0, 'دقيقة آخر ٧ أيام']
          ]));
          if ((s.top_screens || []).length) {
            sum.appendChild(el('h4', null, 'أكتر شاشات بيتفتحو (٧ أيام)'));
            const chips = el('div', 'chips');
            s.top_screens.slice(0, 8).forEach((x) => chips.appendChild(el('span', 'chip', scrText(x.screen) + ' · ' + x.n + ' من ' + x.users + ' مستخدم')));
            sum.appendChild(chips);
          }
          if ((s.errors || []).length) {
            sum.appendChild(el('h4', null, 'أخطاء بتتكرر'));
            const chips2 = el('div', 'chips');
            s.errors.slice(0, 6).forEach((x) => chips2.appendChild(el('span', 'chip bad', actText(x.action) + ' · ' + x.n)));
            sum.appendChild(chips2);
          }
        }
      } catch (e) { sum.appendChild(el('p', 'muted small', 'الملخص مش متاح: ' + e.message)); }
    } else {
      sum.appendChild(needTrack());
    }
    root.appendChild(sum);

    /* feed */
    const card = el('section', 'card');
    const fh = el('div', 'row between wrap');
    fh.appendChild(el('h2', null, 'آخر الأحداث'));
    const q = el('input');
    q.type = 'search'; q.placeholder = 'فلتر باسم أو كود أو شاشة';
    q.value = st.q || '';
    q.setAttribute('aria-label', 'فلتر النشاط');
    let qt = null;
    q.oninput = function () { clearTimeout(qt); qt = setTimeout(() => { st.q = q.value.trim(); P.renderActivity(); }, 250); };
    fh.appendChild(q);
    card.appendChild(fh);

    const segs = el('div', 'chips');
    [['app', 'داخل التطبيق'], ['lic', 'التراخيص']].forEach(([k, lbl]) => {
      const b = el('button', 'chip' + (st.src === k ? ' on' : ''), lbl);
      b.type = 'button';
      b.onclick = function () { st.src = k; P.renderActivity(); };
      segs.appendChild(b);
    });
    card.appendChild(segs);

    const feed = el('div', 'feed');
    if (st.src === 'app') {
      if (!v5) { feed.appendChild(needTrack()); }
      else {
        const kinds = el('div', 'chips');
        [['', 'الكل'], ['open', 'فتح'], ['screen', 'شاشات'], ['action', 'أفعال'], ['usage', 'استخدام'], ['error', 'أخطاء']]
          .forEach(([k, lbl]) => {
            const b = el('button', 'chip' + (st.kind === k ? ' on' : ''), lbl);
            b.type = 'button';
            b.onclick = function () { st.kind = k; P.renderActivity(); };
            kinds.appendChild(b);
          });
        card.appendChild(kinds);
        let evs = [];
        try { evs = await P.rpc('admin_app_activity', { p_limit: 300, p_kind: st.kind || null, p_key: null, p_q: st.q || null }); }
        catch (e) { feed.appendChild(el('p', 'note bad', e.message)); }
        if (!cur()) return;
        const rows = P.newestFirst(evs || [], 'ts');
        if (!rows.length) feed.appendChild(el('p', 'muted small', 'مفيش نشاط مطابق.'));
        rows.forEach((e) => feed.appendChild(appRow(e)));
      }
    } else {
      if (!P.caps.v3) { feed.appendChild(el('p', 'muted small', 'سجل التراخيص محتاج migration-003-insight.sql.')); }
      else {
        const kinds = el('div', 'chips');
        [['', 'الكل'], ['activate', 'تفعيل'], ['check', 'فحص'], ['denied', 'رفض'], ['notice', 'إشعار'], ['admin', 'إجراءات الأدمن']]
          .forEach(([k, lbl]) => {
            const b = el('button', 'chip' + (st.lkind === k ? ' on' : ''), lbl);
            b.type = 'button';
            b.onclick = function () { st.lkind = k; P.renderActivity(); };
            kinds.appendChild(b);
          });
        card.appendChild(kinds);
        let evs = [];
        try { evs = await P.rpc('admin_activity', { p_limit: 300, p_kind: st.lkind || null, p_key: null }); }
        catch (e) { feed.appendChild(el('p', 'note bad', e.message)); }
        if (!cur()) return;
        const qq = (st.q || '').toLowerCase();
        const rows = P.newestFirst((evs || []).filter((e) => !qq ||
          (e.key || '').toLowerCase().indexOf(qq) >= 0 ||
          (e.customer_name || '').toLowerCase().indexOf(qq) >= 0 ||
          (e.device || '').toLowerCase().indexOf(qq) >= 0), 'ts');
        if (!rows.length) feed.appendChild(el('p', 'muted small', 'مفيش نشاط مطابق.'));
        rows.forEach((e) => feed.appendChild(evRow(e)));
      }
    }
    card.appendChild(feed);
    root.appendChild(card);

    /* usage limits */
    if (v5) {
      const lc = el('section', 'card');
      lc.appendChild(el('h2', null, 'حد الاستخدام'));
      lc.appendChild(el('p', 'muted small', 'حد يومي لكل ميزة، لكل مستوى أو لكود واحد. اللي مش متسجل = بلا حد.'));
      let lim;
      try { lim = await P.rpc('admin_usage_limits'); } catch (e) { lim = null; }
      if (!cur()) return;
      if (lim && lim.ok !== false) {
        const box = el('div');
        const tiers = lim.tiers || [];
        const rows = el('div', 'list');
        if (!tiers.length) rows.appendChild(el('p', 'muted small', 'مفيش حدود على المستويات.'));
        tiers.forEach((x) => {
          const row = el('div', 'userow');
          row.appendChild(el('span', 'uname', (P.TIER[x.ref] || x.ref) + ' · ' + featText(x.feature)));
          row.appendChild(el('span', 'uval', x.max_per_day < 0 ? 'بلا حد' : x.max_per_day + ' / يوم'));
          const del2 = el('button', 'btn sm ghost', 'شيل');
          del2.type = 'button';
          del2.onclick = () => P.act('admin_usage_set', { p_scope: 'tier', p_ref: x.ref, p_feature: x.feature, p_max: -1 }, 'الحد اتشال').then(() => P.renderActivity());
          row.appendChild(del2);
          rows.appendChild(row);
        });
        box.appendChild(rows);
        const keys2 = lim.keys || [];
        if (keys2.length) {
          box.appendChild(el('h4', null, 'حدود على أكواد معينة'));
          keys2.forEach((x) => {
            const row = el('div', 'userow');
            row.appendChild(el('span', 'uname', (x.customer_name || x.ref) + ' · ' + featText(x.feature)));
            row.appendChild(el('span', 'uval', x.max_per_day < 0 ? 'بلا حد' : x.max_per_day + ' / يوم'));
            const del3 = el('button', 'btn sm ghost', 'شيل');
            del3.type = 'button';
            del3.onclick = () => P.act('admin_usage_set', { p_scope: 'key', p_ref: x.ref, p_feature: x.feature, p_max: -1 }, 'الحد اتشال').then(() => P.renderActivity());
            row.appendChild(del3);
            box.appendChild(row);
          });
        }
        lc.appendChild(box);

        /* add a tier limit */
        const add = el('div', 'withbtn');
        const selT = el('select');
        [['basic', 'أساسية'], ['pro', 'احترافية'], ['advanced', 'متقدمة']].forEach(([v, t]) => {
          const o = el('option', null, t); o.value = v; selT.appendChild(o);
        });
        const selF = el('select');
        FEATURES.forEach((f) => { const o = el('option', null, featText(f)); o.value = f; selF.appendChild(o); });
        const num = el('input');
        num.type = 'number'; num.min = '0'; num.max = '9999'; num.value = '20'; num.inputMode = 'numeric';
        num.setAttribute('aria-label', 'الحد اليومي');
        const save = el('button', 'btn sm gold', 'حدّد');
        save.type = 'button';
        save.onclick = function () {
          const n = parseInt(num.value, 10);
          if (isNaN(n) || n < 0) { toast('اكتب رقم', true); return; }
          P.act('admin_usage_set', { p_scope: 'tier', p_ref: selT.value, p_feature: selF.value, p_max: n },
            'الحد اتحفظ').then(() => P.renderActivity());
        };
        add.appendChild(selT); add.appendChild(selF); add.appendChild(num); add.appendChild(save);
        lc.appendChild(el('label', null, 'حد جديد لمستوى'));
        lc.appendChild(add);
      }
      root.appendChild(lc);
    }
  };

})();
