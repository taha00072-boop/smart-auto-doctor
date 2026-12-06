/* The apprentice mechanic: one inline SVG, drawn from the app's own palette.
   No external image, no Latin text anywhere on it, and every animation stops for
   prefers-reduced-motion or when the reader turns it off in settings. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const CSS = `
  .mascot{display:inline-block;line-height:0;vertical-align:middle}
  .mascot svg{display:block;overflow:visible}
  .mascot .m-gear{transform-box:fill-box;transform-origin:center;animation:m-gear 9s linear infinite}
  .mascot .m-eyes{transform-box:fill-box;transform-origin:center;animation:m-blink 5.4s infinite}
  .mascot .m-arm{transform-box:fill-box;transform-origin:top center;animation:m-wave 6.5s ease-in-out infinite}
  .mascot .m-glint{animation:m-glint 4.6s ease-in-out infinite}
  @keyframes m-gear{to{transform:rotate(360deg)}}
  @keyframes m-blink{0%,96%,100%{transform:scaleY(1)}98%{transform:scaleY(.12)}}
  @keyframes m-wave{0%,72%,100%{transform:rotate(0)}80%{transform:rotate(-9deg)}88%{transform:rotate(4deg)}}
  @keyframes m-glint{0%,100%{opacity:.15}45%{opacity:.85}}
  .mascot-still .m-gear,.mascot-still .m-eyes,.mascot-still .m-arm,.mascot-still .m-glint{animation:none!important}
  @media (prefers-reduced-motion: reduce){
    .mascot .m-gear,.mascot .m-eyes,.mascot .m-arm,.mascot .m-glint{animation:none!important}
  }`;
  function styleOnce() {
    if (document.getElementById('mascot-css')) return;
    const s = document.createElement('style'); s.id = 'mascot-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* Eight teeth around a hub, built here so the shape stays clean at any size. */
  function gear(cx, cy, r, fill, stroke) {
    let t = '';
    for (let i = 0; i < 8; i++) {
      t += `<rect x="${-1.7}" y="${-(r + 2.4)}" width="3.4" height="3.2" rx=".8" transform="translate(${cx} ${cy}) rotate(${i * 45})" fill="${fill}"/>`;
    }
    return `<g class="m-gear">${t}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke || 'none'}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${r * 0.38}" fill="#0f1524"/></g>`;
  }

  SAD.mascotSVG = function (o) {
    o = o || {};
    const navy = '#16203a', navy2 = '#1e2b4a', gold = '#d4af37', goldLt = '#f7d774', skin = '#eec49b', ink = '#101827';
    return `<svg viewBox="0 0 120 124" width="100%" height="100%" fill="none" aria-hidden="true">
  <ellipse cx="60" cy="118" rx="34" ry="4" fill="#000" opacity=".28"/>
  <path d="M22 116c0-17 9-28 22-31 3 7 9 11 16 11s13-4 16-11c13 3 22 14 22 31z" fill="${navy}" stroke="${navy2}" stroke-width="2"/>
  <path d="M50 85h20l-10 13z" fill="${navy2}"/>
  <path d="M60 99v10" stroke="${gold}" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="60" cy="112" r="3.2" fill="${gold}"/>
  <g class="m-arm"><path d="M88 95c7-4 12-9 14-16" stroke="${navy}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="103" cy="77" r="5" fill="${skin}"/>
    <g transform="translate(103 77) rotate(-38)">
      <rect x="-2" y="-2.9" width="25" height="5.8" rx="2.9" fill="${gold}"/>
      <path d="M24 -6.2a6.4 6.4 0 1 0 0 12.4" stroke="${gold}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    </g></g>
  <path d="M32 96c-6-4-9-8-10-14" stroke="${navy}" stroke-width="9" stroke-linecap="round"/>
  ${gear(20, 76, 7.6, gold, '#a9862a')}
  <circle cx="60" cy="52" r="24" fill="${skin}"/>
  <path d="M36 52a24 24 0 0 1 48 0" fill="${skin}"/>
  <path d="M35 50a25 25 0 0 1 50 0z" fill="${navy}"/>
  <path d="M35 50h50" stroke="${gold}" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M60 25v-4" stroke="${gold}" stroke-width="3" stroke-linecap="round"/>
  <circle cx="60" cy="19" r="3.4" fill="${gold}"/>
  <g class="m-eyes"><circle cx="51" cy="54" r="2.7" fill="${ink}"/><circle cx="69" cy="54" r="2.7" fill="${ink}"/></g>
  <path d="M51 64q9 8 18 0" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="43" cy="61" r="3.4" fill="${goldLt}" opacity=".25"/>
  <circle cx="77" cy="61" r="3.4" fill="${goldLt}" opacity=".25"/>
  <circle class="m-glint" cx="96" cy="34" r="2.4" fill="${goldLt}"/>
  <circle class="m-glint" cx="30" cy="30" r="1.8" fill="${goldLt}" style="animation-delay:1.6s"/>
</svg>`;
  };

  SAD.mascotOn = function () {
    const s = (SAD.db && SAD.db.settings) || {};
    return s.mascot !== 'off';
  };
  /* size in px; still=true freezes every animation. */
  SAD.mascot = function (size, o) {
    o = o || {};
    if (!SAD.mascotOn() && !o.force) return '';
    if (typeof document !== 'undefined') styleOnce();
    const px = size || 64;
    const cls = 'mascot' + (o.still ? ' mascot-still' : '') + (o.cls ? ' ' + o.cls : '');
    return `<span class="${cls}" style="width:${px}px;height:${Math.round(px * 124 / 120)}px" aria-hidden="true">${SAD.mascotSVG(o)}</span>`;
  };
})();
