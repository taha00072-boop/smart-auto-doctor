/* Finger signatures on the printed reports.
   The technician and the customer sign in a box with a finger; the drawing is kept on this
   phone with the car (SAD.db.sigs), printed on the matching line of the report, and never
   sent anywhere. No signature means the line prints empty: nothing is ever filled in for
   someone who did not sign, and a report opened on another phone shows the line empty. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc;
  const INK = '#16181c';

  const store = function () { if (!SAD.db.sigs) SAD.db.sigs = {}; return SAD.db.sigs; };
  const keyOf = function (vid, kind, who) { return [vid || 'no-car', kind, who].join('|'); };
  const settings = function () { if (!SAD.db.settings) SAD.db.settings = {}; return SAD.db.settings; };

  /* the technician signs once for the workshop and that signature prints on every sheet the workshop
     prints. The customer signs the sheet in front of them, so their signature belongs to that sheet. */
  function get(vid, kind, who) {
    if (who === 'tech') { const t = settings().sigTech; return t && t.png ? t : null; }
    const r = store()[keyOf(vid, kind, who)];
    return r && r.png ? r : null;
  }
  function put(vid, kind, who, png) {
    if (who === 'tech') {
      if (!png) delete settings().sigTech;
      else settings().sigTech = { png: png, at: Date.now() };
      return SAD.save();
    }
    const s = store(); const k = keyOf(vid, kind, who);
    if (!png) delete s[k]; else s[k] = Object.assign({}, s[k] || {}, { png: png, at: Date.now() });
    return SAD.save();
  }
  /* the person who signs is standing there with the phone, so the name is taken at that moment and
     kept with the signature. It prints under the line, and no one has to remember it later. */
  function nameOf(vid, kind, who) {
    const r = store()[keyOf(vid, kind, who)];
    return r && r.name ? r.name : '';
  }
  function putName(vid, kind, who, name) {
    const s = store(); const k = keyOf(vid, kind, who);
    s[k] = Object.assign({}, s[k] || {}, { name: String(name || '').trim() });
    return SAD.save();
  }
  function clockOf(ts) {
    try { return SAD.fmtReportDate(ts).time; } catch (e) { return ''; }
  }
  const SAVED = function (at) { return T('Signed on this phone · ', 'متوقّع على الموبايل ده · ') + clockOf(at); };
  const EMPTY = function () { return T('Empty: the line prints blank.', 'فاضي: الخط هيطلع فاضي.'); };

  function box(vid, kind, who, label) {
    const r = get(vid, kind, who);
    const nm = nameOf(vid, kind, who);
    const nameInput = who === 'cust'
      ? `<label class="signameline">${T('Name of the person signing', 'اسم اللي بيوقّع')}<input class="signame" data-signame="${who}" value="${esc(nm)}" autocomplete="off"></label>`
      : '';
    return `<div class="sigbox" data-who="${who}">
      <div class="sigbox-h"><b>${label}</b><button type="button" class="btn sm" data-sigclear="${who}">${T('Clear', 'امسح')}</button></div>
      ${nameInput}
      <canvas class="sigcanvas" data-who="${who}" aria-label="${label}"></canvas>
      <span class="sigstate muted small" data-sigstate="${who}">${r ? SAVED(r.at) : EMPTY()}</span>
    </div>`;
  }

  /* the signing card that sits above the report; it never prints */
  function padHTML(vid, kind, opt) {
    opt = opt || {};
    /* compact is for a sheet that sits in a list of many: one short line, no essay */
    if (opt.compact) {
      return `<section class="card noprint sigcard sigcard-c">
        <div class="sigrow">
          ${box(vid, kind, 'cust', T('Customer signature', 'توقيع العميل'))}
        </div>
        <p class="muted small">${T('Sign with a finger. It is kept on this phone with this sheet and prints on its line. It is never uploaded.', 'وقّع بصبعك. التوقيع بيتخزن على الموبايل ده مع الورقة دي، وبيتطبع على خطه. وعمره ما بيترفع.')}</p>
      </section>`;
    }
    return `<section class="card noprint sigcard">
      <h4>${T('Signatures on this report', 'التوقيعات على التقرير')}</h4>
      <p class="muted small">${T('Sign inside the box with a finger. The signature is kept on this phone with this car and printed on its line in the report. It is never uploaded or sent anywhere.', 'وقّع بصبعك جوه المربع. التوقيع بيتخزن على الموبايل ده مع العربية، وبيتطبع على خطه في التقرير. وعمره ما بيترفع ولا بيتبعت لأي حتة.')}</p>
      <div class="sigrow">
        ${opt.custOnly ? '' : box(vid, kind, 'tech', T('Technician signature', 'توقيع الفني'))}
        ${opt.techOnly ? '' : box(vid, kind, 'cust', T('Customer signature', 'توقيع العميل'))}
      </div>
      <p class="muted small">${T('A signature lives on the phone that drew it. Open the same report on another phone and the line is empty, not copied.', 'التوقيع مربوط بالموبايل اللي اتوقّع عليه. لو نفس التقرير اتفتح على موبايل تاني، الخط بيطلع فاضي، مش منقول.')}</p>
    </section>`;
  }

  /* the lines inside the printed sheet. opt.cust puts the customer line on a customer-facing sheet and
     carries the name and the date that print under it; an internal sheet is signed by the technician
     only. No stored signature means the ruled line prints empty, never a filled-in box. */
  function reportHTML(vid, kind, opt) {
    opt = opt || {};
    const showCust = opt.cust !== false;
    const t = get(vid, kind, 'tech'); const c = showCust ? get(vid, kind, 'cust') : null;
    const line = function (who, src, label, under) {
      return `<div class="sig"><img class="sigimg" data-sigimg="${who}" alt="" src="${src ? esc(src) : ''}"${src ? '' : ' hidden'}><span>${label}</span>${under ? `<small class="sigunder">${under}</small>` : ''}</div>`;
    };
    const nm = (nameOf(vid, kind, 'cust') || opt.custName || '').trim();
    /* a name and a date under a signature line read as a signature. Nothing that did not happen prints:
       with no signature image the line stays bare. */
    const under = c ? [nm ? esc(nm) : '', opt.custDate ? esc(opt.custDate) : ''].filter(Boolean).join(' · ') : '';
    return `<div class="sign">${line('tech', t && t.png, T('Technician signature', 'توقيع الفني'))}${showCust ? line('cust', c && c.png, T('Customer signature', 'توقيع العميل'), under) : ''}</div>`;
  }

  function refresh(root, vid, kind) {
    ['tech', 'cust'].forEach(function (who) {
      const img = root.querySelector('.report .sign img[data-sigimg="' + who + '"]');
      if (!img) return;
      const r = get(vid, kind, who);
      if (r) { img.src = r.png; img.hidden = false; }
      else { img.removeAttribute('src'); img.hidden = true; }
    });
  }

  function mount(root, vid, kind) {
    const boxes = root.querySelectorAll ? root.querySelectorAll('.sigbox') : [];
    Array.prototype.forEach.call(boxes, function (bx) {
      const who = bx.getAttribute('data-who');
      const cv = bx.querySelector('canvas'); if (!cv) return;
      const ctx = cv.getContext('2d');
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const state = bx.querySelector('[data-sigstate]');

      function fit() {
        const r = cv.getBoundingClientRect();
        const w = Math.max(120, Math.round(r.width)); const h = Math.max(90, Math.round(r.height));
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = INK; ctx.fillStyle = INK;
        const saved = get(vid, kind, who);
        if (!saved) return;
        const im = new Image();
        im.onload = function () {
          const k = Math.min(w / im.width, h / im.height);
          const dw = im.width * k; const dh = im.height * k;
          ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
        };
        im.src = saved.png;
      }
      cv._fitSAD = fit;
      fit();

      let drawing = false; let last = null;
      const at = function (e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const save = function () {
        let png = '';
        try { png = cv.toDataURL('image/png'); } catch (e) { png = ''; }
        if (!png) { SAD.toast(T('The signature could not be saved on this phone.', 'التوقيع مش اتخزن على الموبايل ده.'), 'bad'); return; }
        if (!put(vid, kind, who, png)) { SAD.toast(T('The phone is full, the signature was not saved.', 'الموبايل مليان، التوقيع مش اتخزن.'), 'bad'); return; }
        if (state) state.textContent = SAVED(Date.now());
        refresh(root, vid, kind);
      };
      cv.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); drawing = true; last = at(e);
        try { cv.setPointerCapture(e.pointerId); } catch (err) { /* silent: pointer capture is an enhancement: drawing works without it */ }
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(last.x + 0.1, last.y); ctx.stroke();
      });
      cv.addEventListener('pointermove', function (e) {
        if (!drawing) return;
        e.preventDefault();
        const p = at(e); const mx = (last.x + p.x) / 2; const my = (last.y + p.y) / 2;
        ctx.quadraticCurveTo(last.x, last.y, mx, my); ctx.stroke(); last = p;
      });
      const end = function (e) {
        if (!drawing) return;
        drawing = false;
        try { cv.releasePointerCapture(e.pointerId); } catch (err) { /* silent: releasing pointer capture: nothing to recover if the pointer is already gone */ }
        save();
      };
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);

      const nameEl = bx.querySelector('[data-signame]');
      if (nameEl) nameEl.addEventListener('input', function () { putName(vid, kind, who, nameEl.value); });

      const clr = bx.querySelector('[data-sigclear]');
      if (clr) clr.addEventListener('click', function () {
        const r = cv.getBoundingClientRect();
        ctx.clearRect(0, 0, r.width, r.height);
        put(vid, kind, who, '');
        if (state) state.textContent = EMPTY();
        refresh(root, vid, kind);
      });
    });
  }

  SAD.sign = { get: get, put: put, nameOf: nameOf, putName: putName, padHTML: padHTML, reportHTML: reportHTML, refresh: refresh, mount: mount };

  /* the boxes keep their drawing when the phone turns or the keyboard closes */
  let t = null;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll('.sigcanvas'), function (cv) { if (cv._fitSAD) cv._fitSAD(); });
    }, 180);
  });
})();
