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

  /* one line under the input: what the mic is doing, or why it cannot */
  function note(txt, act) {
    const n = $('#am-note'); if (!n) return;
    if (!txt) { n.hidden = true; n.textContent = ''; return; }
    n.hidden = false; n.textContent = txt;
    if (act) {
      const b = el('<button type="button" class="am-note-b"></button>');
      b.textContent = act.label;
      b.addEventListener('click', act.run);
      n.appendChild(document.createTextNode(' ')); n.appendChild(b);
    }
  }

  async function startVoice() {
    const mic = $('#am-mic');
    if (!SAD.voice) return;
    if (mic && mic.classList.contains('on')) { SAD.voice.stop(); return; }
    const mode = await SAD.voice.mode();
    if (mode === 'none') {
      note(T('This browser has no speech input. Type your question and I answer the same way.', 'المتصفح ده مفيهوش إدخال صوتي. اكتب سؤالك وأنا برد بنفس الطريقة.'));
      const f = $('#am-field'); if (f) f.focus();
      return;
    }
    if (mode === 'download') {
      note(T('The Arabic pack for offline speech is not on this phone yet: a one-time download that needs internet.', 'حزمة العربي للصوت الأوفلاين مش على التليفون لسه: تحميل مرة واحدة ومحتاج إنترنت.'),
        { label: T('Download it', 'حمّلها'), run: async () => { note(T('Downloading…', 'بيتحمّل…')); const ok = await SAD.voice.install(); note(ok ? T('Done. Tap the mic and speak.', 'خلص. دوس المايك واتكلم.') : T('The download did not finish. Type your question for now.', 'التحميل مكملش. اكتب سؤالك دلوقتي.')); } });
      return;
    }
    if (mode === 'net') note(T('On this phone the mic uses the browser service and needs internet. The typed question works offline.', 'على التليفون ده المايك بيمشي على خدمة المتصفح وبيحتاج إنترنت. السؤال المكتوب شغال أوفلاين.'));
    else note(T('Listening… speak, and I will answer.', 'بسمعك… اتكلم وأنا برد.'));
    SAD.voice.listen({
      local: mode === 'offline',
      onState: (st) => { if (mic) mic.classList.toggle('on', st === 'listening'); setState(st === 'listening' ? 'listen' : 'idle'); },
      onPartial: (t) => { const f = $('#am-field'); if (f && t) f.value = t; },
      onText: (t) => {
        note('');
        /* a rough transcript is normal: pick the nearest question, and when it is not
           sure, ask with buttons instead of guessing an answer */
        const p = SAD.asr && SAD.asr.pick ? SAD.asr.pick(t) : null;
        if (!p || p.id || !p.alts || !p.alts.length) { submit((p && p.phrase) || t, 'voice'); return; }
        bubble(T('I did not catch that exactly. Is it one of these?', 'مسكتش كلامك بالظبط. واحدة من دول؟'), 'bot');
        chips(p.alts.map((a) => a.label));
        setState('think');
      },
      onError: (code) => {
        if (mic) mic.classList.remove('on');
        setState('idle');
        note(code === 'not-allowed' || code === 'service-not-allowed'
          ? T('I cannot use the mic: permission was refused, or the on-device pack is missing. Type your question.', 'مش قادر أستخدم المايك: الإذن مرفوض، أو حزمة الصوت مش موجودة. اكتب سؤالك.')
          : code === 'no-speech' ? T('I did not hear anything. Try again, or type it.', 'مسمعتش حاجة. جرّب تاني أو اكتبها.')
          : T('The mic stopped. Type your question.', 'المايك وقف. اكتب سؤالك.'));
        const f = $('#am-field'); if (f) f.focus();
      }
    });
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
          <button type="button" class="am-mic" id="am-mic" aria-label="${SAD.esc(T('Speak', 'اتكلم'))}">${SAD.icon('mic', 'ami')}</button>
          <button type="button" class="am-send" id="am-send">${SAD.esc(T('Send', 'ابعت'))}</button>
        </div>
        <p class="am-note" id="am-note" hidden></p>
      </div></div>`);
    document.body.appendChild(host);
    host.addEventListener('click', (e) => { if (e.target === host) closePanel(); });
    $('#am-x').addEventListener('click', closePanel);
    $('#am-send').addEventListener('click', () => submit($('#am-field').value, 'text'));
    $('#am-field').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(e.target.value, 'text'); } });
    $('#am-field').addEventListener('input', () => { if (!busy) setState($('#am-field').value.trim() ? 'listen' : 'idle'); });
    const mic = $('#am-mic');
    /* always shown: when the device cannot listen, the tap explains why instead of the button vanishing */
    mic.hidden = false;
    mic.addEventListener('click', startVoice);
    document.addEventListener('keydown', onKey);
    note('');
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
