/* Hand-written SVG / canvas UI parts: gauges, charts, car schematic. No libraries, no images. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const ui = (SAD.ui = {});
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- gauge ---------- */
  ui.gaugeHTML = (id) => `<div class="gauge" data-pid="${id}"><svg viewBox="0 0 120 84" aria-hidden="true"><path class="g-track" d="M15 70 A45 45 0 1 1 105 70"/><path class="g-val" d="M15 70 A45 45 0 1 1 105 70" stroke-dasharray="0 400"/></svg><div class="g-num">-</div><div class="g-unit"></div><div class="g-name"></div></div>`;
  ui.gaugeUpdate = function (el, pid, v) {
    const p = SAD.pidById(pid); if (!p) return;
    const val = SAD.$('.g-val', el), num = SAD.$('.g-num', el);
    SAD.$('.g-unit', el).textContent = p.unit; SAD.$('.g-name', el).textContent = SAD.L(p);
    if (v == null) { num.textContent = '-'; val.setAttribute('stroke-dasharray', '0 400'); return; }
    const f = Math.max(0, Math.min(1, (v - p.min) / (p.max - p.min)));
    val.setAttribute('stroke-dasharray', (f * 212).toFixed(1) + ' 400'); // arc length ~212
    const d = Math.abs(v) >= 100 || p.unit === 'rpm' || p.unit === 'km/h' ? 0 : Math.abs(v) >= 10 ? 1 : 2;
    num.textContent = SAD.n(v, p.id === '42' ? 2 : d);
    const bad = p.warn && ((p.warn[0] != null && v < p.warn[0]) || (p.warn[1] != null && v > p.warn[1]));
    el.classList.toggle('bad', !!bad);
  };

  /* ---------- line chart on canvas ---------- */
  ui.chart = function (canvas, series, opts) {
    opts = opts || {};
    const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth || 300, h = canvas.clientHeight || 160;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const cs = getComputedStyle(document.documentElement);
    const grid = cs.getPropertyValue('--line').trim() || '#333', txt = cs.getPropertyValue('--muted').trim() || '#999';
    const colors = ['#d4af37', '#4fc3f7', '#ef5350', '#81c784', '#ba68c8'];
    const padL = 46, padB = 16, padT = 8, padR = 6;
    let min = Infinity, max = -Infinity, nmax = 0;
    series.forEach((s) => { s.data.forEach((v) => { if (v != null) { min = Math.min(min, v); max = Math.max(max, v); } }); nmax = Math.max(nmax, s.data.length); });
    if (opts.min != null) min = opts.min; if (opts.max != null) max = opts.max;
    if (!isFinite(min) || min === max) { min = (isFinite(min) ? min : 0) - 1; max = min + 2; }
    const pr = (max - min) * 0.08; if (opts.min == null) min -= pr; if (opts.max == null) max += pr;
    c.strokeStyle = grid; c.fillStyle = txt; c.font = '11px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; c.lineWidth = 1; c.direction = 'ltr'; c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) { const y = padT + ((h - padT - padB) * i) / 4; c.beginPath(); c.moveTo(padL, y); c.lineTo(w - padR, y); c.stroke(); c.fillText((max - ((max - min) * i) / 4).toFixed(Math.abs(max) < 20 ? 1 : 0), padL - 5, y); }
    series.forEach((s, si) => {
      c.strokeStyle = s.color || colors[si % colors.length]; c.lineWidth = 1.8; c.beginPath(); let started = false;
      s.data.forEach((v, i) => {
        if (v == null) { started = false; return; }
        const x = padL + ((w - padL - padR) * i) / Math.max(1, (opts.len || nmax) - 1), y = padT + (h - padT - padB) * (1 - (v - min) / (max - min));
        if (!started) { c.moveTo(x, y); started = true; } else c.lineTo(x, y);
      }); c.stroke();
    });
    if (opts.xLabel) { c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(opts.xLabel, padL, h - 3); }
  };
  ui.legend = (series) => series.map((s, i) => `<span class="lg"><i style="background:${s.color || ['#d4af37', '#4fc3f7', '#ef5350', '#81c784', '#ba68c8'][i % 5]}"></i>${SAD.esc(s.name)}</span>`).join('');

  /* ---------- car schematic ---------- */
  const TOP = { engine: [150, 78], eps: [98, 150], hvac: [150, 168], network: [204, 186], tcm: [150, 232], srs: [150, 288], bcm: [204, 336], ev: [150, 398], abs: [58, 126], tpms: [242, 456] };
  const SIDE = { engine: [96, 92], eps: [150, 82], hvac: [205, 78], network: [250, 88], tcm: [175, 128], srs: [300, 80], bcm: [380, 90], ev: [290, 140], abs: [92, 160], tpms: [488, 160] };
  const bodyTop = `<g class="car-body"><path d="M95 40 Q150 18 205 40 Q222 60 224 120 L226 330 Q226 440 212 490 Q150 512 88 490 Q74 440 74 330 L76 120 Q78 60 95 40Z" class="shell"/>
    <path d="M100 118 Q150 100 200 118 L208 190 L92 190Z" class="glass"/><path d="M92 205 H208 V300 H92Z" class="roof"/><path d="M96 316 L204 316 L196 372 Q150 382 104 372Z" class="glass"/>
    <path d="M110 60 Q150 48 190 60 L196 100 Q150 90 104 100Z" class="hood"/><rect x="48" y="96" width="22" height="58" rx="8" class="tyre"/><rect x="230" y="96" width="22" height="58" rx="8" class="tyre"/><rect x="48" y="404" width="22" height="64" rx="8" class="tyre"/><rect x="230" y="404" width="22" height="64" rx="8" class="tyre"/>
    <path d="M70 190 L52 200 L62 214 L76 206Z M230 190 L248 200 L238 214 L224 206Z" class="shell"/></g>`;
  const bodySide = `<g class="car-body"><path d="M30 150 Q30 118 60 112 L140 104 Q190 60 260 56 L350 58 Q410 66 440 108 L520 118 Q560 124 562 150 L562 168 L30 168Z" class="shell"/>
    <path d="M150 104 Q190 70 250 66 L252 106Z M262 66 L345 68 Q392 76 416 108 L262 108Z" class="glass"/><circle cx="110" cy="170" r="30" class="tyre"/><circle cx="490" cy="170" r="30" class="tyre"/><circle cx="110" cy="170" r="14" class="rim"/><circle cx="490" cy="170" r="14" class="rim"/></g>`;

  /* systems: { key: {sev:0..4, count} } ; labels: {key: text} ; onSelect(key) */
  ui.schematic = function (host, systems, labels, selected, onSelect) {
    const mk = (pos, view) => SAD.SYSTEMS.map((k) => {
      const [x, y] = pos[k]; const s = systems[k]; const lvl = !s ? 'ok' : s.sev >= 3 ? 'bad' : 'warn';
      return `<g class="mk ${lvl} ${selected === k ? 'sel' : ''}" data-sys="${k}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${SAD.esc(labels[k])}">
        ${lvl === 'bad' ? '<circle class="pulse" r="12"/>' : ''}<circle class="dot" r="${lvl === 'ok' ? 7 : 12}"/>${lvl !== 'ok' ? '<text class="ex" y="5" text-anchor="middle">!</text>' : ''}
        <text class="lab" y="${lvl === 'ok' ? 20 : 26}" text-anchor="middle">${SAD.esc(labels[k])}</text></g>`;
    }).join('');
    host.innerHTML = `<div class="stage" id="stage"><div class="flipper" id="flipper">
      <svg class="face front" viewBox="0 0 300 530" role="img" aria-label="top view">${bodyTop}${mk(TOP)}</svg>
      <svg class="face back" viewBox="0 0 592 230" role="img" aria-label="side view">${bodySide}${mk(SIDE)}</svg></div></div>
      <div class="rot-ctl"><button class="btn sm" data-v="top">${SAD.t('car.viewTop')}</button><button class="btn sm" data-v="tilt">${SAD.t('car.view3d')}</button><button class="btn sm" data-v="side">${SAD.t('car.viewSide')}</button>
      <label class="spin"><input type="checkbox" id="autospin"> ${SAD.t('car.autoRotate')}</label></div>`;
    SAD.$$('.mk', host).forEach((g) => { const f = () => onSelect(g.dataset.sys); g.addEventListener('click', f); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); });
    const fl = SAD.$('#flipper', host), stage = SAD.$('#stage', host);
    const st = ui.rot = ui.rot && ui.rot.keep ? ui.rot : { rx: 0, rz: 0, ry: 0, tx: 0, tz: 0, ty: 0, auto: false };
    const apply = () => { fl.style.transform = `rotateX(${st.rx}deg) rotateY(${st.ry}deg) rotateZ(${st.rz}deg)`; };
    const go = (rx, ry, rz) => { fl.style.transition = 'transform .8s cubic-bezier(.3,.7,.2,1)'; st.rx = rx; st.ry = ry; st.rz = rz; apply(); };
    SAD.$$('[data-v]', host).forEach((b) => b.addEventListener('click', () => { const v = b.dataset.v; if (v === 'top') go(0, 0, 0); if (v === 'tilt') go(52, 0, -28); if (v === 'side') go(0, 180, 0); }));
    let drag = null;
    stage.addEventListener('pointerdown', (e) => { if (e.target.closest('.mk')) return; drag = { x: e.clientX, y: e.clientY, rx: st.rx, rz: st.rz, ry: st.ry }; stage.setPointerCapture(e.pointerId); fl.style.transition = 'none'; });
    stage.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(st.ry % 360) > 90 && Math.abs(st.ry % 360) < 270) { st.rz = drag.rz + dx * 0.4; } else st.rz = drag.rz + dx * 0.4; st.rx = Math.max(0, Math.min(70, drag.rx - dy * 0.3)); apply(); });
    stage.addEventListener('pointerup', () => { drag = null; });
    const auto = SAD.$('#autospin', host); auto.checked = st.auto;
    let raf = 0; const spin = () => { if (!auto.checked || !document.body.contains(host)) return; st.rz = (st.rz + 0.25) % 360; if (st.rx < 30) st.rx = 30; fl.style.transition = 'none'; apply(); raf = requestAnimationFrame(spin); };
    auto.addEventListener('change', () => { st.auto = auto.checked; cancelAnimationFrame(raf); if (auto.checked && !matchMedia('(prefers-reduced-motion: reduce)').matches) spin(); else if (!auto.checked) go(st.rx, st.ry, 0); });
    apply(); st.keep = true;
  };

/* One row of links to the screens that belong with this one. */
SAD.relLinks = function (items) {
  const T = SAD.T, esc = SAD.esc;
  if (!items || !items.length) return '';
  return `<div class="row wrap noprint rel" style="margin-top:.6rem;align-items:center;gap:.4rem">
    <span class="muted small">${T('Also useful here', 'مفيد هنا كمان')}:</span>
    ${items.map((x) => `<a class="btn sm" href="#/${esc(x.r)}">${esc(T(x.en, x.ar))}</a>`).join('')}</div>`;
};
})();
