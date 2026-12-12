/* The customer card: a short text the workshop sends the car's owner on WhatsApp.
   Built on this phone from what the app actually recorded: the codes that were read,
   the likely cause the rules produced, the test that confirms it, what was done and what to watch.
   No server, no network call, no invented line: a field with nothing behind it says so in words,
   so the mechanic sees the gap in the preview instead of sending a card with a hole in it.
   Nothing leaves the phone until the person presses copy or share. */
(function () {
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc;
  const C = (SAD.custcard = {});

  const kv = (label, value) => label + ' ' + value;

  C.text = function (id) {
    const v = (SAD.db.vehicles || []).find((x) => x.id === id);
    if (!v) return '';
    const set = SAD.db.settings || {};
    const scans = SAD.scansOf ? SAD.scansOf(id) : [];
    const sc = scans.slice(-1)[0] || null;
    const logs = (SAD.db.logs || []).filter((l) => l.vehicleId === id).sort((a, b) => b.ts - a.ts);
    const last = logs[0] || null;
    const reps = (SAD.db.repairs || []).filter((r) => r.vehicleId === id).sort((a, b) => b.ts - a.ts);
    const out = [];

    out.push(T('A short report on your car.', 'تقرير سريع عن عربيتك.'));
    out.push(kv(T('Workshop:', 'الورشة:'), set.workshop || T('(the workshop name is not filled in Settings)', '(اسم الورشة مش متسجل في الإعدادات)')));
    out.push(kv(T('Phone:', 'التليفون:'), set.phone || T('(no phone number is filled in Settings)', '(مفيش رقم متسجل في الإعدادات)')));
    out.push('');
    const carBits = [SAD.vehicleLabel(v), v.plate ? T('plate', 'لوحة') + ' ' + v.plate : ''].filter(Boolean);
    out.push(kv(T('Car:', 'العربية:'), carBits.length ? carBits.join(' · ') : T('(no name or plate is recorded for this car on this phone)', '(مفيش اسم ولا لوحة متسجلين للعربية دي على الموبايل ده)')));
    out.push(kv(T('Date:', 'التاريخ:'), SAD.fmtDate(sc ? sc.ts : last ? last.ts : Date.now())));
    out.push('');

    const dtcs = (sc && sc.dtcs) || [];
    if (dtcs.length) {
      out.push(T('Codes read from the car:', 'الأكواد اللي اتقرت من العربية:'));
      dtcs.forEach((d) => out.push('· ' + d.code + ' — ' + SAD.L(SAD.dtcInfo(d.code))));
      const an = SAD.engine.analyze(sc);
      const c0 = an && an.causes && an.causes[0];
      out.push('');
      if (c0) {
        out.push(kv(T('Most likely cause:', 'الاحتمال الأكبر:'), SAD.L(c0.cause)));
        out.push(kv(T('How we confirm it:', 'بيتأكد إزاي:'), SAD.L(c0.cause.test)));
      } else {
        out.push(T('The codes are recorded, but nothing in them points to one cause yet. The next step is a live reading while the fault is happening.', 'الأكواد متسجلة، بس لسه مفيش حاجة فيها بتشاور على سبب واحد. الخطوة الجاية قراية حية والعربية بتعمل العرض.'));
      }
    } else if (sc) {
      out.push(T('No fault codes were reported by the modules the app could reach.', 'مفيش أكواد أعطال من الوحدات اللي التطبيق قدر يوصلها.'));
    } else {
      out.push(T('No scan is recorded on this phone yet.', 'مفيش فحص متسجل على الموبايل ده لسه.'));
    }

    const done = (last && last.work) || (reps[0] && reps[0].desc) || '';
    out.push('');
    out.push(kv(T('What was done:', 'اللي اتعمل:'), done || T('nothing is recorded yet.', 'مفيش حاجة متسجلة لسه.')));

    if (dtcs.length) {
      out.push(kv(T('What to watch:', 'اللي تراقبه:'), T('the same codes coming back. If one does, bring the car in before we replace the same part again.', 'نفس الأكواد لو رجعت. لو كود رجع، رجّع العربية قبل ما نبدّل نفس القطعة تاني.')));
    } else if (sc) {
      out.push(kv(T('What to watch:', 'اللي تراقبه:'), T('the dashboard lamp. If it comes on, ask for another scan.', 'لمبة الطابلوة. لو نورت، اطلب فحص تاني.')));
    }

    out.push('');
    out.push(T('Written on the workshop phone. This sheet was made from data stored on the phone, and nothing from it was uploaded.', 'مكتوب على موبايل الورشة. الورقة دي اتعملت من بيانات محفوظة على الموبايل، ومفيش حاجة منها اترفعت.'));
    return out.join('\n');
  };

  /* the card on paper: a sheet the customer can hold. Only what the app actually recorded prints:
     a section with nothing behind it is left out, not filled with a line saying it is missing. */
  C.print = function (id) {
    const v = (SAD.db.vehicles || []).find((x) => x.id === id);
    if (!v) return;
    /* one reading of the clock for the whole card: the sheet date and the customer's signature
       date can never disagree by a second */
    const now = Date.now();
    const set = SAD.db.settings || {};
    const scans = SAD.scansOf ? SAD.scansOf(id) : [];
    const sc = scans.slice(-1)[0] || null;
    const dtcs = (sc && sc.dtcs) || [];
    const logs = (SAD.db.logs || []).filter((l) => l.vehicleId === id).sort((a, b) => b.ts - a.ts);
    const reps = (SAD.db.repairs || []).filter((r) => r.vehicleId === id).sort((a, b) => b.ts - a.ts);
    const done = (logs[0] && logs[0].work) || (reps[0] && reps[0].desc) || '';
    const an = dtcs.length ? SAD.engine.analyze(sc) : null;
    const c0 = an && an.causes && an.causes[0];
    if (!dtcs.length && !done) {
      if (SAD.toast) SAD.toast(T('Nothing is recorded for this car yet, so there is nothing to print.', 'مفيش حاجة متسجلة للعربية دي لسه، فمفيش حاجة تتطبع.'), 'warn');
      return;
    }
    const row = (k, val) => `<tr><td><b>${esc(k)}</b></td><td>${val}</td></tr>`;
    const rows = [];
    if (dtcs.length) rows.push(row(T('Codes read from the car', 'الأكواد اللي اتقرت من العربية'),
      dtcs.map((d) => `<bdi dir="ltr">${esc(d.code)}</bdi> — ${esc(SAD.L(SAD.dtcInfo(d.code)))}`).join('<br>')));
    if (c0) {
      rows.push(row(T('Most likely cause', 'الاحتمال الأكبر'), esc(SAD.L(c0.cause))));
      rows.push(row(T('How we confirm it', 'بيتأكد إزاي'), esc(SAD.L(c0.cause.test))));
    }
    if (done) rows.push(row(T('What was done', 'اللي اتعمل'), esc(done)));
    if (dtcs.length) rows.push(row(T('What to watch', 'اللي تراقبه'), esc(T('the same codes coming back. If one does, bring the car in before we replace the same part again.', 'نفس الأكواد لو رجعت. لو كود رجع، رجّع العربية قبل ما نبدّل نفس القطعة تاني.'))));
    else if (sc) rows.push(row(T('What to watch', 'اللي تراقبه'), esc(T('the dashboard lamp. If it comes on, ask for another scan.', 'لمبة الطابلوة. لو نورت، اطلب فحص تاني.'))));
    const carBits = [SAD.vehicleLabel(v), v.plate ? T('plate', 'لوحة') + ' <bdi dir="ltr">' + esc(v.plate) + '</bdi>' : ''].filter(Boolean).join(' · ');
    const box = document.createElement('section');
    box.className = 'card report'; box.id = 'cc-sheet';
    box.innerHTML = `<h1>${T('A short report on your car', 'تقرير سريع عن عربيتك')}</h1>
      <p>${SAD.fmtDatePaper ? SAD.fmtDatePaper(now) : ''}</p>
      <p class="rep-shop">${SAD.shopAvatar ? SAD.shopAvatar('rep-av') : ''}<span><b>${T('Workshop', 'الورشة')}:</b> ${esc(set.workshop || '')}${set.phone ? ' · <bdi>' + esc(SAD.latinDigits(set.phone)) + '</bdi>' : ''}${set.address ? '<br>' + esc(set.address) : ''}</span></p>
      <p><b>${T('Car', 'العربية')}:</b> ${carBits}</p>
      <table class="rtab"><colgroup><col style="width:30%"><col style="width:70%"></colgroup><thead><tr><th>${T('Item', 'البيان')}</th><th>${T('Detail', 'التفصيل')}</th></tr></thead><tbody>${rows.join('')}</tbody></table>
      ${SAD.sign ? SAD.sign.reportHTML(id, 'custcard', { cust: true, custDate: SAD.fmtDate(now) }) : ''}
      <p class="muted small">${T('Written on the workshop phone from what the workshop recorded. This sheet was made from data stored on the phone, and nothing from it was uploaded.', 'مكتوب على موبايل الورشة من اللي الورشة سجلته. الورقة دي اتعملت من بيانات محفوظة على الموبايل، ومفيش حاجة منها اترفعت.')}</p>`;
    SAD.printSheet(box);
  };

  /* the preview first: the words on screen are the words that get sent */
  C.open = async function (id) {
    const txt = C.text(id);
    if (!txt) return;
    const html = `<p class="muted small">${T('This is exactly what will be sent. Nothing leaves this phone until you press copy or share.', 'ده بالظبط اللي هيتبعت. مفيش حاجة بتخرج من الموبايل غير لما تدوس انسخ أو شارك.')}</p>
      <p class="muted small">${T('The card', 'الكارت')}</p><pre class="cc-card" dir="auto">${esc(txt)}</pre>`;
    const act = await SAD.modal({
      title: T('Customer card', 'كارت العميل'),
      html,
      buttons: [
        { label: T('Close', 'إغلاق'), value: false },
        { label: T('Print', 'طباعة'), value: 'print' },
        { label: T('Copy', 'انسخ'), value: 'copy' },
        { label: T('Share on WhatsApp', 'شارك على واتساب'), value: 'share', primary: true }
      ]
    });
    const note = async (msg) => SAD.modal({ title: T('Done', 'تم'), html: `<p>${esc(msg)}</p>`, buttons: [{ label: T('OK', 'تمام'), value: true, primary: true }] });
    if (act === 'print') C.print(id);
    if (act === 'copy') {
      await SAD.copyText(txt);
      await note(T('The card is copied. Paste it in WhatsApp.', 'الكارت اتنسخ. الصقه في واتساب.'));
    }
    if (act === 'share') {
      try {
        if (navigator.share) { await navigator.share({ text: txt }); return; }
      } catch (e) { /* the share sheet was closed: fall through to copy */ }
      await SAD.copyText(txt);
      await note(T('This phone cannot open the share sheet, so the card is copied. Paste it in WhatsApp.', 'الموبايل ده مش بيفتح قائمة المشاركة، فالكارت اتنسخ. الصقه في واتساب.'));
    }
  };
})();
