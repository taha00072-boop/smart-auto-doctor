/* دفتر الفلوس: the workshop's money, from the jobs the owner already records. Nothing here is a
   price of the app's own and nothing is estimated: a number prints only when the record holds it.
   The day and the month each show what the work was worth, what was actually collected, and what
   the parts on that work cost him to buy. Money collected is only what he recorded receiving, so a
   job with no payment recorded reads as nothing received, and the screen says that in words. */
(function () {
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc, V = SAD.views;
  const shop = () => (SAD.db.shop = SAD.db.shop || { custs: [], jobs: [], parts: [] });
  const num = (n) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(n) : String(n));
  const grp = (n) => num(String(Math.round(Math.abs(+n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, SAD.lang === 'ar' ? '٬' : ','));
  const money = (n) => `<bdi>${(+n < 0 ? '-' : '') + grp(n)} ${esc(T('EGP', 'ج.م'))}</bdi>`;
  const day = (ts) => { try { const r = SAD.fmtReportDate ? SAD.fmtReportDate(ts) : null; return r && r.day ? r.day : SAD.fmtDate(ts); } catch (e) { return SAD.fmtDate(ts); } };

  const jobTotal = (j) => (+j.labour || 0) + (j.parts || []).reduce((a, p) => a + (+p.cost || 0) * (+p.qty || 1), 0);
  /* what the parts on the job cost him to buy: only lines that came from the parts book carry it */
  const jobBuy = (j) => (j.parts || []).reduce((a, p) => a + (p.bookCost == null ? 0 : (+p.bookCost || 0) * (+p.qty || 1)), 0);
  const buyUnknown = (j) => (j.parts || []).some((p) => p.bookCost == null && (+p.cost || 0) > 0);
  const pays = (j) => (Array.isArray(j.pays) ? j.pays : []);
  const got = (j) => pays(j).reduce((a, p) => a + (+p.amt || 0), 0);
  const left = (j) => Math.max(0, jobTotal(j) - got(j));

  const startOfDay = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const startOfMonth = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };

  function block(rows) {
    return `<div class="mb-nums">${rows.map(([k, v, note]) => `<div><small>${k}</small><b>${v}</b>${note ? `<small class="mb-note">${note}</small>` : ''}</div>`).join('')}</div>`;
  }

  V.money = function (root) {
    const s = shop();
    const jobs = (s.jobs || []).slice();
    const custs = s.custs || [];
    const custName = (id) => { const c = custs.find((x) => x.id === id); return c ? c.name : T('Customer deleted', 'عميل متمسوح'); };
    const t0 = startOfDay(), m0 = startOfMonth();

    const inDay = jobs.filter((j) => (+j.ts || 0) >= t0);
    const inMonth = jobs.filter((j) => (+j.ts || 0) >= m0);
    const sum = (list, f) => list.reduce((a, j) => a + f(j), 0);
    const anyUnknown = (list) => list.some(buyUnknown);

    const dayWork = sum(inDay, jobTotal), dayParts = sum(inDay, jobBuy);
    const monWork = sum(inMonth, jobTotal), monParts = sum(inMonth, jobBuy);
    const dayGot = jobs.reduce((a, j) => a + pays(j).filter((p) => (+p.ts || 0) >= t0).reduce((b, p) => b + (+p.amt || 0), 0), 0);
    const monGot = jobs.reduce((a, j) => a + pays(j).filter((p) => (+p.ts || 0) >= m0).reduce((b, p) => b + (+p.amt || 0), 0), 0);

    const owed = jobs.filter((j) => left(j) > 0.5).sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const owedTotal = owed.reduce((a, j) => a + left(j), 0);
    const noPayRecorded = owed.filter((j) => !pays(j).length).length;

    const row = (j) => {
      const since = Math.floor((Date.now() - (+j.ts || Date.now())) / 86400000);
      return `<div class="ws-job mb-owed" data-job="${esc(j.id)}">
        <div class="ws-h"><b>${esc(custName(j.custId))}</b>${j.no ? `<span class="chip"><bdi>${esc(j.no)}</bdi></span>` : ''}<span class="chip ${pays(j).length ? 'warn' : 'bad'}">${pays(j).length ? T('part paid', 'اتدفع منه') : T('no payment recorded', 'مفيش دفع متسجل')}</span></div>
        <p class="muted small">${esc(day(j.ts))} · ${esc(j.work || '-')}${since > 0 ? ' · ' + T('since ' + since + ' days', 'بقاله ' + num(since) + ' يوم') : ' · ' + T('today', 'النهاردة')}</p>
        ${block([[T('Job', 'الشغلانة'), money(jobTotal(j))], [T('Collected', 'اتحصل'), money(got(j))], [T('Still on him', 'عليه'), money(left(j))]])}
        <div class="row wrap noprint mb-pay"><label>${T('Record what he paid now', 'سجل اللي دفعه دلوقتي')}<input class="mb-amt" inputmode="decimal" placeholder="${grp(left(j))}" data-max="${left(j)}"></label>
          <button class="btn sm" data-pay="${esc(j.id)}">${T('Save the payment', 'احفظ الدفعة')}</button></div>
      </div>`;
    };

    root.innerHTML = `<h1>${T('The money book', 'دفتر الفلوس')}</h1>
      <p class="muted small">${T('Built from the jobs you already record: what the work was worth, what you actually collected, and what the parts on that work cost you to buy. The app has no price of its own and fills nothing in.', 'مبني من الشغل اللي انت بتسجله أصلاً: الشغل يستاهل كام، وانت حصلت كام فعلاً، والقطع اللي في الشغل ده كلفتك كام تشتريها. التطبيق مالوش سعر من عنده ومابيحطش حاجة بدالك.')}</p>
      ${jobs.length ? `
      <section class="card"><h3>${T('Today', 'النهاردة')}</h3>
        ${block([
          [T('Work recorded', 'شغل متسجل'), money(dayWork), num(inDay.length) + ' ' + T('jobs', 'شغلانة')],
          [T('Collected', 'اتحصل فعلاً'), money(dayGot), ''],
          [T('Parts bought for it', 'قطع اشتريتها للشغل ده'), money(dayParts), anyUnknown(inDay) ? T('some lines have no buy price', 'فيه سطور من غير سعر شراء') : ''],
          [T('Work minus parts', 'الشغل ناقص القطع'), money(dayWork - dayParts), '']
        ])}</section>
      <section class="card"><h3>${T('This month', 'الشهر ده')}</h3>
        ${block([
          [T('Work recorded', 'شغل متسجل'), money(monWork), num(inMonth.length) + ' ' + T('jobs', 'شغلانة')],
          [T('Collected', 'اتحصل فعلاً'), money(monGot), ''],
          [T('Parts bought for it', 'قطع اشتريتها للشغل ده'), money(monParts), anyUnknown(inMonth) ? T('some lines have no buy price', 'فيه سطور من غير سعر شراء') : ''],
          [T('Work minus parts', 'الشغل ناقص القطع'), money(monWork - monParts), '']
        ])}</section>
      <section class="card"><div class="row between wrap"><h3>${T('Who paid and who is late', 'مين دفع ومين بيعطّل')}</h3><b>${money(owedTotal)}</b></div>
        ${owed.length ? `<p class="muted small">${T('Owed on ' + owed.length + ' jobs' + (noPayRecorded ? ', and ' + noPayRecorded + ' of them have no payment recorded at all' : '') + '. A job with nothing recorded reads as nothing received, because the app only knows what you write.', 'على ' + num(owed.length) + ' شغلانة' + (noPayRecorded ? '، منهم ' + num(noPayRecorded) + ' مفيهمش أي دفع متسجل' : '') + '. الشغلانة اللي مفيهاش حاجة متسجلة بتتحسب إن مفيش حاجة اتحصلت، لأن التطبيق مايعرفش غير اللي انت بتكتبه.')}</p>
          ${owed.map(row).join('')}` : `<p class="muted">${T('Nothing is owed on the jobs on this phone.', 'مفيش فلوس على حد في الشغل اللي على الموبايل ده.')}</p>`}</section>`
      : `<section class="card empty"><h3>${T('No jobs yet', 'مفيش شغل متسجل لسه')}</h3>
        <p>${T('The book fills itself from the jobs in workshop mode. Record the first job there and the numbers here follow.', 'الدفتر بيتملى لوحده من الشغل اللي في وضع الورشة. سجل أول شغلانة هناك والأرقام هنا بتمشي وراها.')}</p>
        <a class="btn primary" href="${SAD.routes.href('wshop')}">${T('Workshop mode', 'وضع الورشة')}</a></section>`}
      <section class="card"><h3>${T('What this book does not count', 'اللي الدفتر ده مش بيحسبه')}</h3>
        <p class="muted small">${T('It does not know your rent, electricity, tools, or the wages you pay: those are not in the jobs, so they are not taken off here. «Work minus parts» is what the work brought after the parts it used, not the workshop profit.', 'الدفتر مش عارف الإيجار ولا الكهربا ولا العدد ولا الأجور اللي بتدفعها: دي مش في الشغل، فمش متشالة هنا. «الشغل ناقص القطع» هو اللي جابه الشغل بعد القطع اللي استخدمها، مش مكسب الورشة.')}</p>
        <p class="muted small">${T('A part line that did not come from the parts book has no buy price, so it is not counted in the parts figure, and the card says so instead of guessing it.', 'سطر القطعة اللي ماجاش من دفتر القطع مفيش ليه سعر شراء، فمش بيتحسب في رقم القطع، والكارت بيقول كده بدل ما يخمنه.')}</p>
      </section>`;

    SAD.$$('[data-pay]', root).forEach((b) => b.addEventListener('click', () => {
      const j = jobs.find((x) => x.id === b.dataset.pay); if (!j) return;
      const box = b.closest('.mb-pay'); const inp = box && box.querySelector('.mb-amt');
      const v = +((inp && inp.value) || '').replace(/[^\d.]/g, '');
      if (!v || v <= 0) { SAD.toast(T('Type the amount he paid first.', 'اكتب المبلغ اللي دفعه الأول.')); return; }
      if (v > left(j) + 0.5) { SAD.toast(T('That is more than is left on this job.', 'ده أكتر من اللي فاضل على الشغلانة دي.')); return; }
      j.pays = pays(j).concat([{ ts: Date.now(), amt: v }]);
      SAD.save(); SAD.toast(T('Payment recorded', 'الدفعة اتسجلت')); SAD.render();
    }));
  };
})();
