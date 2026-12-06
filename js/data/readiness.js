/* Readiness monitors from Mode 01 PID 01. Bit layout: SAE J1979 / ISO 15031-5 (public index: obd2pid.com/pids/01-01). */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const SPARK = [['B', 0, 'B', 4, 'misfire', 'Misfire', 'الميسفاير'], ['B', 1, 'B', 5, 'fuel', 'Fuel system', 'نظام الوقود'], ['B', 2, 'B', 6, 'comp', 'Components', 'المكونات'],
    ['C', 0, 'D', 0, 'cat', 'Catalyst', 'الكاتاليزر'], ['C', 1, 'D', 1, 'hcat', 'Heated catalyst', 'الكاتاليزر المسخّن'], ['C', 2, 'D', 2, 'evap', 'Evaporative system', 'نظام أبخرة الوقود'],
    ['C', 3, 'D', 3, 'air', 'Secondary air', 'الهواء الثانوي'], ['C', 4, 'D', 4, 'gpf', 'Gasoline particulate filter', 'فلتر جسيمات البنزين'], ['C', 5, 'D', 5, 'o2', 'Oxygen sensor', 'حساس الأكسجين'],
    ['C', 6, 'D', 6, 'o2h', 'Oxygen sensor heater', 'سخان حساس الأكسجين'], ['C', 7, 'D', 7, 'egr', 'EGR system', 'نظام EGR']];
  const DIESEL = [['B', 0, 'B', 4, 'misfire', 'Misfire', 'الميسفاير'], ['B', 1, 'B', 5, 'fuel', 'Fuel system', 'نظام الوقود'], ['B', 2, 'B', 6, 'comp', 'Components', 'المكونات'],
    ['C', 0, 'D', 0, 'nmhc', 'NMHC catalyst', 'كاتاليزر NMHC'], ['C', 1, 'D', 1, 'nox', 'NOx / SCR', 'NOx / SCR'], ['C', 3, 'D', 3, 'boost', 'Boost pressure', 'ضغط التيربو'],
    ['C', 5, 'D', 5, 'egs', 'Exhaust gas sensor', 'حساس العادم'], ['C', 6, 'D', 6, 'pm', 'Particulate filter', 'فلتر الجسيمات'], ['C', 7, 'D', 7, 'egrvvt', 'EGR / VVT', 'EGR / VVT']];
  SAD.readiness = {
    decode: function (b) {
      if (!b || b.length < 4) return null;
      const by = { A: b[0], B: b[1], C: b[2], D: b[3] };
      const bit = (name, n) => (by[name] >> n) & 1;
      const diesel = !!bit('B', 3);
      const monitors = (diesel ? DIESEL : SPARK).map(([ab, an, ib, inn, key, en, ar]) => ({ key, en, ar, available: !!bit(ab, an), complete: !bit(ib, inn) }));
      const out = { mil: !!bit('A', 7), count: by.A & 0x7f, diesel, monitors, raw: b.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ') };
      out.available = monitors.filter((m) => m.available);
      out.notReady = out.available.filter((m) => !m.complete);
      return out;
    }
  };
})();
