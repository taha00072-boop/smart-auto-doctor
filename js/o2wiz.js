/* O2 and catalyst wizard: guided checks with live switch counting. A reading-based indicator, not a diagnosis. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function countSwitches(id, sec) {
    const arr = []; const t0 = Date.now();
    while (Date.now() - t0 < sec * 1000) { const v = SAD.live.last[id]; if (v != null) arr.push(v); await wait(150); }
    if (arr.length < 8) return null;
    const lo = Math.min.apply(null, arr), hi = Math.max.apply(null, arr), mid = (hi + lo) / 2;
    let sw = 0, state = null;
    arr.forEach((v) => { const s = v > mid; if (state !== null && s !== state) sw++; state = s; });
    return { n: arr.length, min: lo, max: hi, avg: arr.reduce((a, b) => a + b, 0) / arr.length, switches: sw };
  }
  V.o2 = function (root) {
    const r = SAD.o2Result;
    const steps = [
      T('Engine warm and idling. A cold engine keeps the sensors from switching, and the app cannot see the temperature of the sensor itself.', 'المحرك سخن وعلى السلانسيه. المحرك البارد بيمنع الحساسات من التأرجح، والتطبيق مش شايف حرارة الحساس نفسه.'),
      T('Measure the upstream sensor, the one before the catalyst, for 20 seconds. On an idling engine it should swing between low and high several times a second.', 'قيس الحساس الأمامي، اللي قبل الكاتاليزر، لمدة ٢٠ ثانية. والمحرك على السلانسيه المفروض يتأرجح بين واطي وعالي كذا مرة في الثانية.'),
      T('Measure the downstream sensor, the one after the catalyst. It should stay fairly steady, because the catalyst smooths the mixture.', 'قيس الحساس الخلفي، اللي بعد الكاتاليزر. المفروض يفضل شبه ثابت، لأن الكاتاليزر بيهدّي الخليط.'),
      T('If the downstream sensor swings almost as much as the upstream one, the catalyst is not doing its job. That is the same thing P0420 is telling you.', 'لو الحساس الخلفي بيتأرجح زي الأمامي تقريباً، يبقى الكاتاليزر مش شغال شغله. ده نفس اللي بيقوله كود P0420.'),
      T('Before blaming the catalyst, rule out an exhaust leak before the sensor, a misfire, or oil burning, which all destroy catalysts.', 'قبل ما تلوم الكاتاليزر، استبعد تسريب عادم قبل الحساس، والميسفاير، وحرق الزيت، لأنهم كلهم بيدمروا الكاتاليزر.')
    ];
    root.innerHTML = `<h1>${T('O2 and catalyst check', 'فحص حساس الأكسجين والكاتاليزر')}</h1>
    <section class="card"><p>${T('This follows the readings step by step, and counts how often each oxygen sensor switches while the engine idles.', 'الفحص ده بيمشي على القراءات خطوة خطوة، وبيعدّ كل حساس أكسجين بيتأرجح كام مرة والمحرك على السلانسيه.')}</p>
      <p class="note warn">${T('It is a reading-based indicator: it cannot see the sensor heater current and it cannot test the catalyst with a gas analyser. An official emissions test is the only proof.', 'ده مؤشر من القراءات: مش بيشوف تيار سخان الحساس، ومش بيختبر الكاتاليزر بجهاز غازات. فحص الانبعاثات الرسمي هو الدليل الوحيد.')}</p>
      <ol class="steps">${steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      ${!SAD.session ? `<p class="note">${T('Connect first: the check needs the car answering.', 'اتصل الأول: الفحص محتاج العربية ترد.')}</p>` : `<div class="row wrap"><button class="btn" data-o2="14">${T('Measure the upstream sensor (20 s)', 'قياس الحساس الأمامي (٢٠ ثانية)')}</button><button class="btn" data-o2="15">${T('Measure the downstream sensor (20 s)', 'قياس الحساس الخلفي (٢٠ ثانية)')}</button></div>`}
      <div id="o2prog" class="hidden"><div class="bar"><i style="width:0%"></i></div></div></section>
    ${r ? `<section class="card"><h3>${T('Readings', 'القراءات')} ${r.simulated ? SAD.tagSim() : ''}</h3>
      ${['14', '15'].map((id) => { const x = r[id]; if (!x) return ''; const p = SAD.pidById(id); return `<div class="acard"><div class="ac-head"><b>${esc(SAD.L(p))}</b><span class="chip">${T('switched ' + x.switches + ' times', 'اتأرجح ' + SAD.arCount(x.switches, {one:'مرة واحدة',two:'مرتين',few:'مرات',many:'مرة'}))}</span></div><div class="t-row"><span>${T('low', 'أقل')} <b>${x.min.toFixed(2)}</b></span><span>${T('high', 'أعلى')} <b>${x.max.toFixed(2)}</b></span><span>${T('average', 'المتوسط')} <b>${x.avg.toFixed(2)}</b></span></div></div>`; }).join('')}
      ${r['14'] && r['15'] ? `<p>${r['15'].switches >= r['14'].switches * 0.7 && r['14'].switches > 3 ? T('The downstream sensor switches almost as much as the upstream one. That is what a tired catalyst looks like from the readings: confirm with an emissions test before replacing it.', 'الحساس الخلفي بيتأرجح زي الأمامي تقريباً. ده شكل الكاتاليزر المتعب من القراءات: أكّده بفحص انبعاثات قبل ما تبدّله.') : r['14'].switches <= 3 ? T('The upstream sensor barely switched. Check that the engine was warm and idling, and that the sensor is not dead, before reading anything into it.', 'الحساس الأمامي تقريباً ما اتأرجحش. اتأكد إن المحرك كان سخن وعلى السلانسيه، وإن الحساس مش ميت، قبل ما تستنتج حاجة.') : T('The upstream switches and the downstream stays calmer: that is how a working catalyst looks from the readings.', 'الأمامي بيتأرجح والخلفي أهدى: ده شكل كاتاليزر شغال من القراءات.')}</p>` : ''}
      <p class="muted small">${T('The comparison only means something with both sensors measured, on a warm engine at idle.', 'المقارنة ليها معنى بس لما تقيس الاتنين، والمحرك سخن وعلى السلانسيه.')}</p></section>` : ''}`;
    const prog = $('#o2prog', root);
    SAD.$$('[data-o2]', root).forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true; prog.classList.remove('hidden'); const bar = prog.querySelector('i');
      SAD.live.extra.add(b.dataset.o2); await wait(2500);
      const x = await countSwitches(b.dataset.o2, 20);
      b.disabled = false; prog.classList.add('hidden');
      if (!x) { SAD.toast(T('No readings arrived for that sensor. Not every car reports it.', 'مفيش قراءات وصلت للحساس ده. مش كل عربية بتبلّغ عنه.'), 'bad'); return; }
      SAD.o2Result = SAD.o2Result || { simulated: !!(SAD.session && SAD.session.simulated) }; SAD.o2Result[b.dataset.o2] = x; SAD.render();
    }));
  };
  SAD.addTile('o2', 'leaf', 'O2 and catalyst', 'الأكسجين والكاتاليزر', 'Guided check from readings', 'فحص موجّه من القراءات', 14);
})();
