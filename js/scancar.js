/* Scanning car animation + body-type diagram with inspection zones. Zones are checklists, not live status. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const BODIES = {
    sedan: { en: 'Sedan', ar: 'سيدان', d: 'M20 96 Q22 80 44 74 L74 50 Q82 44 96 44 H146 Q160 44 170 52 L196 72 Q232 76 240 94 V108 H20Z', glass: 'M84 52 H120 V72 H64Z M126 52 H150 Q158 52 164 58 L178 72 H126Z', wx: [64, 196], zx: { front: 28, engine: 56, cabin: 118, rear: 224 } },
    hatch: { en: 'Hatchback', ar: 'هاتشباك', d: 'M22 96 Q24 80 44 74 L72 48 Q80 42 94 42 H170 Q184 42 192 52 L206 72 Q232 76 238 94 V108 H22Z', glass: 'M82 50 H118 V72 H62Z M124 50 H172 Q180 50 186 58 L196 72 H124Z', wx: [64, 196], zx: { front: 30, engine: 56, cabin: 124, rear: 222 } },
    suv: { en: 'SUV', ar: 'دفع رباعي', d: 'M18 98 Q18 78 40 72 L66 44 Q74 38 90 38 H182 Q198 38 204 50 L212 70 Q238 74 242 96 V110 H18Z', glass: 'M76 46 H118 V70 H58Z M124 46 H184 Q192 46 196 56 L202 70 H124Z', wx: [64, 198], zx: { front: 26, engine: 52, cabin: 122, rear: 226 } },
    pickup: { en: 'Pickup', ar: 'بيك أب', d: 'M16 98 Q18 80 40 74 L66 46 Q74 40 90 40 H128 L134 74 H238 V110 H16Z', glass: 'M76 48 H118 V72 H58Z', wx: [62, 202], zx: { front: 26, engine: 52, cabin: 100, rear: 200 } },
    van: { en: 'Van', ar: 'فان', d: 'M16 98 V50 Q16 38 30 36 H196 Q214 36 222 50 L240 76 V110 H16Z', glass: 'M30 46 H66 V72 H30Z M72 46 H196 Q204 46 210 56 L222 72 H72Z', wx: [58, 196], zx: { front: 24, engine: 40, cabin: 130, rear: 220 } }
  };
  const ZONES = {
    front: { en: 'Front end and lights', ar: 'مقدمة العربية والأنوار', sys: [], chk: [['Bumper, grille and headlights for cracks, water inside, uneven gaps', 'الصدّام والشبك والفوانيس: شروخ أو مياه جواها أو فواصل مش متساوية'], ['Radiator and condenser front: leaks, bent fins, oil film', 'الردياتير والكوندنسر من قدام: نزيز أو زعانف مبعوجة أو طبقة زيت']] },
    engine: { en: 'Engine bay', ar: 'كابوت المحرك', sys: ['engine'], chk: [['Oil and coolant level and colour, belts, hoses, battery terminals', 'مستوى ولون الزيت والمياه، السيور والخراطيم، أقطاب البطارية'], ['Wires and connectors near the fault: rubbed, loose, corroded', 'الأسلاك والفيش جنب العطل: متقشرة أو مرتخية أو عليها صدا'], ['Vacuum hoses and intake joints: cracks or loose clamps', 'خراطيم الفاكيوم ووصلات السحب: شروخ أو كلامبات مرتخية']] },
    cabin: { en: 'Cabin and dashboard', ar: 'الكابينة والتابلوه', sys: ['srs', 'bcm'], chk: [['Warning lights with the key on, then off after start', 'لمبات التحذير والكونتاكت مفتوح، وتطفي بعد التشغيل'], ['Fuse box and OBD socket: pins, burnt fuses', 'علبة الفيوزات وفيشة الفحص: أطراف وفيوزات محروقة']] },
    wheels: { en: 'Wheels and brakes', ar: 'العجلات والفرامل', sys: ['abs'], chk: [['Tyre wear and pressure, brake pad thickness, ABS sensor wires', 'تآكل الكاوتش وضغطه، سمك الفرامل، أسلاك حساسات ABS'], ['Noise or pulling when braking', 'صوت أو سحب لجنب وقت الفرملة']] },
    drive: { en: 'Gearbox and drive', ar: 'الفتيس والنقل', sys: ['tcm'], chk: [['Gearbox oil level and colour (burnt smell is a warning)', 'مستوى ولون زيت الفتيس (ريحة محروق تحذير)'], ['Shift quality: delay, slip, jerk', 'جودة التبديل: تأخير أو ترجيع أو خبطة']] },
    rear: { en: 'Rear and exhaust', ar: 'الخلفية والعادم', sys: [], chk: [['Exhaust: leaks, rattles, smoke colour, tailpipe soot', 'العادم: نزيز أو خشخشة أو لون الدخان أو سناج في الشكمان'], ['Boot: spare wheel, water ingress, rear lights', 'الشنطة: الاستبن وتسريب المياه وأنوار الخلف']] }
  };
  const SYS_ZONE = {}; Object.keys(ZONES).forEach((z) => ZONES[z].sys.forEach((s) => (SYS_ZONE[s] = z)));
  SAD.BODY = {
    types: Object.keys(BODIES), name: (t) => BODIES[t] ? t : 'sedan', L: (o) => (o ? (SAD.lang === 'ar' ? o.ar : o.en) : ''),
    label: (t) => BODIES[t] || BODIES.sedan, zoneName: (z) => ZONES[z],
    guess: function (v) {
      const m = ((v && (v.make + ' ' + v.model)) || '').toLowerCase();
      if (/hilux|l200|ranger|d-max|dmax|navara|triton|pickup/.test(m)) return 'pickup';
      if (/hiace|transit|sprinter|van|urvan|h1/.test(m)) return 'van';
      if (/rav4|tucson|sportage|x-trail|qashqai|kia seltos|creta|duster|suv|pajero|prado|cr-v|jolion|tiggo|x70|glc|x3|x5|kicks|tiguan/.test(m)) return 'suv';
      if (/yaris|i10|i20|picanto|spark|sunny hatch|fit|swift|clio|polo|golf|fiat 500|tipo hatch|mg3|hatch|eon|aveo hatch|atos|accent rb hatch|jazz|c3|208|bolt/.test(m)) return 'hatch';
      return 'sedan';
    }
  };
  function sysState(sys) { const o = {}; Object.keys(ZONES).forEach((z) => (o[z] = 0)); Object.keys(sys || {}).forEach((s) => { const z = SYS_ZONE[s] || 'cabin'; o[z] = Math.max(o[z], sys[s].sev || 1); }); return o; }
  function bodySVG(type, sel, state, scanF) {
    const b = BODIES[type] || BODIES.sedan; const z = b.zx;
    const pos = { front: [z.front, 88], engine: [z.engine, 64], cabin: [z.cabin, 60], drive: [(z.cabin + z.engine) / 2 + 14, 96], wheels: [b.wx[0], 108], rear: [z.rear, 86] };
    const dots = Object.keys(pos).map((k) => `<g class="zn ${state[k] >= 3 ? 'bad' : state[k] >= 1 ? 'warn' : ''} ${sel === k ? 'sel' : ''}" data-z="${k}" tabindex="0" role="button" aria-label="${esc(SAD.BODY.L(ZONES[k]))}"><circle cx="${pos[k][0]}" cy="${pos[k][1]}" r="11" class="zh"/><circle cx="${pos[k][0]}" cy="${pos[k][1]}" r="5" class="zd"/></g>`).join('');
    const scan = scanF != null ? `<rect x="${(scanF * 240).toFixed(1)}" y="26" width="3" height="94" class="scanline"/>` : '';
    return `<svg class="bodysvg" viewBox="0 0 260 130" aria-hidden="false"><path d="${b.d}" class="shell2"/><path d="${b.glass}" class="glass2"/>${b.wx.map((x) => `<circle cx="${x}" cy="108" r="14" class="tyre"/><circle cx="${x}" cy="108" r="5" class="hub"/>`).join('')}${dots}${scan}</svg>`;
  }
  SAD.scanCarHTML = (f, msg) => `<div class="scancar">${bodySVG(SAD.BODY.guess(SAD.vehicle()), null, sysState({}), f)}<div class="bar"><i style="width:${Math.round(f * 100)}%"></i></div><p>${esc(msg)}</p></div>`;

  const orig = V.car; let selZone = null;
  V.car = function (root) {
    orig(root); if (!root.querySelector('.carwrap')) return;
    const v = SAD.vehicle(); const bt = (v && v.body) || SAD.BODY.guess(v); const st = sysState(SAD.faultSystems());
    const box = document.createElement('section'); box.className = 'card';
    const draw = () => {
      const info = selZone ? ZONES[selZone] : null;
      box.innerHTML = `<h3>${T('Body view', 'شكل العربية')}: ${esc(SAD.BODY.L(SAD.BODY.label(bt)))}</h3>${bodySVG(bt, selZone, st)}
      <div class="row wrap">${SAD.BODY.types.map((t) => `<button class="btn sm ${t === bt ? 'primary' : ''}" data-bt="${t}">${esc(SAD.BODY.L(BODIES[t]))}</button>`).join('')}</div>
      <p class="muted small">${T('Dots are places to inspect. A red or amber dot means a code points at that system. It does not locate the part inside it.', 'النقط دي أماكن للفحص. النقطة الحمراء أو البرتقالية معناها إن في كود بيشاور على النظام ده، لكنها مش بتحدد مكان القطعة جواه.')}</p>
      ${info ? `<h4>${esc(SAD.BODY.L(info))}</h4><ul class="plain">${info.chk.map((c) => `<li>${esc(T(c[0], c[1]))}</li>`).join('')}</ul>` : `<p class="muted">${T('Tap a dot to see what to check there.', 'اضغط على نقطة عشان تشوف إيه اللي يتفحص هناك.')}</p>`}`;
      SAD.$$('[data-z]', box).forEach((g) => { const go = () => { selZone = g.dataset.z; draw(); }; g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(); }); });
      SAD.$$('[data-bt]', box).forEach((b) => b.addEventListener('click', () => { if (v) { v.body = b.dataset.bt; SAD.save(); } SAD.render(); }));
    };
    draw(); root.querySelector('.carwrap').before(box);
  };
  SAD.addTile && 0;
})();
