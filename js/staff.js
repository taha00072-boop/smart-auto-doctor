/* Staff and attendance for the workshop: the team, a check-in and a check-out with the real
   time on it, the hours that come out of that, and a fault report written on every job.
   Everything stays on this phone, like the rest of the workshop screens. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  const staff = () => (SAD.db.staff = SAD.db.staff || []);
  const att = () => (SAD.db.att = SAD.db.att || []);
  const jobs = () => (SAD.db.jobs = SAD.db.jobs || []);
  const ROLES = [['tech', 'Technician', 'فني'], ['helper', 'Helper', 'مساعد'], ['front', 'Front desk', 'استقبال'], ['manager', 'Workshop manager', 'مدير ورشة']];
  const roleName = (k) => { const r = ROLES.find((x) => x[0] === k); return r ? T(r[1], r[2]) : T('Technician', 'فني'); };
  const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const todayKey = () => dayKey(Date.now());
  const tOf = (ts) => { try { return SAD.fmtReportDate(ts).time; } catch (e) { return new Date(ts).toTimeString().slice(0, 5); } };
  const dOf = (ts) => { try { return SAD.fmtReportDate(ts).day; } catch (e) { return dayKey(ts); } };
  const ar = (n) => (SAD.arNum ? SAD.arNum(n) : n);
  const dur = (ms) => {
    const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60), r = m % 60;
    if (SAD.lang === 'ar') return (h ? ar(h) + ' س ' : '') + ar(r) + ' د';
    return (h ? h + 'h ' : '') + r + 'm';
  };
  const empName = (id) => { const e = staff().find((x) => x.id === id); return e ? e.name : ''; };
  const openShift = (id) => att().filter((a) => a.staffId === id && !a.out).sort((a, b) => b.in - a.in)[0] || null;
  const todayShifts = (id) => att().filter((a) => a.staffId === id && dayKey(a.in) === todayKey()).sort((a, b) => a.in - b.in);
  const minsToday = (id) => todayShifts(id).reduce((s, a) => s + ((a.out || Date.now()) - a.in), 0);

  function checkIn(id) {
    const e = staff().find((x) => x.id === id); if (!e) return;
    if (openShift(id)) { SAD.toast(T('He is already checked in.', 'عنده حضور مفتوح أصلاً.'), 'bad'); return; }
    const rec = { id: SAD.uid(), staffId: id, name: e.name, in: Date.now(), out: null };
    att().push(rec); SAD.save();
    SAD.audit({ module: 'staff', action: 'حضور', oldValue: '-', newValue: e.name + ' ' + tOf(rec.in) });
    SAD.toast(T('Checked in at ' + tOf(rec.in), 'تم تسجيل الحضور ' + tOf(rec.in)));
    SAD.render();
  }
  function checkOut(id) {
    const rec = openShift(id); if (!rec) return;
    rec.out = Date.now(); SAD.save();
    SAD.audit({ module: 'staff', action: 'انصراف', oldValue: '-', newValue: rec.name + ' ' + tOf(rec.out) + ' (' + dur(rec.out - rec.in) + ')' });
    SAD.toast(T('Checked out at ' + tOf(rec.out) + ' - ' + dur(rec.out - rec.in), 'تم تسجيل الانصراف ' + tOf(rec.out) + ' — ' + dur(rec.out - rec.in)));
    SAD.render();
  }

  /* ---------- the staff and attendance screen ---------- */
  V.staff = function (root) {
    const list = staff();
    const rows = list.map((e) => {
      const open = openShift(e.id);
      const shifts = todayShifts(e.id);
      const done = shifts.filter((s) => s.out);
      const first = shifts[0], last = done[done.length - 1];
      let line = '', act = '';
      if (open) {
        line = T('In at ' + tOf(open.in) + ' - on the clock', 'حضر ' + tOf(open.in) + ' — لسه في الورشة');
        act = `<button class="btn primary" data-out="${esc(e.id)}">${T('Check out', 'تسجيل انصراف')}</button>`;
      } else if (done.length) {
        line = T('In ' + tOf(first.in) + ' - out ' + tOf(last.out) + ' - ' + dur(minsToday(e.id)), 'من ' + tOf(first.in) + ' لـ ' + tOf(last.out) + ' — ' + dur(minsToday(e.id)));
        act = `<button class="btn sm" data-in="${esc(e.id)}">${T('Another shift', 'شيفت تاني')}</button>`;
      } else {
        line = T('Not checked in yet today.', 'لسه ما حضرش النهاردة.');
        act = `<button class="btn primary" data-in="${esc(e.id)}">${T('Check in', 'تسجيل حضور')}</button>`;
      }
      const chip = open ? `<span class="chip good">${T('in the workshop', 'في الورشة')}</span>` : done.length ? `<span class="chip">${T('done today', 'خلص النهاردة')}</span>` : `<span class="chip warn">${T('not yet', 'لسه')}</span>`;
      return `<div class="st-row">
        <div class="st-h"><b>${esc(e.name)}</b>${chip}</div>
        <p class="muted small">${esc(roleName(e.role))}${e.phone ? ' · <bdi dir="ltr">' + esc(e.phone) + '</bdi>' : ''}</p>
        <p class="small">${esc(line)}</p>
        <div class="row wrap">${act}</div>
      </div>`;
    }).join('');

    /* the last seven days, per person: how many days he came and the hours that came out of it */
    const from = Date.now() - 6 * 86400000;
    const week = list.map((e) => {
      const recs = att().filter((a) => a.staffId === e.id && a.in >= from);
      const total = recs.reduce((s, a) => s + ((a.out || Date.now()) - a.in), 0);
      const days = new Set(recs.map((a) => dayKey(a.in))).size;
      return { name: e.name, days: days, total: total, n: recs.length };
    }).filter((x) => x.n);

    root.innerHTML = `<h1>${T('Staff and attendance', 'الموظفين والحضور')}</h1>
    <section class="card">
      <div class="row between wrap"><h3>${T('Today', 'النهاردة')}</h3><span class="chip">${esc(dOf(Date.now()))}</span></div>
      <p class="muted small">${T('The time is the time on this phone when you press the button, and it is written down with the name: nobody can change it afterwards from this screen.', 'الوقت هو وقت الموبايل لحظة ما تدوس، وبيتكتب مع الاسم: مفيش حد يعدّله بعد كده من الشاشة دي.')}</p>
      ${rows || `<p class="muted">${T('No one on the team yet. Add the first one below.', 'مفيش موظفين لسه. ضيف أول واحد من تحت.')}</p>`}
    </section>

    <section class="card">
      <h3>${T('Add someone to the team', 'ضيف واحد للفريق')}</h3>
      <div class="row wrap">
        <label>${T('Name', 'الاسم')}<input id="st-name" autocomplete="off" placeholder="${T('Full name', 'الاسم بالكامل')}"></label>
        <label>${T('Phone (optional)', 'التليفون (اختياري)')}<input id="st-phone" autocomplete="off" inputmode="tel" dir="ltr"></label>
        <label>${T('Job', 'الوظيفة')}<select id="st-role">${ROLES.map((r) => `<option value="${r[0]}">${T(r[1], r[2])}</option>`).join('')}</select></label>
      </div>
      <div class="row wrap"><button class="btn primary" id="st-add">${T('Add', 'ضيف')}</button></div>
      <p class="lg-msg" id="st-msg"></p>
    </section>

    ${list.length ? `<section class="card">
      <h3>${T('The team', 'الفريق')}</h3>
      ${list.map((e) => `<div class="row between wrap st-line"><span>${esc(e.name)} <span class="muted small">· ${esc(roleName(e.role))}</span></span><button class="btn sm danger" data-del="${esc(e.id)}">${T('Remove', 'شيل')}</button></div>`).join('')}
      <p class="muted small">${T('Removing someone keeps his old attendance and job records under his name: the history is not erased.', 'لو شلت حد، حضوره وأعطاله القديمة بتفضل باسمه: السجل مش بيتمسح.')}</p>
    </section>` : ''}

    ${week.length ? `<section class="card">
      <h3>${T('The last 7 days', 'آخر ٧ أيام')}</h3>
      <div class="tablewrap"><table><thead><tr><th>${T('Name', 'الاسم')}</th><th>${T('Days', 'أيام')}</th><th>${T('Hours', 'الساعات')}</th></tr></thead><tbody>
      ${week.map((w) => `<tr><td>${esc(w.name)}</td><td>${ar(w.days)}</td><td>${esc(dur(w.total))}</td></tr>`).join('')}
      </tbody></table></div></section>` : ''}
    <div style="height:88px"></div>`;

    SAD.$$('[data-in]', root).forEach((b) => b.addEventListener('click', () => checkIn(b.dataset.in)));
    SAD.$$('[data-out]', root).forEach((b) => b.addEventListener('click', () => checkOut(b.dataset.out)));
    const msg = (t, ok) => { const m = $('#st-msg', root); if (m) { m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad'); } };
    $('#st-add', root).addEventListener('click', () => {
      const name = ($('#st-name', root).value || '').trim();
      const phone = ($('#st-phone', root).value || '').trim();
      const role = $('#st-role', root).value;
      if (!name) { msg(T('Write the name first.', 'اكتب الاسم الأول.'), false); return; }
      if (staff().some((x) => x.name === name)) { msg(T('There is already someone with that name.', 'في واحد بنفس الاسم بالفعل.'), false); return; }
      staff().push({ id: SAD.uid(), name: name, phone: phone, role: role, ts: Date.now() });
      SAD.save(); SAD.audit({ module: 'staff', action: 'إضافة موظف', oldValue: '-', newValue: name + ' / ' + roleName(role) });
      SAD.toast(T('Added', 'اتضاف')); SAD.render();
    });
    SAD.$$('[data-del]', root).forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.del, name = empName(id);
      const ok = await SAD.modal({
        title: T('Remove ' + name + '?', 'أشيل ' + name + '؟'),
        html: `<p>${T('He will not appear in today\'s list any more. His old attendance and jobs stay under his name.', 'هيختفي من قايمة النهاردة. حضوره وأعطاله القديمة بتفضل باسمه.')}</p>`,
        buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Remove', 'شيل'), value: true, primary: true }]
      });
      if (!ok) return;
      SAD.db.staff = staff().filter((x) => x.id !== id); SAD.save();
      SAD.audit({ module: 'staff', action: 'حذف موظف', oldValue: name, newValue: '-' });
      SAD.render();
    }));
  };

  /* ---------- the fault report on every job ---------- */
  V.jobs = function (root) {
    const list = staff();
    const cars = SAD.db.vehicles.slice();
    const rows = jobs().slice().sort((a, b) => b.ts - a.ts).map((j) => `<div class="jb">
      <div class="row between wrap"><b>${esc(j.title)}</b>${j.status === 'done' ? `<span class="chip good">${T('closed', 'خلص')}</span>` : `<span class="chip warn">${T('open', 'مفتوح')}</span>`}</div>
      <p class="muted small">${esc(j.name)}${j.car ? ' · ' + esc(j.car) : ''} · ${esc(dOf(j.ts))} · ${esc(tOf(j.ts))}</p>
      <p class="small jb-f">${esc(j.fault)}</p>
      <div class="row wrap"><button class="btn sm" data-tog="${esc(j.id)}">${j.status === 'done' ? T('Reopen', 'رجّعه مفتوح') : T('Close the job', 'اقفل الشغلانة')}</button></div>
    </div>`).join('');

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
      : `<p class="note warn">${T('Add someone to the team first, so every fault is written under a name.', 'ضيف حد للفريق الأول، عشان كل عطل يتكتب باسم.')}</p><a class="btn" href="#/staff">${T('Staff and attendance', 'الموظفين والحضور')}</a>`}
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
    SAD.$$('[data-tog]', root).forEach((b) => b.addEventListener('click', () => {
      const j = jobs().find((x) => x.id === b.dataset.tog); if (!j) return;
      j.status = j.status === 'done' ? 'open' : 'done'; j.closed = j.status === 'done' ? Date.now() : null;
      SAD.save(); SAD.render();
    }));
  };

  SAD.staff = { list: staff, attendance: att, jobs: jobs, checkIn: checkIn, checkOut: checkOut, dur: dur };
  if (SAD.addTile) {
    SAD.addTile('staff', 'staff', 'Staff and attendance', 'الموظفين والحضور', 'Check-in, check-out, hours', 'حضور وانصراف وساعات');
    SAD.addTile('jobs', 'clipboard', 'Faults on jobs', 'أعطال الشغل', 'A fault report on every job', 'تقرير عطل على كل شغلانة');
  }
  if (SAD.routes && SAD.routes.def) {
    SAD.routes.def('staff', { icon: 'staff', en: 'Staff and attendance', ar: 'الموظفين والحضور', subEn: 'Check-in, check-out, hours', subAr: 'حضور وانصراف وساعات', group: 'shop' });
    SAD.routes.def('jobs', { icon: 'clipboard', en: 'Faults on jobs', ar: 'أعطال الشغل', subEn: 'A fault report on every job', subAr: 'تقرير عطل على كل شغلانة', group: 'shop' });
  }
})();
