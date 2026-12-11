/* The route registry — one table that names every screen in the app.
   A route is: the hash, the English and Arabic titles, the icon, the group it belongs to, and
   the view function that draws it. The home grid, «كل الأدوات», the five tabs and the old-link
   aliases all read this table, so a path is written down once and nowhere else.

   Anything that adds a tool calls SAD.addTile(...) as it always did; that call now lands here. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const byKey = Object.create(null);
  const order = [];

  /* the six doors of «كل الأدوات», the owner's own words: استخدامو / شغلو / تقاريرو */
  const GROUP = {
    read: 'read', test: 'test', mine: 'mine', shop: 'shop', know: 'know', setup: 'setup', core: 'core'
  };
  const GROUPS = {
    read: { en: 'Read the car', ar: 'اقرأ العربية' },
    test: { en: 'Test and confirm', ar: 'اختبر وأتأكد' },
    mine: { en: 'My car', ar: 'عربيتي' },
    shop: { en: 'Reports and workshop work', ar: 'تقارير وشغل الورشة' },
    know: { en: 'Learn', ar: 'اعرف' },
    setup: { en: 'Settings and help', ar: 'الإعدادات والمساعدة' },
    core: { en: 'Core', ar: 'الأساس' }
  };

  function def(key, o) {
    if (!key) return null;
    let e = byKey[key];
    if (!e) {
      e = { key, path: key, icon: 'grid', en: key, ar: key, subEn: '', subAr: '', group: 'core', tool: false };
      byKey[key] = e; order.push(e);
    }
    if (o) Object.assign(e, o);
    return e;
  }

  /* the screens that are not tools: a path, a title, no grid slot */
  def('home', { icon: 'home', en: 'Home', ar: 'الرئيسية', group: 'core' });
  def('more', { icon: 'grid', en: 'More', ar: 'المزيد', group: 'core' });
  def('connect', { icon: 'plug', en: 'Connect', ar: 'الاتصال', group: 'core' });
  def('diagnose', { icon: 'pulse', en: 'Fault scanner', ar: 'ماسح الأعطال', barEn: 'Faults', barAr: 'الأعطال', subEn: 'Codes and causes', subAr: 'الأكواد والأسباب والاختبارات', group: 'core' });
  def('start', { icon: 'key', en: 'Activation', ar: 'التفعيل', group: 'core' });
  def('license', { icon: 'key', en: 'License', ar: 'الترخيص', group: 'core' });

  /* screens that are opened from inside another screen, so they have a path but no tile */
  def('report', { icon: 'printer', en: 'Scan report', ar: 'تقرير الفحص', group: 'shop' });
  def('workshoprep', { icon: 'printer', en: 'Workshop report', ar: 'تقرير الورشة', group: 'shop' });

  /* the screen a dead hash lands on: a real screen, never in a grid */
  def('notfound', { icon: 'search', en: 'Page not found', ar: 'الصفحة مش موجودة', group: 'core' });

  /* a tile that opens a panel instead of a screen */
  def('lamps', { icon: 'gauge', en: 'All twelve lamps', ar: 'كل اللمبات', subEn: 'What each dashboard lamp means', subAr: 'معنى كل لمبة في الطابلوة', group: 'know', action: true });

  /* the six tabs of the bar, in the order they sit in it */
  const tabs = ['home', 'connect', 'diagnose', 'live', 'staff', 'more'];
  def('live', { icon: 'wave', en: 'Live data', ar: 'البيانات الحية', barEn: 'Live', barAr: 'البيانات', subEn: 'Gauges and recording', subAr: 'عدادات وتسجيلات', group: 'read', tool: true });

  /* the nine tools that have always been in the list; modules add the rest through addTile */
  const SEED = [
    ['diagnose', 'pulse', 'Fault scanner', 'ماسح الأعطال', 'Codes and causes', 'الأكواد والأسباب والاختبارات'],
    ['live', 'wave', 'Live data', 'البيانات الحية', 'Gauges and recording', 'عدادات وتسجيلات'],
    ['analysis', 'list', 'Analysis', 'التحليل', 'Ranked causes', 'الأسباب المحتملة مرتبة'],
    ['car', 'car', 'Car parts map', 'خريطة أجزاء السيارة', 'Where faults sit', 'مكان كل عطل في العربية'],
    ['fuel', 'fuel', 'Fuel', 'استهلاك الوقود', 'Litres and trips', 'اللترات والرحلات'],
    ['records', 'folder', 'Records', 'السجلات', 'Scans, repairs, reports', 'الفحوصات والإصلاحات والتقارير'],
    ['compat', 'check', 'Cars', 'العربيات', 'Car list', 'قائمة العربيات'],
    ['audit', 'clock', 'Audit log', 'سجل العمليات', 'What the app did', 'اللي التطبيق عمله'],
    ['about', 'gear', 'Settings & help', 'الإعدادات والمساعدة', 'Language, sound, privacy', 'اللغة والصوت والخصوصية']
  ];

  /* which door each tool sits behind. A tool that is not listed falls to «اعرف» so nothing is lost. */
  const TOOL_GROUP = {
    carlog: 'mine', custcard: 'shop', mycodes: 'know', activity: 'setup', lock: 'setup', warn: 'shop', money: 'shop', carfile: 'mine',
    diagnose: 'read', live: 'read', discover: 'read', analysis: 'read', car: 'read', ecu: 'read', freeze: 'read', mode06: 'read', postclear: 'read', baseline: 'read',
    quick: 'test', pretrip: 'test', battery: 'test', vib: 'test', o2: 'test', ready: 'test', guide: 'test', symptom: 'test', drive: 'test',
    records: 'mine', carnet: 'mine', maint: 'mine', trips: 'mine', odo: 'mine', fuel: 'mine', prebuy: 'mine', compat: 'mine',
    wshop: 'shop', workshop: 'shop', workshoprep: 'shop', carreport: 'shop', report: 'shop', repair: 'shop', handover: 'shop',
    emergency: 'shop', emit: 'shop', reset: 'shop', dash: 'shop', staff: 'shop', jobs: 'shop', delivery: 'shop',
    lamps: 'know', egcauses: 'read', more: 'know', about: 'setup', audit: 'setup', license: 'setup', start: 'setup', connect: 'core', home: 'core'
  };

  const TILES = [];
  function addTile(r, ic, en, ar, se, sa, at) {
    if (!r || TILES.some((x) => x[0] === r)) return;
    const t = [r, ic, en, ar, se, sa];
    if (at == null || at > TILES.length) TILES.push(t); else TILES.splice(at, 0, t);
    def(r, { icon: ic, en: en, ar: ar, subEn: se || '', subAr: sa || '', tool: true, group: TOOL_GROUP[r] || 'know' });
  }
  SEED.forEach((t) => addTile(t[0], t[1], t[2], t[3], t[4], t[5]));

  /* the twelve on the home screen, in the order they are drawn (right to left) */
  const homeOrder = ['live', 'records', 'carlog', 'custcard', 'warn', 'money', 'carfile', 'discover', 'analysis', 'car', 'lamps', 'quick', 'wshop', 'carreport', 'mycodes', 'compat', 'prebuy', 'ev', 'activity'];

  /* the five screens that had no path of their own: a hash, a tile and a door in «المزيد» */
  def('carlog', { icon: 'folder', en: 'Car log', ar: 'سجل العربية', subEn: 'Every visit as a tile', subAr: 'كل زيارة بلاطة', group: 'mine', tool: true });
  def('custcard', { icon: 'clipboard', en: 'Customer card', ar: 'كارت العميل', subEn: 'A card for the owner on WhatsApp', subAr: 'كارت لصاحب العربية على واتساب', group: 'shop', tool: true });
  def('mycodes', { icon: 'cpu', en: 'Your own codes', ar: 'أكوادك المضافة', subEn: 'Codes you wrote yourself', subAr: 'أكواد كتبتها بنفسك', group: 'know', tool: true });
  def('money', { icon: 'list', en: 'The money book', ar: 'دفتر الفلوس', subEn: 'What came in and who still owes', subAr: 'اللي دخل ومين لسه عليه', group: 'shop', tool: true });
  def('warn', { icon: 'bell', en: 'Early warning', ar: 'إنذار مبكر', subEn: 'Which car is worth a call', subAr: 'أنهي عربية تستاهل مكالمة', group: 'shop', tool: true });
  def('activity', { icon: 'clock', en: 'Activity and users', ar: 'النشاط والمستخدمين', subEn: 'What the app recorded, and who uses it', subAr: 'اللي التطبيق سجله ومين بيستخدمه', group: 'setup', tool: true });
  def('lock', { icon: 'shield', en: 'App lock', ar: 'قفل التطبيق', subEn: 'Fingerprint, face, or a PIN', subAr: 'بصمة أو وش أو PIN', group: 'setup', tool: true });

  /* old links that still mean a screen */
  const aliases = { dtc: 'discover', codes: 'discover', faults: 'discover', symptoms: 'symptom', dashboard: 'dash' };

  // Two screens shipped without a route before the registry existed: V.report and
// V.workshoprep rendered only when some other view linked to them by hand. check-routes.mjs
// found both on its first real run; they now have routes (#/report and #/workshoprep), so
// nobody should remove them as "unused" on a grep for the view name alone.
SAD.routes = {
    def, groups: GROUPS, GROUP,
    get: (k) => byKey[k] || null,
    all: () => order.slice(),
    tools: () => TILES.slice(),
    has: (k) => Object.prototype.hasOwnProperty.call(byKey, k),
    tabs: () => tabs.slice(),
    home: () => homeOrder.slice(),
    aliases: () => Object.assign({}, aliases),
    group: (k) => (TOOL_GROUP[k] || 'know'),
    /* the only place a hash is spelled out */
    href: (k) => '#/' + ((byKey[k] && byKey[k].path) || k)
  };
  SAD.TILES = TILES;
  SAD.TABS = tabs.slice();
  SAD.addTile = addTile;
  SAD.href = SAD.routes.href;
})();
