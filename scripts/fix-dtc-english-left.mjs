/* Some rows still carry English words inside the Arabic line. This replaces exactly those
   fragments with Arabic and touches nothing else: the sentence around them is left as written.
   Run with --apply to write. */
import fs from 'node:fs';
const FILE = 'js/data/dtc2.js';
const MAP = [
  ['DCA/C Converter High Voltage Power Outlet A', 'مخرج الجهد العالي في محول DCA/C — طرف A'],
  ['DCA/C Converter High Voltage Power Outlet B', 'مخرج الجهد العالي في محول DCA/C — طرف B'],
  ['DCA/C Converter High Voltage Power Outlet C', 'مخرج الجهد العالي في محول DCA/C — طرف C'],
  ['DCA/C Converter High Voltage Power Outlet D', 'مخرج الجهد العالي في محول DCA/C — طرف D'],
  ['DCA/C Converter High Voltage Power Outlet E', 'مخرج الجهد العالي في محول DCA/C — طرف E'],
  ['DCA/C Converter Control', 'تحكم محول DCA/C'],
  ['Mass or Volume Air Flow Circuit Range/Performance', 'دايرة تدفق الهوا بالكتلة أو الحجم: المدى أو الأداء'],
  ['Turbocharger/Supercharger Inlet Pressure', 'ضغط دخول التيربو/السوبر شارجر'],
  ['Turbocharger/Supercharger Boost Sensor A', 'حساس بوست التيربو/السوبر شارجر A'],
  ['Turbocharger/Supercharger Boost Sensor B', 'حساس بوست التيربو/السوبر شارجر B'],
  ['Intake Air Pressure Measurement System', 'منظومة قياس ضغط هوا السحب'],
  ['Intake Air Temperature Measurement System', 'منظومة قياس حرارة هوا السحب'],
  ['Closed Loop Air/Fuel Ratio Control At Limit', 'تحكم نسبة الهوا للوقود في الحلقة المغلقة على الحد'],
  ['Closed Loop Fuel Pressure Control At Limit', 'تحكم ضغط الوقود في الحلقة المغلقة على الحد'],
  ['Closed Loop EGR Control At Limit', 'تحكم EGR في الحلقة المغلقة على الحد'],
  ['Steering Wheel Angle Sensor Signal', 'إشارة حساس زاوية الدركسيون'],
  ['Yaw Rate Sensor Signal', 'إشارة حساس معدل الانحراف'],
  ['Front Distance Range Sensor', 'حساس مدى المسافة الأمامي'],
  ['Lighting Control Module', 'وحدة تحكم الإضاءة'],
  ['Entertainment Control Module', 'وحدة تحكم الترفيه'],
  ['Side Restraints Control Module', 'وحدة تحكم أحزمة الأمان الجانبية'],
  ['Differential Control Module', 'وحدة تحكم الديفرنشيال'],
  ['Power Steering Control Module', 'وحدة تحكم الدركسيون الكهربا'],
  ['HVAC Control Module', 'وحدة تحكم التكييف'],
  ['Generator Field Terminal F', 'طرف المجال F في المولّد'],
  ['Timing Over-Advanced or System A', 'توقيت متقدم زيادة أو منظومة A'],
  ['Timing Over-Advanced or System B', 'توقيت متقدم زيادة أو منظومة B'],
  ['Timing Over-Retarded A', 'توقيت متأخر A'],
  ['Timing Over-Retarded B', 'توقيت متأخر B'],
  ['Manifold Absolute Pressure', 'ضغط المانيفولد المطلق'],
  ['Barometric Pressure', 'الضغط الجوي'],
  ['Mass or Volume Air Flow', 'تدفق الهوا بالكتلة أو الحجم'],
  ['Fuel Rail Pressure Too Low', 'ضغط سكة الوقود أقل من اللازم'],
  ['Engine Cranking', 'دوارة المحرك'],
  ['Camshaft Position', 'وضع عمود الكامات'],
  ['Crankshaft Position', 'وضع عمود المرفق'],
  ['Drive Motor Phase', 'طور موتور الدفع'],
  ['Single Sensor or Center', 'حساس واحد أو الوسط'],
  ['Multiple Sensor', 'متعدد الحساسات'],
  ['Air Flow A', 'تدفق الهوا A'],
  ['Air Flow B', 'تدفق الهوا B'],
  ['Camera Module', 'وحدة الكاميرا'],
  ['Throttle Position', 'وضع الخانق'],
  ['Exhaust Pressure', 'ضغط العادم'],
  ['Rear A', 'خلفي A'], ['Rear B', 'خلفي B'],
  ['Rear', 'خلفي'], ['Front', 'أمامي'], ['Left', 'شمال'], ['Right', 'يمين'],
  ['System', 'المنظومة'], ['Pressure', 'الضغط'], ['Flow', 'التدفق'],
  ['Charge Air Cooler Temperature Sensor Bank1/Bank2', 'حساس حرارة مبرد هوا السحب — بنك ١ وبنك ٢'],
  ['Cruise Control', 'تحكم الكروز'], ['Vehicle Speed', 'سرعة العربية'],
  ['Read Only Memory (ROM)', 'الذاكرة المقروءة فقط (ROM)'],
  ['Internal Control Module', 'وحدة التحكم الداخلية']
];
/* rows whose whole line is rewritten by hand, because the fragments do not survive a
   piece-by-piece replacement without leaving a stray letter behind */
const BY_CODE = {
  B0127: 'دايرة مخرج الجهد العالي في محول DC/AC A — طرف A: قطع',
  B0128: 'دايرة مخرج الجهد العالي في محول DC/AC A — طرف B: قطع',
  B0129: 'دايرة مخرج الجهد العالي في محول DC/AC A — طرف C: قطع',
  B012A: 'دايرة مخرج الجهد العالي في محول DC/AC A — طرف D: قطع',
  B012B: 'دايرة مخرج الجهد العالي في محول DC/AC A — طرف E: قطع',
  P0364: 'دايرة تحكم وحدة محول DC/AC: المدى أو الأداء',
  P0605: 'خطأ في الذاكرة المقروءة فقط (ROM) داخل وحدة التحكم',
  P007F: 'عدم تطابق في حساس حرارة مبرد هوا السحب بين بنك ١ وبنك ٢',
  P062F: 'خطأ في EEPROM داخل وحدة التحكم',
  P0619: 'خطأ في RAM/ROM وحدة تحكم الوقود البديل',
  P06B8: 'خطأ في الذاكرة غير المتطايرة (NVRAM) داخل وحدة التحكم'
};
/* names that stay in English on purpose: published part names and abbreviations */
const KEEP = new Set(['DC/DC','DC/AC','ECM/PCM','MAP/MAF','U-V-W','RAM','VSS','BTSI','NH3','PWM','V2X','BSCM/EBBC','EGR','EVAP','NOx','NOX','HO2S','ABS','TCM','ECM','PCM','MAF','MAP','TPMS','HV','EV','AWD','PTO','KAM','VIN','SRS','EPS','ATF','O2','DTC','MIL','PCV','TCS','RPM','ECU','PID','LED','USB','GPS','SWS','HVAC','CAN','DC','AC']);

const src = fs.readFileSync(FILE, 'utf8');
const ROW = /\["([A-Z0-9]{5})",(\d),"([a-z0-9]+)","((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)","([A-Za-z0-9_]+)"\]/g;
let changed = 0; const samples = [];
const out = src.replace(ROW, (full, code, sev, sys, en, ar, grp) => {
  let next = BY_CODE[code] || ar;
  for (const [a, b] of MAP) {
    const re = new RegExp('(^|[^A-Za-z0-9/])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9/])', 'g');
    next = next.replace(re, (m, pre) => pre + b);
  }
  next = next.replace(/DCA\/C/g, 'DC/AC');
  if (next !== ar) {
    changed++;
    if (samples.length < 20) samples.push([code, ar, next]);
  }
  return '["' + code + '",' + sev + ',"' + sys + '","' + en + '","' + next + '","' + grp + '"]';
});
/* what is still English after the pass */
const still = [];
for (const m of out.matchAll(ROW)) {
  const latin = (m[5].match(/[A-Za-z][A-Za-z0-9/\-]*/g) || []).filter((w) => !KEEP.has(w) && !/^[A-Z]$/.test(w));
  if (latin.length) still.push([m[1], m[4], m[5], latin.join(' ')]);
}
console.log('rows changed', changed, '| rows still carrying English', still.length);
samples.forEach(([c, o, n]) => console.log('\n' + c + '\n  old: ' + o + '\n  new: ' + n));
still.slice(0, 12).forEach(([c, e, a, l]) => console.log('\nSTILL ' + c + ' [' + l + ']  ' + e + '\n   ' + a));
if (process.argv.includes('--apply')) { fs.writeFileSync(FILE, out); console.log('WROTE'); }
