/* Handover photos: the owner photographs the car before handing it over (workshop, valet,
   parking, a buyer, a body shop) and keeps the pictures with the date, the reading and a note.
   The pictures live in IndexedDB on this phone; nothing is uploaded and nothing is sent. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const vid = () => (SAD.vehicle() ? SAD.vehicle().id : 'none');
  const all = () => (SAD.db.handovers = SAD.db.handovers || []);
  const mine = () => all().filter((h) => (h.vehicleId || 'none') === vid());
  let draft = [];
  let tmp = [];
  const clean = () => { tmp.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* silent: releasing a temporary URL: a leak at worst, nothing the person sees */ } }); tmp = []; };
  const when = (ts) => (SAD.fmtDate ? SAD.fmtDate(ts) : new Date(ts).toLocaleString());

  V.handover = function (root) {
    const v = SAD.vehicle();
    const recs = mine().slice().sort((a, b) => b.ts - a.ts);
    root.innerHTML = `<h1>${T('Photo the car before handover', 'صوّر العربية قبل التسليم')}</h1>
      <p class="muted small"><bdi>${esc(v ? SAD.vehicleLabel(v) : T('no car selected', 'مفيش عربية مختارة'))}</bdi></p>
      <section class="card"><p>${T('Before you hand the car to a workshop, a valet, a parking or a buyer: photograph it as it is. If a mark appears afterwards, you have the pictures with the date on them.', 'قبل ما تسلّم العربية لورشة أو فاليه أو باركنج أو بايع: صوّرها زي ما هي. لو ظهر خدش بعد كده، معاك الصور وعليها التاريخ.')}</p>
        <p class="muted small">${T('The pictures are saved on this phone only and never leave it. Nothing is uploaded and nothing is sent.', 'الصور بتتحفظ على التليفون ده بس وعمرها ما بتطلع منه. مفيش حاجة بتترفع ومفيش حاجة بتتبعت.')}</p></section>
      <section class="card"><h3>${T('New handover', 'تسليم جديد')}</h3>
        <div class="row wrap"><label>${T('To whom, and where', 'لمين وفين')}<input id="ho-note" placeholder="${T('Workshop, valet, parking, buyer', 'ورشة، فاليه، باركنج، بايع')}"></label>
          <label>${T('Reading (km)', 'قراءة العداد (كم)')}<input id="ho-odo" inputmode="numeric" value="${esc(v && v.odo ? v.odo : '')}" placeholder="124000"></label></div>
        <div class="row wrap"><button type="button" class="btn primary" id="ho-add">${T('Take a photo', 'صوّر')}</button>
          <button type="button" class="btn" id="ho-save" ${draft.length ? '' : 'disabled'}>${T('Save the handover', 'احفظ التسليم')}</button></div>
        <input type="file" id="ho-file" accept="image/*" capture="environment" multiple hidden>
        <div class="ho-grid" id="ho-draft">${draft.map((f, i) => `<div class="ho-ph"><img alt="" src="${(tmp[i] || '')}"><button type="button" class="ho-x" data-drop="${i}" aria-label="${esc(T('Remove', 'شيل'))}">✕</button></div>`).join('')}</div>
        ${draft.length ? `<p class="muted small">${T(draft.length + ' photo(s) ready to save.', draft.length + ' صورة جاهزة للحفظ.')}</p>` : ''}</section>
      <section class="card"><h3>${T('Saved handovers', 'التسليمات المحفوظة')}</h3>
        ${recs.length ? recs.map((h) => `<div class="ho-rec" id="ho-r-${h.id}"><div class="ho-h"><b>${esc(when(h.ts))}</b><span class="chip">${h.photos.length} ${T('photos', 'صور')}</span></div>
          ${h.note ? `<p>${esc(h.note)}</p>` : ''}${h.odo ? `<p class="muted small">${T('reading', 'العداد')} <bdi>${esc(h.odo)} km</bdi></p>` : ''}
          <div class="ho-grid" id="ho-g-${h.id}"></div>
          <div class="row wrap noprint"><button type="button" class="btn sm" data-print="${h.id}">${T('Print', 'اطبع')}</button><button type="button" class="btn sm danger" data-del="${h.id}">${T('Delete', 'امسح')}</button></div>
          ${SAD.sign ? SAD.sign.padHTML(h.id, 'handover', { custOnly: true }) : ''}</div>`).join('')
          : `<p class="muted">${T('Nothing saved yet.', 'مفيش حاجة محفوظة لسه.')}</p>`}</section>`;

    const file = $('#ho-file', root);
    $('#ho-add', root).addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
      Array.from(file.files || []).forEach((f) => { draft.push(f); tmp.push(URL.createObjectURL(f)); });
      file.value = ''; SAD.render();
    });
    SAD.$$('[data-drop]', root).forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.drop; draft.splice(i, 1); const u = tmp.splice(i, 1)[0]; if (u) { try { URL.revokeObjectURL(u); } catch (e) { /* silent: releasing a temporary URL: a leak at worst, nothing the person sees */ } } SAD.render(); }));
    $('#ho-save', root).addEventListener('click', async (e) => {
      if (!draft.length) return;
      e.currentTarget.disabled = true;
      const ts = Date.now(); const rid = 'ho_' + ts.toString(36) + Math.random().toString(36).slice(2, 5);
      const ids = []; let stored = 0;
      for (let i = 0; i < draft.length; i++) {
        const pid = rid + '_' + i;
        const ok = await SAD.dashcam.put({ id: pid, kind: 'handover', ts, vehicleId: vid(), blob: draft[i] });
        if (ok) { stored++; ids.push(pid); }
      }
      all().push({ id: rid, ts, vehicleId: vid(), note: $('#ho-note', root).value.trim(), odo: $('#ho-odo', root).value.trim(), photos: ids });
      if (all().length > 30) all().splice(0, all().length - 30);
      SAD.save();
      draft = []; clean();
      SAD.toast(T(stored + ' photo(s) saved on this phone', stored + ' صورة اتحفظت على التليفون'));
      SAD.render();
    });
    SAD.$$('[data-del]', root).forEach((b) => b.addEventListener('click', async () => {
      const h = all().find((x) => x.id === b.dataset.del); if (!h) return;
      if (!(await SAD.modal({ title: T('Delete this handover?', 'تمسح التسليم ده؟'), html: `<p>${T('Its pictures are deleted from this phone too.', 'صوره هتتمسح من التليفون كمان.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Delete', 'امسح'), value: true, danger: true }] }))) return;
      for (const p of h.photos) await SAD.dashcam.drop(p);
      SAD.db.handovers = all().filter((x) => x.id !== h.id); SAD.save(); SAD.render();
    }));
    SAD.$$('[data-print]', root).forEach((b) => b.addEventListener('click', () => printIt(all().find((x) => x.id === b.dataset.print))));

    /* the customer signs this handover on the phone, and the signature is kept with the record */
    recs.forEach((h) => { const el = document.getElementById('ho-r-' + h.id); if (el && SAD.sign) SAD.sign.mount(el, h.id, 'handover'); });

    /* the saved pictures are loaded from the phone's store, one by one */
    recs.forEach(async (h) => {
      const box = document.getElementById('ho-g-' + h.id); if (!box) return;
      for (const pid of h.photos) {
        const rec = await SAD.dashcam.get(pid);
        if (!rec || !rec.blob || !document.body.contains(box)) continue;
        const d = document.createElement('div'); d.className = 'ho-ph';
        const im = document.createElement('img'); im.alt = ''; im.src = URL.createObjectURL(rec.blob);
        d.appendChild(im); box.appendChild(d);
      }
    });
  };

  async function printIt(h) {
    if (!h) return;
    /* a sheet whose only content is a date and a car, with two lines to sign, invites a signature that
       certifies nothing. Nothing recorded, nothing prints. */
    if (!(h.photos || []).length && !String(h.note || '').trim()) {
      if (SAD.toast) SAD.toast(T('Nothing is recorded for this handover yet: add a photo or a note first, then the sheet has something to show.', 'مفيش حاجة متسجلة في التسليم ده لسه: ضيف صورة أو ملاحظة الأول، وبعدها الورقة يبقى فيها حاجة تتعرض.'), 'warn');
      return;
    }
    const box = document.createElement('section');
    box.className = 'card report'; box.id = 'ho-printbox';
    const imgs = [];
    for (const pid of h.photos) { const rec = await SAD.dashcam.get(pid); if (rec && rec.blob) imgs.push(URL.createObjectURL(rec.blob)); }
    const v = SAD.vehicle();
    box.innerHTML = `<h1>${T('Car condition at handover', 'حالة العربية وقت التسليم')}</h1>${SAD.paperHead()}
      <p>${esc(when(h.ts))}</p>
      <p><b>${T('Car', 'العربية')}:</b> <bdi>${esc(v ? (SAD.lang === 'ar' && SAD.arNum ? SAD.vehicleLabel(v) : SAD.vehicleLabel(v)) : '-')}</bdi>${h.odo ? ` · <b>${T('reading', 'العداد')}:</b> <bdi>${esc(SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(h.odo) : h.odo)} ${T('km', 'كم')}</bdi>` : ''}</p>
      ${h.note ? `<p><b>${T('Note', 'ملاحظة')}:</b> ${esc(h.note)}</p>` : ''}
      ${imgs.length ? `<p class="muted small">${T('These pictures show the car as it was at the date above. They are the owner\'s own photographs, not an inspection.', 'الصور دي بتوضح العربية زي ما كانت في التاريخ اللي فوق. دي صور صاحب العربية نفسه، مش فحص.')}</p>` : ''}
      <div class="ho-print">${imgs.map((u) => `<img alt="" src="${u}">`).join('')}</div>
      ${SAD.sign ? SAD.sign.reportHTML(h.id, 'handover', { cust: true, custDate: when(h.ts) }) : ''}`;
    SAD.printSheet(box);
    setTimeout(() => imgs.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* silent: releasing a temporary URL: a leak at worst, nothing the person sees */ } }), 1200);
  }

  SAD.addTile('handover', 'camera', 'Before handover', 'تصوير قبل التسليم', 'Photos with the date on them', 'صور وعليها التاريخ', 12);
})();
