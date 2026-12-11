/* Reference snapshot of a healthy car: the live readings of a car that came in running right (or
   after a repair that worked), kept with the conditions they were taken under. Later, a car that
   comes back rough is compared with its own snapshot. The conditions are not optional: a reading
   taken cold or at idle says nothing, so a snapshot without engine speed and coolant temperature
   is refused rather than saved with a guess. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const vid = () => (SAD.vehicle() ? SAD.vehicle().id : 'none');
  const all = () => (SAD.db.baselines = SAD.db.baselines || []);
  const mine = () => all().filter((b) => (b.vehicleId || 'none') === vid()).sort((a, b) => b.ts - a.ts);
  const num = (n) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(n) : String(n));
  const when = (ts) => (SAD.fmtDate ? SAD.fmtDate(ts) : new Date(ts).toLocaleString());
  const PIDS = ['0C', '05', '42', '11', '06', '07', '0D'];
  const val = (id) => (SAD.live && SAD.live.last ? SAD.live.last[id] : null);
  const pidName = (id) => { const p = SAD.pidById ? SAD.pidById(id) : null; return p ? T(p.en, p.ar) : id; };
  const pidUnit = (id) => { const p = SAD.pidById ? SAD.pidById(id) : null; return p ? (p.unit || '') : ''; };
  const fmt = (id, v) => (v == null ? '—' : (SAD.n ? SAD.n(v, 1) : String(Math.round(v * 10) / 10)));
  let name = '';
  let open = null;

  V.baseline = function (root) {
    const v = SAD.vehicle();
    const recs = mine();
    const rpm = val('0C'), cool = val('05');
    const live = !!SAD.session;
    const can = live && rpm != null && cool != null;
    root.innerHTML = `<h1>${T('Reference snapshot', 'القراءة المرجعية')}</h1>
      <p class="muted small"><bdi>${esc(v ? SAD.vehicleLabel(v) : T('no car selected', 'مفيش عربية مختارة'))}</bdi></p>
      <section class="card"><p>${T('When a car comes in running right, or leaves after a repair that worked, keep a picture of its live readings. If it comes back rough, you compare it with its own picture instead of guessing what "normal" is for this car.', 'لما عربية تيجي وهي مظبوطة، أو تخرج بعد إصلاح نجح، احفظ صورة لقراءاتها الحية. لو رجعت بتقطع أو بترعش، تقارنها بصورتها هي بدل ما تخمّن إيه الطبيعي للعربية دي.')}</p>
        <p class="muted small">${T('The snapshot records the conditions it was taken under, engine speed and coolant temperature first. Without them the numbers mean nothing, so the app refuses to save one.', 'اللقطة بتسجل الظروف اللي اتاخدت فيها، سرعة المحرك وحرارة المياه الأول. من غيرهم الأرقام ملهاش معنى، فالتطبيق بيرفض يحفظ.')}</p></section>
      <section class="card"><h3>${T('Readings right now', 'القراءات دلوقتي')}</h3>
        ${live ? `<table class="rpt"><tbody>${PIDS.map((id) => `<tr><td>${esc(pidName(id))}</td><td><bdi>${fmt(id, val(id))} ${esc(pidUnit(id))}</bdi></td></tr>`).join('')}</tbody></table>
          <label>${T('Name this snapshot', 'سمّي اللقطة')}<input id="bl-name" maxlength="60" value="${esc(name)}" placeholder="${T('e.g. good state after the service', 'مثال: حالة ممتازة بعد الصيانة')}"></label>
          <div class="row wrap noprint"><button type="button" class="btn primary" id="bl-save" ${can ? '' : 'disabled'}>${T('Keep this snapshot', 'احفظ اللقطة دي')}</button></div>
          ${can ? '' : `<p class="lg-msg bad">${T('Connect to the car and let it run until engine speed and coolant temperature are reading, then the snapshot can be kept.', 'وصّل بالعربية وسيبها تدور لحد ما سرعة المحرك وحرارة المياه يظهروا، وبعدها ينفع نحفظ اللقطة.')}</p>`}`
          : `<p class="muted">${T('Connect to a car first. A snapshot is taken from a running car, not from a demo.', 'وصّل بعربية الأول. اللقطة بتتاخد من عربية شغالة، مش من وضع تجربة.')}</p>`}</section>
      <section class="card"><h3>${T('Snapshots kept for this car', 'اللقطات المحفوظة للعربية دي')}</h3>
        ${recs.length ? recs.map((b) => `<div class="acard"><div class="ac-head"><b>${esc(b.name || T('snapshot', 'لقطة'))}</b><span class="chip">${esc(when(b.ts))}</span></div>
          <p class="muted small">${T('Taken at', 'اتاخدت على')} <bdi>${fmt('0C', b.cond.rpm)} rpm</bdi> · <bdi>${fmt('05', b.cond.cool)} °C</bdi></p>
          <div class="row wrap noprint"><button type="button" class="btn sm" data-cmp="${b.id}">${T(open === b.id ? 'Hide the comparison' : 'Compare with now', open === b.id ? 'اقفل المقارنة' : 'قارن بالقراءة الحالية')}</button></div>
          ${open === b.id ? `<table class="rpt" style="margin-top:.5rem"><tbody><tr><td></td><td><b>${T('snapshot', 'اللقطة')}</b></td><td><b>${T('now', 'دلوقتي')}</b></td><td><b>${T('difference', 'الفرق')}</b></td></tr>${PIDS.map((id) => { const was = b.values[id], now = val(id); const d = (was != null && now != null) ? now - was : null; const u = pidUnit(id); return `<tr><td>${esc(pidName(id))}${u ? ` <span class="muted small">${esc(u)}</span>` : ''}</td><td><b><bdi>${fmt(id, was)}</bdi></b></td><td><bdi>${fmt(id, now)}</bdi></td><td class="muted"><bdi>${d == null ? '—' : (d > 0 ? '+' : '') + fmt(id, d)}</bdi></td></tr>`; }).join('')}</tbody></table>
            <p class="muted small">${T('The last column is the difference from the snapshot. A difference is not a fault by itself: it says where to look, and it is only fair while the engine speed and temperature are close to the ones above.', 'العمود الأخير هو الفرق عن اللقطة. الفرق لوحده مش عطل: بيقولك تبص فين، ومقارنة عادلة بس لما سرعة المحرك والحرارة قريبين من اللي فوق.')}</p>`
            : ''}
          <div class="row wrap noprint" style="margin-top:.5rem"><button type="button" class="btn sm" data-del="${b.id}" style="opacity:.75">${T('Delete this snapshot', 'امسح اللقطة دي')}</button></div></div>`).join('')
          : `<p class="muted">${T('No snapshot for this car yet.', 'مفيش لقطة للعربية دي لسه.')}</p>`}</section>`;

    const n = $('#bl-name', root); if (n) n.addEventListener('input', () => { name = n.value; });
    const sv = $('#bl-save', root);
    if (sv) sv.addEventListener('click', () => {
      const r = val('0C'), c = val('05');
      if (r == null || c == null) return;
      const values = {}; PIDS.forEach((id) => { const x = val(id); if (x != null) values[id] = x; });
      all().push({ id: 'bl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: Date.now(), vehicleId: vid(),
        name: (name || T('Good state', 'حالة مظبوطة')).trim().slice(0, 60), cond: { rpm: r, cool: c }, values: values });
      if (all().length > 20) all().splice(0, all().length - 20);
      SAD.save(); name = '';
      if (SAD.toast) SAD.toast(T('Snapshot kept', 'اللقطة اتحفظت'));
      SAD.render();
    });
    SAD.$$('[data-cmp]', root).forEach((b) => b.addEventListener('click', () => { open = open === b.dataset.cmp ? null : b.dataset.cmp; SAD.render(); }));
    SAD.$$('[data-del]', root).forEach((b) => b.addEventListener('click', async () => {
      const x = all().find((y) => y.id === b.dataset.del); if (!x) return;
      const yes = SAD.modal ? await SAD.modal({ title: T('Delete this snapshot?', 'تمسح اللقطة دي؟'), html: `<p>${T('It is deleted from this phone.', 'هتتمسح من الموبايل ده.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Delete', 'امسح'), value: true, danger: true }] }) : window.confirm(T('Delete this snapshot?', 'تمسح اللقطة دي؟'));
      if (!yes) return;
      SAD.db.baselines = all().filter((y) => y.id !== x.id); SAD.save(); SAD.render();
    }));
  };

  SAD.addTile('baseline', 'gauge', 'Reference snapshot', 'القراءة المرجعية', 'A healthy car kept for comparison', 'لقطة من عربية مظبوطة للمقارنة', 10);
})();
