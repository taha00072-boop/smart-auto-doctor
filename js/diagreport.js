/* The report, in three sections and never one score:
   1. Read from the car  - facts with the PID and the moment they were read
   2. Comparisons        - one line per rule that fired, the two numbers, the confidence, the test
   3. Not checked        - monitors that did not run, PIDs the car does not report, systems OBD cannot reach
   Section 3 is what makes the other two believable, so it is never omitted. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const T = SAD.T, esc = SAD.esc, L = (en, ar) => ({ en, ar });
  const n = (x, d) => (x == null || !isFinite(x) ? '-' : SAD.n(x, d == null ? 1 : d));
  /* a count in prose is Arabic-Indic; a measured value stays Latin so it matches the scan tool */
  const loc = (x) => (SAD.lang === 'ar' ? String(x).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(x));
  /* a measured value on paper: Arabic-Indic like the rest of the sheet, and empty rather than a dash */
  const pn = (x, d) => (x == null || !isFinite(x) ? '' : (SAD.paperNum ? SAD.paperNum(x, d == null ? 1 : d) : SAD.n(x, d == null ? 1 : d)));

  function codesOf(scan) { return (scan && scan.dtcs) || []; }
  function readinessOf(scan) { return (scan && scan.readiness) || (SAD.readyResult && SAD.readyResult.available ? SAD.readyResult : null); }

  /* section 1: what the car actually said */
  function readSection(scan) {
    const rows = [];
    codesOf(scan).forEach((d) => {
      const i = SAD.dtcInfo(d.code) || {};
      rows.push({ kind: 'code', code: d.code, text: SAD.L(i) || '', status: d.status || '' });
    });
    const st = (scan && scan.stats) || {};
    Object.keys(st).forEach((id) => {
      const p = SAD.pidById(id); if (!p) return;
      const s = st[id];
      rows.push({ kind: 'pid', pid: id, label: SAD.L(p), value: s.avg, unit: p.unit || '', min: s.min, max: s.max, count: s.n });
    });
    const fr = scan && scan.freeze;
    return { codes: codesOf(scan), readings: rows.filter((r) => r.kind === 'pid'), freeze: fr || null, at: scan ? scan.ts : null };
  }

  /* section 2: comparisons */
  function comparisons(scan, prevScans, vehicle) {
    if (!SAD.diagRules) return [];
    const trips = (SAD.db && SAD.db.trips) || [];
    return SAD.diagRules.run({ currentScan: scan, previousScans: prevScans || [], vehicle: vehicle || {}, trips });
  }

  /* section 3: what was not checked. Never empty. */
  function notChecked(scan) {
    const out = [];
    const rd = readinessOf(scan);
    if (rd && rd.notReady && rd.notReady.length) rd.notReady.forEach((m) => out.push({ why: L('The car has not finished this check yet: ', 'العربية لسه ما خلصتش الفحص ده: '), what: SAD.L(m) }));
    else if (!rd) out.push({ why: L('Readiness was not read in this scan, so nothing can be said about the checks the car runs on itself.', 'فحوصات العربية الذاتية ما اتقريتش في الفحص ده، فمفيش حاجة نقولها عنها.') });
    /* One sentence, then the list. Repeating the sentence before every reading is noise. */
    const skipped = SAD.readplan && SAD.readplan.notReported ? SAD.readplan.notReported() : [];
    const missing = skipped.map((id) => { const p = SAD.pidById(id); return p ? SAD.L(p) + ' \u2066(' + id + ')\u2069' : null; }).filter(Boolean);
    if (missing.length) out.push({ why: L('The car does not report these readings: ', 'العربية ما بتبلّغش عن القراءات دي: '), list: missing });
    out.push({ why: L('Generic OBD reaches the engine and the emissions systems. It does not reach airbags, ABS, the body computer, the transmission on most cars, or any manufacturer-specific module. Nothing in this report covers them.', 'فحص OBD العام بيوصل للمحرك ونظام العادم. ما بيوصلش للوسائد الهوائية ولا ABS ولا كمبيوتر العربية ولا الفتيس في أغلب العربيات ولا أي وحدة خاصة بالشركة. التقرير ده مش بيغطي حاجة من دول.') });
    return out;
  }

  const STATUS = {
    ok: L('the two readings agree', 'القراءتين زي بعض'),
    watch: L('slight disagreement, worth watching', 'فرق بسيط، يستاهل متابعة'),
    suspect: L('these two readings do not agree', 'القراءتين مش زي بعض'),
    insufficient: L('not enough data to compare', 'البيانات مش كفاية نقارن')
  };
  const CONF = { low: L('low', 'قليلة'), medium: L('medium', 'متوسطة'), high: L('high', 'عالية') };

  /* Mode 09 beyond the VIN: which module answered, its calibration ID and its verification number.
     A reflash changes both numbers, so this is the only honest answer to "has this ECU been reflashed". */
  function calHtml(scan) {
    const cal = scan && scan.cal;
    if (!cal || !cal.answered) return `<p class="small muted">${T('The car did not answer the calibration request (mode 09). Whether this ECU has been reflashed is therefore unknown.', 'العربية ما ردّتش على طلب بيانات المعايرة (مود ٩). فمش معروف إذا كانت الوحدة دي اتعملها إعادة برمجة ولا لأ.')}</p>`;
    return `<p class="small">${T('Module that answered', 'الوحدة اللي ردّت')}: <bdi>${esc((cal.ecuName || []).join(', ') || (cal.ecus || []).join(', ') || T('not reported', 'ما اتبلغش'))}</bdi>${cal.simulated ? ' <span class="chip">' + T('simulated', 'محاكاة') + '</span>' : ''}</p>
      <p class="small">${T('Calibration ID', 'رقم المعايرة CALID')}: <bdi>${esc((cal.calid || []).join(', ') || T('not reported', 'ما اتبلغش'))}</bdi> · ${T('verification number', 'رقم التحقق CVN')}: <bdi>${esc((cal.cvn || []).join(', ') || T('not reported', 'ما اتبلغش'))}</bdi></p>
      <p class="small muted">${T('Both numbers change when a dealer reflashes the module. If they match the ones on the car\u2019s service record, the module has not been reflashed.', 'الرقمين بيتغيروا لو حد أعاد برمجة الوحدة. لو مطابقين اللي في سجل صيانة العربية، يبقى الوحدة ما اتعملهاش إعادة برمجة.')}</p>`;
  }

  function html(scan, prevScans, vehicle) {
    const s1 = readSection(scan), s2 = comparisons(scan, prevScans, vehicle), s3 = notChecked(scan);
    const rd = readinessOf(scan);
    const readyLine = rd ? T(loc(rd.available.length - rd.notReady.length) + ' of ' + loc(rd.available.length) + ' self-checks finished', loc(rd.available.length - rd.notReady.length) + ' من ' + loc(rd.available.length) + ' فحوصات ذاتية اتعملت') : T('not read', 'ما اتقريتش');
    const fired = s2.filter((r) => r.status === 'suspect' || r.status === 'watch');
    return `<section class="card" id="rep-read"><h3>${T('Read from the car', 'اللي العربية قالته')}</h3>
      <p class="muted small">${T('Facts. Each one is a reading the car gave, not an opinion.', 'وقائع. كل سطر قراءة العربية قالته، مش رأي حد.')} · ${T('self-checks', 'الفحوصات الذاتية')}: ${esc(readyLine)}</p>
      ${s1.codes.length ? `<ul class="plain">${s1.codes.map((c) => `<li><b class="code" dir="ltr">${esc(c.code)}</b> ${esc(c.text)} <span class="chip">${esc(SAD.dtcStatus ? SAD.dtcStatus(c.status) : c.status)}</span></li>`).join('')}</ul>` : `<p class="muted">${T('The car reported no stored, pending or permanent codes in the modules we reached. That is not the same as a healthy car: see what was not checked below.', 'العربية ما بلّغتش عن أي كود مخزّن أو معلّق أو دائم في الوحدات اللي وصلنالها. وده مش معناه إنها سليمة: شوف «اللي ما اتفحصش» تحت.')}</p>`}
      ${s1.freeze && s1.freeze.dtc ? `<p class="small">${T('Freeze frame', 'إطار التجميد')}: <b class="code" dir="ltr">${esc(s1.freeze.dtc)}</b></p>` : ''}
      ${calHtml(scan)}
      ${s1.readings.length ? `<details><summary>${T('The readings behind this report', 'القراءات اللي التقرير اتبنى عليها')} (${loc(s1.readings.length)})</summary>
        <div class="tablewrap"><table class="rtab"><thead><tr><th>${T('Reading', 'القراءة')}</th><th>PID</th><th>${T('Average', 'المتوسط')}</th><th>${T('Lowest', 'الأدنى')}</th><th>${T('Highest', 'الأعلى')}</th><th>${T('Samples', 'القراءات')}</th></tr></thead><tbody>
        ${s1.readings.map((r) => `<tr><td>${esc(r.label)}</td><td class="pid" data-label="PID"><bdi>${esc(r.pid)}</bdi></td><td data-label="${T('Average', 'المتوسط')}"><bdi>${n(r.value)} ${esc(r.unit)}</bdi></td><td data-label="${T('Lowest', 'الأدنى')}"><bdi>${n(r.min)}</bdi></td><td data-label="${T('Highest', 'الأعلى')}"><bdi>${n(r.max)}</bdi></td><td data-label="${T('Samples', 'القراءات')}">${r.count}</td></tr>`).join('')}
        </tbody></table></div></details>` : ''}</section>
    <section class="card" id="rep-cmp"><h3>${T('Comparisons', 'مقارنات بين قراءاتها')}</h3>
      <p class="muted small">${T('Each line compares two readings the car gave. None of them names a part: a comparison says the numbers do not agree, and which test would settle it.', 'كل سطر بيقارن قراءتين العربية قالتهما. مفيش سطر بيقول القطعة الفلانية بايظة: السطر بيقول إن الرقمين مش متفقين، وإنهي اختبار يحسم الموضوع.')}</p>
      ${fired.length ? fired.map((r) => `<article class="cmp ${r.status}"><h4>${esc(SAD.L(r.title))}</h4>
        <p><b>${esc(SAD.L(STATUS[r.status]))}</b> · ${T('confidence', 'الثقة')}: ${esc(SAD.L(CONF[r.confidence] || CONF.low))}</p>
        ${r.evidence.filter((e) => e.valueA != null || e.valueB != null).map((e) => `<p class="small">${esc(SAD.L(e.label))}: ${e.valueB == null ? `<bdi><b>${pn(e.valueA)}</b></bdi>` : `<bdi><b>${pn(e.valueA)}</b></bdi> ${T('against', 'مقابل')} <bdi><b>${pn(e.valueB)}</b></bdi>`}</p>`).join('')}
        <p class="small">${T('Why it matters', 'ليه الكلام ده مهم')}: ${esc(SAD.L(r.whyMatters))}</p>
        <p class="small">${T('The test that settles it', 'الاختبار اللي يحسم الموضوع')}: ${esc(SAD.L(r.test))}</p>
        <p class="small muted">${T('What can look like this without a fault', 'إيه تاني بيبان كده ومش عطل')}: ${esc(SAD.L(r.falsePositiveNote))}</p></article>`).join('')
      : `<p class="muted">${T('No comparison found two readings that disagree in this scan.', 'مفيش مقارنة لقيت رقمين مختلفين في الفحص ده.')}</p>`}
      ${s2.filter((r) => r.status === 'insufficient').map((r) => `<p class="small muted">${esc(SAD.L(r.title))}: ${esc(SAD.L(r.reason || STATUS.insufficient))}</p>`).join('')}
      ${s2.filter((r) => r.status === 'ok').map((r) => `<p class="small good">✓ ${esc(SAD.L(r.title))}: ${esc(SAD.L(STATUS.ok))}</p>`).join('')}
    </section>
    <section class="card" id="rep-not"><h3>${T('Not checked', 'اللي ما اتفحصش')}</h3>
      <ul class="plain">${s3.map((x) => `<li>${esc(SAD.L(x.why))}${x.what ? '<b>' + esc(x.what) + '</b>' : ''}${x.list ? '<ul class="plain">' + x.list.map((i) => `<li><b>${esc(i)}</b></li>`).join('') + '</ul>' : ''}</li>`).join('')}</ul></section>`;
  }

  /* plain text for the workshop or the seller */
  function text(scan, prevScans, vehicle) {
    const s2 = comparisons(scan, prevScans, vehicle), s3 = notChecked(scan), out = [];
    out.push(T('Read from the car', 'مقروء من العربية'));
    codesOf(scan).forEach((d) => out.push('- ' + d.code + ' ' + (SAD.L(SAD.dtcInfo(d.code) || {}) || '')));
    out.push('', T('Comparisons', 'مقارنات'));
    s2.forEach((r) => {
      const line = SAD.L(r.title) + ': ' + SAD.L(STATUS[r.status]);
      out.push('- ' + line + (r.evidence.length ? ' — ' + r.evidence.map((e) => SAD.L(e.label) + ' ' + pn(e.valueA) + ' / ' + pn(e.valueB)).join('; ') : ''));
      if (r.status === 'suspect' || r.status === 'watch') out.push('  ' + T('test', 'الاختبار') + ': ' + SAD.L(r.test));
    });
    out.push('', T('Not checked', 'اللي ما اتفحصش'));
    s3.forEach((x) => out.push('- ' + SAD.L(x.why) + (x.what || '') + (x.list ? ' ' + x.list.join('، ') : '')));
    return out.join('\n');
  }

  SAD.diag = { html, text, comparisons, notChecked, readSection };
})();
