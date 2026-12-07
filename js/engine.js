/* Rule-based analysis engine. NOT an AI service: no network, no API keys. Fixed rules + weighted causes from the DTC database.
   Output: ranked "probable diagnosis" items. Nothing is ever "confirmed" by this engine; only a passed verification test (marked by the technician) upgrades a cause. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const MAX_PROBABLE = 88; // cap: a probable diagnosis never reaches 100 without a passed test

  /* stats: { pid: {avg,min,max,n} } from the scan's live samples */
  function analyze(scan) {
    const codes = (scan.dtcs || []).map((d) => d.code);
    const st = scan.stats || {};
    const g = (pid) => (st[pid] ? st[pid].avg : null);
    const scores = {}; // causeId -> {score, evidence:[], codes:Set}
    const add = (cid, pts, ev, code) => {
      const s = (scores[cid] = scores[cid] || { id: cid, score: 0, evidence: [], codes: new Set() });
      s.score += pts; if (ev) s.evidence.push(ev); if (code) s.codes.add(code);
    };
    const E = (en, ar, kind) => ({ en, ar, kind: kind || 'measured' });
    (scan.dtcs || []).forEach((d) => {
      const info = SAD.dtcInfo(d.code);
      (info.causes || []).forEach(([cid, w]) => add(cid, w * 0.6, null, d.code));
      if (d.status === 'pending') Object.keys(scores).forEach(() => {});
    });
    const has = (c) => codes.indexOf(c) >= 0;
    const lt = g('07'), stt = g('06'), maf = g('10'), ect = g('05'), volt = g('42'), rpm = g('0C');
    const o2b = st['15'], o2a = st['14'];
    // fuel trim rules
    if ((has('P0171') || has('P0174') || has('P0300')) && lt != null && lt > 8) {
      add('vacuum', 14, E('Long fuel trim is high (' + SAD.n(lt, 1) + '%): the ECU is adding fuel.', 'تصحيح الوقود الطويل عالي (' + SAD.n(lt, 1) + '٪): الكمبيوتر بيزوّد بنزين.'));
      add('fuel_press', 6, E('Positive trims are also consistent with low fuel pressure.', 'التصحيح الموجب كمان ممكن يكون ضغط بنزين واطي.'));
      if (maf != null && rpm != null && rpm < 1000 && maf < 2.2) add('maf_dirty', 12, E('MAF at idle is low (' + SAD.n(maf, 2) + ' g/s) while trims are positive.', 'قراية MAF على السلانسيه واطية (' + SAD.n(maf, 2) + ' جم/ث) والتصحيح موجب.'));
      if (maf != null && rpm != null && rpm < 1000 && maf >= 2.2) add('vacuum', 8, E('MAF reads normal while trims are high: unmetered air is more likely than a bad MAF.', 'MAF طبيعي والتصحيح عالي: هوا مش مقاس، وده أكتر احتمالاً من إن MAF تالف.'));
    }
    if (has('P0171') && has('P0300')) add('vacuum', 8, E('Lean code together with misfire: a lean misfire is a common pattern.', 'كود خليط فقير مع ميسفاير: ده نمط شايع للميسفاير اللي سببه خليط فقير.', 'rule'));
    if (has('P0171') && has('P0420')) { add('cat', -10, E('Lean condition is present: fix it first, the catalyst code may be a consequence.', 'فيه خليط فقير: صلّحه الأول، وكود الكاتاليزر ممكن يكون نتيجته.', 'rule')); add('o2_up', 5); }
    if ((has('P0301') || has('P0302') || has('P0303') || has('P0304') || has('P0300')) && st['0C'] && st['0C'].max - st['0C'].min > 180)
      add('coil', 8, E('RPM is unstable (spread ' + SAD.n(st['0C'].max - st['0C'].min) + ' rpm) at idle, matching a real misfire.', 'اللفات مش مستقرة (فرق ' + SAD.n(st['0C'].max - st['0C'].min) + ' لفة) على السلانسيه، وده بيطابق ميسفاير فعلي.'));
    if ((has('P0128') || has('P0125')) && ect != null && st['05'] && st['05'].max < 78 && st['0C'] && st['1F'] && st['1F'].max > 100)
      add('thermo', 15, E('Coolant never exceeded ' + SAD.n(st['05'].max) + ' °C after ' + SAD.n(st['1F'].max) + ' s of running.', 'حرارة المياه ما عدّتش ' + SAD.n(st['05'].max) + ' °م بعد ' + SAD.n(st['1F'].max) + ' ثانية تشغيل.'));
    if (has('P0420') && o2b && o2a && (o2b.max - o2b.min) > 0.5) add('cat', 14, E('Downstream O2 swings ' + SAD.n(o2b.min, 2) + '-' + SAD.n(o2b.max, 2) + ' V like the upstream sensor: catalyst not storing oxygen.', 'الأكسجين الخلفي بيتذبذب ' + SAD.n(o2b.min, 2) + '-' + SAD.n(o2b.max, 2) + ' فولت زي الأمامي: الكاتاليزر مش بيخزن أكسجين.'));
    if (has('P0420') && o2b && (o2b.max - o2b.min) < 0.2) add('cat', -14, E('Downstream O2 is steady: the catalyst appears to work; suspect sensor/leak instead.', 'الأكسجين الخلفي ثابت: الكاتاليزر شكله سليم؛ شك في الحساس أو في تسريب.'));
    if ((has('P0562') || has('P0A94')) && volt != null && volt < 12.6) {
      add('alt', 12, E('Charging voltage with engine running is low (' + SAD.n(volt, 2) + ' V; expect about 13.8-14.7 V).', 'جهد الشحن والمحرك داير واطي (' + SAD.n(volt, 2) + ' فولت؛ المتوقع ١٣.٨-١٤.٧).'));
      add('batt', 6); add('terminal', 6);
    }
    if (has('P0562') && volt != null && volt >= 13.5) add('alt', -20, E('Voltage is healthy now (' + SAD.n(volt, 2) + ' V): the fault may be intermittent.', 'الجهد سليم دلوقتي (' + SAD.n(volt, 2) + ' فولت): ممكن يكون العطل متقطع.'));
    if (has('P0113') && st['0F'] && st['0F'].avg < -30) add('wiring', 14, E('IAT reads ' + SAD.n(st['0F'].avg) + ' °C (impossible): open circuit pattern.', 'IAT بيقرا ' + SAD.n(st['0F'].avg) + ' (مستحيل): ده شكل دايرة مفتوحة.'));
    if (has('P0741') && rpm != null && st['0D'] && st['0D'].avg > 60 && rpm > 2800) add('tcc', 12, E('Engine rpm is high (' + SAD.n(rpm) + ') at ' + SAD.n(st['0D'].avg) + ' km/h: converter not locking.', 'لفات المحرك عالية (' + SAD.n(rpm) + ') عند ' + SAD.n(st['0D'].avg) + ' كم/س: القابض مش ماسك.'));
    if (has('P0AA6')) add('hv_insul', 10, E('Isolation fault reported by the battery management system.', 'نظام إدارة البطارية بلّغ عن عطل عزل.', 'code'));
    ['C0035', 'C0040'].forEach((c) => { if (has(c) && has('P0500')) add('wheel_sens', 8, E('Wheel-speed fault together with speed-signal fault.', 'عطل في سرعة العجلة مع عطل في إشارة السرعة.', 'rule')); });
    if (codes.some((c) => c[0] === 'U')) add('can', 6, E('Network (U) codes present: check power/ground and CAN before replacing any module.', 'أكواد شبكة (U): افحص التغذية والأرضي وCAN قبل ما تغيّر أي وحدة.', 'rule'));
    // user verification results
    const tests = scan.tests || {};
    const list = Object.values(scores).map((s) => {
      const c = SAD.CAUSES[s.id]; const t = tests[s.id];
      let score = Math.max(0, Math.min(MAX_PROBABLE, Math.round(s.score)));
      let status = 'probable';
      if (t === 'fail') score = Math.round(score * 0.2); // test did not support this cause
      if (t === 'pass') { status = 'confirmed'; score = 100; }
      const level = t === 'pass' ? 'high' : score >= 55 ? 'high' : score >= 30 ? 'medium' : 'low';
      return { id: s.id, cause: c, score, level, status, tested: t || null, evidence: s.evidence, codes: Array.from(s.codes), dataOk: s.evidence.length > 0 };
    }).filter((x) => x.cause && (x.score > 6 || x.status === 'confirmed')).sort((a, b) => b.score - a.score);
    // overall confidence: depends on how much evidence beyond the codes alone
    const evCount = list.reduce((a, x) => a + x.evidence.length, 0);
    const hasLive = Object.keys(st).length > 0;
    const overall = !codes.length ? 'none' : !hasLive ? 'low' : evCount >= 3 ? 'medium' : 'low';
    return { causes: list, overall, hasLive, codes, warnings: warningsFor(scan) };
  }
  function warningsFor(scan) {
    const w = [];
    (scan.dtcs || []).forEach((d) => { const i = SAD.dtcInfo(d.code); if (i.sev >= 4) w.push({ code: d.code, en: 'Critical: ' + i.en, ar: 'حرج: ' + i.ar }); });
    return w;
  }
  /* before / after comparison of two scans */
  function compare(a, b) {
    const ca = new Set((a.dtcs || []).map((d) => d.code)), cb = new Set((b.dtcs || []).map((d) => d.code));
    const fixed = [...ca].filter((c) => !cb.has(c)), still = [...ca].filter((c) => cb.has(c)), added = [...cb].filter((c) => !ca.has(c));
    const rows = [];
    Object.keys(Object.assign({}, a.stats || {}, b.stats || {})).forEach((pid) => {
      const p = SAD.pidById(pid); const x = a.stats && a.stats[pid], y = b.stats && b.stats[pid]; if (!p || !x || !y) return;
      rows.push({ pid, p, before: x.avg, after: y.avg, delta: y.avg - x.avg });
    });
    return { fixed, still, added, rows };
  }
  SAD.engine = { analyze, compare, MAX_PROBABLE };
})();
