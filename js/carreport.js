/* The car's report: the car's own data, the notebook dates, the service log and the fuel log,
   on one sheet that prints or leaves as a file. No prices anywhere on it: the fuel log shows
   litres and the consumption, never what it cost. Built on this phone, from what the owner
   recorded himself, with no server and no network. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const vid = () => (SAD.vehicle() ? SAD.vehicle().id : null);
  const DOCS = [['licence', 'Licence', 'الترخيص'], ['insurance', 'Insurance', 'التأمين'], ['inspection', 'Inspection', 'الفحص']];
  const ITEMS = [
    ['oil', 'Engine oil and filter', 'زيت المحرك والفلتر', 10000], ['air', 'Air filter', 'فلتر الهواء', 20000],
    ['plugs', 'Spark plugs', 'البوجيهات', 40000], ['fuel', 'Fuel filter', 'فلتر البنزين', 40000],
    ['cabin', 'Cabin (AC) filter', 'فلتر التكييف', 20000], ['brake', 'Brake fluid', 'زيت الفرامل', 40000],
    ['coolant', 'Coolant', 'مياه التبريد', 60000], ['trans', 'Gearbox oil', 'زيت الفتيس', 60000],
    ['belt', 'Drive belt', 'سير المجموعة', 60000], ['tyres', 'Tyres (inspect)', 'الكاوتش (فحص)', 10000]
  ];
  const dayStr = (s) => { if (!s) return ''; try { const d = new Date(s); return d.toLocaleDateString(SAD.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return s; } };
  /* one numeral system on the sheet: Arabic-Indic with the Arabic decimal separator and the Arabic
     thousands mark when the app speaks Arabic, Latin when it does not. Only a genuinely Latin token,
     like a model name, keeps Latin digits. */
  const loc = (v, d = 0) => {
    const num = Number(v);
    if (v == null || v === '' || isNaN(num)) return '';
    const s = num.toFixed(d);
    const parts = s.split('.');
    const grouped = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    if (SAD.lang !== 'ar') return s;
    const ar = (x) => (SAD.arNum ? SAD.arNum(x) : x);
    return ar(grouped) + (parts[1] ? '٫' + ar(parts[1]) : '');
  };
  const KM = () => T('km', 'كم');
  const n = (x, d) => loc(x, d);

  function build(v) {
    const set = SAD.db.settings || {};
    const car = SAD.db.carnet && SAD.db.carnet[v.id] ? SAD.db.carnet[v.id] : { docs: {} };
    const maint = (SAD.db.maint && SAD.db.maint[v.id]) || {};
    const iv = (SAD.db.maintIv && SAD.db.maintIv[v.id]) || {};
    const odo = Number(v.odo) || 0;
    const fills = (SAD.db.fills || []).filter((f) => f.vehicleId === v.id).sort((a, b) => (+a.odo || 0) - (+b.odo || 0));
    let cons = null;
    const fulls = fills.filter((f) => f.full);
    if (fulls.length >= 2) {
      const a = fulls[0], b = fulls[fulls.length - 1];
      const lit = fills.filter((f) => +f.odo > +a.odo && +f.odo <= +b.odo).reduce((s, f) => s + (+f.liters || 0), 0);
      const km = (+b.odo) - (+a.odo);
      if (km > 0 && lit > 0) cons = (lit / km) * 100;
    }
    /* nothing that did not happen: a paper with no date on file is not a row, and a table with no
       rows is not a table. No dashes stand in for a value nobody recorded. */
    const docRows = DOCS.map(([k, en, ar]) => {
      const d = (car.docs && car.docs[k]) || {};
      return d.date ? `<tr><td>${T(en, ar)}</td><td>${esc(dayStr(d.date))}</td></tr>` : '';
    }).filter(Boolean).join('');
    const anyMaint = ITEMS.some(([k]) => maint[k] != null && maint[k] !== '');
    const maintRows = ITEMS.map(([k, en, ar, def]) => {
      const every = Number(iv[k]) || def; const last = maint[k];
      const next = last != null && last !== '' ? Number(last) + every : null;
      const state = next == null ? T('no record', 'مفيش سجل') : odo >= next ? T('due', 'مستحق') : T('left ' + n(next - odo) + ' km', 'باقي ' + n(next - odo) + ' كم');
      return `<tr><td>${T(en, ar)}</td><td>${loc(every)} ${KM()}</td><td>${last != null && last !== '' ? loc(last) + ' ' + KM() : ''}</td><td>${next != null ? loc(next) + ' ' + KM() : ''}</td><td>${esc(state)}</td></tr>`;
    }).join('');
    const fuelRows = fills.length ? fills.map((f) => `<tr><td>${f.ts ? esc(dayStr(new Date(f.ts).toISOString().slice(0, 10))) : ''}</td><td>${loc(f.odo)}</td><td>${loc(f.liters, 2)}</td><td>${f.full ? T('full', 'كامل') : T('partial', 'جزئي')}</td></tr>`).join('') : '';
    return `<h1>${T('Car report', 'تقرير العربية')}</h1>
      <p>${esc(SAD.fmtDate ? SAD.fmtDate(Date.now()) : new Date().toLocaleString())}</p>
      <p><b><bdi>${esc(SAD.vehicleLabel(v))}</bdi></b>${v.plate ? ' · <bdi>' + esc(v.plate) + '</bdi>' : ''}</p>
      <h2>${T('The car', 'بيانات العربية')}</h2>
      <dl class="kv">${[
        [T('Make and model', 'الماركة والموديل'), esc([v.make, v.model].filter(Boolean).join(' '))],
        [T('Year', 'السنة'), esc(v.year || car.year || '')],
        [T('Engine', 'المحرك'), v.engine ? '<bdi>' + esc(v.engine) + '</bdi>' : ''],
        [T('Transmission', 'الفتيس'), v.trans ? '<bdi>' + esc(v.trans) + '</bdi>' : ''],
        ['VIN', (v.vin || car.vin) ? '<bdi>' + esc(v.vin || car.vin) + '</bdi>' : ''],
        [T('Odometer', 'العداد'), odo ? loc(odo) + ' ' + KM() : '']
      ].filter((r) => r[1]).map((r) => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>
      ${docRows ? `<h2>${T('The notebook', 'دفتر العربية')}</h2>
      <table class="rtab"><colgroup><col style="width:62%"><col style="width:38%"></colgroup><thead><tr><th>${T('Paper', 'الورقة')}</th><th>${T('Date', 'التاريخ')}</th></tr></thead><tbody>${docRows}</tbody></table>` : ''}
      <h2>${T('Service log', 'سجل الصيانة')}</h2>
      ${anyMaint ? `<div class="tablewrap"><table class="rtab"><colgroup><col style="width:30%"><col style="width:14%"><col style="width:18%"><col style="width:18%"><col style="width:20%"></colgroup><thead><tr><th>${T('Item', 'البند')}</th><th>${T('Every', 'كل')}</th><th>${T('Last done at', 'اتعمل عند')}</th><th>${T('Next at', 'الجاي عند')}</th><th>${T('State', 'الحالة')}</th></tr></thead><tbody>${maintRows}</tbody></table></div>`
        : `<p class="muted">${T('No service is recorded for this car yet.', 'مفيش صيانة متسجلة للعربية دي لسه.')}</p>`}
      <h2>${T('Fuel log', 'سجل الوقود')}</h2>
      ${cons != null ? `<p><b>${T('Actual consumption', 'الاستهلاك الفعلي')}: ${loc(cons, 1)} ${T('litres per 100 km', 'لتر لكل ١٠٠ كم')}</b> <small class="muted">${T('(measured from your fill-ups, not an estimate)', '(محسوب من تفويلاتك، مش تقدير)')}</small></p>` : `<p class="muted small">${T('Add two full-tank fill-ups to compute the actual consumption.', 'أضف تعبئتين بخزان ممتلئ لحساب الاستهلاك الفعلي.')}</p>`}
      ${fuelRows ? `<div class="tablewrap"><table class="rtab"><colgroup><col style="width:28%"><col style="width:24%"><col style="width:24%"><col style="width:24%"></colgroup><thead><tr><th>${T('Date', 'التاريخ')}</th><th>${T('Odometer km', 'العداد كم')}</th><th>${T('Litres', 'لترات')}</th><th>${T('Tank', 'الخزان')}</th></tr></thead><tbody>${fuelRows}</tbody></table></div>` : `<p class="muted">${T('No fill-ups recorded.', 'مفيش تعبئات مسجلة.')}</p>`}
      ${SAD.sign ? SAD.sign.reportHTML(v.id, 'carreport', { cust: false }) : ''}
      <p class="muted small">${T('Everything here was written down by the owner of the car on this phone. This sheet is not an inspection and it is not a valuation, and it holds no prices.', 'كل اللي هنا كتبه صاحب العربية على التليفون ده. الورقة دي مش فحص ومش تقييم، ومفيها أي أسعار.')}</p>
      <p class="muted small rep-shop">${SAD.shopAvatar ? SAD.shopAvatar('rep-av') : ''}<span>${esc(set.workshop || '')}${set.phone ? ' · ' + esc(set.phone) : ''}${set.address ? '<br>' + esc(set.address) : ''}</span></p>`;
  }

  V.carreport = function (root) {
    const v = SAD.vehicle();
    if (!v) { root.innerHTML = `<h1>${T('Car report', 'تقرير العربية')}</h1><div class="card empty"><p>${T('Pick a car first.', 'اختار عربية الأول.')}</p><a class="btn primary" href="#/records">${T('Go to the cars', 'روح للعربيات')}</a></div>`; return; }
    root.innerHTML = `<div class="noprint row wrap" style="margin-bottom:8px"><button class="btn primary" id="cr-print">${T('Print or save as PDF', 'اطبع أو احفظ PDF')}</button>
      <button class="btn" id="cr-wa">${T('Send the file on WhatsApp', 'ابعت الملف على واتساب')}</button></div>
      <p class="noprint muted small" style="margin:0 0 8px">${T('The second button sends the sheet as a web page file, not a PDF: it opens on the phone and prints exactly like this sheet. For a PDF, use Print or save as PDF.', 'الزرار التاني بيبعت الورقة كملف صفحة ويب، مش PDF: بيتفتح على الموبايل وبيتطبع زي الورقة دي بالظبط. لو عايز PDF استخدم «اطبع أو احفظ PDF».')}</p>
      <article class="report card" id="cr-body">${build(v)}</article>
      <p class="noprint muted small" id="cr-msg"></p>`;
    /* the sheet is printed through the print root, like every other sheet: only it reaches the
       paper, and the screen behind it, with its buttons, never does */
    $('#cr-print', root).addEventListener('click', () => {
      const b = $('#cr-body', root);
      if (b) SAD.printSheet(b.cloneNode(true));
    });
    $('#cr-wa', root).addEventListener('click', async () => {
      const msg = $('#cr-msg', root);
      const body = build(v);
      const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(T('Car report', 'تقرير العربية'))}</title><style>body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;max-width:760px;margin:24px auto;padding:0 14px;color:#111;line-height:1.7}h1{font-size:22px}h2{font-size:16px;margin-top:22px;border-bottom:1px solid #ddd;padding-bottom:4px}table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #ddd;padding:6px;font-size:13px;text-align:right}dl.kv{display:grid;grid-template-columns:38% 1fr;gap:4px 8px;font-size:13px}dt{color:#555}.muted{color:#555}</style></head><body>${body}</body></html>`;
      const name = 'car-report-' + new Date().toISOString().slice(0, 10) + '.html';
      try {
        const file = new File([html], name, { type: 'text/html' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: T('Car report', 'تقرير العربية') });
          if (msg) msg.textContent = T('The page file went to the share sheet: choose WhatsApp.', 'ملف الصفحة راح لقائمة المشاركة: اختار واتساب.');
          return;
        }
      } catch (e) { /* the share sheet was closed or refused: fall through to the file and WhatsApp */ }
      try {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
        a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        if (msg) msg.textContent = T('The file is in your downloads. Attach it in WhatsApp from there.', 'الملف نزل في التنزيلات. ارفقه في واتساب من هناك.');
      } catch (e) {
        if (msg) msg.textContent = T('This phone could not make the file. Use Print instead.', 'التليفون ده مش قادر يعمل الملف. استخدم الطباعة.');
      }
    });
  };

  SAD.addTile('carreport', 'printer', 'Car report', 'تقرير العربية', 'One sheet: car, papers, service, fuel', 'ورقة واحدة: العربية والأوراق والصيانة والوقود', 12);
})();
