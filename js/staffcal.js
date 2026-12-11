/* One month per person, day by day: present, absent or on leave, with the time in and the time out.
   Whatever the owner writes here is what the pay counts. Nothing is filled in for him. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc;
  const S = SAD.staff;
  let WHO = '', MONTH = '';
  const STATUS = { present: ['Present', 'حضر', '✓'], absent: ['Absent', 'غاب', '✕'], leave: ['On leave', 'إجازة', '–'] };
  const stName = (k) => T(STATUS[k][0], STATUS[k][1]);
  const MN = {
    ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  };
  const label = (mk) => { const p = mk.split('-'); return (SAD.lang === 'ar' ? MN.ar : MN.en)[+p[1] - 1] + ' ' + (SAD.lang === 'ar' ? S.ar(p[0]) : p[0]); };
  const shift = (mk, d) => { const p = mk.split('-'), dt = new Date(+p[0], +p[1] - 1 + d, 1); return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); };
  const pad = (n) => String(n).padStart(2, '0');
  const hm = (ts) => { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const dayRecs = (id, dk) => S.attendance().filter((a) => a.staffId === id && S.dayKey(a.in) === dk).sort((a, b) => a.in - b.in);
  const at = (dk, t) => { const p = dk.split('-'), q = (t || '').split(':'); return new Date(+p[0], +p[1] - 1, +p[2], +q[0] || 0, +q[1] || 0).getTime(); };
  const closed = (mk) => SAD.payroll && SAD.payroll.isClosed(mk);

  function mount(host) {
    const list = S.list();
    if (!list.length) { host.innerHTML = `<h3>${T('This month, day by day', 'الشهر ده، يوم بيوم')}</h3><p class="muted">${T('No one on the team yet.', 'مفيش موظفين لسه.')}</p>`; return; }
    if (!list.some((e) => e.id === WHO)) WHO = list[0].id;
    if (!MONTH) MONTH = S.monthKey(Date.now());
    const e = S.emp(WHO), mk = MONTH, p = mk.split('-'), y = +p[0], m = +p[1];
    const first = new Date(y, m - 1, 1), len = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 1) % 7; /* the week starts on Saturday */
    const wd = [6, 0, 1, 2, 3, 4, 5].map((i) => new Date(2023, 0, 1 + i).toLocaleDateString(SAD.lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short' }));
    const today = S.todayKey();
    const cnt = { present: 0, absent: 0, leave: 0 };
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="sc-c sc-e"></span>';
    for (let d = 1; d <= len; d++) {
      const dk = mk + '-' + pad(d), mark = S.markOf(WHO, dk), recs = dayRecs(WHO, dk);
      let st = mark ? mark.s : (recs.length ? 'present' : ''), derived = !mark && recs.length;
      if (S.workedDays(WHO, mk).has(dk) && !mark) st = 'present';
      if (st) cnt[st]++;
      const lastR = recs[recs.length - 1], t = recs.length ? '<span>' + hm(recs[0].in) + '</span>' + (lastR.out ? '<span>' + hm(lastR.out) + '</span>' : '') : '';
      cells += `<button type="button" class="sc-c${st ? ' ' + st : ''}${derived ? ' derived' : ''}${dk === today ? ' today' : ''}" data-day="${dk}" aria-label="${esc(dk + (st ? ' ' + stName(st) : ''))}"><b>${esc(S.ar(d))}</b><i>${st ? STATUS[st][2] : ''}</i><small dir="ltr">${t}</small></button>`;
    }
    host.innerHTML = `<h3>${T('This month, day by day', 'الشهر ده، يوم بيوم')}</h3>
      <p class="muted small">${T('Tap a day to write that he came, did not come, or was on leave, with the times. What you write here is what the pay counts.', 'دوس على اليوم واكتب إنه حضر أو غاب أو في إجازة، مع الأوقات. اللي بتكتبه هنا هو اللي الراتب بيحسبه.')}</p>
      <div class="row wrap"><label class="full">${T('Who', 'مين')}<select id="sc-who">${list.map((x) => `<option value="${esc(x.id)}"${x.id === WHO ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div>
      <div class="pm-bar"><button type="button" class="pm-nav" data-sc="-1" aria-label="${T('Previous month', 'الشهر اللي فات')}">‹</button>
        <div class="pm-t"><b>${esc(label(mk))}</b></div>
        <button type="button" class="pm-nav" data-sc="1" aria-label="${T('Next month', 'الشهر الجاي')}">›</button></div>
      <div class="sc-wd">${wd.map((w) => `<span>${esc(w)}</span>`).join('')}</div>
      <div class="sc-g">${cells}</div>
      <div class="row wrap sc-sum"><span class="chip good">${stName('present')} ${esc(S.ar(cnt.present))}</span><span class="chip bad">${stName('absent')} ${esc(S.ar(cnt.absent))}</span><span class="chip warn">${stName('leave')} ${esc(S.ar(cnt.leave))}</span></div>
      <p class="muted small">${T('A faded tick is a day that has check-ins but nothing written by you. A day with nothing at all stays empty, and the pay does not guess it.', 'العلامة الباهتة يوم فيه تسجيل حضور من غير ما تكتب انت حاجة. اليوم الفاضي فاضي، والراتب مش بيخمّن فيه.')}</p>`;
    $('#sc-who', host).addEventListener('change', (ev) => { WHO = ev.target.value; mount(host); });
    SAD.$$('[data-sc]', host).forEach((b) => b.addEventListener('click', () => { MONTH = shift(MONTH, Number(b.dataset.sc)); mount(host); }));
    SAD.$$('[data-day]', host).forEach((b) => b.addEventListener('click', () => editDay(host, b.dataset.day)));
  }

  async function editDay(host, dk) {
    const e = S.emp(WHO); if (!e) return;
    const mk = dk.slice(0, 7);
    if (closed(mk)) { SAD.toast(T('This month is closed. Open it again from the pay tab to change a day.', 'الشهر ده مقفول. افتحه تاني من تاب الرواتب عشان تعدّل يوم.'), 'bad'); return; }
    const mark = S.markOf(WHO, dk), recs = dayRecs(WHO, dk);
    const cur = mark ? mark.s : (recs.length ? 'present' : '');
    const tin = recs.length ? hm(recs[0].in) : '', last = recs[recs.length - 1];
    const tout = last && last.out ? hm(last.out) : '';
    const opts = [['', T('Not written', 'مش مكتوب')], ['present', stName('present')], ['absent', stName('absent')], ['leave', stName('leave')]];
    const val = await SAD.modal({
      title: e.name,
      html: `<p class="muted"><b>${esc(S.dOf(at(dk, '12:00')))}</b></p><div class="row wrap">
        <label class="full">${T('That day', 'اليوم ده')}<select id="sd-st">${opts.map((o) => `<option value="${o[0]}"${o[0] === cur ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>
        <label>${T('In', 'الحضور')}<input id="sd-in" type="time" value="${tin}" dir="ltr"></label>
        <label>${T('Out', 'الانصراف')}<input id="sd-out" type="time" value="${tout}" dir="ltr"></label>
      </div>
      <label class="full">${T('Note (optional)', 'ملاحظة (اختياري)')}<input id="sd-note" autocomplete="off" value="${esc(mark && mark.note || '')}"></label>
      <p class="muted small">${T('Absent or on leave clears the times of that day. A day on leave is not counted as an absence and is not paid as a worked day on a daily wage.', 'غياب أو إجازة بيمسح أوقات اليوم ده. يوم الإجازة مش بيتحسب غياب، ومش بيتحسب يوم شغل في الأجر اليومي.')}</p>
      <p class="lg-msg" id="sd-msg"></p>`,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Clear the day', 'امسح اليوم'), value: 'clear', danger: true }, { label: T('Save', 'احفظ'), value: true, primary: true }]
    });
    if (!val) return;
    const before = cur ? stName(cur) : '-';
    const dropRecs = () => { const ids = new Set(recs.map((r) => r.id)); SAD.db.att = S.attendance().filter((a) => !ids.has(a.id)); };
    const mm = S.marks(); mm[WHO] = mm[WHO] || {};
    if (val === 'clear') {
      dropRecs(); delete mm[WHO][dk];
    } else {
      const f = SAD.modalFields || {};
      const st = f['sd-st'] || '', ti = f['sd-in'] || '', to = f['sd-out'] || '', note = (f['sd-note'] || '').trim();
      if (ti && to && at(dk, to) < at(dk, ti)) { SAD.toast(T('The out time is before the in time.', 'وقت الانصراف قبل وقت الحضور.'), 'bad'); return; }
      if (to && !ti) { SAD.toast(T('Write the in time too.', 'اكتب وقت الحضور كمان.'), 'bad'); return; }
      if (ti && !to && dk !== S.todayKey()) { SAD.toast(T('Write the out time too.', 'اكتب وقت الانصراف كمان.'), 'bad'); return; }
      if (st === 'absent' || st === 'leave') { dropRecs(); }
      else if (ti) {
        dropRecs();
        SAD.db.att.push({ id: SAD.uid(), staffId: WHO, name: e.name, in: at(dk, ti), out: to ? at(dk, to) : null, manual: true });
      }
      if (st) mm[WHO][dk] = { s: st, note: note, ts: Date.now() }; else delete mm[WHO][dk];
      if (!mm[WHO][dk] && !st && !ti && !recs.length) { /* nothing to keep */ }
    }
    SAD.save();
    SAD.audit({ module: 'staff', action: 'تعديل يوم', oldValue: e.name + ' ' + dk + ' ' + before, newValue: val === 'clear' ? '-' : ((SAD.modalFields || {})['sd-st'] ? stName(SAD.modalFields['sd-st']) : '-') });
    SAD.toast(T('Saved', 'اتحفظ'));
    SAD.render();
  }

  SAD.staffcal = { mount: mount };
})();
