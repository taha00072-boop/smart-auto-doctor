/* A code the library does not hold: the customer is the source.
   One small form (code, make, model, year) and one WhatsApp button that opens with exactly
   those four fields written in. Nothing is uploaded, nothing is sent until the customer
   presses send in WhatsApp himself. Used on the activation page and inside the fault codes. */
(function () {
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc;
  const WA = '201115978012';

  function clean(v) { return String(v == null ? '' : v).trim().slice(0, 40); }

  function link(f) {
    const lines = [
      T('A code that is not in the library:', 'كود مش موجود في المكتبة:'),
      T('Code: ', 'الكود: ') + clean(f.code),
      T('Make: ', 'الماركة: ') + clean(f.make),
      T('Model: ', 'الموديل: ') + clean(f.model),
      T('Year: ', 'السنة: ') + clean(f.year)
    ];
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  /* the card. prefill: {code, make, model, year}; compact drops the explanation line */
  function html(prefill, opts) {
    const p = prefill || {}, o = opts || {};
    const v = (x) => esc(clean(x));
    return `<section class="card csug${o.compact ? ' flat' : ''}">
      ${o.compact ? '' : `<h3>${T('Have a code that is not here?', 'عندك كود مش موجود؟')}</h3><p class="muted small">${T('Write the four fields and send them to us on WhatsApp. It is how the library grows: one code from a real car at a time, checked before it is added.',
        'اكتب الأربع خانات وابعتهملنا على واتساب. كده المكتبة بتكبر: كود من عربية حقيقية في كل مرة، ويتأكد قبل ما يتضاف.')}</p>`}
      <div class="csug-f">
        <label>${T('Code', 'الكود')}<input class="cs-code" dir="ltr" autocapitalize="characters" spellcheck="false" placeholder="P1101" value="${v(p.code)}"></label>
        <label>${T('Make', 'الماركة')}<input class="cs-make" placeholder="Chevrolet" value="${v(p.make)}"></label>
        <label>${T('Model', 'الموديل')}<input class="cs-model" placeholder="Optra" value="${v(p.model)}"></label>
        <label>${T('Year', 'السنة')}<input class="cs-year" inputmode="numeric" placeholder="2012" value="${v(p.year)}"></label>
      </div>
      <div class="row wrap" style="margin-top:.6rem"><a class="btn sm primary cs-go" href="${link(p)}" target="_blank" rel="noopener">${T('Send on WhatsApp', 'ابعت على واتساب')}</a></div>
      <p class="muted small cs-note" style="margin:.5rem 0 0">${T('Nothing leaves the phone on its own. The message opens with the four fields written, and you press send.',
        'مفيش حاجة بتطلع من الموبايل لوحدها. الرسالة بتفتح والأربع خانات مكتوبة، وإنت اللي بتدوس إرسال.')}</p>
    </section>`;
  }

  /* wire every form inside a container (after it is in the DOM) */
  function bind(root) {
    (root || document).querySelectorAll('.csug').forEach((card) => {
      if (card.dataset.wired) return;
      card.dataset.wired = '1';
      const go = card.querySelector('.cs-go');
      const get = (c) => card.querySelector(c);
      const read = () => ({ code: get('.cs-code').value, make: get('.cs-make').value, model: get('.cs-model').value, year: get('.cs-year').value });
      const refresh = () => { go.setAttribute('href', link(read())); };
      card.querySelectorAll('input').forEach((i) => i.addEventListener('input', refresh));
      go.addEventListener('click', (e) => {
        const f = read();
        if (!clean(f.code)) { e.preventDefault(); get('.cs-code').focus(); SAD.toast && SAD.toast(T('Write the code first', 'اكتب الكود الأول'), 'bad'); return; }
        refresh();
      });
      refresh();
    });
  }

  SAD.codeSuggest = { html, link, bind };
})();
