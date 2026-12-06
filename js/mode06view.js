/* Diagnose additions: cylinder cards inside DTC cards, and the Mode 06 card. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const MIS = (mid) => mid >= 0xA1 && mid <= 0xAC;
  SAD.mode06Card = function (r) {
    const head = `<h3>${T('Mode 06: monitor test results', 'Mode 06: نتايج اختبارات الكمبيوتر الداخلية')} ${r && r.simulated ? SAD.tagSim() : ''}</h3>`;
    if (!r) return `<section class="card" id="m06">${head}<p class="muted">${T('The car runs self-tests on its own parts, including a misfire count per cylinder. This reads them when the car supports it. It takes a few seconds.', 'العربية بتعمل اختبارات على قطعها بنفسها، منها عدّاد ميسفاير لكل أسطوانة. الزرار ده بيقراها لو العربية بتدعم ده. بياخد كام ثانية.')}</p><button class="btn" id="m06run">${T('Read Mode 06', 'اقرأ Mode 06')}</button></section>`;
    if (!r.answered || !r.tests.length) return `<section class="card" id="m06">${head}<p class="note warn">${T('This car did not answer Mode 06. Many older cars and cheap adapters do not support it. That says nothing bad about the car.', 'العربية دي ما ردتش على Mode 06. عربيات قديمة كتير ووصلات رخيصة مش بتدعمه. ده مش معناه إن في مشكلة في العربية.')}</p><button class="btn" id="m06run">${T('Try again', 'جرّب تاني')}</button></section>`;
    const rows = r.tests.map((t) => `<div class="acard"><div class="ac-head"><b class="code">MID ${t.mid.toString(16).toUpperCase()} · TID ${t.tid.toString(16).toUpperCase()}</b>${MIS(t.mid) ? `<span class="muted">${T('Misfire, cylinder ' + (t.mid - 0xA0), 'ميسفاير، الأسطوانة ' + (t.mid - 0xA0))}</span>` : ''}</div>
      <div class="t-row"><span>${T('value', 'القيمة')} <b><bdi dir="ltr">${t.value}</bdi></b></span><span>${T('limit', 'الحد الأقصى')} <b><bdi dir="ltr">${t.max}</bdi></b></span><span class="${t.value > t.max ? 'bad' : ''}">${t.value > t.max ? T('above limit', 'فوق الحد') : T('within limit', 'في الحد')}</span></div>
      <div class="muted small"><bdi dir="ltr">${esc(t.raw)}</bdi></div></div>`).join('');
    return `<section class="card" id="m06">${head}<p class="muted small">${T('Values are shown as the car sent them, without unit conversion: the unit depends on the car. A value above its limit means that test failed its own check, not that a part is certainly bad.', 'القيم معروضة زي ما العربية بعتتها من غير تحويل وحدات، لأن الوحدة بتختلف من عربية لعربية. القيمة فوق الحد معناها إن الاختبار فشل في فحصه الخاص، مش إن القطعة أكيد بايظة.')}</p>${rows}<button class="btn" id="m06run">${T('Read again', 'اقرأ تاني')}</button></section>`;
  };
  SAD.bindMode06 = function (root) {
    const b = $('#m06run', root); if (!b) return;
    b.addEventListener('click', async () => {
      b.disabled = true; b.textContent = T('Reading…', 'بيقرا…');
      try { SAD.mode06 = SAD.session.readMode06 ? await SAD.session.readMode06() : { answered: false, tests: [] }; } catch (e) { SAD.mode06 = { answered: false, tests: [] }; }
      SAD.audit({ action: 'Mode 06 read', module: 'ecm', newValue: (SAD.mode06.tests || []).length + ' tests' }); SAD.render();
    });
  };
  const orig = V.diagnose;
  V.diagnose = function (root, arg) {
    orig(root, arg); if (!SAD.session) return;
    SAD.$$('details.dtc', root).forEach((el) => { const c = (el.querySelector('.code') || {}).textContent; const h = SAD.cylCard(c); if (h) { const b = el.querySelector('.dbody'); if (b) b.insertAdjacentHTML('beforeend', h); } });
    root.insertAdjacentHTML('beforeend', SAD.mode06Card(SAD.mode06 || null)); SAD.bindMode06(root);
  };
})();
