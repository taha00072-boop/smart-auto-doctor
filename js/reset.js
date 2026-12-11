/* Battery reset vs clearing through the port, and the after-clear verdict.
   The card explains what disconnecting the battery does and never walks anyone through doing it.
   The verdict only says what the app actually saw: how many reads, over how many days, and whether
   the car finished its own monitors. No invented thresholds. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const DAY = 86400000;
  /* Arabic-Indic digits for counts in Arabic text, so «١ من ٣» matches the rest of the app */
  const AD = (v) => String(v).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

  function readyCount(r) {
    if (!r || !r.available || !r.available.length) return null;
    return { ran: r.available.filter((m) => m.complete).length, total: r.available.length };
  }
  SAD.resetWatchOf = function () {
    const v = SAD.vehicle();
    const w = SAD.db.resetWatch;
    if (!w) return null;
    if (v && w.vehicleId && v.id !== w.vehicleId) return null;
    return w;
  };
  /* a clear just happened: start following this car from here */
  SAD.resetStart = function (codes) {
    const v = SAD.vehicle();
    SAD.db.resetWatch = {
      at: Date.now(), vehicleId: v ? v.id : null,
      codes: (codes || []).slice(),
      readyAtClear: readyCount(SAD.readyResult),
      reads: []
    };
    SAD.save();
    return SAD.db.resetWatch;
  };
  /* one more read after the clear: record what came back and what the monitors say */
  SAD.resetRecord = function () {
    const w = SAD.resetWatchOf();
    if (!w) return null;
    const codes = SAD.allDtcs().map((d) => d.code);
    w.reads.push({ at: Date.now(), codes: codes, ready: readyCount(SAD.readyResult) });
    if (w.reads.length > 40) w.reads.shift();
    SAD.save();
    return w;
  };
  SAD.resetVerdict = function () {
    const w = SAD.resetWatchOf();
    if (!w) return null;
    const reads = w.reads || [];
    const last = reads[reads.length - 1] || null;
    const back = last ? (w.codes || []).filter((c) => (last.codes || []).indexOf(c) >= 0) : [];
    const everBack = reads.some((r) => (w.codes || []).some((c) => (r.codes || []).indexOf(c) >= 0));
    const days = reads.length ? Math.round(((last.at - w.at) / DAY) * 10) / 10 : 0;
    const ready = last ? last.ready : null;
    const facts = { reads: reads.length, days: days, back: back, ready: ready, codes: (w.codes || []).slice(), at: w.at };
    if (!reads.length) return { kind: 'waiting', facts: facts };
    if (back.length) {
      const firstRead = reads.length === 1;
      return { kind: firstRead ? 'live' : 'intermittent', facts: facts };
    }
    if (everBack) return { kind: 'intermittent', facts: facts };
    if (ready && ready.ran >= ready.total) return { kind: 'gone', facts: facts };
    return { kind: 'unproven', facts: facts };
  };
  function factsLine(f) {
    const parts = [];
    parts.push(f.reads === 1 ? T('1 read since the clear', 'قراءة واحدة بعد المسح') : T(f.reads + ' reads since the clear', AD(f.reads) + ' قراءات بعد المسح'));
    if (f.reads > 1) parts.push(f.days >= 1 ? T('over ' + f.days + ' days', 'على مدى ' + AD(f.days) + ' يوم') : T('on the same day', 'في نفس اليوم'));
    if (!f.ready) parts.push(T('the car did not send its monitor status', 'العربية ما بعتتش حالة الفحوصات'));
    else parts.push(f.ready.ran >= f.ready.total
      ? T('all ' + f.ready.total + ' monitors finished', 'كل الفحوصات (' + AD(f.ready.total) + ') خلصت')
      : T(f.ready.ran + ' of ' + f.ready.total + ' monitors finished', AD(f.ready.ran) + ' من ' + AD(f.ready.total) + ' فحوصات خلصت'));
    return parts.join(' · ');
  }

  const INFO = () => `<section class="card">
    <h3>${T('What disconnecting the battery actually does', 'فصل البطارية بيعمل إيه بالظبط')}</h3>
    <p class="muted small">${T('Many drivers do this first, so here is what happens when the two battery leads are pulled and touched together.', 'ناس كتير بتعمل ده أول حاجة، فده اللي بيحصل لما كابل البطارية يتفك ويتلمس.')}</p>
    <ul class="plain">
      <li>${T('<b>It drains what is left in the computer.</b> The engine computer loses its stored power, so it forgets the saved codes and the values it learned.', '<b>بيفرّغ الكهرباء المتبقية في الكمبيوتر.</b> كمبيوتر المحرك بيفقد الطاقة المحفوظة، فبينسى الأكواد والقيم اللي اتعلمها.')}</li>
      <li>${T('<b>It fixes nothing.</b> It erases the memory of the fault, not the fault.', '<b>مش بيصلّح حاجة.</b> بيمسح ذكرى العطل، مش العطل نفسه.')}</li>
      <li>${T('<b>It only works when the fault is already gone.</b> An old code from a fault that ended stays away. A live fault comes back as soon as the car runs.', '<b>بيشتغل بس لو العطل خلص خلاص.</b> الكود القديم اللي جاي من عطل انتهى مش بيرجع تاني. لكن العطل اللي لسه موجود بيرجع أول ما العربية تدور.')}</li>
      <li>${T('<b>It takes things you want.</b> Idle learn, the radio code, sometimes the window and steering settings. Many cars then ask for a relearn, and until it is done the idle can be rough for a while.', '<b>بياخد حاجات محتاجها.</b> تعلّم السلانسيه، كود الكاسيت، وأحياناً إعدادات الشبابيك والدركسيون. وعربيات كتير بتطلب إعادة تعلّم بعدها، ولحد ما تتعمل السلانسيه ممكن يبقى مش مظبوط فترة.')}</li>
    </ul>
    <p class="note warn">${T('The app does not walk anyone through pulling the leads. Cutting power to the whole car can upset control modules on newer cars, and the terminals must never be bridged by hand or with metal while anything is connected.', 'التطبيق مش بيشرح لحد إزاي يفك الكابلات. قطع الكهرباء عن العربية كلها ممكن يلخبط وحدات التحكم في العربيات الحديثة، وأطراف البطارية ما تتلمسش بإيد ولا بحاجة معدنية وأي حاجة موصلة.')}</p>
    </section>`;

  const ALT = () => `<section class="card good">
    <h3>${T('The same job, without cutting the car off', 'نفس الشغل، من غير ما تقطع كهرباء العربية')}</h3>
    <p>${T('Clearing from the OBD port erases the saved codes exactly like the battery trick does, and the car keeps its learned values, its radio code and its settings. The app also saves a copy of the codes and the readings before anything is erased, so nothing is lost.', 'المسح من فيشة OBD بيمسح الأكواد المحفوظة زي حكاية البطارية بالظبط، والعربية بتحتفظ بالقيم اللي اتعلمتها وبكود الكاسيت وبإعداداتها. والتطبيق كمان بيحفظ نسخة من الأكواد والقراءات قبل أي مسح، فمفيش حاجة بتضيع.')}</p>
    <p class="muted small">${T('Neither one repairs anything. Clearing only helps when the fault is already gone, and the code comes straight back if it is still there.', 'ولا واحد فيهم بيصلّح حاجة. المسح بيفيد بس لما العطل يكون خلص، والكود بيرجع على طول لو لسه موجود.')}</p>
    <div class="row wrap noprint"><a class="btn primary" href="#/diagnose">${T('Go to the codes screen', 'روح لشاشة الأكواد')}</a></div>
    </section>`;

  function verdictHtml() {
    const vd = SAD.resetVerdict();
    if (!vd) return `<section class="card"><h3>${T('After a clear: clear, drive, read again, verdict', 'بعد المسح: امسح، امشي مشوار، اقرا تاني، وخد الحكم')}</h3>
      <p>${T('When codes are cleared, the app starts following the car by itself. It asks for a normal drive, then a second read, and then it tells you what the result means.', 'لما تمسح الأكواد، التطبيق يبدأ يتابع العربية لوحده. بيطلب مشوار عادي، وبعدين قراءة تانية، وبعدها يقولك النتيجة معناها إيه.')}</p>
      <p class="muted small">${T('Nothing is following this car right now. Clear the codes from the codes screen to start.', 'مفيش متابعة شغالة للعربية دي دلوقتي. امسح الأكواد من شاشة الأكواد عشان تبدأ.')}</p></section>`;
    const f = vd.facts;
    const head = {
      waiting: T('Waiting for the first read after the clear', 'مستني أول قراءة بعد المسح'),
      live: T('A real fault that needs a technician', 'في عطل حقيقي محتاج فني'),
      intermittent: T('An intermittent fault', 'عطل متقطع'),
      gone: T('No real fault showing so far', 'مفيش عطل حقيقي ظاهر لحد الآن'),
      unproven: T('Not proven yet', 'لسه مش مثبت')
    }[vd.kind];
    const why = {
      waiting: T('Clear the codes, drive the car, then come back and read again.', 'امسح الأكواد، امشي بالعربية، وارجع اقرا تاني.'),
      live: T('The same code came back in the very first read after the clear, so it was not an old memory. It needs a workshop, not another clear.', 'نفس الكود رجع في أول قراءة بعد المسح، يعني ما كانش ذكرى قديمة. محتاج ورشة، مش مسح تاني.'),
      intermittent: T('The code came back after at least one read where it was gone. That is the shape of a fault that comes and goes: keep an eye on it and read again after it happens.', 'الكود رجع بعد قراءة واحدة على الأقل كان غايب فيها. ده شكل العطل اللي بييجي ويروح: تابعه، واقرا تاني بعد ما يحصل.'),
      gone: T('The codes stayed away and the car finished its own self-tests, so the clear was the fix for an old code, not a cover-up.', 'الأكواد فضلت بعيدة والعربية خلصت فحوصاتها بنفسها، يعني المسح كان حل لكود قديم، مش تغطية على عطل.'),
      unproven: T('The codes stayed away, but the car has not finished its own self-tests, so this is not proof yet. Drive it normally and read again.', 'الأكواد فضلت بعيدة، بس العربية لسه ما خلصتش فحوصاتها، فده مش دليل لسه. امشي بيها عادي واقرا تاني.')
    }[vd.kind];
    const cls = vd.kind === 'live' ? 'bad' : vd.kind === 'gone' ? 'good' : '';
    return `<section class="card ${cls}">
      <h3>${T('The verdict so far', 'الحكم لحد الآن')}</h3>
      <p style="font-size:1.05rem"><b>${esc(head)}</b></p>
      <p class="muted small">${esc(why)}</p>
      <p class="muted small"><b>${T('What the app actually saw:', 'اللي التطبيق شافه فعلًا:')}</b> ${esc(factsLine(f))}</p>
      ${f.codes.length ? `<p class="muted small">${T('Codes cleared:', 'الأكواد اللي اتمسحت:')} <bdi dir="ltr">${esc(f.codes.join(', '))}</bdi></p>` : ''}
      ${(f.back || []).length ? `<p class="muted small">${T('Came back:', 'اللي رجع:')} <bdi dir="ltr">${esc(f.back.join(', '))}</bdi></p>` : ''}
      <ol class="plain">
        <li>${T('The clear', 'المسح')} — ${esc(SAD.fmtDate ? SAD.fmtDate(f.at) : '')}</li>
        <li>${T('A normal drive: start the car and let it warm up, drive with some idling and some steady speed, then switch off.', 'مشوار عادي: دور العربية وسيبها تسخن، وامشي مشوار فيه وقفة سلانسيه ومشي ثابت، وبعدين اقفل.')}</li>
        <li>${T('Read again', 'قراءة تانية')}</li>
        <li>${T('The verdict', 'الحكم')}</li>
      </ol>
      <div class="row wrap noprint">
        <button class="btn primary" id="rsread" ${SAD.session ? '' : 'disabled'}>${T('Read again now', 'اقرا تاني دلوقتي')}</button>
        <button class="btn" id="rsstop">${T('Stop following this car', 'وقّف متابعة العربية دي')}</button>
      </div>
      ${SAD.session ? '' : `<p class="muted small">${T('Connect the adapter to read again.', 'وصّل الوصلة عشان تقرا تاني.')}</p>`}
      <p class="muted small">${T('A verdict needs the car to finish its own self-tests. Reading before that proves nothing, and the app will say so instead of calling the car healthy.', 'الحكم محتاج العربية تخلص فحوصاتها بنفسها. القراءة قبل كده مش بتثبت حاجة، والتطبيق هيقول كده بدل ما يقول العربية سليمة.')}</p>
    </section>`;
  }

  V.reset = function (root) {
    root.innerHTML = `<h1>${T('Battery reset and the verdict', 'فصل البطارية والحكم')}</h1>
      ${INFO()}
      ${ALT()}
      ${verdictHtml()}`;
    const rd = $('#rsread', root);
    if (rd) rd.addEventListener('click', async () => {
      rd.disabled = true; rd.textContent = T('Reading…', 'بيقرا…');
      try { await SAD.readCodes(true); } catch (e) { SAD.softFail('read codes during reset', e); }
      if (SAD.session && SAD.session.readReadiness) { try { SAD.readyResult = await SAD.session.readReadiness(); } catch (e) { SAD.readyResult = null; } }
      SAD.resetRecord();
      SAD.render();
    });
    const st = $('#rsstop', root);
    if (st) st.addEventListener('click', async () => {
      const ok = await SAD.confirmWrite({ title: T('Stop following this car?', 'توقف متابعة العربية دي؟'), confirmLabel: T('Stop', 'وقّف'), bodyHtml: `<p>${T('The record of this clear and the reads after it will be deleted from this phone.', 'سجل المسح والقراءات اللي بعديه هيتشالوا من الموبايل ده.')}</p>` });
      if (!ok) return;
      SAD.db.resetWatch = null; SAD.save(); SAD.render();
    });
  };
  if (SAD.addTile) SAD.addTile('reset', 'battery', 'Battery reset', 'فصل البطارية', 'What it does, and the verdict after a clear', 'بيعمل إيه، والحكم بعد المسح', 18);
})();
