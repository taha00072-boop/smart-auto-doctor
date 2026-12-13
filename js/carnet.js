/* The car's notebook: licence, insurance, inspection, VIN and model year, each date with a
   reminder the owner sets himself (one day, two, three, a week, or any number he types).
   Everything is on this phone. In a browser the reminder fires while the app is open, and the screen
   says so. In the installed app the phone's own scheduler wakes it with the app closed
   (js/reminders.js), and the screen says that instead. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const vid = () => (SAD.vehicle() ? SAD.vehicle().id : 'none');
  const DOCS = [['licence', 'Licence', 'الترخيص'], ['insurance', 'Insurance', 'التأمين'], ['inspection', 'Inspection', 'الفحص']];
  const LEADS = [1, 2, 3, 7];
  const store = () => (SAD.db.carnet = SAD.db.carnet || {});
  const rec = () => (store()[vid()] = store()[vid()] || { vin: '', year: '', docs: {} });
  const doc = (k) => (rec().docs[k] = rec().docs[k] || { date: '', lead: 7 });
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const dayOf = (iso) => { if (!iso) return null; const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); if (!m) return null; return new Date(+m[1], +m[2] - 1, +m[3]).getTime(); };
  const days = (iso) => { const d = dayOf(iso); return d == null ? null : Math.round((d - today()) / 86400000); };
  const arDays = (n) => SAD.arCount(n, { one: 'يوم', two: 'يومين', few: 'أيام', many: 'يوم' });
  const fmtDays = (n) => n === 0 ? T('today', 'النهاردة')
    : n > 0 ? T(n + (n === 1 ? ' day left' : ' days left'), 'باقي ' + arDays(n))
    : T(Math.abs(n) + (Math.abs(n) === 1 ? ' day late' : ' days late'), 'فات ' + arDays(Math.abs(n)));
  const fmtDate = (iso) => { const d = dayOf(iso); if (d == null) return '-'; try { return SAD.fmtReportDate(iso + 'T12:00:00').day; } catch (e) { return iso; } };

  function due() {
    const out = [];
    Object.keys(store()).forEach((v) => {
      const r = store()[v]; if (!r || !r.docs) return;
      DOCS.forEach(([k, en, ar]) => {
        const d = r.docs[k]; if (!d || !d.date) return;
        const n = days(d.date); if (n == null) return;
        const lead = Number(d.lead) || 7;
        if (n <= lead) out.push({ vid: v, key: k, name: T(en, ar), date: d.date, n, lead });
      });
    });
    return out.sort((a, b) => a.n - b.n);
  }

  function remind() {
    const list = due(); if (!list.length) return;
    const key = new Date().toISOString().slice(0, 10);
    SAD.db.carnetSeen = SAD.db.carnetSeen || {};
    const fresh = list.filter((x) => (SAD.db.carnetSeen[x.vid + ':' + x.key] || '') !== key);
    if (!fresh.length) return;
    fresh.forEach((x) => { SAD.db.carnetSeen[x.vid + ':' + x.key] = key; });
    SAD.save && SAD.save();
    const first = fresh[0];
    const line = first.name + ': ' + fmtDays(first.n);
    if (SAD.toast) SAD.toast(line);
    try {
      if (window.Notification && Notification.permission === 'granted' && navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then((reg) => reg.showNotification('Smart Auto Doctor', { body: line, tag: 'carnet', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' })).catch(() => {});
      }
    } catch (e) { /* silent: the notification is a courtesy: the screen already shows the line */ }
  }
  SAD.carnet = { due: due, remind: remind, days: days };

  V.carnet = function (root) {
    const r = rec();
    const rows = DOCS.map(([k, en, ar]) => {
      const d = doc(k); const n = days(d.date);
      const lead = Number(d.lead) || 7;
      const st = n == null ? '' : n < 0 ? 'bad' : n <= lead ? 'warn' : 'good';
      const custom = LEADS.includes(lead) ? '' : lead;
      return `<div class="cn-doc">
        <div class="cn-h"><b>${T(en, ar)}</b>${n == null ? '' : `<span class="chip ${st}">${esc(fmtDays(n))}</span>`}</div>
        <div class="cn-row">
          <label>${T('Date', 'التاريخ')}<input type="date" data-cd="${k}" value="${esc(d.date || '')}"></label>
          <label>${T('Remind me before', 'نبّهني قبل')}
            <select data-cl="${k}">${LEADS.map((v) => `<option value="${v}" ${lead === v ? 'selected' : ''}>${T(v + (v === 1 ? ' day' : ' days'), arDays(v))}</option>`).join('')}<option value="custom" ${custom !== '' ? 'selected' : ''}>${T('Other…', 'رقم تاني…')}</option></select>
          </label>
          <label class="cn-custom" ${custom === '' ? 'hidden' : ''}>${T('Days', 'أيام')}<input type="number" min="1" max="365" inputmode="numeric" data-cc="${k}" value="${custom !== '' ? custom : ''}" placeholder="14"></label>
        </div>
        <p class="muted small">${d.date ? esc(fmtDate(d.date)) + ' · ' + T('reminder ' + lead + ' days before', 'التنبيه قبلها بـ' + arDays(lead)) : T('No date yet.', 'مفيش تاريخ لسه.')}</p>
      </div>`;
    }).join('');
    const perm = (window.Notification && Notification.permission) || 'default';
    root.innerHTML = `<h1>${T('The car\'s notebook', 'دفتر العربية')}</h1>
      <section class="card"><p>${T('Every paper the car carries, with the date on it, and a reminder you set yourself. All of it stays on this phone.', 'كل ورقة مع العربية وتاريخها، وتنبيه بتظبطه بنفسك. كله بيتخزن على التليفون ده.')}</p>
        <div class="row wrap"><label>${T('VIN (chassis number)', 'رقم الشاسيه')}<input id="cnvin" dir="ltr" maxlength="17" value="${esc(r.vin || '')}" placeholder="17 characters"></label>
        <label>${T('Model year', 'سنة الموديل')}<input id="cnyear" inputmode="numeric" maxlength="4" value="${esc(r.year || '')}" placeholder="2019"></label></div>
      </section>
      <section class="card"><h4>${T('Dates and reminders', 'المواعيد والتنبيهات')}</h4>${rows}</section>
      <section class="card"><h4>${T('The reminder on the phone', 'التنبيه على التليفون')}</h4>
        <p class="muted small">${SAD.reminders && SAD.reminders.native()
          ? T('In the installed app the phone wakes itself on the day, with the app closed, once you allow notifications. The dates are yours; nothing is sent anywhere.', 'جوه التطبيق المتسطّب الموبايل بيصحّي نفسه في اليوم، والتطبيق مقفول، بعد ما تسمح بالإشعارات. المواعيد بتاعتك، ومفيش حاجة بتتبعت لأي مكان.')
          : T('The reminder appears while the app is open, and on the phone if you allow notifications. In a browser nothing can wake the phone while the app is closed, and the app never promises that.', 'التنبيه بيظهر والتطبيق مفتوح، وعلى التليفون لو سمحت بالإشعارات. في المتصفح مفيش حاجة تصحّي التليفون والتطبيق مقفول، والتطبيق مش بيوعد بحاجة زي دي.')}</p>
        ${perm === 'granted' ? `<p class="muted small">${T('Notifications are allowed.', 'الإشعارات مسموحة.')}</p>` : `<div class="row wrap"><button class="btn" id="cnperm">${T('Allow notifications', 'اسمح بالإشعارات')}</button></div>`}
      </section>`;
    $('#cnvin').addEventListener('change', (e) => { rec().vin = e.target.value.trim().toUpperCase(); SAD.save(); });
    $('#cnyear').addEventListener('change', (e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); rec().year = v; e.target.value = v; SAD.save(); });
    SAD.$$('[data-cd]', root).forEach((el) => el.addEventListener('change', () => { doc(el.dataset.cd).date = el.value; SAD.save(); SAD.render(); }));
    SAD.$$('[data-cl]', root).forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.cl;
      if (el.value === 'custom') { const box = el.closest('.cn-row').querySelector('.cn-custom'); box.hidden = false; box.querySelector('input').focus(); return; }
      doc(k).lead = Number(el.value) || 7; SAD.save(); SAD.render();
    }));
    SAD.$$('[data-cc]', root).forEach((el) => el.addEventListener('change', () => { const v = Math.max(1, Math.min(365, Number(el.value) || 7)); doc(el.dataset.cc).lead = v; SAD.save(); SAD.render(); }));
    const pb = $('#cnperm'); if (pb) pb.addEventListener('click', async () => { try { await Notification.requestPermission(); } catch (e) { /* silent: notifications are optional on every platform */ } SAD.render(); });
    setTimeout(remind, 400);
  };

  SAD.addTile('carnet', 'key', 'Car notebook', 'دفتر العربية', 'Licence, insurance, inspection', 'الترخيص والتأمين والفحص', 11);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) remind(); });
})();
