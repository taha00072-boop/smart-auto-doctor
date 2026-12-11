/* Rebuilds the Arabic line of every row in js/data/dtc2.js from that row's published English
   title, using one vocabulary and Arabic word order. Dry run by default; --apply writes.

   The rules, in order:
   - a family prefix ("Lost Communication With", "Invalid Data Received From") becomes an Arabic
     sentence frame;
   - the fault tail ("Circuit Low", "Range/Performance", …) becomes its Arabic frame;
   - what is left is a noun phrase, which is translated as an Arabic construct chain: the last
     English noun is the head, the ones before it become the definite genitive chain, and the
     position words (left, front, upper …) follow as adjectives in Arabic order;
   - designators (A, B, 1, 2) stay as they are, digits in Arabic-Indic form.
   A title with any word the vocabulary does not hold is left alone and listed. Nothing is guessed.
*/
import fs from 'node:fs';

const FILE = 'js/data/dtc2.js';

/* one Arabic spelling per term, matching the hand-written library */
const W = {
  circuit: 'دايرة', sensor: 'حساس', control: 'تحكم', module: 'وحدة', battery: 'بطارية',
  communication: 'اتصال', temperature: 'حرارة', pressure: 'ضغط', position: 'وضع', voltage: 'جهد',
  motor: 'موتور', fuel: 'وقود', air: 'هوا', brake: 'فرامل', coolant: 'سائل تبريد', current: 'تيار',
  actuator: 'مشغّل', shift: 'نقل', transmission: 'فتيس', solenoid: 'سولينويد', valve: 'بلف',
  pump: 'طلمبة', speed: 'سرعة', phase: 'طور', charger: 'شاحن', switch: 'مفتاح', bus: 'باص',
  engine: 'محرك', fluid: 'سائل', gear: 'غيار', seat: 'كرسي', generator: 'مولّد', vehicle: 'العربية',
  injector: 'بخاخ', power: 'قدرة', inverter: 'إنفرتر', input: 'دخل', camshaft: 'عمود كامات',
  supply: 'تغذية', signal: 'إشارة', glow: 'توهج', converter: 'محول', exhaust: 'عادم', clutch: 'قابض',
  heater: 'سخان', plug: 'بوجيه', door: 'باب', timing: 'توقيت', intake: 'سحب', deployment: 'تفجير',
  flow: 'تدفق', charge: 'شحن', driver: 'سواق', booster: 'بوستر', limit: 'حد', active: 'نشط',
  interface: 'واجهة', steering: 'دركسيون', cell: 'خلية', fan: 'مروحة', belt: 'سير',
  restraints: 'أحزمة أمان', injection: 'حقن', balancing: 'موازنة', row: 'صف', output: 'خرج',
  compressor: 'كمبروسور', cooler: 'مبرد', catalyst: 'كاتاليزر', pedal: 'بدال', mode: 'وضع',
  cooling: 'تبريد', grille: 'شبكة', shutter: 'ستارة', range: 'مدى', park: 'ركن', boost: 'بوست',
  contactor: 'كونتاكتور', start: 'تشغيل', oil: 'زيت', cruise: 'كروز', hydraulic: 'هيدروليكي',
  reference: 'مرجعي', electronics: 'إلكترونيات', coupler: 'قابس', indicator: 'مؤشر',
  learning: 'تعلّم', profile: 'بروفايل', relay: 'ريلاي', level: 'مستوى', shaft: 'عمود',
  response: 'استجابة', alternative: 'بديل', refrigerant: 'فريون', select: 'اختيار',
  processing: 'معالجة', image: 'صورة', pretensioner: 'شداد', washer: 'غسيل', unit: 'وحدة',
  lock: 'قفل', volt: 'فولت', volume: 'حجم', reductant: 'مادة اليوريا', passenger: 'راكب',
  trim: 'تصحيح', gas: 'غاز', fill: 'تعبئة', center: 'وسط', torque: 'عزم', lever: 'ذراع',
  pilot: 'تجريبي', occupant: 'راكب', acceleration: 'تسارع', leak: 'تسريب', rail: 'سكة',
  friction: 'احتكاك', element: 'قلب', error: 'خطأ', detection: 'اكتشاف', vibration: 'اهتزاز',
  purge: 'تنقية', camera: 'كاميرا', status: 'حالة', offset: 'إزاحة', stage: 'مرحلة',
  effort: 'مجهود', mass: 'كتلة', gate: 'بوابة', lighting: 'إضاءة', differential: 'تفاضلي',
  vacuum: 'فاكيوم', regulator: 'منظم', crankshaft: 'عمود مرفق', manifold: 'مانيفولد', tank: 'تنك',
  variation: 'تغيّر', diesel: 'ديزل', precharge: 'شحن أولي', request: 'طلب', misfire: 'ميسفاير',
  electrical: 'كهربائي', inlet: 'دخول', throttle: 'خانق', body: 'جسم', ratio: 'نسبة',
  neutral: 'نيوترال', digital: 'رقمي', classification: 'تصنيف', monitor: 'مراقب', time: 'وقت',
  enable: 'تفعيل', port: 'منفذ', calibration: 'معايرة', learned: 'متعلَّم', coil: 'كويل',
  crankcase: 'كرتير', ventilation: 'تهوية', engage: 'تعشيق', positive: 'موجب', negative: 'سالب',
  window: 'نافذة', loop: 'دايرة', transfer: 'نقل', angle: 'زاوية', processor: 'معالج',
  ambient: 'الجو', restricted: 'مسدود', evaporative: 'تبخير', emission: 'انبعاثات', unlock: 'فتح',
  auto: 'أوتوماتيك', reverse: 'رجوع', energy: 'طاقة', missing: 'ناقص', interlock: 'قفل أماني',
  disconnect: 'فصل', delayed: 'متأخر', retarded: 'متأخر', advanced: 'متقدم', leaking: 'بيرشّح',
  idle: 'سلانسيه', serial: 'سيريال', display: 'شاشة', audio: 'صوت', radar: 'رادار', lamp: 'لمبة',
  master: 'رئيسي', threshold: 'حد', manual: 'يدوي', load: 'حمل', long: 'طويل', driving: 'سواقة',
  component: 'مكوّن', piston: 'بستم', expected: 'المتوقع', overspeed: 'سرعة زيادة', absolute: 'مطلق',
  radiator: 'ردياتير', wastegate: 'وستجيت', metering: 'قياس', resolution: 'دقة', vent: 'تهوية',
  starter: 'مارش', unstable: 'مش مستقر', intermediate: 'وسط', distribution: 'توزيع',
  gateway: 'جيت واي', limiter: 'محدد', alert: 'تنبيه', installed: 'مركّب', barometric: 'الضغط الجوي',
  multiple: 'متعدد', efficiency: 'كفاءة', single: 'واحد', combustion: 'احتراق', assist: 'مساعد',
  medium: 'متوسط', particulate: 'جزيئات', accessory: 'كماليات', disable: 'تعطيل',
  inflatable: 'هوائية', monitoring: 'مراقبة', traction: 'جر', case: 'علبة', dam: 'حاجز',
  filter: 'فلتر', condition: 'حالة', pulses: 'نبضات', recirculation: 'إعادة تدوير',
  switching: 'تبديل', distance: 'مسافة', tuning: 'ضبط', slip: 'انزلاق', isolation: 'عزل',
  auxiliary: 'إضافي', automated: 'أوتوماتيك', headlamp: 'كشاف', disc: 'قرص', entertainment: 'ترفيه',
  obstacle: 'عائق', airbag: 'وسادة هوائية', restraint: 'حزام أمان', pedestrian: 'مشاة',
  requested: 'المطلوب', mechanical: 'ميكانيكي', relief: 'تنفيس', small: 'صغير', vapor: 'بخار',
  thermostat: 'ترموستات', activity: 'نشاط', head: 'رأس', memory: 'ذاكرة', powertrain: 'مجموعة الحركة',
  remote: 'عن بعد', column: 'عمود', cleaning: 'تنظيف', blower: 'بلور', reservoir: 'خزان',
  feedback: 'تغذية راجعة', tire: 'إطار', driveline: 'نقل الحركة', programmed: 'مبرمج', fault: 'عطل',
  resistance: 'مقاومة', humidity: 'رطوبة', illumination: 'إضاءة', secondary: 'ثانوي',
  quantity: 'كمية', heated: 'مسخّن', immobilizer: 'إيموبليزر', management: 'إدارة', short: 'قصر',
  mount: 'قاعدة', deterioration: 'تدهور', information: 'معلومات', parking: 'ركن', convenience: 'رفاهية',
  tone: 'نغمة', longitudinal: 'طولي', yaw: 'انحراف', rate: 'معدل', incompatible: 'غير متوافق',
  blending: 'خلط', measurement: 'قياس', unstable_idle: 'سلانسيه مش مستقر', variance: 'تباين',
  deviation: 'انحراف', insufficient: 'غير كافي', excessive: 'زيادة', unable: 'مش قادر',
  below: 'تحت', than: 'من', higher: 'أعلى', lower: 'أقل', large: 'كبير', minor: 'بسيط',
  erratic: 'متقطع', intermittent: 'متقطع', stuck: 'عالق', open: 'مفتوح', closed: 'مغلق',
  shorted: 'متلامس', detected: 'مكتشف', performance: 'أداء', malfunction: 'عطل', correlation: 'تطابق',
  incompatibility: 'عدم توافق', variation_high: 'تغيّر عالي', excess: 'زيادة', demand: 'طلب',
  pulse: 'نبضة', width: 'عرض', duration: 'مدة', count: 'عدد', total: 'إجمالي', average: 'متوسط',
  deviation_high: 'انحراف عالي', unstable_signal: 'إشارة مش مستقرة',
  cylinder: 'أسطوانة', drive: 'دفع', system: 'منظومة', software: 'سوفتوير', egr: 'EGR', o2: 'أكسجين',
  internal: 'داخلي', charging: 'شحن', cold: 'بارد', ignition: 'إشعال', abs: 'ABS', tcm: 'TCM',
  variable: 'متغيّر', bypass: 'بايباس', wheel: 'عجلة', turbocharger: 'تيربو', side: 'جانبي',
  bank: 'بنك', received: 'وصل', high: 'عالي', low: 'واطي', hot: 'سخن', warm: 'دافي',
  fluid_temperature: 'حرارة السائل', tcm_module: 'وحدة الفتيس',
  sense: 'استشعار', off: 'مطفي', over: 'فوق', max: 'أقصى', min: 'أدنى', slow: 'بطيء',
  outlet: 'خرج', too: 'زيادة', not: 'غير', no: 'مفيش', data: 'بيانات', rich: 'غني', lean: 'فقير',
  can: 'CAN', mil: 'لمبة الأعطال', pcv: 'PCV', tcs: 'TCS', up: 'أعلى', down: 'أسفل',
  contribution: 'مساهمة', balance: 'توازن', ratio: 'نسبة', calibration: 'معايرة', incomplete: 'ناقص',
  rationality: 'منطقية', plausibility: 'معقولية', 'exceeded': 'تجاوز', limited: 'محدود',
  degraded: 'متدهور', unauthorized: 'غير مصرّح', mismatch: 'عدم تطابق', detected: 'مكتشف'
};
/* multi-word terms, matched before single words */
const PHRASES = [
  ['Hybrid/EV', 'هايبرد/كهربا'], ['DC/DC', 'DC/DC'], ['DC/AC', 'DC/AC'], ['A/C', 'تكييف'],
  ['4WD/AWD', 'دفع رباعي'], ['ECM/PCM', 'ECM/PCM'], ['NOx', 'NOx'], ['HO2S', 'HO2S'],
  ['EVAP', 'EVAP'], ['HVAC', 'تكييف'], ['Throttle/Pedal', 'خانق/بدال'], ['Knock/Combustion', 'دق/احتراق'],
  ['Sensor/Switch', 'حساس/مفتاح'], ['Solenoid/Actuator', 'سولينويد/مشغّل'], ['Range/Performance', 'المدى أو الأداء'],
  ['Circuit/Open', 'دايرة مفتوحة'], ['Intermittent/Erratic', 'متقطع'], ['Performance/Stuck', 'الأداء أو عالق'],
  ['Mass or Volume Air Flow', 'تدفق الهوا بالكتلة أو الحجم'], ['Multi-Function', 'متعدد الوظائف'],
  ['Multi-axis', 'متعدد المحاور'], ['Stop-Start', 'ستوب ستارت'], ['U-V-W', 'U-V-W'],
  ['Turbocharger/Supercharger', 'تيربو/سوبر شارجر'], ['Electric/Auxiliary', 'كهربا/إضافي'],
  ['Input/Turbine', 'دخل/توربين'], ['Cam/Rotor/Injector', 'كامة/روتور/بخاخ'], ['Player/Changer', 'مشغل/مبدل'],
  ['Special Purpose', 'غرض خاص'], ['Charge Air Cooler', 'مبرد هوا السحب'], ['Fuel Rail', 'سكة الوقود'],
  ['Air Flow', 'تدفق الهوا'], ['Glow Plug', 'بوجيه توهج'], ['Wheel Speed', 'سرعة العجلة'],
  ['Crankshaft Position', 'وضع عمود المرفق'], ['Camshaft Position', 'وضع عمود الكامات'],
  ['Fuel Level', 'مستوى الوقود'], ['Fuel Pressure', 'ضغط الوقود'], ['Fuel Temperature', 'حرارة الوقود'],
  ['Coolant Temperature', 'حرارة سائل التبريد'], ['Intake Air Temperature', 'حرارة هوا السحب'],
  ['Mass Air Flow', 'تدفق الهوا بالكتلة'], ['Barometric Pressure', 'الضغط الجوي'],
  ['Idle Control', 'تحكم السلانسيه'], ['Torque Converter', 'محول العزم'], ['Shift Solenoid', 'سولينويد النقل'],
  ['Throttle Position', 'وضع الخانق'], ['Accelerator Pedal', 'بدال البنزين'], ['Brake Pedal', 'بدال الفرامل'],
  ['Oxygen Sensor', 'حساس الأكسجين'], ['Air Bag', 'وسادة هوائية'], ['Fuel Pump', 'طلمبة البنزين'],
  ['Power Steering', 'الدركسيون الكهربا'], ['Transmission Fluid', 'زيت الفتيس'],
  ['Transmission Control', 'تحكم الفتيس'], ['Engine Coolant', 'سائل تبريد المحرك'],
  ['Engine Oil', 'زيت المحرك'], ['Fuel Injector', 'بخاخ الوقود'], ['Fuel System', 'منظومة الوقود'],
  ['Ignition Coil', 'كويل الإشعال'], ['Spark Plug', 'بوجيه'], ['Crankcase Ventilation', 'تهوية الكرتير'],
  ['Exhaust Gas Recirculation', 'إعادة تدوير غاز العادم'], ['Positive Crankcase', 'الكرتير الموجب'],
  ['Evaporative Emission', 'انبعاثات التبخير'], ['Vehicle Speed', 'سرعة العربية'],
  ['Battery Energy Control', 'تحكم طاقة البطارية'], ['Battery Pack', 'حزمة البطارية'],
  ['High Voltage', 'الجهد العالي'], ['State of Charge', 'حالة الشحن'], ['Door Control', 'تحكم الباب'],
  ['Seat Belt', 'حزام الأمان'], ['Restraint System', 'منظومة الأحزمة'], ['Occupant Classification', 'تصنيف الراكب'],
  ['Side Airbag', 'وسادة جانبية'], ['Curtain Deployment', 'تفجير الستارة'], ['Frontal Stage', 'المرحلة الأمامية'],
  ['Driver Seat', 'كرسي السواق'], ['Passenger Seat', 'كرسي الراكب'], ['Occupant Position', 'وضع الراكب'],
  ['Drive Motor', 'موتور الدفع'], ['Drive Plate', 'قرص الدفع'], ['Internal Control', 'تحكم داخلي'],
  ['Cold Start', 'بداية باردة'], ['Variable Valve Timing', 'توقيت البلف المتغيّر'],
  ['Bank 1', 'بنك ١'], ['Bank 2', 'بنك ٢'], ['Sensor A', 'حساس A'], ['Sensor B', 'حساس B'],
  ['Glow Plug Control', 'تحكم بوجيهات التوهج'], ['Glow Plug', 'بوجيه توهج'],
  ['Software Incompatibility', 'عدم توافق السوفتوير'], ['Transmission Control Module', 'وحدة تحكم الفتيس'],
  ['Turbocharger Boost', 'بوست التيربو'], ['Turbocharger Wastegate', 'وستجيت التيربو']
];
const ADJ = new Set(['left', 'right', 'front', 'rear', 'upper', 'lower', 'center', 'inner', 'outer', 'primary', 'secondary', 'intermediate', 'frontal', 'side', 'driver', 'passenger', 'row', 'main', 'secondary', 'tertiary', 'single', 'dual', 'both', 'first', 'second', 'third', 'fourth']);
const SKIP = new Set(['of', 'with', 'from', 'to', 'for', 'at', 'or', 'and', 'the', 'a', 'an', 'in', 'on']);
const AR_D = '٠١٢٣٤٥٦٧٨٩';
const digit = (s) => String(s).replace(/[0-9]/g, (c) => AR_D[+c]);

/* the definite form: Arabic takes the article on every link of the chain except the head */
function def(ar) { return ar.startsWith('ال') ? ar : 'ال' + ar; }

function np(tokens) {
  const adjs = [], nouns = [], designators = [];
  let unknown = null;
  for (let i = 0; i < tokens.length; i++) {
    const raw = tokens[i];
    const low = raw.toLowerCase();
    if (/^\u0000\d+\u0000$/.test(raw)) { nouns.push(raw); continue; }
    if (/^[A-Z]$/.test(raw) || /^[0-9]+$/.test(raw) || /^[A-Z]\d+[A-Z]?\d*$/.test(raw) || /^[0-9]+[A-Z]$/.test(raw)) { designators.push(raw); continue; }
    if (raw === '-' || raw === '--' || raw === '/') { continue; }
    if (/^[“"]([A-Z])[”"]$/.test(raw)) { designators.push(raw.replace(/[“”"]/g, '')); continue; }
    if (raw === '(-)') { adjs.push('السالب'); continue; }
    if (raw === '(+)') { adjs.push('الموجب'); continue; }
    if (SKIP.has(low)) continue;
    if (ADJ.has(low) && W[low]) { adjs.push(W[low]); continue; }
    if (W[low]) { nouns.push(W[low]); continue; }
    unknown = raw; break;
  }
  if (unknown) return { ar: null, unknown: unknown };
  if (!nouns.length) return { ar: null, unknown: tokens.join(' ') };
  const head = nouns[nouns.length - 1];
  const chain = nouns.slice(0, -1).reverse();
  /* Arabic construct: the head is indefinite, the last link carries the article, the links in
     between stay bare — «حساس وضع الراكب», not «حساس الوضع الراكب» */
  const chainAr = chain.map((x, i) => (i === chain.length - 1 ? def(x) : x));
  let ar = [head].concat(chainAr).join(' ');
  if (adjs.length) ar += ' ' + adjs.reverse().map((x) => (x.startsWith('ال') ? x : def(x))).join(' ');
  if (designators.length) ar += ' ' + designators.map((d) => digit(d)).join(' ');
  return { ar: ar, unknown: null };
}

/* the tail of a title: the fault, not the part */
const TAILS = [
  [' Circuit/Open', (npAr) => 'دايرة ' + def(npAr) + ' — قطع (دايرة مفتوحة)'],
  [' Circuit Low', (npAr) => 'دايرة ' + def(npAr) + ' — إشارة واطية'],
  [' Circuit High', (npAr) => 'دايرة ' + def(npAr) + ' — إشارة عالية'],
  [' Circuit Intermittent/Erratic', (npAr) => 'دايرة ' + def(npAr) + ' — إشارة متقطعة'],
  [' Circuit Intermittent', (npAr) => 'دايرة ' + def(npAr) + ' — إشارة متقطعة'],
  [' Circuit Erratic', (npAr) => 'دايرة ' + def(npAr) + ' — إشارة متقطعة'],
  [' Circuit Range/Performance', (npAr) => 'دايرة ' + def(npAr) + ' — المدى أو الأداء'],
  [' Circuit Performance', (npAr) => 'دايرة ' + def(npAr) + ' — الأداء'],
  [' Circuit Malfunction', (npAr) => 'عطل في دايرة ' + def(npAr)],
  [' Circuit', (npAr) => 'دايرة ' + def(npAr)],
  [' Range/Performance', (npAr) => npAr + ' — المدى أو الأداء'],
  [' Performance/Stuck', (npAr) => npAr + ' — الأداء أو عالق'],
  [' Performance', (npAr) => 'أداء ' + def(npAr) + ' غير طبيعي'],
  [' Intermittent/Erratic', (npAr) => npAr + ' — إشارة متقطعة'],
  [' Intermittent', (npAr) => npAr + ' — إشارة متقطعة'],
  [' Erratic', (npAr) => npAr + ' — إشارة متقطعة'],
  [' Malfunction', (npAr) => 'عطل في ' + def(npAr)],
  [' Correlation', (npAr) => 'عدم تطابق في ' + def(npAr)],
  [' Incompatibility', (npAr) => 'عدم توافق في ' + def(npAr)],
  [' Not Programmed', (npAr) => npAr + ' مش مبرمج'],
  [' Too Low', (npAr) => npAr + ' أقل من اللازم'],
  [' Too High', (npAr) => npAr + ' أعلى من اللازم'],
  [' Over-Retarded', (npAr) => npAr + ' متأخر زيادة'],
  [' Over-Advanced', (npAr) => npAr + ' متقدم زيادة'],
  [' Retarded', (npAr) => npAr + ' متأخر'],
  [' Advanced', (npAr) => npAr + ' متقدم'],
  [' Low', (npAr) => npAr + ' واطي'],
  [' High', (npAr) => npAr + ' عالي'],
  [' - Mechanical', (npAr) => npAr + ' — عطل ميكانيكي'],
  [' Mechanical', (npAr) => npAr + ' — عطل ميكانيكي'],
  [' Signal', (npAr) => 'إشارة ' + def(npAr)],
  [' Stuck', (npAr) => npAr + ' عالق'],
  [' Open', (npAr) => npAr + ' مفتوح'],
  [' Leaking', (npAr) => npAr + ' بيرشّح'],
  [' Restricted', (npAr) => npAr + ' مسدود'],
  [' Incorrect', (npAr) => npAr + ' غلط']
];
const PREFIX = [
  [/^Lost Communication With (.+)$/, (r) => 'فقد الاتصال مع ' + r],
  [/^Lost Communication (.+)$/, (r) => 'فقد الاتصال مع ' + r],
  [/^Invalid Data Received From (.+)$/, (r) => 'بيانات غير صالحة وصلت من ' + r],
  [/^Invalid Data (.+)$/, (r) => 'بيانات غير صالحة من ' + r]
];

function splitPhrases(title) {
  /* replace known multi-word terms with a single placeholder token */
  let t = title;
  const held = [];
  PHRASES.slice().sort((a, b) => b[0].length - a[0].length).forEach(([en, ar]) => {
    const re = new RegExp('(^|[^A-Za-z0-9/])' + en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^A-Za-z0-9/])', 'g');
    t = t.replace(re, (m, pre) => { held.push(ar); return pre + '\u0000' + (held.length - 1) + '\u0000'; });
  });
  return { t, held };
}
function untokenize(str, held) {
  return str.replace(/\u0000(\d+)\u0000/g, (m, i) => held[+i]);
}
/* the airbag family: position + stage, in the shape the hand-written codes already use */
const SRS_POS = [
  ['Driver', 'السواق'], ['Passenger', 'الراكب'], ['Left', 'شمال'], ['Right', 'يمين'],
  ['Front', 'أمامي'], ['Rear', 'خلفي'], ['Side', 'جانبي'], ['Center', 'وسط'], ['Curtain', 'ستارة'],
  ['Knee', 'الرُكب'], ['Bolster', 'الرُكب'], ['Second Row', 'الصف التاني'], ['Third Row', 'الصف التالت'],
  ['Frontal', 'أمامي'], ['Airbag', 'وسادة هوائية'], ['Inflatable', 'هوائية'], ['Restraint', 'حزام أمان'],
  ['Collapsible Steering Column', 'عمود الدركسيون القابل للطي'], ['Steering Column', 'عمود الدركسيون'],
  ['Seat Belt', 'حزام الأمان'], ['Pedestrian', 'المشاة'], ['Roof', 'السقف'], ['Door', 'الباب']
];
function srsArea(txt) {
  let rest = txt, words = [];
  SRS_POS.slice().sort((a, b) => b[0].length - a[0].length).forEach(([en, ar]) => {
    const re = new RegExp('\\b' + en + '\\b', 'i');
    if (re.test(rest)) { words.push(ar); rest = rest.replace(re, ' '); }
  });
  const stage = rest.match(/Stage (\d+)/i);
  const left = rest.replace(/Stage \d+/i, ' ').replace(/\s+/g, ' ').trim();
  if (left) return null;
  return { area: words.join(' '), stage: stage ? stage[1] : null };
}
function translate(title) {
  let body = title.trim();
  let frame = null;
  for (const [re, fn] of PREFIX) {
    const m = body.match(re);
    if (m) { frame = fn; body = m[1]; break; }
  }
  /* the airbag family first: its titles are a position and a stage, not a part and a fault */
  const srsM = body.match(/^(.*?)\s*Deployment (Control|Loop Open|Loop High|Loop Low|Loop Intermittent)$/);
  if (srsM) {
    const a = srsArea(srsM[1]);
    if (a && a.area) {
      const what = srsM[2];
      const stage = a.stage ? ' — مرحلة ' + digit(a.stage) : '';
      if (what === 'Control') return { ar: 'دايرة تفجير ' + a.area + stage, unknown: null };
      if (what === 'Loop Open') return { ar: 'دايرة تفجير ' + a.area + stage + ' — قطع', unknown: null };
      if (what === 'Loop High') return { ar: 'دايرة تفجير ' + a.area + stage + ' — إشارة عالية', unknown: null };
      if (what === 'Loop Low') return { ar: 'دايرة تفجير ' + a.area + stage + ' — إشارة واطية', unknown: null };
      return { ar: 'دايرة تفجير ' + a.area + stage + ' — إشارة متقطعة', unknown: null };
    }
  }
  let tail = null;
  for (const [suf, fn] of TAILS) {
    if (body.endsWith(suf)) { tail = fn; body = body.slice(0, -suf.length).trim(); break; }
  }
  const { t, held } = splitPhrases(body);
  const tokens = t.split(/\s+/).filter(Boolean);
  const r = np(tokens);
  if (!r.ar) return { ar: null, unknown: r.unknown };
  let ar = untokenize(r.ar, held).replace(/الال/g, 'ال');
  if (frame) ar = frame(ar);
  if (tail) ar = tail(ar);
  return { ar: ar, unknown: null };
}

/* What counts as an assembly artifact in the Arabic that is already there. A row that reads
   cleanly is not touched: replacing a good sentence with a generated one is how a rewrite makes
   a library worse. Only a row that carries one of these is rewritten, and only if the new
   sentence passes the sanity check below. */
const ABBREV = new Set(['DC','AC','CAN','EVAP','EGR','NOx','NOX','HO2S','ABS','TCM','ECM','PCM','BSCM','EBBC','MAF','MAP','TPMS','HV','EV','AWD','PTO','KAM','VIN','SRS','EPS','ATF','O2','DTC','MIL','PCV','TCS','RPM','ECU','PID','LED','USB','GPS','SWS','U','V','W','HVAC','A','B','C','D','E','F','G','H']);
function artifact(ar) {
  if (!ar) return 'empty';
  if (!/[\u0600-\u06FF]/.test(ar)) return 'no-arabic';
  if (/[“”]/.test(ar)) return 'placeholder';
  if (/([\u0600-\u06FF]+)\s+\1\b/.test(ar)) return 'doubled';
  /* English left inside the Arabic line: the one defect that needs no judgement at all */
  const latin = (ar.match(/[A-Za-z][A-Za-z0-9/\-]*/g) || []).filter((w) => !ABBREV.has(w) && !/^[A-Z]$/.test(w));
  if (latin.length) return 'english-left';
  return null;
}
function sane(ar) {
  if (!ar || ar.length < 8) return false;
  if (/الال/.test(ar)) return false;
  if (/([\u0600-\u06FF]+)\s+\1\b/.test(ar)) return false;
  if (/\s{2,}/.test(ar)) return false;
  return true;
}

const src = fs.readFileSync(FILE, 'utf8');
const ROW = /\["([A-Z0-9]{5})",(\d),"([a-z0-9]+)","((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)","([A-Za-z0-9_]+)"\]/g;
const rows = [...src.matchAll(ROW)];
let flagged = 0, rewritten = 0, kept = 0, miss = 0;
const missing = new Map(), samples = [], reasons = {};
for (const m of rows) {
  const code = m[1], en = m[4], oldAr = m[5];
  const why = artifact(oldAr);
  if (!why) { kept++; continue; }
  flagged++;
  reasons[why] = (reasons[why] || 0) + 1;
  const r = translate(en);
  if (r.ar && sane(r.ar)) { rewritten++; if (samples.length < 14) samples.push([code, en, oldAr, r.ar]); }
  else { miss++; const k = (r.unknown || 'sanity:' + (r.ar || '')); missing.set(k, (missing.get(k) || 0) + 1); }
}
console.log('rows', rows.length, '| already clean, kept:', kept, '| flagged:', flagged, '| rewritten:', rewritten, '| flagged but left:', miss);
console.log('artifact kinds:', JSON.stringify(reasons));
const top = [...missing.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
console.log('top unknown tokens:', top.map(([k, n]) => k + ':' + n).join('  '));
samples.forEach(([c, e, o, n]) => console.log('\n' + c + '  ' + e + '\n  old: ' + o + '\n  new: ' + n));
if (process.argv.includes('--apply')) {
  const out = src.replace(ROW, (full, code, sev, sys, en, ar, grp) => {
    if (!artifact(ar)) return full;
    const r = translate(en);
    const next = (r.ar && sane(r.ar)) ? r.ar : ar;
    return '["' + code + '",' + sev + ',"' + sys + '","' + en + '","' + next + '","' + grp + '"]';
  });
  fs.writeFileSync(FILE, out);
  console.log('WROTE ' + FILE);
}
