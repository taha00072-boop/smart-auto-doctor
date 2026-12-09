/* Two-minute pre-trip check, spoken step by step: tyres, fluids, brakes, lights, belts, then a
   short go / no-go. Everything here is something the driver can see or feel by hand at the kerb;
   nothing is measured by the app and nothing is guessed. The check is a checklist, not a diagnosis,
   and the summary says exactly that. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  const STEPS = [
    { id: 'tyres', icon: 'gauge', en: 'Tyres', ar: 'الكاوتش',
      lookEn: 'Walk round the car. Each tyre: soft, cut, a bulge in the sidewall, or tread worn down to the marks?',
      lookAr: 'لف حوالين العربية. كل عجلة: نايمة؟ فيها قطع؟ بلالين في الجناب؟ النقشة وصلت للعلامات؟',
      sayEn: 'Tyres. Walk round the car and look at each tyre. Is it soft, is there a cut or a bulge, and is the tread worn down to the marks?',
      sayAr: 'الكاوتش. لف حوالين العربية وبص على كل عجلة. نايمة، ولا فيها قطع، ولا بلالين، ولا النقشة وصلت للعلامات؟' },
    { id: 'fluids', icon: 'fuel', en: 'Fluids', ar: 'السوائل',
      lookEn: 'Engine cold: oil on the dipstick between the two marks, coolant at the line in the bottle, brake fluid above its minimum, washer bottle filled.',
      lookAr: 'المحرك بارد: الزيت بين العلامتين في العصاية، مياه التبريد على العلامة في التنك، زيت الفرامل فوق الحد الأدنى، ومياه المساحات مليانة.',
      sayEn: 'Fluids. With the engine cold, check the oil on the dipstick, the coolant level, the brake fluid and the washer bottle.',
      sayAr: 'السوائل. والمحرك بارد، شوف الزيت في العصاية، ومياه التبريد، وزيت الفرامل، ومياه المساحات.' },
    { id: 'brakes', icon: 'shield', en: 'Brakes', ar: 'الفرامل',
      lookEn: 'Press the pedal with the engine off: it should feel firm, not sink. Pull the handbrake up and feel it hold. Look at the fluid level again after pressing.',
      lookAr: 'دوس الفرامل والمحرك واقف: لازم تبقى ماسكة مش بتنزل. اسحب الهاند وشوف بتمسك. وبص على مستوى الزيت تاني بعد الدوس.',
      sayEn: 'Brakes. With the engine off, press the pedal. It should feel firm and not sink. Pull the handbrake and feel it hold.',
      sayAr: 'الفرامل. والمحرك واقف، دوس على الدواسة. لازم تبقى ماسكة ومتنزلش. اسحب الهاند وشوف بتمسك.' },
    { id: 'lights', icon: 'wave', en: 'Lights', ar: 'الأنوار',
      lookEn: 'Headlights on dipped beam, then main beam, both indicators each side, brake lights with someone behind or against a wall, and the hazards.',
      lookAr: 'الأنوار: الواطي، بعدين العالي، والإشارات يمين وشمال، ونور الفرامل (حد وراك أو قصاد حيطة)، وأربعة الخطر.',
      sayEn: 'Lights. Dipped beam, main beam, both indicators, the brake lights and the hazards. Check each one works.',
      sayAr: 'الأنوار. الواطي والعالي والإشارات ونور الفرامل وأربعة الخطر. شوف كل واحد شغال.' },
    { id: 'belts', icon: 'gear', en: 'Belts and hoses', ar: 'السيور والخراطيم',
      lookEn: 'Engine off and cold: press the auxiliary belt with a finger, it should give a little and not be cracked or shiny. Squeeze the coolant hoses: firm, not spongy.',
      lookAr: 'المحرك واقف وبارد: دوس على سير الدينامو بصبعك، لازم يلين شوية وميكونش متشقق أو لامع. اضغط على خراطيم المياه: ماسكة مش طرية.',
      sayEn: 'Belts and hoses. With the engine off and cold, press the auxiliary belt and squeeze the coolant hoses.',
      sayAr: 'السيور والخراطيم. والمحرك واقف وبارد، دوس على سير الدينامو واضغط على خراطيم المياه.' }
  ];

  let idx = 0;                 // which step is on screen
  let answers = {};            // step id -> 'ok' | 'look'
  let spoken = '';             // what the speaker last said, for the honest status line

  const db = () => (SAD.db.pretrip = SAD.db.pretrip || { runs: [] });
  const lastRun = () => { const r = db().runs; return r.length ? r[r.length - 1] : null; };

  function speak(text) {
    const st = SAD.say && SAD.say.speak ? SAD.say.speak(text) : 'no-engine';
    spoken = st;
    return st;
  }
  function speakNote(st) {
    if (st === 'spoken' || st === 'empty') return '';
    if (st === 'quiet' || st === 'sound-off') return T('Sound is off in Settings, so the steps are written here only.', 'الصوت مقفول من الإعدادات، فالخطوات مكتوبة هنا بس.');
    if (st === 'no-arabic') return T('No Arabic voice on this phone, so the steps are written here only.', 'مفيش صوت عربي على الموبايل ده، فالخطوات مكتوبة هنا بس.');
    if (st === 'no-engine') return T('This browser has no speech, so the steps are written here only.', 'المتصفح ده مفيهوش قراءة صوتية، فالخطوات مكتوبة هنا بس.');
    return '';
  }

  function finish() {
    const items = STEPS.map((s) => ({ id: s.id, en: s.en, ar: s.ar, state: answers[s.id] || 'skip' }));
    const flagged = items.filter((x) => x.state === 'look');
    const skipped = items.filter((x) => x.state === 'skip');
    const run = { at: Date.now(), items, verdict: flagged.length ? 'no-go' : 'go', flagged: flagged.map((f) => f.id), skipped: skipped.map((f) => f.id) };
    db().runs.push(run);
    if (db().runs.length > 30) db().runs = db().runs.slice(-30);
    SAD.save();
    SAD.audit({ action: 'Pre-trip check', module: 'driver', newValue: run.verdict + ' · ' + flagged.length + ' to look at' });
    return run;
  }

  V.pretrip = function (root) {
    const done = idx >= STEPS.length;
    const run = done ? lastRun() : null;

    if (!done) {
      const s = STEPS[idx];
      const num = (n) => (SAD.lang === 'ar' ? String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
      root.innerHTML = `<div class="pt-wrap">
        <section class="card pt-step">
          <div class="row between wrap"><span class="chip pt-count">${T('Step', 'خطوة')} ${num(idx + 1)} ${T('of', 'من')} ${num(STEPS.length)}</span><span class="muted small">${T('Two minutes, at the kerb, engine off', 'دقيقتين على جنب، والمحرك واقف')}</span></div>
          <div class="meter"><i style="width:${Math.round(((idx + 1) / STEPS.length) * 100)}%"></i></div>
          <div class="pt-ic">${SAD.icon(s.icon, 'pt-svg')}</div>
          <h1 class="pt-title">${esc(T(s.en, s.ar))}</h1>
          <p class="pt-look">${esc(T(s.lookEn, s.lookAr))}</p>
          <p class="noprint"><button type="button" class="btn sm" id="pt-say">${T('Hear the step', 'اسمع الخطوة')}</button></p>
          <p class="muted small" id="pt-note">${esc(speakNote(spoken))}</p>
          <p class="muted small pt-why">${T('You are the one looking. The app only asks and writes down what you saw.', 'إنت اللي بتبص. التطبيق بيسأل ويسجل اللي شفته بس.')}</p>
        </section>
        <section class="card pt-actions"><div class="row wrap">
          <button class="btn primary" id="pt-ok">${T('Fine, next', 'تمام، اللي بعده')}</button>
          <button class="btn" id="pt-look">${T('Needs a look', 'محتاج نظرة')}</button>
        </div></section></div>`;

      const say = () => { speak(T(s.sayEn, s.sayAr)); const n = $('#pt-note', root); if (n) n.textContent = speakNote(spoken); };
      $('#pt-say', root).addEventListener('click', say);
      const answer = (v) => { answers[s.id] = v; idx++; spoken = ''; SAD.render(); if (idx < STEPS.length) { const nx = STEPS[idx]; speak(T(nx.sayEn, nx.sayAr)); } };
      $('#pt-ok', root).addEventListener('click', () => answer('ok'));
      $('#pt-look', root).addEventListener('click', () => answer('look'));
      return;
    }

    /* the summary: a short go / no-go, and every step that was flagged named in one line */
    if (!run || !run.at) { finish(); return V.pretrip(root); }
    const flagged = STEPS.filter((s) => run.flagged.indexOf(s.id) >= 0);
    const skipped = STEPS.filter((s) => run.skipped.indexOf(s.id) >= 0);
    const go = run.verdict === 'go';
    root.innerHTML = `<div class="pt-wrap">
      <section class="card pt-step ${go ? 'good' : 'bad'}">
        <h2>${go ? T('Nothing flagged: go ahead', 'مفيش حاجة متعلمة: امشي') : T('Do not set off yet', 'متسافرش دلوقتي')}</h2>
        <p>${go ? T('You went through all five steps and flagged nothing. This is your own check, not a diagnosis: the app did not measure anything.', 'عدّيت على الخمس خطوات ومعلمتش على حاجة. ده فحصك إنت مش تشخيص: التطبيق ماقاسش حاجة.') : T('Fix or have these looked at before the trip:', 'شوف الحاجات دي قبل المشوار:')}</p>
        ${flagged.length ? `<ul>${flagged.map((s) => `<li>${esc(T(s.en, s.ar))}</li>`).join('')}</ul>` : ''}
        ${skipped.length ? `<p class="muted small">${T('Not checked:', 'ماتفحصش')}: ${esc(skipped.map((s) => T(s.en, s.ar)).join(' · '))}</p>` : ''}
        <p class="muted small">${T('Last check', 'آخر فحص')}: ${SAD.fmtDateHTML ? SAD.fmtDateHTML(run.at) : new Date(run.at).toLocaleString()}</p>
      </section>
      <section class="card pt-actions"><div class="row wrap">
        <button class="btn primary" id="pt-again">${T('Check again', 'افحص تاني')}</button>
        <a class="btn" href="#/home">${T('Home', 'الرئيسية')}</a>
      </div></section></div>`;
    $('#pt-again', root).addEventListener('click', () => { idx = 0; answers = {}; spoken = ''; SAD.render(); });
  };

  /* the tile and the path: one entry in the tools grid, under «اختبر وأتأكد» */
  if (SAD.addTile) SAD.addTile('pretrip', 'shield', 'Pre-trip check', 'فحص قبل السفر', 'Two minutes, step by step', 'دقيقتين، خطوة خطوة');
})();
