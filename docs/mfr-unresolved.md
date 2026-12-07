# Maker codes that exist but whose meaning we cannot resolve

Rule: a maker code's meaning goes into the app only when two independent public sources agree,
or when an OEM-level document backs it. One aggregator alone is never enough.
Everything in this file stays out of the library. It is kept so the same codes are not
re-researched from scratch, and so the suggestion form and future work start from a real list.

## How an entry gets here

1. A code is listed as maker-specific by at least one public source.
2. A second independent source either disagrees, or says nothing at all.
3. The competing meanings and both sources are recorded below.

## Resolved by agreement between two sources

Two sources that agree move a code into the library. The disagreeing source is still recorded,
so the next person can see what the conflict was.

### Hyundai / Kia — P1111
- carcoding.app: "Intake Air Temperature Sensor Circuit Short - Intermittent"
- obd-codes.com: "Intake air temperature (IAT) sensor - circuit ..."
- tat.net.au: "Heated Oxygen Sensor 1, bank 1 — no activity" (disagrees, outvoted two to one)
- Two of three agree on the IAT circuit. Eligible for the library once the Arabic meaning is written.

### Hyundai / Kia — P1154
- obd-codes.com: "Heated oxygen sensor (H02S) 1, bank 2 - slow response"
- tat.net.au: "Heated Oxygen Sensor 1, bank 2 — slow response"
- carcoding.app: "HO2S-21 (Bank 2 Sensor 1) Transition Time Switch" (disagrees)
- Two of three agree on bank 2 sensor 1 slow response. Eligible once the Arabic meaning is written.

## Still unresolved

Nothing yet beyond the two above. New conflicts land here with both meanings and both sources.

## Single-source only (exists, meaning unverified)

The Hyundai / Kia existence list in `js/data/mfr.js` (562 codes, carcoding.app, 2026-12-07)
carries codes only, never meanings. For those the app says: "maker-specific code for
Hyundai / Kia: meaning not in the library" and offers the suggestion form. A meaning moves
into the library only when the rule above is met.

## Raw working files

Not in the repo, kept outside it: `/downloads/mfr-src/hyundai-kia-carcoding.json` (562 rows),
`/downloads/mfr-src/hyundai-obdcodes.json` (110 rows) and `/downloads/mfr-src/hyundai-tat.json`
(25 rows). Source and fetch date are inside each file.

## Overlap measured on 2026-12-07

Hyundai / Kia: 562 codes from the primary list, 110 from the second, 27 codes in both.
Of those 27, 12 state the same sensor and the same fault, 15 differ in a way that matters
(different sensor, or a different fault mode on the same sensor). Only the 12 are candidates.

## Nissan (2026-12-07)

Sources read: carcoding.app Nissan pages (7 code blocks: B1 851, B2 365, C1 503, P0 7, P1 138, P3 4, U1 276 = 2,138 codes after de-duplication) and obd-codes.com/trouble_codes/nissan/ (33 codes).

Overlap measured: 29 codes appear in both lists.
- Agreed by both (in the library now, meaning shown only for Nissan / Datsun / Infiniti cars): 27 —
  P1105, P1130, P1148, P1165, P1168, P1211, P1212, P1217, P1320, P1335, P1336, P1400, P1401,
  P1440, P1441, P1444, P1446, P1447, P1448, P1464, P1490, P1491, P1492, P1493, P1605, P1705, P1760.
- Disagreed, so they stayed out: 2 —
  - P1126: carcoding "Throttle control motor relay — circuit malfunction" / obd-codes "Thermostat function".
  - P1550: carcoding "Battery current sensor — circuit" / obd-codes "TCC solenoid valve".
- Existence only (in `js/data/mfr.js`, no meaning): the remaining 2,111 Nissan codes from carcoding.app.

Collision check: none of the 27 collides with a standard code in our library. Every maker code we hold sits in the P1 / B1 / B2 / C1 / U1 blocks, and the standard library is entirely P0 / B0 / C0 / U0, so the two sets cannot overlap. Where a maker meaning exists it is shown only for a car of that maker family; the same number on another make still gets the honest "meaning not in the library" card.
