/* صورة العطل: a photo of the actual fault, next to the drawing on the car map.
   The owner photographs the part or the fault he is looking at; the photo stays on this phone,
   is shrunk before it is stored so it cannot fill the app's storage, and is never uploaded.
   It is his photo, not a diagnosis: the screen says so in the same words. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc;
  const MAX_SIDE = 900;          // long edge of the stored copy, in pixels
  const QUALITY = 0.72;          // JPEG quality of the stored copy
  const PER_CAR = 6;             // photos kept per car, so one car cannot fill the storage

  const store = () => (SAD.db.carPhotos = SAD.db.carPhotos || {});
  const forCar = (id) => (store()[id] = store()[id] || {});
  const shot = (vid, part) => (forCar(vid)[part] || null);
  const count = (vid) => Object.keys(forCar(vid)).length;

  /* one photo, shrunk to something a phone can keep a few of: the long edge is capped and the
     copy is re-encoded, so a 4 MB camera photo does not land in the app's storage as it is */
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const sc = Math.min(1, MAX_SIDE / Math.max(img.width || 1, img.height || 1));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round((img.width || 1) * sc));
          c.height = Math.max(1, Math.round((img.height || 1) * sc));
          const g = c.getContext('2d');
          g.drawImage(img, 0, 0, c.width, c.height);
          const data = c.toDataURL('image/jpeg', QUALITY);
          URL.revokeObjectURL(url);
          resolve({ data, w: c.width, h: c.height });
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }

  function parts() {
    const P = SAD.carParts || [];
    return P.map((p) => ({ id: p.id, ar: p.ar, en: p.en }));
  }

  function sectionHtml(v) {
    const list = parts();
    if (!list.length) return '';
    const tiles = list.map((p) => {
      const s = shot(v.id, p.id);
      return `<figure class="ph ${s ? 'has' : ''}" data-part="${esc(p.id)}">
        ${s ? `<img src="${esc(s.data)}" alt="${esc(p.ar)}" data-view="${esc(p.id)}">`
             : `<div class="ph-empty" aria-hidden="true">${SAD.icon('camera', 'ti')}</div>`}
        <figcaption>${esc(SAD.lang === 'ar' ? p.ar : p.en)}</figcaption>
        <div class="row wrap ph-btns">
          <button type="button" class="btn sm" data-shot="${esc(p.id)}">${s ? T('Retake', 'صوّر تاني') : T('Take the photo', 'صوّر العطل')}</button>
          ${s ? `<button type="button" class="btn sm danger" data-del="${esc(p.id)}">${T('Delete', 'امسح')}</button>` : ''}
        </div>
        ${s ? `<small class="muted">${esc(SAD.fmtDate(s.ts))}</small>` : ''}
      </figure>`;
    }).join('');
    return `<section class="card" id="carshots"><h3>${T('A photo of the fault, next to the drawing', 'صورة العطل جنب الرسمة')}</h3>
      <p class="muted small">${T('Photograph the part or the fault you are looking at. The photo stays on this phone and is never uploaded. It is your photo, not a diagnosis: the app does not decide anything from it.', 'صوّر الجزء أو العطل اللي انت واقف قدامه. الصورة بتفضل على الموبايل ده ومش بتترفع. دي صورتك انت، مش تشخيص: التطبيق مش بيستنتج منها حاجة.')}</p>
      <div class="photogrid">${tiles}</div>
      <p class="muted small">${T(count(v.id) ? count(v.id) + ' of ' + PER_CAR + ' photos for this car' : 'No photo yet for this car.', count(v.id) ? count(v.id) + ' من ' + PER_CAR + ' صور للعربية دي' : 'مفيش صور للعربية دي لسه.')}</p>
      <input type="file" id="carph-file" accept="image/*" capture="environment" hidden>
    </section>`;
  }

  function bind(root, v) {
    const box = root.querySelector('#carshots');
    if (!box) return;
    const input = box.querySelector('#carph-file');
    let target = null;
    box.querySelectorAll('[data-shot]').forEach((b) => b.addEventListener('click', () => {
      target = b.getAttribute('data-shot');
      if (input) input.click();
    }));
    if (input) input.addEventListener('change', async () => {
      const f = input.files && input.files[0];
      input.value = '';
      if (!f || !target) return;
      if (!shot(v.id, target) && count(v.id) >= PER_CAR) {
        SAD.toast(T('This car already has ' + PER_CAR + ' photos. Delete one first.', 'العربية دي عندها ' + PER_CAR + ' صور. امسح واحدة الأول.'), 'bad');
        return;
      }
      try {
        const s = await shrink(f);
        forCar(v.id)[target] = { data: s.data, ts: Date.now() };
        try { SAD.save(); } catch (e) {
          delete forCar(v.id)[target];
          SAD.toast(T('The phone has no room for this photo. Delete an older one first.', 'الموبايل مفيهوش مساحة للصورة دي. امسح صورة قديمة الأول.'), 'bad');
          return;
        }
        SAD.toast(T('The photo is saved on this phone', 'الصورة اتحفظت على الموبايل ده'), 'ok');
        SAD.render();
      } catch (e) {
        SAD.toast(T('This file could not be read as a photo.', 'الملف ده مش بيتقري كصورة.'), 'bad');
      }
    });
    box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-del');
      if (!window.confirm(T('Delete this photo?', 'نمسح الصورة دي؟'))) return;
      delete forCar(v.id)[id];
      SAD.save(); SAD.render();
    }));
    box.querySelectorAll('[data-view]').forEach((img) => img.addEventListener('click', () => {
      const id = img.getAttribute('data-view');
      const s = shot(v.id, id);
      if (!s) return;
      const name = (parts().find((p) => p.id === id) || {}).ar || '';
      SAD.modal({
        title: T('The photo', 'الصورة'),
        html: `<figure class="ph-full"><img src="${esc(s.data)}" alt="${esc(name)}"><figcaption>${esc(name)} · ${esc(SAD.fmtDate(s.ts))}</figcaption></figure>
          <p class="muted small">${T('Saved on this phone only.', 'محفوظة على الموبايل ده بس.')}</p>`,
        buttons: [{ label: T('Close', 'اقفل'), value: false, primary: true }]
      });
    }));
  }

  /* the map screen keeps its drawing; the photos sit under it, one tile per part */
  function boot() {
    const V = SAD.views;
    const orig = V && V.car;
    if (!orig || orig.__phHooked) return;
    const wrapped = function (root) {
      orig.apply(this, arguments);
      try {
        const v = SAD.vehicle ? SAD.vehicle() : null;
        if (!v || !root.querySelector('.carwrap')) return;
        root.insertAdjacentHTML('beforeend', sectionHtml(v));
        bind(root, v);
      } catch (e) {}
    };
    wrapped.__phHooked = true;
    V.car = wrapped;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  SAD.carPhotos = { forCar, count, parts };
})();
