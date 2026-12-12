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

## Printing (audit, both languages)

Every sheet the app makes goes through one door: `SAD.printSheet(box)` in `js/core.js`, then
`js/paper.js`, which cuts the box into real A4 pages, draws the frame, writes «صفحة ن من م» at the
foot, repeats the workshop band on every page, and shrinks the type one step instead of spilling a
nearly empty page. Thirteen modules hold a print path, seventeen entry points:

- Reports: car report (`carreport`), diagnostic report (`reportid`), workshop report (`workshop`),
  emissions readiness (`emit`), ECU health (`views4`), before/after repair sheet (`repairsheet`),
  readiness/playback sheet (`views5`).
- Workshop paperwork: customer card (`custcard`), delivery note (`delivery`), handover sheet
  (`handover`), workshop invoice (`wshop`), payslip (`payroll`).
- Car file copy (`carfileview`), dashcam frame (`dashcam`).

### How the audit checks paper
`tests/printpdf.mjs <route> <selector|js:trigger> <out.pdf> [ar|en] [seed.js]` drives the document's
own print button, captures the sheet at `SAD.printSheet`, paperizes it, and asks Chrome for the PDF
its print dialog would produce. `pdftoppm -r 70 -png` then renders the page to look at.
`tests/print.mjs` is the sweep: it walks the document list, builds each sheet, and flags an empty
page, a page that runs past its box, a page with no page number, or anything past the page edge.

### Verified on paper (Arabic), page one read by eye
- Car report: one A4 page. Frame, workshop band with phone and address, title, date, car and plate,
  service and fuel tables, empty technician signature line, «صفحة ١ من ١». No prices.
- Handover sheet: one A4 page. Same frame and band, the car and odometer, who it was handed to, the
  honest note about the pictures, two signature lines, page number. The technician line carries no
  date; the customer line carries the date. Left as it is: nothing happened at the technician line.
- Delivery note: one A4 page. Frame and band, the item table with its state chips, «محتاج شغل» list,
  note, «المستلم», two signature lines, page number.
- Workshop report: same pipeline, builds one page (not yet read line by line).

### Still to drive, and why
Eleven documents sit behind a record or a modal, so each needs its own scenario rather than a screen
visit: payslip (staff month + modal), customer card (modal), emissions report, ECU health sheet,
repair sheet, readiness/playback sheet, workshop invoice, car file copy, dashcam frame.
A click that does not reach the handler falls back to `window.print()` on the whole screen, which
prints the app shell with its gold headings and form inputs; that fallback is what the earlier
handover attempt captured before the trigger was fixed.

### Corrected
The customer card does have a visible «اطبع» button on the screen next to «انسخ» and «ابعث على
واتساب»; the modal is only the preview. The emissions report is the one that prints from inside a
modal. An earlier note said both did.

## By-eye pass (legible captures, connected car)

The full-page screenshots are 780 wide but 5000 to 7500 tall, so they are shown at a size where the
copy cannot be read. Worse, every screen behind a connection rendered its «غير متصل» gate, because
the sweep never seeded a session. Both are fixed for this pass: `tests/shot.mjs <route> <out.png>`
captures the phone viewport at 2x (legible) with a connected car (`SAD.session` set) and the
workshop's own details seeded.

Read so far, with what was seen:
- Home (ar): layout sound, badge «٣ أكواد» sits on the السجلات tile while the fault count also
  shows on الأعطال in the nav. Check which tile owns the count.
- Connect (ar): the title says «الاتصال بسيارة» while the whole app says «العربية» everywhere else.
  Step 3 lists «(سماعة، ساعة، سيكر)»: «سيكر» is not a word a customer would recognise.
- Diagnose (ar), offline: one gate card and a large empty area. Correct, just bare.
- Live data (ar), connected: the battery chip reads «V 13.90» (unit before the number) while the
  sentence under it reads «13.90 V». The card title uses Arabic-Indic («بطارية ١٢ فولت») and the
  body uses Latin digits, in the same card. The chart axis prints 1.2 / 0.6 / 0.0 / -0.6 / -1.2 with
  no unit and no axis label.
- Fuel (ar): the car name prints «تويوتا كورولا ٢٠١٦» (the year fix holds on paper and on screen).
  The three sensor tiles print a bare «-» where a reading is missing, which is the rule the owner
  set: nothing that did not happen prints, no dashes.

### By-eye findings, batch two
- Live data: the battery chip prints «V 13.90» (unit first) while the line under it prints «13.90 V»,
  and the card title prints «بطارية ١٢ فولت» in Arabic-Indic while the body prints Latin digits.
- Live data: the chart axis prints 1.2 / 0.6 / 0.0 / -0.6 / -1.2 with no unit and no axis label.
- Fuel: three sensor tiles print a bare «-» when the reading is missing. Owner's rule: nothing that
  did not happen prints, and no dashes.
- Connect: the title says «الاتصال بسيارة»; the rest of the app says «العربية» for the car. Step 3
  lists «(سماعة، ساعة، سيكر)» and «سيكر» is not a word a customer would recognise.
- Car parts map: the title says «خريطة أجزاء السيارة» while the line under it says «تويوتا كورولا».
  Same noun mismatch as Connect.
- Dashboard: «والCSV فيه اللي الشاشة شافته» runs the Arabic «وال» into the Latin «CSV». The bank
  labels «B1» and «B2» sit at the wrong end of the Arabic label («تصحيح الوقود القصير B1»).
- Leads to check, not yet findings: the «٣ أكواد» badge sits on the السجلات tile on Home; the
  analysis gate says to run a full scan while the alert bar already reports three codes; the bottom
  row of the car parts map may sit under the fixed nav without bottom padding.
- Clean on this pass: O2 and catalyst, customer card, report gate, analysis gate, dashboard layout,
  home layout, connect layout.

### By-eye findings, batch three (Arabic)
- Staff: the attendance card's title prints «النواردة», which does not read as a word. Check the
  source string before calling it a typo.
- Workshop: section headings print their counts in Latin digits inside Arabic, «العملاء (0)» and
  «القطع والأسعار (0)», while the rest of the app prints counts in Arabic-Indic.
- Trips: one card mixes both conventions. «1.50 لتر», «18.0 كم», «54» and «8.3 L/100 km» print in
  Latin, «المدة ٢٠ دقيقة» prints in Arabic-Indic, and the unit «L/100 km» is Latin on an Arabic
  sheet. The 8.3 tile also carries two caption lines where the other three carry one.
- Clean on this pass: the repair sheet screen, the ECU health screen, the workshop screen layout,
  the staff form layout.

### By-eye findings, batch four (Arabic)
- Records: the title prints «سجلات السيارات» and the button «إضافة سيارة», the third and fourth place
  the app says «سيارة» where the rest says «العربية». The VIN line prints «- :VIN», a bare dash for
  a missing VIN, and the label lands on the wrong side of the colon.
- Car log: the odometer prints «120400 كم» in Latin digits on an Arabic card. The four tiles print a
  bare dot where the count is zero: that is the Arabic-Indic zero (٠), so the digit is right and the
  problem is only that at tile size it reads as a full stop. The owner's ruling stands: print a clear
  zero or «لا يوجد» where the tile has room.
- Correction after reading the source: the battery buttons print «(٥ ثواني)», «(٦ ثواني)» and
  «(٥ ثواني)» — Arabic-Indic five, six, five. On screen ٥ reads like a zero to anyone who does not
  read Arabic-Indic, but it is correct and it is not a defect. The same mistake would be easy to
  make from a screenshot alone, so it is written down here.

### By-eye findings, batch five (Arabic)
- Symptoms: the intro prints «مش بيسقّي قطعة بايظة من عرض»; «بيسقّي» is not a word, it is «بيسمّي».
  The card counts print «3 أسئلة» and «2 أسئلة» in Latin digits, and «2 أسئلة» is the wrong plural
  for two: the dual is «سؤالين».
- Guided check: every answer button prints «أيوم» instead of «أيوه», four times on the screen.
- Pre-buy: the odometer placeholder prints «120000» in Latin on an Arabic card, and the state chips
  read «ما اقترش», which does not say clearly that nothing was suggested.
- Quick check: «الأكواد المخزّنة والمستنية تأكيد» reads broken; it needs «والمستنية للتأكيد».
- Readiness: «مفيد هنا كمان:» sits on the same row as the first chip, so the label lands mid-row
  instead of leading the group.
- Clean: readiness layout apart from that label, the guided check layout.

### By-eye findings, batch six (Arabic)
- Odometer check: the date hint prints its own example in Latin digits, «اكتب التاريخ يوم/شهر/سنة،
  زي 10/01/2024», on an Arabic card. The odometer placeholder prints «120000» in Latin.
- Workshop and Symptoms counts are real Latin digits, confirmed in the source: wshop prints
  `(${book().length})` and symptoms prints `${x.q.length}` straight into Arabic text.
- Clean: battery test, odometer layout, ECU health.
- Fault codes: the three stat tiles print Latin «3», «1», «3» into Arabic. «الكود بيسقّي النظام اللي
  اشتكى» repeats the typo seen on the diagnose screen: the word is «بيسمّي», so this is one string
  source printing twice, not two slips. «إبدأ بيه» should be «ابدأ بيه».
- Battery reset card and vibration card: clean. The vibration card is honest about what it cannot do
  («حساس موبايل، مش جهاز تحليل اهتزاز»).
- Vibration button, checked against the source, says «ابدأ قياس ١٠ ثواني» — correct Arabic-Indic ten.
  At button size the ١ is a thin stroke and the ٠ a dot, so the ten reads as a single dot. Same
  legibility family as the tile zero, not a content fault.

### By-eye findings, batch seven (Arabic)
- Driving: when no alert is firing, the alert card still renders as an empty rounded box
  (js/drive.js line 24, `<section class="card" id="dalert">`). A customer sees a blank card with
  nothing in it. It should be hidden until it has something to say. This is the one item in the batch
  a customer would notice without looking for it.
- Driving: the hero speed and the trip card print Latin digits (`SAD.n` inside `<bdi dir="ltr">`), and
  the gauge chip prints «820 rpm · 96.0 °C · 14.0 %». Same family as the trips screen: the Arabic card
  should use the Arabic convention. The gauge chip is the arguable one, since those are raw
  instrument readings.
- Car notebook: the VIN field placeholder is hardcoded English, «17 characters», never translated
  (js/carnet.js line 77). The model year placeholder is «2019» in Latin digits.
- Car notebook: the native date inputs print «mm/dd/yyyy». That comes from the phone's own locale,
  not from our copy, so on an Arabic phone it shows dd/mm/yyyy and on an English phone it shows
  mm/dd/yyyy inside an Arabic app. We cannot change how the native input renders; the fix is a short
  format hint next to the field, the way the odometer screen already has one. Lead, not a defect.
- Clean: post-clear card, pre-trip step 1. Both read well and are honest about what they do not know.
- Two false alarms written down so they are not re-opened: «نبّهني قبل» on the notebook is correct
  (it reads like «نتبهي» at 2x), and «تمام، اللي بعده» on pre-trip is correct in the source
  (the final ه reads like ة). Check the source before logging a single-letter fault.

### By-eye findings, batch eight (Arabic)
- EV section: the battery chip renders «V 13.90» — the unit jumps in front of the number because the
  chip is not isolated from the right-to-left line (js/ev.js line 26 builds `${b.v.toFixed(2)} + ' V'`
  inside the chip). The same sentence in the body below prints «13.90 V» correctly, which proves it is
  the chip and not the value. Fix: isolate the chip's value and unit, and put the unit after the number.
- EV section otherwise reads well and is honest about the traction pack («هتبقى تخمين», not a guess
  dressed as a reading). «هتتبقى» in the screenshot is «هتبقى» in the source; not a finding.

### Parent decisions taken while the reading was in progress (14:34)
- The gauge chip on the driving screen goes Arabic-Indic like the rest of the card, with the unit
  symbols kept and placed after the number. One convention per card wins over the raw-reading argument.
- The date-box hint uses the day/month/year order used here: dd/mm/yyyy.
- The empty alert card on the driving screen is to be fixed: a card that draws with nothing to say.

### By-eye findings, batch nine (Arabic)
- Emissions readiness sheet: the date, the odometer and the model year all print Arabic-Indic
  («١٢ ديسمبر ٢٠٢٦»، «١٢٤٫٠٠٠ كم»، «٢٠١٦»), but the workshop phone prints «0100000000» in Latin.
  A phone number is the arguable case, since it gets dialled, but it is the one Latin run left on an
  otherwise Arabic-Indic sheet. Lead, for the owner to decide.
- Emissions screen: «جاهزية الفحوصات» appears twice — once in the top button row and once inside the
  card below it. Two identical buttons on one screen.
- Emissions screen: the print button reads «طباعة / حفظ PDF» and the right-to-left run pushes the PDF
  to the front of the line. The label needs its Latin run isolated, or the wording turned round.
- Everything else on the sheet is right: the Arabic-Indic thousands mark, «م» for the hour, the
  workshop line, the car line, and the three readings.

### By-eye findings, batch ten (Arabic)
- Backup: the counts line prints «١ عربية، ٠ فحص، ٠ إصلاح» (js/backupui.js line 160), and on the screen
  the two zeros vanish into what looks like punctuation, so it reads «١ عربية · فحص · إصلاح» — as if
  «فحص» and «إصلاح» were labels rather than counts of nothing. This is the strongest evidence yet for
  the owner's zero ruling, and it shows the problem is not only in tiles: the Arabic-Indic zero is a
  dot by design, so the fix has to be words, not a bigger dot. Proposal for the sweep: a zero count
  becomes «مفيش فحص»، «مفيش إصلاح»، «مفيش عربيات» in prose, and «لا يوجد» where a tile has room.
- Backup: «لم يتم إنشاء نسخة احتياطية بعد.» is the only sentence on the screen in formal Arabic; the
  rest of the screen talks like the owner («مفيش»، «عايز تستخدم بياناتك»). It should be «لسه مفيش
  نسخة احتياطية.»
- Backup: everything else is right, including the honest warning that the licence and the device's
  security settings are not in the file and every device activates on its own.
- The `license` route renders the same activation screen as `start` — one screen, read once.
- Clean: activation screen (the device id stays, as the owner decided).

### By-eye findings, batch eleven (Arabic)
- More screen: «خريطة أجزاء السيارة» uses «السيارة» while the app's own convention, and its own tile
  description elsewhere («مكان كل عطل في العربية»), is «العربية». Three occurrences: js/views2.js
  lines 19 and 22, and js/routes.js line 64. Should read «خريطة أجزاء العربية».
- More screen: the workshop phone prints Latin «0100000000» beside Arabic everywhere else. Same lead
  as the readiness sheet.
- More screen: «إطار التجميد» is correct in the source; at tile size the ج reads like a ح. Not a
  finding, written down so it is not re-opened.
- Everything else on the screen is right: the two numbered sections, the tile names, the install line.

### By-eye findings, batch twelve (Arabic)
- Activity screen: all four stat tiles print a bare dot where the count is zero — «حدث في السجل .»،
  «أنواع النشاط .»، «مستي يتبعت .». Four in a row, which is the plainest instance of the owner's zero
  ruling so far. Same fix as the backup line: a word, not a dot.
- Activity screen: the rest is right, and the two lists of what is and is not sent are honest and
  specific («أسماء وأرقام ثابتة بس»).
- Settings screen: clean apart from the workshop phone in Latin digits, which is the open lead.
- Version numbers stay in Latin digits: they are identifiers, not counts, and the panel and the release
  notes print them the same way.

### Parent decisions, second set (14:36)
- A zero count becomes a word: «مفيش فحص» / «مفيش إصلاح» in prose, «لا يوجد» in a tile with room.
  Approved as proposed, and it replaces any attempt to make the Arabic-Indic zero legible.
- The workshop phone stays in Latin digits. It gets dialled, and a number that cannot be read at a
  glance is worse than a mixed sheet. The phone-number lead is closed, not to be "fixed".
- «طباعة / حفظ PDF»: keep «طباعة» first and let the PDF part follow. If the bidi rendering is what
  pushes the PDF to the front, isolate the label; do not reword it.

### By-eye findings, batch thirteen (Arabic)
Read from the text the screens actually print, now that `tests/shot.mjs` writes a `.txt` beside the
screenshot. The picture still decides layout and bidi order; the text decides wording, so a single
letter is never guessed from pixels.

- Maintenance: «اتبع الكتيب» and «كثير منها» are formal Arabic inside a screen that otherwise talks
  like the owner. Should be «امشي على الكتيب» and «كتير منها».
- Maintenance: «من ٢٠ لـ٣٠ ألف كم» carries a tatweel between the preposition and the number, and
  «غالباً» should carry the tanween on the alef. Small, but it is the kind of thing the owner sees.
- Emergency: the tile «ده مش إيه» sits at the end of the list of situations («العجلة فرقعت»، «الفرامل
  مش بتستجيب»...), where it reads like another situation rather than a link to what the screen is not.
  Lead: it needs a name that says where it goes.
- Emergency: «المطافي» for the fire brigade is the common Egyptian spelling; the written form is
  «المطافئ». Logged as a lead, not a fault, since the screen is deliberately colloquial.
- My codes: the heading «أكوادك المضافة» prints twice, once as the page title and once as the card.
- Clean: not found, the money book, and the emergency screen's honesty («التطبيق بيفتح لوحة الاتصال
  بس: مش بيتصل ومش بيبعت حاجة»). The money book invents no prices and says plainly what it does not
  count (rent, electricity, tools, wages).

### By-eye findings, batch fourteen (Arabic)
- Clean: the raw odometer replies screen, and the Google Drive backup screen. The backup screen says
  exactly what the app asks for («صلاحية واحدة بس: drive.file»), what it keeps (the newest five copies),
  and what protects it (the Google account, not the app). That is the standard the rest of the app is
  held to.
- `reportid` is not a route: it falls through to the not-found screen, which is correct behaviour, not
  a defect. The not-found screen was read in the previous batch.

### Parent decisions, third set (14:38)
- The emergency exit tile is called «مش من دول» and sits apart from the list, below a gap, so it
  cannot be read as another situation.
- The Maintenance formal-Arabic fixes are approved, with the tatweel and the tanween.
- «المطافي» stays: the screen is colloquial on purpose.

### By-eye findings, first English screens (home, diagnose, staff, jobs)
- Diagnose, English: the Egypt notes print «In Egypt Short trips in traffic never let the plug reach
  its cleaning temperature...» — the bold label runs straight into the sentence with no separator
  (js/data/egcauses.js line 93 builds `<b>In Egypt</b> ` then the text). English needs a colon there;
  the Arabic «في مصر» reads correctly without one, so the fix is language-specific.
- Diagnose, English: the page title prints the car name in Arabic, «Diagnose: تويوتا كورولا 2016»,
  because the car was entered in Arabic. Car names follow the language when they are picked from the
  list; a name typed by hand does not. Lead for the owner: whether a hand-typed Arabic make should be
  mapped to English on the English screen.
- «≈ Probable · weak Worn or fouled spark plug» in the text dump is a chip followed by its sentence, so
  it reads correctly on screen; the run-together is the text extraction, not the screen. Not a finding.
- Clean: home, staff, jobs. The English copy is plain and honest («inferred from RPM and battery»,
  «The app itself stays offline», «nobody can change it afterwards from this screen»).

### By-eye findings, second English batch (live, trips, custcard, ready)
- Live data, English: the sentence «A reading is called سليم only where the app has a reference band for
  it» shipped an Arabic word inside English copy (js/readings.js line 72). Every English customer reads
  that screen. Fixed to «clean», which is the word the app already uses elsewhere («If the check comes
  back clean»).
- A scan of every English string in the app — the first argument of T(), L() and E() across js/ and
  js/data/ — finds that this was the only one. It is now check 6 in tests/checks.mjs, so a word left in
  Arabic on the English side fails the gate instead of shipping.
- Clean: trips, the customer card, readiness. The customer card keeps the workshop name and the car
  name as the owner wrote them, which is the parent's ruling for hand-typed names.
- Custcard: «Workshop: ورشة الأمانة» on the English card is the owner's own data, not copy. Left.

### Next assignment from the parent (14:39)
Full Arabic rewrite of the dtc2 table, 5,425 rows, after the English pass and before the fix sweep, so
it lands in the same build. Register: Egyptian colloquial, the vocabulary of the 108 hand-written codes.
The name slashes (DC/AC, MAP/MAF, Bank1/Bank2) stay as part of the name. B12xx and P0A0F word order is
my call, read as Arabic rather than translated word by word. Report the corpus numbers, and the unsure
rows separately from the sure ones.

### dtc2 measured before any writing (14:45)
The table is not an English table waiting to be translated. Counted by loading the file and walking
`SAD.DTC`:
- 5,425 rows. Every row already has Arabic: 0 empty, 0 left in English.
- Register is already Egyptian: «دايرة»، «إشارة واطية»، «قراية»، «برّه المدى»، «بلف»، «باص اتصال»،
  «موتور». 3,423 rows carry Egyptian markers.
- The vocabulary already matches the hand-written 108: «إشارة»، «دايرة»، and the «أداء … غير منطقي»
  pattern. The hand-written set never says «غير طبيعي».
What actually needs touching, about 400 rows:
- 252 «أداء غير طبيعي» (the one formal phrase left), 49 «غير صحيح»، 5 «غير متوافق»، 19 «عطل في»،
  10 «تم …»، 1 «منخفض».
- 71 rows with an em dash inside the Arabic line.
- 4 rows with Latin digits where the other 905 use Arabic-Indic.
- 116 rows with a slash inside a name; those stay, per the parent.
Plan put to the parent: a scripted pass for the mechanical items, a phrase substitution for
«أداء غير طبيعي» once the wording is settled, and a hand-read list of the ~330 MSA-flavoured rows. The
5,000 rows that are already good Arabic stay untouched, so the diff stays provable in a frozen tree.
Open question for the parent: the wording that replaces «أداء غير طبيعي في …».

### Parent decisions, fourth set (14:46) — dtc2 scope settled
- Do not touch the 5,000 rows that are already good Arabic. Scripted pass for the mechanical items, a
  phrase substitution for «أداء غير طبيعي», and a hand-read list for the ~330 MSA-flavoured rows.
- The replacement wording is the house pattern the 108 hand-written codes already use:
  «أداء … غير منطقي». Not «مش طبيعي».
- Em dashes inside the Arabic line: a comma where the dash joins two clauses, a plain hyphen with
  spaces where it separates a name from its value.
- The 4 Latin-digit rows go Arabic-Indic. The 116 name slashes stay.
- Report the counts before and after, plus the rows changed by hand, unsure ones separate.

### By-eye findings, third English batch (records, car log, car file)
- Vehicle records, English: the VIN line prints a bare «VIN: -» when no VIN is stored. That is the
  owner's dash ruling on a second screen, and it is the same fault seen on the car screen in Arabic
  («- :VIN»). A line with nothing behind it says so in words or does not print at all.
- Car log and car file, English: clean. The car log's zero tiles print «0» in Latin, which is right on
  an English screen.
- Vehicle records: the car name prints in Arabic because it was typed in Arabic; the parent ruled that
  stays as the owner wrote it.

### iPhone claim sweep (15:15)
The parent settled it: the APK is the product, iPhone is parked. Every customer-facing page was read
for iPhone, iOS or "works on all phones" claims.
- Nothing outside the app claims iPhone. `download.html` (served at /download) is «تطبيق أندرويد» with
  «أندرويد 6 أو أحدث», and the live page has zero matches for iphone/ios. `index.html`, `license.html`
  and `privacy.html` do not mention it. `vercel.json` publishes only those pages, and there is no store
  listing text in the repo.
- Inside the app, five places tell an iPhone user how to make it work, all through Bluefy:
  js/views1.js:34, js/views1.js:52, js/app-core.js:29, js/views1.js:73 ("works on any phone"), and the
  whole iOS install path in js/install.js (lines 3, 13, 16, 22, 25, 40, 62, 86). The same strings exist
  in the www/js copies.
- README.md:41, :53 and :137 present iOS as a supported platform (install steps, a compatibility row,
  and "iOS cannot connect at all").
- None of it can render inside the APK; it only shows when the site is opened on an iPhone, and the
  deployed JS still serves the Bluefy instructions today.
Nothing changed. The copy decision is with the parent for the sweep.

### Sweep item: iPhone becomes a labelled trial, not a deleted path (SUPERSEDED 15:17)
The 15:15 decision to remove the iPhone path is REVERSED. The owner sent a spec that supersedes it:
keep the iPhone route as trial-only, do not delete its foundation and do not sideline it, so it stays
preserved and ready to develop later without distracting from getting Android adapters working.
What the sweep does instead:
1. Keep the install.js iOS branch, the iPhone strings in views1.js and app-core.js, and the README iOS
   section. The code path stays.
2. Reword them: iPhone is a trial, not supported, and it may not connect at all. The Bluefy
   instructions may stay, but under that label, with the hedge explicit and in front, never a footnote.
3. The new permanent check keeps its place with the meaning flipped: no customer-facing string may
   present iPhone as supported; it must present it as a trial.
4. The ArCoon seller quote still comes out of the app (js/views1.js:91).

### By-eye findings, fourth English batch (connect, fuel, o2, dash)
- Fuel, English: missing values print a bare «-» in the sensor block (short trim, long trim, MAF), in
  the trips table (LTFT %) and in the fill-ups table (cost). That is the owner's dash ruling again.
  Counting the class: `|| '-'` appears 32 times across 13 files — wshop 7, views2 5, repairsheet 5,
  views1 4, mycodes 2, clearsnap 2, then one each in views6, shell, quick, money, license-page, guide,
  core — and 32 more in the www copies. The sweep turns each into words («مش مقروءة»، «مفيش»، or the
  line does not print), not a dash.
- Fuel, English: «averaged over 1 recorded trip(s)» — a raw plural hack in customer copy
  (js/views2.js line 77). Should read «1 recorded trip» / «2 recorded trips».
- Connect, English: «✖ Bluetooth LE adapter: Not supported by this browser.» capitalises mid-sentence
  where the neighbouring line does not («✔ Demo mode: works on any phone»).
- Good news, and it sharpens the records-screen fix: the Connect screen already says «VIN: not
  reported» in words, so the vehicle records screen's «VIN: -» is the odd one out, not the house style.
- Clean: o2 and catalyst, dashboards. Both honest about what they cannot do.

### Connection review (15:20), before any change
What exists:
- BLE in two forms. Browser: Web Bluetooth in js/transports/ble.js (asks for any device, inspects every
  service, fails with the services it saw when none is usable). APK: native GATT in
  BluetoothLePlugin.java, real scan, runtime permission requests, registered in MainActivity. Manifest
  carries BLUETOOTH, BLUETOOTH_ADMIN (old Android), BLUETOOTH_SCAN, BLUETOOTH_CONNECT.
- Classic SPP, APK only: BluetoothSppPlugin.java lists paired devices and opens RFCOMM. The chosen
  adapter is remembered in settings (js/views2.js:541) with a reset to automatic.
- USB/serial: Web Serial, desktop Chrome/Edge only. No USB path in the APK at all, which download.html
  says correctly.
- Demo car and an ELM327 emulator as ports. Everything funnels into js/transports/elm.js, and the only
  facts come from the adapter's own answers: ATI for the adapter string, ATDP for the protocol, mode
  09 02 for the VIN, a 01 00 scan for the modules. No invented model names anywhere.
What is missing:
1. Wi-Fi: nothing. No transport, no plugin, no screen.
2. Nothing visible while connecting. SAD.connectOnce (js/app-core.js:64) sets one «connecting» status,
   opens the link, then identify() runs VIN (8 s timeout), module scan (6 s), status (5 s) and
   calibration: up to ~19 s with a frozen screen before it jumps to Diagnose or shows the error.
3. After connecting the card shows transport, adapter, protocol, VIN, readings and modules, but nothing
   says plainly that the car replied, and empty fields print a dash.
4. The device address is dropped whenever the OS supplies a name (label is name OR address).
5. The main button says «Connect a Bluetooth adapter» but does BLE only; classic is a separate button
   that exists only in the app.
Plan put to the parent: a step list driven by real events (open link and picker, link up naming the
device, ask the protocol, read the chassis number, read the codes) with waiting/done/failed per step
and a cancel that closes the transport; then a plain connected block naming the transport type, the
device name AND address, and one line for whether the car replied; Wi-Fi later as one more registered
port plus a native socket plugin in the same step list.

### Connection screen: built and proven (15:25)
Parent confirmed items 1 and 2 as direct instructions from the owner, with five steps exactly.
What was built:
- `SAD.STEPS = ['link','adapter','protocol','vin','codes']` in js/app-core.js: opening the link, the
  adapter answering, asking the car its protocol, reading the chassis number, reading the codes.
- Every step is reported by the code that does the work, never a timer: js/transports/elm.js marks
  link after the transport opens (with the device name and address), adapter after ATI, protocol after
  the 0100 probe and ATDPN, vin after mode 09 02, codes around readCodes.
- The panel (`#cprog`) paints in place and also repaints after a failed attempt re-renders the screen,
  so the user sees which step failed and why.
- Cancel: `SAD.cancelConnect` sets the flag, marks the running step as stopped, closes the pending
  session (SAD.pendingSession), clears the status and toasts. `connectOnce` checks the flag after open
  and after identify, and `connect` returns without a retry when the error is a cancel. A cancel
  pressed while the phone's own device picker is open takes effect when the picker returns.
- Connected block: a plain line «العربية ردّت: <protocol>» or «العربية مردّتش», a Device row with the
  name AND the address as the phone gave them (native transports now keep both), the adapter string as
  announced, and «الوصلة ما قالتش» instead of a dash when the adapter says nothing.
- Button label: «اتصال بوصلة بلوتوث BLE» (it was «اتصال بوصلة بلوتوث» and does BLE only).
- Verified the JS-to-Java contract: both plugins expose pickDevice, connect, write, isEnabled,
  disconnect and notify "data" and "disconnected", which is exactly what js/transports/native.js calls.
Gate after the change: checks green (6), corpus 17/17, baseline re-captured and "no differences".

### Pending item: the guidance card (parent, 15:27)
A small card in the connection screen or the about/help page, plain Egyptian, saying what runs where:
- Android phone or tablet (the APK): the full official path, live diagnosis at the car with classic,
  BLE and Wi-Fi, plus workshop management and reports.
- Laptop or desktop in a browser: workshop management, records, printing and sharing reports and
  invoices, and a quick try. No classic Bluetooth, no iPhone adapters, only what the browser allows.
- iPhone or iPad: trial only, as already settled.
Plus one calm line when the app is opened in a desktop browser: it is ready for managing and printing,
and the full diagnosis runs on the Android app.
EXPLICITLY EXCLUDED: any suggestion to run the APK inside an Android emulator. The parent cut it from
the owner's own spec and said not to put it in.

### Large-screen review (15:30), read-only, nothing changed
Inspected: workshop at 834 and 1440, report at 834 and 1440, money at 1440, car log at 1440, customer
card at 1440. Caveat given to the parent: every screen came up empty (no customers, scans or trips), so
the frame was judged, not the tables, and the invoice was not reachable at all.
Broken:
1. The fixed bottom navigation floats over the content on a desktop window and covers the last card.
2. No cap on reading width: paragraphs run 750-1000 px.
3. One column everywhere above tablet; only the car-log counters spread to a row.
4. Cards keep phone proportions; the customer-card preview stretches and stops looking like a message.
5. The zero-as-a-dot shows in the car-log counters at large size.
6. The header does not adapt.
Fine: type size, contrast, tap targets, borders, and the tablet layout of the bottom bar.
Proposed, with cost: a width cap plus a side rail above ~900 px (CSS only, low risk); two-column grids
for workshop, money and report (medium); a phone-width cap on the customer-card preview (small); and,
before any table work, seed a customer, a job and a part in the harness so the invoice and tables can be
captured with rows. Waiting on the parent's word for the seed.

## Large screen: what the seeded captures showed, and the desktop pass (commit bd4b5bc)

Seeded captures (`tests/shot.mjs` now seeds 2 customers, 2 jobs with parts, 2 parts) at 1440 and 834.

Broken, and fixed in this pass:
- **Four counters broke three and one.** The `@media (min-width:600px)` tile rule is three across for the
  tools grid; a four-tile row (car log, activity) inherited it. Now four across from 1200, two and two
  from 600 to 1199, by `:has(>.tc:nth-child(4):last-child)`. Measured: 1440 -> four tiles at y 320,
  834 -> two rows of two (x 423 / 14).
- **No measure for text.** Paragraphs ran 750-1000px on a wide screen. Now capped at 68ch from 600px up
  (measured 446px). A long sentence wraps with a short last line; that is wrapping, not a fault.
- **The floating bar sat on the last card.** Page bottom padding is now 124px above 900px plus
  `scroll-padding-bottom`, so at rest the last card and its buttons clear the pill.

Broken, not fixed (for the owner's list):
- The pill still passes over content **while scrolling**; a fixed pill cannot avoid that. Zero overlap at
  any scroll position means a static footer or a side rail, which is a design change.
- Rows scatter across the full column at wide widths: the customer row puts the name at the right edge and
  the last-visit chip at the far left, and the job row floats its INV chip mid-row with the buttons at the
  bottom. Needs the row-as-grid work, on hold.
- Zero prints as `٠`, a dot: the car-log tiles and the money boxes both show it. The standing rule is a
  word, never a dot. Queued with the zero finding.
- One column everywhere above the breakpoint: workshop, reports and invoice stay single column at 1440.

Not captured: **the invoice with rows.** The button lives in the workshop customer file (`js/wshop.js:110`);
the scripted click opens the customer file but the invoice sheet is not in the capture. The invoice at
width is still unverified, and the invoice is also one of the nine documents never checked on paper.

Proof nothing on a phone moved: at 390px the car log, money and home screens render byte-identical text
before and after the change; the only pixel difference is antialias noise (luma sum 0 on the car log,
212 over a 51x75 patch on home). `node tests/checks.mjs` green, `node tests/run-ask-corpus.mjs` 17/17.

## The invoice, on paper and at width (print path, no hooks in the app)

Captured through `tests/printpdf.mjs` with a seeded shop (`/tmp/shopseed.js`): one A4 page, PDF at
`/downloads/invoice-a4.pdf`, page render at `/downloads/invoice-page-1.png`, screen at 1440 in
`/downloads/invoice-wide-1440.png`.

Right: one page. The money adds up (180 + 720 parts, 350 labour, total 1250). Arabic-Indic digits, the
`٬` thousands mark in the total, `ج.م` after the number. The plate stays Latin inside the Arabic line.
The customer's name and phone print. The footer says page 1 of 1. The workshop name, phone and address
print in the header.

Findings:
1. **FIXED (732ffc0): the customer's name and a date printed under an empty «توقيع العميل» line** (`js/signpad.js:99` builds
   `under` from `nameOf`/`opt.custName` even when no signature exists). On paper that reads as a signed and
   dated acceptance the customer never gave, against the owner's own rule. Report to the parent; do not
   change the signature contract on my own judgment.
2. **CORRECTED: the money expression is the same string in both places.** The DOM row is
   «٤ × ١٨٠ ج.م = ٧٢٠ ج.م» (664 20 d7 20 661 668 660 20 62c 2e 645 20 3d 20 667 662 660 20 62c 2e 645).
   The PDF row carries the same sequence with direction isolates (202a/202b/202c) around the numbers,
   which is correct shaping, and pdftotext serialises RTL left to right. Read as one order, not two.
   The earlier claim that one of them was backwards was my misreading of the two captures. No defect.
3. FIXED (732ffc0): the shop avatar printed as a lone «و» in a circle. css/print.css now hides .rep-av under
   the printing and paperizing classes, so it stays on screen and off the page.

## Guidance card, and the guide's own contradiction (commit pending)

Built the "what runs where" card (`#cruns`, `runsCard()` in js/views1.js): Android app = the full path,
browser on a computer = management, records, printing and sharing plus a quick try, iPhone = trial only.
On a computer browser the card adds one calm line: managing and printing are ready here, and the full
diagnosis runs on the Android app. No emulator line anywhere.

Then the parent's three points on the guide itself:
1. The guide contradicted itself: the intro demanded a genuine chip, the paragraph under it said a clone
   with the PIC18F25K80 is fine. The intro now says the chip inside decides, not the name on the box.
2. Row three did not answer whether it connects. It now reads «كلون بشريحة PIC18F25K80، لو كان BLE 4.0 أو
   أحدث» with the badge «بيشتغل», so all four rows answer the question the list exists for.
3. Bottom clearance measured, not assumed: with the page scrolled to its end the gap between the last
   card and the floating pill is 105px at 390, 41px at 834 and 124px at 1440. Nothing is trapped under
   the pill at rest. The cut in the screenshot was the card scrolled to the top of a viewport shorter
   than the card, which is what a fixed bar does to anything it passes over.

## Browser BLE, the copy rulings, the detector, and the emergency screen (this run)

- **BLE (0dbb11b).** One picker per attempt: a chooser cancel is a cancel, not a retry, because a second
  requestDevice() needs a fresh press. The radio is asked with getAvailability() before the picker and
  again after a failure, so "no Bluetooth" is never reported as "you picked nothing". RX may live on one
  service and TX on another; a service carrying both still wins. fff0 was listed twice and is once now.
  tests/ble.mjs covers all of it, 9 cases, and belongs in the gate as a fourth command.
- **Connect screen (7166fd7).** A stopped attempt shows the connect action, not a stop button, and the
  cancel line names that button.
- **iPhone trial wording + vendor rule (ef4023d).** Trial, not supported, may not connect at all, in front
  of the sentence, in all three places plus the Ask-the-mechanic answer. ArCoon is out with no disclaimer.
  The adapter guide is four kinds, never brands. Bluefy stays: a browser the reader installs is an
  instruction, an adapter brand is a shop recommendation.
- **Check 7.** An iPhone line that mentions connecting must carry the trial hedge. Proved with a probe in
  both directions; its first version silently passed everything because the quote regex drifted.
- **Detector (4f29e86).** The sweep reads text nodes and skips bdi-wrapped runs, and tests `.card.bad`
  rather than any `.bad`. Four probes, both directions. 26 -> 10 -> 9 flagged, all nine intentional Latin
  that is not yet marked with bdi.
- **Emergency screen (ff6304f, 4919fdc).** The body was Arabic-only in the English build: `when`, `do`,
  `dont` and `ask` now carry English beside the Arabic, translated line for line with nothing added and
  nothing dropped. Arabic untouched.
- **English is British, uniformly:** analyse 35, litre 36, tyre 62, licence 21, kilometre 15, colour 13,
  centre 10, programme 6, dialler 3, behaviour 2, grey 1, and not one American form in the build.
- **Side rail (bbec3ae, ea494a5).** Above 900px the bottom pill becomes a rail in the gutter, so no screen
  is ever read through a bar; guide rows shrink to their own line. Phone proof: byte-identical text and
  pixels at 390 on connect, car log and money.

Print documents verified on paper: invoice, workshop report, car report, pre-buy, parts book. Still to
verify: customer card (print path returned no sheet), delivery sheet, handover sheet, emissions readiness,
diagnosis report. The last four print from a record or a scan, so they need seeded data before their
buttons exist.

## Detector exceptions, the privacy footer, and the EV copy (this run)

**Two exceptions, both deliberate, both with probes in both directions (6 probes, all passing):**
- `.ltr` — the class the app already uses to say "this run is Latin on purpose". Read exactly as bdi.
- text inside a native `<option>`. A select cannot carry markup, and the car makes in that picker are
  legitimately Latin. The OS picker, its speed and its accessibility on a phone are worth more than the
  detector's comfort. **Do not replace the native select with a custom list to satisfy a lint.**

**Privacy footer.** The customer card said "No server was used and nothing was uploaded". That is true of
the document and not necessarily of the session, because the licence check can contact its server. It now
says only what is always true: «الورقة دي اتعملت من بيانات محفوظة على الموبايل، ومفيش حاجة منها اترفعت.»
No other document carries that claim; the photo, signature and voice lines say the file stays on the
phone, which is true of each of them.

**Paper screenshots.** A 100dpi page is not a reading instrument: three "defects" reported from one were
the render, not the string (موبايل read as فواتير, سجلته as سحلتها, حرّك as جزّ). Every paper screenshot
now comes with a 300dpi crop of the text being judged.

**EV copy.** The protocol line and the battery notes were English-only in the data. They now carry Arabic
beside the English in the same module (PROTO_AR and NOTE_AR in js/carsdb.js), and nothing printed for a
customer says undocumented, unsupported or unknown any more. The EV note says what the app can read and
what happens when a reading is not available.

**Still flagged, two:** the fuel table's `<th>LTFT %</th>` (a composed label whose builder has not been
found) and a compat chip that prints a bare EV code. Next tool: have the sweep print the node's
innerHTML one level deeper, or find the stats table builder for the five pids.

**Digit rule, decided once and written down.** A value the car reports keeps Latin digits and its Latin
unit: 13.90 V, 820 rpm, 96 °C, 14.7:1. Every number the app itself narrates is Arabic-Indic in Arabic:
counts, years, money, dates, step numbers, thresholds in prose. The reason is not taste: a reading is
compared against a gauge, a scan tool or the owner's own instrument, and it has to match digit for digit;
a narrated number is read as language. So «بطارية ١٢ فولت» (a name) and «13.90 V» (a reading) are both
correct on the same card, and any screen that breaks the rule is the defect, not the rule.

## The fault library, in MSA (build 1.6.326)

Owner's decision, and it settles the register question for the whole library: **the library is MSA by
design.** Consistency inside it wins over how a mechanic talks. If it should ever read like a mechanic
talks, that is one decision about the whole library and it is the owner's, not a term at a time.

Terms that stay transliterated because they are what the scanner or the OEM tool prints, or because
the Arabic would collide with another part: solenoid (سولينويد), motor (موتور — «محرك» is already
Engine in 122 rows and on a hybrid the difference is the whole diagnosis), inverter (إنفرتر), and the
Latin labels ABS, CAN, NOx, PCV, EVAP, EGR, DTC, O2/HO2S, DC/DC, A/D, VIN, RPM.

Terms that become Arabic: circuit (دائرة), pack (حزمة), transmission (ناقل الحركة), park brake
(فرامل الوقوف), left/right (الأيسر/اليسرى, agreeing with the noun they follow), electric (كهربائية),
valve (صمام), pump (مضخة), injector (حاقن), clutch (قابض — MSA, and deliberately not دبرياج even
though every Egyptian mechanic says دبرياج), catalyst (حفاز), glow plug (شمعة توهج — بوجيه is a petrol
spark plug and using it for a diesel glow plug names a different part), tyre (إطار), misfire (فقد
اشتعال), low (منخفض, agreeing), not learned (لم يُتعلَّم / لم تُتعلَّم after its subject), not
programmed (غير مبرمج).

Gear, 113 rows, split rather than substituted: position is «الغيار» (105 rows), ratio is «نسبة»
(7 rows), and the one row where gear means the toothed wheel is P088E «فشل مجموعة التروس الكوكبية».

Bus: «ناقل» now means both the transmission and the data bus, which is deliberate. The rule is that
the qualifier always follows immediately — «ناقل الحركة» or «ناقل اتصال CAN» — and a bare «ناقل» is a
bug. Checked across the 116 bus rows.

Two sentence shapes that are not term swaps: "X Circuit Low" reads «انخفاض في دائرة X» rather than
«إشارة واطية في دائرة X», which invented a signal the English never mentions; "Sensor/Switch" reads
«حساس أو مفتاح» because the English names two possible parts and the old Arabic named a third thing.

Fragments with no noun keep no noun: «أمامي أيسر صف ثاني مرحلة ١» says what the code says. Naming a
part the code does not name is a guess wearing a sentence, and if the row is a belt pretensioner the
guess is wrong in a way that costs someone money.

### The guard that a bulk edit cannot give you
`tests/termswap.mjs` compares every row against its committed state and asserts the only difference is
the substitution asked for (`--old/--new`) or the rule asked for (`--pattern/--repl`), and that
nothing else in the row moved. A count says how many rows changed; this says they changed correctly.
Rule: if a rule ever needs an exception, the exception is a hand-written row, not a hole in the guard.

The scar scan that went with it: «كهربائيةئي» was the one scar in the table, and it came from the
electric swap eating the end of «كهربائي» — 661 rows, repaired. No older scar existed. Every «ئي» word
in the table is «هوائية» (the airbag), which is why a naive scan has to be read before it is believed.

### The page cutter dropped the colgroup
`splitTable` in js/paper.js builds a fresh table for each continuation page and copied the rows and
the header but not the `<colgroup>`. Every page after the first therefore laid the same rows out at
browser default widths, which wrapped names onto two lines and cost the parts book a whole sheet. The
cutter now carries the colgroup with the table.

### The sheet's geometry, defined once
`--frame-inset: 8mm`, `--frame-pad: 6mm`, and the stroke width subtracted because a border drawn inside
the frame box eats the clearance the number promises. `tests/frame.mjs` measures the real gap on all
four sides of every page of every printed document and fails under the pad; `--probe <doc>` shrinks one
document to 2mm to prove the check fails there and only there. The first attempt put the variables
inside `@media print`, so the screen layout that builds the paper got no inset and the frame collapsed
onto its content — the measurement caught it in one run, which is the argument for measuring.

## Two lessons from the conversation flow

**A rule list is only as shared as its weakest pattern.** The safety guard carried one regex list for
both languages, and the English half never fired: the pattern said `smoke` and the person wrote
"smoking". The Arabic half worked, so the test that only asked in Arabic would have passed. Every
trigger is now proven in both directions (fires on the symptom, stays quiet on a near miss) in both
languages, in `tests/safety.mjs`, with a parity assertion that the same exchange gets the same outcome
in each.

**A guard proven only in the fire direction is unproven.** The pending-question fix looked right, the
corpus stayed 17 of 17, and the transcript still showed the failure. `tests/probe-pending.mjs` printed
the state at the turn boundary and found the third answer neither guess had: the state was not missing,
it was destroyed inside the turn by the flow before anything asked whether this was the answer to its
own question. The open question is now read once at the top of the turn, before anything can clear it.

## The match and the starter motor

The topic matcher lets one letter slip (`sim >= 0.75` on words of five letters or more), which is
what lets a person type «بطاريه» for «بطارية» and still be understood. The cost showed up when the
voice transcript became a test: «مين كسب الماتش امبارح؟» (who won the match) scored 6.84 for the
`start` topic, because «الماتش» is one letter away from «المارش» (the starter motor). Arabic was
answered with «قبل ما نبدأ: عندك إيه دلوقتي؟» while the same question in English got the plain
refusal - the two languages did not carry the same rule.

Fixed with a hand-written exception, `NOTCAR` in `js/askflow.js`: a short list of words that mean
the sentence is not about the car (ماتش، مباراة، كورة، نكتة، فيلم، مسلسل، أغنية). It can only ever
silence a sentence that carries one of those words, so nothing else changes.

What is still open: the fuzziness itself. Another pair like «حياة»/«مياه» will collide the same way
and is not on the list. A root fix means tightening the threshold or requiring the fuzzy word to be
one the app already knows - both of which would change routing across the whole matcher, and neither
can be called safe without a corpus of real sentences to diff before and after. The library's rows
are written text, not typed speech, so they are not that corpus.
