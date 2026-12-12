/* Ask the mechanic: an offline answer library built from the app's own knowledge.
   No network, no model, no server, no API. Every answer is composed here from SAD.DTC,
   SAD.CAUSES, SAD.PIDS and the scan that is on screen right now. When nothing matches,
   it says it does not know and offers the nearest questions it does know.
   The entry point is SAD.askMech.ask(text, {source}) so a microphone can feed the same
   door later without rebuilding anything. */
(function () {
  const SAD = window.SAD, T = SAD.T;
  const AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
  function normalize(s) {
    return String(s || '')
      .replace(/[\u0660-\u0669]/g, (d) => AR_DIGITS[d])
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .toLowerCase()
      .replace(/[\u060C\u061B\u061F\u066B\u066C\u066D]/g, ' ')
      .replace(/[^\w\u0600-\u06FF]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const SEV = [['', ''], ['Info', 'معلومة'], ['Caution', 'تنبيه'], ['Warning', 'تحذير'], ['Critical', 'حرج']];
  /* the tappable suggestions, in both languages; intents carry the ids */
  const CHIP = {
    start: ['Where do I start?', 'أبدأ بإيه؟'],
    sev: ['Is any code serious?', 'فيه كود خطير؟'],
    causes: ['All the causes', 'الأسباب كلها'],
    test: ['What is the first test?', 'إيه أول اختبار؟'],
    clear: ['Clear the codes?', 'أمسح الأكواد؟'],
    ready: ['What is readiness?', 'إيه الجاهزية؟'],
    trim: ['What is fuel trim?', 'إيه معنى تصحيح الوقود؟'],
    maf: ['What is MAF?', 'إيه معنى MAF؟'],
    o2: ['What is the O2 sensor?', 'إيه معنى حساس الأكسجين؟'],
    conn: ['How do I connect the adapter?', 'إزاي أوصّل الوصلة؟'],
    caps: ['What does the app do?', 'إيه اللي التطبيق بيعمله؟'],
    read: ['How do I read the codes?', 'إزاي أقرأ الأكواد؟'],
    live: ['Live data is not working', 'القراءة مش بتشتغل'],
    why: ['Why did this code come up?', 'ليه الكود ده طلع؟']
  };
  const chip = (k) => (CHIP[k] ? T(CHIP[k][0], CHIP[k][1]) : k);
  const sevName = (n) => T(SEV[n] ? SEV[n][0] : 'Info', SEV[n] ? SEV[n][1] : 'معلومة');

  /* ---- what the app already knows about the car in front of the user ---- */
  const scan = () => (SAD.allDtcs ? SAD.allDtcs() : []);
  const info = (code) => (SAD.dtcInfo ? SAD.dtcInfo(code) : { sev: 2, ar: '', en: '', causes: [] });
  const causesOf = (code) => {
    const i = info(code);
    return (i.causes || []).map(([id, w]) => ({ id, w, c: (SAD.CAUSES || {})[id] })).filter((x) => x.c).sort((a, b) => b.w - a.w);
  };
  const worst = () => scan().map((d) => ({ code: d.code, i: info(d.code) })).sort((a, b) => (b.i.sev || 0) - (a.i.sev || 0))[0] || null;
  const pidByAr = (needle) => (SAD.PIDS || []).find((p) => normalize(p.ar).indexOf(normalize(needle)) >= 0 || normalize(p.en).indexOf(normalize(needle)) >= 0);
  const liveValue = (id) => (SAD.live && SAD.live.last ? SAD.live.last[id] : null);
  const fmt = (p, v) => (v == null ? '' : SAD.n ? SAD.n(v, Math.abs(v) < 10 ? 1 : 0) : String(v)) + (p && p.unit ? ' ' + p.unit : '');
  const codeToken = (n) => { const m = n.replace(/\s+/g, '').match(/[pbcu]\d{4}/); return m ? m[0].toUpperCase() : null; };

  /* ---- the library ---- */
  const L = [];
  const add = (id, keys, build) => L.push({ id, keys: keys.map(normalize), build });

  add('capabilities', ['بتعمل ايه', 'تقدر تعمل ايه', 'امكانياتك', 'انت مين', 'مين انت', 'بتساعد في ايه', 'التطبيق بيعمل ايه', 'التطبيق ده بيعمل ايه', 'التطبيق بيعمل ايش', 'ميزات التطبيق', 'what does the app do', 'what can you do', 'who are you'], () => ({
    text: T('I read what the car reports and explain it. I know the fault codes in the app, how serious each one is, the likely causes, what to test first, clearing codes and the readiness monitors, and what each live reading means. I do not guess: if I do not know, I say so.',
      'أنا بقولك اللي العربية بتقوله وبفسّره. عارف أكواد الأعطال اللي في التطبيق، وخطورة كل كود، والأسباب المحتملة، وإيه اللي يتفحص الأول، ومسح الأكواد والجاهزية، ومعنى كل قراءة حية. ومش بخمّن: لو مش عارف أقولك مش عارف.'),
    chips: ['start', 'sev', 'trim']
  }));

  add('first-step', ['ابدأ بايه', 'ابدا بايه', 'ابدأ منين', 'اول حاجه', 'أول حاجة', 'افحص ايه', 'اعمل ايه', 'الخطوة الاولى', 'الخطوة الأولى', 'where do i start', 'what do i check first'], () => {
    const all = scan();
    if (!all.length) return {
      text: T('Nothing is read yet. Connect the car and read the codes first; the app cannot judge an empty screen.',
        'لسه مفيش قراءة. وصّل العربية واقرأ الأكواد الأول، التطبيق مش بيحكم على شاشة فاضية.'),
      chips: ['conn', 'live', 'caps']
    };
    const w = worst();
    const cs = causesOf(w.code);
    if (!cs.length) return {
      text: T('Start with ' + w.code + ': it is a ' + sevName(w.i.sev) + ' level code. The app has no cause list for it, so look it up in the maker data before you touch anything.',
        'ابدأ بـ ' + w.code + ': مستواه ' + sevName(w.i.sev) + '. التطبيق مالوش قايمة أسباب للكود ده، فارجع لبيانات الشركة المصنعة قبل ما تلمس حاجة.'),
      chips: ['sev', 'clear']
    };
    const top = cs[0];
    return {
      text: T('Start with ' + w.code + ' (' + sevName(w.i.sev) + '). The likeliest cause is ' + top.c.en + ', and the test is: ' + top.c.test.en,
        'ابدأ بـ ' + w.code + ' (مستواه ' + sevName(w.i.sev) + '). أرجح سبب: ' + top.c.ar + '، والاختبار: ' + top.c.test.ar),
      chips: ['why', 'causes', 'clear']
    };
  });

  add('severity', ['كود خطير', 'فيه كود خطير', 'خطير', 'خطورة', 'خطر', 'حرج', 'اخطر كود', 'أخطر كود', 'اقدر اسوق', 'أقدر أسوق', 'امشي بالعربية', 'dangerous', 'serious', 'can i drive'], () => {
    const all = scan();
    if (!all.length) return {
      text: T('There is no code on screen now, so there is nothing to rank. Read the codes first.',
        'مفيش كود على الشاشة دلوقتي، فمفيش حاجة أرتبها. اقرأ الأكواد الأول.'),
      chips: ['read', 'live']
    };
    const w = worst();
    const crit = all.filter((d) => info(d.code).sev >= 4);
    const cntEn = all.length === 1 ? '1 code' : all.length + ' codes';
    const cntAr = SAD.arCount(all.length, { one: 'كود واحد', two: 'كودين', few: 'أكواد', many: 'كود' });
    const line = T('The most serious one on screen is ' + w.code + ', level ' + sevName(w.i.sev) + '. ' + cntEn + ' on screen.',
      'أخطر واحد على الشاشة ' + w.code + '، مستواه ' + sevName(w.i.sev) + '. على الشاشة ' + cntAr + '.');
    const tail = crit.length
      ? T(' Critical level: do not drive or charge until a qualified technician checks it.', ' مستواه حرج: ما تمشيش بالعربية ولا تشحن قبل ما فني مؤهل يفحصها.')
      : T(' Nothing is at critical level. A code is a fact; the cause stays unconfirmed until a test proves it.',
        ' ومفيش حاجة بمستوى حرج. الكود حقيقة، والسبب مش مؤكد لحد ما اختبار يثبته.');
    return { text: line + tail, chips: ['start', 'causes', 'why'], state: crit.length ? 'alert' : 'talk' };
  });

  add('code', ['الكود ده', 'معنى الكود', 'كود', 'p0', 'what is code'], (n) => {
    const code = codeToken(n) || (worst() ? worst().code : null);
    if (!code) return null;
    const i = info(code);
    const top2 = causesOf(code).slice(0, 2);
    const cs = top2.map((x) => x.c.ar), csEn = top2.map((x) => x.c.en);
    return {
      text: T(code + ': ' + i.en + ' — ' + (i.desc ? i.desc.en : '') + ' Level: ' + sevName(i.sev) + '.' + (cs.length ? ' Likeliest causes: ' + csEn.join(' · ') + '.' : ''),
        code + ': ' + i.ar + ' — ' + (i.desc ? i.desc.ar : '') + ' مستواه: ' + sevName(i.sev) + '.' + (cs.length ? ' أرجح الأسباب: ' + cs.join('، ') + '.' : '')),
      chips: ['start', 'causes', 'sev']
    };
  });

  add('causes', ['الاسباب', 'الأسباب', 'ليه طلع', 'ليه الكود', 'سبب', 'ممكن يكون ايه', 'احتمالات', 'causes', 'why'], (n) => {
    const code = codeToken(n) || (worst() ? worst().code : null);
    if (!code) return null;
    const cs = causesOf(code);
    if (!cs.length) return {
      text: T('The app has no cause list for ' + code + '. It was read from the car, but it is not described in the local database, so nothing is guessed here.',
        'التطبيق مالوش قايمة أسباب لـ ' + code + '. الكود اتقرا من العربية بس مش مشروح في القاعدة المحلية، فمفيش تخمين هنا.'),
      chips: ['أبدأ بإيه؟', 'فيه كود خطير؟']
    };
    const top = cs.slice(0, 3);
    return {
      text: T('For ' + code + ', the app ranks it this way: ' + top.map((x) => x.c.en).join(' · ') + '. A cause stays a probability until a test confirms it.',
        'بالنسبة لـ ' + code + '، الترتيب عند التطبيق: ' + top.map((x) => x.c.ar).join(' · ') + '. السبب يفضل احتمال لحد ما اختبار يأكده.'),
      chips: ['test', 'clear']
    };
  });

  add('test', ['اول اختبار', 'أول اختبار', 'اختبار ايه', 'ازاي افحص', 'إزاي أفحص', 'test', 'how to test'], (n) => {
    const code = codeToken(n) || (worst() ? worst().code : null);
    if (!code) return null;
    const cs = causesOf(code);
    if (!cs.length) return null;
    const c = cs[0];
    return {
      text: T('For ' + code + ', start with ' + c.c.en + '. The test: ' + c.c.test.en + ' If it passes, move to ' + (cs[1] ? cs[1].c.en : 'the next cause') + '.',
        'بالنسبة لـ ' + code + '، ابدأ بـ ' + c.c.ar + '. الاختبار: ' + c.c.test.ar + ' لو عدّى، انتقل لـ ' + (cs[1] ? cs[1].c.ar : 'السبب اللي بعده') + '.'),
      chips: ['causes', 'sev']
    };
  });

  add('clear', ['امسح الاكواد', 'امسح', 'مسح', 'الغي', 'clear', 'erase'], () => ({
    text: T('Clearing only turns the light off; it does not repair anything. The app asks for confirmation before it writes. Readiness monitors reset with the clear, so an emissions test right after will show not ready. If the fault is still there the code comes back.',
      'المسح بيطفي اللمبة بس، مش بيصلّح حاجة. التطبيق بيطلب تأكيد قبل أي كتابة. فحوصات الجاهزية بترجع من الأول مع المسح، فلو رايح فحص انبعاثات بعدها هتلاقيها مش جاهزة. ولو العطل لسه موجود الكود هيرجع.'),
    chips: ['ready', 'start']
  }));

  add('readiness', ['الجاهزيه', 'الجاهزية', 'readiness', 'monitors', 'فحص الانبعاثات'], () => ({
    text: T('Readiness monitors are the self-tests the car computer runs on itself. After a clear they all go back to not ready and need drive cycles to finish. The app shows them read-only; it does not force them.',
      'فحوصات الجاهزية هي اختبارات الكمبيوتر لنفسه. بعد أي مسح بترجع كلها «مش جاهزة» ومحتاجة دورات سواقة تخلص. التطبيق بيعرضها للقراءة بس، ومش بيجبرها.'),
    chips: ['clear', 'trim']
  }));

  add('live-term', ['القراءة دي معناها ايه', 'القراءة دي ايه', 'معنى القراءة', 'القراءه دي معناها ايه', 'reading meaning', 'تصحيح الوقود', 'fuel trim', 'maf', 'map', 'لامبدا', 'lambda', 'حساس الاكسجين', 'حساس الأكسجين', 'البنك', 'bank', 'حرارة المياة', 'حرارة المياه', 'لفات', 'rpm', 'حمل المحرك', 'توقيت الاشعال', 'open loop', 'closed loop', 'live data', 'البيانات الحية'], (n) => {
    const keys = [['تصحيح الوقود', '06'], ['fuel trim', '06'], ['maf', '10'], ['map', '0B'], ['لامبدا', '24'], ['lambda', '24'], ['حساس الاكسجين', '24'], ['حساس الأكسجين', '24'], ['البنك', '06'], ['bank', '06'], ['حرارة المياة', '05'], ['حرارة المياه', '05'], ['لفات', '0C'], ['rpm', '0C'], ['حمل المحرك', '04'], ['توقيت الاشعال', '0E']];
    const hit = keys.find(([k]) => n.indexOf(normalize(k)) >= 0);
    const p = hit ? (SAD.PIDS || []).find((x) => x.id === hit[1]) : null;
    if (!p) return {
      text: T('Which reading do you mean? I know the ones the app shows: fuel trim, MAF, MAP, O2, coolant temperature, engine speed, engine load and ignition timing.',
        'أنهي قراءة تقصد؟ أنا عارف اللي التطبيق بيعرضها: تصحيح الوقود، MAF، MAP، حساس الأكسجين، حرارة المياه، لفات المحرك، حمل المحرك، وتوقيت الإشعال.'),
      chips: ['trim', 'maf', 'o2']
    };
    const v = liveValue(p.id);
    const range = p.warn ? T(' The app flags it outside ' + p.warn[0] + ' to ' + p.warn[1] + '.', ' التطبيق بينبّه لو خرجت بره ' + p.warn[0] + ' لـ ' + p.warn[1] + '.') : '';
    const now = v == null ? T(' There is no live reading of it right now.', ' مفيش قراءة حية ليها دلوقتي.') : T(' Right now it reads ' + fmt(p, v) + '.', ' دلوقتي بتقرا ' + fmt(p, v) + '.');
    return {
      text: T(p.en + ' — ' + p.ar + '.' + range + now, p.ar + ' — ' + p.en + '.' + range + now),
      chips: ['trim', 'sev']
    };
  });

  add('read', ['ازاي اقرا الاكواد', 'اقرا الاكواد', 'قراءة الاكواد', 'ازاي اقرا', 'افتح الماسح', 'ماسح الاعطال', 'read the codes', 'how do i read', 'how to read the codes'], () => ({
    text: T('Reading happens on the Fault scanner tab. Connect the adapter first, on the Connect tab, then press "Run full scan": the app reads the stored and pending codes. "Re-read codes" reads them again without a full scan. Every code then gets its own card with the causes and the first test. Nothing is uploaded: the scan stays on this phone.',
      'القراية من تبويب ماسح الأعطال. وصّل الوصلة الأول من تبويب الاتصال، وبعدها دوس «فحص شامل»: التطبيق بيقرا الأكواد المخزّنة والمعلّقة. و«إعادة قراءة الأكواد» بتقرا تاني من غير فحص كامل. كل كود بياخد كارت لوحده فيه الأسباب وأول اختبار. مفيش حاجة بتترفع: الفحص كله على التليفون ده.'),
    chips: ['conn', 'live']
  }));
  add('connect', ['الوصلة مش', 'مش بيتصل', 'مش عارف اوصل', 'ازاي اوصل', 'إزاي أوصل', 'بلوتوث', 'bluefy', 'connect', 'الوصلة'], () => ({
    text: T('Three things decide it: the adapter must be Bluetooth BLE 4.0 or newer with a genuine chip (Classic 2.0/3.0 and Wi-Fi adapters do not connect from a browser), it goes into the OBD-II socket under the steering wheel and not the cigarette lighter, and the ignition must be on. On iPhone connecting is a trial only, not supported, and it may not connect at all.',
      'تلات حاجات بتحكم الموضوع: الوصلة لازم بلوتوث BLE 4.0 أو أحدث بشريحة أصلية (الكلاسيك 2.0/3.0 والواي فاي مش بتتصل من المتصفح)، وتركب في فيشة OBD-II تحت الطارة مش في ولاعة السجاير، والكونتاكت لازم يكون مفتوح. وعلى الآيفون الاتصال تجربة بس ومش مدعوم، وممكن ميتوصلش خالص.'),
    chips: ['read', 'caps']
  }));

  add('mode06', ['مود 6', 'مود٦', 'mode 06', 'mode 6'], () => ({
    text: T('Mode 06 is the car reporting its own on-board test results per component, with a value and a limit. It is not a fault code: it shows how close a component is to failing its own test.',
      'مود ٦ هو إن العربية بتقولك نتايج اختباراتها الداخلية لكل مكوّن، بقيمة وحد. ده مش كود عطل: بيوريك المكوّن قرب من حد الفشل قد إيه.'),
    chips: ['sev', 'start']
  }));

  add('mil', ['لمبة المحرك', 'لمبة الموتور', 'مصباح المحرك', 'check engine', 'اللمبة شغالة', 'لمبة'], () => ({
    text: T('A steady engine light means the computer stored a fault and you can read it. A flashing light means stop: a misfire is dumping raw fuel into the catalyst.',
      'اللمبة الثابتة معناها الكمبيوتر خزّن عطل وتقدر تقراه. اللمبة اللي بتومض معناها قف: فيه ميسفاير بيرمي بنزين خام على الكاتاليزر.'),
    chips: ['أبدأ بإيه؟', 'فيه كود خطير؟'], state: 'alert'
  }));

  add('fuel-use', ['بتاكل بنزين', 'استهلاك البنزين', 'صرفية', 'fuel use', 'economy'], () => ({
    text: T('Fuel use is a live reading, not a fault. Look at the fuel trims first: a large positive trim means the engine is adding fuel to cover a leak or a weak sensor, which shows up as heavy use. The trip record in the app keeps the average.',
      'استهلاك البنزين قراءة حية مش عطل. بص على تصحيح الوقود الأول: تصحيح موجب كبير معناه إن المحرك بيزوّد بنزين يعوّض تسريب أو حساس ضعيف، وده بيبان استهلاك عالي. وسجل الرحلات في التطبيق بيحفظ المتوسط.'),
    chips: ['trim', 'maf']
  }));

  add('freeze', ['فريز', 'freeze', 'اطار التجميد', 'إطار التجميد', 'frame'], () => ({
    text: T('The freeze frame is a photo of the readings at the moment the fault was stored: speed, load, temperature, fuel trim. It tells you under which conditions the fault happened.',
      'إطار التجميد صورة للقراءات لحظة تخزين العطل: السرعة، الحمل، الحرارة، تصحيح الوقود. بيقولك العطل حصل في أنهي ظروف.'),
    chips: ['start', 'causes']
  }));

  add('not-sure', ['مش عارف', 'مش فاهم', 'وضح', 'اشرح', 'explain', 'مش عارف اسال ايه', 'مش عارف أسأل إيه', 'اسال ايه', 'أسأل إيه', 'مش متأكد', 'what should i ask'], () => ({
    text: T('Say it in your own words and I will match it to something I know: a code, a cause, a live reading, clearing, or the connection. If it is not in the app, I will tell you instead of inventing an answer.',
      'قولها بكلامك وأنا هوصّلها لحاجة أعرفها: كود، سبب، قراءة حية، مسح، أو التوصيل. ولو مش موجودة في التطبيق هقولك، مش هخترع إجابة.'),
    chips: ['start', 'trim', 'conn']
  }));


  /* ---- symptom → systems → codes → causes → test ----
     Built only from what the library already holds: a symptom names the systems it touches, the systems
     give the codes the library says produce that symptom, and those codes carry the weighted causes and
     the verification tests. Every answer says which codes and systems it reasoned from, and when the
     library has nothing for the symptom it says so instead of guessing. */
  const SYM = [
    { id: 'misfire', systems: ['engine'],
      keys: ['رجه', 'رجة', 'بترعش', 'بترجف', 'تنتيش', 'تقطيع', 'بيسقط', 'ميسفاير', 'خشن', 'بيرتل', 'مش مظبوط', 'misfire', 'shake', 'rough idle'],
      codes: ['P0300', 'P0301', 'P0302', 'P0303', 'P0304', 'P0305', 'P0306', 'P0171', 'P0172'],
      causes: ['plug', 'coil', 'inj_dirty', 'compression', 'vacuum', 'maf_dirty'] },
    { id: 'overheat', systems: ['engine'],
      keys: ['سخونه', 'سخونة', 'بيسخن', 'حراره عاليه', 'حرارة عالية', 'الميه بتغلي', 'المية بتغلي', 'سخن', 'مؤشر الحراره', 'مؤشر الحرارة', 'overheat', 'hot'],
      codes: ['P0217', 'P0128', 'P0117', 'P0118', 'P0480', 'P0481', 'P2183'],
      causes: ['thermo', 'coolant', 'fan', 'ect'] },
    { id: 'nostart', systems: ['engine', 'network'],
      keys: ['مش بيدور', 'مش بتدور', 'مش عارف ادور', 'مارش', 'الكونتاكت', 'بطاريه', 'بطارية', 'no start', 'crank'],
      codes: ['P0335', 'P0336', 'P0340', 'P0341', 'P0562', 'P0563', 'P0625', 'P0650'],
      causes: ['batt', 'terminal', 'crank', 'cam', 'alt'] },
    { id: 'weak', systems: ['engine'],
      keys: ['مفيش سحب', 'بيسحب', 'ضعيف', 'بطه', 'بطة', 'تعليق', 'مش بيسحب', 'تسارع', 'weak', 'no power', 'sluggish'],
      codes: ['P0087', 'P0299', 'P0234', 'P0101', 'P0102', 'P0171', 'P0420'],
      causes: ['fuel_press', 'maf_dirty', 'vacuum', 'cat', 'thermo'] },
    { id: 'fueluse', systems: ['engine'],
      keys: ['بتاكل بنزين', 'استهلاك', 'صرفيه', 'صرفية', 'بنزين كتير', 'fuel use', 'economy'],
      codes: ['P0171', 'P0172', 'P0101', 'P0420', 'P0455', 'P0133'],
      causes: ['o2_up', 'maf_dirty', 'inj_dirty', 'thermo', 'tyre_low'] },
    { id: 'smoke', systems: ['engine'],
      keys: ['دخان', 'دخنه', 'دخنة', 'بيطلع دخان', 'smoke'],
      codes: ['P0172', 'P0300', 'P0420', 'P0524', 'P0011'],
      causes: ['inj_dirty', 'compression', 'cat', 'vacuum'] },
    { id: 'oil', systems: ['engine'],
      keys: ['بياكل زيت', 'زيت ناقص', 'نقص زيت', 'oil'],
      codes: ['P0524', 'P0011', 'P0012'],
      causes: ['compression', 'vacuum'] },
    { id: 'gearbox', systems: ['tcm'],
      keys: ['الفتيس', 'بينقل', 'نقله', 'نقلة', 'غيار', 'نتعه', 'نتعة', 'تأخير', 'بيزحلق', 'gearbox', 'transmission', 'shift'],
      codes: ['P0700', 'P0706', 'P0715', 'P0720', 'P0730', 'P0740', 'P0741', 'P0750', 'P0755', 'P0760', 'P0765', 'P0770'],
      causes: ['atf', 'shift_sol', 'tcc', 'wiring'] },
    { id: 'brakes', systems: ['abs'],
      keys: ['فرامل', 'الفرامل', 'دواسه الفرامل', 'دواسة الفرامل', 'abs', 'بترعش في الفرامل', 'brake'],
      codes: ['C0035', 'C0040', 'C0050', 'C0055', 'C0110', 'C0121', 'C0131', 'P0571'],
      causes: ['brake_sw', 'wheel_sens', 'tone_ring', 'abs_pump'] },
    { id: 'charging', systems: ['engine'],
      keys: ['مش بتشحن', 'الدينامو', 'لمبه البطاريه', 'لمبة البطارية', 'البطاريه بتنام', 'charging', 'alternator'],
      codes: ['P0562', 'P0563', 'P0620', 'P0625', 'P0650'],
      causes: ['batt', 'alt', 'terminal'] },
    { id: 'electric', systems: ['bcm', 'network'],
      keys: ['كهربا', 'انوار', 'أنوار', 'لمبات', 'بتقطع', 'الاناره', 'الإضاءة', 'electrical', 'lights'],
      codes: ['U0100', 'U0140', 'U0155', 'U0164', 'B1000', 'P0562'],
      causes: ['wiring', 'terminal', 'mod_pwr', 'batt'] },
    { id: 'emissions', systems: ['engine'],
      keys: ['عادم', 'رشه', 'رشة', 'كاتاليزر', 'انبعاثات', 'فحص الانبعاثات', 'emissions', 'exhaust'],
      codes: ['P0420', 'P0430', 'P0401', 'P0440', 'P0442', 'P0455', 'P0496', 'P0133'],
      causes: ['cat', 'exh_leak', 'o2_down', 'evap', 'egr'] },
    { id: 'ac', systems: ['hvac'],
      keys: ['تكييف', 'مكيف', 'مش بيبرد', 'الفريون', 'ac', 'air conditioning'],
      codes: ['P0532', 'P0533', 'P0645', 'B1421'],
      causes: ['hvac_act', 'wiring'] },
    { id: 'steering', systems: ['eps'],
      keys: ['دركسيون', 'الدركسيون', 'باور', 'تقيل في الدركسيون', 'steering'],
      codes: ['C1511', 'C1512', 'U0131', 'P0569'],
      causes: ['steer_sens', 'eps_motor', 'wiring'] },
    { id: 'evcharge', systems: ['ev'],
      keys: ['مش بيشحن', 'الشحن', 'الشاحن', 'مدى', 'بطاريه الكهربا', 'بطارية الكهربا', 'شحن بطيء', 'charge', 'charging ev'],
      codes: ['P0A0A', 'P0A0D', 'P0AA6', 'P0A93', 'P0A94', 'P0A95', 'P0D25', 'P0AFA'],
      causes: ['hv_charger', 'hv_contactor', 'hv_insul', 'hv_cool', 'hv_dcdc'] },
    { id: 'evpower', systems: ['ev'],
      keys: ['العربيه الكهربا', 'العربية الكهربا', 'ضعف في الكهربا', 'مش بتسحب الكهربا', 'ev power'],
      codes: ['P0A0A', 'P0A78', 'P0A7A', 'P0AFA', 'P0A80'],
      causes: ['hv_inverter', 'hv_pack', 'hv_sensor', 'hv_wiring'] }
  ];
  const SYS_AR = { engine: 'المحرك', tcm: 'الفتيس', abs: 'الفرامل و ABS', srs: 'الوسائد الهوائية', bcm: 'الهيكل والكهربا', network: 'شبكة الاتصال', ev: 'منظومة الكهربا', hvac: 'التكييف', eps: 'الدركسيون', tpms: 'الكاوتش' };
  const SYM_KEYS = (() => {
    const out = [];
    SYM.forEach((s) => s.keys.forEach((k) => out.push([normalize(k), s])));
    return out.sort((a, b) => b[0].length - a[0].length);
  })();
  function symMatch(text) {
    const n = ' ' + normalize(text) + ' ';
    let best = null, bestScore = 0;
    SYM.forEach((s) => {
      let sc = 0;
      s.keys.forEach((k) => {
        const kk = normalize(k);
        if (kk && n.indexOf(kk) >= 0) sc += kk.indexOf(' ') >= 0 ? 3 : 2;
      });
      if (sc > bestScore) { bestScore = sc; best = s; }
    });
    return { sym: best, score: bestScore };
  }
  function codeLine(code) {
    const i = info(code);
    const known = !!(SAD.DTC && SAD.DTC[code]);
    return { code, known, sev: i.sev || 2, ar: i.ar || code, en: i.en || code };
  }
  function symAnswer(sym) {
    const all = scan().map((d) => String(d.code || '').toUpperCase());
    const inScan = all.filter((c) => sym.codes.indexOf(c) >= 0);
    const libCodes = sym.codes.filter((c) => SAD.DTC && SAD.DTC[c]).slice(0, 5).map(codeLine);
    const useCodes = inScan.length ? inScan.slice(0, 4).map(codeLine) : libCodes;
    const fromScan = inScan.length > 0;
    const causeIds = [];
    useCodes.forEach((c) => {
      ((SAD.DTC && SAD.DTC[c.code] && SAD.DTC[c.code].causes) || []).forEach(([id, w]) => {
        const at = causeIds.find((x) => x.id === id);
        if (at) at.w = Math.max(at.w, w); else causeIds.push({ id, w });
      });
    });
    sym.causes.forEach((id, n) => { if (!causeIds.some((x) => x.id === id)) causeIds.push({ id, w: 45 - n * 5 }); });
    const ranked = causeIds.map((x) => ({ id: x.id, w: x.w, c: (SAD.CAUSES || {})[x.id] })).filter((x) => x.c).sort((a, b) => b.w - a.w).slice(0, 3);
    const top = ranked[0];
    const codeListAr = useCodes.map((c) => c.code + ' (' + c.ar + ')').join(' · ');
    const codeListEn = useCodes.map((c) => c.code + ' (' + c.en + ')').join(' · ');
    const sysAr = sym.systems.map((x) => SYS_AR[x] || x).join(' و');
    const headAr = fromScan
      ? 'العرض اللي وصفته بيخص ' + sysAr + '. في الفحص اللي على الشاشة لقيت ' + codeListAr + '، فالرد ده مبني على الأكواد دي بالظبط.'
      : 'العرض اللي وصفته بيخص ' + sysAr + '. المكتبة بتقول إن الأكواد اللي بتعمل العرض ده هي: ' + codeListAr + '. ومفيش ولا واحد منها في الفحص اللي على الشاشة دلوقتي.';
    const headEn = fromScan
      ? 'That symptom touches ' + sym.systems.join(', ') + '. Your open scan has ' + codeListEn + ', so this answer is built on those codes.'
      : 'That symptom touches ' + sym.systems.join(', ') + '. The library lists these codes for it: ' + codeListEn + '. None of them is in the scan on screen right now.';
    if (!top) {
      return { text: T(headEn + ' The library has no cause list for those codes, so nothing is guessed here.', headAr + ' المكتبة مالها قايمة أسباب للأكواد دي، فمفيش تخمين هنا.'), chips: ['start', 'sev'], state: 'talk' };
    }
    const tailAr = fromScan
      ? ' أرجح سبب: ' + top.c.ar + '. الاختبار: ' + top.c.test.ar
      : ' لو الفحص مفيهوش كود من دول، يبقى السبب غالبًا ميكانيكي مش كهربائي، والاختبار اللي بعد كده هو اللي يحكم. أرجح سبب في المكتبة: ' + top.c.ar + '، والاختبار: ' + top.c.test.ar;
    const tailEn = fromScan
      ? ' Likeliest cause: ' + top.c.en + '. Test: ' + top.c.test.en
      : ' With no matching code in the scan, the cause is more likely mechanical than electrical, and only the next test decides. The library ranks ' + top.c.en + ' first, and its test is: ' + top.c.test.en;
    return { text: T(headEn + tailEn, headAr + tailAr), chips: ['causes', 'test', 'sev'], state: 'talk', codes: useCodes.map((c) => c.code) };
  }

  const TOPICS = ['start', 'sev', 'causes', 'test', 'clear', 'ready', 'trim', 'conn'];

  function score(text) {
    const n = ' ' + normalize(text) + ' ';
    return L.map((it) => {
      let s = 0;
      it.keys.forEach((k) => {
        if (!k) return;
        if (n.indexOf(' ' + k + ' ') >= 0) s += k.indexOf(' ') >= 0 ? 3 : 2;
        else if (k.length >= 4 && n.indexOf(k) >= 0) s += 1;
      });
      return { it, s };
    }).sort((a, b) => b.s - a.s);
  }

  /* the one door: text in, an answer out. source is 'text' today, 'voice' later. */
  SAD.askMech = {
    normalize,
    topics: () => TOPICS.map(chip),
    /* the phrase table, for the voice matcher: every known way of asking each question */
    phrases: () => L.map((x) => ({ id: x.id, keys: x.keys.slice() })),
    normalize: normalize,
    chipLabel: (k) => chip(k),
    ask(text, opts) {
      opts = opts || {};
      if (SAD.track) { SAD.track.action('ask_mech'); SAD.track.use('ai'); }
      const q = String(text || '').trim();
      if (!q) return { text: T('Ask me anything about the codes, the causes or the readings on screen.', 'اسألني أي حاجة عن الأكواد أو الأسباب أو القراءات اللي على الشاشة.'), chips: TOPICS.slice(0, 3).map(chip), state: 'listen', id: 'empty' };
      const ranked = score(q);
      const best = ranked[0];
      const wantsCode = codeToken(normalize(q));
      /* a bare code is always a code question, even if the words are thin */
      if (wantsCode && (best.s < 2 || best.it.id === 'code')) {
        const out = L.find((x) => x.id === 'code').build(normalize(q));
        if (out) return Object.assign({ id: 'code', state: 'talk' }, out);
      }
      if (best.s >= 2) {
        const out = best.it.build(normalize(q));
        if (out) return Object.assign({ id: best.it.id, state: out.state || 'talk' }, out);
      }
      /* a described symptom: build the chain symptom -> systems -> codes -> causes -> test */
      const sm = symMatch(q);
      if (sm.sym && sm.score >= 2) {
        const out = symAnswer(sm.sym);
        return Object.assign({ id: 'symptom:' + sm.sym.id, state: out.state || 'talk' }, out);
      }
      /* no confident match: say so, and offer the nearest questions it does know */
      const near = TOPICS.filter((t) => ranked.slice(0, 4).some((r) => r.it.build && r.it.build(normalize(chip(t))))).slice(0, 2);
      const symNear = SYM.filter((x) => x.keys.some((k) => normalize(q).indexOf(normalize(k).slice(0, 3)) >= 0)).slice(0, 2).map((x) => x.keys[0]);
      const chips = (near.length ? near : TOPICS.slice(0, 2)).map(chip).concat(symNear);
      return {
        id: 'unknown', state: 'think',
        text: T('I do not have a sure answer for that. What I know well: the codes and their level, the likely causes and the first test, clearing and readiness, the live readings, and the connection. Try one of these:',
          'مفيش عندي إجابة مؤكدة على ده. اللي أعرفه كويس: الأكواد ومستواها، والأسباب المحتملة وأول اختبار، والمسح والجاهزية، والقراءات الحية، والتوصيل. جرّب واحدة من دول:'),
        chips
      };
    }
  };
})();
