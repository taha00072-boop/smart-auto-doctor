/* The car map: one drawing of the car, and every part on it is a way in.
   A part carries a mark when a stored code belongs to its system, so the car
   itself shows where the car is complaining. It is a navigation drawing, not a
   live model and not live data, and the screen says so. No images, no libraries,
   no network: the whole drawing is inline SVG with gradients only (no filters). */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc;

  /* id, Arabic name, English name, systems it stands for, where it goes,
     where its number sits (outside the body) and what the leader line points at */
  const PARTS = [
    { id: 'cooling', ar: 'التبريد', en: 'Cooling and A/C', sys: ['hvac'], route: 'live', dot: [34, 26], to: [36, 64] },
    { id: 'engine', ar: 'الموتور', en: 'Engine', sys: ['engine'], route: 'analysis', dot: [72, 22], to: [72, 58] },
    { id: 'electrical', ar: 'الكهربا والبطارية', en: 'Electrical and battery', sys: ['bcm', 'network', 'ev'], route: 'battery', dot: [112, 14], to: [112, 41] },
    { id: 'gearbox', ar: 'الفتيس', en: 'Transmission', sys: ['tcm'], route: 'car', dot: [176, 12], to: [176, 33] },
    { id: 'brakes', ar: 'العجل والفرامل', en: 'Wheels and brakes', sys: ['abs', 'tpms'], route: 'car', dot: [86, 136], to: [86, 126] },
    { id: 'suspension', ar: 'العفشة', en: 'Suspension and steering', sys: ['eps'], route: 'car', dot: [250, 136], to: [250, 126] },
    { id: 'exhaust', ar: 'العادم', en: 'Exhaust', sys: [], route: 'ready', dot: [331, 85], to: [311, 101] }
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
    if (!c.length) return { cls: 'ok', n: 0 };
    const worst = Math.max.apply(null, c.map((x) => x.sev));
    return { cls: worst >= 3 ? 'bad' : 'warn', n: c.length };
  }

  const BODY = 'M18 96 L26 72 Q30 62 44 60 L94 57 L114 36 Q120 30 130 30 L198 30 Q208 30 214 37 L234 57 L292 63 Q306 66 310 79 L312 96 Q312 103 303 103 L27 103 Q18 103 18 96 Z';

  function svgDrawing(states) {
    const wheel = (cx) => `<g>
        <circle cx="${cx}" cy="104" r="21" fill="#0b0e13"/>
        <circle cx="${cx}" cy="104" r="21" fill="none" stroke="#2a3140" stroke-width="1"/>
        <circle cx="${cx}" cy="104" r="10" fill="url(#cmRim)"/>
        <path stroke="#6b5a26" stroke-width="1.2" d="M${cx} 95 L${cx} 113 M${cx - 8} 99 L${cx + 8} 109 M${cx - 8} 109 L${cx + 8} 99"/>
        <circle cx="${cx}" cy="104" r="2.6" fill="#f7e7b0"/></g>`;
    return `<svg class="carmap-svg" viewBox="0 0 340 150" role="img" aria-label="${esc(T('Drawing of the car with a numbered part for each system', 'رسمة للعربية وفيها رقم لكل نظام'))}">
      <defs>
        <linearGradient id="cmBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4a5a75"/><stop offset=".45" stop-color="#2b3446"/><stop offset="1" stop-color="#131820"/>
        </linearGradient>
        <linearGradient id="cmSheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity=".05"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="cmShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/>
        </linearGradient>
        <linearGradient id="cmGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#8fb6e6"/><stop offset=".5" stop-color="#2d4260"/><stop offset="1" stop-color="#0d1420"/>
        </linearGradient>
        <linearGradient id="cmLens" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff8d8"/><stop offset="1" stop-color="#c9a63c"/>
        </linearGradient>
        <linearGradient id="cmTail" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#8f2b26"/><stop offset="1" stop-color="#d65447"/>
        </linearGradient>
        <linearGradient id="cmMetal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4c566b"/><stop offset="1" stop-color="#232a36"/>
        </linearGradient>
        <radialGradient id="cmRim" cx=".42" cy=".36" r=".8">
          <stop offset="0" stop-color="#f7e7b0"/><stop offset="1" stop-color="#96762a"/>
        </radialGradient>
        <radialGradient id="cmShadow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="cmClip"><path d="${BODY}"/></clipPath>
      </defs>
      <ellipse cx="170" cy="128" rx="152" ry="10" fill="url(#cmShadow)"/>
      <path fill="url(#cmBody)" d="${BODY}"/>
      <g clip-path="url(#cmClip)">
        <rect x="0" y="0" width="340" height="150" fill="url(#cmSheen)"/>
        <rect x="0" y="0" width="340" height="150" fill="url(#cmShade)"/>
      </g>
      <path fill="url(#cmGlass)" d="M122 52 L136 36 L157 36 L157 52 Z"/>
      <path fill="url(#cmGlass)" d="M163 36 L192 36 L203 52 L163 52 Z"/>
      <path fill="#fff" opacity=".22" d="M127 49 L138 38 L149 38 L149 43 Z"/>
      <path fill="#fff" opacity=".14" d="M167 38 L176 38 L170 47 L167 47 Z"/>
      <g clip-path="url(#cmClip)"><rect x="157" y="37" width="5.5" height="16" fill="#0e131b"/></g>
      <path fill="none" stroke="#0b1017" stroke-width=".9" opacity=".5" d="M96 58 L96 101 M214 53 L214 101"/>
      <rect x="101" y="79" width="13" height="3" rx="1.5" fill="#8d7a45"/>
      <rect x="166" y="79" width="13" height="3" rx="1.5" fill="#8d7a45"/>
      <rect x="23" y="83" width="12" height="10.5" rx="2.5" fill="#0b1017" opacity=".85"/>
      <path stroke="#39414f" stroke-width="1.1" d="M25 86 L33 86 M25 88.5 L33 88.5 M25 91 L33 91"/>
      <path fill="url(#cmLens)" opacity=".95" d="M27 75 Q34 72.5 42 74 L43.5 80.5 Q35 82.5 28 80.5 Z"/>
      <path fill="#fff" opacity=".5" d="M29 76.5 Q34 75 40 76 L40.5 77.5 Q34 76.5 29.5 78 Z"/>
      <g clip-path="url(#cmClip)">
        <rect x="296" y="70" width="18" height="15" rx="3.5" fill="url(#cmTail)"/>
        <rect x="298" y="71.6" width="14" height="3" rx="1.5" fill="#f0857a" opacity=".45"/>
      </g>
      <!-- the exhaust runs under the rear: pipe, muffler canister, tail pipe -->
      <path d="M260 104.2 L291 104.2" stroke="#39414f" stroke-width="3.4" stroke-linecap="round"/>
      <rect x="289" y="101.2" width="17" height="7" rx="3.2" fill="url(#cmMetal)" stroke="#4b5468" stroke-width=".6"/>
      <path d="M304 104.6 L313.5 104.6" stroke="#7c8698" stroke-width="3" stroke-linecap="butt"/>
      <ellipse cx="313.6" cy="104.6" rx="1.1" ry="1.5" fill="#070a0f"/>
      ${wheel(86)}${wheel(250)}
      ${PARTS.map((p, i) => {
        const st = states[p.id];
        const label = esc(T(p.en + (st.n ? ' — ' + st.n + (st.n === 1 ? ' code' : ' codes') : ''), p.ar + (st.n ? ' — ' + ' ' + SAD.arCount(st.n, {one:'كود واحد',two:'كودين',few:'أكواد',many:'كود'}) : '')));
        return `<g class="hot ${st.cls}${st.n ? ' on' : ''}" data-part="${p.id}" tabindex="0" role="link" aria-label="${label}">
          <path class="lead" d="M${p.dot[0]} ${p.dot[1]} L${p.to[0]} ${p.to[1]}"/>
          <circle class="hit" cx="${p.dot[0]}" cy="${p.dot[1]}" r="18"/>
          <circle class="dot" cx="${p.dot[0]}" cy="${p.dot[1]}" r="7"/>
          <text class="num" x="${p.dot[0]}" y="${p.dot[1] + 2.8}" text-anchor="middle">${i + 1}</text>
        </g>`;
      }).join('')}
    </svg>`;
  }

  /* the same seven parts the drawing numbers, so the photo tiles can never drift from it */
  SAD.carParts = PARTS;

  SAD.carMapHtml = function () {
    const states = {};
    PARTS.forEach((p) => (states[p.id] = stateOf(p)));
    const marked = PARTS.filter((p) => states[p.id].n);

    const legend = `<div class="carmap-legend">${PARTS.map((p, i) => {
      const st = states[p.id];
      return `<a class="cm-item ${st.cls}" href="#/${p.route}" data-part="${p.id}">
        <span class="cm-n">${i + 1}</span><span class="cm-t">${esc(T(p.en, p.ar))}</span>
        ${st.n ? `<span class="chip ${st.cls}">${T(st.n === 1 ? '1 code' : st.n + ' codes', SAD.arCount(st.n, {one:'كود واحد',two:'كودين',few:'أكواد',many:'كود'}))}</span>` : ''}</a>`;
    }).join('')}</div>`;

    return `<div class="carmap">
      <div class="row wrap" style="align-items:center;gap:.7rem">
        ${SAD.mascot ? SAD.mascot(44) : ''}
        <p style="flex:1;min-width:11rem;margin:0">${T('Every part is a way in: tap a number to open that system.', 'كل جزء باب: دوس على الرقم يفتحلك النظام بتاعه.')}</p>
      </div>
      ${svgDrawing(states)}${legend}
      <p class="muted small">${T('This is a navigation drawing, not a live model of your car and not live data. A mark means a stored code belongs to that system, not that the part is broken.', 'الرسمة دي للتنقّل بس: مش موديل حي لعربيتك ولا قراءات لحظية. العلامة معناها إن فيه كود مخزّن في النظام ده، مش إن الجزء بايظ.')}</p>
      ${marked.length ? '' : `<p class="muted small">${T('No stored code points at any part right now.', 'مفيش كود مخزّن بيشاور على أي جزء دلوقتي.')}</p>`}
    </div>`;
  };

  /* wire the drawing and the legend to the routes */
  SAD.carMapWire = function (root) {
    const host = root || document;
    const go = (id) => { const p = PARTS.filter((x) => x.id === id)[0]; if (p) { if (SAD.nav) SAD.nav(p.route); else location.hash = '#/' + p.route; } };
    SAD.$$('.carmap [data-part]', host).forEach((el) => {
      if (el.tagName === 'A') return;
      el.addEventListener('click', () => go(el.getAttribute('data-part')));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(el.getAttribute('data-part')); } });
    });
  };
})();
