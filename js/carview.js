/* The car map: one flat drawing of the car, and every part on it is a way in.
   A part carries a mark when a stored code belongs to its system, so the car
   itself shows where the car is complaining. It is a navigation drawing, not a
   live model and not live data, and the screen says so. No images, no libraries,
   no network: the whole drawing is inline SVG. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc;

  /* id, Arabic name, English name, systems it stands for, where it goes, dot position */
  const PARTS = [
    { id: 'cooling', ar: 'التبريد', en: 'Cooling', sys: ['engine', 'hvac'], route: 'live', x: 40, y: 84 },
    { id: 'engine', ar: 'الموتور', en: 'Engine', sys: ['engine'], route: 'analysis', x: 72, y: 74 },
    { id: 'electrical', ar: 'الكهربا والبطارية', en: 'Electrical and battery', sys: ['bcm', 'network', 'ev'], route: 'battery', x: 112, y: 70 },
    { id: 'gearbox', ar: 'الفتيس', en: 'Transmission', sys: ['tcm'], route: 'car', x: 160, y: 86 },
    { id: 'brakes', ar: 'العجل والفرامل', en: 'Wheels and brakes', sys: ['abs', 'tpms'], route: 'car', x: 86, y: 104 },
    { id: 'suspension', ar: 'العفشة', en: 'Suspension and steering', sys: ['eps'], route: 'car', x: 250, y: 104 },
    { id: 'exhaust', ar: 'العادم', en: 'Exhaust', sys: ['engine'], route: 'ready', x: 300, y: 92 }
  ];

  function codesFor(part) {
    const all = SAD.allDtcs ? SAD.allDtcs() : [];
    return all.filter((d) => {
      const i = SAD.dtcInfo(d.code) || {};
      const systems = i.systems || [];
      return systems.some((s) => part.sys.indexOf(s) >= 0);
    }).map((d) => ({ code: d.code, status: d.status, sev: (SAD.dtcInfo(d.code) || {}).sev || 0 }));
  }

  function stateOf(part) {
    const c = codesFor(part);
    if (!c.length) return { cls: 'ok', n: 0, worst: 0 };
    const worst = Math.max.apply(null, c.map((x) => x.sev));
    return { cls: worst >= 3 ? 'bad' : 'warn', n: c.length, worst };
  }

  SAD.carMapHtml = function (opts) {
    const o = opts || {};
    const states = {};
    PARTS.forEach((p) => (states[p.id] = stateOf(p)));
    const marked = PARTS.filter((p) => states[p.id].n);
    const svg = `<svg class="carmap-svg" viewBox="0 0 340 150" role="img" aria-label="${esc(T('Drawing of the car with a numbered part for each system', 'رسمة للعربية وفيها رقم لكل نظام'))}">
      <path class="cm-body" d="M18 96 L26 72 Q30 62 44 60 L94 57 L114 36 Q120 30 130 30 L198 30 Q208 30 214 37 L234 57 L292 63 Q306 66 310 79 L312 96 Q312 103 303 103 L27 103 Q18 103 18 96 Z"/>
      <path class="cm-win" d="M120 42 L136 34 L188 34 L206 45 Z"/>
      <path class="cm-win" d="M212 45 L226 56 L212 56 Z"/>
      <path class="cm-line" d="M18 96 L312 96"/>
      <circle class="cm-wheel" cx="86" cy="104" r="21"/><circle class="cm-hub" cx="86" cy="104" r="9"/>
      <circle class="cm-wheel" cx="250" cy="104" r="21"/><circle class="cm-hub" cx="250" cy="104" r="9"/>
      <path class="cm-line" d="M8 128 L332 128"/>
      ${PARTS.map((p, i) => {
        const st = states[p.id];
        const cls = 'hot ' + st.cls + (st.n ? ' on' : '');
        const label = esc(T(p.en + (st.n ? ' — ' + st.n + ' code(s)' : ''), p.ar + (st.n ? ' — ' + st.n + ' كود' : '')));
        return `<g class="${cls}" data-part="${p.id}" tabindex="0" role="link" aria-label="${label}">
          <circle class="hit" cx="${p.x}" cy="${p.y}" r="16"/>
          <circle class="dot" cx="${p.x}" cy="${p.y}" r="9"/>
          <text class="num" x="${p.x}" y="${p.y + 3.5}" text-anchor="middle">${i + 1}</text>
        </g>`;
      }).join('')}
    </svg>`;
    const legend = `<div class="carmap-legend">${PARTS.map((p, i) => {
      const st = states[p.id];
      return `<a class="cm-item ${st.cls}" href="#/${p.route}" data-part="${p.id}">
        <span class="cm-n">${i + 1}</span><span class="cm-t">${esc(T(p.en, p.ar))}</span>
        ${st.n ? `<span class="chip ${st.cls}">${st.n}</span>` : ''}</a>`;
    }).join('')}</div>`;
    return `<div class="carmap ${o.plain ? 'plain' : ''}">
      <div class="row wrap" style="align-items:center;gap:.7rem">
        ${SAD.mascot ? SAD.mascot(44) : ''}
        <p style="flex:1;min-width:11rem;margin:0">${T('Every part is a way in: tap a number to open that system.', 'كل جزء باب: دوس على الرقم يفتحلك النظام بتاعه.')}</p>
      </div>
      ${svg}${legend}
      <p class="muted small">${T('This is a navigation drawing, not a live model of your car and not live data. A mark means a stored code belongs to that system, not that the part is broken.', 'الرسمة دي للتنقّل بس: مش موديل حي لعربيتك ولا قراءات لحظية. العلامة معناها إن فيه كود مخزّن في النظام ده، مش إن الجزء بايظ.')}</p>
      ${marked.length ? '' : `<p class="muted small">${T('No stored code points at any part right now.', 'مفيش كود مخزّن بيشاور على أي جزء دلوقتي.')}</p>`}
    </div>`;
  };

  /* wire the drawing and the legend to the routes */
  SAD.carMapWire = function (root) {
    const host = root || document;
    const go = (id) => { const p = PARTS.filter((x) => x.id === id)[0]; if (p) location.hash = '#/' + p.route; };
    SAD.$$('.carmap [data-part]', host).forEach((el) => {
      if (el.tagName === 'A') return;
      el.addEventListener('click', () => go(el.getAttribute('data-part')));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(el.getAttribute('data-part')); } });
    });
  };
})();
