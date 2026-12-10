/* Early warning: the app reads what is already on this phone about every car, and puts the cars
   worth a phone call at the top. Every line is a fact from the record: a code that came back, a
   date that came near, a part that has been in the car a long time, an item that is close to its
   interval. It is not a prediction and it does not say a car will break. A car with nothing in its
   record says nothing here. */
(function () {
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc, V = SAD.views;
  const num = (n) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(n) : String(n));
  const DAY = 86400000;
  const day = (ts) => { try { const r = SAD.fmtReportDate ? SAD.fmtReportDate(ts) : null; return r && r.day ? r.day : SAD.fmtDate(ts); } catch (e) { return SAD.fmtDate(ts); } };
  const itemName = (k) => { const it = (SAD.maintItems || []).find((x) => x[0] === k); return it ? T(it[1], it[2]) : k; };
  const arDays = (n) => (SAD.arCount ? SAD.arCount(n, { one: 'يوم', two: 'يومين', few: 'أيام', many: 'يوم' }) : String(n));
  const itemEvery = (k) => { const it = (SAD.maintItems || []).find((x) => x[0] === k); return it ? +it[3] || 0 : 0; };

  /* every reason this car has to be called, or an empty list */
  function reasonsFor(v) {
    const out = [];
    const scans = (SAD.scansOf ? SAD.scansOf(v.id) : []) || [];
    const logs = (SAD.db.logs || []).filter((l) => l.vehicleId === v.id);
    const reps = (SAD.db.repairs || []).filter((r) => r.vehicleId === v.id);
    const now = Date.now();

    /* 1. a code that keeps coming back */
    const seen = Object.create(null);
    const note = (code, ts) => { if (!code) return; const h = (seen[code] = seen[code] || { n: 0, last: 0 }); h.n++; h.last = Math.max(h.last, ts); };
    scans.forEach((s) => (s.dtcs || []).forEach((d) => note(d.code, s.ts)));
    logs.forEach((l) => (l.codes || []).forEach((c) => note(c, l.ts)));
    Object.keys(seen).filter((c) => seen[c].n >= 3).sort((a, b) => seen[b].n - seen[a].n).slice(0, 3).forEach((c) => {
      out.push({ sev: 'bad', text: 'Code ' + c + ' came back ' + seen[c].n + ' times, last on ' + day(seen[c].last),
        ar: 'الكود \u2066' + c + '\u2069 رجع ' + num(seen[c].n) + ' مرات، وآخر مرة ' + day(seen[c].last) });
    });

    /* 2. a paper that came near its date */
    ((SAD.carnet && SAD.carnet.due) ? SAD.carnet.due() : []).filter((d) => d.vid === v.id).slice(0, 3).forEach((d) => {
      out.push({ sev: d.n < 0 ? 'bad' : 'warn', text: d.name + ': ' + (d.n < 0 ? Math.abs(d.n) + ' days late' : d.n + ' days left'),
        ar: d.name + ': ' + (d.n < 0 ? 'فات ' + arDays(Math.abs(d.n)) : 'باقي ' + arDays(d.n)) });
    });

    /* 3. an item close to its interval, on the owner's own interval or the common one */
    const m = (SAD.db.maint && SAD.db.maint[v.id]) || {};
    const iv = (SAD.db.maintIv && SAD.db.maintIv[v.id]) || {};
    const odo = +v.odo || 0;
    if (odo) Object.keys(m).forEach((k) => {
      const last = +m[k] || 0; if (!last) return;
      const every = +iv[k] || itemEvery(k); if (!every) return;
      const left = every - (odo - last);
      if (left <= 1500) out.push({ sev: left <= 0 ? 'bad' : 'warn', text: itemName(k) + ': ' + (left <= 0 ? 'due now' : left + ' km left'),
        ar: itemName(k) + ': ' + (left <= 0 ? 'مستحق دلوقتي' : 'فاضل ' + num(left) + ' كم') });
    });

    /* 4. a part that has been in the car a year or more */
    reps.filter((r) => r.part && (now - r.ts) > 365 * DAY).sort((a, b) => a.ts - b.ts).slice(0, 2).forEach((r) => {
      const mo = Math.floor((now - r.ts) / (30 * DAY));
      out.push({ sev: 'warn', text: '«' + r.part + '» was fitted ' + mo + ' months ago', ar: '«' + r.part + '» بقالها ' + num(mo) + ' شهر راكبة' });
    });

    /* 5. a car that was in the workshop and has not been back for a long time */
    const lastSeen = logs.concat(scans).concat(reps).reduce((a, x) => Math.max(a, +x.ts || 0), 0);
    if (lastSeen && (now - lastSeen) > 240 * DAY) {
      const mo = Math.floor((now - lastSeen) / (30 * DAY));
      out.push({ sev: 'warn', text: 'Nothing recorded on this car for ' + mo + ' months', ar: 'مفيش حاجة متسجلة على العربية دي بقالها ' + num(mo) + ' شهر' });
    }
    return out;
  }

  V.warn = function (root) {
    const cars = (SAD.db.vehicles || []).slice();
    const rows = cars.map((v) => ({ v, why: reasonsFor(v) })).filter((r) => r.why.length);
    rows.sort((a, b) => (b.why.filter((w) => w.sev === 'bad').length - a.why.filter((w) => w.sev === 'bad').length) || (b.why.length - a.why.length));

    const line = (w) => `<div class="wl ${w.sev}"><span class="dot ${w.sev}"></span><span>${esc(SAD.lang === 'ar' ? w.ar : w.text)}</span></div>`;
    const card = (r) => `<section class="card warncard">
      <div class="row between wrap"><div><h2>${esc(SAD.vehicleLabel(r.v))}</h2>
        <p class="muted small">${[r.v.plate, r.v.owner, r.v.odo ? num(r.v.odo) + ' ' + T('km', 'كم') : ''].filter(Boolean).map(esc).join(' · ') || T('No plate, owner or odometer recorded', 'مفيش لوحة ولا مالك ولا عداد متسجلين')}</p></div>
        <a class="btn sm" href="${SAD.routes.href('carlog')}">${T('Open the car log', 'افتح سجل العربية')}</a></div>
      ${r.why.map(line).join('')}
    </section>`;

    root.innerHTML = `<h1>${T('Early warning', 'إنذار مبكر')}</h1>
      <p class="muted small">${T('The app reads what is already on this phone for every car and puts the ones worth a call at the top. Every line is something in the record, not a guess about the future.', 'التطبيق بيقرا اللي متسجل على الموبايل ده لكل عربية، وبيحط اللي يستاهل مكالمة فوق. كل سطر حاجة في السجل، مش تخمين عن المستقبل.')}</p>
      ${rows.length ? rows.map(card).join('') : `<section class="card empty"><h3>${T('Nothing needs a call today', 'مفيش حاجة مستاهلة مكالمة النهاردة')}</h3>
        <p>${T('No code came back three times, no paper is near its date, and no item is close to its interval on the cars on this phone. When one of those happens it shows up here by itself.', 'مفيش كود رجع ٣ مرات، ولا ورقة قرب ميعادها، ولا بند قرب من مسافته على العربيات اللي على الموبايل ده. أول ما يحصل حاجة من دول هتظهر هنا لوحدها.')}</p></section>`}
      <section class="card"><h3>${T('What this is not', 'اللي ده مش هو')}</h3>
        <p class="muted small">${T('It is not a prediction and it does not know anything the phone does not hold. A car with an empty record says nothing here, and a quiet car is not a promise that nothing is wrong.', 'ده مش تنبؤ، ومش عارف حاجة مش على الموبايل. العربية اللي سجلها فاضي مابتقولش حاجة هنا، والعربية الهامية مش وعد إن مفيهاش حاجة.')}</p>
        <p class="muted small">${T('Nothing leaves the phone: the app does not send a reminder to anyone. You call or write yourself.', 'مفيش حاجة بتخرج من الموبايل: التطبيق مابيبعتش تنبيه لحد. انت بتتصل أو بتكتب بنفسك.')}</p>
      </section>`;
  };
})();
