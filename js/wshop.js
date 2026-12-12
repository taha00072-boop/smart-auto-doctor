/* Workshop mode: the owner of a small workshop keeps his customers, the work done on each car,
   what it cost, what is due next, and prints the invoice. Everything stays on his phone:
   no server, no cloud, no message sent by the app. The app suggests and opens the dialler or
   WhatsApp; the owner makes the call or sends the message himself. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  /* the workshop's own store. Every list is guaranteed here, so a shop object saved before a list
     existed (or written by hand) can never take the whole workshop screen down. */
  const shop = () => {
    const s = (SAD.db.shop = SAD.db.shop || {});
    if (!Array.isArray(s.custs)) s.custs = [];
    if (!Array.isArray(s.jobs)) s.jobs = [];
    if (!Array.isArray(s.parts)) s.parts = [];
    return s;
  };
  const custs = () => shop().custs;
  const jobs = () => shop().jobs;
  const jobsOf = (id) => jobs().filter((j) => j.custId === id).sort((a, b) => b.ts - a.ts);
  /* the workshop's own parts book: what he buys, from whom, at what cost, and what he sells it for.
     The app keeps no price of its own and never fills one in. */
  const book = () => (shop().parts = shop().parts || []);
  let showBook = false;
  const day = (ts) => (SAD.fmtDate ? SAD.fmtDate(ts) : new Date(ts).toLocaleDateString());
  const num = (n) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(n) : n);
  /* the printed sheet speaks the workshop's language: ج.م in Arabic, the currency code in English */
  /* the parts book prints a gearbox at five figures: thousands grouped so the number reads at a glance */
  const grp = (n) => String(Math.round(Math.abs(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, SAD.lang === 'ar' ? '٬' : ',');
  const money = (n) => `<bdi>${num(grp(n))} ${esc(T('EGP', 'ج.م'))}</bdi>`;
  const cash = (n) => num(grp(n)) + ' ' + T('EGP', 'ج.م');
  /* A job number is per workshop and per year, and it is written on the job at the moment the job
     is saved. It is never recomputed and never reused: a deleted job leaves its number behind as a
     gap, because two papers with the same number are worse than a missing one. */
  const yearOf = (ts) => String(new Date(ts || Date.now()).getFullYear());
  const noOf = (y, n) => y + '-' + String(n).padStart(4, '0');
  function nextNo(ts) {
    const s2 = shop(); s2.seq = s2.seq || {};
    const y = yearOf(ts);
    const n = (Number(s2.seq[y]) || 0) + 1;
    s2.seq[y] = n;
    return noOf(y, n);
  }
  /* A restored copy must never hand out a number that was already used after the copy was taken,
     so the counter is lifted to the higher of what the copy holds and what this phone has issued. */
  function fixSeq(db) {
    const s2 = (db && db.shop) || null; if (!s2) return;
    s2.seq = s2.seq || {};
    const top = {};
    (s2.jobs || []).forEach((j) => { const m = /^(\d{4})-(\d+)$/.exec(String(j.no || '')); if (m) top[m[1]] = Math.max(top[m[1]] || 0, Number(m[2]) || 0); });
    Object.keys(top).forEach((y) => { s2.seq[y] = Math.max(Number(s2.seq[y]) || 0, top[y]); });
    const here = (SAD.db && SAD.db.shop && SAD.db.shop.seq) || {};
    Object.keys(here).forEach((y) => { s2.seq[y] = Math.max(Number(s2.seq[y]) || 0, Number(here[y]) || 0); });
  }
  const readNum = (x) => { const n = parseFloat(String(x == null ? '' : x).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,٬]/g, '.').replace(/[^0-9.]/g, '')); return isNaN(n) ? 0 : n; };
  const bookMoney = (n) => `<bdi>${n < 0 ? '-' : ''}${num(grp(n))} ${esc(T('EGP', 'ج.م'))}</bdi>`;
  const waOf = (phone) => { const d = String(phone || '').replace(/\D/g, ''); if (d.length < 8) return ''; return /^0/.test(d) ? '20' + d.slice(1) : d; };
  let sel = null;

  /* what is due: the owner sets the next visit in kilometres or in days when he closes a job */
  function dueList() {
    const out = [];
    const today = Date.now();
    custs().forEach((c) => {
      const js = jobsOf(c.id); if (!js.length) return;
      const last = js[0];
      const km = last.nextKm != null && last.nextKm !== '' ? Number(last.nextKm) : null;
      const at = last.nextAt ? Number(last.nextAt) : null;
      let late = 0, why = '';
      if (at && today >= at) { late = Math.floor((today - at) / 864e5); why = T('date passed by ' + late + ' day(s)', 'فات على الميعاد ' + num(late) + ' يوم'); }
      else if (km != null && last.km != null && last.km !== '' && Number(last.km) >= km) { late = Number(last.km) - km; why = T('kilometres passed by ' + late, 'فات على القراءة ' + num(late) + ' كم'); }
      if (why) out.push({ c, last, late, why, km, at });
    });
    return out.sort((a, b) => b.late - a.late);
  }

  V.wshop = function (root) {
    const s = shop();
    if (showBook) return bookView(root);
    if (sel && !custs().some((c) => c.id === sel)) sel = null;
    const c = sel ? custs().find((x) => x.id === sel) : null;
    const due = dueList();

    if (c) {
      const js = jobsOf(c.id);
      const total = js.reduce((a, j) => a + (+j.labour || 0) + (j.parts || []).reduce((b, p) => b + (+p.cost || 0) * (+p.qty || 1), 0), 0);
      root.innerHTML = `<div class="row between wrap"><h1>${esc(c.name)}</h1><button class="btn sm" id="ws-back">${T('Back', 'رجوع')}</button></div>
        <section class="card"><p><b>${T('Car', 'العربية')}:</b> ${esc(c.car || '-')}${c.plate ? ' · <bdi>' + esc(c.plate) + '</bdi>' : ''}</p>
          <p><b>${T('Phone', 'التليفون')}:</b> <bdi>${esc(c.phone || '-')}</bdi></p>
          <div class="row wrap noprint">${c.phone ? `<a class="btn sm" href="tel:${esc(c.phone)}">${T('Call', 'اتصل')}</a>` : ''}${waOf(c.phone) ? `<a class="btn sm" href="https://wa.me/${waOf(c.phone)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
            <button class="btn sm" id="ws-edit">${T('Edit', 'تعديل')}</button></div>
          ${c.note ? `<p class="muted small">${esc(c.note)}</p>` : ''}
          <p class="muted small">${T('Everything about this customer is on this phone only. The app does not send anything: you call or write yourself.', 'كل حاجة عن العميل ده على التليفون ده بس. التطبيق مش بيبعت حاجة: انت بتتصل أو بتكتب بنفسك.')}</p></section>
        <section class="card"><h3>${T('New job', 'شغل جديد')}</h3>
          <div class="row wrap"><label>${T('What was done', 'اتعمل إيه')}<input id="ws-work" placeholder="${T('Oil change, brakes', 'تغيير زيت، فرامل')}"></label>
            <label>${T('Reading (km)', 'العداد (كم)')}<input id="ws-km" inputmode="numeric" placeholder="124000"></label>
            <label>${T('Next visit in (km)', 'الزيارة الجاية بعد (كم)')}<input id="ws-nextkm" inputmode="numeric" placeholder="10000"></label>
            <label>${T('Or in (days)', 'أو بعد (يوم)')}<input id="ws-nextdays" inputmode="numeric" placeholder="90"></label></div>
          <div class="row wrap"><label>${T('Labour', 'المصنعية')}<input id="ws-lab" inputmode="decimal" placeholder="0"></label></div>
          ${book().length ? `<div class="ws-field"><label for="ws-ppick">${T('Add a part from the parts book', 'زوّد قطعة من دفتر القطع')}</label><select id="ws-ppick"><option value="">${T('Pick a part', 'اختار قطعة')}</option>${book().slice().sort((x, y) => x.name.localeCompare(y.name)).map((x) => `<option value="${esc(x.id)}">${esc(x.name)} — ${cash(x.price)}</option>`).join('')}</select></div>` : ''}
          <div class="ws-field"><label>${T('Parts on this job', 'القطع اللي في الشغل ده')}</label>
            <div id="ws-plines"></div>
            <div class="row wrap noprint"><button type="button" class="btn sm" id="ws-padd">${T('Add a line', 'زوّد سطر')}</button></div>
          </div>
          <div class="row wrap"><label>${T('Status', 'الحالة')}<select id="ws-status"><option value="in">${T('Car received', 'العربية استلمت')}</option><option value="working">${T('In progress', 'شغال')}</option><option value="done">${T('Finished', 'خلصت')}</option><option value="delivered">${T('Delivered', 'اتسلمت')}</option></select></label></div>
          <div class="row wrap noprint"><button class="btn primary" id="ws-addjob">${T('Save the job', 'احفظ الشغل')}</button></div></section>
        <section class="card"><h3>${T('Work done', 'الشغل اللي اتعمل')} (${js.length})</h3>
          ${js.length ? js.map((j) => `<div class="ws-job"><div class="ws-h"><b>${esc(day(j.ts))}</b>${j.no ? `<span class="chip"><bdi>${esc(j.no)}</bdi></span>` : ''}<span class="chip">${esc(statusText(j.status))}</span></div>
            <p>${esc(j.work || '-')}${j.km ? ' · <bdi>' + esc(j.km) + '</bdi> km' : ''}</p>
            ${(j.parts || []).length ? `<p class="muted small">${j.parts.map((p) => esc(p.name) + ' ×' + esc(p.qty) + ' ' + money((+p.cost || 0) * (+p.qty || 1))).join(' · ')}</p>` : ''}
            <p class="muted small">${T('Labour', 'مصنعية')}: ${money(+j.labour || 0)}</p>
            <div class="row wrap noprint"><button class="btn sm" data-inv="${j.id}">${T('Invoice', 'فاتورة')}</button><button class="btn sm danger" data-del="${j.id}">${T('Delete', 'امسح')}</button></div></div>`).join('') : `<p class="muted">${T('Nothing recorded yet.', 'مفيش شغل متسجل لسه.')}</p>`}
          ${js.length ? `<p><b>${T('Total on this car', 'إجمالي العربية دي')}: ${money(total)}</b></p>` : ''}</section>`;
      $('#ws-back', root).addEventListener('click', () => { sel = null; SAD.render(); });
      $('#ws-edit', root).addEventListener('click', () => editCust(c));
      /* the lines of this job: each one may come from the book, and each keeps the entry it used */
      const lines = $('#ws-plines', root);
      const addLine = (p) => {
        const d = document.createElement('div');
        d.className = 'pl';
        d.dataset.book = (p && p.id) || '';
        d.dataset.bookname = (p && p.name) || '';
        d.dataset.bookcost = (p && p.cost != null) ? String(p.cost) : '';
        d.innerHTML = `<input class="pl-n" placeholder="${T('Part', 'القطعة')}" value="${esc((p && p.name) || '')}">
          <input class="pl-q" inputmode="numeric" value="1" aria-label="${T('Qty', 'العدد')}">
          <input class="pl-p" inputmode="decimal" placeholder="${T('Price', 'السعر')}" value="${esc(p && p.price != null ? String(p.price) : '')}">
          <button type="button" class="btn sm danger pl-x" aria-label="${T('Remove', 'شيل')}">×</button>`;
        d.querySelector('.pl-x').addEventListener('click', () => { d.remove(); });
        lines.appendChild(d);
        return d;
      };
      addLine(null);
      const ppick = $('#ws-ppick', root);
      if (ppick) ppick.addEventListener('change', () => {
        const b = book().find((x) => x.id === ppick.value); if (!b) return;
        const first = lines.querySelector('.pl');
        const empty = first && !first.querySelector('.pl-n').value.trim() && !first.querySelector('.pl-p').value;
        const target = empty ? first : addLine(b);
        if (empty) {
          target.dataset.book = b.id; target.dataset.bookname = b.name; target.dataset.bookcost = String(b.cost == null ? '' : b.cost);
          target.querySelector('.pl-n').value = b.name;
          target.querySelector('.pl-p').value = b.price == null ? '' : String(b.price);
        }
        ppick.value = '';
      });
      $('#ws-padd', root).addEventListener('click', () => addLine(null));
      $('#ws-addjob', root).addEventListener('click', () => {
        const km = $('#ws-km', root).value.trim(); const nx = $('#ws-nextkm', root).value.trim(); const nd = $('#ws-nextdays', root).value.trim();
        /* every line keeps the book entry it came from and the numbers used that day, so a later
           price change in the book can never rewrite an invoice that was already given out */
        const parts = SAD.$$('.pl', lines).map((d) => {
          const name = d.querySelector('.pl-n').value.trim();
          if (!name) return null;
          return { name: name, qty: +d.querySelector('.pl-q').value || 1, cost: +d.querySelector('.pl-p').value || 0,
            bookId: d.dataset.book || null, bookName: d.dataset.bookname || '', bookCost: d.dataset.bookcost === '' ? null : +d.dataset.bookcost };
        }).filter(Boolean);
        /* the car is written on the job itself, not only on the customer, so a car file can be
           built from the jobs later without resolving through the customer record */
        const j = { id: SAD.uid(), no: nextNo(Date.now()), custId: c.id, ts: Date.now(), car: c.car || '', plate: c.plate || '', vin: c.vin || '',
          work: $('#ws-work', root).value.trim(), km: km, labour: +$('#ws-lab', root).value || 0, parts: parts, status: $('#ws-status', root).value };
        if (nx) j.nextKm = Number(km || 0) + Number(nx);
        if (nd) j.nextAt = Date.now() + Number(nd) * 864e5;
        jobs().push(j); SAD.save(); SAD.toast(T('Saved', 'اتحفظ')); SAD.render();
      });
      SAD.$$('[data-inv]', root).forEach((b) => b.addEventListener('click', () => invoice(c, jobs().find((j) => j.id === b.dataset.inv))));
      SAD.$$('[data-del]', root).forEach((b) => b.addEventListener('click', async () => {
        if (!(await SAD.modal({ title: T('Delete this job?', 'تمسح الشغل ده؟'), html: `<p>${T('It disappears from the customer file and from the totals.', 'هيتشال من ملف العميل ومن الإجماليات.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Delete', 'امسح'), value: true, danger: true }] }))) return;
        SAD.db.shop.jobs = jobs().filter((j) => j.id !== b.dataset.del); SAD.save(); SAD.render();
      }));
      return;
    }

    root.innerHTML = `<h1>${T('Workshop', 'وضع الورشة')}</h1>
      <section class="card"><p>${T('Customers, the car of each one, the work done and what is due next. Everything is on this phone, and the app sends nothing: it opens the call or WhatsApp and you do the rest.', 'العملاء، وعربية كل واحد، والشغل اللي اتعمل، واللي جاي. كله على التليفون ده، والتطبيق مش بيبعت حاجة: بيفتح الاتصال أو واتساب وانت بتكمّل.')}</p></section>
      <section class="card"><h3>${T('Time for service', 'حان وقت الصيانة')}</h3>
        ${due.length ? due.map((d) => `<div class="ws-due"><div class="ws-h"><b>${esc(d.c.name)}</b><span class="chip warn">${esc(d.why)}</span></div>
          <p class="muted small">${esc(d.c.car || '')}${d.c.phone ? ' · <bdi>' + esc(d.c.phone) + '</bdi>' : ''} · ${T('last visit', 'آخر زيارة')} ${esc(day(d.last.ts))}</p>
          <p class="muted small">${T('Last work', 'آخر شغل')}: ${esc(d.last.work || '-')}</p>
          <div class="row wrap noprint">${d.c.phone ? `<a class="btn sm" href="tel:${esc(d.c.phone)}">${T('Call', 'اتصل')}</a>` : ''}${waOf(d.c.phone) ? `<a class="btn sm" href="https://wa.me/${waOf(d.c.phone)}?text=${encodeURIComponent(T('Hello ' + d.c.name + ', the car is due for its next service.', 'أهلاً ' + d.c.name + '، العربية جالها ميعاد الصيانة الجاية.'))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button class="btn sm" data-open="${d.c.id}">${T('Open the file', 'افتح الملف')}</button></div></div>`).join('')
        : `<p class="muted">${T('Nobody is due now. The list fills when a job carries a next visit in kilometres or in days.', 'مفيش حد مستحق دلوقتي. القايمة بتتملا لما تسجل زيارة جاية بالكيلومتر أو بالأيام.')}</p>`}
        <p class="muted small">${T('The reminder is local: the app shows who is due and opens the call. It never sends a message by itself.', 'التذكير محلي: التطبيق بيوريك مين مستحق ويفتح الاتصال. مش بيبعت رسالة لوحده أبدًا.')}</p></section>
      <section class="card"><h3>${T('Customers', 'العملاء')} (${custs().length})</h3>
        ${custs().length ? custs().map((x) => { const js = jobsOf(x.id); return `<div class="ws-cust"><div class="ws-h"><b>${esc(x.name)}</b>${js.length ? `<span class="chip">${T('last visit', 'آخر زيارة')} ${esc(day(js[0].ts))}</span>` : `<span class="chip">${T('no work yet', 'مفيش شغل لسه')}</span>`}</div>
          <p class="muted small">${esc(x.car || '')}${x.phone ? ' · <bdi>' + esc(x.phone) + '</bdi>' : ''}</p>
          <div class="row wrap noprint"><button class="btn sm" data-open="${x.id}">${T('Open the file', 'افتح الملف')}</button>${x.phone ? `<a class="btn sm" href="tel:${esc(x.phone)}">${T('Call', 'اتصل')}</a>` : ''}</div></div>`; }).join('')
        : `<p class="muted">${T('No customers yet.', 'مفيش عملاء لسه.')}</p>`}
        <div class="row wrap noprint"><button class="btn primary" id="ws-new">${T('Add a customer', 'أضف عميل')}</button></div></section>
      <section class="card"><h3>${T('Parts and prices', 'القطع والأسعار')} (${book().length})</h3>
        <p class="muted small">${T('The parts you fit, who you buy them from, the cost price next to the customer price. The book is yours: the app has no price of its own.', 'القطع اللي بتركبها، وبتشتريها من مين، وسعر التكلفة جنب سعر البيع. الدفتر بتاعك: التطبيق مالوش سعر من عنده.')}</p>
        <div class="row wrap noprint"><button class="btn" id="ws-book">${T('Open the parts book', 'افتح دفتر القطع')}</button></div></section>
      <section class="card"><h3>${T('Backup', 'نسخة احتياطية')}</h3>
        <p class="muted small">${T('The customers and the jobs live on this phone only. Save a copy somewhere else so nothing is lost if the phone goes.', 'العملاء والشغل على التليفون ده بس. احفظ نسخة في مكان تاني عشان مفيش حاجة تضيع لو التليفون راح.')}</p>
        <div class="row wrap noprint"><button class="btn" id="ws-exp">${T('Save a copy', 'احفظ نسخة')}</button><button class="btn" id="ws-imp">${T('Restore from a copy', 'رجّع من نسخة')}</button></div>
        <input type="file" id="ws-file" accept="application/json,.json" hidden>
        <p id="ws-bmsg" class="muted small"></p></section>`;

    SAD.$$('[data-open]', root).forEach((b) => b.addEventListener('click', () => { sel = b.dataset.open; SAD.render(); }));
    $('#ws-new', root).addEventListener('click', () => editCust(null));
    $('#ws-book', root).addEventListener('click', () => { showBook = true; SAD.render(); });
    $('#ws-exp', root).addEventListener('click', () => {
      try {
        const data = JSON.stringify({ app: 'smart-auto-doctor', at: Date.now(), db: SAD.db }, null, 1);
        const b = new Blob([data], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(b);
        a.download = 'sad-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        $('#ws-bmsg', root).textContent = T('The copy is in your phone\'s downloads.', 'النسخة نزلت في التنزيلات على التليفون.');
      } catch (e) { $('#ws-bmsg', root).textContent = T('The copy could not be made on this phone.', 'النسخة مش اتقدرت تتعمل على التليفون ده.'); }
    });
    $('#ws-imp', root).addEventListener('click', () => $('#ws-file', root).click());
    $('#ws-file', root).addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = async () => {
        let j = null; try { j = JSON.parse(String(r.result)); } catch (x) { j = null; }
        if (!j || !j.db || j.app !== 'smart-auto-doctor') { $('#ws-bmsg', root).textContent = T('This file is not a copy from this app.', 'الملف ده مش نسخة من التطبيق.'); return; }
        if (!(await SAD.modal({ title: T('Restore this copy?', 'ترجّع النسخة دي؟'), html: `<p>${T('Everything on this phone is replaced by what is in the file: cars, records, customers and jobs.', 'كل اللي على التليفون هيتستبدل باللي في الملف: العربيات والسجلات والعملاء والشغل.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Restore', 'رجّع'), value: true, danger: true }] }))) return;
        const before = SAD.db && SAD.db.shop && SAD.db.shop.seq ? Object.assign({}, SAD.db.shop.seq) : null;
        SAD.db = j.db;
        fixSeq(SAD.db);
        if (before && SAD.db.shop) { SAD.db.shop.seq = SAD.db.shop.seq || {}; Object.keys(before).forEach((y) => { SAD.db.shop.seq[y] = Math.max(Number(SAD.db.shop.seq[y]) || 0, Number(before[y]) || 0); }); }
        SAD.save(); SAD.toast(T('Restored', 'اترجع')); SAD.render();
      };
      r.readAsText(f); e.target.value = '';
    });
  };

  /* ---------- the parts book ---------- */
  const movedTxt = (p) => {
    const h = (p.hist || [])[(p.hist || []).length - 1];
    if (!h || Number(h.cost) === Number(p.cost)) return '';
    return T('cost moved from ' + cash(h.cost) + ' to ' + cash(p.cost), 'التكلفة اتحركت من ' + cash(h.cost) + ' لـ ' + cash(p.cost));
  };

  function bookView(root) {
    const list = book().slice().sort((a, b) => a.name.localeCompare(b.name));
    const rows = list.map((p) => {
      const mv = movedTxt(p);
      return `<div class="ws-cust"><div class="ws-h"><b>${esc(p.name)}</b>${p.supplier ? `<span class="chip">${esc(p.supplier)}</span>` : ''}${p.unit ? `<span class="chip">${esc(p.unit)}</span>` : ''}${mv ? `<span class="chip warn">${esc(mv)}</span>` : ''}</div>
        <div class="pb-nums">
          <div><small>${T('cost', 'بتشتريها')}</small><b><button type="button" class="pb-num" data-pcost="${esc(p.id)}" aria-label="${esc(T('change the cost price', 'غيّر سعر الشراء'))}">${bookMoney(p.cost)}</button></b></div>
          <div><small>${T('sell', 'بتبيعها')}</small><b><button type="button" class="pb-num" data-psell="${esc(p.id)}" aria-label="${esc(T('change the selling price', 'غيّر سعر البيع'))}">${bookMoney(p.price)}</button></b></div>
          <div class="pb-m"><small>${T('margin', 'الفرق')}</small><b>${bookMoney((+p.price || 0) - (+p.cost || 0))}</b></div>
        </div>
        <div class="row wrap noprint"><button class="btn sm" data-pedit="${esc(p.id)}">${T('Edit', 'تعديل')}</button><button class="btn sm" style="opacity:.7" data-pdel="${esc(p.id)}">${T('Delete', 'امسح')}</button></div></div>`;
    }).join('');
    root.innerHTML = `<div class="row between wrap"><h1>${T('Parts book', 'دفتر القطع')}</h1><div class="row wrap noprint"><button class="btn sm primary" id="pb-print">${T('Print', 'طباعة')}</button><button class="btn sm" id="pb-back">${T('Back', 'رجوع')}</button></div></div>
      <section class="card"><p>${T('The prices here are the workshop\'s own. The app has no price of its own and never fills one in for you.', 'الأسعار اللي هنا بتاعة الورشة. التطبيق مالوش سعر من عنده ومش بيحط سعر بدالك.')}</p>
        <div class="row wrap noprint"><button class="btn primary" id="pb-new">${T('Add a part', 'ضيف قطعة')}</button></div></section>
      <section class="card"><h3>${T('Parts', 'القطع')} (${num(list.length)})</h3>
        ${rows || `<p class="muted">${T('The book is empty. Add the first part you buy.', 'الدفتر فاضي. ضيف أول قطعة بتشتريها.')}</p>`}
        ${rows ? `<p class="muted small">${T('Tap a price to change it where it sits. Prices move, and the old cost stays in the part\'s history.', 'دوس على أي سعر تغيّره في مكانه. الأسعار بتتغير، والتكلفة القديمة بتفضل في تاريخ القطعة.')}</p>` : ''}</section>`;
    $('#pb-back', root).addEventListener('click', () => { showBook = false; SAD.render(); });
    $('#pb-print', root).addEventListener('click', printBook);
    $('#pb-new', root).addEventListener('click', () => editPart(null));
    SAD.$$('[data-pedit]', root).forEach((b) => b.addEventListener('click', () => editPart(book().find((x) => x.id === b.dataset.pedit))));
    /* the price is the control: tap the number, type the new one, and it is saved where it sits.
       A changed cost keeps the old one in the part's history, exactly as «تعديل» does. */
    const editInPlace = (btn, field, id) => {
      const p = book().find((x) => x.id === id); if (!p) return;
      const holder = btn.parentElement; if (!holder) return;
      const inp = document.createElement('input');
      inp.type = 'text'; inp.setAttribute('inputmode', 'decimal'); inp.className = 'pb-in';
      inp.value = String(p[field] == null ? '' : p[field]);
      holder.replaceChild(inp, btn);
      inp.focus(); try { inp.select(); } catch (e) { /* silent: focus is cosmetic: the field still works without it */ }
      let done = false;
      const commit = (keep) => {
        if (done) return; done = true;
        if (!keep) { SAD.render(); return; }
        const n = readNum(inp.value);
        if (field === 'cost' && Number(p.cost) !== n) { p.hist = p.hist || []; p.hist.push({ ts: Date.now(), cost: Number(p.cost) || 0, price: Number(p.price) || 0 }); }
        p[field] = n; p.updatedAt = Date.now();
        SAD.save();
        if (SAD.toast) SAD.toast(T('Price saved', 'السعر اتحفظ'));
        SAD.render();
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(true); } else if (e.key === 'Escape') { e.preventDefault(); commit(false); } });
      inp.addEventListener('blur', () => commit(true));
    };
    SAD.$$('[data-pcost]', root).forEach((b) => b.addEventListener('click', () => editInPlace(b, 'cost', b.dataset.pcost)));
    SAD.$$('[data-psell]', root).forEach((b) => b.addEventListener('click', () => editInPlace(b, 'price', b.dataset.psell)));
    SAD.$$('[data-pdel]', root).forEach((b) => b.addEventListener('click', async () => {
      const p = book().find((x) => x.id === b.dataset.pdel); if (!p) return;
      if (!(await SAD.modal({ title: T('Delete this part?', 'تمسح القطعة دي؟'), html: `<p>${esc(p.name)}</p><p class="muted small">${T('Jobs that already used it keep the price they were given.', 'الشغل اللي استخدمها بيحتفظ بالسعر اللي اتكتب فيه.')}</p>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Delete', 'امسح'), value: true, danger: true }] }))) return;
      SAD.db.shop.parts = book().filter((x) => x.id !== p.id); SAD.save(); SAD.render();
    }));
  }

  /* دفتر القطع on paper: a workshop sheet, never a customer's. It carries the buying price and the
     margin, so the sheet says on its face that it stays in the workshop. A part with no price yet
     prints no money at all rather than a zero, and an empty book does not print. */
  function printBook() {
    const list = book().slice().sort((a, b) => a.name.localeCompare(b.name)).filter((p) => p && String(p.name || '').trim());
    if (!list.length) { if (SAD.toast) SAD.toast(T('The book is empty. There is nothing to print.', 'الدفتر فاضي. مفيش حاجة تتطبع.'), 'warn'); return; }
    const set = SAD.db.settings || {};
    const cell = (v, fn) => { const n = Number(v); return v == null || String(v).trim() === '' || isNaN(n) || n <= 0 ? '' : fn(n); };
    const rows = list.map((p, i) => `<tr><td><b>${num(i + 1)}</b></td><td><b>${esc(p.name)}</b></td><td>${esc(p.supplier || '')}</td><td>${esc(p.unit || '')}</td><td class="amt">${cell(p.cost, bookMoney)}</td><td class="amt">${cell(p.price, bookMoney)}</td><td class="amt">${cell((Number(p.price) || 0) - (Number(p.cost) || 0), bookMoney)}</td></tr>`).join('');
    const d = new Date();
    const box = document.createElement('section');
    box.className = 'card report'; box.id = 'pb-sheet';
    /* the block above the table is compact, not shorter: the title shares its line with the count, and
       the date sits on the workshop line. Every word of it stays; it just stops taking a line each,
       because the five lines it used to take were costing the table five rows. */
    box.innerHTML = `<div class="pb-top"><h1>${T('Parts book', 'دفتر القطع')}</h1><span class="pb-count"><b>${T('Parts', 'القطع')}:</b> ${num(list.length)}</span></div>
      <p class="rep-shop">${SAD.shopAvatar ? SAD.shopAvatar('rep-av') : ''}<span><b>${T('Workshop', 'الورشة')}:</b> ${esc(set.workshop || '-')}${set.phone ? ' · <bdi>' + esc(SAD.latinDigits(set.phone)) + '</bdi>' : ''}${set.address ? ' · ' + esc(set.address) : ''} · ${SAD.fmtDatePaper ? SAD.fmtDatePaper(d.getTime()) : esc(d.toLocaleString())}</span></p>
      <p class="muted small">${T('Workshop sheet: it carries the buying price and the margin, so it stays inside the workshop and is never handed to a customer.', 'ورقة ورشة: فيها سعر الشراء والفرق، فبتفضل جوه الورشة وعمرها ما تتسلم لعميل.')}</p>
      <table class="rtab pb-cols"><colgroup><col><col><col><col><col><col><col></colgroup><thead><tr><th>${T('No.', 'م')}</th><th>${T('Part', 'القطعة')}</th><th>${T('Supplier', 'المورد')}</th><th>${T('Unit', 'الوحدة')}</th><th class="amt">${T('You buy it at', 'بتشتريها')}</th><th class="amt">${T('You sell it at', 'بتبيعها')}</th><th class="amt">${T('Margin', 'الفرق')}</th></tr></thead><tbody>${rows}</tbody></table>
      ${SAD.sign ? SAD.sign.reportHTML('book', 'book', { cust: false }) : ''}
      <p class="muted small">${T('The prices here are the workshop\'s own. The app has no price of its own and never fills one in for you.', 'الأسعار اللي هنا بتاعة الورشة. التطبيق مالوش سعر من عنده ومش بيحط سعر بدالك.')}</p>`;
    SAD.printSheet(box);
  }

  async function editPart(p) {
    const v = (k) => (p && p[k] != null ? String(p[k]) : '');
    const ok = await SAD.modal({
      title: p ? T('Edit the part', 'تعديل القطعة') : T('New part', 'قطعة جديدة'),
      html: `<div class="row wrap"><label>${T('Part name', 'اسم القطعة')}<input id="p-name" value="${esc(v('name'))}"></label>
        <label>${T('Supplier', 'المورد')}<input id="p-supp" value="${esc(v('supplier'))}"></label>
        <label>${T('Unit', 'الوحدة')}<input id="p-unit" value="${esc(v('unit'))}" placeholder="${T('piece, litre, set', 'قطعة، لتر، طقم')}"></label>
        <label>${T('You buy it at', 'بتشتريها بكام')}<input id="p-cost" inputmode="decimal" value="${esc(v('cost'))}"></label>
        <label>${T('You sell it at', 'بتبيعها بكام')}<input id="p-price" inputmode="decimal" value="${esc(v('price'))}"></label></div>`,
      buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save', 'احفظ'), value: true }]
    });
    if (!ok) return;
    const g = (id) => { const el = document.getElementById(id); if (el) return el.value.trim();
      const f = SAD.modalFields || {}; return String(f[id] == null ? '' : f[id]).trim(); };
    const toNum = (x) => { const n = parseFloat(String(x).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,٬]/g, '.').replace(/[^0-9.]/g, '')); return isNaN(n) ? 0 : n; };
    const name = g('p-name');
    if (!name) { SAD.toast(T('Write the part name first.', 'اكتب اسم القطعة الأول.'), 'warn'); return; }
    const cost = toNum(g('p-cost')), price = toNum(g('p-price'));
    if (p) {
      if (Number(p.cost) !== cost) { p.hist = p.hist || []; p.hist.push({ ts: Date.now(), cost: Number(p.cost) || 0, price: Number(p.price) || 0 }); }
      Object.assign(p, { name: name, supplier: g('p-supp'), unit: g('p-unit'), cost: cost, price: price, updatedAt: Date.now() });
    } else {
      book().push({ id: SAD.uid(), name: name, supplier: g('p-supp'), unit: g('p-unit'), cost: cost, price: price, ts: Date.now(), hist: [] });
    }
    SAD.save(); SAD.render();
  }

  function statusText(s) {
    return ({ in: T('Car received', 'العربية استلمت'), working: T('In progress', 'شغال'), done: T('Finished', 'خلصت'), delivered: T('Delivered', 'اتسلمت') })[s] || '-';
  }

  async function editCust(c) {
    const v = (k) => (c ? c[k] || '' : '');
    const ok = await SAD.modal({ title: c ? T('Edit the customer', 'تعديل العميل') : T('New customer', 'عميل جديد'), html: `<div class="row wrap"><label>${T('Name', 'الاسم')}<input id="c-name" value="${esc(v('name'))}"></label><label>${T('Phone', 'التليفون')}<input id="c-phone" inputmode="tel" dir="ltr" value="${esc(v('phone'))}" placeholder="01xxxxxxxxx"></label><label>${T('Car', 'العربية')}<input id="c-car" value="${esc(v('car'))}" placeholder="${T('Toyota Corolla 2019', 'تويوتا كورولا ٢٠١٩')}"></label><label>${T('Plate', 'النمرة')}<input id="c-plate" value="${esc(v('plate'))}"></label><label>${T('Note', 'ملاحظة')}<input id="c-note" value="${esc(v('note'))}"></label></div>`, buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Save', 'احفظ'), value: true }] });
    if (!ok) return;
    /* the dialog is removed before this line runs, so the fields are read from the snapshot
       SAD.modal takes on the button press; the live element is only a fallback */
    const g = (id) => { const el = document.getElementById(id); if (el) return el.value.trim();
      const f = SAD.modalFields || {}; return String(f[id] == null ? '' : f[id]).trim(); };
    if (!g('c-name')) { SAD.toast(T('Write the name first.', 'اكتب الاسم الأول.'), 'warn'); return; }
    if (c) { Object.assign(c, { name: g('c-name'), phone: g('c-phone'), car: g('c-car'), plate: g('c-plate'), note: g('c-note') }); }
    else { const n = { id: SAD.uid(), name: g('c-name'), phone: g('c-phone'), car: g('c-car'), plate: g('c-plate'), note: g('c-note'), createdAt: Date.now() }; custs().push(n); sel = n.id; }
    SAD.save(); SAD.render();
  }

  function invoice(c, j) {
    if (!j) return;
    const parts = j.parts || [];
    const partsTotal = parts.reduce((a, p) => a + (+p.cost || 0) * (+p.qty || 1), 0);
    const total = partsTotal + (+j.labour || 0);
    const set = SAD.db.settings || {};
    const box = document.createElement('section');
    box.className = 'card report'; box.id = 'ws-inv';
    box.innerHTML = `<h1>${T('Invoice', 'فاتورة')}</h1>
      ${j.no ? `<p class="rep-no"><b>${T('Invoice number', 'رقم الفاتورة')}:</b> <bdi dir="ltr">${esc(j.no)}</bdi></p>` : ''}
      <p>${esc(day(j.ts))}</p>
      <p class="rep-shop">${SAD.shopAvatar ? SAD.shopAvatar('rep-av') : ''}<span><b>${T('Workshop', 'الورشة')}:</b> ${esc(set.workshop || '-')}${set.phone ? ' · <bdi>' + esc(SAD.latinDigits(set.phone)) + '</bdi>' : ''}${set.address ? '<br>' + esc(set.address) : ''}</span></p>
      <p><b>${T('Customer', 'العميل')}:</b> ${esc(c.name)}${c.phone ? ' · <bdi dir="ltr">' + esc(c.phone) + '</bdi>' : ''}</p>
      ${(c.car || c.plate || j.km) ? `<p><b>${T('Car', 'العربية')}:</b> ${esc(SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(c.car || '') : (c.car || ''))}${c.plate ? (c.car ? ' · ' : '') + '<bdi dir="ltr">' + esc(c.plate) + '</bdi>' : ''}${j.km ? ' · <bdi>' + esc(num(j.km)) + '</bdi> ' + T('km', 'كم') : ''}</p>` : ''}
      ${j.work ? `<p><b>${T('Work', 'الشغل')}:</b> ${esc(j.work)}</p>` : ''}
      ${parts.length ? `<table class="rtab"><thead><tr><th>${T('Part', 'القطعة')}</th><th class="amt">${T('Qty and price', 'العدد والسعر')}</th></tr></thead><tbody>${parts.map((p) => {
        const q = +p.qty || 1, cost = +p.cost || 0, line = q * cost;
        /* quantity then price in one phrase, so a single part never reads as a stray «1» */
        const phrase = q > 1 ? `${num(q)} × ${money(cost)} = ${money(line)}` : `${num(q)} × ${money(line)}`;
        return `<tr><td>${esc(p.name)}</td><td class="amt">${phrase}</td></tr>`;
      }).join('')}</tbody></table>` : ''}
      ${+j.labour ? `<p>${T('Labour', 'مصنعية')}: ${money(+j.labour || 0)}</p>` : ''}
      <p><b>${T('Total', 'الإجمالي')}: ${money(total)}</b></p>
      ${SAD.sign ? SAD.sign.reportHTML(j.id, 'invoice', { cust: true, custName: c.name, custDate: day(j.ts) }) : ''}
      <p class="muted small">${T('The numbers on this sheet are the workshop\'s own: the app adds them up and keeps no price of its own.', 'الأرقام اللي في الورقة دي بتاعة الورشة. التطبيق بيجمعها وبس، ومالوش سعر من عنده.')}</p>`;
    SAD.printSheet(box);
  }

  SAD.addTile('wshop', 'wrench', 'Workshop mode', 'وضع الورشة', 'Customers, work and invoices', 'عملاء وشغل وفواتير', 12);
})();
