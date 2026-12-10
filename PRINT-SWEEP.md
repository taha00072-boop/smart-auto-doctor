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
