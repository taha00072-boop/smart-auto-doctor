/* ECU health check: reading-based indicator. No flashing, no programming, nothing simulated as real. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const EXPECTED = [
    { id: 'ECM', en: 'Engine computer (ECM)', ar: 'كمبيوتر المحرك (ECM)', std: true },
    { id: 'TCM', en: 'Gearbox computer (TCM)', ar: 'كمبيوتر الفتيس (TCM)', std: true },
    { id: 'ABS', en: 'Brakes (ABS)', ar: 'الفرامل (ABS)', std: false },
    { id: 'SRS', en: 'Airbag (SRS)', ar: 'الوسادة الهوائية (SRS)', std: false },
    { id: 'BCM', en: 'Body computer (BCM)', ar: 'كمبيوتر الجسم (BCM)', std: false }
  ];
  const INTERNAL = /^P060[0-7]$/, SUPPLY = /^P056[23]$/, UCODE = /^U\d{4}$/;
  async function run() {
    const s = SAD.session; const info = (await s.identify()) || {}; s.info = info;
    const st = s.linkStability ? await s.linkStability(10) : null;
    await SAD.readCodes(true);
    const codes = SAD.allDtcs().map((d) => d.code);
    const names = (info.ecus || []).map((e) => String(e.module || '').toUpperCase());
    const expected = EXPECTED.map((x) => ({ id: x.id, en: x.en, ar: x.ar, std: x.std, ok: names.some((n) => n.indexOf(x.id) >= 0 || (x.id === 'ABS' && /ABS|ESP/.test(n)) || (x.id === 'SRS' && /SRS|AIRBAG/.test(n))) }));
    const out = { at: Date.now(), simulated: !!s.simulated, stability: st, expected, internal: codes.filter((c) => INTERNAL.test(c)), uCodes: codes.filter((c) => UCODE.test(c)), supply: codes.filter((c) => SUPPLY.test(c)) };
    const anyAnswer = st ? st.answered > 0 : names.length > 0;
    if (!anyAnswer) expected.forEach((x) => (x.ok = false));
    const lost = st && st.failed > 0;
    if (!anyAnswer) out.stage = 'no-response'; else if (out.internal.length) out.stage = 'internal'; else if (lost || out.uCodes.length) out.stage = 'partial'; else out.stage = 'healthy';
    SAD.audit({ action: 'ECU health check', module: 'all', newValue: out.stage + (st ? ' · ' + st.answered + '/' + st.asked : '') });
    return out;
  }
  const STAGE = {
    'no-response': { chip: 'warn', en: 'No answer at all: the problem is in the path before the computer', ar: 'مفيش رد خالص: المشكلة في الطريق قبل الكمبيوتر' },
    partial: { chip: 'warn', en: 'Answers are patchy: some were lost or a computer went quiet', ar: 'الردود مقطوعة: بعضها ضاع أو كمبيوتر سكت' },
    internal: { chip: 'bad', en: 'A computer reports a fault inside itself', ar: 'في كمبيوتر بيقول إن جواه عطل' },
    healthy: { chip: 'good', en: 'The computers answered and nothing points at them', ar: 'الكمبيوترات ردت ومفيش حاجة بتشير ليها' }
  };
  function html(r) {
    const stg = STAGE[r.stage]; const st = r.stability;
    const list = r.expected.map((x) => `<div class="acard"><div class="ac-head"><span>${esc(T(x.en, x.ar))}</span>${x.ok ? `<span class="chip good">${T('answered', 'رد')}</span>` : x.std ? `<span class="chip warn">${T('no answer', 'ما ردش')}</span>` : `<span class="chip">${T('not asked by a standard adapter', 'الوصلة العادية مش بتسأله')}</span>`}</div></div>`).join('');
    const codes = r.internal.concat(r.uCodes, r.supply);
    return `<section class="card"><h3>${T('Result', 'النتيجة')} ${r.simulated ? SAD.tagSim() : ''}</h3>
      <p><span class="chip ${stg.chip}">${esc(T(stg.en, stg.ar))}</span></p><p class="muted small">${T('An indicator from readings, not a verdict.', 'مؤشر من القراءات، مش حكم نهائي.')} ${SAD.fmtDateHTML(r.at)}</p>
      ${st ? `<h4>${T('Link stability', 'ثبات الاتصال')}</h4><div class="stat-row"><div class="stat"><b>${st.answered}/${st.asked}</b><span>${T('answered', 'ردود')}</span></div><div class="stat"><b>${st.avgMs == null ? '-' : st.avgMs}</b><span>${T('ms average', 'مللي ثانية في المتوسط')}</span></div></div>
        ${st.answered === 0 ? `<p class="note bad">${T('Nothing came back. Do not blame the computer yet: go through the checklist below first.', 'مفيش أي رد. ما تلومش الكمبيوتر لسه: عدّي على القايمة اللي تحت الأول.')}</p>` : ''}
        ${st.failed > 0 && st.answered > 0 ? `<p class="note warn">${T('Some answers were lost. A loose plug, a weak battery or a bad earth does this long before a computer does.', 'في ردود ضاعت. فيشة مرتخية أو بطارية ضعيفة أو أرضي سيء بيعملوا كده قبل ما الكمبيوتر يبوظ بكتير.')}</p>` : ''}` : ''}
      <h4>${T('Computer by computer', 'كمبيوتر كمبيوتر')}</h4>${list}
      ${r.expected.some((x) => !x.std && x.ok) ? `<p class="muted small">${r.simulated ? T('In the demo every computer is pretend and answers. With a real standard adapter only the engine and gearbox computers can be asked.', 'في التجربة كل الكمبيوترات وهمية وبترد. مع وصلة عادية حقيقية الوحيد اللي بيتسأل هو كمبيوتر المحرك والفتيس.') : T('The brakes, airbag or body computer answered: this adapter speaks more than the standard. A manual car has no gearbox computer.', 'كمبيوتر الفرامل أو الوسادة أو الجسم رد: الوصلة دي بتتكلم أكتر من البروتوكول العادي. والعربية المانيوال مفيهاش كمبيوتر فتيس.')}</p>` : `<p class="muted small">${T('A standard adapter reaches the engine and gearbox computers. Brakes, airbag and body computers usually need the maker protocol, so they are not counted as missing. A manual car has no gearbox computer.', 'الوصلة العادية بتوصل لكمبيوتر المحرك والفتيس. الفرامل والوسادة وكمبيوتر الجسم غالباً محتاجين بروتوكول الشركة، عشان كده مش محسوبين ناقصين. والعربية المانيوال مفيهاش كمبيوتر فتيس.')}</p>`}
      ${codes.length ? `<h4>${T('Codes that point at a computer or its supply', 'أكواد بتشاور على كمبيوتر أو تغذيته')}</h4><p>${codes.map((c) => `<span class="chip code bad">${c}</span>`).join(' ')}</p>
        <p class="muted small">${T('<bdi>P0600-P0607</bdi>: the computer reports a fault inside itself. U codes: a computer stopped talking on the network. P0562 and P0563: the supply voltage it sees is out of range, which often causes the others.', '<bdi>P0600</bdi> لحد <bdi>P0607</bdi>: الكمبيوتر بيبلّغ عن عطل جواه. أكواد <bdi>U</bdi>: كمبيوتر بطّل يتكلم على الشبكة. <bdi>P0562</bdi> و<bdi>P0563</bdi>: جهد التغذية اللي شايفه خارج المدى، وده كتير بيسبب الباقي.')}</p>` : ''}
      <h4>${T('Before you blame the computer', 'قبل ما تلوم الكمبيوتر')}</h4><ul class="plain">
        <li>${T('Battery: 12.4 V or more with the engine off. A weak battery stops computers from answering.', 'البطارية: ١٢.٤ فولت أو أكتر والمحرك واقف. البطارية الضعيفة بتمنع الكمبيوترات من الرد.')}</li>
        <li>${T('Ignition on, and the engine running, for a full answer from every computer.', 'الكونتاكت مفتوح والمحرك شغال عشان تاخد رد كامل من كل الكمبيوترات.')}</li>
        <li>${T('The socket pins: 16 is power, 4 and 5 are earth, 6 and 14 are the CAN pair. A bent or pushed-in pin explains most no-answer cases.', 'أطراف الفيشة: 16 تغذية، و4 و5 أرضي، و6 و14 زوج CAN. طرف معوّج أو داخل جوه بيفسّر أغلب حالات مفيش رد.')}</li>
        <li>${T('The adapter itself: try it on another car before opening anything.', 'الوصلة نفسها: جرّبها على عربية تانية قبل ما تفتح أي حاجة.')}</li>
        <li>${T('The fuses for the socket and for the engine computer.', 'فيوزات الفيشة وفيوز كمبيوتر المحرك.')}</li></ul>
      <h4>${T('What a workshop does next', 'الورشة بتعمل إيه بعد كده')}</h4><ol class="steps">
        <li>${T('Measure supply and earth at the computer connector while it is working.', 'يقيس التغذية والأرضي عند فيشة الكمبيوتر وهو شغال.')}</li>
        <li>${T('Check the CAN pair for a break and for a short to earth.', 'يفحص زوج CAN: قطع أو قصر على الأرضي.')}</li>
        <li>${T('If the computer answers but reports an internal fault, the maker tool decides: software update first, then repair or replacement.', 'لو الكمبيوتر بيرد بس بيقول عطل داخلي، أداة الشركة هي اللي تحكم: تحديث البرنامج الأول، وبعدين إصلاح أو تبديل.')}</li></ol>
      ${r.stage === 'internal' || r.uCodes.length ? `<p class="note">${T('With this evidence it is worth asking the dealer whether a software update exists before replacing any unit. That is a question for the dealer: this app cannot do it.', 'مع الأدلة دي يستاهل تسأل التوكيل لو في تحديث برنامج قبل ما تبدّل أي وحدة. ده سؤال للتوكيل: التطبيق ده مش بيعمله.')}</p>` : ''}
      <div class="row wrap noprint"><button class="btn" id="ecupf">${T('Print this check', 'اطبع الفحص ده')}</button></div>
      <p class="muted small">${T('This reads answers and codes. It cannot see inside a computer and it never programs or flashes one.', 'الفحص ده بيقرا ردود وأكواد. مش بيشوف جوه الكمبيوتر، ومش بيبرمج ولا بيعمل فلاش لأي كمبيوتر.')}</p></section>`;
  }
  /* the check on paper: what was asked, what answered, what was found. The advice lists stay on the screen. */
  function sheet(r) {
    const stg = STAGE[r.stage], st = r.stability, v = SAD.vehicle();
    const qn = (x) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(String(x)) : String(x));
    const asked = r.expected.filter((x) => x.ok || x.std);
    const codes = r.internal.concat(r.uCodes, r.supply);
    const box = document.createElement('section'); box.className = 'card report'; box.id = 'ecu-sheet';
    box.innerHTML = `<h1>${T('Car computer health check', 'فحص صحة كمبيوتر العربية')}</h1>${SAD.paperHead()}
      <p>${SAD.fmtDatePaper ? SAD.fmtDatePaper(r.at) : esc(SAD.fmtDate(r.at))}</p>
      ${v ? `<p><b>${T('Car', 'العربية')}:</b> ${esc(SAD.vehicleLabel(v))}${v.plate ? ' · <bdi>' + esc(v.plate) + '</bdi>' : ''}</p>` : ''}
      ${r.simulated ? `<p class="note warn">${T('Demo mode: these answers are pretend, not from a real car.', 'وضع التجربة: الردود دي وهمية، مش من عربية حقيقية.')}</p>` : ''}
      <h2>${T('Result', 'النتيجة')}</h2><p><b>${esc(T(stg.en, stg.ar))}</b></p>
      <p class="muted small">${T('An indicator from readings, not a verdict.', 'مؤشر من القراءات، مش حكم نهائي.')}</p>
      ${st ? SAD.paperKv([[T('Answers received', 'الردود اللي وصلت'), (SAD.lang === 'ar' ? qn(st.answered) + ' من ' + qn(st.asked) + ' طلبات' : qn(st.answered) + ' of ' + qn(st.asked) + ' requests')], [T('Average answer time', 'متوسط زمن الرد'), st.avgMs == null ? '' : qn(st.avgMs) + ' ' + T('ms', 'مللي ثانية')]]) : ''}
      ${asked.length ? `<h2>${T('Computer by computer', 'كمبيوتر كمبيوتر')} (${qn(asked.length)})</h2><table class="rtab"><colgroup><col style="width:70%"><col style="width:30%"></colgroup><thead><tr><th>${T('Computer', 'الكمبيوتر')}</th><th>${T('Answer', 'الرد')}</th></tr></thead><tbody>${asked.map((x) => `<tr><td>${esc(T(x.en, x.ar))}</td><td>${x.ok ? T('answered', 'رد') : T('no answer', 'ما ردش')}</td></tr>`).join('')}</tbody></table>` : ''}
      ${codes.length ? `<h2>${T('Codes that point at a computer or its supply', 'أكواد بتشاور على كمبيوتر أو تغذيته')}</h2><p>${codes.map((c) => `<bdi dir="ltr" class="code">${esc(c)}</bdi>`).join(' · ')}</p>` : ''}
      ${SAD.sign ? SAD.sign.reportHTML(v ? v.id : 'none', 'ecu', { cust: false }) : ''}
      <p class="muted small">${T('This reads answers and codes. It cannot see inside a computer and it never programs or flashes one.', 'الفحص ده بيقرا ردود وأكواد. مش بيشوف جوه الكمبيوتر، ومش بيبرمج ولا بيعمل فلاش لأي كمبيوتر.')}</p>`;
    return box;
  }
  V.ecu = function (root) {
    const head = `<h1>${T('Car computer health check', 'فحص صحة كمبيوتر العربية')}</h1>${SAD.paperHead()}`;
    if (!SAD.session) { root.innerHTML = head + `<div class="card empty"><p>${T('Connect to a car or start the demo first.', 'اتصل بعربية أو ابدأ التجربة الأول.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'روح للاتصال')}</a></div>`; return; }
    const demo = SAD.session.kind === 'sim' ? `<div class="demo-panel"><h4>${T('Demo controls', 'تحكم التجربة')}</h4><div class="row wrap"><button class="btn sm" data-link="ok">${T('Car answers normally', 'العربية بترد عادي')}</button><button class="btn sm" data-link="flaky">${T('Some answers lost', 'ردود بتضيع')}</button><button class="btn sm" data-link="muted">${T('Car does not answer', 'العربية مش بترد')}</button></div></div>` : '';
    root.innerHTML = head + `<section class="card"><p>${T('This looks at three things: does the car answer at all, which computers answered, and does any stored code point inside a computer.', 'الفحص ده بيبص على تلات حاجات: هل العربية بترد أصلاً، وأنهي كمبيوترات ردت، وهل في كود مخزّن بيشاور على جوه كمبيوتر.')}</p>
      <p class="muted">${T('The app does not program or reflash any computer. That is deliberate: flashing needs the maker tool, and a wrong flash can destroy the unit.', 'التطبيق مش بيبرمج ولا بيعمل فلاش لأي كمبيوتر. ده مقصود: الفلاش محتاج أداة الشركة، والفلاش الغلط ممكن يبوّظ الوحدة.')}</p>
      <div class="row wrap"><button class="btn primary" id="ecurun">${T('Run the health check', 'اعمل فحص الصحة')}</button></div>${demo}</section><div id="ecuout">${SAD.ecuResult ? html(SAD.ecuResult) : ''}</div>`;
    const b = $('#ecurun', root);
    b.addEventListener('click', async () => { b.disabled = true; b.textContent = T('Working…', 'بيشتغل…'); try { SAD.ecuResult = await run(); } catch (e) { SAD.toast(e.message, 'bad'); } SAD.render(); });
    SAD.$$('[data-link]', root).forEach((x) => x.addEventListener('click', () => { SAD.session.setLink(x.dataset.link); SAD.toast(T('Demo link changed', 'اتغيّرت حالة اتصال التجربة')); }));
    const pf = $('#ecupf', root); if (pf) pf.addEventListener('click', () => { if (SAD.ecuResult) SAD.printSheet(sheet(SAD.ecuResult)); });
  };
  SAD.addTile('ecu', 'cpu', 'ECU health', 'فحص الكمبيوتر', 'Does the car answer?', 'هل العربية بترد؟', 3);
})();
