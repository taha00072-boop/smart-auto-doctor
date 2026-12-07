# Maker codes that exist but whose meaning we cannot resolve

Rule: a maker code's meaning goes into the app only when two independent public sources agree,
or when an OEM-level document backs it. One aggregator alone is never enough.
Everything in this file stays out of the library. It is kept so the same codes are not
re-researched from scratch, and so the suggestion form and future work start from a real list.

## How an entry gets here

1. A code is listed as maker-specific by at least one public source.
2. A second independent source either disagrees, or says nothing at all.
3. The competing meanings and both sources are recorded below.

## Disagreements

### Hyundai / Kia — P1111
- carcoding.app (fetched 2026-12-07): "Intake Air Temperature Sensor Circuit Short - Intermittent"
- tat.net.au (fetched 2026-12-07): "Heated Oxygen Sensor 1, bank 1 — no activity"
- Different sensor, different repair. Not in the library.

### Hyundai / Kia — P1154
- carcoding.app (fetched 2026-12-07): "HO2S-21 (Bank 2 Sensor 1) Transition Time Switch"
- tat.net.au (fetched 2026-12-07): "Heated Oxygen Sensor 1, bank 2 — slow response"
- Same sensor family, different fault mode and different test. Not in the library.

## Single-source only (exists, meaning unverified)

The Hyundai / Kia existence list in `js/data/mfr.js` (562 codes, carcoding.app, 2026-12-07)
carries codes only, never meanings. For those the app says: "maker-specific code for
Hyundai / Kia: meaning not in the library" and offers the suggestion form. A meaning moves
into the library only when the rule above is met.

## Raw working files

Not in the repo, kept outside it: `/downloads/mfr-src/hyundai-kia-carcoding.json` (562 rows,
source and fetch date inside the file) and `/downloads/mfr-src/hyundai-tat.json` (25 rows).
