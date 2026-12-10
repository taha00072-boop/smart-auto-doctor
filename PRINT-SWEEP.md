# Print sweep: state of play (10 Dec 2026, 2:05pm)

## Done and live
- 1.6.203 job number per workshop per year, gap on delete, restore-safe counter, printed on the invoice
- 1.6.205 invoice number on its own line above the date; invoice money grouped in thousands
- 1.6.206 invoice money column aligned under its header
- 1.6.207 workshop block (name, phone, address) on the five sheets that printed without it
- 1.6.209 money cells flush with their headers on every printed table; internal-only line on تقرير الورشة
- 1.6.211 label-value blocks aligned on paper; quantities Arabic-Indic, identifiers Latin (workshop report)
- 1.6.214 phone in Latin digits on every sheet; label column fits its content on paper
- 1.6.215 trip-cost card prints its own sheet; ج.م on Arabic screens; quantities Arabic-Indic
- 1.6.216 ink frame around the printable area on every printed page (proved on one A4 page)

## Rules settled with main
- Numerals: Arabic-Indic for a quantity a person reads (money, dates, odometer, model year, distance);
  Latin for an identifier someone copies or says (VIN, plate, phone, fault code, job/invoice number),
  and a price the owner typed stays exactly as he typed it.
- تقرير الورشة carries cost, so it prints «ورقة داخلية» in words at the top.
- Nothing positioned over content; every control sits in the flow.

## Next, in order
1. Frame: prove on a multi-page sheet with the page number inside the frame, nothing touching the line.
2. Type size control per workshop: صغير / عادي / كبير, saved once, default عادي calibrated on the
   five-column fault report, «كبير» proved with no wrapped money cell and no clipped column.
3. Signatures: technician drawn by thumb once and stored on the device; customer captured per handover
   and printed with name and date; ruled line when none stored; technician only on internal sheets;
   black on white, no grey box.
4. Greyscale pass proven by converting the page (the print.css ink overrides for gold are written but
   the h2 rule still prints coloured: verify why).
5. Page breaks (h1/h3/h4 protection) and page numbers.
6. The three sheets that do not print at all: دفتر القطع, payslip (staff/payroll), customer card.
7. Numeral rule across the remaining sheets.
8. «كل التسليمات» control on the handover screen (per-car list stays primary).

## 1.6.218 — type size control per workshop
- workshop settings carry `printSize` (صغير/عادي/كبير), saved with the workshop, applied as `data-printsize` on <html>.
- print.css scales `.report` only: عادي 14.67px, كبير 17.89px, صغير 12.61px on the workshop report; 0 clipped cells, report width 749/749 at all three.
- price check verified earlier: part bought 100, sold 150 → invoice printed 150, 100 nowhere.

## Standing rule (owner, 2:09pm 10 Dec): nothing that did not happen prints
«ميتطبعش غير امر الشغل اللى اتعمل فعلا مالو هوا ببينات الورشة وخلافة اعمل الصح»
- A sheet carries only what happened: work lines, parts used, labour, total, and above them the workshop, the car and the customer.
- No labour line when labour is zero. No parts table when there are no parts. No empty field, no dash standing in for a value, no rule or gap where a dropped section was.
- A whole section with no content is dropped with its heading.
- Built so far: invoice (car line, work line, labour line), fault report vehicle block, workshop report car block, live-data table, module cell. Remaining sheets still to sweep: قايمة قبل التسليم, handover, dashboard lamps, trip cost, دفتر القطع, payslip, customer card, car report, emissions, repair sheet.

## 1.6.220-1.6.223 fault report on paper (five-column table)
- The size control now reaches the table cells: عادي 12.67px, كبير 15.45px, صغير 10.89px; five equal columns 144px each, 0 cells wider than their column, report 720/720 at all three steps. كبير adds a page (5 vs 4), which is expected.
- A narrow screen turns the fault table into stacked cards; on paper it now comes back as a real table with a header row that repeats on every page, cell borders and no data-label prefixes.
- The live-data table used to sit in a sideways scroll wrapper, which is a scroll container and cannot break across pages; on paper it now flows as a normal table.
- Ink on paper: the sheet prints black on white everywhere. The workshop avatar was a solid dark disc with a dark letter inside (an empty black blob on paper); it now prints as a white disc with a black outline and a black letter.
- Page numbers inside the frame: NOT built yet.

## 1.6.224-1.6.225 frame and page number on every page
- Chrome cannot count pages for a stylesheet, so the sheet is cut into real A4 boxes at print time (js/paper.js). Each box carries the frame and «صفحة ن من م» at its foot, inside the frame.
- Measured on screen at exactly the printed size, with the same type scale the print stylesheet uses; a page that does not fit is reported by its own scrollHeight/clientHeight.
- Fault report: 5 pages, every box 0px overflow, footers صفحة ١ من ٥ … صفحة ٥ من ٥. Invoice from the customer screen: 1 page, صفحة ١ من ١, zero form controls inside the paper boxes.
- A table taller than a page is cut between rows with the header row repeated; a block taller than a page is cut between its children with the wrapper repeated.
- A heading alone at the foot of a page moves to the page it belongs to.
- The five-column fault table keeps its grid; the lighter tables (invoice parts, live data) keep the app's bottom-border look, no new grid.

## Report identity and status on paper (2:14pm 10 Dec)
- The report number line is now «رقم التقرير: SAD-261210-02SE», label and number, number one LTR run. The workshop-initials prefix is used only when it is Latin: Arabic initials glued to Latin digits reverse in an RTL line, so an Arabic workshop gets the product prefix.
- Fault-code status prints Arabic whatever the scan carries: مخزّن / معلّق / دائم / مؤكد / نشط / موجود / قديم / اتمسح, and غير معروف for anything else. The raw value stays in the data. Applied to the fault table and to the code pills.
- The car year on the fault report prints Arabic-Indic like the workshop report; engine and gearbox stay Latin because they are datasheet codes (1.6, CVT), not quantities.

## 1.6.226-1.6.227 identifiers, empty sections, page fill, one car reading
- Identifiers print on their own isolated LTR run: document numbers, VIN, plate, fault codes, invoice number, job number. CSS: `[dir="ltr"],bdi{unicode-bidi:isolate}` plus a rule on `.code`, `.dcode`, `.rep-no bdi`, `.pid`.
- A section with no readings drops with its heading; the collapsed «القراءات اللي التقرير اتبنى عليها» no longer prints a heading over nothing.
- Pages are filled at row and item level: a table breaks between rows with the header repeated, a list between items, and a block is only kept whole when it is shorter than 40% of a page. Fault report now 4 pages at 90 / 93 / 92 / 83 percent fill, 0px overflow on every box.
- The car reads one way on every sheet: Arabic-Indic year, Latin identifiers.

## Numeral rule, field by field (decide a new sheet from this list, not from scratch)
Arabic-Indic on an Arabic sheet: car year, odometer reading, quantities, prices the owner typed, dates, page numbers, counts.
Latin always: VIN, plate, phone, job number, invoice number, report number, fault codes (P0300), PIDs, engine and gearbox spec (1.6, CVT), units (km, V), EGP on English screens.
Free text the owner typed (customer name, car name as he wrote it) prints exactly as typed, except the year inside it, which follows the car rule.

## 1.6.228-1.6.230 signatures
- Technician signature is stored once for the workshop (`settings.sigTech`) and prints on every sheet the workshop prints, on any car. Customer signature is stored per sheet: invoice per job, handover per handover record.
- Print lines: signature above a ruled line, the label under it, and on a customer line the name and the date under the label. No stored signature prints the ruled line empty, never a filled box.
- Handover screen now has a customer signature pad per saved handover; the printed handover sheet carries the technician and customer lines with the date under the customer line.
- Open gap: the handover record has no customer-name field, so only the date prints under the customer line there. The invoice prints the customer name because the job has one.
- Car numerals on handover and delivery sheets now follow the same rule as the invoice and the fault report.

## 1.6.233-1.6.234 trip cost and dashboard lamps
- Trip cost sheet: the «price written on» row drops when there is no date instead of printing a dash; money and consumption now print Arabic-Indic with the Arabic decimal separator (٥٫٢ لتر لكل ١٠٠ كم، ٩٤٫٥٥ ج.م); technician signature line only, because it is a sheet for the driver.
- Dashboard lamps sheet: technician signature line only, same reason.
- Proved as printed pages: fault report (4 pages), invoice, handover, قايمة قبل التسليم, trip cost. Each with the frame, the page number inside it, no form control, and the empty rule applied.
- Still to prove or build: دفتر القطع (does not print), payslip (does not print), customer card (does not print), car report, emissions, repair sheet.

## 1.6.235 - the trip-cost arithmetic, one chain

The sheet printed figures that could not be reproduced by hand: consumption 5.2, price 15.25, cost per km 0.79, trip 120.0, trip cost 94.00. 15.25 x 5.2 / 100 = 0.793, and 0.793 x 120 = 95.16, so 94.00 belonged to no chain. Cause: each figure was rounded on its own and the total came from a different rounded value than the one printed.

Now one chain, computed once from the source values, rounded only at display and never before a multiplication: `cons = r2(litres * 100 / km)`, `perKm = r3(price * cons / 100)`, `trip = r2(perKm * km)`. A new row «الحساب اللي في الورقة» prints the multiplication itself, so the page can be checked with a pen: with 62.0 L over 1200 km at 15.25, it prints 0.788 x 120.0 = 94.56 and 5.17 x 15.25 / 100.

## 1.6.236 - the door of the app

`js/exitguard.js`. Two rules: a back press undoes exactly one thing he did, and the exit question is the app's own dialog.

- No navigation grows the browser's history any more. `SAD.nav()` replaces the current entry and the app keeps its own stack (`SAD.goTab`, `SAD.go`, and the five stray `location.hash =` assignments in lock.js, carview.js, dash.js, mycodes.js, ev.js all route through it). Measured: ten navigations add 0 entries now, 4 before.
- One guard entry sits at the bottom. Any back press consumes it, so the app always answers: inside the app it pops one screen and re-arms; at the top it asks «تحب تقفل التطبيق؟» with خروج and البقاء. خروج lets the exit happen, البقاء re-arms the guard so the next press asks again.
- No `beforeunload` anywhere in the app, so the browser's grey box can never paint over it.

## 1.6.237 - dashboard lamps proved as a page

Printed from the real screen: the photo goes in through the app's own file input, three lamps marked on it by tapping the tile then the photo, then the print button. Result: one A4 page, frame, «صفحة ١ من ١» inside it, title, date, the disclosure line, three complete rows (lamp, decision, meaning, how to check), technician signature line only. Zero form controls in the printed page. Row numbers and their header are Arabic now («م», ١ ٢ ٣) instead of a Latin «#» column.

## 1.6.239-1.6.240 - the lamps sheet after his proofread

- «اقرأ» got its hamza on the check column. The two other words he flagged were already right on the sheet: the printed text reads «أو الانبعاثات وسجّلها», checked at 4x on the page itself, not in the source.
- Column widths: the table is fixed-layout, so with no colgroup every column was equal and «المعنى» was the narrowest thing on the page. Every sheet now carries an explicit colgroup: the meaning column widest (36%), then «إزاي تتأكد» (26%), and «اللمبة» narrow (17%).
- The date line: the comma was on the sheet, but at print size the «م» still read as belonging to the year. `SAD.fmtDatePaper()` puts the date and the clock in two isolated pieces with «، الساعة» between them, so the clock can only be read as a clock.

## 1.6.238 - دفتر القطع prints

A workshop sheet, never a customer's: buying price, selling price and the margin, with a line on its face saying it stays in the workshop. Part with no price prints no money rather than a zero; an empty book does not print at all. Built; not yet proved as a page.

## 1.6.241 - دفتر القطع proved as a page, and the workshop screen hardened

Proved: one A4 page from the real screen (workshop home → «افتح دفتر القطع» → «طباعة»). Frame, «صفحة ١ من ١», the date with «الساعة», the workshop block, «القطع: ٤», the staff-only line on its face, four rows with the buying price, the selling price and the margin, the technician signature line only, and the closing line. Zero form controls. A part with no price (بوجيهات in the test) prints no money at all: no zero, no dash.

Found on the way and fixed: `shop()` returned whatever object was saved, so a shop object written before a list existed (or by hand) took the whole workshop screen down with `Cannot read properties of undefined (reading 'forEach')`. It now guarantees `custs`, `jobs` and `parts` are arrays before anything reads them.

## 1.6.242-1.6.243 - mixed tokens, and the payslip build

- `SAD.localNum()`: digits are localised only when the whole token is a number. A grade, a plate, a VIN, a part number or a phone number keeps the digits and the order the workshop typed. Applied where the app was localising a mixed token: the car label (make, model, year) on the invoice, the fault report, handover, delivery and the workshop sheet. Printed proof: «زيت موتور 5W-30» on the parts book, Latin, in order.
- Payslip prints (1.6.242): «طباعة» in the payslip dialog builds a staff sheet with the wage, the days, the deductions and the net, a line on its face that it never leaves the workshop, the rating when there is one, and the workshop's signature line, never a customer's. Built; not yet proved as a page.

## 1.6.244 - the payslip proved as a page, and a door defect caught by the harness

Payslip: «طباعة» in the payslip dialog builds a staff sheet and it prints as one A4 page: frame, «صفحة ١ من ١», date, workshop block, employee and month, the face line «ورقة موظفين: فيها الراتب والخصومات...», a two-column table (البيان 64% / المبلغ 36%), the workshop signature line, closing line, 0 form controls. Where it lives: الورشة والتقارير → الموظفين → تبويب «الرواتب» → «قسيمة الراتب» → «طباعة».

Two faults on that page, not fixed yet: a month with no attendance prints «أيام الحضور: ٠ أيام», and a month with no deductions prints «إجمالي الخصم: ٠ ج.م». Both are zero lines that did not happen. Next pass drops them and prints only lines that carry something.

Door defect found by the harness and fixed in the same push: a hash change fires popstate, and the guard was reading every popstate as a door press, so an internal navigation could raise «تحب تقفل التطبيق؟» out of nowhere. The guard entry now always sits on top (every navigation replaces the entry under it and re-arms), and the press is read from the entry the app lands on: landing on the guard re-arms, landing on the app's own entry is the door. Re-measured after the fix: one press asks, stay keeps him and asks again next time, exit leaves to a blank page with the app gone.

## 1.6.245 - the payslip drops its zero lines, and carries a real deduction

- «أيام الحضور: ٠ أيام» and «إجمالي الخصم: ٠ ج.م» are gone: a line prints only when it carries something. The day-rate line prints only on a daily wage, the deductions total only when there are deductions.
- Proved with a payslip that carries one: monthly wage 6,000, three attendance days, one advance of 500. The page prints الأجر ٦٬٠٠٠، أيام الحضور ٣ أيام، الإجمالي ٦٬٠٠٠، سلفة ٥٠٠-، إجمالي الخصم ٥٠٠-، الصافي ٥٬٥٠٠. The arithmetic reconciles on the page: 6,000 − 500 = 5,500.
- Open question for the owner, not decided here: a month with nothing in it still prints a full month of a monthly wage (total and net, no days line). Whether such a month should print at all is his call.

## 1.6.246-1.6.250 - the customer card prints, and the door is one press

- Customer card prints: «طباعة» in the card dialog builds a customer sheet with the codes read and their meanings, the likely cause, how it is confirmed, what was done and what to watch, the technician line and the customer line with its date. Only sections that carry something print; with nothing recorded for the car it refuses and says so. Proved as one A4 page, 0 form controls.
- The door, measured on the deployed build 1.6.250, seven cases: cold open on home + one press asks; home → المزيد → home + one press asks; home → المزيد + one press goes home with no question; home → المزيد → a screen + one press goes back to المزيد with no question; a car file opened inside a tab + one press goes to the tab with the file closed; stay keeps him and the next press asks; exit leaves to a blank page with the app gone.
- The model, after two wrong attempts caught by measurement: navigation the app does by itself while it is opening is not a step; a step is a place he went to; returning to a screen already in the stack cuts back to it. 1.6.248 kept the opening screen as a step, and 1.6.249 swallowed a real step (home → المزيد asked instead of going back); both were measured, not reasoned.
- Still open for the owner: a payslip for a month with nothing worked prints a full month today.

## 1.6.251-1.6.252 - car report, repair sheet and emissions print through the print root

- Those three were calling `window.print()` on the whole screen. They now hand their own report element to `SAD.printSheet()`, so the print root rule covers them like every other sheet: only the sheet prints, the screen and its buttons never do.
- Car report proved as a page: one A4 page, frame with «صفحة ١ من ١», car and plate, the car block, the service log table, the fuel log with the consumption, the closing line and the workshop block, 0 form controls.
- The first print of it broke the empty rule and that is why it was rebuilt: rows with a dash for engine, transmission, VIN, and a «دفتر العربية» table of three papers that were never recorded. Now a field with nothing behind it is not printed, and a table with no rows is not printed. The report went from two pages to one.
- Two things on that sheet still to do: the fuel log prints Latin digits (40.00, 100000, 3.5 L/100 km) where the rest of the app prints Arabic-Indic, and the sheet carries no signature line yet.
- Repair sheet and emissions: the same print-root change is in, not yet proved as pages.

## Next pass, in order

1. The five screens that still call `window.print()` on the whole page instead of handing their sheet to `SAD.printSheet()`: js/views2.js:283، js/workshop.js:61، js/views4.js:71، js/views5.js:89، js/reportid.js:107. Same rule as every other sheet: only the sheet prints, never the screen or its buttons.
2. Customer card wording, when the file is next touched: «بيان أوضح» → «بيبان أوضح»، «يعدل نفس القطعة» → «يغيّر نفس القطعة»، and the header clock and the customer signature clock taken from one reading so a sheet never shows two times.
3. Payslip for a month with nothing worked: his to decide, the owner's answer is pending.

## 1.6.253 - the car report after his three checks

- VIN prints as stored, Latin, and the row drops when there is nothing stored. (The «X» he saw was my own test seed, not the app; the row now prints the VIN as typed.)
- One numeral system on the sheet: odometer «١٠١٬٢٠٠ كم», litres «٤٠٫٠٠», consumption «٣٫٥ لتر لكل ١٠٠ كم». Latin stays only in genuinely Latin tokens: the model name and the VIN.
- Technician signature line added, never a customer's.
- «سجل الصيانة» no longer prints ten rows of «مفيش سجل». The reasoning: the intervals are the workshop's schedule, not a record of work, and a schedule of nothing is a table of nothing on a sheet whose rule is that only what happened prints. When nothing is recorded the sheet says it once, in a sentence, and keeps the table for when there is something in it.

## 1.6.254-1.6.260 - the repair sheet and the emissions sheet proved, and the last screens that still print the page

- Repair sheet (ورقة قبل وبعد الإصلاح), built 1.6.255 to 1.6.259, proved as one A4 page. It carried no signature line at all; it now prints the technician's. Three numeral faults went with it: the odometer printed «101100 km» (now «١٠١٬١٠٠ كم»), the readiness line printed «1/4 جاهز» (now «١/٤ جاهز»), and a dropped reading printed a Latin hyphen in the change column (now the true minus «−٢٠٫٠»).
- The empty rule on that sheet, twice: the code rows «اختفت / لسه مخزّن / جديد» left a blank cell when there was nothing to list, and now each says «مفيش»; and a snapshot pair with no live readings printed the heading «القراءات» over an instruction line meant for the screen. On paper the readings section, and the readiness section when neither snapshot was read, are now absent rather than empty. Proved with the empty pair: no blank sections, no dashes, «مفيش أكواد قبل ولا بعد».
- Emissions sheet (تقرير جاهزية الانبعاثات), 1.6.260: it printed two signature lines, technician and customer. A customer line on a shop's readiness printout is an empty field nobody signs at the counter, so it prints the technician's only. The report date now uses the paper form («١٠ ديسمبر ٢٠٢٦، الساعة ٣:٠٩ م») like every other sheet.
- Readings units print beside the values (°C, rpm, %), with كم، كم/س، لتر/س in Arabic. Fault codes, the VIN and part numbers stay Latin because they are identifiers.
