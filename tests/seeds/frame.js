/* one seed for every printed document: a shop with customers and invoices, a parts book long enough
   to run to a second page, a delivery, a handover, a scan and a readiness result. Kept in the repo so
   the frame check measures the same paper on every machine. */
SAD.db.shop = {
  custs: [
    { id: 'c1', name: 'أحمد سيد', phone: '01001234567', car: 'تويوتا كورولا ٢٠١٦', plate: 'ABC 123' },
    { id: 'c2', name: 'منى عبد الله', phone: '01112223334', car: 'فيات ١٢٨', plate: 'XYZ 456' }
  ],
  jobs: [
    { id: 'j1', no: 'INV-1042', custId: 'c1', ts: Date.now() - 3 * 864e5, car: 'تويوتا كورولا ٢٠١٦', plate: 'ABC 123', work: 'تغيير طقم بوجيهات وتنظيف البوابة', km: 120400, labour: 350, parts: [{ name: 'طقم بوجيهات NGK', qty: 1, cost: 180 }, { name: 'فلتر هواء', qty: 4, cost: 180 }], status: 'خلصان' },
    { id: 'j2', no: 'INV-1043', custId: 'c2', ts: Date.now() - 864e5, car: 'فيات ١٢٨', plate: 'XYZ 456', work: 'زيت وفلتر', km: 88000, labour: 120, parts: [{ name: 'زيت موتور 5W-30', qty: 4, cost: 290 }], status: 'شغال' }
  ],
  parts: [
    { id: 'p1', name: 'فلتر زيت', supplier: 'التوحيد', unit: 'قطعة', cost: 90, price: 140 },
    { id: 'p2', name: 'طقم بوجيهات NGK', supplier: 'الأمانة', unit: 'طقم', cost: 180, price: 260 }
  ]
};
SAD.db.shop.parts = [
{ id: 'p1', name: 'قطعة رقم 1', supplier: 'التوحيد', unit: 'قطعة', cost: 60, price: 90 },
{ id: 'p2', name: 'قطعة رقم 2', supplier: 'التوحيد', unit: 'قطعة', cost: 70, price: 100 },
{ id: 'p3', name: 'قطعة رقم 3', supplier: 'التوحيد', unit: 'قطعة', cost: 80, price: 110 },
{ id: 'p4', name: 'قطعة رقم 4', supplier: 'التوحيد', unit: 'قطعة', cost: 90, price: 120 },
{ id: 'p5', name: 'قطعة رقم 5', supplier: 'التوحيد', unit: 'قطعة', cost: 100, price: 130 },
{ id: 'p6', name: 'قطعة رقم 6', supplier: 'التوحيد', unit: 'قطعة', cost: 110, price: 140 },
{ id: 'p7', name: 'قطعة رقم 7', supplier: 'التوحيد', unit: 'قطعة', cost: 120, price: 150 },
{ id: 'p8', name: 'قطعة رقم 8', supplier: 'التوحيد', unit: 'قطعة', cost: 130, price: 160 },
{ id: 'p9', name: 'قطعة رقم 9', supplier: 'التوحيد', unit: 'قطعة', cost: 140, price: 170 },
{ id: 'p10', name: 'قطعة رقم 10', supplier: 'التوحيد', unit: 'قطعة', cost: 150, price: 180 },
{ id: 'p11', name: 'قطعة رقم 11', supplier: 'التوحيد', unit: 'قطعة', cost: 160, price: 190 },
{ id: 'p12', name: 'قطعة رقم 12', supplier: 'التوحيد', unit: 'قطعة', cost: 170, price: 200 },
{ id: 'p13', name: 'قطعة رقم 13', supplier: 'التوحيد', unit: 'قطعة', cost: 180, price: 210 },
{ id: 'p14', name: 'قطعة رقم 14', supplier: 'التوحيد', unit: 'قطعة', cost: 190, price: 220 },
{ id: 'p15', name: 'قطعة رقم 15', supplier: 'التوحيد', unit: 'قطعة', cost: 200, price: 230 },
{ id: 'p16', name: 'قطعة رقم 16', supplier: 'التوحيد', unit: 'قطعة', cost: 210, price: 240 },
{ id: 'p17', name: 'قطعة رقم 17', supplier: 'التوحيد', unit: 'قطعة', cost: 220, price: 250 },
{ id: 'p18', name: 'قطعة رقم 18', supplier: 'التوحيد', unit: 'قطعة', cost: 230, price: 260 },
{ id: 'p19', name: 'قطعة رقم 19', supplier: 'التوحيد', unit: 'قطعة', cost: 240, price: 270 },
{ id: 'p20', name: 'قطعة رقم 20', supplier: 'التوحيد', unit: 'قطعة', cost: 250, price: 280 },
{ id: 'p21', name: 'قطعة رقم 21', supplier: 'التوحيد', unit: 'قطعة', cost: 260, price: 290 },
{ id: 'p22', name: 'قطعة رقم 22', supplier: 'التوحيد', unit: 'قطعة', cost: 270, price: 300 },
{ id: 'p23', name: 'قطعة رقم 23', supplier: 'التوحيد', unit: 'قطعة', cost: 280, price: 310 },
{ id: 'p24', name: 'قطعة رقم 24', supplier: 'التوحيد', unit: 'قطعة', cost: 290, price: 320 },
{ id: 'p25', name: 'قطعة رقم 25', supplier: 'التوحيد', unit: 'قطعة', cost: 300, price: 330 },
{ id: 'p26', name: 'قطعة رقم 26', supplier: 'التوحيد', unit: 'قطعة', cost: 310, price: 340 },
{ id: 'p27', name: 'قطعة رقم 27', supplier: 'التوحيد', unit: 'قطعة', cost: 320, price: 350 },
{ id: 'p28', name: 'قطعة رقم 28', supplier: 'التوحيد', unit: 'قطعة', cost: 330, price: 360 },
{ id: 'p29', name: 'قطعة رقم 29', supplier: 'التوحيد', unit: 'قطعة', cost: 340, price: 370 },
{ id: 'p30', name: 'قطعة رقم 30', supplier: 'التوحيد', unit: 'قطعة', cost: 350, price: 380 }
];
SAD.db.deliveries = [{ id: 'd1', vehicleId: 'v1', ts: Date.now() - 3600e3, who: 'أحمد سيد', note: 'مفتاح احتياطي اتسلم',
  items: [
    { k: 'oil', en: 'Engine oil level', ar: 'زيت الموتور', state: 'ok' },
    { k: 'cool', en: 'Coolant level', ar: 'مية التبريد', state: 'ok' },
    { k: 'tyres', en: 'Tyre pressure', ar: 'ضغط الكاوتش', state: 'no' },
    { k: 'lamps', en: 'Lamps', ar: 'اللمبات', state: 'ok' },
    { k: 'wiring', en: 'Wiring and loose connectors', ar: 'السلوك والفيش المفصولة', state: 'ok' },
    { k: 'notes', en: 'Old notes on the car', ar: 'الملاحظات القديمة على العربية', state: 'ok' }] }];
SAD.db.handovers = [{ id: 'h1', vehicleId: 'v1', ts: Date.now() - 7200e3, note: 'العربية اتسلمت لصاحبها بعد تغيير البوجيهات', odo: '120400', photos: [] }];
/* one story: a misfire on cylinders 1 and 4, the cause is ignition, the work is ignition */
SAD.db.scans = [{ id: 's1', vehicleId: 'v1', ts: Date.now() - 3600e3, dtcs: [{ code: 'P0300', status: 'stored', module: 'engine' }, { code: 'P0304', status: 'stored', module: 'engine' }] }];
SAD.db.logs = [{ id: 'l1', vehicleId: 'v1', ts: Date.now() - 864e5, plate: 'ABC 123', codes: ['P0300', 'P0304'], symptoms: 'العربية بتقطع وهي باردة', work: 'تغيير طقم بوجيهات وتنظيف البوابة' }];
SAD.db.scans = [{ id: 's1', vehicleId: 'v1', ts: Date.now() - 3600e3, dtcs: [{ code: 'P0300', status: 'stored', module: 'engine' }] }];
SAD.readyResult = { available: [{ name: 'Catalyst', ar: 'الكاتاليزر', complete: true }, { name: 'O2 sensor', ar: 'حساس الأكسجين', complete: true }, { name: 'EVAP', ar: 'الإيفاب', complete: false }], notReady: ['EVAP'], diesel: false, monitors: [] };
