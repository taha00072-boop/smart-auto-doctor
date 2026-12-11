/* ظروف مصر: every cause the library carries that turns up more often here for a local reason, in one
   place, with the reason. The words come from js/data/egcauses.js — nothing is written twice and
   nothing is invented on this screen. It is context for the technician, not a diagnosis: the check
   inside the cause itself is the only thing that confirms it. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc, V = SAD.views;

  /* the five conditions the local lines are about, in the order they cost a workshop time */
  const CONDITIONS = [
    { id: 'dust', en: 'Dust', ar: 'التراب', ids: ['maf_dirty', 'egr', 'tps', 'idle', 'tone_ring', 'wheel_sens'] },
    { id: 'heat', en: 'Heat', ar: 'الحر', ids: ['thermo', 'coolant', 'terminal', 'plug', 'vacuum', 'evap'] },
    { id: 'fuel', en: 'Fuel', ar: 'البنزين', ids: ['knock', 'fuel_press', 'inj_dirty', 'cat', 'o2_up'] },
    { id: 'traffic', en: 'Traffic', ar: 'الزحمة', ids: ['egr', 'idle', 'plug'] },
    { id: 'roads', en: 'Roads', ar: 'الطرق', ids: ['tone_ring', 'wheel_sens', 'tyre_low'] }
  ];

  V.egcauses = function (root) {
    const EG = (SAD.EG && SAD.EG.causes) || {};
    const all = Object.keys(EG);
    const name = (id) => {
      const c = (SAD.CAUSES || {})[id];
      return c ? SAD.L(c) : id;
    };
    const line = (id) => {
      const c = EG[id]; if (!c) return '';
      return SAD.L(c);
    };
    const card = (cond) => {
      const rows = cond.ids.filter((id) => EG[id] && (SAD.CAUSES || {})[id]);
      if (!rows.length) return '';
      return `<section class="card">
        <h2 style="margin:0 0 .5rem">${esc(T(cond.en, cond.ar))}</h2>
        ${rows.map((id) => `<div class="acard" style="margin:.45rem 0">
          <p style="margin:0 0 .25rem"><b>${esc(name(id))}</b></p>
          <p class="muted small" style="margin:0">${esc(line(id))}</p>
        </div>`).join('')}
      </section>`;
    };
    const covered = new Set(CONDITIONS.flatMap((c) => c.ids).filter((id) => EG[id]));
    const rest = all.filter((id) => !covered.has(id) && (SAD.CAUSES || {})[id]);
    root.innerHTML = `<h1>${T('Egypt conditions', 'ظروف مصر')}</h1>
      <section class="card"><p>${T('These are the causes the library carries that turn up more often here, and the local reason for each one: dust, heat, fuel, traffic and the roads. They are causes in their own right, not a footnote.', 'دي الأسباب اللي المكتبة شايلاها وبتتكرر عندنا أكتر، والسبب المحلي ورا كل واحد: تراب وحر وبنزين وزحمة وطرق. أسباب لوحدها، مش حاشية.')}</p>
      <p class="muted small">${T('Nothing here is measured by the app and none of it is a diagnosis. The check inside each cause is the only thing that confirms it, and it is the same check whether you are in Cairo or anywhere else.', 'مفيش حاجة هنا مقاسة بالتطبيق، ومفيش حاجة منهم تشخيص. الفحص اللي جوه كل سبب هو اللي يأكده، وهو نفس الفحص في القاهرة وفي أي مكان.')}</p>
      <p class="muted small">${T(covered.size + ' causes carry a local line here, out of the whole library.', 'عدد الأسباب اللي عليها سطر محلي هنا: ' + (SAD.arNum ? SAD.arNum(covered.size) : covered.size) + ' من المكتبة كلها.')}</p></section>
      ${CONDITIONS.map(card).join('')}
      ${rest.length ? `<section class="card"><h2 style="margin:0 0 .5rem">${T('Also here', 'وأسباب تانية')}</h2>
        ${rest.map((id) => `<div class="acard" style="margin:.45rem 0"><p style="margin:0 0 .25rem"><b>${esc(name(id))}</b></p><p class="muted small" style="margin:0">${esc(line(id))}</p></div>`).join('')}</section>` : ''}`;
  };

  SAD.addTile('egcauses', 'leaf', 'Egypt conditions', 'ظروف مصر', 'Why these faults repeat here', 'ليه الأعطال دي بتتكرر عندنا', 6);
})();
