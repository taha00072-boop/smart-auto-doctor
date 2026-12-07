/* Fault codes: one card per code, in plain Arabic, with the likely causes and how to
   check each one before buying any part. Everything comes from the code library that
   ships with the app; the only thing that leaves the phone is a web search you tap. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;

  const STATUS = { stored: ['stored', 'مخزّن'], pending: ['pending', 'معلّق'], permanent: ['permanent', 'دائم'] };
  const stName = (s) => T(STATUS[s] ? STATUS[s][0] : s, STATUS[s] ? STATUS[s][1] : s);

  function causesOf(info) {
    const list = (info.causes || []).map(([id, w]) => ({ id, w, c: SAD.CAUSES[id] })).filter((x) => x.c);
    list.sort((a, b) => b.w - a.w);
    return list.slice(0, 4);
  }

  function searchURL(code, v) {
    const car = v ? [v.make, v.model, v.year].filter(Boolean).join(' ') : '';
    return 'https://www.google.com/search?q=' + encodeURIComponent(code + ' ' + car).trim().replace(/\s+/g, '+');
  }

  V.discover = function (root) {
    if (!SAD.session) {
      root.innerHTML = `<h1>${T('Fault codes', 'أكواد الأعطال')}</h1>
      <section class="card"><p>${T('Connect the adapter and read the codes first, then every code gets its own card here.', 'وصّل الوصلة واقرأ الأكواد الأول، وبعدين كل كود بياخد كارت لوحده هنا.')}</p>
      <a class="btn primary" href="#/connect">${T('Connect', 'اتصل')}</a></section>`;
      return;
    }
    const v = SAD.vehicle(); const all = SAD.allDtcs();
    const crit = all.filter((d) => (SAD.dtcInfo(d.code) || {}).sev >= 3);
    const uniq = [];
    const seen = {};
    all.forEach((d) => { if (seen[d.code]) return; seen[d.code] = 1; uniq.push(d); });

    root.innerHTML = `<div class="row between wrap"><h1>${T('Fault codes', 'أكواد الأعطال')}</h1>${v ? `<span class="chip">${esc(SAD.vehicleLabel(v))}</span>` : ''}</div>
    ${all.length ? `<section class="card"><div class="stat-row">
        <div class="stat"><b>${all.length}</b><span>${T('codes', 'كود')}</span></div>
        <div class="stat ${crit.length ? 'bad' : 'good'}"><b>${crit.length}</b><span>${T('need attention first', 'محتاج انتباه أول')}</span></div>
        <div class="stat"><b>${uniq.length}</b><span>${T('different codes', 'كود مختلف')}</span></div></div>
      <p class="muted small">${T('A code names the system that complained, not the part that failed. Each card below gives the likely causes in order, and how to check each one before you buy anything.', 'الكود بيسمّي النظام اللي اشتكى، مش القطعة اللي باظت. كل كارت تحت بيدي الأسباب المحتملة بالترتيب، وإزاي تتأكد من كل سبب قبل ما تشتري أي حاجة.')}</p></section>`
      : `<section class="card"><p>${T('No codes are stored right now. If the engine light is on, run a full scan.', 'مفيش أكواد مخزّنة دلوقتي. لو لمبة المحرك شغالة، اعمل فحص شامل.')}</p><a class="btn primary" href="#/diagnose">${T('Diagnose', 'التشخيص')}</a></section>`}
    ${uniq.map((d) => {
      const i = SAD.dtcInfo(d.code) || { sev: 1, en: d.code, ar: d.code, desc: {}, causes: [] };
      const cs = causesOf(i);
      return `<section class="card dtc sv${i.sev}">
        <div class="ac-head"><span><b class="code" dir="ltr">${esc(d.code)}</b> <b>${esc(SAD.L(i))}</b></span>${SAD.sevBadge(i.sev)}</div>
        <p class="muted small" style="margin:.3rem 0 .6rem">${esc(SAD.L(i.desc) || '')} ${d.status ? `<span class="chip">${esc(stName(d.status))}</span>` : ''}</p>
        <h4>${T('Check this first', 'ابدأ بإيه')}</h4>
        ${cs.length ? cs.map((x, n) => `<div class="acard"><p style="margin:0 0 .2rem"><b>${n + 1}. ${esc(SAD.L(x.c))}</b></p>
          <p class="muted small" style="margin:0"><b>${T('How to check:', 'إزاي تتأكد:')}</b> ${esc(SAD.L(x.c.test))}</p>
          <p class="muted small" style="margin:.2rem 0 0"><b>${T('If it is the cause:', 'لو ده السبب:')}</b> ${esc(SAD.L(x.c.fix))}</p></div>`).join('')
          : `<p class="muted small">${T('The library has no causes for this code yet. Use the search below, or read the workshop manual.', 'المكتبة لسه مفيهاش أسباب للكود ده. استخدم البحث تحت، أو ارجع لكتيب الورشة.')}</p>`}
        <p class="muted small">${T('The order is by how often each cause produces this code. Start with the check that costs nothing before the one that costs a part.', 'الترتيب على حسب تكرار كل سبب للكود ده. ابدأ بالفحص اللي مش بيكلف حاجة قبل اللي بيحتاج قطعة.')}</p>
        <div class="row wrap noprint"><a class="btn sm" href="${searchURL(d.code, v)}" target="_blank" rel="noopener">${T('Search this code online', 'دوّر على الكود على النت')}</a></div>
        <p class="muted small">${T('The search opens the browser outside the app and sends the code and the car model only.', 'البحث بيفتح المتصفح بره التطبيق وبيبعت الكود وموديل العربية بس.')}</p>
      </section>`;
    }).join('')}
    <p class="muted small">${T('This is a starting point from the code library, not a diagnosis. Confirm with a test before replacing any part.', 'دي نقطة بداية من مكتبة الأكواد، مش تشخيص. أكّدها باختبار قبل ما تبدّل أي قطعة.')}</p>`;
  };

  if (SAD.addTile) SAD.addTile('discover', 'list', 'Fault codes', 'أكواد الأعطال', 'One card per code', 'كارت لكل كود', 3);
})();
