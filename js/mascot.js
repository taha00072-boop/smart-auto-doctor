/* The workshop apprentice: one inline SVG, drawn from the app's own palette.
   Five states (idle, listen, think, talk, alert), no external image, no text on the
   drawing, and every animation stops for prefers-reduced-motion or when the reader
   turns the character off in settings. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const P = {
    bg: '#0e1015', card: '#171a21', line: '#2b303b',
    gold: '#d4af37', gold2: '#f0d27a', gold3: '#a9862a',
    navy: '#1c2536', navy2: '#26314a', shirt: '#4a5364', boot: '#1f2733',
    skin: '#e9bd93', skin2: '#d3a276', ink: '#10151d', hair: '#2a2119', warn: '#ffb74d'
  };
  const CSS = `
  .mascot{display:inline-block;line-height:0;vertical-align:middle}
  .mascot svg{display:block;overflow:visible}
  .mascot .m-fig{transform-box:fill-box;transform-origin:50% 100%;animation:m-bob 4.2s ease-in-out infinite}
  .mascot .m-eyes{transform-box:fill-box;transform-origin:center;animation:m-blink 5.6s infinite}
  .mascot .m-gear{transform-box:fill-box;transform-origin:center;animation:m-gear 11s linear infinite}
  .mascot .m-arc{animation:m-arc 2.4s ease-in-out infinite}
  .mascot .m-arc2{animation-delay:.35s}
  .mascot .m-arc3{animation-delay:.7s}
  .mascot .m-dot{animation:m-dot 1.5s ease-in-out infinite}
  .mascot .m-dot2{animation-delay:.22s}
  .mascot .m-dot3{animation-delay:.44s}
  .mascot .m-bar{transform-box:fill-box;transform-origin:50% 100%;animation:m-bar 1.1s ease-in-out infinite}
  .mascot .m-bar2{animation-delay:.18s}
  .mascot .m-bar3{animation-delay:.36s}
  .mascot .m-badge{transform-box:fill-box;transform-origin:center;animation:m-badge 1.8s ease-in-out infinite}
  .mascot .m-glow{animation:m-glow 2.6s ease-in-out infinite}
  @keyframes m-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.4px)}}
  @keyframes m-blink{0%,95%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
  @keyframes m-gear{to{transform:rotate(360deg)}}
  @keyframes m-arc{0%,100%{opacity:.18}50%{opacity:.95}}
  @keyframes m-dot{0%,100%{opacity:.2;transform:translateY(0)}50%{opacity:1;transform:translateY(-1.6px)}}
  @keyframes m-bar{0%,100%{transform:scaleY(.45)}50%{transform:scaleY(1)}}
  @keyframes m-badge{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}
  @keyframes m-glow{0%,100%{opacity:.1}50%{opacity:.3}}
  .mascot-still .m-fig,.mascot-still .m-eyes,.mascot-still .m-gear,.mascot-still .m-arc,
  .mascot-still .m-dot,.mascot-still .m-bar,.mascot-still .m-badge,.mascot-still .m-glow{animation:none!important}
  @media (prefers-reduced-motion: reduce){
    .mascot .m-fig,.mascot .m-eyes,.mascot .m-gear,.mascot .m-arc,
    .mascot .m-dot,.mascot .m-bar,.mascot .m-badge,.mascot .m-glow{animation:none!important}
  }`;
  function styleOnce() {
    if (typeof document === 'undefined' || document.getElementById('mascot-css')) return;
    const s = document.createElement('style'); s.id = 'mascot-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }
  /* eight teeth around a hub, built here so the shape stays clean at any size */
  function gear(cx, cy, r, fill, hub) {
    let t = '';
    for (let i = 0; i < 8; i++) t += `<rect x="-1.15" y="${-(r + 1.7)}" width="2.3" height="2.4" rx=".6" transform="translate(${cx} ${cy}) rotate(${i * 45})" fill="${fill}"/>`;
    return `<g class="m-gear">${t}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx}" cy="${cy}" r="${r * .38}" fill="${hub || P.bg}"/></g>`;
  }
  /* sleeve to the elbow, bare forearm to the hand; the hand is separate so a tool can
     be drawn between the forearm and the fingers */
  function limb(sx, sy, ex, ey, hx, hy) {
    return `<path d="M${sx} ${sy}Q${(sx + ex) / 2} ${(sy + ey) / 2 + 2} ${ex} ${ey}" stroke="${P.navy2}" stroke-width="8.6" stroke-linecap="round" fill="none"/>
      <circle cx="${ex}" cy="${ey}" r="4.7" fill="${P.navy2}"/>
      <path d="M${ex} ${ey}L${hx} ${hy}" stroke="${P.skin2}" stroke-width="6.8" stroke-linecap="round"/>`;
  }
  /* the hand is an ellipse turned along the forearm, so it grows out of the wrist */
  function hand(hx, hy, ex, ey) {
    const ang = Math.round(Math.atan2(hy - ey, hx - ex) * 180 / Math.PI);
    return `<g transform="translate(${hx} ${hy}) rotate(${ang})">
      <ellipse cx=".8" cy="0" rx="4.7" ry="4.1" fill="${P.skin}"/>
      <path d="M-2.2-2.7q1.5 2.7 0 5.4" stroke="${P.skin2}" stroke-width="1" fill="none" opacity=".5"/></g>`;
  }

  const STATES = ['idle', 'listen', 'think', 'talk', 'alert'];

  SAD.mascotSVG = function (o) {
    o = o || {};
    const st = STATES.indexOf(o.state) >= 0 ? o.state : 'idle';
    const eye = (cx) => `<circle cx="${cx}" cy="34.6" r="2.6" fill="${P.ink}"/><circle cx="${cx + .85}" cy="33.7" r=".8" fill="#fff" opacity=".85"/>`;
    const brow = (d) => `<path d="${d}" stroke="${P.ink}" stroke-width="2.3" stroke-linecap="round" fill="none" opacity=".9"/>`;

    let brows = brow('M50.4 29.4q3.4-1.5 6.6 0') + brow('M63 29.4q3.2-1.5 6.6 0');
    let eyes = eye(53.4) + eye(66.6), mouth = '', extra = '', lean = '';
    let rElbow = [84, 74], rHand = [87.6, 84];

    if (st === 'idle') {
      mouth = `<path d="M55.4 40.8q4.6 4.6 9.2 0" stroke="${P.ink}" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    } else if (st === 'listen') {
      lean = 'rotate(-2.2 60 100)';
      rElbow = [85, 66]; rHand = [86.4, 45];
      brows = brow('M50.4 28.4q3.4-2.4 6.6-.6') + brow('M63 27.8q3.2-1.8 6.6 .6');
      mouth = `<path d="M56.2 41q4 2.6 8 0" stroke="${P.ink}" stroke-width="1.9" stroke-linecap="round" fill="none"/>`;
      extra = `<g stroke="${P.gold2}" stroke-width="1.7" fill="none" stroke-linecap="round">
        <path class="m-arc" d="M93.4 25.4q3.2 3.2 0 6.6"/><path class="m-arc m-arc2" d="M97.6 21.8q5.2 5.2 0 10.6"/><path class="m-arc m-arc3" d="M101.8 18.4q7 7 0 14.2"/></g>`;
    } else if (st === 'think') {
      rElbow = [85, 76]; rHand = [72.6, 46.4];
      brows = brow('M50.4 29.2q3.4-1.3 6.6 .8') + brow('M63 30q3.2-2 6.6-.8');
      eyes = `<circle cx="53.4" cy="33.8" r="2.6" fill="${P.ink}"/><circle cx="66.6" cy="33.8" r="2.6" fill="${P.ink}"/><circle cx="54.2" cy="33" r=".75" fill="#fff" opacity=".8"/>`;
      mouth = `<path d="M56.4 41h7.2" stroke="${P.ink}" stroke-width="2" stroke-linecap="round"/>`;
      extra = `<g fill="${P.gold2}"><circle class="m-dot" cx="92.4" cy="14.6" r="2.2"/><circle class="m-dot m-dot2" cx="99" cy="14.6" r="2.2"/><circle class="m-dot m-dot3" cx="105.6" cy="14.6" r="2.2"/></g>`;
    } else if (st === 'talk') {
      rElbow = [85, 70]; rHand = [88.4, 49];
      brows = brow('M50.4 28.8q3.4-1.8 6.6-.4') + brow('M63 28.4q3.2-1.4 6.6 .4');
      mouth = `<ellipse cx="60" cy="41.8" rx="4.2" ry="3" fill="${P.ink}"/><path d="M57.8 40.6q2.2-1 4.4 0" stroke="#fff" stroke-width="1" opacity=".22" fill="none"/>`;
      extra = `<g transform="translate(90 11)"><rect x="0" y="0" width="26" height="15" rx="5" fill="${P.card}" stroke="${P.line}" stroke-width="1.2"/>
        <path d="M6 15l-1 4 5-4z" fill="${P.card}" stroke="${P.line}" stroke-width="1.2"/>
        <rect class="m-bar" x="5.4" y="5" width="2.6" height="6" rx="1.3" fill="${P.gold2}"/>
        <rect class="m-bar m-bar2" x="11.7" y="3.4" width="2.6" height="7.6" rx="1.3" fill="${P.gold2}"/>
        <rect class="m-bar m-bar3" x="18" y="5" width="2.6" height="6" rx="1.3" fill="${P.gold2}"/></g>`;
    } else {
      rElbow = [85, 69]; rHand = [88.6, 48];
      brows = brow('M50 27.4q3.8-1.3 7 1.5') + brow('M63 28.9q3.2-2.8 7-1.5');
      eyes = `<circle cx="53.4" cy="35" r="3.1" fill="${P.ink}"/><circle cx="66.6" cy="35" r="3.1" fill="${P.ink}"/><circle cx="54.4" cy="33.7" r=".9" fill="#fff" opacity=".9"/><circle cx="67.6" cy="33.7" r=".9" fill="#fff" opacity=".9"/>`;
      mouth = `<ellipse cx="60" cy="41.8" rx="3" ry="2.5" fill="${P.ink}"/>`;
      extra = `<circle class="m-glow" cx="60" cy="35" r="33" fill="${P.gold}" opacity=".14"/>
        <g class="m-badge" transform="translate(95 16)"><path d="M0-9.6L9.4 7.2H-9.4z" fill="${P.card}" stroke="${P.warn}" stroke-width="1.7" stroke-linejoin="round"/>
        <rect x="-1.15" y="-4.2" width="2.3" height="6.2" rx="1.15" fill="${P.warn}"/><circle cx="0" cy="3.6" r="1.25" fill="${P.warn}"/></g>`;
    }

    return `<svg viewBox="0 0 120 124" width="100%" height="100%" fill="none" aria-hidden="true">
  <ellipse cx="60" cy="119.6" rx="28" ry="3.4" fill="#000" opacity=".3"/>
  <g class="m-fig" transform="${lean}">
    <!-- legs: two, with a clear gap, and boots that read at 44px -->
    <path d="M45.6 86h9.6v22.4h-9.6z" fill="${P.navy}" stroke="${P.line}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M64.8 86h9.6v22.4h-9.6z" fill="${P.navy}" stroke="${P.line}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M44 107.6h12.4v6.8H42.4z" fill="${P.boot}" stroke="${P.line}" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M63.6 107.6H76l1.6 6.8H63.6z" fill="${P.boot}" stroke="${P.line}" stroke-width="1.2" stroke-linejoin="round"/>
    <!-- shirt and collar -->
    <path d="M44.4 57.4c0-3.2 2.4-5.6 5.6-5.6h20c3.2 0 5.6 2.4 5.6 5.6v6.4H44.4z" fill="${P.shirt}"/>
    <path d="M55.8 51.6l4.2 6 4.2-6" fill="${P.navy2}" stroke="${P.line}" stroke-width="1.1" stroke-linejoin="round"/>
    <rect x="55.6" y="47.6" width="8.8" height="6" rx="2.4" fill="${P.skin2}"/>
    <!-- overalls: bib, straps, pocket, pen, belt -->
    <path d="M44.8 63.4h30.4v22.4c0 4.4-2.8 7.2-7.2 7.2H52c-4.4 0-7.2-2.8-7.2-7.2z" fill="${P.navy2}" stroke="${P.line}" stroke-width="1.4"/>
    <path d="M48.6 54l-1.2 9.4M71.4 54l1.2 9.4" stroke="${P.gold}" stroke-width="2.8" stroke-linecap="round"/>
    <rect x="60.9" y="66" width="2.4" height="8.4" rx="1.2" fill="${P.gold2}"/>
    <rect x="57" y="70" width="14.6" height="9.8" rx="2.2" fill="${P.navy}" stroke="${P.line}" stroke-width="1.2"/>
    <path d="M44.8 90h30.4" stroke="${P.gold}" stroke-width="2.6" stroke-linecap="round"/>
    <!-- arms -->
    ${limb(45.4, 60.4, 35.6, 74.6, 32.4, 82.4)}
    ${hand(32.4, 82.4, 35.6, 74.6)}
    ${limb(74.6, 60.4, rElbow[0], rElbow[1], rHand[0], rHand[1])}
    ${hand(rHand[0], rHand[1], rElbow[0], rElbow[1])}
    <!-- head -->
    <circle cx="60" cy="33" r="17" fill="${P.skin}"/>
    <circle cx="43.2" cy="34.4" r="3" fill="${P.skin2}"/><circle cx="76.8" cy="34.4" r="3" fill="${P.skin2}"/>
    <path d="M44.4 27.8c-1.1 2.2-1.3 4.6-.5 6.6 1.7-1.7 2.6-4.1 2.6-6.6z" fill="${P.hair}"/>
    <path d="M75.6 27.8c1.1 2.2 1.3 4.6.5 6.6-1.7-1.7-2.6-4.1-2.6-6.6z" fill="${P.hair}"/>
    <g class="m-eyes">${eyes}</g>
    <path d="M59.7 36.4v2.8" stroke="${P.skin2}" stroke-width="1.4" stroke-linecap="round"/>
    ${brows}${mouth}
    <!-- cap: crown, short peak, gold band, gear badge -->
    <path d="M44 27.4a16 11 0 0 1 32 0z" fill="${P.navy}" stroke="${P.line}" stroke-width="1.2"/>
    <path d="M44.2 27.6c-3.6 .2-6.6 .9-8.6 2.2 2.4 1.1 5.9 1.4 8.6 .8z" fill="${P.navy}" stroke="${P.line}" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M43.4 27.4c4.4-1.4 28.8-1.4 33.2 0" stroke="${P.gold}" stroke-width="2.2" stroke-linecap="round"/>
    ${gear(60, 19.8, 4.4, P.gold2, P.navy)}
  </g>
  ${extra}
</svg>`;
  };

  SAD.mascotOn = function () {
    const s = (SAD.db && SAD.db.settings) || {};
    return s.mascot !== 'off';
  };
  /* size in px; still=true freezes every animation; state is one of STATES. */
  SAD.mascot = function (size, o) {
    o = o || {};
    if (!SAD.mascotOn() && !o.force) return '';
    if (typeof document !== 'undefined') styleOnce();
    const px = size || 64;
    if (SAD.quietOn && SAD.quietOn()) o.still = true; /* quiet mode: the apprentice holds still */
    const cls = 'mascot' + (o.still ? ' mascot-still' : '') + (o.cls ? ' ' + o.cls : '');
    return `<span class="${cls}" style="width:${px}px;height:${Math.round(px * 124 / 120)}px" aria-hidden="true">${SAD.mascotSVG(o)}</span>`;
  };
  SAD.MASCOT_STATES = STATES;
})();
