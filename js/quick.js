/* 60-second quick check: one card, one answer.
   Reads what the car already knows (codes, readiness, a few live readings, the
   battery voltage), then says in one line whether anything needs attention.
   It never pretends to be a full inspection: what it could not see is written on
   the card. Everything stays on the phone. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const PIDS = ['05', '06', '07', '0B', '0C', '0F', '10', '11', '42'];
  let running = false;

  const needConn = (t) => `<h1>${t}</h1><div class="card empty"><p>${T('Connect to a car or start the demo first.', 'اتصل بعربية أو ابدأ التجربة الأول.')}</p><a class="btn primary" href="#/connect">${T('Go to Connect', 'روح للاتصال')}</a></div>`;
  const valText = (x) => (x == null ? '-' : (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1)));

  function outOfRange(stats) {
    const rows = [];
    Object.keys(stats).forEach((id) => {
      const p = SAD.pidById(id); const v = stats[id] && stats[id].avg;
      if (!p || !p.warn || v == null) return;
      const [lo, hi] = p.warn;
      if ((lo != null && v < lo) || (hi != null && v > hi)) rows.push({ p, v });
    });
    return rows;
  }

  function verdict(res) {
    const crit = res.codes.filter((c) => (SAD.dtcInfo(c.code) || {}).sev >= 4);
    const stored = res.codes.filter((c) => c.status !== 'pending');
    const pending = res.codes.filter((c) => c.status === 'pending');
    if (crit.length) return { cls: 'bad', en: 'Do not drive: a serious fault code is stored', ar: 'متسوقش: فيه كود عطل خطير مخزّن', why: T('A code at this severity means the car is telling you to stop and check it. Read the code and its likely causes before you move it.', 'كود بالمستوى ده معناه إن العربية بتقولك قف وافحص. اقرأ الكود وأسبابه المحتملة قبل ما تتحرك.') };
    if (stored.length) return { cls: 'warn', en: 'Something is stored: start from the fault codes', ar: 'فيه حاجة مخزّنة: ابدأ من أكواد الأعطال', why: T('The car stored ' + stored.length + ' code(s). Read each one with its likely causes, and verify before changing any part.', 'العربية مخزّنة ' + SAD.arCount(stored.length, {one:'كود واحد',two:'كودين',few:'أكواد',many:'كود'}) + '. اقرأ كل واحد بأسبابه المحتملة، واتأكد قبل ما تغيّر أي قطعة.') };
    if (pending.length) return { cls: 'warn', en: 'New codes are waiting for confirmation', ar: 'فيه أكواد جديدة مستنية تأكيد', why: T('These appeared but have not repeated in two drive cycles yet. Drive normally and check again; do not start changing parts on them.', 'دي ظهرت بس لسه ما اتكررتش في دورتين تشغيل. سوق عادي وافحص تاني؛ متبدأش تغيّر قطع عليها.') };
    if (res.batt != null && res.batt < 12.2) return { cls: 'warn', en: 'The battery voltage is low', ar: 'جهد البطارية واطي', why: T('Under 12.2 V with the engine off points to a weak battery or a drain. Check the battery and the charging circuit before blaming a part.', 'أقل من ١٢.٢ فولت والمحرك واقف بيشاور على بطارية ضعيفة أو تسريب. افحص البطارية ودائرة الشحن قبل ما تتهم أي قطعة.') };
    if (res.out.length) return { cls: 'warn', en: 'Some readings are outside their normal range', ar: 'فيه قراءات بره مداها الطبيعي', why: T('The readings below are out of range while the car was running. A single reading is not a diagnosis: watch it with the code and the freeze frame.', 'القراءات اللي تحت بره مداها والعربية شغالة. القراءة لوحدها مش تشخيص: راجعها مع الكود وإطار التجميد.') };
    return { cls: 'good', en: 'Nothing is complaining right now', ar: 'مفيش حاجة بتشتكي دلوقتي', why: T('No stored codes, no reading out of range and the battery looks fine. That does not mean the car is healthy: this is what the computer sees, not a mechanical inspection.', 'مفيش أكواد مخزّنة، ولا قراءة بره مداها، والبطارية شكلها تمام. ده مش معناه إن العربية سليمة: ده اللي الكمبيوتر شايفه، مش فحص ميكانيكي.') };
  }

  function summaryText(res) {
    const vd = verdict(res);
    const L = [T('60-second quick check', 'الفحص السريع ٦٠ ثانية') + ' · ' + SAD.fmtDate(res.ts)];
    if (res.label) L.push(T('Car', 'العربية') + ': ' + res.label);
    L.push(T('Result', 'النتيجة') + ': ' + vd.ar);
    L.push(T('Codes', 'الأكواد') + ': ' + (res.codes.map((c) => c.code).join(', ') || '-'));
    if (res.ready) L.push(T('Readiness', 'الجاهزية') + ': ' + res.ready.ready + '/' + res.ready.total);
    if (res.batt != null) L.push(T('Battery', 'البطارية') + ': ' + valText(res.batt) + ' V');
    if (res.out.length) L.push(T('Out of range', 'بره المدى') + ': ' + res.out.map((x) => SAD.L(x.p) + ' ' + valText(x.v) + ' ' + (x.p.unit || '')).join(' / '));
    L.push(T('This reads what the car computer says. It is not a mechanical inspection.', 'ده بيقرا اللي كمبيوتر العربية بيقوله. مش فحص ميكانيكي.'));
    return L.join('\n');
  }

  async function run(root) {
    if (running || !SAD.session) return;
    running = true; SAD.render();
    const ids = PIDS.filter((id) => SAD.pidById(id));
    try {
      await SAD.readCodes(true);
      const n0 = (SAD.live.buf[ids[0]] || []).length;
      const t0 = Date.now();
      while ((SAD.live.buf[ids[0]] || []).length < n0 + (SAD.session.simulated ? 6 : 4) && Date.now() - t0 < 15000) await SAD.sleep(250);
      const stats = SAD.stats(ids, 8);
      let ready = null;
      if (SAD.session.readReadiness) { try { const r = await SAD.session.readReadiness(); if (r && r.available) ready = { ready: r.available.length - r.notReady.length, total: r.available.length }; } catch (e) { SAD.softFail('readiness read', e); } }
      const v = SAD.vehicle();
      const batt = stats['42'] ? stats['42'].avg : (SAD.live.last['42'] != null ? SAD.live.last['42'] : null);
      SAD.quickResult = {
        ts: Date.now(), label: SAD.vehicleLabel(v), simulated: !!SAD.session.simulated,
        codes: SAD.allDtcs().map((d) => ({ code: d.code, status: d.status })),
        ready, batt, out: outOfRange(stats),
        stats: ids.reduce((o, id) => { if (stats[id]) o[id] = { avg: stats[id].avg, min: stats[id].min, max: stats[id].max }; return o; }, {})
      };
      SAD.audit({ action: '60-second quick check', module: 'all', newValue: SAD.quickResult.codes.length + ' codes, ' + SAD.quickResult.out.length + ' out of range' });
    } catch (e) { SAD.toast(e.message || String(e), 'bad'); }
    running = false; SAD.render();
  }

  V.quick = function (root) {
    const h = T('60-second quick check', 'الفحص السريع ٦٠ ثانية');
    if (!SAD.session) { root.innerHTML = needConn(h); return; }
    const r = SAD.quickResult;
    if (running) {
      root.innerHTML = `<h1>${h}</h1><section class="card"><p>${T('Reading the car: codes, a few live readings and the readiness state. This takes about a minute.', 'بيقرا العربية: الأكواد وكام قراءة حية وحالة الفحوصات. بياخد دقيقة تقريبًا.')}</p>
        <p class="muted">${T('Working...', 'شغال...')}</p>
        <div class="bar"><i style="width:60%"></i></div></section>`;
      return;
    }
    if (!r) {
      root.innerHTML = `<h1>${h}</h1><section class="card">
        <p>${T('One card, one answer, before a long trip or when a light comes on: does anything need attention right now?', 'كارت واحد وإجابة واحدة، قبل مشوار طويل أو لما لمبة تولع: فيه حاجة محتاجة نظر دلوقتي؟')}</p>
        <ul class="plain"><li>${T('the stored and pending fault codes', 'الأكواد المخزّنة والمستنية تأكيد')}</li><li>${T('the readiness monitors', 'فحوصات الجاهزية')}</li><li>${T('a few live readings against their normal range', 'كام قراءة حية مقارنة بمداها الطبيعي')}</li><li>${T('the battery voltage', 'جهد البطارية')}</li></ul>
        <div class="row wrap noprint"><button class="btn primary" id="qrun">${T('Run the check', 'ابدأ الفحص')}</button></div>
        <p class="muted small">${T('It reads; it does not test. A bent chassis, a worn clutch or a noise only you can hear are not on this card.', 'بيقرا؛ مش بيختبر. شاسيه معوّج أو دبرياج متآكل أو صوت إنت بس اللي بتسمعه مش موجودين على الكارت ده.')}</p></section>
      ${SAD.mascot ? `<div class="intro-mascot">${SAD.mascot(120)}<p class="muted small">${T('I read, I do not guess. If the car does not answer, I will say so.', 'أنا بقرا ومش بخمّن. ولو العربية ما ردّتش، هقولك.')}</p></div>` : ''}`;
      $('#qrun', root).addEventListener('click', () => run(root));
      return;
    }
    const vd = verdict(r);
    const rows = [
      [T('Confirmed codes', 'أكواد مؤكدة'), String(r.codes.filter((c) => c.status !== 'pending').length), r.codes.some((c) => c.status !== 'pending') ? 'warn' : 'good'],
      [T('Waiting for confirmation', 'مستنية تأكيد'), String(r.codes.filter((c) => c.status === 'pending').length), r.codes.some((c) => c.status === 'pending') ? 'warn' : ''],
      [T('Readiness monitors', 'فحوصات الجاهزية'), r.ready ? r.ready.ready + '/' + r.ready.total : T('not read', 'ما اقرتش'), r.ready ? (r.ready.ready === r.ready.total ? 'good' : 'warn') : ''],
      [T('Battery', 'البطارية'), r.batt != null ? `<bdi>${valText(r.batt)} V</bdi>` : T('not read', 'ما اقرتش'), r.batt != null ? (r.batt < 12.2 ? 'bad' : 'good') : ''],
      [T('Readings out of range', 'قراءات بره المدى'), String(r.out.length), r.out.length ? 'warn' : 'good']
    ];
    root.innerHTML = `<h1>${h}</h1>
    <section class="card ${vd.cls}"><h3>${esc(SAD.L(vd))}</h3><p>${esc(vd.why)}</p>
      ${r.simulated ? `<p class="muted small">${SAD.tagSim()}</p>` : ''}</section>
    <section class="card">${rows.map(([n, v, cls]) => `<div class="acard"><div class="ac-head"><span>${esc(n)}</span><span class="chip ${cls}">${String(v).indexOf('<bdi>') === 0 ? v : esc(v)}</span></div></div>`).join('')}
      ${r.out.length ? `<h4>${T('Out of range', 'بره المدى')}</h4>${r.out.map((x) => `<p class="muted small">${esc(SAD.L(x.p))}: <bdi>${valText(x.v)} ${esc(x.p.unit || '')}</bdi></p>`).join('')}` : ''}
      <p class="muted small">${T('Read at', 'اتقرأ')} ${esc(SAD.fmtDate(r.ts))}${r.label ? ' · ' + esc(r.label) : ''}</p>
      <div class="row wrap noprint"><button class="btn primary" id="qagain">${T('Run it again', 'اعمله تاني')}</button><button class="btn" id="qcopy">${T('Copy the summary', 'انسخ الملخص')}</button><a class="btn" href="#/analysis">${T('Open the analysis', 'افتح التحليل')}</a></div>
      ${SAD.relLinks([{ r: 'diagnose', en: 'Fault codes', ar: 'أكواد الأعطال' }, { r: 'repair', en: 'Before / after sheet', ar: 'ورقة قبل وبعد الإصلاح' }, { r: 'live', en: 'Live data', ar: 'البيانات الحية' }])}
      <p class="muted small">${T('This card reads what the car computer says. It is not a mechanical inspection and it does not replace a technician.', 'الكارت ده بيقرا اللي كمبيوتر العربية بيقوله. مش فحص ميكانيكي ومش بديل عن فني.')}</p></section>`;
    $('#qagain', root).addEventListener('click', () => run(root));
    $('#qcopy', root).addEventListener('click', () => SAD.copyText(summaryText(r)).then(() => SAD.toast(T('Copied', 'اتنسخ'))));
  };

  SAD.addTile('quick', 'pulse', 'Quick check', 'الفحص السريع', 'One card, 60 seconds', 'كارت واحد في دقيقة', 6);
})();
