/* The car list: one screen, one list. This replaces the old compatibility screen, and the
   compatibility content now lives inside each car's card, so there is no second list that can
   disagree with the first.
   Honesty rules that are built into the code, not just the copy:
   - a function's status is the only thing that says the app can do something on that car, and
     "tested" can only come from this user's own recorded test on this device;
   - a field we do not stand behind is absent from the record, never rendered as "unknown";
   - no horsepower, no fuel figures, no prices, and no per-model fault list anywhere on this screen.
   The Arabic names below are search aliases only. They are never displayed, because the list keeps
   the maker's own spelling and two spellings of the same car would be a second, weaker source. */
(function () {
  const SAD = window.SAD, V = SAD.views, C = SAD.COMPAT;
  if (!C) return;
  const T = SAD.T, $ = SAD.$, $$ = SAD.$$, esc = SAD.esc;
  const PAGE = 40;
  const num = (x) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(x) : String(x));
  const iso = (s) => '\u2066' + s + '\u2069';

  /* search aliases: Arabic names a mechanic would type, mapped to nothing but search */
  const MAKE_AR = {
    'Toyota': 'تويوتا', 'Hyundai': 'هيونداي', 'Kia': 'كيا', 'Nissan': 'نيسان', 'Chevrolet': 'شيفروليه',
    'Fiat': 'فيات', 'Renault': 'رينو', 'Peugeot': 'بيجو', 'Skoda': 'سكودا', 'Volkswagen': 'فولكس فولكسفاجن',
    'Mercedes-Benz': 'مرسيدس', 'BMW': 'بي ام دبليو', 'Audi': 'اودي', 'Mitsubishi': 'ميتسوبيشي',
    'Suzuki': 'سوزوكي', 'Honda': 'هوندا', 'Mazda': 'مازدا', 'Ford': 'فورد', 'Isuzu': 'ايسوزو',
    'Daewoo': 'دايو', 'Lada': 'لادا', 'Speranza': 'سبيرانزا', 'Brilliance': 'بريليانس', 'JAC': 'جاك',
    'Changan': 'تشانجان', 'MG': 'ام جي', 'Geely': 'جيلي', 'Chery': 'شيري', 'GWM': 'جريت وول',
    'Haval': 'هافال', 'Jeep': 'جيب', 'Subaru': 'سوبارو', 'Volvo': 'فولفو', 'Seat': 'سيات', 'Opel': 'اوبل',
    'Citroen': 'سيتروين', 'BAIC': 'بايك', 'BYD': 'بي واي دي', 'Jaecoo': 'جايكو', 'Jetour': 'جيتور',
    'Lexus': 'ليكسوس', 'Land Rover': 'لاند روفر', 'Dodge': 'دودج', 'GMC': 'جي ام سي', 'Cadillac': 'كاديلاك',
    'Tesla': 'تيسلا', 'Mini': 'ميني', 'Alfa Romeo': 'الفا روميو', 'Tank': 'تانك', 'Neta': 'نيتا',
    'Omoda': 'اومودا', 'XPeng': 'اكس بنج', 'Zeekr': 'زيكر', 'IM': 'اي ام', 'Deepal': 'ديبال',
    'Avatr': 'افاتار', 'DFSK': 'دي اف اس كي', 'Dongfeng': 'دونغ فينغ', 'Exeed': 'اكسيد',
    'Forthing': 'فورثينج', 'JMC': 'جي ام سي', 'Kaiyi': 'كايي', 'Maxus': 'ماكسوس', 'ROX': 'روكس',
    'Soueast': 'سويست'
  };
  const MODEL_AR = {
    'corolla': 'كورولا', 'elantra': 'النترا', 'cerato': 'سيراتو', 'sunny': 'صني', 'aveo': 'افيو',
    'optra': 'اوبترا', 'lanos': 'لانوس', 'logan': 'لوجان', 'duster': 'داستر', 'octavia': 'اوكتافيا',
    'lancer': 'لانسر', 'verna': 'فيرنا', 'accent': 'اكسنت', 'rio': 'ريو', 'swift': 'سويفت',
    'tiggo 3': 'تيجو 3', 'tiggo 4': 'تيجو 4', 'tiggo 7': 'تيجو 7', 'tiggo 8': 'تيجو 8',
    'astra': 'استرا', 'golf': 'جولف', 'punto': 'بونتو', 'tipo': 'تيبو', 'shahin (131)': 'شاهين',
    'siena': 'سيينا', 'picanto': 'بيكانتو', 'sportage': 'سبورتاج', 'tucson': 'توسان', 'creta': 'كريتا',
    'sentra': 'سنترا', 'tiida': 'تيدا', 'passat': 'باسات', 'jetta': 'جيتا', 'tiguan': 'تيجوان',
    'polo': 'بولو', 'focus': 'فوكس', 'fiesta': 'فييستا', 'emgrand 7': 'امجراند', 'coolray': 'كولراي',
    'symbol': 'سيمبول', 'fluence': 'فلوانس', 'megane': 'ميجان', 'sandero': 'سانديرو', 'captur': 'كابتشر',
    'koleos': 'كوليوس', 'niva': 'نيفا', 'granta': 'جرانتا', 'matiz': 'ماتيز', 'nubira': 'نوبيرا',
    'tempra': 'تمبرا', 'bravo': 'برافو', 'linea': 'لينيا', 'panda': 'باندا', 'ducato': 'دوكاتو',
    'sprinter': 'سبرينتر', 'vito': 'فيتو', 'cherokee': 'شيروكي', 'wrangler': 'رانجلر', 'compass': 'كومباس',
    'grand cherokee': 'جراند شيروكي', 'patrol': 'باترول', 'navara': 'نافارا', 'hilux': 'هايلوكس',
    'fortuner': 'فورتشنر', 'camry': 'كامري', 'yaris': 'ياريس', 'rush': 'راش', 'hiace': 'هاييس',
    'rav4': 'راف فور', 'pajero': 'باجيرو', 'attrage': 'اتريج', 'x-trail': 'اكس تريل', 'qashqai': 'قشقاي',
    'alsvin': 'السفين', 'eado': 'ايدو', 'zeta': 'زيتا', 'dolphin': 'دولفين', 'seal': 'سيل',
    'atto 3 (yuan plus)': 'اتو 3', 'f3': 'اف 3', 'zs': 'زد اس', 'hs': 'اتش اس', 'arrizo 5': 'اريزو',
    'elantra ad': 'النترا', 'tiggo 9': 'تيجو 9', 'tiggo 5x': 'تيجو 5', 'arrizo 6': 'اريزو 6'
  };

  /* Arabic search: strip the diacritics, then fold the letters that people type either way */
  const norm = (s) => String(s || '').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640\u200c\u200d]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
    .trim();

  let IDX = null;
  function index() {
    if (IDX && IDX.n === C.list.length) return IDX;
    const map = new Map();
    C.list.forEach((c) => {
      const al = [MAKE_AR[c.make] || '', MODEL_AR[String(c.model).toLowerCase()] || ''].join(' ');
      map.set(c.id, { h: norm([c.make, c.model, al].join(' ')), s: norm(c.make + ' ' + c.model) });
    });
    IDX = { n: C.list.length, map: map };
    return IDX;
  }
  const YR = /^(19|20)[0-9]{2}$/;

  /* The notes that shipped with the first three packs are English only. The card is read by a
     mechanic in Arabic, so each one gets its Arabic sentence here; nothing new is claimed in the
     translation, and a note with no translation falls back to the English rather than to silence. */
  /* the protocol line, in Arabic, beside the English it translates. Latin protocol names stay
     Latin and are isolated, because that is what is printed on the adapter's own box. */
  const PROTO_AR = {
    'ISO 15765-4 CAN 11-bit 500 kbps (typical, confirm on the car)': '<bdi dir="ltr">ISO 15765-4 CAN</bdi>، <bdi dir="ltr">11</bdi> بت، <bdi dir="ltr">500</bdi> كيلوبت (النوع الشائع، اتأكد على العربية)',
    'ISO 14230 KWP2000 or ISO 9141-2 (older cars, confirm on the car)': '<bdi dir="ltr">ISO 14230 KWP2000</bdi> أو <bdi dir="ltr">ISO 9141-2</bdi> (عربيات أقدم، اتأكد على العربية)',
    'UDS over CAN, manufacturer-specific: the app reads what that protocol exposes, and says so when a reading is not available': '<bdi dir="ltr">UDS</bdi> على <bdi dir="ltr">CAN</bdi> بنظام الشركة: التطبيق بيقرأ اللي البروتوكول ده بيعرضه، وبيقولك لما قراءة تبقى مش متاحة'
  };
  SAD.carsProto = function (c) {
    if (!c || !c.protocol) return '';
    if (SAD.lang !== 'ar') return SAD.esc(c.protocol);
    return PROTO_AR[c.protocol] || SAD.esc(c.protocol);
  };
  const NOTE_AR = {
    "UDS over CAN, manufacturer-specific: the app reads what that protocol exposes, and says so when a reading is not available": "بيتكلم UDS على CAN بنظام الشركة: التطبيق بيقرأ اللي البروتوكول ده بيعرضه، وبيقولك لما قراءة تبقى مش متاحة.",
    "Battery-electric sedan": "كهربائية بالكامل، سيدان",
    "Battery-electric SUV": "كهربائية بالكامل، SUV",
    "Battery-electric compact SUV": "كهربائية بالكامل، SUV صغيرة",
    "Battery-electric large SUV": "كهربائية بالكامل، SUV كبيرة",
    "Battery-electric hatch": "كهربائية بالكامل، هاتشباك",
    "Battery-electric small hatch": "كهربائية بالكامل، هاتشباك صغيرة",
    "Battery-electric shooting brake": "كهربائية بالكامل، شوتينج بريك",
    "Sold in Egypt. Year range and engine are approximate: confirm them on the car before relying on them.": "بتتباع في مصر. السنة والمحرك تقريبيين: اتأكد منهم على العربية قبل ما تعتمد عليهم.",
    "Sold in Egypt. Approximate year range.": "بتتباع في مصر. السنة تقريبية.",
    "Sold in Egypt. Standard OBD-II for the engine side.": "بتتباع في مصر. OBD-II العادي بيغطي ناحية المحرك.",
    "Hybrid or plug-in versions of this model exist in some markets. Confirm which variant the car is before relying on OBD support; the app does not promise hybrid-system access.": "فيه نسخ هجين أو قابلة للشحن من الموديل ده في أسواق تانية. اتأكد العربية أنهي نسخة قبل ما تعتمد على دعم OBD، والتطبيق مش بيوعد بالوصول لنظام الهجين.",
    "Older or diesel versions may use K-line rather than CAN. Confirm the protocol on the car before relying on a CAN-only adapter.": "النسخ الأقدم أو الديزل ممكن تستخدم K-line بدل CAN. اتأكد من البروتوكول على العربية قبل ما تعتمد على وصلة CAN بس.",
    "Standard OBD-II emission services may not exist on a battery-electric car. Reaching battery/motor data needs manufacturer-specific protocols (UDS) and documentation that this app does not include.": "خدمات OBD-II العادية ممكن ما تكونش موجودة في عربية كهربا. الوصول لبيانات البطارية والموتور محتاج بروتوكولات الشركة (UDS) ووثائق التطبيق مش بيملكها.",
    "Sold in Egypt. Engine side only for standard OBD-II.": "بتتباع في مصر. OBD-II العادي بيوصل لناحية المحرك بس.",
    "Sold in Egypt. Manufacturer data for the battery and charging.": "بتتباع في مصر. بيانات البطارية والشحن عند الشركة بس.",
    "Sold in Egypt. Standard OBD-II reaches the engine controller only.": "بتتباع في مصر. OBD-II العادي بيوصل لكمبيوتر المحرك بس.",
    "Sold in Egypt. No generic battery-health reading.": "بتتباع في مصر. مفيش قراءة عامة لحالة البطارية.",
    "Sold in Egypt. Expect body/chassis/network codes at best.": "بتتباع في مصر. أحسن حاجة تتوقعها أكواد الجسم والشاسيه والشبكة.",
    "Common in Egypt. Standard OBD-II for the engine side.": "منتشرة في مصر. OBD-II العادي بيغطي ناحية المحرك.",
    "Sold in Egypt. Approximate year range; confirm on the car.": "بتتباع في مصر. السنة تقريبية: اتأكد على العربية.",
    "Sold in Egypt in small numbers. Engine side only for standard OBD-II.": "بتتباع في مصر بأعداد قليلة. OBD-II العادي بيوصل لناحية المحرك بس.",
    "Very common in Egypt. Earlier cars may use K-line/KWP: a CAN-only BLE adapter may not connect. Check protocol on the car first.": "منتشرة جداً في مصر. العربيات الأقدم ممكن تستخدم K-line/KWP، والوصلة اللي بتشتغل CAN بس ممكن ما تتوصلش. اتأكد من البروتوكول الأول.",
    "Generic emission services expected via standard OBD-II; body/ABS/SRS modules unverified.": "خدمات الانبعاثات العادية متوقعة عبر OBD-II، أما وحدات الجسم والفرامل والوسادة الهوائية فغير مؤكدة.",
    "Generic emission services expected via standard OBD-II; other modules unverified.": "خدمات الانبعاثات العادية متوقعة عبر OBD-II، والوحدات التانية غير مؤكدة.",
    "Engine side may answer standard OBD-II; the hybrid system needs OEM-level access. Treat as unverified.": "ناحية المحرك ممكن ترد على OBD-II العادي، أما نظام الهجين فمحتاج مستوى الشركة. اعتبره غير مؤكد.",
    "Widely supported by generic OBD-II tools.": "مدعومة على نطاق واسع بأدوات OBD-II العادية.",
    "Diesel PIDs differ (no O2 trims like petrol).": "قراءات الديزل مختلفة (مفيش تصحيح أكسجين زي البنزين).",
    "Older Verna may use K-line.": "الفيرنا الأقدم ممكن تستخدم K-line.",
    "Gateway may restrict some modules; verify.": "ممكن يكون فيه بوابة بتمنع بعض الوحدات: اتأكد.",
    "Many Egyptian Optra cars are older; protocol may be K-line.": "كتير من الأوبترا في مصر أقدم، والبروتوكول ممكن يكون K-line.",
    "Old OBD generation; often not fully J1979. Treat as unverified.": "جيل OBD قديم، وغالباً مش J1979 بالكامل. اعتبره غير مؤكد.",
    "Very old; may have no usable OBD port.": "قديمة جداً: ممكن مايكونش فيها منفذ OBD شغال.",
    "Some Renault models use a K-line for non-engine modules.": "بعض موديلات رينو بتستخدم K-line للوحدات اللي برة المحرك.",
    "VAG cars use manufacturer protocols (UDS/KWP) for non-engine modules.": "عربيات مجموعة فولكس بتستخدم بروتوكولات الشركة (UDS/KWP) للوحدات اللي برة المحرك.",
    "Sold in Egypt by Mansour/Man Dream (the Dolphin is rebranded Dolphin Surf here). Electric cars are not required to expose engine OBD-II data: expect body/chassis/network codes at best, never battery health.": "بتتباع في مصر عن طريق منصور/مان دريم (الدولفين اسمه هنا Dolphin Surf). العربيات الكهربا مش ملزمة تعرض بيانات OBD-II للمحرك: توقع أكواد الجسم والشاسيه والشبكة بس، وعمرها ما هتديك حالة البطارية.",
    "The Song Plus EV, rebranded Sealion 6 EV for Egypt. Battery state of charge and cell data are manufacturer data, not generic OBD-II.": "السيلون 6 EV هو نفسه سونج بلس EV في مصر. حالة شحن البطارية وبيانات الخلايا عند الشركة، مش OBD-II عادي.",
    "Plug-in hybrid: the petrol engine side can expose standard OBD-II; the high-voltage side needs manufacturer data.": "هجين قابل للشحن: ناحية محرك البنزين ممكن تعرض OBD-II عادي، أما الجهد العالي فمحتاج بيانات الشركة.",
    "Plug-in hybrid sold in Egypt. Standard OBD-II covers the engine side only.": "هجين قابل للشحن بيتاباع في مصر. OBD-II العادي بيغطي ناحية المحرك بس.",
    "Sold in Egypt as a plug-in hybrid. Battery and motor data are not readable over generic OBD-II.": "بيتباع في مصر كهجين قابل للشحن. بيانات البطارية والموتور مش مقروءة بـOBD-II عادي.",
    "Listed in the Egyptian DM-i line-up. Treat every high-voltage reading as unavailable over generic OBD-II.": "من ضمن موديلات DM-i في مصر. اعتبر أي قراءة جهد عالي غير متاحة على OBD-II عادي.",
    "Sold in Egypt as a plug-in hybrid. Engine side only for standard OBD-II.": "بيتباع في مصر كهجين قابل للشحن. OBD-II العادي بيوصل لناحية المحرك بس.",
    "One of the most registered EVs in Egypt in late 2026. No generic OBD-II requirement on electric cars: expect body/chassis/network codes only.": "من أكتر الكهربا المسجلة في مصر في آخر ٢٠٢٦. مفيش إلزام على العربيات الكهربا بـOBD-II: توقع أكواد الجسم والشاسيه والشبكة بس.",
    "Sold in Egypt by Abu Ghali Motors. Battery health is not available over generic OBD-II.": "بتتباع في مصر عن طريق أبو غالي موتورز. حالة البطارية مش متاحة على OBD-II عادي.",
    "Plug-in hybrid version. Engine side only for standard OBD-II.": "نسخة هجين قابلة للشحن. OBD-II العادي بيوصل لناحية المحرك بس.",
    "Range-extender version: the petrol engine drives a generator. Standard OBD-II may reach the engine controller only.": "نسخة ممدد المدى: محرك البنزين بيشغل مولد. OBD-II العادي ممكن يوصل لكمبيوتر المحرك بس.",
    "Sold in Egypt by EIT. Battery and charging data are manufacturer-specific.": "بتتباع في مصر عن طريق EIT. بيانات البطارية والشحن خاصة بالشركة.",
    "Sold in Egypt. No generic battery-health reading over OBD-II.": "بتتباع في مصر. مفيش قراءة عامة لحالة البطارية على OBD-II.",
    "Sold in Egypt. Expect body/chassis/network codes at best over generic OBD-II.": "بتتباع في مصر. أحسن حاجة على OBD-II عادي أكواد الجسم والشاسيه والشبكة.",
    "Sold in Egypt. High-voltage data needs manufacturer equipment.": "بتتباع في مصر. بيانات الجهد العالي محتاجة أجهزة الشركة.",
    "Sold in Egypt by Raya Auto. Battery and charging data are not generic OBD-II.": "بتتباع في مصر عن طريق رية أوتو. بيانات البطارية والشحن مش OBD-II عادي.",
    "Launched in Egypt. Treat battery data as manufacturer-only.": "اتطلقت في مصر. اعتبر بيانات البطارية عند الشركة بس.",
    "Sold in Egypt. No battery-health figure over generic OBD-II.": "بتتباع في مصر. مفيش رقم لحالة البطارية على OBD-II عادي.",
    "Range-extender version sold in Egypt. Engine side only for standard OBD-II.": "نسخة ممدد المدى بتتباع في مصر. OBD-II العادي بيوصل لناحية المحرك بس.",
    "IM Motors, launched in Egypt by Mansour. Battery data is manufacturer-only.": "IM موتورز، اتطلقت في مصر عن طريق منصور. بيانات البطارية عند الشركة بس.",
    "Sold in Egypt by Al-Sharif group. Engine side only for standard OBD-II.": "بتتباع في مصر عن طريق مجموعة الشريف. OBD-II العادي بيوصل لناحية المحرك بس.",
    "Launched in Egypt. Battery data is manufacturer-only.": "اتطلقت في مصر. بيانات البطارية عند الشركة بس.",
    "Sold in Egypt as a low-cost range-extender. Engine side only for standard OBD-II.": "بيتباع في مصر كممدد مدى رخيص. OBD-II العادي بيوصل لناحية المحرك بس.",
    "Chery's electric SUV in Egypt (GB Auto). Battery data is manufacturer-only.": "الكهربا الـSUV من شيري في مصر (جي بي أوتو). بيانات البطارية عند الشركة بس.",
    "Sold in Egypt by Mansour; the cheapest electric hatch on the market. No battery-health figure over generic OBD-II.": "بتتباع في مصر عن طريق منصور، وأرخص هاتشباك كهربا في السوق. مفيش رقم لحالة البطارية على OBD-II عادي.",
    "Sold in Egypt. Battery and charging data are manufacturer-specific.": "بتتباع في مصر. بيانات البطارية والشحن خاصة بالشركة.",
    "Neta, distributed in Egypt by NATCO. Manufacturer data for the battery.": "نيتا، موزعها في مصر NATCO. بيانات البطارية عند الشركة.",
    "Sold in Egypt. Battery data is manufacturer-only.": "بتتباع في مصر. بيانات البطارية عند الشركة بس.",
    "Imported into Egypt, no official dealer network: confirm parts and service before buying. No battery-health reading over generic OBD-II.": "مستوردة لمصر ومفيش وكيل رسمي: اتأكد من قطع الغيار والصيانة قبل الشراء. ومفيش قراءة لحالة البطارية على OBD-II عادي.",
    "Imported into Egypt, no official dealer network. Manufacturer data for the battery.": "مستوردة لمصر ومفيش وكيل رسمي. بيانات البطارية عند الشركة.",
    "Very common in Egypt. Standard OBD-II covers the engine; ABS/SRS/BCM need manufacturer access.": "منتشرة جداً في مصر. OBD-II العادي بيغطي المحرك، والفرامل والوسادة والجسم محتاجين وصول الشركة.",
    "Common in Egypt. Treat the year range and engine as approximate until confirmed on the car.": "منتشرة في مصر. اعتبر السنة والمحرك تقريبيين لحد ما تتأكد على العربية.",
    "Common in Egypt. Approximate year range; confirm on the car.": "منتشرة في مصر. السنة تقريبية: اتأكد على العربية.",
    "Sold in Egypt in small numbers. Engine side only.": "بتتباع في مصر بأعداد قليلة. ناحية المحرك بس.",
    "Sold in Egypt in small numbers. Approximate year range.": "بتتباع في مصر بأعداد قليلة. السنة تقريبية.",
    "Sold in Egypt in small numbers. Standard OBD-II for the engine side.": "بتتباع في مصر بأعداد قليلة. OBD-II العادي لناحية المحرك.",
  };

  const KIND = {
    ice: ['Petrol / diesel', 'بنزين وديزل'],
    ev: ['Electric', 'كهربا'],
    phev: ['Plug-in hybrid', 'هجين قابل للشحن'],
    hev: ['Hybrid', 'هجين']
  };
  const FN = {
    vin: ['VIN', 'VIN'], dtc: ['Codes', 'الأكواد'], live: ['Live data', 'بيانات حية'],
    clear: ['Clear', 'مسح'], oemModules: ['ABS/SRS/BCM…', 'ABS/SRS/BCM…'],
    bidir: ['Bidirectional', 'ثنائي الاتجاه'], coding: ['Coding', 'برمجة'], hv: ['HV system', 'جهد عالي']
  };
  const ST = { tested: ['tested', 'مُختبر'], documented: ['documented', 'موثّق'], unverified: ['unverified', 'غير مؤكد'] };
  const stT = (s) => (ST[s] ? T(ST[s][0], ST[s][1]) : s);
  const stCls = (s) => (s === 'tested' ? 'ok' : s === 'documented' ? 'doc' : 'unk');

  /* engine text is stored in the maker's terms; in Arabic it reads in Arabic words, and the
     number stays isolated so a decimal does not jump to the other end of the line */
  function engT(s) {
    if (!s) return '';
    /* an electric entry used to carry a battery size in brackets. That is a spec we cannot stand
       behind, so it is dropped rather than translated, in both languages. */
    if (/^Battery-electric/i.test(s)) return T('Battery-electric', 'كهربا بالكامل');
    if (SAD.lang !== 'ar') return s;
    let t = s.replace(/Battery-electric/, 'كهربا بالكامل')
      .replace(/plug-in hybrid/i, 'هجين قابل للشحن')
      .replace(/hybrid/i, 'هجين')
      .replace(/turbo/i, 'توربو')
      .replace(/supercharged/i, 'سوبر تشارجد')
      .replace(/petrol/i, 'بنزين')
      .replace(/diesel/i, 'ديزل')
      .replace(/\(approx\.\)/i, '(تقريبي)')
      .replace(/([0-9]+(?:\.[0-9]+)?)\s*L\b/g, function (m, n) { return iso(n) + ' لتر'; });
    return t;
  }
  const years = (c) => (SAD.compatHasYears(c) ? iso(c.from + '-' + c.to) : T('year not stated', 'السنة غير محددة'));

  /* one place that decides what a car's note says in the current language, so the EV screen and
     this one can never show the same car with two different notes */
  SAD.carsNote = function (c) { return c && c.note ? T(c.note, c.noteAr || NOTE_AR[c.note] || c.note) : ''; };

  const state = { q: '', make: '', year: '', kind: '', reach: '', shown: PAGE };
  SAD.carsdbState = state;

  function matches(c, tokens) {
    if (state.make && c.make !== state.make) return false;
    if (state.kind) {
      if (state.kind === 'hyb' ? !(c.kind === 'hev' || c.kind === 'phev') : c.kind !== state.kind) return false;
    }
    if (state.year) {
      const y = Number(state.year);
      if (!(c.from == null || y >= c.from) || !(c.to == null || y <= c.to)) return false;
    }
    if (state.reach) {
      const f = SAD.compatEffective(c);
      if (f[state.reach] !== 'documented' && f[state.reach] !== 'tested') return false;
    }
    if (tokens.length) {
      const h = index().map.get(c.id).h;
      for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i];
        /* a four-digit year typed in the search box is a year, not a word: it matches a car whose
           range covers it, which is how a mechanic actually searches */
        if (YR.test(tk)) {
          const y = Number(tk);
          if (!((c.from == null || y >= c.from) && (c.to == null || y <= c.to))) return false;
        } else if (h.indexOf(tk) < 0) return false;
      }
    }
    return true;
  }

  function filtered() {
    const tokens = norm(state.q).split(' ').filter(Boolean);
    const out = C.list.filter((c) => matches(c, tokens));
    if (tokens.length) {
      const m = index().map;
      out.sort((a, b) => {
        const sa = m.get(a.id).s, sb = m.get(b.id).s;
        const pa = sa.indexOf(tokens[0]) === 0 ? 0 : sa.indexOf(tokens[0]) > 0 ? 1 : 2;
        const pb = sb.indexOf(tokens[0]) === 0 ? 0 : sb.indexOf(tokens[0]) > 0 ? 1 : 2;
        if (pa !== pb) return pa - pb;
        return (a.make + a.model).localeCompare(b.make + b.model);
      });
    }
    return out;
  }

  function ownCar(c) {
    const vs = (SAD.db && SAD.db.vehicles) || [];
    const m = String(c.make).toLowerCase(), mo = String(c.model).toLowerCase();
    return vs.find((v) => String(v.make || '').toLowerCase() === m && String(v.model || '').toLowerCase().indexOf(mo) === 0);
  }

  function card(c) {
    const f = SAD.compatEffective(c);
    const own = ownCar(c);
    const fnChips = C.FUNCS.filter((k) => k !== 'oemModules').map((k) => (f[k] === 'n/a' ? '' :
      `<span class="fnchip ${stCls(f[k])}"><i>${esc(FN[k] ? T(FN[k][0], FN[k][1]) : k)}</i><b>${esc(stT(f[k]))}</b></span>`)).join('');
    const note = SAD.carsNote(c);
    return `<details class="carcard" data-id="${esc(c.id)}">
      <summary>
        <span class="cc-h"><b><bdi dir="ltr">${esc(c.make)}</bdi> <bdi dir="ltr">${esc(c.model)}</bdi></b><span class="cc-y">${years(c)}</span></span>
        <span class="cc-t"><span class="chip k-${esc(c.kind)}">${esc(T(KIND[c.kind][0], KIND[c.kind][1]))}</span><span class="st ${esc(c.status)}">${esc(stT(c.status))}</span></span>
      </summary>
      <div class="cc-body">
        ${c.engine ? `<div class="cc-kv"><span>${T('Engine', 'المحرك')}</span><b>${esc(engT(c.engine))}</b></div>` : ''}
        <div class="cc-kv"><span>${T('Protocol', 'البروتوكول')}</span><b class="ltr">${SAD.carsProto ? SAD.carsProto(c) : esc(c.protocol)}</b></div>
        <div class="cc-fns">${fnChips}</div>
        <div class="cc-kv"><span>${T('Reachable modules', 'وحدات متاحة')}</span><b class="ltr">${esc(c.modules.generic.join(', ') || T('none expected', 'لا يُتوقع'))}</b></div>
        <div class="cc-kv"><span>${T('Needs the maker\'s protocol', 'تحتاج بروتوكول الشركة')}</span><b class="ltr">${esc(c.modules.oem.join(', '))}</b></div>
        ${note ? `<p class="cc-note">${esc(note)}</p>` : ''}
        <p class="cc-warn">${T('ABS, airbag and the body computer need the maker\'s own protocol and a workshop tool. A standard adapter, and this app, cannot reach them on this car or on any car.', 'الفرامل والوسادة الهوائية وكمبيوتر الجسم محتاجين بروتوكول الشركة وأداة ورشة. الوصلة العادية والتطبيق مش بيوصلوهم على العربية دي ولا على أي عربية.')}</p>
        <div class="cc-test">
          <select data-tf="${esc(c.id)}">${C.FUNCS.filter((k) => k !== 'oemModules' && f[k] !== 'n/a').map((k) => `<option value="${k}">${esc(FN[k] ? T(FN[k][0], FN[k][1]) : k)}</option>`).join('')}</select>
          <button class="btn sm" data-tp="${esc(c.id)}">${T('I tested it: it works', 'جرّبته: بيشتغل')}</button>
          <button class="btn sm" data-tc="${esc(c.id)}">${T('Clear my test', 'امسح اختباري')}</button>
        </div>
        <p class="cc-fine">${T('Your test stays on this phone only. It is the only thing that can mark a function as tested.', 'اختبارك بيتخزن على التليفون ده بس، وهو الحاجة الوحيدة اللي تقدر تخلي الوظيفة «مُختبرة».')}</p>
        ${own ? `<a class="cc-own" href="#/car">${T('Your car in the garage', 'عربيتك في الجراج')}: ${esc(own.make)} ${esc(own.model)} ${own.year ? iso(own.year) : ''} ←</a>` : ''}
      </div>
    </details>`;
  }

  function listHtml(rows) {
    const slice = rows.slice(0, state.shown);
    return slice.map(card).join('') +
      (rows.length > slice.length ? `<button class="btn wide" id="cdb-more">${T('Show more', 'شوف أكتر')} (${num(rows.length - slice.length)})</button>` : '');
  }

  function render(root) {
    const list = root && root.querySelector ? root : document;
    const rows = filtered();
    const box = list.querySelector('#cdb-list');
    const openIds = box ? Array.from(box.querySelectorAll('.carcard[open]')).map((d) => d.dataset.id) : [];
    const cnt = list.querySelector('#cdb-count');
    if (box) box.innerHTML = rows.length ? listHtml(rows) : `<div class="cdb-empty"><b>${T('Nothing matches these filters.', 'مفيش حاجة بالمواصفات دي.')}</b><span>${T('Clear a filter, or add your car yourself below.', 'شيل فلتر، أو ضيّف عربيتك بنفسك تحت.')}</span></div>`;
    if (box && openIds.length) openIds.forEach((id) => { const d = box.querySelector('.carcard[data-id="' + id + '"]'); if (d) d.open = true; });
    if (cnt) {
      /* The count is one inline sentence, not a flex row: as flex items the number and its word
         were pushed to opposite ends of the line, and with no results the Arabic zero «٠» sat
         alone looking like a stray dot. Zero now says so in words, and the number never splits
         from the word it belongs to. */
      const n = rows.length;
      const said = n === 0 ? T('No matches', 'مفيش نتايج') : num(n) + ' ' + T(n === 1 ? 'model' : 'models', 'موديل');
      const active = state.q || state.make || state.year || state.kind || state.reach;
      cnt.innerHTML = `<span class="cdb-n">${said}</span>` + (active ? ` <button class="linkbtn" id="cdb-reset">${T('Clear filters', 'امسح الفلاتر')}</button>` : '');
    }
  }

  V.compat = function (root) {
    const makes = Array.from(new Set(C.list.map((c) => c.make))).sort();
    const yrs = []; for (let y = 2027; y >= 1980; y--) yrs.push(y);
    root.innerHTML = `<h1>${T('Cars', 'العربيات')}</h1>
      <p class="cdb-lead">${T(`${C.list.length} models across ${makes.length} makes, all sold in Egypt. The status beside each function is the app's only claim: "documented" means a public standard covers it, "unverified" means no evidence, and "tested" comes only from your own test on your car.`, `${num(C.list.length)} موديل في ${num(makes.length)} ماركة، كلها بتتباع في مصر. الحالة اللي جنب كل وظيفة هي اللي بتقول التطبيق بيعملها على العربية دي ولا لأ: «موثّق» يعني معيار عام، «غير مؤكد» يعني مفيش دليل، و«مُختبر» ما بتيجيش غير من تجربتك إنت.`)}</p>
      <div class="cdb-search">
        <span class="cdb-si">${SAD.icon ? SAD.icon('search') : ''}</span>
        <input id="cdb-q" type="search" autocomplete="off" placeholder="${T('Search make or model', 'ابحث بالماركة أو الموديل')}" value="${esc(state.q)}">
        <button id="cdb-x" class="cdb-x" aria-label="${T('Clear the search', 'امسح البحث')}" ${state.q ? '' : 'hidden'}>×</button>
      </div>
      <div class="cdb-filters">
        <select id="cdb-make"><option value="">${T('All makes', 'كل الماركات')}</option>${makes.map((m) => `<option value="${esc(m)}" ${state.make === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>
        <select id="cdb-year"><option value="">${T('Any year', 'أي سنة')}</option>${yrs.map((y) => `<option value="${y}" ${String(state.year) === String(y) ? 'selected' : ''}>${num(y)}</option>`).join('')}</select>
      </div>
      <div class="cdb-chips">
        <button class="fchip ${state.kind === '' ? 'on' : ''}" data-kind="">${T('All', 'الكل')}</button>
        <button class="fchip ${state.kind === 'ice' ? 'on' : ''}" data-kind="ice">${T('Petrol / diesel', 'بنزين وديزل')}</button>
        <button class="fchip ${state.kind === 'ev' ? 'on' : ''}" data-kind="ev">${T('Electric', 'كهربا')}</button>
        <button class="fchip ${state.kind === 'hyb' ? 'on' : ''}" data-kind="hyb">${T('Hybrid', 'هجين')}</button>
        <button class="fchip sep ${state.reach === 'dtc' ? 'on' : ''}" data-reach="dtc">${T('Reaches codes', 'بيوصل أكواد')}</button>
        <button class="fchip ${state.reach === 'live' ? 'on' : ''}" data-reach="live">${T('Reaches live data', 'بيوصل بيانات حية')}</button>
      </div>
      <div class="cdb-count" id="cdb-count"></div>
      <div id="cdb-list"></div>
      <section class="card cdb-add">
        <h3>${T('Your car is not in the list?', 'عربيتك مش في القائمة؟')}</h3>
        <p class="muted small">${T('Add it yourself: make, model and year. It then works with the scanner, live data, records and reports like any other car.', 'ضيّفها بنفسك: الماركة والموديل والسنة. وبعدها بتشتغل مع الماسح والبيانات الحية والسجلات والتقارير زي أي عربية.')}</p>
        <div class="row wrap"><button class="btn primary" id="cmp-add">${T('Add my car', 'ضيّف عربيتي')}</button><a class="btn" href="#/ev">${T('Electric section', 'قسم الكهربا')}</a></div>
      </section>`;

    const q = $('#cdb-q', root);
    let tm = null;
    const refresh = () => { state.shown = PAGE; render(root); };
    q.addEventListener('input', () => {
      state.q = q.value;
      $('#cdb-x', root).hidden = !q.value;
      clearTimeout(tm);
      tm = setTimeout(() => render(root), 120);
    });
    $('#cdb-x', root).addEventListener('click', () => { state.q = ''; q.value = ''; $('#cdb-x', root).hidden = true; refresh(); q.focus(); });
    $('#cdb-make', root).addEventListener('change', (e) => { state.make = e.target.value; refresh(); });
    $('#cdb-year', root).addEventListener('change', (e) => { state.year = e.target.value; refresh(); });
    $$('.fchip', root).forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.kind !== undefined) state.kind = b.dataset.kind;
      else state.reach = state.reach === b.dataset.reach ? '' : b.dataset.reach;
      $$('.fchip', root).forEach((x) => {
        if (x.dataset.kind !== undefined) x.classList.toggle('on', x.dataset.kind === state.kind);
        else x.classList.toggle('on', x.dataset.reach === state.reach);
      });
      refresh();
    }));
    root.addEventListener('click', (e) => {
      const t = e.target;
      if (t.id === 'cdb-more') { state.shown += PAGE; render(root); return; }
      if (t.id === 'cdb-reset') {
        state.q = ''; state.make = ''; state.year = ''; state.kind = ''; state.reach = '';
        V.compat(root); return;
      }
      const tp = t.getAttribute && t.getAttribute('data-tp');
      const tc = t.getAttribute && t.getAttribute('data-tc');
      if (tp) {
        const sel = root.querySelector(`[data-tf="${tp}"]`);
        const fn = sel ? sel.value : '';
        if (!fn) return;
        const m = (SAD.db.compatTests[tp] = SAD.db.compatTests[tp] || {});
        m[fn] = { result: 'pass', ts: Date.now() };
        SAD.save();
        SAD.toast(T('Saved on this device only', 'حُفظ على هذا الجهاز فقط'));
        render(root);
      }
      if (tc) {
        delete SAD.db.compatTests[tc];
        SAD.save();
        render(root);
      }
    });
    const addBtn = $('#cmp-add', root);
    if (addBtn) addBtn.addEventListener('click', () => SAD.addVehicleDialog());
    render(root);
  };
})();
