/* Standard SAE J1979 mode 01 PIDs (subset) + clearly-marked simulated EV values.
   decode(A,B,C,D) -> engineering value. warn: [low, high] thresholds for on-screen alerts (null = none). */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const P = (id, en, ar, unit, bytes, decode, min, max, warn, extra) =>
    Object.assign({ id, en, ar, unit, bytes, decode, min, max, warn: warn || null, std: true }, extra || {});
  SAD.PIDS = [
    P('04', 'Engine load', 'حمل المحرك', '%', 1, (A) => (A * 100) / 255, 0, 100),
    P('05', 'Coolant temperature', 'حرارة مياه التبريد', '°C', 1, (A) => A - 40, -40, 130, [null, 108]),
    P('06', 'Short fuel trim B1', 'تصحيح الوقود القصير B1', '%', 1, (A) => ((A - 128) * 100) / 128, -30, 30, [-25, 25]),
    P('07', 'Long fuel trim B1', 'تصحيح الوقود الطويل B1', '%', 1, (A) => ((A - 128) * 100) / 128, -30, 30, [-15, 15]),
    P('08', 'Short fuel trim B2', 'تصحيح الوقود القصير B2', '%', 1, (A) => ((A - 128) * 100) / 128, -30, 30, [-25, 25]),
    P('09', 'Long fuel trim B2', 'تصحيح الوقود الطويل B2', '%', 1, (A) => ((A - 128) * 100) / 128, -30, 30, [-15, 15]),
    P('0A', 'Fuel pressure', 'ضغط الوقود', 'kPa', 1, (A) => A * 3, 0, 765),
    P('0B', 'Intake manifold pressure', 'ضغط مانيفولد السحب', 'kPa', 1, (A) => A, 0, 255),
    P('0C', 'Engine speed', 'سرعة المحرك', 'rpm', 2, (A, B) => (A * 256 + B) / 4, 0, 7000, [null, 6500]),
    P('0D', 'Vehicle speed', 'سرعة السيارة', 'km/h', 1, (A) => A, 0, 220),
    P('0E', 'Ignition timing advance', 'توقيت الإشعال', '°', 1, (A) => A / 2 - 64, -64, 64),
    P('0F', 'Intake air temperature', 'حرارة هواء السحب', '°C', 1, (A) => A - 40, -40, 100, [null, 75]),
    P('10', 'Mass air flow (MAF)', 'تدفق الهواء MAF', 'g/s', 2, (A, B) => (A * 256 + B) / 100, 0, 100),
    P('11', 'Throttle position', 'زاوية الخانق', '%', 1, (A) => (A * 100) / 255, 0, 100),
    P('14', 'O2 sensor B1S1 (upstream)', 'حساس الأكسجين B1S1 (أمامي)', 'V', 2, (A) => A / 200, 0, 1.1),
    P('15', 'O2 sensor B1S2 (downstream)', 'حساس الأكسجين B1S2 (خلفي)', 'V', 2, (A) => A / 200, 0, 1.1),
    P('1F', 'Run time since start', 'مدة التشغيل', 's', 2, (A, B) => A * 256 + B, 0, 65535),
    P('21', 'Distance with MIL on', 'المسافة والمصباح مضاء', 'km', 2, (A, B) => A * 256 + B, 0, 65535),
    P('23', 'Fuel rail pressure (gauge)', 'ضغط سكة الوقود', 'kPa', 2, (A, B) => 10 * (A * 256 + B), 0, 655350),
    P('2F', 'Fuel level', 'مستوى الوقود', '%', 1, (A) => (A * 100) / 255, 0, 100, [8, null]),
    P('31', 'Distance since codes cleared', 'المسافة منذ مسح الأكواد', 'km', 2, (A, B) => A * 256 + B, 0, 65535),
    P('33', 'Barometric pressure', 'الضغط الجوي', 'kPa', 1, (A) => A, 0, 255),
    P('42', 'Control module voltage', 'جهد البطارية / الشحن', 'V', 2, (A, B) => (A * 256 + B) / 1000, 8, 16, [11.8, 15.2]),
    P('46', 'Ambient air temperature', 'حرارة الجو', '°C', 1, (A) => A - 40, -40, 60),
    P('49', 'Accelerator pedal position D', 'وضع دواسة الوقود', '%', 1, (A) => (A * 100) / 255, 0, 100),
    P('5B', 'Hybrid battery remaining life', 'عمر بطارية الهايبرد المتبقي', '%', 1, (A) => (A * 100) / 255, 0, 100, [20, null]),
    P('5C', 'Engine oil temperature', 'حرارة زيت المحرك', '°C', 1, (A) => A - 40, -40, 160, [null, 140]),
    P('41', 'Monitor status this drive cycle', 'حالة الفحوصات في الدورة الحالية', '', 4, (A) => A, 0, 255, null, { kind: 'bits' }),
    P('43', 'Absolute load value', 'الحمل المطلق', '%', 2, (A, B) => ((A * 256 + B) * 100) / 255, 0, 25700),
    P('44', 'Commanded equivalence ratio (lambda)', 'نسبة الوقود المطلوبة (لامبدا)', 'λ', 2, (A, B) => (A * 256 + B) / 32768, 0, 2),
    P('45', 'Relative throttle position', 'زاوية الخانق النسبية', '%', 1, (A) => (A * 100) / 255, 0, 100),
    P('4C', 'Commanded throttle actuator', 'الخانق المطلوب من الكمبيوتر', '%', 1, (A) => (A * 100) / 255, 0, 100),
    P('51', 'Fuel type', 'نوع الوقود', '', 1, (A) => A, 0, 23, null, { kind: 'enum' }),
    P('3C', 'Catalyst temperature B1S1', 'حرارة الكاتاليزر B1S1', '°C', 2, (A, B) => (A * 256 + B) / 10 - 40, -40, 6513),
    P('5E', 'Engine fuel rate', 'معدل استهلاك الوقود', 'L/h', 2, (A, B) => (A * 256 + B) / 20, 0, 60)
  ];
  /* NOT standard PIDs: simulator-only high-voltage values so the EV demo has something to show. */
  const X = (id, en, ar, unit, min, max, warn) => ({ id, en, ar, unit, bytes: 0, decode: null, min, max, warn: warn || null, std: false, simulated: true });
  SAD.PIDS_EV = [
    X('XSOC', 'HV battery state of charge (simulated)', 'شحن بطارية الجهد العالي (محاكاة)', '%', 0, 100, [12, null]),
    X('XHVV', 'HV pack voltage (simulated)', 'جهد حزمة البطارية (محاكاة)', 'V', 250, 450),
    X('XHVA', 'HV pack current (simulated)', 'تيار الحزمة (محاكاة)', 'A', -150, 300),
    X('XBTX', 'Battery max cell temp (simulated)', 'أعلى حرارة خلية (محاكاة)', '°C', -10, 70, [null, 50]),
    X('XPWR', 'Traction power (simulated)', 'قدرة الدفع (محاكاة)', 'kW', -60, 150)
  ];
  SAD.pidById = (id) => SAD.PIDS.find((p) => p.id === id) || SAD.PIDS_EV.find((p) => p.id === id);
  SAD.CORE_PIDS = ['0C', '0D', '05', '04', '11', '06', '07', '42'];
  SAD.EV_CORE_PIDS = ['0D', '49', 'XSOC', 'XHVV', 'XHVA', 'XBTX', 'XPWR', '42'];
})();
