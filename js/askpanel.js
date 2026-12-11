/* Ask the mechanic: the chat panel. One sheet, the apprentice on the header, one answer
   bubble at a time, tappable suggestions and a text field. Everything the panel knows
   comes from js/askmech.js, which is offline. The input is abstracted: a microphone can
   call SAD.askPanel.submit(text, 'voice') later without touching this file's logic. */
(function () {
  const SAD = window.SAD, T = SAD.T, $ = SAD.$;
  let voice = null, open = false, host = null, busy = false, ctx = null, heardNote = false;
  let saidNoArabic = false, saidSoundOff = false;

  const STATE_TEXT = () => T('Offline. Answers come from what the app already knows.', 'أوفلاين. الردود من اللي التطبيق عارفه أصلاً.');
  function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function scrollDown() { const b = $('#am-body'); if (b) b.scrollTop = b.scrollHeight; }
  function setState(st) { const s = $('#am-face'); if (s) s.innerHTML = SAD.mascot(56, { state: st, force: true }); }

  /* ---------- the voice: the answer is read out, and the switch in the header turns it off ---------- */
  const ASK = () => { if (!SAD.db.ask) SAD.db.ask = { voice: true }; return SAD.db.ask; };
  const voiceOn = () => !!ASK().voice;
  const VOICE_LABEL = (on) => T(on ? 'Voice answers on' : 'Voice answers off', on ? 'الرد بالصوت شغال' : 'الرد بالصوت مقفول');

  function syncVox() {
    const b = $('#am-vox'); if (!b) return;
    const on = voiceOn();
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', VOICE_LABEL(on));
    b.title = VOICE_LABEL(on);
    b.innerHTML = SAD.icon(on ? 'speaker' : 'speakerOff', 'avx');
  }
  /* the two honest lines: a phone with no Arabic voice, and the app's sound switch off */
  function noArabic() {
    if (saidNoArabic) return; saidNoArabic = true;
    note(T('This phone has no Arabic voice, so the answer stays written. Install an Arabic voice from the phone settings and I read it out.',
      'التليفون ده مفيهوش صوت عربي، فالرد هيفضل مكتوب. نزّل صوت عربي من إعدادات التليفون وأنا هقراه.'), null);
  }
  function soundOffNote(quiet) {
    if (saidSoundOff) return; saidSoundOff = true;
    note(quiet
      ? T('Quiet mode is on, so the answer stays written. Turn quiet mode off in Settings and I read it out.',
        'وضع الهدوء شغال، فالرد هيفضل مكتوب. اقفل وضع الهدوء من الإعدادات وأنا هقراه.')
      : T('Sound is off in the app settings, so the answer stays written. Turn the tone switch on in Settings and I read it out.',
        'الصوت مقفول من إعدادات التطبيق، فالرد هيفضل مكتوب. شغّل مفتاح النغمة من الإعدادات وأنا هقراه.'), null);
  }
  function speakAnswer(text) {
    if (!open || !voiceOn() || !SAD.say) return;
    const r = SAD.say.speak(text);
    if (r === 'no-arabic') noArabic();
    else if (r === 'sound-off') soundOffNote(false);
    else if (r === 'quiet') soundOffNote(true);
  }
  function toggleVoice() {
    if (!SAD.say || !SAD.say.can()) {
      note(T('This browser cannot speak. The answers stay on the screen.', 'المتصفح ده مش بيعرف يتكلم. الردود هتفضل على الشاشة.'), null);
      return;
    }
    const on = !voiceOn();
    ASK().voice = on; SAD.save();
    if (!on) SAD.say.stop();
    syncVox();
    if (!on) { note(T('The voice is off. The answers stay on the screen.', 'الصوت مقفول. الردود هتفضل على الشاشة.'), null); return; }
    const r = SAD.say.speak(T('The voice is on.', 'الصوت شغال.'));
    if (r === 'no-arabic') noArabic();
    else if (r === 'sound-off') soundOffNote(false);
    else if (r === 'quiet') soundOffNote(true);
  }

  function bubble(text, who) {
    const b = $('#am-body'); if (!b) return null;
    const d = el(`<div class="am-m ${who}">${SAD.esc(text)}</div>`);
    b.appendChild(d);
    scrollDown();
    return d;
  }
  /* workshop mode: one quiet line under the answer with what was heard, and the only tap
     that exists there, which throws the wrong question away and opens the mic again */
  function heardLine(heard, ansEl, qEl) {
    const b = $('#am-body'); if (!b) return;
    const old = b.querySelector('.am-heard'); if (old) old.remove();
    const d = el(`<div class="am-heard"><span>${SAD.esc(T('I heard you say: ', 'سمعتك بتقول: '))}<b>${SAD.esc(heard)}</b></span><button type="button" class="am-notme">${SAD.esc(T('Not that', 'مش ده'))}</button></div>`);
    if (ansEl && ansEl.parentNode) ansEl.insertAdjacentElement('afterend', d); else b.appendChild(d);
    d.querySelector('.am-notme').addEventListener('click', () => notThat(qEl, ansEl, d));
    scrollDown();
  }
  function notThat(qEl, ansEl, heardEl) {
    if (SAD.beep) SAD.beep('tap');
    if (SAD.say) { try { SAD.say.stop(); } catch (e) { /* silent: stopping speech that may already be stopped */ } }
    if (heardEl && heardEl.parentNode) heardEl.remove();
    /* the wrong question and the answer it got go away: the next one replaces them */
    if (qEl && qEl.parentNode) qEl.remove();
    if (ansEl && ansEl.parentNode) ansEl.remove();
    WS.last = []; WS.said = '';
    wsListen();
  }
  function typing(on) {
    const b = $('#am-body'); if (!b) return;
    const old = $('#am-typing'); if (old) old.remove();
    if (on) { b.appendChild(el(`<div class="am-m bot am-typing" id="am-typing"><i></i><i></i><i></i></div>`)); scrollDown(); }
  }
  /* ---- وضع الورشة: no tapping at all. He speaks, the app speaks back, reads the options with
     their numbers, and listens again. Everything here is the same offline path the mic and the
     voice already use: no server, no model, nothing to pay for. ---- */
  const WS = { last: [], said: '', nums: 0 };
  const wsOn = () => !!(ASK() && ASK().workshop);
  const WS_NUM = [
    ['واحد', '١', '1', 'اول', 'أول'],
    ['اتنين', 'اثنين', 'تنين', '٢', '2'],
    ['تلاته', 'تلاتة', 'ثلاثه', '٣', '3'],
    ['اربعه', 'أربعة', '٤', '4'],
    ['خمسه', 'خمسة', '٥', '5']
  ];
  const WS_STOP = ['قف', 'خلاص', 'بس', 'اقفل', 'اطفي', 'انهي', 'كفايه', 'كفاية'];
  const WS_AGAIN = ['تاني', 'اعيد', 'أعيد', 'كرر', 'قول تاني', 'مسمعتش'];
  const wsHas = (nq, list) => list.some((w) => (' ' + nq + ' ').indexOf(' ' + SAD.askMech.normalize(w) + ' ') >= 0);
  function wsNumber(nq) {
    for (let i = 0; i < WS_NUM.length; i++) if (wsHas(nq, WS_NUM[i])) return i;
    return -1;
  }
  function wsSay(text, then) {
    if (!SAD.say || !voiceOn()) { if (then) setTimeout(then, 300); return; }
    const r = SAD.say.speak(text, { onend: () => { if (then) setTimeout(then, 260); } });
    if (r === 'no-arabic') noArabic();
    else if (r === 'sound-off') soundOffNote(false);
    else if (r === 'quiet') soundOffNote(true);
    if (r !== 'spoken' && then) setTimeout(then, 400);
  }
  const wsOrd = (i) => T(['one', 'two', 'three', 'four', 'five'][i], ['واحد', 'اتنين', 'تلاتة', 'أربعة', 'خمسة'][i]);
  function wsSpeakOptions(labels, then) {
    if (!labels.length) { if (then) then(); return; }
    const line = T('Say the number: ', 'قول رقم: ') + labels.map((l, i) => wsOrd(i) + '، ' + l).join('. ') + '.';
    wsSay(line, then);
  }
  function wsListen() {
    if (!open || !wsOn()) return;
    note(T('Workshop mode: say the symptom, or say a number.', 'وضع الورشة: قول العرض، أو قول رقم.'));
    startVoice();
  }
  function wsSet(on) {
    ASK().workshop = !!on; SAD.save();
    const b = $('#am-ws'); if (b) { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', String(!!on)); }
    const wn = $('#am-wsnote'); if (wn) wn.hidden = !on;
    if (!on) { try { SAD.voice.stop(); } catch (e) { /* silent: stopping the mic: the panel closes either way */ } if (SAD.say) SAD.say.stop(); note(''); return; }
    if (!SAD.voice || !SAD.voice.available) {
      ASK().workshop = false; SAD.save();
      if (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }
      note(T('This browser cannot listen, so hands-free mode is not available here. The typed question works the same way.', 'المتصفح ده مش بيعرف يسمع، فوضع الورشة مش متاح هنا. السؤال المكتوب بيشتغل بنفس الطريقة.'));
      return;
    }
    if (SAD.say) SAD.say.prime();
    wsSay(T('Workshop mode. Say what the car is doing, and say "stop" when you are done.', 'وضع الورشة. قول العربية فيها إيه، وقول «قف» لما تخلص.'), wsListen);
  }

  function chips(list, kind) {
    const c = $('#am-chips'); if (!c) return;
    c.innerHTML = '';
    c.classList.toggle('opt', kind === 'opt');
    (list || []).forEach((label) => {
      const t = String(label || '').trim(); if (!t) return;
      const btn = el(`<button type="button" class="am-chip${kind === 'opt' ? ' am-opt' : ''}">${SAD.esc(t)}</button>`);
      btn.addEventListener('click', () => submit(t, 'chip'));
      c.appendChild(btn);
    });
  }

  /* the one door in: text from the field, a chip, or (later) a microphone */
  function submit(text, source) {
    const q = String(text || '').trim();
    if (!q || busy || !SAD.askMech) return;
    /* iOS allows speech only from inside a tap: unlock here, and stop the last answer */
    if (SAD.say) { SAD.say.prime(); SAD.say.stop(); }
    busy = true;
    /* the question is on its way: the line that told them to check it has done its job */
    note('');
    const field = $('#am-field'); if (field) field.value = '';
    const qEl = bubble(q, 'me');
    chips([]);
    setState('think'); typing(true);
    const wait = source === 'voice' ? 420 : 300;
    setTimeout(() => {
      let r;
      try { r = (SAD.askFlow || SAD.askMech).ask(q, { source: source, code: ctx && ctx.code }); }
      catch (e) { r = { text: T('Something went wrong in my head. Try the question again.', 'حصلت مشكلة عندي. جرّب السؤال تاني.'), chips: [] }; }
      /* the engine says so itself when it could not place the question: that phrase is the one worth keeping */
      if (SAD.unheard && r && r.id === 'unknown') SAD.unheard.log(q, wsOn() ? 'workshop' : 'panel');
      typing(false);
      const ansEl = bubble(r.text, 'bot');
      const labels = (r.chips || []).map((c) => (SAD.askMech.chipLabel ? SAD.askMech.chipLabel(c) : c));
      WS.last = labels;
      WS.said = r.text;
      if (wsOn()) heardLine(q, ansEl, qEl);
      if (wsOn() && voiceOn()) wsSay(r.text, () => wsSpeakOptions(labels, wsListen));
      else speakAnswer(r.text);
      setState(r.state || 'talk');
      chips(labels, r.follow ? 'opt' : '');
      busy = false;
      setTimeout(() => setState('idle'), 1400);
    }, wait);
  }

  /* one line under the input: what the mic is doing, or why it cannot */
  function note(txt, act, lead) {
    const n = $('#am-note'); if (!n) return;
    if (!txt) { heardNote = false; n.hidden = true; n.textContent = ''; return; }
    n.hidden = false; n.textContent = '';
    if (lead) {
      const b = document.createElement('b'); b.textContent = lead; n.appendChild(b);
      if (txt) { const sp = document.createElement('span'); sp.textContent = txt; n.appendChild(sp); }
    } else n.textContent = txt;
    /* the field is focused when the panel opens, so the keyboard can cover this line:
       pull it into view every time it changes */
    try { n.scrollIntoView({ block: 'nearest' }); } catch (e) { /* silent: scrolling is cosmetic */ }
    if (act) {
      const b = el('<button type="button" class="am-note-b"></button>');
      b.textContent = act.label;
      b.addEventListener('click', act.run);
      n.appendChild(document.createTextNode(' ')); n.appendChild(b);
    }
  }

  /* the transcript we got, however we got it. It lands in the field, the user can fix a word
     and sends it themselves: nothing the mic hears goes off on its own. When the words do not
     match a question cleanly, the nearest ones are offered as buttons under the field. */
  function onTranscript(t) {
    const txt = String(t || '').trim();
    /* nothing usable: in workshop mode he hears it and says it again, and the engine is never called */
    if (!txt || !/[\u0621-\u064Aa-zA-Z]/.test(txt)) {
      if (wsOn()) { wsSay(T('I did not hear you. Say it again.', 'ماسمعتكش، قول تاني.'), wsListen); return; }
      onVoiceError('no-speech'); return;
    }
    const f = $('#am-field');
    if (f) {
      f.value = txt;
      try { f.focus(); f.setSelectionRange(txt.length, txt.length); } catch (e) { /* silent: focus is cosmetic: the field still works without it */ }
    }
    setState('listen');
    if (wsOn()) {
      const nq = SAD.askMech.normalize(txt);
      if (wsHas(nq, WS_STOP)) { note(T('Workshop mode off.', 'وضع الورشة اتقفل.')); wsSet(false); return; }
      if (wsHas(nq, WS_AGAIN)) { wsSay(WS.said || '', () => wsSpeakOptions(WS.last, wsListen)); return; }
      const k = wsNumber(nq);
      if (k >= 0 && WS.last[k]) { submit(WS.last[k], 'voice'); return; }
      if (k >= 0 && !WS.last[k]) { wsSay(T('There is no option with that number. Say the symptom again.', 'مفيش اختيار بالرقم ده. قول العرض تاني.'), wsListen); return; }
      submit(txt, 'voice');
      return;
    }
    const p = SAD.asr && SAD.asr.pick ? SAD.asr.pick(txt) : null;
    note(T('That is what I heard. Fix a word if you need to, then tap Send.', 'ده اللي سمعته. عدّل كلمة لو محتاج، وبعدين دوس ابعت.'));
    heardNote = true;
    chips(p && !p.id && p.alts && p.alts.length ? p.alts.map((a) => a.label) : []);
    setTimeout(() => { if (!busy) setState('idle'); }, 1600);
  }

  /* a refused mic is often not the user's fault: a chat bubble (the Messenger head, a
     floating window) sits on top of the page and swallows the prompt. Say it plainly,
     in the same one line, and give them the button to try again after they close it. */
  function micHelp() {
    setState('alert');
    note(T('The browser has the mic blocked for this site, and a floating bubble or overlay on the screen can block the request too. Typing works meanwhile.',
      'المتصفح مانع المايك للموقع ده، وأي فقاعة أو نافذة عايمة على الشاشة ممكن تكون هي اللي منعت الطلب. والكتابة شغالة في الوقت ده.'),
      { label: T('Try again', 'جرّب تاني'), run: () => { note(''); startVoice(); } },
      T('Close the bubble, allow the mic in the browser settings, then try again.', 'اقفل الفقاعة، واسمح بالمايك من إعدادات المتصفح، وبعدين جرّب تاني.'));
  }
  function onVoiceError(code) {
    const mic = $('#am-mic');
    if (mic) mic.classList.remove('on');
    if (code === 'not-allowed') { micHelp(); return; }
    setState('idle');
    /* one line per reason: a refused mic, a busy mic, no mic, a silent recognizer and a
       service that never answers each read differently, and none of them is silent */
    const RETRY = { label: T('Try again', 'جرّب تاني'), run: () => { note(''); startVoice(); } };
    let line, retry = true;
    if (code === 'not-readable') line = T('Another app on the phone is using the mic. Close it and try again, or type your question.', 'الميكروفون مشغول في تطبيق تاني على التليفون. اقفله وجرّب تاني، أو اكتب سؤالك.');
    else if (code === 'no-device') { line = T('This device has no microphone I can reach. Type your question and I answer the same way.', 'مفيش ميكروفون متاح للتطبيق على الجهاز ده. اكتب سؤالك وأنا برد بنفس الطريقة.'); retry = false; }
    else if (code === 'service-not-allowed') line = T('The browser refused the speech service. If the mic is blocked for this site, allow it from the site settings, or type your question.', 'المتصفح رفض خدمة الصوت. لو المايك مقفول للموقع ده اسمح به من إعدادات الموقع، أو اكتب سؤالك.');
    else if (code === 'network') line = T('The browser speech service is not answering: it needs internet and it can be off in this browser. Try again, or type your question.', 'خدمة الصوت في المتصفح مش واصلة: محتاجة نت وممكن تكون مقفولة في المتصفح ده. جرّب تاني أو اكتب سؤالك.');
    else if (code === 'aborted') line = T('The mic closed before I heard anything. Try again, or type your question.', 'المايك اتقفل قبل ما أسمع حاجة. جرّب تاني أو اكتب سؤالك.');
    else if (code === 'language-not-supported') { line = T('This browser cannot listen in Arabic. Type your question.', 'المتصفح ده مش بيعرف يسمع بالعربي. اكتب سؤالك.'); retry = false; }
    else if (code === 'no-speech') line = T('I listened twice and heard nothing. Hold the phone nearer and try again, or type it.', 'سمعتك مرتين ومسمعتش حاجة. قرّب التليفون وجرّب تاني، أو اكتبها.');
    else if (code === 'stuck') line = T('The mic opened but no sound ever reached me. Another app may be holding it, or this browser cannot pass sound to the page. Typing works the same.', 'المايك فتح بس مفيش صوت وصلي. ممكن تطبيق تاني ماسكه، أو المتصفح ده مش بيوصّل الصوت للصفحة. والكتابة بتشتغل بنفس الطريقة.');
    else if (code === 'nosupport') { line = T('This browser cannot record sound. Type your question and I answer the same way.', 'المتصفح ده مش قادر يسجل صوت. اكتب سؤالك وأنا برد بنفس الطريقة.'); retry = false; }
    else if (code === 'none') { line = T('Speech is not available in this browser. Type your question.', 'الصوت مش متاح في المتصفح ده. اكتب سؤالك.'); retry = false; }
    else line = T('The mic stopped. Type your question.', 'المايك وقف. اكتب سؤالك.');
    note(line, retry ? RETRY : null);
    const f = $('#am-field'); if (f) f.focus();
  }

  /* the browser's own recognition: on the phone when the pack is there, otherwise its service */
  function browserListen(mode) {
    const mic = $('#am-mic');
    if (mode === 'net') note(T('On this phone the mic uses the browser service and needs internet. The typed question works offline.', 'على التليفون ده المايك بيمشي على خدمة المتصفح وبيحتاج إنترنت. السؤال المكتوب شغال أوفلاين.'));
    else if (mode === 'native') note(T('Listening on the phone… speak.', 'بسمعك على التليفون… اتكلم.'));
    else note(T('Listening… speak, and I will answer.', 'بسمعك… اتكلم وأنا برد.'));
    SAD.voice.listen({
      local: mode === 'offline',
      tries: 2,
      onState: (st) => {
        if (mic) mic.classList.toggle('on', st === 'listening' || st === 'retry');
        setState(st === 'listening' || st === 'retry' ? 'listen' : 'idle');
      },
      /* the second try needs no tap: the mic opens again and one line says so */
      onRetry: () => note(T('I did not hear anything. The mic is open again, speak now.', 'مسمعتش حاجة. المايك فتح تاني، اتكلم دلوقتي.')),
      onPartial: (t) => { const f = $('#am-field'); if (f && t) f.value = t; },
      onText: onTranscript,
      onError: onVoiceError
    });
  }

  /* the model inside the app: same panel, same answers, no internet at all */
  function localListen() {
    const mic = $('#am-mic');
    if (!SAD.voiceLocal) return;
    note(T('Listening on the phone itself… speak.', 'بسمعك على الجهاز نفسه… اتكلم.'));
    SAD.voiceLocal.listen({
      onState: (st) => {
        if (mic) mic.classList.toggle('on', st === 'listening');
        setState(st === 'listening' ? 'listen' : st === 'thinking' ? 'think' : 'idle');
        if (st === 'thinking') note(T('Writing down what you said…', 'بكتب اللي قلته…'));
      },
      onText: onTranscript,
      onError: onVoiceError
    });
  }

  /* one line and one button: the download is the user's decision, never something that
     happens in the background while they are driving */
  function localNote(line) {
    const mb = SAD.voiceLocal ? SAD.voiceLocal.mb() : 63;
    note(line || T('Speech inside the app needs a one-time download; after that it works with no internet.', 'الصوت جوه التطبيق محتاج تحميل مرة واحدة، وبعدها يشتغل من غير نت.'),
      { label: T('Download speech for offline (' + mb + ' MB)', 'نزّل الصوت عشان يشتغل من غير نت (' + SAD.arNum(mb) + ' ميجا)'), run: downloadLocal });
  }
  async function downloadLocal() {
    if (!SAD.voiceLocal) return;
    if (!navigator.onLine) {
      note(T('This download needs internet once. Turn it on, tap again, and speech stays on the phone for good.', 'التحميل ده محتاج نت مرة واحدة. شغّله ودوس تاني، والصوت هيفضل على التليفون خلاص.'),
        { label: T('Try again', 'جرّب تاني'), run: downloadLocal });
      return;
    }
    note(T('Downloading… 0%', 'بيتحمّل… ٠٪'));
    try {
      await SAD.voiceLocal.download((done, total) => {
        const pct = Math.min(100, Math.round((done / total) * 100));
        note(T('Downloading… ' + pct + '%', 'بيتحمّل… ' + SAD.arNum(pct) + '٪'));
      });
      note(T('Offline speech is ready.', 'الصوت الأوفلاين جاهز.'));
      setState('talk');
      setTimeout(() => { if (open) localListen(); }, 900);
    } catch (e) {
      note(T('The download did not finish. The typed question still works offline.', 'التحميل مكملش. السؤال المكتوب شغال أوفلاين.'),
        { label: T('Try again', 'جرّب تاني'), run: downloadLocal });
    }
  }

  /* the order the user expects: the browser's own recognition when it is really there
     (faster and more accurate), the model inside the app when there is no internet or no
     browser service, and one honest line plus the download button when neither exists */
  async function startVoice() {
    const mic = $('#am-mic'), field = $('#am-field');
    if (!SAD.voice) {
      note(T('Speech is not available in this build. Type your question.', 'الصوت مش متاح في النسخة دي. اكتب سؤالك.'));
      return;
    }
    if (mic && mic.classList.contains('on')) {
      SAD.voice.stop();
      if (SAD.voiceLocal) SAD.voiceLocal.stop();
      mic.classList.remove('on');
      setState('idle');
      return;
    }
    /* a tap must never look like nothing happened: close the keyboard (it can cover the
       line under the input), react at once, then say what this device can actually do */
    if (field) { try { field.blur(); } catch (e) { /* silent: focus is cosmetic */ } }
    setState('think');
    note(T('One moment…', 'لحظة واحدة…'));
    /* the permission first, the listening second: the dialog takes a moment, and a recognizer
       that is already running gives up with "no speech" while he is still reading it */
    try {
      const perm = SAD.voice.permission ? await SAD.voice.permission() : 'unknown';
      if (perm === 'denied') { micHelp(); return; }
      if (perm === 'no-device') { onVoiceError('no-device'); return; }
    } catch (e) { /* the recognizer will report whatever it hits */ }
    try { await decide(); } catch (e) {
      setState('idle');
      note(T('The mic did not start. Type your question for now.', 'المايك مشتغلش. اكتب سؤالك دلوقتي.'),
        { label: T('Try again', 'جرّب تاني'), run: () => { note(''); startVoice(); } });
    }
  }

  async function decide() {
    const mode = await SAD.voice.mode();
    const local = SAD.voiceLocal ? await SAD.voiceLocal.ready() : false;
    /* the phone's own recognizer, inside the installed app */
    if (mode === 'native') return browserListen('native');
    if (mode === 'none' && SAD.voice && SAD.voice.native) {
      note(T('This phone has no speech service the app can use. Typing works the same.', 'التليفون ده مفيهوش خدمة صوت التطبيق يقدر يستخدمها. الكتابة شغالة بنفس الطريقة.'));
      const mb = $('#am-mic'); if (mb) { mb.classList.remove('on'); mb.setAttribute('aria-disabled', 'true'); mb.style.opacity = '.45'; }
      setState('idle');
      return;
    }
    if (mode === 'offline') return browserListen('offline');
    if (mode === 'net' && navigator.onLine) return browserListen('net');
    if (local) return localListen();
    if (mode === 'download' && navigator.onLine) {
      note(T('The Arabic pack for offline speech is not on this phone yet: a one-time download that needs internet.', 'حزمة العربي للصوت الأوفلاين مش على التليفون لسه: تحميل مرة واحدة ومحتاج إنترنت.'),
        { label: T('Download it', 'حمّلها'), run: async () => { note(T('Downloading…', 'بيتحمّل…')); const ok = await SAD.voice.install(); note(ok ? T('Done. Tap the mic and speak.', 'خلص. دوس المايك واتكلم.') : T('The download did not finish. Type your question for now.', 'التحميل مكملش. اكتب سؤالك دلوقتي.')); } });
      return;
    }
    localNote(navigator.onLine ? undefined
      : T('You are offline and the offline speech is not on this phone yet. The typed question still works.', 'مفيش نت والصوت الأوفلاين مش على التليفون لسه. السؤال المكتوب شغال.'));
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
          <button type="button" class="am-ws" id="am-ws" aria-pressed="false" aria-label="${SAD.esc(T('Workshop mode', 'وضع الورشة'))}" title="${SAD.esc(T('Workshop mode', 'وضع الورشة'))}">${SAD.esc(T('Hands-free', 'ورشة'))}</button>
          <button type="button" class="am-vox" id="am-vox" aria-pressed="true" aria-label="${SAD.esc(VOICE_LABEL(true))}" title="${SAD.esc(VOICE_LABEL(true))}"></button>
          <button type="button" class="am-x" id="am-x" aria-label="${SAD.esc(T('Close', 'إغلاق'))}">✕</button>
        </div>
        <p class="am-wsnote" id="am-wsnote"${wsOn() ? '' : ' hidden'}>${SAD.esc(T('Workshop mode listens with the internet, and the numbers are one to five only.', 'وضع الورشة بيسمع كلامك بالنت، والأرقام من واحد لخمسة بس.'))}</p>
        <div class="am-body" id="am-body"></div>
        <div class="am-chips" id="am-chips"></div>
        <div class="am-in">
          <input id="am-field" type="text" autocomplete="off" enterkeyhint="send" placeholder="${SAD.esc(T('Type your question…', 'اكتب سؤالك…'))}" aria-label="${SAD.esc(T('Your question', 'سؤالك'))}">
          <button type="button" class="am-cam" id="am-cam" aria-label="صور مشكلتك" title="صور مشكلتك"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.6-2h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></button>
          <button type="button" class="am-mic" id="am-mic" aria-label="${SAD.esc(T('Speak', 'اتكلم'))}">${SAD.icon('mic', 'ami')}</button>
          <button type="button" class="am-send" id="am-send">${SAD.esc(T('Send', 'ابعت'))}</button>
        </div>
        <p class="am-note" id="am-note" hidden></p>
      </div></div>`);
    document.body.appendChild(host);
    host.addEventListener('click', (e) => { if (e.target === host) closePanel(); });
    $('#am-x').addEventListener('click', closePanel);
    syncVox();
    $('#am-vox').addEventListener('click', toggleVoice);
    const wsb = $('#am-ws'); if (wsb) { wsb.classList.toggle('on', wsOn()); wsb.setAttribute('aria-pressed', String(wsOn())); wsb.addEventListener('click', () => wsSet(!wsOn())); }
    $('#am-send').addEventListener('click', () => submit($('#am-field').value, 'text'));
    $('#am-field').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(e.target.value, 'text'); } });
    $('#am-field').addEventListener('input', () => {
      if (!busy) setState($('#am-field').value.trim() ? 'listen' : 'idle');
      /* they emptied the field themselves: the "fix a word" line goes with it */
      if (heardNote && !$('#am-field').value.trim()) note('');
    });
    const mic = $('#am-mic');
    /* always shown: when the device cannot listen, the tap explains why instead of the button vanishing */
    mic.hidden = false;
    mic.addEventListener('click', startVoice);
    const cam = $('#am-cam');
    /* the photo slot sits next to the mic: it opens the dashboard-light sheet, nothing else */
    if (cam) cam.addEventListener('click', () => { SAD.beep && SAD.beep('tap'); if (SAD.dashcam) SAD.dashcam.open(); });
    document.addEventListener('keydown', onKey);
    note('');
    /* offline and no model: one line, once, when the panel opens. No dialog and no repeat. */
    if (!navigator.onLine && SAD.voiceLocal) {
      SAD.voiceLocal.ready().then((ok) => { if (!ok && open) localNote(T('You are offline and the offline speech is not on this phone yet. The typed question works; the button downloads it once.', 'مفيش نت والصوت الأوفلاين مش على التليفون لسه. السؤال المكتوب شغال، والزرار بينزّله مرة واحدة.')); });
    }
    $('#am-field').focus();
    /* the opening line: what it knows, plus the suggestions for this screen */
    const hello = o.code
      ? T('You are on ' + o.code + '. Want to know if it is serious, why it came up, or what to check first? Ask away, I answer from the app itself.', 'إنت واقف على ' + o.code + '. تحب أقولك خطير ولا لأ، ولا ليه طلع، ولا تبدأ بإيه؟ اسأل وأنا أجاوبك من التطبيق نفسه.')
      : T('Welcome. Ask me about a code, a cause, or a reading on the screen, and I answer from the app with no internet.', 'أهلاً بيك. اسألني عن كود، أو سبب، أو قراءة على الشاشة، وأنا أجاوبك من التطبيق من غير نت.');
    bubble(hello, 'bot');
    chips((o.code ? ['sev', 'why', 'test'] : ['start', 'sev', 'trim', 'conn']).map((k) => (SAD.askMech.chipLabel ? SAD.askMech.chipLabel(k) : k)));
  }
  function closePanel() {
    if (!open) return;
    open = false;
    if (SAD.say) SAD.say.stop();
    document.removeEventListener('keydown', onKey);
    if (host) host.remove();
    host = null;
  }
  function onKey(e) { if (e.key === 'Escape') closePanel(); }

  SAD.askPanel = {
    open: openPanel,
    close: closePanel,
    submit: submit,
    workshop: { on: wsOn, set: wsSet, number: (t) => wsNumber(SAD.askMech.normalize(String(t || ''))), last: () => WS.last.slice() },
    /* a microphone later: setVoice((done) => startRecording().then(done)) */
    setVoice(fn) { voice = fn || null; const b = $('#am-mic'); if (b) b.hidden = !voice; }
  };

  /* every entry point is one attribute: <button data-ask data-ask-code="P0300"> */
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-ask]') : null;
    if (!b) return;
    e.preventDefault();
    /* the mechanic is a feature like every other one: no code, no answer */
    if (SAD.requireActive && !SAD.requireActive(true)) {
      const lbl = ((b.closest('.am-entry') || b).innerText || '').split('\n')[0].trim();
      if (SAD.showLock) SAD.showLock(lbl); return;
    }
    openPanel({ code: b.getAttribute('data-ask-code') || null });
  });
})();
