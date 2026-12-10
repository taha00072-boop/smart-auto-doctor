/* The money half of the staff section: the monthly pay, the deductions that come off it,
   the payslip that goes out on WhatsApp, and the month that gets closed at the end.
   The rules are written on the screen, never hidden: 26 working days in a month, 8 hours in
   a day, Friday off, an absence costs one day's wage, lateness costs the hour pro rata. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc;
  const S = SAD.staff;

  const MONTHS = {
    ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  };
  const DTYPES = [['absence', 'Absence', 'غياب'], ['late', 'Lateness', 'تأخير'], ['advance', 'Advance', 'سلفة'], ['manual', 'Manual', 'خصم يدوي'], ['bonus', 'Addition', 'إضافة']];
  const dtypeName = (k) => { const d = DTYPES.find((x) => x[0] === k); return d ? T(d[1], d[2]) : T('Manual', 'خصم يدوي'); };

  /* the three numbers the owner controls: the rest day, the hours in a day, and the working
     days a monthly wage is divided by. They live on the phone with the rest of the data. */
  const DAYS = {
    ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  };
  const dayName = (i) => (SAD.lang === 'ar' ? DAYS.ar[i] : DAYS.en[i]);
  /* a typed number: Arabic-Indic digits, a Latin keyboard, or a decimal comma all end up the same */
  const toNum = (v) => {
    const s = String(v == null ? '' : v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,٬]/g, '.').replace(/[^0-9.]/g, '');
    const n = parseFloat(s); return isNaN(n) ? 0 : n;
  };
  const cfgLine = () => { const c = S.paySet(); return SAD.lang === 'ar'
    ? S.ar(c.monthDays) + ' يوم شغل في الشهر · ' + S.ar(c.hours) + ' ساعات في اليوم · الراحة يوم ' + dayName(c.restDay)
    : c.monthDays + ' working days a month · ' + c.hours + ' hours a day · ' + dayName(c.restDay) + ' off'; };
  const cfgRow = () => `<div class="pcfg" id="pcfg" role="button" tabindex="0" aria-label="${T('Change the pay settings', 'عدّل إعدادات الحساب')}"><span class="pcfg-t">${esc(cfgLine())}</span><button type="button" class="btn sm" id="pcfg-edit" tabindex="-1">${T('Change', 'تعديل')}</button></div>`;

  let PMONTH = null;
  const curMonth = () => PMONTH || S.monthKey(Date.now());
  const monthLabel = (mk) => { const p = mk.split('-'), m = +p[1]; return (SAD.lang === 'ar' ? MONTHS.ar[m - 1] : MONTHS.en[m - 1]) + ' ' + (SAD.lang === 'ar' ? S.ar(p[0]) : p[0]); };
  const shiftMonth = (mk, d) => {
    const p = mk.split('-'), dt = new Date(+p[0], (+p[1] - 1) + d, 1);
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
  };
  const thisMonth = () => S.monthKey(Date.now());
  const isClosed = (mk) => !!(SAD.db.payroll && SAD.db.payroll[mk] && SAD.db.payroll[mk].closed);

  /* ---------- the arithmetic ---------- */
  function compute(e, mk) {
    const dr = S.dayRate(e), hr = S.hourRate(e);
    const days = S.workedDays(e.id, mk).size;
    const list = S.deductions().filter((d) => d.staffId === e.id && d.month === mk).sort((a, b) => a.ts - b.ts);
    const live = S.wageType(e) === 'day' ? days * dr : (Number(e.wage) || 0);
    const snap = isClosed(mk) ? ((SAD.db.payroll[mk].lines || {})[e.id] || null) : null;
    if (snap) return { closed: true, days: snap.days, dr: dr, hr: hr, gross: snap.gross, list: list, dedTotal: snap.ded, addTotal: snap.add || 0, net: snap.net, late: S.lateMin(e.id, mk), abs: S.absenceDays(e.id, mk) };
    const dedTotal = list.filter((d) => d.type !== 'bonus').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const addTotal = list.filter((d) => d.type === 'bonus').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    return { closed: false, days: days, dr: dr, hr: hr, gross: live, list: list, dedTotal: dedTotal, addTotal: addTotal, net: live + addTotal - dedTotal, late: S.lateMin(e.id, mk), abs: S.absenceDays(e.id, mk) };
  }
  /* what the app would deduct if he asked it to: never applied by itself */
  function suggestions(e, mk) {
    const out = [];
    const list = S.deductions().filter((d) => d.staffId === e.id && d.month === mk);
    const has = (t) => list.some((d) => d.type === t);
    if (S.wageType(e) === 'month') {
      const a = S.absenceDays(e.id, mk);
      if (a > 0) out.push({ type: 'absence', days: a, amount: a * S.dayRate(e), added: has('absence') });
    }
    const lm = S.lateMin(e.id, mk);
    if (lm > 0) out.push({ type: 'late', mins: lm, amount: (lm / 60) * S.hourRate(e), added: has('late') });
    return out;
  }

  function addDed(staffId, type, amount, extra) {
    const mk = curMonth();
    if (isClosed(mk)) { SAD.toast(T('This month is closed. Open it again to change it.', 'الشهر ده مقفول. افتحه تاني عشان تعدّل فيه.'), 'bad'); return; }
    const rec = { id: SAD.uid(), staffId: staffId, month: mk, type: type, amount: Math.round(amount * 100) / 100, ts: Date.now(), note: (extra && extra.note) || '' };
    if (extra && extra.days) rec.days = extra.days;
    if (extra && extra.mins) rec.mins = extra.mins;
    S.deductions().push(rec);
    SAD.save();
    SAD.audit({ module: 'staff', action: 'خصم', oldValue: '-', newValue: S.empName(staffId) + ' / ' + dtypeName(type) + ' ' + S.money(rec.amount) });
    SAD.toast(type === 'bonus' ? T('Addition added', 'الإضافة اتضافت') : T('Deduction added', 'الخصم اتضاف'));
    SAD.render();
  }

  /* ---------- the month bar both tabs share ---------- */
  function monthBar(mk, note) {
    const closed = isClosed(mk);
    return `<div class="pm-bar">
      <button type="button" class="pm-nav" data-pm="-1" aria-label="${T('Previous month', 'الشهر اللي فات')}">‹</button>
      <div class="pm-t"><b>${esc(monthLabel(mk))}</b><small class="muted">${esc(note || '')}</small><span class="chip${closed ? ' good' : ''}">${closed ? T('closed', 'مقفول') : T('open', 'مفتوح')}</span></div>
      <button type="button" class="pm-nav" data-pm="1" aria-label="${T('Next month', 'الشهر الجاي')}"${mk >= thisMonth() ? ' disabled' : ''}>›</button>
    </div>`;
  }
  function wireMonth(root) {
    SAD.$$('[data-pm]', root).forEach((b) => b.addEventListener('click', () => {
      PMONTH = shiftMonth(curMonth(), Number(b.dataset.pm));
      if (PMONTH > thisMonth()) PMONTH = thisMonth();
      SAD.render();
    }));
  }

  /* the three numbers behind every figure, set by the owner, used everywhere at once */
  function wireCfg(root) {
    SAD.$$('#pcfg', root).forEach((el) => {
      el.addEventListener('click', editSettings);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); editSettings(); } });
    });
    SAD.$$('#pcfg-rules', root).forEach((el) => {
      el.addEventListener('click', editSettings);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); editSettings(); } });
    });
  }
  async function editSettings() {
    const c = S.paySet();
    const opts = DAYS.ar.map((n, i) => `<option value="${i}"${i === c.restDay ? ' selected' : ''}>${esc(SAD.lang === 'ar' ? n : DAYS.en[i])}</option>`).join('');
    const ok = await SAD.modal({
      title: T('How the pay is counted', 'الحساب بيتعمل إزاي'),
      wide: true,
      html: `<p class="muted small">${T('These three numbers are used in every live figure and in the absence and lateness suggestions. A month you already closed keeps its own numbers.', 'التلات أرقام دول بيستخدموا في كل رقم حي وفي اقتراحات الغياب والتأخير. الشهر اللي قفلته بيفضل بأرقامه زي ما هي.')}</p>
        <div class="row wrap">
          <label class="cfgf">${T('Rest day', 'يوم الراحة')}<select id="cfg-rest">${opts}</select></label>
          <label class="cfgf">${T('Hours a day', 'ساعات اليوم')}<input id="cfg-hours" type="text" inputmode="decimal" value="${esc(SAD.lang === 'ar' ? S.ar(c.hours) : c.hours)}"></label>
          <label class="cfgf">${T('Working days a month', 'أيام الشهر')}<input id="cfg-days" type="text" inputmode="numeric" value="${esc(SAD.lang === 'ar' ? S.ar(c.monthDays) : c.monthDays)}"></label>
        </div>
        <p class="muted small">${T('The monthly wage is divided by the working days to get one day, and one day is divided by the hours to get one hour.', 'الأجر الشهري بيتقسم على أيام الشهر عشان يطلع قيمة اليوم، واليوم بيتقسم على الساعات عشان تطلع قيمة الساعة.')}</p>`,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save', 'احفظ'), value: true, primary: true }]
    });
    if (!ok) return;
    const f = SAD.modalFields || {};
    const hours = toNum(f['cfg-hours']), days = toNum(f['cfg-days']), rest = Number(f['cfg-rest']);
    if (!(hours > 0 && hours <= 24)) { SAD.toast(T('The hours in a day must be between 1 and 24.', 'ساعات اليوم لازم تكون بين ١ و ٢٤.'), 'bad'); return; }
    if (!(days >= 1 && days <= 31)) { SAD.toast(T('The working days must be between 1 and 31.', 'أيام الشهر لازم تكون بين ١ و ٣١.'), 'bad'); return; }
    const before = cfgLine();
    const s = S.paySet();
    s.restDay = (rest >= 0 && rest <= 6) ? rest : 0;
    s.hours = hours;
    s.monthDays = days;
    SAD.save();
    SAD.audit({ module: 'staff', action: 'إعدادات الحساب', oldValue: before, newValue: cfgLine() });
    SAD.toast(T('Saved', 'اتحفظ'));
    SAD.render();
  }

  /* ---------- tab 3: the pay ---------- */
  function salaries(body) {
    const mk = curMonth();
    const list = S.list();
    const closed = isClosed(mk);
    const rows = list.map((e) => {
      const c = compute(e, mk);
      const wageTxt = S.wageType(e) === 'day' ? T('daily', 'يومي') + ' ' + S.money(e.wage) : T('monthly', 'شهري') + ' ' + S.money(e.wage);
      const sub = S.wageType(e) === 'day'
        ? S.daysTxt(c.days, true) + ' × ' + S.money(c.dr)
        : S.daysTxt(c.days, true);
      return `<div class="pr">
        <div class="pr-h">
          <div class="pr-t"><b>${esc(e.name)}</b><small>${esc(sub)}</small><small class="muted">${esc(wageTxt)}</small></div>
          <div class="pr-net"><small>${T('net', 'الصافي')}</small><b>${esc(S.money(c.net))}</b></div>
        </div>
        <div class="pr-l"><span>${T('total', 'الإجمالي')} ${esc(S.money(c.gross))}</span><span class="ded">${T('deductions', 'الخصومات')} ${esc(S.money(c.dedTotal))}</span>${c.addTotal ? `<span class="addn">${T('additions', 'الإضافات')} ${esc(S.money(c.addTotal))}</span>` : ''}</div>
        <div class="row wrap"><button class="btn sm" data-slip="${esc(e.id)}">${T('Payslip', 'قسيمة الراتب')}</button></div>
      </div>`;
    }).join('');

    const totalNet = list.reduce((s, e) => s + compute(e, mk).net, 0);
    const totalDed = list.reduce((s, e) => s + compute(e, mk).dedTotal, 0);
    const totalGross = list.reduce((s, e) => s + compute(e, mk).gross, 0);

    body.innerHTML = `<section class="card">
      ${monthBar(mk, T('the pay of this month', 'رواتب الشهر ده'))}
      ${cfgRow()}
      <div class="pm-sum">
        <div><small>${T('total net', 'إجمالي الصافي')}</small><b>${esc(S.money(totalNet))}</b></div>
        <div><small>${T('total deductions', 'إجمالي الخصومات')}</small><b class="ded">${esc(S.money(totalDed))}</b></div>
      </div>
      ${rows || `<p class="muted">${T('No one on the team yet.', 'مفيش موظفين لسه.')}</p>`}
      <div class="row wrap">
        <button class="btn" id="pay-share">${T('Share the month on WhatsApp', 'شير الشهر على واتساب')}</button>
        ${closed ? `<button class="btn" id="pay-open">${T('Open the month again', 'افتح الشهر تاني')}</button>` : `<button class="btn primary" id="pay-close">${T('Close the month', 'اقفل الشهر')}</button>`}
      </div>
      <p class="lg-msg" id="pay-msg"></p>
    </section>
    <section class="card tappable" id="pcfg-rules" role="button" tabindex="0">
      <h3>${T('How the money is worked out', 'الحساب بيتعمل إزاي')}</h3>
      <ul class="rules">
        <li>${T('A month counts as ' + S.paySet().monthDays + ' working days, a day as ' + S.paySet().hours + ' hours, and ' + dayName(S.paySet().restDay) + ' is the day off.', 'الشهر ' + S.ar(S.paySet().monthDays) + ' يوم شغل، واليوم ' + S.ar(S.paySet().hours) + ' ساعات، والراحة يوم ' + dayName(S.paySet().restDay) + '.')}</li>
        <li>${T('A monthly wage is the month as it is; the worked days are shown next to it, not multiplied by it.', 'الأجر الشهري هو الشهر زي ما هو، وأيام الحضور بتتعرض جنبه مش بتتضرب فيه.')}</li>
        <li>${T('A daily wage is the days that were actually recorded in the attendance.', 'الأجر اليومي هو الأيام اللي اتسجلت فعلاً في الحضور.')}</li>
        <li>${T('An absence costs one day of the wage; lateness costs the hour pro rata (the day divided by the hours).', 'الغياب بيتخصم بيوم من الأجر، والتأخير بالساعة (اليوم على عدد الساعات).')}</li>
        <li>${T('Nothing is deducted by itself: the app suggests, and you add it from the deductions tab.', 'مفيش خصم بيتحسب لوحده: التطبيق بيقترح، وانت بتضيفه من تاب الخصومات.')}</li>
      </ul>
      <p class="muted small tap-hint">${T('Tap here to change these numbers', 'دوس هنا عشان تغيّر الأرقام دي')}</p>
    </section>`;

    wireMonth(body);
    wireCfg(body);
    SAD.$$('[data-slip]', body).forEach((b) => b.addEventListener('click', () => payslip(b.dataset.slip)));
    const share = $('#pay-share', body);
    if (share) share.addEventListener('click', () => shareMonth(mk));
    const closeBtn = $('#pay-close', body);
    if (closeBtn) closeBtn.addEventListener('click', () => closeMonth(mk));
    const openBtn = $('#pay-open', body);
    if (openBtn) openBtn.addEventListener('click', () => openMonth(mk));
  }

  /* ---------- the payslip ---------- */
  function slipLines(e, mk) {
    const c = compute(e, mk);
    const out = [];
    out.push({ k: T('Wage', 'الأجر'), v: (S.wageType(e) === 'day' ? T('daily', 'يومي') : T('monthly', 'شهري')) + ' ' + S.money(e.wage) });
    /* a line prints only when it carries something: no zero days, no zero deduction, no empty row */
    if (c.days) out.push({ k: T('Days worked', 'أيام الحضور'), v: S.daysTxt(c.days) });
    const mks = S.marksIn(e.id, mk), nAbs = mks.filter((x) => x.s === 'absent').length, nLv = mks.filter((x) => x.s === 'leave').length;
    if (nAbs) out.push({ k: T('Days marked absent', 'أيام الغياب المسجلة'), v: S.daysTxt(nAbs) });
    if (nLv) out.push({ k: T('Days marked on leave', 'أيام الإجازة المسجلة'), v: S.daysTxt(nLv) });
    if (S.wageType(e) === 'day') out.push({ k: T('Day rate', 'قيمة اليوم'), v: S.money(c.dr) });
    out.push({ k: T('Total', 'الإجمالي'), v: S.money(c.gross), strong: true });
    const lineOf = (d) => {
      const extra = d.days ? ' (' + S.daysTxt(d.days) + ')' : d.mins ? ' (' + S.dur(d.mins * 60000) + ')' : '';
      const nm = d.note && d.note !== dtypeName(d.type) ? ' — ' + d.note : '';
      return dtypeName(d.type) + extra + nm;
    };
    const adds = c.list.filter((d) => d.type === 'bonus'), deds = c.list.filter((d) => d.type !== 'bonus');
    adds.forEach((d) => out.push({ k: lineOf(d), v: '+\u00A0' + S.money(d.amount), add: true }));
    if (adds.length > 1) out.push({ k: T('Total additions', 'إجمالي الإضافات'), v: '+\u00A0' + S.money(c.addTotal), add: true, strong: true });
    deds.forEach((d) => out.push({ k: lineOf(d), v: '-\u00A0' + S.money(d.amount), ded: true }));
    if (c.dedTotal && deds.length > 1) out.push({ k: T('Total deductions', 'إجمالي الخصم'), v: '-\u00A0' + S.money(c.dedTotal), ded: true, strong: true });
    out.push({ k: T('Net', 'الصافي'), v: S.money(c.net), net: true });
    return { c: c, lines: out };
  }

  async function payslip(id) {
    const e = S.emp(id); if (!e) return;
    const mk = curMonth();
    const built = slipLines(e, mk);
    const r = S.ratingOf(id);
    const rows = built.lines.map((l) => `<div class="sl${l.net ? ' net' : ''}${l.ded ? ' ded' : ''}${l.add ? ' add' : ''}"><span>${esc(l.k)}</span><b>${esc(l.v)}</b></div>`).join('');
    const val = await SAD.modal({
      title: T('Payslip', 'قسيمة راتب'),
      wide: true,
      html: `<div class="slip">
        <div class="sl-h"><b>${esc(e.name)}</b><small class="muted">${esc(S.roleName(e.role))} · ${esc(monthLabel(mk))}</small></div>
        ${rows}
        ${(!built.c.days && !built.c.list.length && !S.marksIn(id, mk).length) ? `<p class="muted small">${T('Nothing is written for this month: no attendance, no day marks, no deduction or addition. It prints only if you press Print.', 'مفيش حاجة مكتوبة للشهر ده: لا حضور ولا أيام ولا خصم ولا إضافة. الورقة بتتطبع بس لو دوست طباعة.')}</p>` : ''}
        <div class="sl-rate">${T('Customer rating', 'تقييم العملاء')}: <b class="strs" dir="ltr">${esc(S.starsTxt(r.avg))}</b> ${esc(S.rateLine(id))}</div>
        <p class="muted small">${T('The rating is shown next to the pay for the incentive. It does not change the numbers by itself.', 'التقييم بيتعرض جنب الراتب للحافز. مش بيغيّر الأرقام لوحده.')}</p>
      </div>`,
      buttons: [{ label: T('Close', 'اقفل'), value: false }, { label: T('Print', 'طباعة'), value: 'print' }, { label: T('Share on WhatsApp', 'شير على واتساب'), value: 'wa', primary: true }]
    });
    if (val === 'wa') shareText(slipText(e, mk, built));
    if (val === 'print') printSlip(e, mk, built, r);
  }

  /* the payslip on paper: a staff sheet. It carries the wage and the deductions, so it says on its
     face that it stays in the workshop, and it carries the workshop's signature line, never a
     customer's. A line with no amount prints nothing. */
  function printSlip(e, mk, built, r) {
    const set = SAD.db.settings || {};
    const rows = built.lines.map((l) => `<tr><td>${esc(l.k)}</td><td class="amt">${l.v}</td></tr>`).join('');
    const box = document.createElement('section');
    box.className = 'card report'; box.id = 'slip-sheet';
    box.innerHTML = `<h1>${T('Payslip', 'قسيمة راتب')}</h1>
      <p>${SAD.fmtDatePaper ? SAD.fmtDatePaper(Date.now()) : esc(new Date().toLocaleString())}</p>
      <p class="rep-shop">${SAD.shopAvatar ? SAD.shopAvatar('rep-av') : ''}<span><b>${T('Workshop', 'الورشة')}:</b> ${esc(set.workshop || '-')}${set.phone ? ' · <bdi>' + esc(SAD.latinDigits(set.phone)) + '</bdi>' : ''}${set.address ? '<br>' + esc(set.address) : ''}</span></p>
      <p><b>${T('Employee', 'الموظف')}:</b> ${esc(e.name)} · ${esc(S.roleName(e.role))}</p>
      <p><b>${T('Month', 'الشهر')}:</b> ${esc(monthLabel(mk))}</p>
      <p class="muted small">${T('Staff sheet: it carries the wage and the deductions. It stays inside the workshop and is never handed to a customer.', 'ورقة موظفين: فيها الراتب والخصومات. فبتفضل جوه الورشة وعمرها ما تتسلم لعميل.')}</p>
      <table class="rtab"><colgroup><col style="width:64%"><col style="width:36%"></colgroup><thead><tr><th>${T('Item', 'البيان')}</th><th class="amt">${T('Amount', 'المبلغ')}</th></tr></thead><tbody>${rows}</tbody></table>
      ${r && r.n ? `<p>${T('Customer rating', 'تقييم العملاء')}: <bdi dir="ltr">${esc(S.starsTxt(r.avg))}</bdi> ${esc(S.rateLine(e.id))}</p>` : ''}
      ${SAD.sign ? SAD.sign.reportHTML('slip-' + e.id, 'slip', { cust: false }) : ''}
      <p class="muted small">${T('The numbers on this sheet are the workshop\'s own: the app adds them up and keeps no wage of its own.', 'الأرقام اللي في الورقة دي بتاعة الورشة. التطبيق بيجمعها وبس، ومالوش رقم من عنده.')}</p>`;
    SAD.printSheet(box);
  }

  function slipText(e, mk, built) {
    const L = [];
    L.push(T('Payslip', 'قسيمة راتب') + ' - ' + monthLabel(mk));
    L.push(e.name + ' - ' + S.roleName(e.role));
    L.push('');
    built.lines.forEach((l) => L.push(l.k + ': ' + l.v));
    const r = S.ratingOf(e.id);
    if (r.n) L.push(T('Customer rating', 'تقييم العملاء') + ': ' + S.rateTxt(r));
    L.push('');
    L.push('Smart Auto Doctor');
    return L.join('\n');
  }

  function shareText(text) {
    const url = 'https://wa.me/?text=' + encodeURIComponent(text);
    try { window.open(url, '_blank'); } catch (e) { location.href = url; }
  }

  function shareMonth(mk) {
    const list = S.list();
    if (!list.length) { SAD.toast(T('No one on the team yet.', 'مفيش موظفين لسه.'), 'bad'); return; }
    const L = [];
    L.push(T('Payroll', 'رواتب') + ' ' + monthLabel(mk));
    let net = 0;
    list.forEach((e) => {
      const c = compute(e, mk);
      net += c.net;
      L.push('• ' + e.name + ': ' + S.money(c.net) + (c.dedTotal > 0 ? ' (' + T('after', 'بعد') + ' ' + S.money(c.dedTotal) + ' ' + T('deductions', 'خصومات') + ')' : ''));
    });
    L.push('');
    L.push(T('Total net', 'إجمالي الصافي') + ': ' + S.money(net));
    L.push(T('Team', 'عدد الفريق') + ': ' + (SAD.lang === 'ar' ? S.ar(list.length) : list.length));
    L.push('Smart Auto Doctor');
    shareText(L.join('\n'));
  }

  /* ---------- closing the month ---------- */
  async function closeMonth(mk) {
    const ok = await SAD.modal({
      title: T('Close ' + monthLabel(mk) + '?', 'أقفل شهر ' + monthLabel(mk) + '؟'),
      html: `<p>${T('The pay of this month is written down as it stands now, and no deduction or rating can change it after that. You can open it again at any time.', 'رواتب الشهر بتتسجل زي ما هي دلوقتي، ومفيش خصم أو تعديل يغيّرها بعد كده. وتقدر تفتحه تاني في أي وقت.')}</p>`,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Close the month', 'اقفل الشهر'), value: true, primary: true }]
    });
    if (!ok) return;
    const lines = {};
    S.list().forEach((e) => {
      const c = compute(e, mk);
      lines[e.id] = { name: e.name, days: c.days, gross: Math.round(c.gross * 100) / 100, ded: Math.round(c.dedTotal * 100) / 100, add: Math.round((c.addTotal || 0) * 100) / 100, net: Math.round(c.net * 100) / 100 };
    });
    SAD.db.payroll = SAD.db.payroll || {};
    SAD.db.payroll[mk] = { closed: true, at: Date.now(), lines: lines };
    SAD.save();
    SAD.audit({ module: 'staff', action: 'قفل شهر رواتب', oldValue: '-', newValue: mk });
    SAD.toast(T('The month is closed', 'الشهر اتقفل'));
    SAD.render();
  }
  async function openMonth(mk) {
    const ok = await SAD.modal({
      title: T('Open ' + monthLabel(mk) + ' again?', 'أفتح شهر ' + monthLabel(mk) + ' تاني؟'),
      html: `<p>${T('The written numbers go away and the screen goes back to counting from the attendance and the deductions.', 'الأرقام المسجلة بتتشال والشاشة ترجع تحسب من الحضور والخصومات.')}</p>`,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Open it', 'افتحه'), value: true, primary: true }]
    });
    if (!ok) return;
    if (SAD.db.payroll) delete SAD.db.payroll[mk];
    SAD.save();
    SAD.audit({ module: 'staff', action: 'فتح شهر رواتب', oldValue: mk, newValue: '-' });
    SAD.toast(T('The month is open again', 'الشهر اتفتح تاني'));
    SAD.render();
  }

  /* ---------- tab 4: the deductions ---------- */
  function deductions(body) {
    const mk = curMonth();
    const list = S.list();
    const closed = isClosed(mk);

    const sug = [];
    list.forEach((e) => suggestions(e, mk).forEach((s) => sug.push({ e: e, s: s })));
    const sugRows = sug.map((x) => {
      const label = x.s.type === 'absence'
        ? T('Absent ' + (x.s.days === 1 ? '1 day' : x.s.days + ' days') + ' with no attendance', 'غياب ' + SAD.arCount(x.s.days, { one: 'يوم واحد', two: 'يومين', few: 'أيام', many: 'يوم' }) + ' من غير حضور')
        : T('Late ' + Math.round(x.s.mins) + ' minutes this month', 'تأخير ' + S.ar(Math.round(x.s.mins)) + ' دقيقة الشهر ده');
      return `<div class="dg">
        <div class="dg-t"><b>${esc(x.e.name)}</b><small>${esc(label)}</small></div>
        <b class="dg-a">${esc(S.money(x.s.amount))}</b>
        ${x.s.added || closed ? `<span class="chip">${T('added', 'متضاف')}</span>` : `<button class="btn sm" data-add="${esc(x.e.id)}" data-type="${x.s.type}" data-days="${x.s.days || 0}" data-mins="${x.s.mins || 0}">${T('Add', 'ضيف')}</button>`}
      </div>`;
    }).join('');

    const rows = S.deductions().filter((d) => d.month === mk).sort((a, b) => b.ts - a.ts).map((d) => {
      const extra = d.days ? ' · ' + S.daysTxt(d.days) : d.mins ? ' · ' + S.dur(d.mins * 60000) : '';
      return `<div class="dg">
        <div class="dg-t"><b>${esc(S.empName(d.staffId))}</b><small>${esc(dtypeName(d.type))}${esc(extra)}${d.note ? ' · ' + esc(d.note) : ''}</small></div>
        <b class="dg-a${d.type === 'bonus' ? '' : ' ded'}">${d.type === 'bonus' ? '+' : '-'}&#160;${esc(S.money(d.amount))}</b>
        ${closed ? '' : `<button class="btn sm" data-un="${esc(d.id)}">${T('Remove', 'شيل')}</button>`}
      </div>`;
    }).join('');

    body.innerHTML = `<section class="card">
      ${monthBar(mk, T('deductions of this month', 'خصومات الشهر ده'))}
      ${cfgRow()}
      <h3>${T('What the app suggests', 'اللي التطبيق بيقترحه')}</h3>
      <p class="muted small">${T('Counted from the attendance: days with no check-in at all, and the minutes after the shift start. Nothing is taken off the pay until you press Add.', 'محسوب من الحضور: الأيام اللي مفيش فيها حضور خالص، والدقايق اللي بعد بداية الشغل. مفيش حاجة بتتخصم من الراتب غير لما تدوس ضيف.')}</p>
      ${sugRows || `<p class="muted">${T('Nothing to suggest this month.', 'مفيش حاجة تتقترح الشهر ده.')}</p>`}
    </section>

    <section class="card">
      <h3>${T('Deductions and additions on ' + monthLabel(mk), 'خصومات وإضافات ' + monthLabel(mk))}</h3>
      ${closed ? `<p class="note warn">${T('This month is closed. Open it again from the pay tab to change a deduction.', 'الشهر ده مقفول. افتحه تاني من تاب الرواتب عشان تعدّل خصم.')}</p>` : ''}
      ${rows || `<p class="muted">${T('Nothing has been added this month.', 'مفيش حاجة متضافة الشهر ده.')}</p>`}
    </section>

    ${list.length && !closed ? `<section class="card">
      <h3>${T('Add a deduction or an addition', 'ضيف خصم أو إضافة')}</h3>
      <div class="row wrap">
        <label>${T('Who', 'مين')}<select id="dd-who">${list.map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select></label>
        <label>${T('Type', 'النوع')}<select id="dd-type">${DTYPES.map((d) => `<option value="${d[0]}">${T(d[1], d[2])}</option>`).join('')}</select></label>
        <label id="dd-val-l">${T('Days', 'عدد الأيام')}<input id="dd-val" type="number" inputmode="decimal" min="0" step="1" value="1"></label>
      </div>
      <p class="muted small" id="dd-hint"></p>
      <div class="row wrap">
        <label class="full">${T('Note (optional)', 'ملاحظة (اختياري)')}<input id="dd-note" autocomplete="off" placeholder="${T('What it was for', 'الخصم كان على إيه')}"></label>
      </div>
      <div class="row wrap"><button class="btn primary" id="dd-add">${T('Add it', 'ضيفه')}</button></div>
      <p class="lg-msg" id="dd-msg"></p>
    </section>` : ''}`;

    wireMonth(body);
    wireCfg(body);

    SAD.$$('[data-add]', body).forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.add, type = b.dataset.type;
      const days = Number(b.dataset.days) || 0, mins = Number(b.dataset.mins) || 0;
      const e = S.emp(id); if (!e) return;
      const amount = type === 'absence' ? days * S.dayRate(e) : (mins / 60) * S.hourRate(e);
      addDed(id, type, amount, { days: days || null, mins: mins || null });
    }));
    SAD.$$('[data-un]', body).forEach((b) => b.addEventListener('click', async () => {
      const d = S.deductions().find((x) => x.id === b.dataset.un); if (!d) return;
      const ok = await SAD.modal({
        title: T('Remove this deduction?', 'أشيل الخصم ده؟'),
        html: `<p>${esc(S.empName(d.staffId))} — ${esc(dtypeName(d.type))} — ${esc(S.money(d.amount))}</p>`,
        buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Remove', 'شيل'), value: true, danger: true, primary: true }]
      });
      if (!ok) return;
      SAD.db.ded = S.deductions().filter((x) => x.id !== d.id); SAD.save();
      SAD.audit({ module: 'staff', action: 'حذف خصم', oldValue: S.empName(d.staffId) + ' ' + dtypeName(d.type), newValue: '-' });
      SAD.render();
    }));

    const typeSel = $('#dd-type', body), valIn = $('#dd-val', body), valLbl = $('#dd-val-l', body), hint = $('#dd-hint', body);
    if (!typeSel) return;
    const refresh = () => {
      const t = typeSel.value;
      const who = $('#dd-who', body).value;
      const e = S.emp(who);
      if (t === 'absence') {
        valLbl.childNodes[0].nodeValue = T('Days', 'عدد الأيام');
        valIn.step = '1'; valIn.min = '0';
        hint.textContent = e ? T('One day = ' + S.num(S.dayRate(e)) + ' EGP', 'اليوم = ' + S.money(S.dayRate(e))) : '';
      } else if (t === 'late') {
        valLbl.childNodes[0].nodeValue = T('Minutes', 'عدد الدقايق');
        valIn.step = '5'; valIn.min = '0';
        hint.textContent = e ? T('One hour = ' + S.num(S.hourRate(e)) + ' EGP', 'الساعة = ' + S.money(S.hourRate(e))) : '';
      } else {
        valLbl.childNodes[0].nodeValue = t === 'advance' ? T('Amount', 'المبلغ') : T('Amount', 'المبلغ');
        valIn.step = '1'; valIn.min = '0';
        hint.textContent = t === 'bonus' ? T('An amount added to the pay, in EGP.', 'مبلغ بيتضاف على الراتب، بالجنيه.') : T('The amount in EGP.', 'المبلغ بالجنيه.');
      }
      const v = Number(valIn.value) || 0;
      if (e && v > 0) {
        const amt = t === 'absence' ? v * S.dayRate(e) : t === 'late' ? (v / 60) * S.hourRate(e) : v;
        hint.textContent += ' · ' + T('it comes to ' + S.money(amt), 'يبقى ' + S.money(amt));
      }
    };
    typeSel.addEventListener('change', refresh);
    valIn.addEventListener('input', refresh);
    $('#dd-who', body).addEventListener('change', refresh);
    refresh();

    const msg = (t, ok) => { const m = $('#dd-msg', body); if (m) { m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad'); } };
    $('#dd-add', body).addEventListener('click', () => {
      const who = $('#dd-who', body).value, t = typeSel.value, v = Number(valIn.value) || 0;
      const note = ($('#dd-note', body).value || '').trim();
      const e = S.emp(who);
      if (!e) { msg(T('Pick someone first.', 'اختار حد الأول.'), false); return; }
      if (v <= 0) { msg(T('Write a number bigger than zero.', 'اكتب رقم أكبر من صفر.'), false); return; }
      if (t === 'absence') addDed(who, t, v * S.dayRate(e), { days: v, note: note });
      else if (t === 'late') addDed(who, t, (v / 60) * S.hourRate(e), { mins: v, note: note });
      else addDed(who, t, v, { note: note });
    });
  }

  SAD.payroll = { salaries: salaries, deductions: deductions, compute: compute, suggestions: suggestions, monthLabel: monthLabel, curMonth: curMonth, isClosed: isClosed };
})();
