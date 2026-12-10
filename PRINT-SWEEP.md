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
