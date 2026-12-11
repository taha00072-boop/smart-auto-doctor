# Audit notes (freeze, no deploys)

Run the sweep: `node tests/audit.mjs` (screenshots + audit.json in /downloads/audit).
The mechanic's corpus: `node tests/run-ask-corpus.mjs`.

## Confirmed findings (each needs a fix + a check)
1. Latin digits inside Arabic sentences: the car log shows «تويوتا كورولا 2016». The app's own
   rule is Arabic-Indic in Arabic and most screens already do it. One fix, applied where vehicle
   text is composed, not per screen.
2. The device id prints in Latin («dev-…») on the licence and start screens. Decide: either label
   it as the support reference it is, or keep it off the screen.

## Ruled out (detector false positives, fix the detector not the screen)
- «ABC 123» plate, «PIN», «mm/s», «L/100», «B1S1/B1S2», font names, car brands, «Google Drive».
- The EV screen's «error card» flag is a severity chip that shares the .bad class.
- A lone «.» in a stat card is Arabic-Indic zero (٠), not a missing value.

## Remaining
- Read the other 57 screenshots by eye.
- Tune the allow-list, re-run, get the true count.
- Compile the list with counts by area for main before any build.
- Fix each finding once, with its check in the same commit.
- The dtc2 Arabic rewrite continues family by family (generator: scripts/rewrite-dtc-ar.mjs;
  surgical fixer: scripts/fix-dtc-english-left.mjs).
