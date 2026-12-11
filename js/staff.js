/* The staff section: the team, the attendance, and the money that comes out of them.
   Four tabs in one screen (الفريق / الحضور / الرواتب / الخصومات). The pay tabs live in
   js/payroll.js and read the same helpers this file publishes on SAD.staff.
   Everything stays on this phone, like the rest of the workshop screens. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  /* ---------- the data ---------- */
  const staff = () => (SAD.db.staff = SAD.db.staff || []);
  const att = () => (SAD.db.att = SAD.db.att || []);
  const jobs = () => (SAD.db.jobs = SAD.db.jobs || []);
  const ded = () => (SAD.db.ded = SAD.db.ded || []);
  const payroll = () => (SAD.db.payroll = SAD.db.payroll || {});

  const ROLES = [['tech', 'Technician', 'فني'], ['helper', 'Helper', 'مساعد'], ['front', 'Front desk', 'استقبال'], ['manager', 'Workshop manager', 'مدير ورشة']];
  const roleName = (k) => { const r = ROLES.find((x) => x[0] === k); return r ? T(r[1], r[2]) : T('Technician', 'فني'); };

  /* Arabic-Indic digits belong to the Arabic screen; the English one keeps Latin digits and
     the Latin thousands mark, like the rest of the app. */
  const ar = (n) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(String(n)) : String(n));
  const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const monthKey = (ts) => dayKey(ts).slice(0, 7);
  const todayKey = () => dayKey(Date.now());
  const tOf = (ts) => { try { return SAD.fmtReportDate(ts).time; } catch (e) { return new Date(ts).toTimeString().slice(0, 5); } };
  const dOf = (ts) => { try { return SAD.fmtReportDate(ts).day; } catch (e) { return dayKey(ts); } };
  const wdOf = (ts) => { try { return new Date(ts).toLocaleDateString(SAD.lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short' }); } catch (e) { return ''; } };
  const dmOf = (ts) => { try { return new Date(ts).toLocaleDateString(SAD.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' }); } catch (e) { return dayKey(ts); } };
  const dur = (ms) => {
    const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60), r = m % 60;
    if (SAD.lang === 'ar') return (h ? ar(h) + ' س ' : '') + ar(r) + ' د';
    return (h ? h + 'h ' : '') + r + 'm';
  };
  /* money: two decimals only when there are piastres, thousands separated the Arabic way */
  const num = (v) => { const n = Math.round((Number(v) || 0) * 100) / 100; return Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : n.toFixed(2); };
  const grp = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, SAD.lang === 'ar' ? '٬' : ',');
  const money = (v) => { const s = ar(grp(num(v))); return (SAD.lang === 'ar' ? s.replace(/\./g, '٫') : s) + ' ' + T('EGP', 'ج.م'); };
  /* counted days the way each language says them: Arabic counted nouns, plain English */
  const daysTxt = (n, att) => {
    const v = Number(n) || 0;
    if (SAD.lang !== 'ar') return (v === 1 ? '1 day' : v + ' days') + (att ? ' attended' : '');
    return att
      ? SAD.arCount(v, { one: 'يوم حضور واحد', two: 'يومين حضور', few: 'أيام حضور', many: 'يوم حضور' })
      : SAD.arCount(v, { one: 'يوم واحد', two: 'يومين', few: 'أيام', many: 'يوم' });
  };
  const rateTxt = (r) => (SAD.lang !== 'ar'
    ? r.avg.toFixed(1) + ' / 5 · ' + (r.n === 1 ? '1 rating' : r.n + ' ratings')
    : ar(r.avg.toFixed(1)) + ' / ' + ar(5) + ' · ' + SAD.arCount(r.n, { one: 'تقييم واحد', two: 'تقييمين', few: 'تقييمات', many: 'تقييم' }));

  /* the three numbers every pay line is built on: the rest day, the hours in a day, and the
     working days a monthly wage is divided by. The owner sets them in the pay tab; nothing
     here is fixed, and the screen writes the current values down so nobody has to guess them. */
  const paySet = () => {
    const d = (SAD.db.paySettings = SAD.db.paySettings || {});
    if (typeof d.restDay !== 'number' || d.restDay < 0 || d.restDay > 6) d.restDay = 0; /* Sunday */
    if (typeof d.hours !== 'number' || !(d.hours > 0)) d.hours = 8;
    if (typeof d.monthDays !== 'number' || !(d.monthDays > 0)) d.monthDays = 26;
    return d;
  };
  const wageType = (e) => (e.wageType === 'day' ? 'day' : 'month');
  const dayRate = (e) => { const w = Number(e.wage) || 0; return wageType(e) === 'day' ? w : w / paySet().monthDays; };
  const hourRate = (e) => dayRate(e) / paySet().hours;
  const shiftStart = (e) => (typeof e.shiftStart === 'number' ? e.shiftStart : 9 * 60);
  const hhmm = (mins) => { const h = Math.floor(mins / 60), m = mins % 60; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };

  const emp = (id) => staff().find((x) => x.id === id) || null;
  const empName = (id) => { const e = emp(id); return e ? e.name : ''; };
  const openShift = (id) => att().filter((a) => a.staffId === id && !a.out).sort((a, b) => b.in - a.in)[0] || null;
  const todayShifts = (id) => att().filter((a) => a.staffId === id && dayKey(a.in) === todayKey()).sort((a, b) => a.in - b.in);
  const minsToday = (id) => todayShifts(id).reduce((s, a) => s + ((a.out || Date.now()) - a.in), 0);
  const monthRecs = (id, mk) => att().filter((a) => a.staffId === id && dayKey(a.in).slice(0, 7) === mk);
  /* what the owner writes down for a day: present, absent or on leave. It beats the check-in records,
     because the person who runs the workshop has the last word on his own people. */
  const marks = () => (SAD.db.marks = SAD.db.marks || {});
  const markOf = (id, dk) => ((marks()[id] || {})[dk]) || null;
  const marksIn = (id, mk) => { const m = marks()[id] || {}; return Object.keys(m).filter((k) => k.slice(0, 7) === mk).map((k) => ({ day: k, s: m[k].s, note: m[k].note || '' })); };
  const workedDays = (id, mk) => {
    const set = new Set(monthRecs(id, mk).map((a) => dayKey(a.in)));
    marksIn(id, mk).forEach((m) => { if (m.s === 'present') set.add(m.day); else set.delete(m.day); });
    return set;
  };
  const workedMs = (id, mk) => monthRecs(id, mk).reduce((s, a) => s + ((a.out || Date.now()) - a.in), 0);

  /* minutes late on the earliest check-in of each day, against that person's shift start */
  function lateMin(id, mk) {
    const e = emp(id); if (!e) return 0;
    const start = shiftStart(e), first = {};
    monthRecs(id, mk).forEach((a) => {
      const k = dayKey(a.in), d = new Date(a.in), m = d.getHours() * 60 + d.getMinutes();
      if (!(k in first) || m < first[k]) first[k] = m;
    });
    return Object.keys(first).reduce((s, k) => s + Math.max(0, first[k] - start), 0);
  }
  /* working days in the month that have no attendance at all, from the day he joined up to today */
  function absenceDays(id, mk) {
    const e = emp(id); if (!e) return 0;
    const parts = mk.split('-'), y = +parts[0], m = +parts[1];
    const last = new Date(y, m, 0);
    const now = new Date(); now.setHours(23, 59, 59, 999);
    const end = last < now ? last : now;
    const joined = e.ts ? new Date(e.ts) : null;
    const joinDay = joined ? new Date(joined.getFullYear(), joined.getMonth(), joined.getDate()) : null;
    const worked = workedDays(id, mk);
    let n = 0;
    for (let d = 1; d <= end.getDate(); d++) {
      const dt = new Date(y, m - 1, d);
      const mkd = markOf(id, dayKey(dt.getTime()));
      if (mkd && mkd.s === 'leave') continue;
      if (mkd && mkd.s === 'absent') { n++; continue; }
      if (dt.getDay() === paySet().restDay) continue;
      if (joinDay && dt < joinDay) continue;
      if (worked.has(dayKey(dt.getTime()))) continue;
      n++;
    }
    return n;
  }

  /* ---------- customer ratings, one per closed job ---------- */
  const rated = (id) => jobs().filter((j) => j.staffId === id && j.rating && j.rating.stars > 0);
  function ratingOf(id) {
    const rs = rated(id), n = rs.length;
    const avg = n ? rs.reduce((s, j) => s + (Number(j.rating.stars) || 0), 0) / n : 0;
    return { n: n, avg: avg };
  }
  const starsTxt = (v) => { const f = Math.max(0, Math.min(5, Math.round(v))); return '★★★★★'.slice(0, f) + '☆☆☆☆☆'.slice(0, 5 - f); };
  const rateLine = (id) => {
    const r = ratingOf(id);
    if (!r.n) return T('no customer rating yet', 'مفيش تقييم من العملاء لسه');
    return rateTxt(r);
  };

  /* ---------- check in / check out ---------- */
  /* a person with the phone's own check turned on has to pass it before a time is written */
  const bioWhy = (r) => ({ cancel: T('The phone did not confirm it, so nothing was written.', 'الموبايل مأكدش، فمفيش حاجة اتسجلت.'), unsupported: T('This phone cannot do the check here. Turn it off in his file or use another browser.', 'الموبايل ده مش قادر يعمل التأكيد هنا. اقفله من ملفه أو جرب متصفح تاني.') }[r.reason] || T('The check failed, so nothing was written.', 'التأكيد فشل، فمفيش حاجة اتسجلت.'));
  async function bioGate(e) {
    if (!e.bio || !SAD.bio) return true;
    const r = await SAD.bio.verify(e);
    if (!r.ok) { SAD.toast(bioWhy(r), 'bad'); return false; }
    return true;
  }
  async function checkIn(id) {
    const e = emp(id); if (!e) return;
    if (openShift(id)) { SAD.toast(T('He is already checked in.', 'عنده حضور مفتوح أصلاً.'), 'bad'); return; }
    if (!(await bioGate(e))) return;
    if (openShift(id)) return;
    const rec = { id: SAD.uid(), staffId: id, name: e.name, in: Date.now(), out: null };
    if (e.bio) rec.bio = true;
    att().push(rec); SAD.save();
    SAD.audit({ module: 'staff', action: 'حضور', oldValue: '-', newValue: e.name + ' ' + tOf(rec.in) });
    SAD.toast(T('Checked in at ' + tOf(rec.in), 'تم تسجيل الحضور ' + tOf(rec.in)));
    SAD.render();
  }
  async function checkOut(id) {
    const rec = openShift(id); if (!rec) return;
    if (!(await bioGate(emp(id) || {}))) return;
    if (!openShift(id)) return;
    rec.out = Date.now(); SAD.save();
    SAD.audit({ module: 'staff', action: 'انصراف', oldValue: '-', newValue: rec.name + ' ' + tOf(rec.out) + ' (' + dur(rec.out - rec.in) + ')' });
    SAD.toast(T('Checked out at ' + tOf(rec.out) + ' - ' + dur(rec.out - rec.in), 'تم تسجيل الانصراف ' + tOf(rec.out) + ' — ' + dur(rec.out - rec.in)));
    SAD.render();
  }

  /* ---------- the section ---------- */
  const TABS = [
    { k: 'team', en: 'Team', ar: 'الفريق' },
    { k: 'att', en: 'Attendance', ar: 'الحضور' },
    { k: 'pay', en: 'Pay', ar: 'الرواتب' },
    { k: 'ded', en: 'Deductions', ar: 'الخصومات' }
  ];
  let TAB = 'team';

  V.staff = function (root, arg) {
    if (arg && TABS.some((t) => t.k === arg)) TAB = arg;
    root.innerHTML = `<h1>${T('Staff', 'الموظفين')}</h1>
      <nav class="stt" role="tablist">${TABS.map((t) => `<button type="button" role="tab" class="stt-b${t.k === TAB ? ' on' : ''}" data-sttab="${t.k}" aria-selected="${t.k === TAB ? 'true' : 'false'}">${T(t.en, t.ar)}</button>`).join('')}</nav>
      <div id="st-body"></div>
      <div style="height:88px"></div>`;
    const body = $('#st-body', root);
    if (TAB === 'team') teamTab(body);
    else if (TAB === 'att') attTab(body);
    else if (TAB === 'pay') { if (SAD.payroll) SAD.payroll.salaries(body); else body.innerHTML = '<p class="muted">-</p>'; }
    else if (TAB === 'ded') { if (SAD.payroll) SAD.payroll.deductions(body); else body.innerHTML = '<p class="muted">-</p>'; }
    SAD.$$('[data-sttab]', root).forEach((b) => b.addEventListener('click', () => {
      TAB = b.dataset.sttab;
      try { history.replaceState(null, '', '#/staff/' + TAB); } catch (e) { /* silent: address bar tidy-up: the screen is already drawn */ }
      V.staff(root, TAB);
      window.scrollTo(0, 0);
    }));
  };

  /* ---------- tab 1: the team ---------- */
  function teamTab(body) {
    const list = staff();
    const inNow = list.filter((e) => openShift(e.id)).length;
    const rows = list.map((e) => {
      const open = openShift(e.id);
      const shifts = todayShifts(e.id);
      const done = shifts.filter((s) => s.out);
      let act = '';
      if (open) act = `<button class="btn sm primary" data-out="${esc(e.id)}">${T('Check out', 'انصراف')}</button>`;
      else if (done.length) act = `<button class="btn sm" data-in="${esc(e.id)}">${T('Another shift', 'شيفت تاني')}</button>`;
      else act = `<button class="btn sm primary" data-in="${esc(e.id)}">${T('Check in', 'حضور')}</button>`;
      const chip = open ? `<span class="chip good">${T('in the workshop', 'في الورشة')}</span>` : done.length ? `<span class="chip">${T('done today', 'خلص النهاردة')}</span>` : `<span class="chip warn">${T('not yet', 'لسه')}</span>`;
      const r = ratingOf(e.id);
      const wage = Number(e.wage) > 0
        ? `<small class="emp-w">${wageType(e) === 'day' ? T('daily', 'يومي') : T('monthly', 'شهري')} ${esc(money(e.wage))}</small>`
        : `<small class="emp-w warn">${T('no wage set', 'مفيش أجر متسجل')}</small>`;
      return `<div class="emp">
        <button type="button" class="emp-m" data-open="${esc(e.id)}">
          <span class="av" aria-hidden="true">${esc((e.name || '؟').trim().charAt(0))}</span>
          <span class="emp-t">
            <b>${esc(e.name)}</b>
            <small>${esc(roleName(e.role))}${e.phone ? ' · <bdi dir="ltr">' + esc(e.phone) + '</bdi>' : ''}</small>
            <small class="emp-r">${r.n ? '<span class="strs" dir="ltr">' + esc(starsTxt(r.avg)) + '</span> ' + esc(rateLine(e.id)) : esc(rateLine(e.id))}</small>
            ${wage}
          </span>
        </button>
        <div class="emp-b">${chip}${act}</div>
      </div>`;
    }).join('');

    body.innerHTML = `<section class="card">
      <div class="row between wrap"><h3>${T('Today', 'النهاردة')}</h3><span class="chip">${esc(dOf(Date.now()))}</span></div>
      <p class="muted small">${T('The time is the time on this phone when you press the button, and it is written down with the name: nobody can change it afterwards from this screen.', 'الوقت هو وقت الموبايل لحظة ما تدوس، وبيتكتب مع الاسم: مفيش حد يعدّله بعد كده من الشاشة دي.')}</p>
      ${list.length ? `<div class="row wrap st-sum"><span class="chip good">${T('in the workshop', 'في الورشة')} ${esc(ar(inNow))}</span><span class="chip">${T('team', 'الفريق')} ${esc(ar(list.length))}</span></div>` : ''}
      ${rows || `<p class="muted">${T('No one on the team yet. Add the first one below.', 'مفيش موظفين لسه. ضيف أول واحد من تحت.')}</p>`}
      ${list.length ? `<p class="muted small">${T('Tap a name to open his file: wage, shift start, and the customer ratings.', 'دوس على الاسم يفتح ملفه: الأجر وبداية الشغل وتقييمات العملاء.')}</p>` : ''}
    </section>

    <section class="card">
      <h3>${T('Add someone to the team', 'ضيف واحد للفريق')}</h3>
      <div class="row wrap">
        <label>${T('Name', 'الاسم')}<input id="st-name" autocomplete="off" placeholder="${T('Full name', 'الاسم بالكامل')}"></label>
        <label>${T('Phone (optional)', 'التليفون (اختياري)')}<input id="st-phone" autocomplete="off" inputmode="tel" dir="ltr"></label>
        <label>${T('Job', 'الوظيفة')}<select id="st-role">${ROLES.map((r) => `<option value="${r[0]}">${T(r[1], r[2])}</option>`).join('')}</select></label>
      </div>
      <div class="row wrap">
        <label>${T('Wage', 'الأجر')}<select id="st-wtype"><option value="month">${T('Monthly', 'شهري')}</option><option value="day">${T('Daily', 'يومي')}</option></select></label>
        <label>${T('Amount', 'المبلغ')}<input id="st-wage" type="number" inputmode="decimal" min="0" step="1" placeholder="${T('Amount in EGP', 'المبلغ بالجنيه')}"></label>
      </div>
      <div class="row wrap"><button class="btn primary" id="st-add">${T('Add', 'ضيف')}</button></div>
      <p class="lg-msg" id="st-msg"></p>
    </section>`;

    SAD.$$('[data-in]', body).forEach((b) => b.addEventListener('click', () => checkIn(b.dataset.in)));
    SAD.$$('[data-out]', body).forEach((b) => b.addEventListener('click', () => checkOut(b.dataset.out)));
    SAD.$$('[data-open]', body).forEach((b) => b.addEventListener('click', () => openPerson(b.dataset.open)));

    const msg = (t, ok) => { const m = $('#st-msg', body); if (m) { m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad'); } };
    $('#st-add', body).addEventListener('click', () => {
      const name = ($('#st-name', body).value || '').trim();
      const phone = ($('#st-phone', body).value || '').trim();
      const role = $('#st-role', body).value;
      const wt = $('#st-wtype', body).value;
      const wage = Number($('#st-wage', body).value) || 0;
      if (!name) { msg(T('Write the name first.', 'اكتب الاسم الأول.'), false); return; }
      if (staff().some((x) => x.name === name)) { msg(T('There is already someone with that name.', 'في واحد بنفس الاسم بالفعل.'), false); return; }
      staff().push({ id: SAD.uid(), name: name, phone: phone, role: role, ts: Date.now(), wageType: wt, wage: wage, shiftStart: 9 * 60 });
      SAD.save(); SAD.audit({ module: 'staff', action: 'إضافة موظف', oldValue: '-', newValue: name + ' / ' + roleName(role) + (wage ? ' / ' + (wt === 'day' ? 'يومي ' : 'شهري ') + wage : '') });
      SAD.toast(T('Added', 'اتضاف')); SAD.render();
    });
  }

  /* the person's file: wage, shift start, ratings, and the way out of the team */
  async function openPerson(id) {
    const e = emp(id); if (!e) return;
    const r = ratingOf(id), rs = rated(id).sort((a, b) => (b.rating.ts || 0) - (a.rating.ts || 0)).slice(0, 5);
    const notes = rs.length ? `<ul class="rt-list">${rs.map((j) => `<li><b class="strs" dir="ltr">${esc(starsTxt(j.rating.stars))}</b> <span class="muted small">${esc(j.title)}${j.rating.note ? ' · ' + esc(j.rating.note) : ''}</span></li>`).join('')}</ul>` : `<p class="muted small">${T('No ratings yet. Close a job and rate it with the customer.', 'مفيش تقييمات لسه. اقفل شغلانة وقيّمها مع العميل.')}</p>`;
    const pm = SAD.modal({
      title: e.name,
      wide: true,
      html: `<div class="row wrap">
        <label>${T('Name', 'الاسم')}<input id="p-name" value="${esc(e.name)}" autocomplete="off"></label>
        <label>${T('Phone', 'التليفون')}<input id="p-phone" value="${esc(e.phone || '')}" inputmode="tel" dir="ltr" autocomplete="off"></label>
        <label>${T('Job', 'الوظيفة')}<select id="p-role">${ROLES.map((x) => `<option value="${x[0]}"${x[0] === e.role ? ' selected' : ''}>${T(x[1], x[2])}</option>`).join('')}</select></label>
      </div>
      <div class="row wrap">
        <label>${T('Wage', 'الأجر')}<select id="p-wtype"><option value="month"${wageType(e) === 'month' ? ' selected' : ''}>${T('Monthly', 'شهري')}</option><option value="day"${wageType(e) === 'day' ? ' selected' : ''}>${T('Daily', 'يومي')}</option></select></label>
        <label>${T('Amount', 'المبلغ')}<input id="p-wage" type="number" inputmode="decimal" min="0" step="1" value="${esc(e.wage ? String(e.wage) : '')}"></label>
        <label>${T('Shift starts', 'بداية الشغل')}<input id="p-start" type="time" value="${esc(hhmm(shiftStart(e)))}"></label>
      </div>
      <p class="muted small">${T('The shift start is what the lateness is measured against: a check-in after it is counted minute by minute.', 'بداية الشغل هي اللي التأخير بيتقاس عليها: أي حضور بعدها بيتحسب بالدقيقة.')}</p>
      <h4>${T('Fingerprint or face on this phone', 'بصمة أو وش على الموبايل ده')}</h4>
      <p class="muted small" id="p-bio-t"></p>
      <div class="row wrap"><button type="button" class="btn sm" id="p-bio-b"></button></div>
      <p class="muted small">${T('The phone asks for the fingerprint, face or lock before his check-in or check-out is written. The phone accepts any fingerprint or face saved in its own settings, so this shows the phone was unlocked, not which person did it.', 'الموبايل بيطلب البصمة أو الوش أو القفل قبل ما حضوره أو انصرافه يتسجل. الموبايل بيقبل أي بصمة أو وش متسجلين في إعداداته، فده بيثبت إن الموبايل اتفتح مش مين اللي فتحه.')}</p>
      <h4>${T('Customer rating', 'تقييم العملاء')}${r.n ? ` <span class="strs" dir="ltr">${esc(starsTxt(r.avg))}</span> <span class="muted small">${esc(rateLine(id))}</span>` : ''}</h4>
      ${notes}`,
      buttons: [
        { label: T('Close', 'اقفل'), value: false },
        { label: T('Remove from the team', 'شيل من الفريق'), value: 'del', danger: true },
        { label: T('Save', 'احفظ'), value: true, primary: true }
      ]
    });
    const bt = $('#p-bio-t'), bb = $('#p-bio-b');
    const paintBio = async () => {
      if (!bt || !bb) return;
      const can = SAD.bio && await SAD.bio.available();
      bb.hidden = false;
      if (e.bio) { bt.textContent = T('On: his check-in and check-out ask the phone first.', 'شغال: حضوره وانصرافه بيسألوا الموبايل الأول.'); bb.textContent = T('Turn it off', 'اقفله'); bb.disabled = false; }
      else if (can) { bt.textContent = T('Off.', 'مقفول.'); bb.textContent = T('Turn it on for him', 'شغله له'); bb.disabled = false; }
      else { bt.textContent = T('This phone or browser cannot do it here.', 'الموبايل أو المتصفح ده مش قادر يعملها هنا.'); bb.textContent = T('Turn it on for him', 'شغله له'); bb.disabled = true; }
    };
    if (bb) bb.addEventListener('click', async () => {
      bb.disabled = true;
      if (e.bio) { delete e.bio; SAD.save(); SAD.audit({ module: 'staff', action: 'قفل البصمة', oldValue: e.name, newValue: '-' }); }
      else {
        const r = await SAD.bio.enroll(e);
        if (r.ok) SAD.audit({ module: 'staff', action: 'تشغيل البصمة', oldValue: '-', newValue: e.name });
        else SAD.toast(bioWhy(r), 'bad');
      }
      paintBio();
    });
    paintBio();
    const val = await pm;
    if (!val) return;
    if (val === 'del') {
      const ok = await SAD.modal({
        title: T('Remove ' + e.name + '?', 'أشيل ' + e.name + '؟'),
        html: `<p>${T('He will not appear in the team any more. His attendance, his jobs and his pay for the months already closed stay under his name.', 'هيختفي من الفريق. حضوره وشغله ورواتبه للشهور المقفولة بتفضل باسمه.')}</p>`,
        buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Remove', 'شيل'), value: true, danger: true, primary: true }]
      });
      if (!ok) return;
      SAD.db.staff = staff().filter((x) => x.id !== id); SAD.save();
      SAD.audit({ module: 'staff', action: 'حذف موظف', oldValue: e.name, newValue: '-' });
      SAD.render(); return;
    }
    const f = SAD.modalFields || {};
    const name = (f['p-name'] || '').trim() || e.name;
    const startTxt = f['p-start'] || hhmm(shiftStart(e));
    const sp = startTxt.split(':');
    e.name = name;
    e.phone = (f['p-phone'] || '').trim();
    e.role = f['p-role'] || e.role;
    e.wageType = f['p-wtype'] === 'day' ? 'day' : 'month';
    e.wage = Number(f['p-wage']) || 0;
    e.shiftStart = (Number(sp[0]) || 0) * 60 + (Number(sp[1]) || 0);
    SAD.save();
    SAD.audit({ module: 'staff', action: 'تعديل موظف', oldValue: e.name, newValue: (e.wageType === 'day' ? 'يومي ' : 'شهري ') + e.wage });
    SAD.toast(T('Saved', 'اتحفظ')); SAD.render();
  }

  /* ---------- tab 2: the attendance ---------- */
  function attTab(body) {
    const list = staff();
    const mk = monthKey(Date.now());
    const rows = list.map((e) => {
      const open = openShift(e.id);
      const shifts = todayShifts(e.id);
      const done = shifts.filter((s) => s.out);
      const first = shifts[0], last = done[done.length - 1];
      let line = '', act = '';
      if (open) {
        line = T('In at ' + tOf(open.in) + ' - on the clock', 'حضر ' + tOf(open.in) + ' — لسه في الورشة');
        act = `<button class="btn sm primary" data-out="${esc(e.id)}">${T('Check out', 'انصراف')}</button>`;
      } else if (done.length) {
        line = T('In ' + tOf(first.in) + ' - out ' + tOf(last.out) + ' - ' + dur(minsToday(e.id)), 'من ' + tOf(first.in) + ' لـ ' + tOf(last.out) + ' — ' + dur(minsToday(e.id)));
        act = `<button class="btn sm" data-in="${esc(e.id)}">${T('Another shift', 'شيفت تاني')}</button>`;
      } else {
        line = T('Not checked in yet today.', 'لسه ما حضرش النهاردة.');
        act = `<button class="btn sm primary" data-in="${esc(e.id)}">${T('Check in', 'حضور')}</button>`;
      }
      const late = lateMin(e.id, mk);
      return `<div class="st-row">
        <div class="st-h"><b>${esc(e.name)}</b>${open ? `<span class="chip good">${T('in the workshop', 'في الورشة')}</span>` : done.length ? `<span class="chip">${T('done today', 'خلص النهاردة')}</span>` : `<span class="chip warn">${T('not yet', 'لسه')}</span>`}</div>
        <p class="small">${esc(line)}</p>
        ${late > 0 ? `<p class="small muted">${T('Late this month', 'تأخير الشهر')}: <b>${esc(dur(late * 60000))}</b></p>` : ''}
        <div class="row wrap">${act}</div>
      </div>`;
    }).join('');

    body.innerHTML = `<section class="card">
      <div class="row between wrap"><h3>${T('Today', 'النهاردة')}</h3><span class="chip">${esc(dOf(Date.now()))}</span></div>
      <p class="muted small">${T('The time is the time on this phone when you press the button, and it is written down with the name.', 'الوقت هو وقت الموبايل لحظة ما تدوس، وبيتكتب مع الاسم.')}</p>
      ${rows || `<p class="muted">${T('No one on the team yet.', 'مفيش موظفين لسه.')}</p>`}
    </section>
    <section class="card" id="sc-host"></section>`;
    if (SAD.staffcal) SAD.staffcal.mount($('#sc-host', body));

    SAD.$$('[data-in]', body).forEach((b) => b.addEventListener('click', () => checkIn(b.dataset.in)));
    SAD.$$('[data-out]', body).forEach((b) => b.addEventListener('click', () => checkOut(b.dataset.out)));
  }

  /* ---------- the fault report on every job, and the customer's stars on it ---------- */
  async function rateJob(id) {
    const j = jobs().find((x) => x.id === id); if (!j) return;
    let picked = j.rating && j.rating.stars ? j.rating.stars : 0;
    const p = SAD.modal({
      title: T('Rate the job', 'قيّم الشغلانة'),
      html: `<p class="muted small">${esc(j.title)} · ${esc(j.name)}</p>
        <div class="rt-pick" id="rt-pick">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="rt-b${picked >= n ? ' on' : ''}" data-s="${n}" aria-label="${n}">★</button>`).join('')}</div>
        <label class="full">${T('A word from the customer (optional)', 'كلمة من العميل (اختياري)')}<input id="rt-note" value="${esc(j.rating && j.rating.note ? j.rating.note : '')}" autocomplete="off" placeholder="${T('Good work, fast, neat…', 'شغل نضيف، سريع، محترم…')}"></label>
        <p class="lg-msg" id="rt-msg"></p>`,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save the rating', 'احفظ التقييم'), value: true, primary: true }]
    });
    const host = $('#rt-pick');
    if (host) SAD.$$('.rt-b', host).forEach((b) => b.addEventListener('click', () => {
      picked = Number(b.dataset.s);
      SAD.$$('.rt-b', host).forEach((x) => x.classList.toggle('on', Number(x.dataset.s) <= picked));
    }));
    const ok = await p;
    if (!ok) return;
    if (!picked) { SAD.toast(T('Pick the stars first.', 'اختار النجوم الأول.'), 'bad'); return; }
    const f = SAD.modalFields || {};
    j.rating = { stars: picked, note: (f['rt-note'] || '').trim(), ts: Date.now() };
    SAD.save();
    SAD.audit({ module: 'staff', action: 'تقييم عميل', oldValue: j.title, newValue: j.name + ' ' + picked + '/5' + (j.rating.note ? ' — ' + j.rating.note : '') });
    SAD.toast(T('The rating is saved', 'التقييم اتحفظ'));
    SAD.render();
  }

  V.jobs = function (root) {
    const list = staff();
    const cars = SAD.db.vehicles.slice();
    const rows = jobs().slice().sort((a, b) => b.ts - a.ts).map((j) => {
      const r = j.rating && j.rating.stars ? `<div class="jb-r"><span class="strs" dir="ltr">${esc(starsTxt(j.rating.stars))}</span>${j.rating.note ? ` <span class="muted small">${esc(j.rating.note)}</span>` : ''}</div>` : '';
      return `<div class="jb">
      <div class="row between wrap"><b>${esc(j.title)}</b>${j.status === 'done' ? `<span class="chip good">${T('closed', 'خلص')}</span>` : `<span class="chip warn">${T('open', 'مفتوح')}</span>`}</div>
      <p class="muted small">${esc(j.name)}${j.car ? ' · ' + esc(j.car) : ''} · ${esc(dOf(j.ts))} · ${esc(tOf(j.ts))}</p>
      <p class="small jb-f">${esc(j.fault)}</p>
      ${r}
      <div class="row wrap"><button class="btn sm" data-tog="${esc(j.id)}">${j.status === 'done' ? T('Reopen', 'رجّعه مفتوح') : T('Close the job', 'اقفل الشغلانة')}</button>
      <button class="btn sm" data-rate="${esc(j.id)}">${j.rating && j.rating.stars ? T('Change the rating', 'عدّل التقييم') : T('Rate the job', 'قيّم الشغلانة')}</button></div>
    </div>`;
    }).join('');

    root.innerHTML = `<h1>${T('Faults on jobs', 'أعطال الشغل')}</h1>
    <section class="card">
      <h3>${T('Write down a fault on a job', 'سجّل عطل في شغلانة')}</h3>
      <p class="muted small">${T('Who worked on it, what the job was, and the fault he actually found. It is saved with the time and stays on this phone.', 'مين اللي اشتغل، والشغلانة كانت إيه، والعطل اللي لقاه فعلاً. بيتسجل بالوقت ويفضل على الموبايل ده.')}</p>
      ${list.length ? `<div class="row wrap">
        <label>${T('Who', 'مين')}<select id="jb-who">${list.map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select></label>
        <label>${T('The job', 'الشغلانة')}<input id="jb-title" autocomplete="off" placeholder="${T('Brakes, oil change, no start…', 'فرامل، تغيير زيت، مش بتدور…')}"></label>
        <label>${T('Car (optional)', 'العربية (اختياري)')}<select id="jb-car"><option value="">${T('Not set', 'مش محددة')}</option>${cars.map((c) => `<option value="${esc(SAD.vehicleLabel(c))}">${esc(SAD.vehicleLabel(c))}</option>`).join('')}</select></label>
      </div>
      <label class="full">${T('The fault he found', 'العطل اللي لقاه')}<textarea id="jb-fault" rows="3" placeholder="${T('What he saw, what he measured, what he changed.', 'شاف إيه، وقاس إيه، وغيّر إيه.')}"></textarea></label>
      <div class="row wrap"><button class="btn primary" id="jb-add">${T('Save the report', 'احفظ التقرير')}</button></div>
      <p class="lg-msg" id="jb-msg"></p>`
      : `<p class="note warn">${T('Add someone to the team first, so every fault is written under a name.', 'ضيف حد للفريق الأول، عشان كل عطل يتكتب باسم.')}</p><a class="btn" href="#/staff">${T('Staff', 'الموظفين')}</a>`}
    </section>

    <section class="card"><h3>${T('What was written', 'اللي اتكتب')}</h3>
      ${rows || `<p class="muted">${T('No fault has been written down yet.', 'مفيش عطل اتسجل لسه.')}</p>`}
    </section>
    <div style="height:88px"></div>`;

    const msg = (t, ok) => { const m = $('#jb-msg', root); if (m) { m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad'); } };
    const add = $('#jb-add', root);
    if (add) add.addEventListener('click', () => {
      const id = $('#jb-who', root).value;
      const title = ($('#jb-title', root).value || '').trim();
      const fault = ($('#jb-fault', root).value || '').trim();
      const car = $('#jb-car', root).value || '';
      if (!title) { msg(T('Write what the job was.', 'اكتب الشغلانة كانت إيه.'), false); return; }
      if (!fault) { msg(T('Write the fault he found.', 'اكتب العطل اللي لقاه.'), false); return; }
      jobs().push({ id: SAD.uid(), staffId: id, name: empName(id), title: title, fault: fault, car: car, status: 'open', ts: Date.now() });
      SAD.save();
      SAD.audit({ module: 'jobs', action: 'تسجيل عطل', oldValue: '-', newValue: title + ' / ' + empName(id) });
      SAD.toast(T('The report is saved', 'التقرير اتحفظ')); SAD.render();
    });
    SAD.$$('[data-tog]', root).forEach((b) => b.addEventListener('click', async () => {
      const j = jobs().find((x) => x.id === b.dataset.tog); if (!j) return;
      const closing = j.status !== 'done';
      j.status = closing ? 'done' : 'open'; j.closed = closing ? Date.now() : null;
      SAD.save(); SAD.render();
      if (closing) rateJob(j.id);
    }));
    SAD.$$('[data-rate]', root).forEach((b) => b.addEventListener('click', () => rateJob(b.dataset.rate)));
  };

  /* ---------- what the pay tabs read ---------- */
  SAD.staff = {
    list: staff, attendance: att, jobs: jobs, deductions: ded, payroll: payroll,
    checkIn: checkIn, checkOut: checkOut, openShift: openShift, todayShifts: todayShifts,
    emp: emp, empName: empName, roleName: roleName, roles: ROLES,
    ar: ar, money: money, num: num, arCount: SAD.arCount, daysTxt: daysTxt, rateTxt: rateTxt, dayKey: dayKey, monthKey: monthKey, todayKey: todayKey,
    tOf: tOf, dOf: dOf, dmOf: dmOf, wdOf: wdOf, dur: dur,
    dayRate: dayRate, hourRate: hourRate, shiftStart: shiftStart, hhmm: hhmm,
    wageType: wageType, workedDays: workedDays, workedMs: workedMs,
    lateMin: lateMin, absenceDays: absenceDays, ratingOf: ratingOf, starsTxt: starsTxt, rateLine: rateLine,
    openPerson: openPerson, paySet: paySet, marks: marks, markOf: markOf, marksIn: marksIn, monthRecs: monthRecs
  };
  if (SAD.addTile) {
    SAD.addTile('staff', 'staff', 'Staff', 'الموظفين', 'Attendance, pay, deductions', 'حضور ورواتب وخصومات');
    SAD.addTile('jobs', 'clipboard', 'Faults on jobs', 'أعطال الشغل', 'A fault report on every job', 'تقرير عطل على كل شغلانة');
  }
  if (SAD.routes && SAD.routes.def) {
    SAD.routes.def('staff', { icon: 'staff', en: 'Staff', ar: 'الموظفين', subEn: 'Attendance, pay, deductions', subAr: 'حضور ورواتب وخصومات', group: 'shop' });
    SAD.routes.def('jobs', { icon: 'clipboard', en: 'Faults on jobs', ar: 'أعطال الشغل', subEn: 'A fault report on every job', subAr: 'تقرير عطل على كل شغلانة', group: 'shop' });
  }
})();
