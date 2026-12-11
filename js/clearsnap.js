/* Clear-code snapshot: Mode 04 turns the lamp off and erases what the car saved.
   It never fixes anything. Before anything is erased this module keeps a full
   picture in the car history: codes with meanings and likely causes, readiness,
   the freeze frame, the readings on screen, the odometer and the date.
   Everything stays on the phone. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc;
  if (!SAD.db.clears) SAD.db.clears = [];
  const PIDS = ['05', '06', '07', '0C', '0D', '0F', '10', '11', '14', '42', '2F'];

  function codeEntry(d) {
    const i = SAD.dtcInfo(d.code) || {};
    const causes = (i.causes || []).map(([id, w]) => ({ id, w, c: SAD.CAUSES[id] })).filter((x) => x.c)
      .sort((a, b) => b.w - a.w).slice(0, 4)
      .map((x) => ({ id: x.id, ar: x.c.ar, en: x.c.en, testAr: x.c.test.ar, testEn: x.c.test.en, fixAr: x.c.fix.ar, fixEn: x.c.fix.en }));
    return {
      code: d.code, ar: i.ar || '', en: i.en || '',
      descAr: (i.desc || {}).ar || '', descEn: (i.desc || {}).en || '',
      sev: i.sev || 0, status: d.status || '', module: d.module || '', simulated: !!d.simulated, causes
    };
  }

  SAD.snapshotClear = function (reason) {
    const v = SAD.vehicle();
    const live = {};
    (SAD.readplan && SAD.readplan.last ? SAD.readplan.last.read : PIDS).forEach((id) => {
      const val = SAD.live.last[id]; const p = SAD.pidById(id);
      if (val != null && p) live[id] = { ar: p.ar, en: p.en, unit: p.unit || '', value: val };
    });
    const rd = SAD.readyResult, fr = SAD.freezeResult;
    const snap = {
      id: SAD.uid(), ts: Date.now(), kind: 'clear', reason: reason || '',
      vehicleId: v ? v.id : null, vehicleLabel: SAD.vehicleLabel(v), vin: v ? (v.vin || '') : '', odo: v ? (v.odo || '') : '',
      simulated: !!(SAD.session && SAD.session.simulated),
      codes: SAD.allDtcs().map(codeEntry),
      readiness: rd && rd.available ? {
        mil: !!rd.mil, count: rd.count, ready: rd.available.length - rd.notReady.length, total: rd.available.length,
        notReady: rd.notReady.map((m) => ({ ar: m.ar, en: m.en })), raw: rd.raw
      } : null,
      freeze: fr && fr.dtc ? {
        dtc: fr.dtc,
        values: Object.keys(fr.values).map((id) => {
          const p = SAD.pidById(id);
          return { id, ar: p ? p.ar : id, en: p ? p.en : id, unit: p ? (p.unit || '') : '', value: fr.values[id] };
        })
      } : null,
      live
    };
    SAD.db.clears.push(snap);
    if (SAD.db.clears.length > 60) SAD.db.clears.shift();
    SAD.save();
    return snap;
  };

  SAD.clearsOf = (vid) => (SAD.db.clears || []).filter((s) => s.vehicleId === vid).sort((a, b) => b.ts - a.ts);

  /* The warning shown before anything is erased. */
  SAD.clearWarningHtml = function () {
    const codes = SAD.allDtcs().map((d) => d.code);
    return `<p><b>${T('Clearing turns the engine light off and erases what the car saved. It does not fix anything.', 'المسح بيطفي لمبة المحرك ويمسح اللي العربية حفظته. وهو مش بيصلّح أي حاجة.')}</b></p>
    <ul class="plain">
      <li>${T('The lamp goes off even if the fault is still there. It comes back after the car runs its own check again, and that can take a few days of driving.', 'اللمبة هتطفي حتى لو العطل لسه موجود، وهترجع بعد ما العربية تعمل فحصها تاني لوحدها، وده ممكن ياخد كام يوم سواقة.')}</li>
      <li>${T('The freeze frame (the readings at the moment the fault happened) is erased with the codes. A few cars keep it; most do not.', 'إطار التجميد (القراءات في لحظة العطل) بيتمسح مع الأكواد. عربيات قليلة بتحفظه، وأغلبها لأ.')}</li>
      <li>${T('The readiness monitors go back to not finished. That matters if the car is due for an emissions or inspection test soon.', 'فحوصات الجاهزية بترجع «ما خلصتش». وده مهم لو العربية رايحة فحص انبعاثات أو فحص فني قريب.')}</li>
      <li>${T('If the fault is real, the code returns with the same complaint and the same cause. Clear only after the cause has been repaired, then scan again after a test drive.', 'لو العطل حقيقي، الكود هيرجع بنفس الشكوى ونفس السبب. امسح بعد ما السبب يتصلّح، وبعدين اعمل فحص تاني بعد مشوار تجربة.')}</li>
      <li>${T('If the code is an airbag (SRS) code and it comes back after clearing, the fault is real and the airbag may not deploy in a crash. A lamp that went off is not proof the airbag works, and clearing never fixes it.', 'لو الكود بتاع الوسادة الهوائية (SRS) ورجع تاني بعد المسح، يبقى العطل حقيقي والوسادة ممكن متفتحش في حادثة. واللمبة اللي طفت مش دليل إن الوسادة شغالة، والمسح مش بيصلّح العطل.')}</li>
    </ul>
    <p class="note">${T('Before anything is erased, the app saves a full snapshot into the car history: the codes with their meanings and likely causes, the readiness state, the freeze frame, the readings on the screen, the odometer and the date.', 'قبل أي مسح، التطبيق بيحفظ لقطة كاملة في سجل العربية: الأكواد بمعانيها وأسبابها المحتملة، وحالة الجاهزية، وإطار التجميد، والقراءات اللي على الشاشة، والعداد والتاريخ.')}</p>
    <p><b>${T('Codes now', 'الأكواد الحالية')}:</b> <bdi>${esc(codes.join(', ') || '-')}</bdi></p>`;
  };

  function valText(x) { return (x == null ? '-' : (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1))); }

  /* One snapshot, shown inside the car file. */
  SAD.clearCardHTML = function (s) {
    const n = s.codes.length;
    const head = `<div class="ac-head"><span><b>${T('Codes cleared', 'مسح أكواد')}</b> · ${esc(SAD.fmtDate(s.ts))}</span>
      <span class="chip">${s.odo ? T('odometer', 'العداد') + ' ' + esc(s.odo) + ' km' : T('odometer not recorded', 'العداد مش متسجل')}</span>${s.simulated ? SAD.tagSim() : ''}</div>`;
    if (!n) return `<div class="acard">${head}<p class="muted small">${T('No codes were stored at the moment of clearing.', 'مفيش أكواد كانت مخزّنة وقت المسح.')}</p></div>`;
    return `<div class="acard">${head}
      <p class="muted small">${T('Snapshot taken automatically at the moment of clearing, before the car erased anything.', 'اللقطة اتاخدت أوتوماتيك لحظة المسح، قبل ما العربية تمسح أي حاجة.')}</p>
      ${s.codes.map((c) => `<details><summary><b class="code" dir="ltr">${esc(c.code)}</b> ${esc(c.ar)}</summary>
        <p class="muted small">${esc(c.descAr)}</p>
        ${c.causes.length ? `<ol class="causes">${c.causes.map((x) => `<li>${esc(x.ar)}<br><small class="muted">${T('Verify with', 'اتأكد بـ')}: ${esc(x.testAr)}</small></li>`).join('')}</ol>` : `<p class="muted small">${T('No causes recorded for this code in the library.', 'مفيش أسباب مسجلة للكود ده في المكتبة.')}</p>`}
      </details>`).join('')}
      ${s.readiness ? `<p class="muted small">${T('Readiness at that moment', 'الجاهزية وقتها')}: ${s.readiness.ready}/${s.readiness.total} ${T('ready', 'جاهز')} · ${T('lamp', 'اللمبة')} ${s.readiness.mil ? T('on', 'شغالة') : T('off', 'مطفية')}${s.readiness.notReady.length ? ' · ' + T('not finished', 'ما خلصش') + ': ' + s.readiness.notReady.map((m) => esc(m.ar)).join('، ') : ''}</p>` : ''}
      ${s.readinessAfter ? `<p class="muted small">${T('Readiness right after clearing', 'الجاهزية بعد المسح فورًا')}: ${s.readinessAfter.ready}/${s.readinessAfter.total} ${T('ready', 'جاهز')}</p>` : ''}
      ${s.freeze ? `<p class="muted small">${T('Freeze frame kept with it', 'إطار التجميد محفوظ معاها')}: <b class="code" dir="ltr">${esc(s.freeze.dtc)}</b></p>` : ''}
      <div class="row wrap noprint"><button class="btn sm" data-clearcopy="${s.id}">${T('Copy the summary', 'انسخ الملخص')}</button><button class="btn sm" data-cdel="${s.id}">×</button></div>
    </div>`;
  };

  /* Plain text for the workshop or the seller. */
  SAD.clearSummaryText = function (s) {
    const L = [];
    L.push(T('Clear snapshot', 'لقطة مسح أكواد') + ' · ' + SAD.fmtDate(s.ts));
    if (s.vehicleLabel) L.push(T('Car', 'العربية') + ': ' + s.vehicleLabel + (s.vin ? ' · VIN ' + s.vin : ''));
    if (s.odo) L.push(T('Odometer', 'العداد') + ': ' + s.odo + ' km');
    L.push(T('Codes cleared', 'الأكواد اللي اتمسحت') + ': ' + (s.codes.map((c) => c.code).join(', ') || '-'));
    s.codes.forEach((c) => {
      L.push('- ' + c.code + ' — ' + c.ar);
      if (c.causes.length) L.push('  ' + T('Likely causes', 'الأسباب المحتملة') + ': ' + c.causes.map((x) => x.ar).join(' / '));
    });
    if (s.readiness) L.push(T('Readiness', 'الجاهزية') + ': ' + s.readiness.ready + '/' + s.readiness.total + ' · ' + T('lamp', 'اللمبة') + ' ' + (s.readiness.mil ? T('on', 'شغالة') : T('off', 'مطفية')));
    if (s.freeze) L.push(T('Freeze frame code', 'كود إطار التجميد') + ': ' + s.freeze.dtc);
    L.push(T('Cleared without repairing the cause: the code returns if the fault is still there.', 'اتمسح من غير إصلاح السبب: الكود هيرجع لو العطل لسه موجود.'));
    return L.join('\n');
  };

  SAD.copyText = function (txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
    const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* silent: copy has a visible fallback right after it */ } ta.remove(); return Promise.resolve();
  };
})();
