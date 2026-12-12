/* Car compatibility matrix, Egyptian market focus.
   IMPORTANT: this file is a STARTING POINT compiled from general market knowledge. Year ranges, engines and protocols are
   approximate and NOT verified on real cars. Statuses:
     tested     = verified on a real car with this app (nothing ships as "tested"; users can mark their own tests in the app)
     documented = covered by a public standard (SAE J1979 / ISO 15765 / EOBD), not verified on this model
     unverified = no evidence either way; do not promise the function
   Never present an "unverified" function as supported. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const S = { T: 'tested', D: 'documented', U: 'unverified' };
  const FUNCS = ['vin', 'dtc', 'live', 'clear', 'oemModules', 'bidir', 'coding', 'hv'];
  const CAN = 'ISO 15765-4 CAN 11-bit 500 kbps (typical, confirm on the car)';
  const KWP = 'ISO 14230 KWP2000 or ISO 9141-2 (older cars, confirm on the car)';
  const list = [];
  /* kind: 'ice' (petrol/diesel standard OBD2), 'ev' (battery-electric), 'phev' (plug-in hybrid), 'hev' */
  const E = (make, model, from, to, engine, kind, proto, note, extra) => {
    /* an empty year range or engine is stored as null/'' and shown as "not stated"; it is never guessed */
    const yFrom = (from == null || from === '') ? null : Number(from);
    const yTo = (to == null || to === '') ? null : Number(to);
    const ice = kind === 'ice' || kind === 'hev';
    const f = ice
      ? { vin: S.D, dtc: S.D, live: S.D, clear: S.D, oemModules: S.U, bidir: S.U, coding: S.U, hv: kind === 'hev' ? S.U : 'n/a' }
      : { vin: S.U, dtc: S.U, live: S.U, clear: S.U, oemModules: S.U, bidir: S.U, coding: S.U, hv: S.U };
    list.push(Object.assign({
      id: (make + '-' + model + '-' + (yFrom == null ? 'na' : yFrom)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
      make, model, from: yFrom, to: yTo, engine: engine || '', kind,
      protocol: proto || CAN, status: ice ? S.D : S.U, functions: f,
      modules: ice ? { generic: ['ECM/PCM', 'TCM (if exposed)'], oem: ['ABS', 'SRS', 'BCM', 'EPS', 'HVAC', 'TPMS'] } : { generic: [], oem: ['BMS', 'VCU', 'MCU', 'OBC', 'DC/DC', 'ABS', 'SRS', 'BCM', 'HVAC'] },
      note: note || ''
    }, extra || {}));
  };
  const EV = 'Standard OBD-II emission services may not exist on a battery-electric car. Reaching battery/motor data needs manufacturer-specific protocols (UDS) and documentation that this app does not include.';
  /* ---- BYD (prominent) ---- */
  E('BYD', 'F3', 2012, 2021, '1.5 L petrol (4G15 family, approx.)', 'ice', KWP, 'Very common in Egypt. Earlier cars may use K-line/KWP: a CAN-only BLE adapter may not connect. Check protocol on the car first.');
  E('BYD', 'L3', 2012, 2018, '1.5 L petrol (approx.)', 'ice', CAN, 'Generic emission services expected via standard OBD-II; body/ABS/SRS modules unverified.');
  E('BYD', 'S6', 2012, 2018, '2.0 L petrol (approx.)', 'ice', CAN, 'Generic emission services expected via standard OBD-II; other modules unverified.');
  E('BYD', 'Atto 3 (Yuan Plus)', 2022, 2026, 'Battery-electric (60.5 kWh class, approx.)', 'ev', 'UDS over CAN, manufacturer-specific: the app reads what that protocol exposes, and says so when a reading is not available', EV);
  E('BYD', 'Dolphin', 2023, 2026, 'Battery-electric', 'ev', 'UDS over CAN, manufacturer-specific: the app reads what that protocol exposes, and says so when a reading is not available', EV);
  E('BYD', 'Seal', 2023, 2026, 'Battery-electric', 'ev', 'UDS over CAN, manufacturer-specific: the app reads what that protocol exposes, and says so when a reading is not available', EV);
  E('BYD', 'Song Plus DM-i', 2023, 2026, '1.5 L petrol plug-in hybrid', 'phev', 'UDS over CAN, manufacturer-specific: the app reads what that protocol exposes, and says so when a reading is not available', 'Engine side may answer standard OBD-II; the hybrid system needs OEM-level access. Treat as unverified.');
  /* ---- Toyota ---- */
  E('Toyota', 'Corolla', 2014, 2024, '1.6 L / 1.8 L / 2.0 L petrol', 'ice', CAN, 'Widely supported by generic OBD-II tools.');
  E('Toyota', 'Yaris', 2014, 2023, '1.3 L / 1.5 L petrol', 'ice', CAN);
  E('Toyota', 'Hilux', 2016, 2024, '2.7 L petrol / 2.4 L and 2.8 L diesel', 'ice', CAN, 'Diesel PIDs differ (no O2 trims like petrol).');
  E('Toyota', 'Fortuner', 2016, 2024, '2.7 L petrol / 2.8 L diesel', 'ice', CAN);
  /* ---- Hyundai ---- */
  E('Hyundai', 'Elantra', 2011, 2023, '1.6 L / 2.0 L petrol', 'ice', CAN);
  E('Hyundai', 'Accent', 2012, 2023, '1.4 L / 1.6 L petrol', 'ice', CAN);
  E('Hyundai', 'Tucson', 2016, 2024, '1.6 L turbo / 2.0 L petrol', 'ice', CAN);
  E('Hyundai', 'Verna', 2008, 2012, '1.4 L / 1.6 L petrol', 'ice', KWP, 'Older Verna may use K-line.');
  /* ---- Nissan ---- */
  E('Nissan', 'Sunny', 2012, 2024, '1.5 L / 1.6 L petrol', 'ice', CAN);
  E('Nissan', 'Sentra', 2013, 2024, '1.6 L / 2.0 L petrol', 'ice', CAN);
  E('Nissan', 'Qashqai', 2014, 2022, '1.2 L turbo / 1.6 L / 2.0 L petrol', 'ice', CAN);
  E('Nissan', 'Juke', 2012, 2019, '1.6 L petrol', 'ice', CAN);
  /* ---- Kia ---- */
  E('Kia', 'Cerato', 2012, 2023, '1.6 L / 2.0 L petrol', 'ice', CAN);
  E('Kia', 'Sportage', 2012, 2024, '1.6 L / 2.0 L petrol', 'ice', CAN);
  E('Kia', 'Picanto', 2012, 2024, '1.0 L / 1.2 L petrol', 'ice', CAN);
  E('Kia', 'Rio', 2012, 2022, '1.4 L / 1.6 L petrol', 'ice', CAN);
  /* ---- MG ---- */
  E('MG', 'ZS', 2019, 2024, '1.5 L petrol', 'ice', CAN, 'Gateway may restrict some modules; verify.');
  E('MG', '5', 2021, 2024, '1.5 L petrol', 'ice', CAN);
  E('MG', 'HS', 2020, 2024, '1.5 L turbo petrol', 'ice', CAN);
  E('MG', 'ZS EV', 2020, 2024, 'Battery-electric', 'ev', 'UDS over CAN, manufacturer-specific: the app reads what that protocol exposes, and says so when a reading is not available', EV);
  /* ---- Chery ---- */
  E('Chery', 'Tiggo 3', 2018, 2024, '1.6 L petrol', 'ice', CAN);
  E('Chery', 'Tiggo 7 Pro', 2021, 2025, '1.5 L turbo petrol', 'ice', CAN);
  E('Chery', 'Tiggo 8 Pro', 2021, 2025, '1.6 L turbo petrol', 'ice', CAN);
  E('Chery', 'Arrizo 5', 2017, 2023, '1.5 L petrol', 'ice', CAN);
  /* ---- Geely ---- */
  E('Geely', 'Emgrand 7', 2016, 2023, '1.5 L / 1.8 L petrol', 'ice', CAN);
  E('Geely', 'Coolray', 2020, 2025, '1.5 L turbo petrol', 'ice', CAN);
  /* ---- Mitsubishi ---- */
  E('Mitsubishi', 'Lancer', 2008, 2017, '1.6 L / 2.0 L petrol', 'ice', CAN);
  E('Mitsubishi', 'Attrage', 2015, 2024, '1.2 L petrol', 'ice', CAN);
  E('Mitsubishi', 'Outlander', 2013, 2024, '2.0 L / 2.4 L petrol', 'ice', CAN);
  /* ---- Chevrolet ---- */
  E('Chevrolet', 'Optra', 2005, 2018, '1.6 L petrol', 'ice', KWP, 'Many Egyptian Optra cars are older; protocol may be K-line.');
  E('Chevrolet', 'Lanos', 1998, 2012, '1.5 L petrol', 'ice', KWP, 'Old OBD generation; often not fully J1979. Treat as unverified.', { status: 'unverified', functions: { vin: S.U, dtc: S.U, live: S.U, clear: S.U, oemModules: S.U, bidir: S.U, coding: S.U, hv: 'n/a' } });
  E('Chevrolet', 'Cruze', 2010, 2019, '1.6 L / 1.8 L petrol', 'ice', CAN);
  E('Chevrolet', 'Aveo', 2008, 2018, '1.4 L / 1.6 L petrol', 'ice', CAN);
  /* ---- Fiat ---- */
  E('Fiat', 'Tipo', 2017, 2024, '1.4 L / 1.6 L petrol', 'ice', CAN);
  E('Fiat', 'Shahin (131)', 1990, 2012, '1.6 L petrol / carburetor-injection mix', 'ice', KWP, 'Very old; may have no usable OBD port.', { status: 'unverified', functions: { vin: S.U, dtc: S.U, live: S.U, clear: S.U, oemModules: S.U, bidir: S.U, coding: S.U, hv: 'n/a' } });
  /* ---- Renault ---- */
  E('Renault', 'Logan', 2008, 2023, '1.4 L / 1.6 L petrol', 'ice', CAN, 'Some Renault models use a K-line for non-engine modules.');
  E('Renault', 'Duster', 2013, 2024, '1.6 L / 1.3 L turbo petrol', 'ice', CAN);
  E('Renault', 'Megane', 2010, 2020, '1.6 L petrol', 'ice', CAN);
  E('Renault', 'Sandero', 2013, 2023, '1.6 L petrol', 'ice', CAN);
  /* ---- Skoda / VW ---- */
  E('Skoda', 'Octavia', 2010, 2024, '1.4 L / 1.6 L / 1.8 L TSI', 'ice', CAN, 'VAG cars use manufacturer protocols (UDS/KWP) for non-engine modules.');
  E('Skoda', 'Rapid', 2014, 2021, '1.4 L / 1.6 L petrol', 'ice', CAN);
  E('Volkswagen', 'Golf', 2010, 2023, '1.4 L TSI / 1.6 L', 'ice', CAN);
  E('Volkswagen', 'Jetta', 2011, 2023, '1.4 L TSI / 1.6 L', 'ice', CAN);
  E('Volkswagen', 'Tiguan', 2012, 2024, '1.4 L / 2.0 L TSI', 'ice', CAN);
  E('Volkswagen', 'Passat', 2011, 2022, '1.8 L / 2.0 L TSI', 'ice', CAN);
  /* ---- Suzuki ---- */
  E('Suzuki', 'Swift', 2012, 2024, '1.2 L petrol', 'ice', CAN);
  E('Suzuki', 'Dzire', 2018, 2024, '1.2 L petrol', 'ice', CAN);
  E('Suzuki', 'Ertiga', 2019, 2024, '1.5 L petrol', 'ice', CAN);
  /* ---- Opel ---- */
  E('Opel', 'Astra', 2008, 2020, '1.4 L / 1.6 L petrol', 'ice', CAN);
  E('Opel', 'Corsa', 2008, 2020, '1.2 L / 1.4 L petrol', 'ice', CAN);
  /* ---- Haval / Changan / others ---- */
  E('Haval', 'Jolion', 2022, 2025, '1.5 L turbo petrol', 'ice', CAN);
  E('Haval', 'H6', 2020, 2025, '1.5 L turbo / 2.0 L turbo petrol', 'ice', CAN);
  E('Changan', 'CS35 Plus', 2019, 2025, '1.6 L / 1.4 L turbo petrol', 'ice', CAN);
  E('Changan', 'Alsvin', 2019, 2025, '1.5 L / 1.4 L turbo petrol', 'ice', CAN);
  E('Changan', 'CS75 Plus', 2020, 2025, '1.5 L / 2.0 L turbo petrol', 'ice', CAN);
  E('Honda', 'Civic', 2012, 2022, '1.5 L turbo / 1.8 L petrol', 'ice', CAN);
  E('Peugeot', '301', 2013, 2022, '1.6 L petrol', 'ice', CAN);
  E('Jetour', 'X70', 2020, 2025, '1.5 L turbo petrol', 'ice', CAN);


  /* ---- Added from the sourced 45-row proposal (AMIC Egypt Nov 2025 segment pages + Wikipedia production years).
     from/to are null where no source confirms which generation Egypt sells: those rows read "not stated" and are never
     matched to a specific year. Engine is empty unless a source gives it. Kind is 'ice' with a note where hybrid or
     plug-in variants exist and have not been confirmed. ---- */
  const NOTE_HYB = 'Hybrid or plug-in versions of this model exist in some markets. Confirm which variant the car is before relying on OBD support; the app does not promise hybrid-system access.';
  const NOTE_KLINE = 'Older or diesel versions may use K-line rather than CAN. Confirm the protocol on the car before relying on a CAN-only adapter.';
  /* Car-B / Car-C */
  E('Suzuki', 'Baleno', null, 2025, '', 'ice', CAN);
  E('Renault', 'Taliant', null, 2025, '', 'ice', CAN);
  E('Renault', 'Kardian', 2023, 2025, '', 'ice', CAN);
  E('BAIC', 'U5 Plus', null, 2025, '', 'ice', CAN);
  E('Citroen', 'C4X', null, 2025, '', 'ice', CAN);
  E('Hyundai', 'i30', null, 2025, '', 'ice', CAN);
  E('Toyota', 'Camry', null, 2025, '', 'ice', CAN, NOTE_HYB);
  E('Honda', 'Accord', null, 2025, '', 'ice', CAN, NOTE_HYB);
  E('Chery', 'Arrizo 8', 2022, 2025, '', 'ice', CAN);
  E('Alfa Romeo', 'Giulia', null, 2025, '', 'ice', CAN, NOTE_HYB);
  E('Mitsubishi', 'Xpander', 2017, 2025, '', 'ice', CAN);
  /* SUVs */
  E('Chery', 'Tiggo 4 Pro', null, 2025, '', 'ice', CAN);
  E('Geely', 'GX3 Pro', null, 2025, '', 'ice', CAN);
  E('Peugeot', '2008', 2019, 2025, '', 'ice', CAN);
  E('Citroen', 'C4 (new)', null, 2025, '', 'ice', CAN);
  E('Opel', 'Mokka', 2020, 2025, '', 'ice', CAN);
  E('Toyota', 'Urban Cruiser', null, 2025, '', 'ice', CAN, NOTE_HYB);
  E('Kia', 'XCeed', null, 2025, '', 'ice', CAN);
  E('Fiat', '500X', 2014, 2024, '', 'ice', CAN);
  E('BAIC', 'X55', null, 2025, '', 'ice', CAN);
  E('Renault', 'Austral', 2022, 2025, '', 'ice', CAN);
  E('Citroen', 'C5 Aircross', 2017, 2025, '', 'ice', CAN);
  E('MG', 'RX5', null, 2025, '', 'ice', CAN);
  E('Peugeot', '3008 (P64)', 2024, 2025, '', 'ice', CAN);
  E('Opel', 'Grandland X', 2017, 2024, '', 'ice', CAN);
  E('Changan', 'CS55 Plus', 2021, 2025, '', 'ice', CAN);
  E('MG', 'One', 2021, 2025, '', 'ice', CAN);
  E('Geely', 'Okavango', 2020, 2025, '', 'ice', CAN);
  E('Chery', 'Tiggo 9', 2024, 2025, '', 'ice', CAN, NOTE_HYB);
  E('Jeep', 'Grand Cherokee', null, 2025, '', 'ice', CAN, NOTE_HYB);
  E('Hyundai', 'Santa Fe', null, 2025, '', 'ice', CAN);
  E('Kia', 'Sorento', null, 2025, '', 'ice', CAN);
  E('Toyota', 'Land Cruiser Prado', null, 2025, '', 'ice', CAN);
  E('Haval', 'H7', 2023, 2025, '', 'ice', CAN);
  E('BAIC', 'X7', 2020, 2025, '', 'ice', CAN);
  E('BAIC', 'BJ30', null, 2025, '', 'ice', CAN);
  /* pickups, bus, used-market cars */
  E('Chevrolet', 'T-Series / TFR single cab (الدبابة)', null, 2025, '', 'ice', CAN, NOTE_KLINE, { id: 'chevrolet-tfr-single-cab' });
  E('Chevrolet', 'RT95', null, 2025, '', 'ice', CAN, NOTE_KLINE);
  E('JMC', 'Boarding', null, 2025, '', 'ice', CAN, NOTE_KLINE);
  E('Nissan', 'Navara', null, 2025, '', 'ice', CAN);
  E('Toyota', 'Hiace', null, 2025, '', 'ice', CAN, NOTE_KLINE);
  E('Subaru', 'Forester', null, 2025, '', 'ice', CAN);
  E('Kia', 'Soluto (Pegas)', 2017, 2025, '', 'ice', CAN);
  E('Renault', 'Fluence', 2009, 2020, '1.6 L petrol (HR16DE, 114 PS, Egypt spec)', 'ice', CAN, NOTE_KLINE);
  E('Lada', 'Granta', 2011, 2025, '', 'ice', CAN, NOTE_KLINE);

  SAD.COMPAT = { list, FUNCS, STATUS: S, note: 'approximate-unverified' };
  SAD.compatMakes = () => Array.from(new Set(list.map((c) => c.make)));
  SAD.compatModels = (make) => list.filter((c) => c.make === make);
  /* user-recorded local test results override the shipped status only for that function, and only on that user's device */
  SAD.compatEffective = function (entry) {
    const t = (SAD.db && SAD.db.compatTests && SAD.db.compatTests[entry.id]) || {};
    const f = Object.assign({}, entry.functions);
    Object.keys(t).forEach((k) => { if (t[k] && t[k].result === 'pass') f[k] = 'tested'; });
    return f;
  };
  SAD.compatHasYears = (c) => c.from != null && c.to != null;
  /* a row with no confirmed year range matches as "year not stated": it is offered for the model, never claimed for a year */
  SAD.findCompat = (make, model, year) => {
    const same = list.filter((c) => c.make === make && c.model === model);
    if (!same.length) return undefined;
    const y = (year == null || year === '') ? null : Number(year);
    if (y == null || isNaN(y)) return same[0];
    const hit = same.find((c) => SAD.compatHasYears(c) && y >= c.from && y <= c.to);
    if (hit) return hit;
    return same.find((c) => !SAD.compatHasYears(c));
  };
})();
