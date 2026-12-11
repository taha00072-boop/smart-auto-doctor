/* Pre-delivery checklist with the customer's sign-off: the workshop ticks what it looked at
   before the car leaves, writes the customer's name, and keeps the sheet on the phone. It is a
   record of what the workshop looked at, never a full inspection and never a guarantee. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const vid = () => (SAD.vehicle() ? SAD.vehicle().id : 'none');
  const all = () => (SAD.db.deliveries = SAD.db.deliveries || []);
  const mine = () => all().filter((d) => (d.vehicleId || 'none') === vid()).sort((a, b) => b.ts - a.ts);
  const num = (n) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(n) : String(n));
  const when = (ts) => (SAD.fmtDate ? SAD.fmtDate(ts) : new Date(ts).toLocaleString());
  const ITEMS = [
    ['oil', 'Engine oil level', 'زيت الموتور'],
    ['cool', 'Coolant level', 'مية التبريد'],
    ['tyres', 'Tyre pressure', 'ضغط الكاوتش'],
    ['lamps', 'Lamps', 'اللمبات'],
    ['wiring', 'Wiring and loose connectors', 'السلوك والفيش المفصولة'],
    ['notes', 'Old notes on the car', 'الملاحظات القديمة على العربية']
  ];
  /* the draft survives the repaints a toggle causes, and is cleared once the sheet is saved */
  let draft = {};
  let who = '';
  let note = '';

  V.delivery = function (root) {
    const v = SAD.vehicle();
    const recs = mine();
    const done = ITEMS.filter((i) => draft[i[0]]).length;
    const ready = done === ITEMS.length && who.trim().length > 1;
    root.innerHTML = `<h1>${T('Checklist before delivery', 'قايمة قبل التسليم')}</h1>
      <p class="muted small"><bdi>${esc(v ? SAD.vehicleLabel(v) : T('no car selected', 'مفيش عربية مختارة'))}</bdi></p>
      <section class="card"><p>${T('Before the car leaves the workshop, tick what you looked at and write the customer\'s name. The sheet stays on this phone with the date on it.', 'قبل ما العربية تخرج من الورشة، علّم على اللي بصيت عليه واكتب اسم العميل. الورقة بتتحفظ على الموبايل ده وعليها التاريخ.')}</p>
        <p class="muted small">${T('This is a record of what the workshop looked at. It is not a full technical inspection and it is not a guarantee.', 'دي ورقة بتسجل اللي الورشة بصت عليه. مش فحص فني شامل ومش ضمان.')}</p></section>
      <section class="card"><h3>${T('The check', 'الفحص')}</h3>
        ${ITEMS.map(([k, en, ar]) => `<div class="acard"><div class="ac-head"><span>${esc(T(en, ar))}</span><span class="chip ${draft[k] === 'ok' ? 'good' : draft[k] === 'no' ? 'warn' : ''}">${draft[k] === 'ok' ? T('looked at', 'اتشاف') : draft[k] === 'no' ? T('needs work', 'محتاج شغل') : T('not answered', 'مش متحدد')}</span></div>
          <div class="row wrap noprint" style="margin-top:.35rem"><button type="button" class="btn sm${draft[k] === 'ok' ? ' primary' : ''}" data-ok="${k}">${T('Fine', 'تمام')}</button><button type="button" class="btn sm${draft[k] === 'no' ? ' primary' : ''}" data-no="${k}">${T('Needs work', 'محتاج شغل')}</button></div></div>`).join('')}
        <p class="muted small" id="dl-count">${T(done + ' of ' + ITEMS.length + ' answered', num(done) + ' من ' + num(ITEMS.length) + ' اتحددوا')}</p></section>
      <section class="card"><h3>${T('Who takes it', 'مين بيستلم')}</h3>
        <label>${T('Customer name', 'اسم العميل')}<input id="dl-who" maxlength="60" value="${esc(who)}" placeholder="${T('as written on the job', 'زي ما هو مكتوب في ورقة الشغل')}"></label>
        <label>${T('A note on the sheet (optional)', 'ملاحظة على الورقة (اختياري)')}<input id="dl-note" maxlength="200" value="${esc(note)}" placeholder="${T('e.g. spare key handed over, radio code written', 'مثال: اتسلم المفتاح الاحتياطي، كود الكاسيت اتكتب')}"></label>
        <p class="muted small">${T('Delivery date:', 'تاريخ التسليم:')} ${esc(when(Date.now()))}</p>
        <div class="row wrap noprint"><button type="button" class="btn primary" id="dl-save" ${ready ? '' : 'disabled'}>${T('Hand over and keep the sheet', 'سلّم واحفظ الورقة')}</button></div>
        ${ready ? '' : `<p class="muted small">${T('Tick all six and write the customer name to finish the sheet.', 'علّم على الستة واكتب اسم العميل علشان تخلص الورقة.')}</p>`}</section>
      <section class="card"><h3>${T('Sheets kept on this phone', 'الورق المحفوظ على الموبايل ده')}</h3>
        ${recs.length ? recs.map((d) => `<div class="acard" id="dl-r-${esc(d.id)}"><div class="ac-head"><b>${esc(when(d.ts))}</b><span class="chip ${d.items.some((i) => i.state === 'no') ? 'warn' : 'good'}">${d.items.filter((i) => i.state === 'no').length ? T(d.items.filter((i) => i.state === 'no').length + ' needed work', num(d.items.filter((i) => i.state === 'no').length) + ' محتاجين شغل') : T('all fine', 'كله تمام')}</span></div>
          <p class="muted small">${T('Customer:', 'العميل:')} ${esc(d.who)}${d.note ? ' · ' + esc(d.note) : ''}</p>
          <div class="row wrap noprint"><button type="button" class="btn sm" data-print="${d.id}">${T('Print', 'اطبع')}</button><button type="button" class="btn sm danger" data-del="${d.id}">${T('Delete', 'امسح')}</button></div>
          ${SAD.sign ? SAD.sign.padHTML(d.id, 'delivery', { compact: true }) : ''}</div>`).join('')
          : `<p class="muted">${T('No sheet saved for this car yet.', 'مفيش ورقة محفوظة للعربية دي لسه.')}</p>`}</section>`;

    /* the counter and the button read the same state through one function, so a repaint can never
       leave the number one answer behind the button */
    const sync = (scope) => {
      const d = ITEMS.filter((i) => draft[i[0]]).length;
      const c = $('#dl-count', scope || root);
      if (c) c.textContent = T(d + ' of ' + ITEMS.length + ' answered', num(d) + ' من ' + num(ITEMS.length) + ' اتحددوا');
      const b = $('#dl-save', scope || root);
      if (b) b.disabled = !(d === ITEMS.length && who.trim().length > 1);
    };
    SAD.$$('[data-ok]', root).forEach((b) => b.addEventListener('click', () => { draft[b.dataset.ok] = 'ok'; SAD.render(); sync(); }));
    SAD.$$('[data-no]', root).forEach((b) => b.addEventListener('click', () => { draft[b.dataset.no] = 'no'; SAD.render(); sync(); }));
    const w = $('#dl-who', root); if (w) w.addEventListener('input', () => { who = w.value; sync(); });
    const n = $('#dl-note', root); if (n) n.addEventListener('input', () => { note = n.value; });
    const sv = $('#dl-save', root);
    if (sv) sv.addEventListener('click', () => {
      if (ITEMS.filter((i) => draft[i[0]]).length !== ITEMS.length || who.trim().length < 2) return;
      const rec = { id: 'dl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: Date.now(), vehicleId: vid(),
        who: who.trim(), note: note.trim(), items: ITEMS.map(([k, en, ar]) => ({ key: k, en: en, ar: ar, state: draft[k] })) };
      all().push(rec);
      if (all().length > 60) all().splice(0, all().length - 60);
      SAD.save();
      draft = {}; who = ''; note = '';
      if (SAD.toast) SAD.toast(T('Sheet saved on this phone', 'الورقة اتحفظت على الموبايل ده'));
      SAD.render();
    });
    SAD.$$('[data-del]', root).forEach((b) => b.addEventListener('click', async () => {
      const d = all().find((x) => x.id === b.dataset.del); if (!d) return;
      const yes = SAD.modal ? await SAD.modal({ title: T('Delete this sheet?', 'تمسح الورقة دي؟'), html: `<p>${T('It is deleted from this phone.', 'هتتمسح من الموبايل ده.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Delete', 'امسح'), value: true, danger: true }] }) : window.confirm(T('Delete this sheet?', 'تمسح الورقة دي؟'));
      if (!yes) return;
      SAD.db.deliveries = all().filter((x) => x.id !== d.id); SAD.save(); SAD.render();
    }));
    SAD.$$('[data-print]', root).forEach((b) => b.addEventListener('click', () => printSheet(all().find((x) => x.id === b.dataset.print))));
    /* the customer signs the sheet that is already saved, so the pad is keyed by that sheet's id and
       the printed line picks it up: no signature, and the line prints empty */
    if (SAD.sign) recs.forEach((d) => { const el = document.getElementById('dl-r-' + d.id); if (el) SAD.sign.mount(el, d.id, 'delivery'); });
  };

  function printSheet(d) {
    if (!d) return;
    const flagged = d.items.filter((i) => i.state !== 'ok');
    const s = SAD.shop ? SAD.shop() : {};
    const box = document.createElement('section');
    box.className = 'card report'; box.id = 'dl-printbox';
    const v = SAD.vehicle();
    box.innerHTML = `<h1>${T('Checklist before delivery', 'قايمة قبل التسليم')}</h1>
      ${SAD.paperHead()}
      <p>${T('Car', 'العربية')}: <bdi>${esc(v ? (SAD.lang === 'ar' && SAD.arNum ? SAD.vehicleLabel(v) : SAD.vehicleLabel(v)) : '-')}</bdi> · ${T('delivered', 'اتسلّمت')}: ${esc(when(d.ts))}</p>
      <table class="rpt"><tbody>${d.items.map((i) => `<tr><td>${esc(SAD.lang === 'ar' ? i.ar : i.en)}</td><td>${i.state === 'ok' ? T('fine', 'تمام') : `<b style="font-weight:700;border:2px solid #000;padding:0 6px;white-space:nowrap">${T('NEEDS WORK', 'محتاج شغل')}</b>`}</td></tr>`).join('')}</tbody></table>
      ${flagged.length ? `<p><b>${T('Needs work: ', 'محتاج شغل: ')}</b>${esc(flagged.map((i) => (SAD.lang === 'ar' ? i.ar : i.en)).join('، '))}</p>` : ''}
      ${d.note ? `<p><b>${T('Note', 'ملاحظة')}:</b> ${esc(d.note)}</p>` : ''}
      <p><b>${T('Received by', 'المستلم')}:</b> ${esc(d.who)}</p>
      ${SAD.sign ? SAD.sign.reportHTML(d.id, 'delivery', { cust: true, custDate: when(d.ts) }) : ''}
      <p class="muted small">${T('This sheet records what the workshop looked at before the car left. It is not a full technical inspection and it is not a guarantee.', 'الورقة دي بتسجل اللي الورشة بصت عليه قبل ما العربية تخرج. مش فحص فني شامل ومش ضمان.')}</p>`;
    SAD.printSheet(box);
  }

  SAD.addTile('delivery', 'clipboard', 'Before delivery', 'قايمة قبل التسليم', 'Checklist and customer sign-off', 'قايمة فحص وتوقيع العميل', 13);
})();
