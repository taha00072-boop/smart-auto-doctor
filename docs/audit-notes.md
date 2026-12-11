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
- The English pre-buy screen's «error card» is the red «no scan yet / not read» chips, which share
  the .bad class. The screen itself renders correctly in English (checked by eye).

## Done since the freeze
- Small talk with a nickname is answered, not refused («عامل ايه يا بطل مساء الورد عليك»), with two
  corpus cases. Corpus 17/17.
- All 109 silent catches decided: 19 report through SAD.softFail (bounded buffer + console), 90 carry
  a written reason. 0 empty catches left.
- Baseline captured (122 screen-visits + 17 corpus answers) and `--compare` runs clean, with numbers
  masked so a clock change is not read as a regression.

## Remaining
- Read the other 57 screenshots by eye.
- Tune the allow-list, re-run, get the true count.
- Compile the list with counts by area for main before any build.
- Fix each finding once, with its check in the same commit.
- The dtc2 Arabic rewrite continues family by family (generator: scripts/rewrite-dtc-ar.mjs;
  surgical fixer: scripts/fix-dtc-english-left.mjs).

## Architecture scan (first pass, mechanical)
- Engine files (askflow, askmech, askctx, askselect) touch no DOM: boundary 3 holds today.
- 109 swallowed `catch (e) {}` across js/, concentrated in voice.js (11), voice-local.js (12),
  track.js (3), views1.js (2). Each one hides a failure; they need a rule, not a sweep: log or
  report, never silence.
- js/data/pids.js holds 39 function/arrow definitions (the PID decoders). Decoding is behaviour
  sitting in a data file: move it to an engine module and keep the table pure.
- One normaliser only (askmech) - good. Constants to inventory next: version in three places
  (config.js, sw.js, build.gradle) which is by necessity, plus thresholds repeated in screens.
