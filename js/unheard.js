/* Words the app heard and could not understand: the raw text, when, and whether it came from
   workshop mode or a typed/spoken question. Kept on this phone only, the last two hundred,
   with no audio and nothing uploaded. It exists so a real workshop can tell us which words
   the app still misses. */
(function () {
  if (!window.SAD) return;
  const T = (en, ar) => (SAD.T ? SAD.T(en, ar) : ((document.documentElement.lang === 'en') ? en : ar));
  const esc = SAD.esc;
  const MAX = 200;

  const list = () => { SAD.db.unheard = SAD.db.unheard || []; return SAD.db.unheard; };

  function log(text, where) {
    const x = String(text == null ? '' : text).trim().replace(/\s+/g, ' ').slice(0, 200);
    if (!x) return null;
    const arr = list();
    arr.push({ x: x, w: where || '', ts: Date.now() });
    while (arr.length > MAX) arr.shift();
    SAD.save();
    return arr.length;
  }
  function clear() { SAD.db.unheard = []; SAD.save(); }
  const pad = (n) => String(n).padStart(2, '0');
  function stamp(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  const whereLabel = (w) => (w === 'workshop' ? T('workshop mode', 'وضع الورشة') : T('question', 'سؤال'));
  function text() {
    return list().map((r) => stamp(r.ts) + ' · ' + whereLabel(r.w) + ' · ' + r.x).join('\n');
  }

  function card() {
    const arr = list().slice().reverse();
    return `<section class="card" id="uh-set">
      <div class="lg-row">
        <div><b>${T('Words I did not understand', 'كلمات مش مفهومة')}</b>
        <small>${T('Every phrase the app heard and could not match, saved here so the words can be fixed. On this phone only: no audio, nothing uploaded.', 'كل جملة سمعها التطبيق وما عرفهاش، محفوظة هنا عشان الكلمات تتصلّح. على الموبايل ده بس: مفيش صوت ومفيش رفع.')}</small></div>
        <span class="lg-state">${esc(String(arr.length))}</span>
      </div>
      ${arr.length
        ? `<div class="row wrap" style="margin-top:8px"><button type="button" class="btn sm" id="uh-copy">${T('Copy them all', 'انسخ الكل')}</button><button type="button" class="btn sm" id="uh-show">${T('Show them', 'اعرضهم')}</button><button type="button" class="btn sm danger" id="uh-clear">${T('Clear the list', 'امسح القائمة')}</button></div>
           <div class="uh-list" id="uh-list" hidden>${arr.map((r) => `<div class="uh-row"><span class="uh-t" dir="ltr">${esc(stamp(r.ts))}</span> <span class="chip">${esc(whereLabel(r.w))}</span><p class="uh-x">${esc(r.x)}</p></div>`).join('')}</div>`
        : `<p class="muted small" style="margin:.5rem 0 0">${T('Nothing yet. When a phrase is not understood it lands here by itself.', 'لسه مفيش. أول ما جملة تتفهمش بتوصل هنا لوحدها.')}</p>`}
      <p class="lg-note">${T('The last two hundred phrases. Text only, no recording.', 'آخر ٢٠٠ جملة. نص بس، مفيش تسجيل صوتي.')}</p>
    </section>`;
  }

  function bind(root) {
    const box = root.querySelector('#uh-set');
    if (!box) return;
    const msg = (t, ok) => {
      let m = box.querySelector('#uh-msg');
      if (!m) { box.insertAdjacentHTML('beforeend', '<p class="lg-msg" id="uh-msg"></p>'); m = box.querySelector('#uh-msg'); }
      m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad');
    };
    const cp = box.querySelector('#uh-copy');
    if (cp) cp.addEventListener('click', async () => {
      const t = text();
      if (!t) return;
      try { await SAD.copyText(t); msg(T('Copied. Paste it wherever you like.', 'اتنسخ. الصقه في أي مكان تحبه.'), true); }
      catch (e) { msg(T('The browser refused the clipboard. Open the list and select the text.', 'المتصفح رفض النسخ. افتح القائمة وحدّد النص.'), false); }
    });
    const sh = box.querySelector('#uh-show');
    const ls = box.querySelector('#uh-list');
    if (sh && ls) sh.addEventListener('click', () => {
      ls.hidden = !ls.hidden;
      sh.textContent = ls.hidden ? T('Show them', 'اعرضهم') : T('Hide them', 'اخفيهم');
    });
    const cl = box.querySelector('#uh-clear');
    if (cl) cl.addEventListener('click', () => {
      if (!window.confirm(T('Clear the whole list? It cannot come back.', 'نمسح القائمة كلها؟ مش هترجع تاني.'))) return;
      clear();
      if (SAD.toast) SAD.toast(T('The list was cleared', 'القائمة اتمسحت'));
      if (SAD.render) SAD.render();
    });
  }

  function hook() {
    const v = SAD.views && SAD.views.more;
    if (!v || v.__uhHooked) return;
    const w = function (root) {
      v.call(this, root);
      try { root.insertAdjacentHTML('beforeend', card()); bind(root); } catch (e) {}
    };
    w.__uhHooked = true;
    SAD.views.more = w;
  }
  function boot() { hook(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  SAD.unheard = { log, list, clear, text };
})();
