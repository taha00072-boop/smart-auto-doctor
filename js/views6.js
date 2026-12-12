/* The five screens that had no path of their own: the car log as tiles, the customer card for
   WhatsApp, the codes the owner writes himself, what the app recorded and who uses it, and the
   app lock. Each one is registered in js/routes.js, so it has a hash, a tile on the home grid and
   a door in «المزيد». Nothing here invents a number: a field with nothing behind it says so. */
(function () {
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc, V = SAD.views;
  const num = (n) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(n) : String(n));
  const car = () => (SAD.vehicle ? SAD.vehicle() : null);
  const noCar = () => `<section class="card empty"><h3>${T('No car yet', 'مفيش عربية لسه')}</h3>
    <p>${T('Add a car or start the demo, then this screen fills itself from what the app recorded.', 'ضيف عربية أو ابدأ وضع التجربة، وبعدها الشاشة دي بتتملى لوحدها من اللي التطبيق سجله.')}</p>
    <a class="btn primary" href="${SAD.routes.href('records')}">${T('Vehicle records', 'سجلات السيارات')}</a></section>`;
  const day = (ts) => { try { const r = SAD.fmtReportDate ? SAD.fmtReportDate(ts) : null; return r && r.day ? r.day : SAD.fmtDate(ts); } catch (e) { return SAD.fmtDate(ts); } };
  const tile = (href, icon, big, small) => `<a class="tc" href="${href}">${SAD.icon(icon, 'ti')}<b>${big}</b><small>${small}</small></a>`;

  /* ---------------- سجل العربية: every visit as its own tile ---------------- */
  V.carlog = function (root) {
    const v = car();
    root.innerHTML = `<h1>${T('Car log', 'سجل العربية')}</h1>${v ? logBody(v) : noCar()}`;
    if (!v) return;
    const more = root.querySelector('#cl-more');
    const box = root.querySelector('#cl-rest');
    if (more && box) more.addEventListener('click', () => {
      box.hidden = !box.hidden;
      more.textContent = box.hidden ? T('Show every visit', 'شوف كل الزيارات') : T('Hide', 'اخفيهم');
    });
  };

  function logBody(v) {
    const all = (SAD.db.logs || []).filter((l) => l.vehicleId === v.id).sort((a, b) => b.ts - a.ts);
    const scans = (SAD.scansOf ? SAD.scansOf(v.id) : []).slice().sort((a, b) => b.ts - a.ts);
    const reps = (SAD.db.repairs || []).filter((r) => r.vehicleId === v.id).sort((a, b) => b.ts - a.ts);
    const clrs = (SAD.clearsOf ? SAD.clearsOf(v.id) : []);
    /* a code that came back three times or more is the one worth a tile of its own */
    const seen = Object.create(null);
    const note = (code, ts) => { if (!code) return; const h = (seen[code] = seen[code] || { n: 0, last: 0 }); h.n++; h.last = Math.max(h.last, ts); };
    scans.forEach((s) => (s.dtcs || []).forEach((d) => note(d.code, s.ts)));
    all.forEach((l) => (l.codes || []).forEach((c) => note(c, l.ts)));
    const back = Object.keys(seen).filter((c) => seen[c].n >= 3).sort((a, b) => seen[b].n - seen[a].n);

    const visit = (l) => `<article class="mini logitem">
      <div class="loghead"><span class="log-when"><b>${esc(day(l.ts))}</b>${l.plate ? ` · <bdi>${esc(l.plate)}</bdi>` : ''}</span></div>
      ${(l.codes || []).length ? `<div class="chips">${l.codes.map((c) => `<span class="chip code">${esc(c)}</span>`).join('')}</div>` : ''}
      ${l.symptoms ? `<p>${esc(l.symptoms)}</p>` : ''}
      ${l.work ? `<p class="muted small">${T('Done', 'اتعمل')}: ${esc(l.work)}</p>` : ''}
    </article>`;
    const first = all.slice(0, 4), rest = all.slice(4);

    return `<section class="card"><div class="row between wrap"><div><h2>${esc(SAD.vehicleLabel(v))}</h2>
        <p class="muted small">${[v.plate ? '<bdi dir="ltr">' + esc(v.plate) + '</bdi>' : '', v.odo ? num(v.odo) + ' ' + T('km', 'كم') : ''].filter(Boolean).join(' · ') || T('No plate or odometer recorded', 'مفيش لوحة ولا عداد متسجلين')}</p></div>
        <a class="btn sm" href="${SAD.routes.href('records')}">${T('Log a visit', 'سجّل زيارة')}</a></div></section>
      <section class="g2 tiles-uni" id="cl-tiles">
        ${tile(SAD.routes.href('records'), 'folder', num(all.length), T('Visits in the log', 'زيارات في السجل'))}
        ${tile(SAD.routes.href('records'), 'scan', num(scans.length), T('Scans', 'فحوصات'))}
        ${tile(SAD.routes.href('records'), 'wrench', num(reps.length), T('Repairs', 'إصلاحات'))}
        ${tile(SAD.routes.href('records'), 'clock', num(clrs.length), T('Code clears', 'مسح أكواد'))}
      </section>
      ${back.length ? `<section class="card bad"><h3>${T('Codes that came back three times', 'أكواد رجعت ٣ مرات أو أكتر')}</h3>
        <div class="chips">${back.map((c) => `<span class="chip code">${esc(c)} × ${num(seen[c].n)}</span>`).join('')}</div>
        <p class="muted small">${T('A code that comes back after a repair usually means the repair did not reach the cause.', 'الكود اللي بيرجع بعد الإصلاح معناه عادةً إن الإصلاح ما وصلش للسبب.')}</p></section>` : ''}
      ${all.length ? `<section class="card"><h3>${T('Every visit as a tile', 'كل زيارة بلاطة')} (${num(all.length)})</h3>
        <div class="loggrid">${first.map(visit).join('')}</div>
        ${rest.length ? `<div class="loggrid" id="cl-rest" hidden>${rest.map(visit).join('')}</div>
          <div class="row wrap" style="margin-top:.6rem"><button type="button" class="btn sm" id="cl-more">${T('Show every visit', 'شوف كل الزيارات')}</button></div>` : ''}
        <p class="muted small" style="margin-top:.5rem">${T('This log is on this phone only: it is never uploaded and never sent anywhere.', 'السجل ده على الموبايل بس: مش بيترفع ولا بيتبعت لأي حد.')}</p></section>`
      : `<section class="card"><h3>${T('No visits logged yet', 'مفيش زيارات متسجلة لسه')}</h3>
        <p class="muted small">${T('Open the car file and log a visit: the plate, the codes that were read, what the owner reported and what was done. It comes back here as a tile.', 'افتح ملف العربية وسجّل زيارة: اللوحة والأكواد اللي اتقرت والأعراض واللي اتعمل. وترجع هنا بلاطة.')}</p>
        <a class="btn primary" href="${SAD.routes.href('records')}">${T('Open the car file', 'افتح ملف العربية')}</a></section>`}`;
  }

  /* ---------------- كارت العميل على واتساب ---------------- */
  V.custcard = function (root) {
    const vs = SAD.db.vehicles || [];
    const cur = (vs.some((x) => x.id === SAD.db.activeVehicleId) ? SAD.db.activeVehicleId : (vs[0] && vs[0].id)) || '';
    if (!cur || !SAD.custcard) { root.innerHTML = `<h1>${T('Customer card', 'كارت العميل')}</h1>${noCar()}`; return; }
    const txt = SAD.custcard.text(cur);
    root.innerHTML = `<h1>${T('Customer card', 'كارت العميل')}</h1>
      <section class="card">
        ${vs.length > 1 ? `<label>${T('Car', 'العربية')}<select id="cc-car">${vs.map((x) => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''}>${esc(SAD.vehicleLabel(x))}${x.plate ? ' · ' + esc(x.plate) : ''}</option>`).join('')}</select></label>` : ''}
        <p class="muted small">${T('This is exactly what will be sent. Nothing leaves this phone until you press one of the buttons.', 'ده بالظبط اللي هيتبعت. مفيش حاجة بتخرج من الموبايل غير لما تدوس واحد من الزراير.')}</p>
        <pre class="cc-card" dir="auto" id="cc-txt">${esc(txt || T('There is nothing recorded for this car yet, so the card would be empty.', 'مفيش حاجة متسجلة للعربية دي لسه، فالكارت هيطلع فاضي.'))}</pre>
        <div class="row wrap" style="margin-top:.6rem">
          <button type="button" class="btn primary" id="cc-share">${T('Send on WhatsApp', 'ابعته على واتساب')}</button>
          <button type="button" class="btn" id="cc-copy">${T('Copy', 'انسخ')}</button>
          <button type="button" class="btn" id="cc-print">${T('Print', 'اطبع')}</button>
        </div>
        <p class="muted small">${T('Built here from what the app recorded for this car: the codes that were read, the likely cause, what was done and what to watch. A field with nothing behind it says so in words.', 'بيتكتب هنا من اللي التطبيق سجله للعربية دي: الأكواد اللي اتقرت، والاحتمال الأكبر، واللي اتعمل، واللي تراقبه. وأي خانة مفيهاش حاجة بتقول كده بالكلام.')}</p>
      </section>`;
    const sel = root.querySelector('#cc-car');
    if (sel) sel.addEventListener('change', () => { SAD.db.activeVehicleId = sel.value; SAD.save(); SAD.render(); });
    const sh = root.querySelector('#cc-share');
    if (sh) sh.addEventListener('click', () => SAD.custcard.open(cur));
    const cp = root.querySelector('#cc-copy');
    if (cp) cp.addEventListener('click', async () => { await SAD.copyText(SAD.custcard.text(cur)); SAD.toast(T('The card is copied. Paste it in WhatsApp.', 'الكارت اتنسخ. الصقه في واتساب.'), 'ok'); });
    const pr = root.querySelector('#cc-print');
    if (pr) pr.addEventListener('click', () => { if (SAD.custcard.print) SAD.custcard.print(cur); });
  };

  /* ---------------- أكوادك المضافة ---------------- */
  V.mycodes = function (root) {
    const M = SAD.myCodes || {};
    const n = (M.list ? M.list().length : 0);
    root.innerHTML = `<h1>${T('Your own codes', 'أكوادك المضافة')}</h1>
      ${n ? `<p class="muted small">${T(n === 1 ? '1 code saved on this phone' : n + ' codes saved on this phone', num(n) + (n === 1 ? ' كود محفوظ على الموبايل ده' : ' أكواد محفوظة على الموبايل ده'))}</p>` : ''}
      ${M.formCard ? M.formCard() : ''}
      ${M.listCard ? M.listCard() : ''}`;
    if (M.bindForm) M.bindForm(root);
    if (M.bindList) M.bindList(root);
  };

  /* ---------------- تتبع النشاط ولوحة المستخدمين ---------------- */
  V.activity = function (root) {
    const aud = (SAD.db.audit || []).slice().reverse();
    const label = (a) => { try { return SAD.auditLabel ? SAD.auditLabel(a.action || '') : (a.action || ''); } catch (e) { return a.action || ''; } };
    const by = Object.create(null);
    aud.forEach((a) => { const k = a.action || '—'; by[k] = (by[k] || 0) + 1; });
    const top = Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 6);
    const qn = (() => { try { const q = JSON.parse(localStorage.getItem('sad.track.q.v1') || '[]'); return Array.isArray(q) ? q.length : 0; } catch (e) { return 0; } })();
    const trOn = !!(SAD.track && SAD.track.on && SAD.track.on());
    const s = SAD.shop ? SAD.shop() : {};
    const staff = SAD.db.staff || [];
    const person = (name, role, extra) => `<div class="mini"><div class="loghead"><b>${esc(name || '-')}</b>${role ? `<span class="chip">${esc(role)}</span>` : ''}</div>${extra ? `<p class="muted small">${esc(extra)}</p>` : ''}</div>`;

    root.innerHTML = `<h1>${T('Activity and users', 'النشاط والمستخدمين')}</h1>
      <section class="g2 tiles-uni">
        ${tile('#/audit', 'clock', num(aud.length), T('Events in the log', 'حدث في السجل'))}
        ${tile('#/audit', 'grid', num(Object.keys(by).length), T('Kinds of action', 'أنواع النشاط'))}
        ${tile('#/activity', 'cloud', num(qn), T('Waiting to be sent', 'مستني يتبعت'))}
        ${tile('#/activity', 'shield', trOn ? T('On', 'شغال') : T('Off', 'مقفول'), T('Sending activity', 'إرسال النشاط'))}
      </section>
      <section class="card"><h3>${T('What the app recorded on this phone', 'اللي التطبيق سجله على الموبايل ده')}</h3>
        ${top.length ? `<div class="tablewrap"><table><tbody>${top.map((k) => `<tr><td>${esc(label({ action: k }))}</td><td><b>${num(by[k])}</b></td></tr>`).join('')}</tbody></table></div>` : `<p class="muted small">${T('Nothing recorded yet.', 'مفيش حاجة متسجلة لسه.')}</p>`}
        ${aud.length ? `<p class="muted small">${T('Latest', 'آخر')}: ${aud.slice(0, 5).map((a) => esc(label(a)) + ' · ' + esc(SAD.fmtDate(a.ts))).join(' · ')}</p>` : ''}
        <a class="btn sm" href="${SAD.routes.href('audit')}">${T('Open the full log', 'افتح السجل كله')}</a></section>
      <section class="card"><h3>${T('What is sent, and what is never sent', 'اللي بيتبعت واللي عمره ما بيتبعت')}</h3>
        <ul class="plain">
          <li>${T('Sent: that the app was opened, which screen was opened, which named action ran, and which error was hit. Fixed names and numbers only.', 'بيتبعت: إن التطبيق اتفتح، وأنهي شاشة اتفتحت، وأنهي أمر بالاسم اشتغل، وأنهي خطأ حصل. أسماء وأرقام ثابتة بس.')}</li>
          <li>${T('Never sent: names, plates, VIN, phone numbers, or anything a person types.', 'عمره ما بيتبعت: أسماء ولا لوحات ولا شاسيه ولا أرقام تليفونات ولا أي حاجة حد بيكتبها.')}</li>
          <li>${trOn ? T('Sending is on: it goes in one batch when the phone is online.', 'الإرسال شغال: بيتبعت دفعة واحدة لما الموبايل يكون فيه نت.') : T('Sending is off on this phone, so the events stay in the log here and nothing goes out.', 'الإرسال مقفول على الموبايل ده، فالحدث بيفضل في السجل هنا ومفيش حاجة بتخرج.')}</li>
        </ul>
        <p class="muted small">${T('The panel that shows every phone and every account lives on the server, not in the app. This screen is what this phone holds.', 'اللوحة اللي بتوري كل موبايل وكل حساب مكانها على السيرفر، مش في التطبيق. الشاشة دي اللي الموبايل ده شايله.')}</p></section>
      <section class="card"><h3>${T('Who uses this phone', 'مين بيستخدم الموبايل ده')}</h3>
        ${person(s.tech || s.technician, T('Technician', 'الفني'), s.name || s.workshop)}
        ${staff.length ? staff.map((x) => person(x.name, x.role, x.phone)).join('') : `<p class="muted small">${T('No staff added yet.', 'مفيش موظفين متسجلين لسه.')}</p>`}
        <p class="muted small">${T('There is no server account per person: what guards the app on this phone is the app lock (fingerprint or PIN) and the activation code.', 'مفيش حساب على سيرفر لكل واحد: اللي بيحرس التطبيق على الموبايل ده هو قفل التطبيق (بصمة أو PIN) وكود التفعيل.')}</p>
        <div class="row wrap"><a class="btn sm" href="${SAD.routes.href('lock')}">${T('App lock', 'قفل التطبيق')}</a><a class="btn sm" href="${SAD.routes.href('staff')}">${T('Staff', 'الموظفين')}</a></div></section>`;
  };

  /* ---------------- قفل التطبيق ---------------- */
  V.lock = function (root) {
    const lg = SAD.lockgate;
    root.innerHTML = `<h1>${T('App lock', 'قفل التطبيق')}</h1>
      <p class="muted small">${T('The fingerprint or the face opens the app, and the four digits you choose are the way in when the phone has neither.', 'البصمة أو الوش بيفتحوا التطبيق، والأربع أرقام اللي بتختارهم هما الطريق لما الموبايل ميكونش فيه ولا واحد منهم.')}</p>
      ${lg && lg.card ? lg.card() : `<section class="card bad"><p>${T('The lock is not loaded on this build.', 'القفل مش محمّل في النسخة دي.')}</p></section>`}
      <section class="card"><h3>${T('What it does, and what it does not do', 'بيعمل إيه، ومش بيعمل إيه')}</h3>
        <ul class="plain">
          <li>${T('It locks using the app on this phone: after five minutes away it asks again.', 'بيقفل استخدام التطبيق على الموبايل ده: بعد خمس دقايق بره التطبيق بيسأل تاني.')}</li>
          <li>${T('It does not encrypt the data. Whoever can read the app files can read the data.', 'مش بيمشّف البيانات. اللي يقدر يقرا ملفات التطبيق يقدر يقرا البيانات.')}</li>
          <li>${T('The phone accepts any fingerprint or face enrolled in its own settings, so this proves the phone was unlocked, not which person unlocked it.', 'الموبايل بيقبل أي بصمة أو وش متسجلين في إعداداته، فهو بيثبت إن الموبايل اتفتح، مش مين اللي فتحه.')}</li>
        </ul></section>`;
    if (lg && lg.bind) lg.bind(root);
  };

  SAD.addTile('carlog', 'folder', 'Car log', 'سجل العربية', 'Every visit as a tile', 'كل زيارة بلاطة', 8);
  SAD.addTile('custcard', 'clipboard', 'Customer card', 'كارت العميل', 'A card for the owner on WhatsApp', 'كارت لصاحب العربية على واتساب', 9);
  SAD.addTile('mycodes', 'cpu', 'Your own codes', 'أكوادك المضافة', 'Codes you wrote yourself', 'أكواد كتبتها بنفسك', 10);
  SAD.addTile('activity', 'clock', 'Activity and users', 'النشاط والمستخدمين', 'What the app recorded, and who uses it', 'اللي التطبيق سجله ومين بيستخدمه', 11);
  SAD.addTile('lock', 'shield', 'App lock', 'قفل التطبيق', 'Fingerprint, face, or a PIN', 'بصمة أو وش أو PIN', 12);
})();
