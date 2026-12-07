/* Ask the mechanic: the chat panel. One sheet, the apprentice on the header, one answer
   bubble at a time, tappable suggestions and a text field. Everything the panel knows
   comes from js/askmech.js, which is offline. The input is abstracted: a microphone can
   call SAD.askPanel.submit(text, 'voice') later without touching this file's logic. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$;
  let voice = null, open = false, host = null, busy = false, ctx = null;

  const STATE_TEXT = () => T('Offline. Answers come from what the app already knows.', 'أوفلاين. الردود من اللي التطبيق عارفه أصلاً.');
  function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function scrollDown() { const b = $('#am-body'); if (b) b.scrollTop = b.scrollHeight; }
  function setState(st) { const s = $('#am-face'); if (s) s.innerHTML = SAD.mascot(56, { state: st, force: true }); }

  function bubble(text, who) {
    const b = $('#am-body'); if (!b) return;
    b.appendChild(el(`<div class="am-m ${who}">${SAD.esc(text)}</div>`));
    scrollDown();
  }
  function typing(on) {
    const b = $('#am-body'); if (!b) return;
    const old = $('#am-typing'); if (old) old.remove();
    if (on) { b.appendChild(el(`<div class="am-m bot am-typing" id="am-typing"><i></i><i></i><i></i></div>`)); scrollDown(); }
  }
  function chips(list) {
    const c = $('#am-chips'); if (!c) return;
    c.innerHTML = '';
    (list || []).forEach((label) => {
      const t = String(label || '').trim(); if (!t) return;
      const btn = el(`<button type="button" class="am-chip">${SAD.esc(t)}</button>`);
      btn.addEventListener('click', () => submit(t, 'chip'));
      c.appendChild(btn);
    });
  }

  /* the one door in: text from the field, a chip, or (later) a microphone */
  function submit(text, source) {
    const q = String(text || '').trim();
    if (!q || busy || !SAD.askMech) return;
    busy = true;
    const field = $('#am-field'); if (field) field.value = '';
    bubble(q, 'me');
    chips([]);
    setState('think'); typing(true);
    const wait = source === 'voice' ? 420 : 300;
    setTimeout(() => {
      let r;
      try { r = SAD.askMech.ask(q, { source: source, code: ctx && ctx.code }); }
      catch (e) { r = { text: T('Something went wrong in my head. Try the question again.', 'حصلت مشكلة عندي. جرّب السؤال تاني.'), chips: [] }; }
      typing(false);
      bubble(r.text, 'bot');
      setState(r.state || 'talk');
      chips((r.chips || []).map((c) => (SAD.askMech.chipLabel ? SAD.askMech.chipLabel(c) : c)));
      busy = false;
      setTimeout(() => setState('idle'), 1400);
    }, wait);
  }

  function openPanel(o) {
    o = o || {};
    if (open) return;
    ctx = o;
    open = true;
    const title = T('Ask the mechanic', 'اسأل الميكانيكي');
    const sub = o.code ? T('About ' + o.code, 'عن الكود ' + o.code) : STATE_TEXT();
    host = el(`<div class="am-bg" id="am-bg">
      <div class="am" role="dialog" aria-modal="true" aria-label="${SAD.esc(title)}">
        <div class="am-hd">
          <span id="am-face">${SAD.mascot(56, { state: 'idle', force: true })}</span>
          <span><b>${SAD.esc(title)}</b><small>${SAD.esc(sub)}</small></span>
          <button type="button" class="am-x" id="am-x" aria-label="${SAD.esc(T('Close', 'إغلاق'))}">✕</button>
        </div>
        <div class="am-body" id="am-body"></div>
        <div class="am-chips" id="am-chips"></div>
        <div class="am-in">
          <input id="am-field" type="text" autocomplete="off" enterkeyhint="send" placeholder="${SAD.esc(T('Type your question…', 'اكتب سؤالك…'))}" aria-label="${SAD.esc(T('Your question', 'سؤالك'))}">
          <button type="button" class="am-mic" id="am-mic" hidden aria-label="${SAD.esc(T('Speak', 'اتكلم'))}">🎙</button>
          <button type="button" class="am-send" id="am-send">${SAD.esc(T('Send', 'ابعت'))}</button>
        </div>
      </div></div>`);
    document.body.appendChild(host);
    host.addEventListener('click', (e) => { if (e.target === host) closePanel(); });
    $('#am-x').addEventListener('click', closePanel);
    $('#am-send').addEventListener('click', () => submit($('#am-field').value, 'text'));
    $('#am-field').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(e.target.value, 'text'); } });
    $('#am-field').addEventListener('input', () => { if (!busy) setState($('#am-field').value.trim() ? 'listen' : 'idle'); });
    const mic = $('#am-mic');
    mic.hidden = !voice;
    mic.addEventListener('click', () => { if (voice) voice((txt) => submit(txt, 'voice')); });
    document.addEventListener('keydown', onKey);
    $('#am-field').focus();
    /* the opening line: what it knows, plus the suggestions for this screen */
    const hello = o.code
      ? T('You are looking at ' + o.code + '. Ask me if it is serious, why it came up, or what to test first.', 'إنت واقف على ' + o.code + '. اسألني لو خطير، أو ليه طلع، أو تبدأ بإيه.')
      : T('Ask me about the codes, the causes, or the readings on screen. I answer from the app, offline.', 'اسألني عن الأكواد أو الأسباب أو القراءات اللي على الشاشة. برد من التطبيق، وأوفلاين.');
    bubble(hello, 'bot');
    chips((o.code ? ['sev', 'why', 'test'] : ['start', 'sev', 'trim', 'conn']).map((k) => (SAD.askMech.chipLabel ? SAD.askMech.chipLabel(k) : k)));
  }
  function closePanel() {
    if (!open) return;
    open = false;
    document.removeEventListener('keydown', onKey);
    if (host) host.remove();
    host = null;
  }
  function onKey(e) { if (e.key === 'Escape') closePanel(); }

  SAD.askPanel = {
    open: openPanel,
    close: closePanel,
    submit: submit,
    /* a microphone later: setVoice((done) => startRecording().then(done)) */
    setVoice(fn) { voice = fn || null; const b = $('#am-mic'); if (b) b.hidden = !voice; }
  };

  /* every entry point is one attribute: <button data-ask data-ask-code="P0300"> */
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-ask]') : null;
    if (!b) return;
    e.preventDefault();
    openPanel({ code: b.getAttribute('data-ask-code') || null });
  });
})();
