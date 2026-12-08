/* The rev on the home hero: a small needle on the golden badge on the car's nose, a golden glow
   that follows the needle, and one rev per session when the home screen first appears. No sound,
   no new image, nothing downloaded: one inline SVG and two CSS variables.
   The badge's place is measured on the drawn photo (the file the browser actually shows), not on
   the source image, and it is recomputed from the live rect on every resize, because the hero
   crops with object-fit: cover. */
(function () {
  if (!window.SAD) return;
  const T = (en, ar) => (SAD.T ? SAD.T(en, ar) : ((document.documentElement.lang === 'en') ? en : ar));
  /* measured on the live hero: badge centre and radius as fractions of the DRAWN image */
  /* measured on the rendered hero at 390, 768 and 1440: the badge centre and its radius as
     fractions of the DRAWN photo (the photo overflows the card, so the card clips it) */
  const PX = 0.761, PY = 0.0770, PR = 0.0127;
  const REST = -118, SWEEP = 236, PEAK = REST + SWEEP * 0.7;
  const RISE = 500, FALL = 1200, KEY = 'sad.rev.spin';

  const reduce = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let layer = null, glow = null, needle = null, grp = null, raf = 0, ang = REST;

  function geom() {
    const box = document.querySelector('.hphoto');
    if (!box) return null;
    const img = box.querySelector('img');
    if (!img || !img.naturalWidth || !img.complete) return null;
    const rb = box.getBoundingClientRect(), ri = img.getBoundingClientRect();
    if (!rb.width || !rb.height || !ri.width || !ri.height) return null;
    const nw = img.naturalWidth, nh = img.naturalHeight;
    /* cover, computed inside the IMG's own box: here the element is not height-constrained, so the
       photo overflows the card and the card clips it. Using the element rect covers both cases. */
    const s = Math.max(ri.width / nw, ri.height / nh), dw = nw * s, dh = nh * s;
    const cs = getComputedStyle(img), parts = String(cs.objectPosition || '50% 50%').trim().split(/\s+/);
    const fr = (t, len) => {
      if (!t || t === 'center') return 0.5;
      if (t === 'top' || t === 'left') return 0;
      if (t === 'bottom' || t === 'right') return 1;
      if (t.indexOf('%') > 0) return parseFloat(t) / 100;
      if (t.indexOf('px') > 0) return parseFloat(t) / (len || 1);
      return 0.5;
    };
    const ox = (dw - ri.width) * fr(parts[0], dw - ri.width);
    const oy = (dh - ri.height) * fr(parts[1], dh - ri.height);
    return {
      x: (ri.left - rb.left) + PX * dw - ox,
      y: (ri.top - rb.top) + PY * dh - oy,
      r: PR * dw, w: rb.width, h: rb.height
    };
  }

  function place() {
    if (!layer) return;
    const g = geom();
    if (!g || g.y < -g.r || g.y > g.h + g.r) { layer.style.display = 'none'; return; }
    layer.style.display = '';
    layer.style.setProperty('--rev-x', g.x + 'px');
    layer.style.setProperty('--rev-y', g.y + 'px');
    layer.style.setProperty('--rev-r', g.r + 'px');
  }

  function paint() {
    if (grp) grp.setAttribute('transform', 'rotate(' + ang.toFixed(2) + ' 50 50)');
    if (glow) {
      const p = Math.max(0, Math.min(1, (ang - REST) / (PEAK - REST)));
      glow.style.opacity = (0.18 + 0.82 * p).toFixed(3);
      glow.style.transform = 'translate(-50%,-50%) scale(' + (0.85 + 0.35 * p).toFixed(3) + ')';
    }
  }

  const easeOut = (u) => 1 - Math.pow(1 - u, 3);
  const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  function rev() {
    if (!layer || reduce()) return;
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const step = (t) => {
      const d = t - t0;
      if (d < RISE) {
        /* up to 70% with a little overshoot, then settle */
        const u = d / RISE, e = easeOut(u);
        ang = REST + (PEAK - REST) * Math.min(1.07, e);
      } else if (d < RISE + FALL) {
        const u = (d - RISE) / FALL;
        ang = PEAK - (PEAK - REST) * easeInOut(u);
      } else {
        ang = REST; paint(); raf = 0; return;
      }
      paint();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function build() {
    const box = document.querySelector('.hphoto');
    if (!box || box.querySelector('.rev-layer')) return;
    box.insertAdjacentHTML('beforeend',
      '<div class="rev-layer" aria-hidden="true">' +
        '<div class="rev-glow"></div>' +
        '<svg class="rev-needle" viewBox="0 0 100 100"><g class="rev-g" transform="rotate(' + REST + ' 50 50)">' +
          '<line x1="50" y1="50" x2="50" y2="18"/>' +
          '<circle cx="50" cy="50" r="9"/>' +
        '</g></svg>' +
        '<div class="rev-tap"></div>' +
      '</div>');
    layer = box.querySelector('.rev-layer');
    glow = box.querySelector('.rev-glow');
    needle = box.querySelector('.rev-needle');
    grp = box.querySelector('.rev-g');
    ang = REST; paint(); place();
    /* one live tick hook: a fresh RPM reading moves the needle, nothing else changes */
    const prevTick = SAD.views._tick;
    SAD.views._tick = function () {
      if (typeof prevTick === 'function') { try { prevTick.apply(this, arguments); } catch (e) {} }
      if (!layer || reduce()) return;
      const rpm = SAD.live && SAD.live.last ? SAD.live.last['0C'] : null;
      if (rpm == null || !SAD.liveIsLive || !SAD.liveIsLive()) return;
      ang = REST + (PEAK - REST) * Math.max(0, Math.min(1, rpm / 7000));
      paint();
    };
    const tap = box.querySelector('.rev-tap');
    if (tap) tap.addEventListener('click', (e) => { e.preventDefault(); rev(); });
    if (window.ResizeObserver) { try { new ResizeObserver(place).observe(box); } catch (e) {} }
    window.addEventListener('resize', place);
    window.addEventListener('orientationchange', place);
    /* one rev when the home screen first appears in this session */
    try {
      if (!sessionStorage.getItem(KEY)) { sessionStorage.setItem(KEY, '1'); setTimeout(rev, 420); }
    } catch (e) {}
  }

  function hook() {
    const v = SAD.views && SAD.views.home;
    if (!v || v.__revHooked) return;
    const w = function (root) {
      v.call(this, root);
      try { build(); } catch (e) {}
    };
    w.__revHooked = true;
    SAD.views.home = w;
  }
  function boot() { hook(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  SAD.rev = { rev, place, geom, reduced: reduce };
})();
