/* Fourth data pack for the compatibility matrix: more of the models that are actually on Egyptian
   roads, including the makes the first three packs never reached (Mazda, Ford, Isuzu, Daewoo,
   Speranza, Brilliance, JAC, Lexus, Land Rover, Dodge, GMC, Cadillac).
   Same rules as the other packs, and one more: a field we cannot stand behind is left out of the
   record entirely rather than shown as "unknown". No horsepower, no fuel figures, no prices, and
   no per-model fault list: none of that is in here and none of it is invented.
   Year ranges and engines are approximate market knowledge, and the note on every entry says so. */
(function () {
  const SAD = window.SAD; const C = SAD.COMPAT; if (!C) return;
  const S = C.STATUS;
  const CAN = 'ISO 15765-4 CAN 11-bit 500 kbps (typical, confirm on the car)';
  const KWP = 'ISO 14230 KWP2000 or ISO 9141-2 (older cars, confirm on the car)';
  const UDS = 'UDS over CAN, manufacturer-specific: the app reads what that protocol exposes, and says so when a reading is not available';
  const id = (make, model, from) => (make + '-' + model + '-' + (from == null ? 'na' : from)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const has = (make, model) => C.list.some((c) => c.make === make && c.model === model);
  /* One note per case, in both languages. Nothing per entry, because every entry has the same
     honest limit: the years and the engine are approximate. */
  const NOTE = {
    ice: ['Sold in Egypt. Year range and engine are approximate: confirm them on the car before relying on them.',
          '\u0628\u062a\u062a\u0628\u0627\u0639 \u0641\u064a \u0645\u0635\u0631. \u0627\u0644\u0633\u0646\u0629 \u0648\u0627\u0644\u0645\u062d\u0631\u0643 \u062a\u0642\u0631\u064a\u0628\u064a\u064a\u0646: \u0627\u062a\u0623\u0643\u062f \u0645\u0646\u0647\u0645 \u0639\u0644\u0649 \u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u0642\u0628\u0644 \u0645\u0627 \u062a\u0639\u062a\u0645\u062f \u0639\u0644\u064a\u0647\u0645.'],
    old: ['Older car: it may use K-line or KWP2000, so a CAN-only adapter may not connect. Check the protocol on the car first.',
          '\u0639\u0631\u0628\u064a\u0629 \u0642\u062f\u064a\u0645\u0629: \u0645\u0645\u0643\u0646 \u062a\u0633\u062a\u062e\u062f\u0645 K-line \u0623\u0648 KWP2000\u060c \u0641\u0627\u0644\u0648\u0635\u0644\u0629 \u0627\u0644\u0644\u064a \u0628\u062a\u0634\u062a\u063a\u0644 CAN \u0628\u0633 \u0645\u0645\u0643\u0646 \u0645\u0627 \u062a\u062a\u0648\u0635\u0644\u0634. \u0627\u062a\u0623\u0643\u062f \u0645\u0646 \u0627\u0644\u0628\u0631\u0648\u062a\u0648\u0643\u0648\u0644 \u0639\u0644\u0649 \u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u0627\u0644\u0623\u0648\u0644.'],
    ev: ['Battery-electric. Standard OBD-II emission services may not exist on this car, and battery or motor data needs the maker\'s own protocol, which this app does not include. Nothing here says anything about the health of its battery.',
         '\u0643\u0647\u0631\u0628\u0627 \u0628\u0627\u0644\u0643\u0627\u0645\u0644. \u062e\u062f\u0645\u0627\u062a OBD-II \u0627\u0644\u0639\u0627\u062f\u064a\u0629 \u0645\u0645\u0643\u0646 \u0645\u0627 \u062a\u0643\u0648\u0646\u0634 \u0645\u0648\u062c\u0648\u062f\u0629 \u0639\u0644\u0649 \u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u062f\u064a\u060c \u0648\u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0628\u0637\u0627\u0631\u064a\u0629 \u0623\u0648 \u0627\u0644\u0645\u0648\u062a\u0648\u0631 \u0645\u062d\u062a\u0627\u062c\u0629 \u0628\u0631\u0648\u062a\u0648\u0643\u0648\u0644 \u0627\u0644\u0634\u0631\u0643\u0629 \u0627\u0644\u0644\u064a \u0627\u0644\u062a\u0637\u0628\u064a\u0642 \u0645\u0634 \u0628\u064a\u0634\u0645\u0644\u0647. \u0648\u0645\u0641\u064a\u0634 \u0647\u0646\u0627 \u0623\u064a \u062d\u0627\u062c\u0629 \u0628\u062a\u0642\u0648\u0644 \u062d\u0627\u0644\u0629 \u0628\u0637\u0627\u0631\u064a\u062a\u0647\u0627.'],
    phev: ['Plug-in hybrid. The engine side may answer standard OBD-II; the high-voltage side needs the maker\'s own protocol. Treat the hybrid part as unverified.',
           '\u0647\u062c\u064a\u0646 \u0642\u0627\u0628\u0644 \u0644\u0644\u0634\u062d\u0646. \u0646\u0627\u062d\u064a\u0629 \u0627\u0644\u0645\u062d\u0631\u0643 \u0645\u0645\u0643\u0646 \u062a\u0631\u062f \u0639\u0644\u0649 OBD-II \u0627\u0644\u0639\u0627\u062f\u064a\u060c \u0623\u0645\u0627 \u0646\u0627\u062d\u064a\u0629 \u0627\u0644\u062c\u0647\u062f \u0627\u0644\u0639\u0627\u0644\u064a \u0641\u0645\u062d\u062a\u0627\u062c\u0629 \u0628\u0631\u0648\u062a\u0648\u0643\u0648\u0644 \u0627\u0644\u0634\u0631\u0643\u0629. \u0627\u0639\u062a\u0628\u0631 \u062c\u0632\u0621 \u0627\u0644\u0647\u062c\u064a\u0646 \u063a\u064a\u0631 \u0645\u0624\u0643\u062f.'],
    hev: ['Hybrid. The engine side should answer standard OBD-II; the hybrid system itself needs the maker\'s own protocol and is not reached by a standard adapter.',
          '\u0647\u062c\u064a\u0646. \u0646\u0627\u062d\u064a\u0629 \u0627\u0644\u0645\u062d\u0631\u0643 \u0627\u0644\u0645\u0641\u0631\u0648\u0636 \u062a\u0631\u062f \u0639\u0644\u0649 OBD-II \u0627\u0644\u0639\u0627\u062f\u064a\u060c \u0623\u0645\u0627 \u0646\u0638\u0627\u0645 \u0627\u0644\u0647\u062c\u064a\u0646 \u0646\u0641\u0633\u0647 \u0641\u0645\u062d\u062a\u0627\u062c \u0628\u0631\u0648\u062a\u0648\u0643\u0648\u0644 \u0627\u0644\u0634\u0631\u0643\u0629 \u0648\u0627\u0644\u0648\u0635\u0644\u0629 \u0627\u0644\u0639\u0627\u062f\u064a\u0629 \u0645\u0634 \u0628\u062a\u0648\u0635\u0644\u0647.']
  };
  const add = (make, model, from, to, engine, kind) => {
    kind = kind || 'ice';
    if (has(make, model)) return;
    const ev = kind === 'ev';
    const ice = kind === 'ice' || kind === 'hev';
    const key = ev ? 'ev' : kind === 'phev' ? 'phev' : kind === 'hev' ? 'hev' : (from != null && from < 2001 ? 'old' : 'ice');
    C.list.push({
      id: id(make, model, from), make: make, model: model, from: from, to: to, engine: engine || '', kind: kind,
      protocol: ev ? UDS : (from != null && from < 2001 ? KWP : CAN),
      status: ice ? S.D : S.U,
      functions: ice
        ? { vin: S.D, dtc: S.D, live: S.D, clear: S.D, oemModules: S.U, bidir: S.U, coding: S.U, hv: kind === 'hev' ? S.U : 'n/a' }
        : { vin: S.U, dtc: S.U, live: S.U, clear: S.U, oemModules: S.U, bidir: S.U, coding: S.U, hv: S.U },
      modules: ice
        ? { generic: ['ECM/PCM', 'TCM (if exposed)'], oem: ['ABS', 'SRS', 'BCM', 'EPS', 'HVAC', 'TPMS'] }
        : { generic: [], oem: ['BMS', 'VCU', 'MCU', 'OBC', 'DC/DC', 'ABS', 'SRS', 'BCM', 'HVAC'] },
      note: NOTE[key][0], noteAr: NOTE[key][1]
    });
  };
  add('Toyota', 'Avanza', 2016, 2026, '1.5 L petrol (approx.)', 'ice');
  add('Toyota', 'Innova', 2016, 2026, '2.0 L petrol (approx.)', 'ice');
  add('Toyota', 'Prius', 2012, 2022, '1.8 L petrol hybrid (approx.)', 'hev');
  add('Toyota', 'C-HR', 2017, 2023, '1.8 L petrol hybrid (approx.)', 'hev');
  add('Toyota', 'Land Cruiser', 2008, 2021, '4.0 L petrol (approx.)', 'ice');
  add('Toyota', 'Corolla Cross', 2022, 2026, '1.8 L petrol hybrid (approx.)', 'hev');
  add('Toyota', 'Yaris Cross', 2023, 2026, '1.5 L petrol (approx.)', 'ice');
  add('Hyundai', 'ix35', 2010, 2015, '2.0 L petrol (approx.)', 'ice');
  add('Hyundai', 'Sonata', 2011, 2020, '2.4 L petrol (approx.)', 'ice');
  add('Hyundai', 'Matrix', 2005, 2012, '1.6 L petrol (approx.)', 'ice');
  add('Hyundai', 'Grand i10', 2014, 2020, '1.2 L petrol (approx.)', 'ice');
  add('Hyundai', 'Kona', 2019, 2024, '1.6 L turbo petrol (approx.)', 'ice');
  add('Hyundai', 'Kona Electric', 2019, 2024, 'Battery-electric', 'ev');
  add('Hyundai', 'Ioniq 5', 2022, 2026, 'Battery-electric', 'ev');
  add('Hyundai', 'Bayon', 2022, 2026, '1.4 L petrol (approx.)', 'ice');
  add('Hyundai', 'Staria', 2022, 2026, '2.2 L diesel (approx.)', 'ice');
  add('Kia', 'Carnival', 2015, 2026, '3.3 L petrol (approx.)', 'ice');
  add('Kia', 'K5 (Optima)', 2011, 2020, '2.0 L petrol (approx.)', 'ice');
  add('Kia', 'Stonic', 2018, 2023, '1.4 L petrol (approx.)', 'ice');
  add('Kia', 'Soul', 2014, 2019, '1.6 L petrol (approx.)', 'ice');
  add('Kia', 'Pegas', 2018, 2022, '1.4 L petrol (approx.)', 'ice');
  add('Nissan', 'Tiida', 2007, 2013, '1.6 L petrol (approx.)', 'ice');
  add('Nissan', 'Micra', 2011, 2019, '1.2 L petrol (approx.)', 'ice');
  add('Nissan', 'Altima', 2013, 2019, '2.5 L petrol (approx.)', 'ice');
  add('Nissan', 'Kicks', 2017, 2022, '1.6 L petrol (approx.)', 'ice');
  add('Nissan', 'Leaf', 2018, 2024, 'Battery-electric', 'ev');
  add('Nissan', 'Urvan', 2012, 2026, '2.5 L diesel (approx.)', 'ice');
  add('Chevrolet', 'Nubira', 2003, 2011, '1.6 L petrol (approx.)', 'ice');
  add('Chevrolet', 'Malibu', 2013, 2019, '2.4 L petrol (approx.)', 'ice');
  add('Chevrolet', 'Trax', 2014, 2020, '1.8 L petrol (approx.)', 'ice');
  add('Chevrolet', 'Groove', 2021, 2026, '1.5 L petrol (approx.)', 'ice');
  add('Fiat', '128', 1970, 1985, '1.1 L petrol (approx.)', 'ice');
  add('Fiat', 'Linea', 2008, 2014, '1.4 L petrol (approx.)', 'ice');
  add('Fiat', 'Bravo', 2008, 2014, '1.4 L turbo petrol (approx.)', 'ice');
  add('Fiat', 'Panda', 2005, 2012, '1.2 L petrol (approx.)', 'ice');
  add('Fiat', 'Ducato', 2008, 2026, '2.3 L diesel (approx.)', 'ice');
  add('Fiat', 'Tempra', 1993, 1999, '1.6 L petrol (approx.)', 'ice');
  add('Renault', 'Clio', 2013, 2019, '1.2 L petrol (approx.)', 'ice');
  add('Renault', 'Kadjar', 2016, 2020, '1.2 L turbo petrol (approx.)', 'ice');
  add('Renault', 'Zoe', 2017, 2023, 'Battery-electric', 'ev');
  add('Renault', 'Express', 2000, 2020, '1.5 L diesel (approx.)', 'ice');
  add('Peugeot', '308', 2014, 2021, '1.6 L petrol (approx.)', 'ice');
  add('Peugeot', '508', 2012, 2018, '1.6 L turbo petrol (approx.)', 'ice');
  add('Peugeot', '5008', 2018, 2026, '1.6 L turbo petrol (approx.)', 'ice');
  add('Peugeot', 'Partner', 2009, 2018, '1.6 L diesel (approx.)', 'ice');
  add('Peugeot', 'Expert', 2017, 2026, '2.0 L diesel (approx.)', 'ice');
  add('Skoda', 'Karoq', 2018, 2023, '1.4 L turbo petrol (approx.)', 'ice');
  add('Skoda', 'Scala', 2019, 2023, '1.0 L turbo petrol (approx.)', 'ice');
  add('Skoda', 'Kamiq', 2020, 2026, '1.0 L turbo petrol (approx.)', 'ice');
  add('Skoda', 'Yeti', 2010, 2017, '1.2 L turbo petrol (approx.)', 'ice');
  add('Volkswagen', 'Caddy', 2011, 2020, '1.6 L diesel (approx.)', 'ice');
  add('Volkswagen', 'Touareg', 2011, 2018, '3.0 L diesel (approx.)', 'ice');
  add('Volkswagen', 'T-Roc', 2018, 2023, '1.4 L turbo petrol (approx.)', 'ice');
  add('Volkswagen', 'ID.4', 2021, 2026, 'Battery-electric', 'ev');
  add('Volkswagen', 'Crafter', 2012, 2026, '2.0 L diesel (approx.)', 'ice');
  add('Mercedes-Benz', 'Sprinter', 2006, 2026, '2.2 L diesel (approx.)', 'ice');
  add('Mercedes-Benz', 'Vito', 2003, 2020, '2.2 L diesel (approx.)', 'ice');
  add('Mercedes-Benz', 'GLA 200', 2014, 2020, '1.6 L turbo petrol (approx.)', 'ice');
  add('Mercedes-Benz', 'GLE 400', 2015, 2019, '3.0 L turbo petrol (approx.)', 'ice');
  add('Mercedes-Benz', 'ML 350', 2006, 2015, '3.5 L petrol (approx.)', 'ice');
  add('Mercedes-Benz', 'C300', 2015, 2021, '2.0 L turbo petrol (approx.)', 'ice');
  add('BMW', '316i', 2012, 2019, '1.6 L turbo petrol (approx.)', 'ice');
  add('BMW', '318i', 2005, 2012, '2.0 L petrol (approx.)', 'ice');
  add('BMW', 'X5 xDrive40i', 2018, 2023, '3.0 L turbo petrol (approx.)', 'ice');
  add('BMW', '116i', 2011, 2019, '1.6 L turbo petrol (approx.)', 'ice');
  add('Audi', 'Q2', 2017, 2023, '1.4 L turbo petrol (approx.)', 'ice');
  add('Audi', 'A5', 2016, 2023, '2.0 L turbo petrol (approx.)', 'ice');
  add('Audi', 'Q8', 2019, 2026, '3.0 L turbo petrol (approx.)', 'ice');
  add('Mitsubishi', 'L200', 2015, 2026, '2.4 L diesel (approx.)', 'ice');
  add('Mitsubishi', 'ASX', 2010, 2020, '1.6 L petrol (approx.)', 'ice');
  add('Mitsubishi', 'Mirage', 2013, 2020, '1.2 L petrol (approx.)', 'ice');
  add('Mitsubishi', 'Montero Sport', 2016, 2022, '2.4 L diesel (approx.)', 'ice');
  add('Suzuki', 'Jimny', 2019, 2026, '1.5 L petrol (approx.)', 'ice');
  add('Suzuki', 'Celerio', 2015, 2020, '1.0 L petrol (approx.)', 'ice');
  add('Suzuki', 'Fronx', 2024, 2026, '1.5 L petrol (approx.)', 'ice');
  add('Suzuki', 'Grand Vitara', 2023, 2026, '1.5 L petrol hybrid (approx.)', 'hev');
  add('Suzuki', 'S-Presso', 2020, 2024, '1.0 L petrol (approx.)', 'ice');
  add('Honda', 'Jazz', 2014, 2020, '1.3 L petrol (approx.)', 'ice');
  add('Honda', 'Pilot', 2016, 2022, '3.5 L petrol (approx.)', 'ice');
  add('Honda', 'Odyssey', 2018, 2024, '2.4 L petrol (approx.)', 'ice');
  add('Mazda', '2', 2015, 2020, '1.5 L petrol (approx.)', 'ice');
  add('Mazda', '3', 2014, 2023, '1.6 L petrol (approx.)', 'ice');
  add('Mazda', '6', 2013, 2022, '2.0 L petrol (approx.)', 'ice');
  add('Mazda', 'CX-3', 2016, 2021, '2.0 L petrol (approx.)', 'ice');
  add('Mazda', 'CX-5', 2017, 2026, '2.0 L petrol (approx.)', 'ice');
  add('Ford', 'Focus', 2012, 2019, '1.6 L petrol (approx.)', 'ice');
  add('Ford', 'Fiesta', 2009, 2017, '1.6 L petrol (approx.)', 'ice');
  add('Ford', 'Kuga', 2013, 2019, '1.6 L turbo petrol (approx.)', 'ice');
  add('Ford', 'EcoSport', 2014, 2021, '1.5 L petrol (approx.)', 'ice');
  add('Ford', 'Ranger', 2012, 2026, '2.2 L diesel (approx.)', 'ice');
  add('Ford', 'Explorer', 2011, 2019, '3.5 L petrol (approx.)', 'ice');
  add('Ford', 'Transit', 2014, 2026, '2.2 L diesel (approx.)', 'ice');
  add('Ford', 'Edge', 2015, 2020, '2.0 L turbo petrol (approx.)', 'ice');
  add('Isuzu', 'D-Max', 2012, 2026, '2.5 L diesel (approx.)', 'ice');
  add('Isuzu', 'MU-X', 2014, 2020, '2.5 L diesel (approx.)', 'ice');
  add('Daewoo', 'Lanos', 1997, 2002, '1.5 L petrol (approx.)', 'ice');
  add('Daewoo', 'Nubira', 1997, 2003, '1.6 L petrol (approx.)', 'ice');
  add('Daewoo', 'Matiz', 1998, 2005, '0.8 L petrol (approx.)', 'ice');
  add('Lada', '2107', 1982, 2012, '1.6 L petrol (approx.)', 'ice');
  add('Lada', 'Kalina', 2006, 2013, '1.6 L petrol (approx.)', 'ice');
  add('Lada', 'Priora', 2008, 2015, '1.6 L petrol (approx.)', 'ice');
  add('Speranza', 'A113', 2006, 2012, '1.1 L petrol (approx.)', 'ice');
  add('Speranza', 'A516', 2007, 2013, '1.6 L petrol (approx.)', 'ice');
  add('Speranza', 'Envy', 2009, 2013, '1.3 L petrol (approx.)', 'ice');
  add('Brilliance', 'H230', 2013, 2017, '1.5 L petrol (approx.)', 'ice');
  add('Brilliance', 'V5', 2013, 2017, '1.6 L petrol (approx.)', 'ice');
  add('JAC', 'J4', 2014, 2019, '1.5 L petrol (approx.)', 'ice');
  add('JAC', 'S3', 2015, 2020, '1.5 L petrol (approx.)', 'ice');
  add('JAC', 'T6', 2019, 2026, '2.0 L diesel (approx.)', 'ice');
  add('Changan', 'UNI-T', 2021, 2026, '1.5 L turbo petrol (approx.)', 'ice');
  add('Changan', 'UNI-K', 2022, 2026, '2.0 L turbo petrol (approx.)', 'ice');
  add('Changan', 'Hunter', 2022, 2026, '2.0 L diesel (approx.)', 'ice');
  add('MG', 'MG7', 2023, 2026, '2.0 L turbo petrol (approx.)', 'ice');
  add('MG', 'RX8', 2019, 2023, '2.0 L turbo petrol (approx.)', 'ice');
  add('Geely', 'Starray', 2023, 2026, '1.5 L turbo petrol (approx.)', 'ice');
  add('Geely', 'Preface', 2022, 2026, '2.0 L turbo petrol (approx.)', 'ice');
  add('Chery', 'Tiggo 5X', 2020, 2026, '1.5 L turbo petrol (approx.)', 'ice');
  add('Chery', 'Arrizo 6', 2021, 2026, '1.5 L turbo petrol (approx.)', 'ice');
  add('GWM', 'Poer', 2021, 2026, '2.0 L diesel (approx.)', 'ice');
  add('GWM', 'Tank 500', 2023, 2026, '3.0 L turbo petrol (approx.)', 'ice');
  add('Jeep', 'Cherokee', 2014, 2020, '3.2 L petrol (approx.)', 'ice');
  add('Jeep', 'Renegade', 2015, 2020, '1.8 L petrol (approx.)', 'ice');
  add('Subaru', 'XV', 2012, 2020, '2.0 L petrol (approx.)', 'ice');
  add('Subaru', 'Outback', 2015, 2021, '2.5 L petrol (approx.)', 'ice');
  add('Volvo', 'XC90', 2016, 2023, '2.0 L turbo petrol (approx.)', 'ice');
  add('Volvo', 'S90', 2017, 2023, '2.0 L turbo petrol (approx.)', 'ice');
  add('Seat', 'Tarraco', 2019, 2023, '1.5 L turbo petrol (approx.)', 'ice');
  add('Opel', 'Crossland', 2018, 2023, '1.2 L turbo petrol (approx.)', 'ice');
  add('Opel', 'Zafira', 2012, 2018, '1.6 L diesel (approx.)', 'ice');
  add('Citroen', 'Berlingo', 2009, 2018, '1.6 L diesel (approx.)', 'ice');
  add('Citroen', 'C5 X', 2022, 2026, '1.6 L turbo petrol (approx.)', 'ice');
  add('BAIC', 'BJ40', 2018, 2024, '2.3 L turbo petrol (approx.)', 'ice');
  add('BAIC', 'EU5', 2020, 2026, 'Battery-electric', 'ev');
  add('BYD', 'Qin Plus DM-i', 2023, 2026, '1.5 L petrol plug-in hybrid (approx.)', 'phev');
  add('BYD', 'Han EV', 2022, 2026, 'Battery-electric', 'ev');
  add('Jaecoo', 'J8', 2024, 2026, '2.0 L turbo petrol (approx.)', 'ice');
  add('Jetour', 'T2', 2024, 2026, '2.0 L turbo petrol (approx.)', 'ice');
  add('Lexus', 'RX 350', 2016, 2022, '3.5 L petrol (approx.)', 'ice');
  add('Lexus', 'ES 350', 2013, 2022, '3.5 L petrol (approx.)', 'ice');
  add('Lexus', 'LX 570', 2008, 2021, '5.7 L petrol (approx.)', 'ice');
  add('Land Rover', 'Range Rover', 2013, 2021, '3.0 L supercharged petrol (approx.)', 'ice');
  add('Land Rover', 'Discovery', 2017, 2023, '2.0 L turbo petrol (approx.)', 'ice');
  add('Land Rover', 'Defender', 2020, 2026, '2.0 L turbo petrol (approx.)', 'ice');
  add('Dodge', 'Charger', 2011, 2020, '3.6 L petrol (approx.)', 'ice');
  add('Dodge', 'Durango', 2014, 2020, '3.6 L petrol (approx.)', 'ice');
  add('GMC', 'Yukon', 2015, 2020, '5.3 L petrol (approx.)', 'ice');
  add('Cadillac', 'Escalade', 2015, 2020, '6.2 L petrol (approx.)', 'ice');
})();
