/* Second data pack for the compatibility matrix: every electric model that is actually sold in Egypt,
   and the brands the first pack did not cover (Mercedes-Benz, BMW, Audi, Seat, Volvo, Mini).
   Same honesty rules as cars.js: no entry is marked tested, year ranges and engines are approximate,
   and nothing about a battery is claimed because generic OBD-II cannot read it. */
(function () {
  const SAD = window.SAD; const C = SAD.COMPAT; if (!C) return;
  const S = C.STATUS;
  const CAN = 'ISO 15765-4 CAN 11-bit 500 kbps (typical, confirm on the car)';
  const KWP = 'ISO 14230 KWP2000 or ISO 9141-2 (older cars, confirm on the car)';
  const id = (make, model, from) => (make + '-' + model + '-' + from).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const has = (make, model) => C.list.some((c) => c.make === make && c.model === model);
  const push = (e) => { if (!has(e.make, e.model)) C.list.push(e); };
  const base = (make, model, from, to, engine, kind, note) => {
    const ev = kind !== 'ice' && kind !== 'hev';
    const f = ev
      ? { vin: S.U, dtc: S.U, live: S.U, clear: S.U, oemModules: S.U, bidir: S.U, coding: S.U, hv: S.U }
      : { vin: S.D, dtc: S.D, live: S.D, clear: S.D, oemModules: S.U, bidir: S.U, coding: S.U, hv: kind === 'hev' ? S.U : 'n/a' };
    return {
      id: id(make, model, from), make, model, from: from == null ? null : from, to: to == null ? null : to,
      engine: engine || '', kind, protocol: (from != null && from < 2001) ? KWP : CAN,
      status: ev ? S.U : S.D, functions: f,
      modules: ev ? { generic: [], oem: ['BMS', 'VCU', 'MCU', 'OBC', 'DC/DC', 'ABS', 'SRS', 'BCM', 'HVAC'] } : { generic: ['ECM/PCM', 'TCM (if exposed)'], oem: ['ABS', 'SRS', 'BCM', 'EPS', 'HVAC', 'TPMS'] },
      note: note || ''
    };
  };
  const EV = [
    ['BYD', 'Dolphin Surf', 2026, 2026, 'ev', 'Battery-electric compact hatch', 'Sold in Egypt by Mansour/Man Dream (the Dolphin is rebranded Dolphin Surf here). Electric cars are not required to expose engine OBD-II data: expect body/chassis/network codes at best, never battery health.'],
    ['BYD', 'Sealion 6 EV', 2026, 2026, 'ev', 'Battery-electric compact SUV', 'The Song Plus EV, rebranded Sealion 6 EV for Egypt. Battery state of charge and cell data are manufacturer data, not generic OBD-II.'],
    ['BYD', 'Sealion 6 DM-i', 2026, 2026, 'phev', '1.5 L petrol + electric motor (DM-i)', 'Plug-in hybrid: the petrol engine side can expose standard OBD-II; the high-voltage side needs manufacturer data.'],
    ['BYD', 'Sealion 5 DM-i', 2026, 2026, 'phev', '1.5 L petrol + electric motor (DM-i)', 'Plug-in hybrid sold in Egypt. Standard OBD-II covers the engine side only.'],
    ['BYD', 'Atto 8', 2026, 2026, 'phev', 'Plug-in hybrid 7-seat SUV', 'Sold in Egypt as a plug-in hybrid. Battery and motor data are not readable over generic OBD-II.'],
    ['BYD', 'Ti7', 2026, 2026, 'phev', 'Plug-in hybrid (DM-i)', 'Listed in the Egyptian DM-i line-up. Treat every high-voltage reading as unavailable over generic OBD-II.'],
    ['BYD', 'M9 DM-i', 2026, 2026, 'phev', 'Plug-in hybrid MPV', 'Sold in Egypt as a plug-in hybrid. Engine side only for standard OBD-II.'],
    ['Geely', 'EX2', 2026, 2027, 'ev', 'Battery-electric small hatch', 'One of the most registered EVs in Egypt in late 2026. No generic OBD-II requirement on electric cars: expect body/chassis/network codes only.'],
    ['Geely', 'EX5', 2026, 2026, 'ev', 'Battery-electric compact SUV', 'Sold in Egypt by Abu Ghali Motors. Battery health is not available over generic OBD-II.'],
    ['Geely', 'EX5 EM-i', 2026, 2026, 'phev', '1.5 L petrol + electric motor (EM-i)', 'Plug-in hybrid version. Engine side only for standard OBD-II.'],
    ['Geely', 'EX5 EM-R', 2026, 2026, 'phev', 'Range-extender (REEV)', 'Range-extender version: the petrol engine drives a generator. Standard OBD-II may reach the engine controller only.'],
    ['Kia', 'EV3', 2025, 2026, 'ev', 'Battery-electric compact SUV', 'Sold in Egypt by EIT. Battery and charging data are manufacturer-specific.'],
    ['Kia', 'EV5', 2026, 2026, 'ev', 'Battery-electric SUV', 'Sold in Egypt. No generic battery-health reading over OBD-II.'],
    ['Kia', 'EV6', 2022, 2026, 'ev', 'Battery-electric crossover', 'Sold in Egypt. Expect body/chassis/network codes at best over generic OBD-II.'],
    ['Kia', 'EV9', 2024, 2026, 'ev', 'Battery-electric 7-seat SUV', 'Sold in Egypt. High-voltage data needs manufacturer equipment.'],
    ['XPeng', 'P7', 2025, 2026, 'ev', 'Battery-electric sedan', 'Sold in Egypt by Raya Auto. Battery and charging data are not generic OBD-II.'],
    ['XPeng', 'P7+', 2026, 2026, 'ev', 'Battery-electric sedan', 'Launched in Egypt. Treat battery data as manufacturer-only.'],
    ['XPeng', 'G6', 2025, 2026, 'ev', 'Battery-electric SUV', 'Sold in Egypt. No battery-health figure over generic OBD-II.'],
    ['XPeng', 'G7', 2026, 2026, 'phev', 'Range-extender (REEV)', 'Range-extender version sold in Egypt. Engine side only for standard OBD-II.'],
    ['XPeng', 'G9', 2025, 2026, 'ev', 'Battery-electric large SUV', 'Sold in Egypt. Manufacturer data for the battery and charging.'],
    ['XPeng', 'X9', 2026, 2026, 'phev', 'Range-extender MPV (REEV)', 'Sold in Egypt. Engine side only for standard OBD-II.'],
    ['XPeng', 'GX', 2026, 2026, 'phev', 'Range-extender SUV (REEV)', 'Sold in Egypt. Standard OBD-II reaches the engine controller only.'],
    ['IM', 'IM5', 2026, 2026, 'ev', 'Battery-electric sedan', 'IM Motors, launched in Egypt by Mansour. Battery data is manufacturer-only.'],
    ['IM', 'IM6', 2026, 2026, 'ev', 'Battery-electric SUV', 'Sold in Egypt. No generic battery-health reading.'],
    ['IM', 'LS7', 2026, 2026, 'ev', 'Battery-electric large SUV', 'Sold in Egypt. Expect body/chassis/network codes at best.'],
    ['IM', 'LS9', 2026, 2026, 'phev', 'Range-extender SUV (REEV)', 'Sold in Egypt. Engine side only for standard OBD-II.'],
    ['ROX', '01', 2026, 2026, 'phev', 'Range-extender SUV (REEV)', 'Sold in Egypt by Al-Sharif group. Engine side only for standard OBD-II.'],
    ['ROX', 'Adamas', 2026, 2026, 'phev', 'Range-extender SUV (REEV)', 'Sold in Egypt. Standard OBD-II reaches the engine controller only.'],
    ['Avatr', '07', 2026, 2026, 'phev', 'Range-extender SUV (REEV)', 'Launched in Egypt. Battery data is manufacturer-only.'],
    ['Deepal', 'S09', 2026, 2026, 'phev', 'Range-extender SUV (REEV)', 'Sold in Egypt. Engine side only for standard OBD-II.'],
    ['DFSK', 'E5', 2026, 2026, 'phev', 'Range-extender SUV (REEV)', 'Sold in Egypt as a low-cost range-extender. Engine side only for standard OBD-II.'],
    ['Chery', 'EQ7', 2025, 2026, 'ev', 'Battery-electric SUV', 'Chery\'s electric SUV in Egypt (GB Auto). Battery data is manufacturer-only.'],
    ['MG', 'MG4', 2024, 2026, 'ev', 'Battery-electric hatch', 'Sold in Egypt by Mansour; the cheapest electric hatch on the market. No battery-health figure over generic OBD-II.'],
    ['Zeekr', 'X', 2025, 2026, 'ev', 'Battery-electric compact SUV', 'Sold in Egypt. Battery and charging data are manufacturer-specific.'],
    ['Zeekr', '001', 2025, 2026, 'ev', 'Battery-electric shooting brake', 'Sold in Egypt. Expect body/chassis/network codes at best.'],
    ['Neta', 'X', 2026, 2026, 'ev', 'Battery-electric compact SUV', 'Neta, distributed in Egypt by NATCO. Manufacturer data for the battery.'],
    ['GWM', 'Ora 03', 2025, 2026, 'ev', 'Battery-electric hatch', 'Sold in Egypt. No generic battery-health reading.'],
    ['GWM', 'Ora 07 (Lightning Cat)', 2025, 2026, 'ev', 'Battery-electric sedan', 'Sold in Egypt. Manufacturer data for the battery and charging.'],
    ['Mini', 'Countryman E', 2025, 2026, 'ev', 'Battery-electric compact SUV', 'Sold in Egypt. Battery data is manufacturer-only.'],
    ['Tesla', 'Model 3', 2024, 2026, 'ev', 'Battery-electric sedan', 'Imported into Egypt, no official dealer network: confirm parts and service before buying. No battery-health reading over generic OBD-II.'],
    ['Tesla', 'Model Y', 2024, 2026, 'ev', 'Battery-electric SUV', 'Imported into Egypt, no official dealer network. Manufacturer data for the battery.'],
  ];
  const ICE = [
    ['Mercedes-Benz', 'C180', 2014, 2021, '1.6 L turbo petrol (M274)', 'Very common in Egypt. Standard OBD-II covers the engine; ABS/SRS/BCM need manufacturer access.'],
    ['Mercedes-Benz', 'C200', 2014, 2024, '2.0 L turbo petrol (M274/M264)', 'Common in Egypt. Treat the year range and engine as approximate until confirmed on the car.'],
    ['Mercedes-Benz', 'E200', 2016, 2023, '2.0 L turbo petrol (M274/M264)', 'Common in Egypt. Standard OBD-II for the engine side.'],
    ['Mercedes-Benz', 'GLC 200', 2016, 2023, '2.0 L turbo petrol (M274)', 'Sold in Egypt. Approximate year range; confirm on the car.'],
    ['Mercedes-Benz', 'A200', 2013, 2022, '1.6/1.3 L turbo petrol', 'Sold in Egypt. Standard OBD-II for the engine side.'],
    ['Mercedes-Benz', 'CLA 200', 2014, 2022, '1.6 L turbo petrol', 'Sold in Egypt. Approximate year range.'],
    ['Mercedes-Benz', 'S500', 2014, 2020, '4.7 L twin-turbo V8', 'Sold in Egypt in small numbers. Engine side only for standard OBD-II.'],
    ['BMW', '320i', 2012, 2024, '2.0 L turbo petrol (N20/B48)', 'Common in Egypt. Approximate year range; confirm on the car.'],
    ['BMW', '520i', 2010, 2023, '2.0 L turbo petrol (N20/B48)', 'Common in Egypt. Standard OBD-II for the engine side.'],
    ['BMW', 'X1 sDrive18i', 2016, 2024, '1.5/2.0 L turbo petrol', 'Sold in Egypt. Approximate year range.'],
    ['BMW', 'X3 xDrive20i', 2018, 2024, '2.0 L turbo petrol (B48)', 'Sold in Egypt. Standard OBD-II for the engine side.'],
    ['BMW', '118i', 2012, 2022, '1.5/1.6 L turbo petrol', 'Sold in Egypt. Approximate year range.'],
    ['BMW', '730Li', 2016, 2022, '2.0 L turbo petrol (B48)', 'Sold in Egypt in small numbers. Engine side only for standard OBD-II.'],
    ['Audi', 'A3', 2013, 2023, '1.4/1.6 L turbo petrol', 'Sold in Egypt. Approximate year range; confirm on the car.'],
    ['Audi', 'A4', 2016, 2023, '1.4/2.0 L turbo petrol', 'Sold in Egypt. Standard OBD-II for the engine side.'],
    ['Audi', 'A6', 2012, 2023, '2.0 L turbo petrol', 'Sold in Egypt. Approximate year range.'],
    ['Audi', 'Q3', 2019, 2024, '1.4/1.5 L turbo petrol', 'Sold in Egypt. Standard OBD-II for the engine side.'],
    ['Audi', 'Q5', 2017, 2024, '2.0 L turbo petrol', 'Sold in Egypt. Approximate year range.'],
    ['Audi', 'Q7', 2016, 2023, '3.0 L supercharged petrol', 'Sold in Egypt in small numbers. Engine side only.'],
    ['Seat', 'Ibiza', 2012, 2020, '1.4/1.6 L petrol', 'Sold in Egypt in small numbers. Approximate year range.'],
    ['Seat', 'Leon', 2013, 2022, '1.4/1.8 L turbo petrol', 'Sold in Egypt in small numbers. Standard OBD-II for the engine side.'],
    ['Seat', 'Arona', 2018, 2023, '1.0/1.5 L turbo petrol', 'Sold in Egypt. Approximate year range.'],
    ['Seat', 'Ateca', 2017, 2023, '1.4/1.5 L turbo petrol', 'Sold in Egypt. Standard OBD-II for the engine side.'],
    ['Volvo', 'XC40', 2018, 2024, '2.0 L turbo petrol (T4/T5)', 'Sold in Egypt. Approximate year range.'],
    ['Volvo', 'XC60', 2018, 2024, '2.0 L turbo petrol (T5)', 'Sold in Egypt. Standard OBD-II for the engine side.'],
    ['Volvo', 'S60', 2019, 2024, '2.0 L turbo petrol (T4/T5)', 'Sold in Egypt. Approximate year range.'],
    ['Mini', 'Cooper', 2014, 2024, '1.5/2.0 L turbo petrol', 'Sold in Egypt. Approximate year range.'],
    ['Mini', 'Countryman', 2017, 2024, '1.5/2.0 L turbo petrol', 'Sold in Egypt. Standard OBD-II for the engine side.'],
  ];
  /* tuple order: make, model, from, to, kind, engine, note */
  EV.forEach((r) => push(base(r[0], r[1], r[2], r[3], r[5], r[4], r[6])));
  ICE.forEach((r) => push(base(r[0], r[1], r[2], r[3], r[4], 'ice', r[5])));
  /* the general list is combustion only; electric cars live in their own section */
  C.isEV = (c) => c.kind === 'ev' || c.kind === 'phev';
  C.evList = () => C.list.filter(C.isEV);
  C.fuelList = () => C.list.filter((c) => !C.isEV(c));
  C.evMakes = () => Array.from(new Set(C.evList().map((c) => c.make))).sort();
  C.evModels = (make) => C.evList().filter((c) => c.make === make);
})();
