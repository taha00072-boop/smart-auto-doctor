/* Saved dashboards: pick readings once, reopen them, and take the numbers out as CSV. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  if (!SAD.db.dash) SAD.db.dash = [];
  const MAXP = 8;
  const cap = () => (SAD._dashRec = SAD._dashRec || { id: null, rows: [] });
  const fmt = (v) => (v == null ? '' : String(Number(v.toFixed ? v.toFixed(2) : v)));

  function csv(rows, pids) {
    const head = ['time'].concat(pids.map((id) => { const p = SAD.pidById(id); return (p ? p.name : id) + (p && p.unit ? ' (' + p.unit + ')' : ''); }));
    const body = rows.map((r) => [new Date(r.t).toISOString()].concat(pids.map((id) => fmt(r.v[id]))));
    return [head].concat(body).map((r) => r.map((c) => (/[",\n]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c)).join(',')).join('\n');
  }
  function share(name, text) {
    const file = new File([text], name, { type: 'text/csv' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).catch(() => {});
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    SAD.toast(T('The file went to your downloads.', 'الملف نزل في التنزيلات.'), 'good');
  }

  V.dash = function (root, id) {
    const list = SAD.db.dash || [];
    const one = id ? list.find((d) => d.id === id) : null;
    if (!one) {
      root.innerHTML = `<h1>${T('Dashboards', 'الداشبورد')}</h1>
      <section class="card"><p>${T('Pick the readings you watch, save them as a dashboard, and open it with one tap next time. The readings come from the adapter live, and the CSV carries what the screen saw.', 'اختار القراءات اللي بتتابعها، احفظها كداشبورد، وافتحها بضغطة بعد كده. القراءات بتيجي من الوصلة مباشرة، والـCSV فيه اللي الشاشة شافته.')}</p>
        <label>${T('Name', 'الاسم')}<input id="dname" maxlength="24" placeholder="${T('Engine warm-up', 'تسخين المحرك')}"></label>
        <h4>${T('The readings', 'القراءات')} (${T('up to 8', 'لحد ٨')})</h4>
        <div class="chips" id="dpick">${SAD.PIDS.map((p) => `<label class="chip pick"><input type="checkbox" data-dp="${p.id}" ${SAD.CORE_PIDS.indexOf(p.id) >= 0 ? 'checked' : ''}> ${esc(SAD.L(p))}</label>`).join('')}</div>
        <div class="row wrap noprint"><button class="btn primary" id="dsave">${T('Save the dashboard', 'احفظ الداشبورد')}</button></div></section>
      <section class="card"><h4>${T('Saved', 'المحفوظة')}</h4>
        ${list.length ? list.map((d) => `<div class="acard"><div class="ac-head"><a href="#/dash/${d.id}" style="text-decoration:none"><b>${esc(d.name)}</b></a><span class="chip">${T(d.pids.length === 1 ? '1 reading' : d.pids.length + ' readings', SAD.arCount(d.pids.length, {one:'قراءة واحدة',two:'قراءتين',few:'قراءات',many:'قراءة'}))}</span></div><div class="row wrap noprint"><button class="btn sm" data-ddel="${d.id}">${T('Delete', 'امسح')}</button></div></div>`).join('') : `<p class="muted small">${T('None saved yet.', 'مفيش محفوظ لسه.')}</p>`}</section>`;
      $('#dsave', root).addEventListener('click', () => {
        const name = ($('#dname', root).value || '').trim() || T('Dashboard', 'داشبورد');
        const pids = SAD.$$('#dpick input', root).filter((i) => i.checked).map((i) => i.dataset.dp).slice(0, MAXP);
        if (!pids.length) { SAD.toast(T('Pick at least one reading.', 'اختار قراءة واحدة على الأقل.'), 'warn'); return; }
        const d = { id: SAD.uid(), name, pids };
        SAD.db.dash.push(d); SAD.save(); if (SAD.nav) SAD.nav('#/dash/' + d.id); else location.hash = '#/dash/' + d.id;
      });
      SAD.$$('[data-ddel]', root).forEach((b) => b.addEventListener('click', () => { SAD.db.dash = SAD.db.dash.filter((x) => x.id !== b.dataset.ddel); SAD.save(); SAD.render(); }));
      return;
    }
    const pids = one.pids.filter((p) => SAD.pidById(p));
    pids.forEach((p) => SAD.live.extra.add(p));
    if (cap().id !== one.id) { cap().id = one.id; cap().rows = []; }
    const rec = cap();
    root.innerHTML = `<div class="row between wrap"><h1>${esc(one.name)}</h1><span class="chip">${T(pids.length === 1 ? '1 reading' : pids.length + ' readings', SAD.arCount(pids.length, {one:'قراءة واحدة',two:'قراءتين',few:'قراءات',many:'قراءة'}))}</span></div>
    ${SAD.session ? '' : `<section class="card"><p class="muted">${T('Connect the adapter and the gauges move.', 'وصّل الوصلة والعدادات هتتحرك.')}</p></section>`}
    <section class="gauges" id="dgauges">${pids.map((p) => SAD.ui.gaugeHTML(p)).join('')}</section>
    <section class="card"><div class="row between wrap"><h4>${T('The numbers so far', 'الأرقام لحد دلوقتي')}</h4><span class="chip" id="dcount">${rec.rows.length}</span></div>
      <div class="row wrap noprint"><button class="btn" id="dcsv">${T('Share the CSV', 'شارك CSV')}</button><button class="btn" id="dclear">${T('Clear', 'فضّي')}</button></div>
      <p class="muted small">${T('A row is written every second while the dashboard is open, with the time of each row. Nothing leaves the phone unless you share the file.', 'بيتسجل صف كل ثانية والداشبورد مفتوح، ومعاه وقت كل صف. مفيش حاجة بتخرج من الموبايل غير لما إنت تشارك الملف.')}</p></section>`;
    const draw = () => {
      pids.forEach((p) => { const el = SAD.$$('.gauge', root).find((g) => g.dataset.pid === p); if (el) SAD.ui.gaugeUpdate(el, p, SAD.live.last[p]); });
      const c = $('#dcount', root); if (c) c.textContent = rec.rows.length;
      const t = Date.now();
      if (!rec.last || t - rec.last >= 1000) {
        rec.last = t;
        const v = {}; pids.forEach((p) => { if (SAD.live.last[p] != null) v[p] = SAD.live.last[p]; });
        if (Object.keys(v).length) { rec.rows.push({ t, v }); if (rec.rows.length > 1800) rec.rows.shift(); }
      }
    };
    draw(); SAD.views._tick = draw;
    $('#dcsv', root).addEventListener('click', () => {
      if (!rec.rows.length) { SAD.toast(T('No numbers yet. Leave it open a few seconds.', 'مفيش أرقام لسه. سيبها مفتوحة كام ثانية.'), 'warn'); return; }
      share('dash-' + one.name.replace(/[^\w\u0600-\u06FF-]+/g, '-') + '-' + new Date().toISOString().slice(0, 10) + '.csv', csv(rec.rows, pids));
    });
    $('#dclear', root).addEventListener('click', () => { rec.rows = []; draw(); });
  };
  SAD.addTile('dash', 'grid', 'Dashboards', 'الداشبورد', 'Saved layouts and CSV', 'تصميمات محفوظة وCSV', 14);
})();
