## Sweep notes at 1.6.263 (10 Dec, 4:05pm): the twelve sheets and what each does when a field is empty

The twelve documents the app prints, all proved as real A4 pages by now. What each one does when the field behind a line is empty:

1. تقرير فحص العربية (scan report, `#/report`) — car rows with nothing behind them are not printed; the «التشخيص المحتمل» section does not print when the analysis produces no cause (it used to print a lone dash); the «قبل / بعد» line prints only the groups that carry codes; «ملخص البيانات الحية» and «إصلاحات حديثة» print only when there is data; the technician line is on it since 1.6.262. Being re-proved after that change.
2. الفاتورة — only recorded job items become lines, so a job with no items prints no lines rather than empty rows.
3. التسليم (handover) — a section with nothing behind it is dropped.
4. قايمة قبل التسليم — same rule as the handover.
5. تكلفة المشوار — refuses to build the sheet at all without two full tanks, so it never prints empty arithmetic.
6. لمبات الطابلوة — prints only the lamps the owner marked on his own photo, numbered in Arabic-Indic row order.
7. دفتر القطع — a part with no number prints no cell; a table with no rows is not printed.
8. قسيمة الراتب — zero lines are dropped (1.6.245). A month with nothing worked still prints a full month of a monthly wage; that one is the owner's to decide.
9. كارت العميل — refuses to print when nothing is recorded for the car, and each row prints only when it carries something. Both clocks now come from one reading of the clock (1.6.263).
10. تقرير العربية — a field with nothing behind it is not printed and a table with no rows is not printed; the sheet went from two pages to one on that rule.
11. تقرير جاهزية الانبعاثات — the print button stays disabled until the monitors are read; «ما خلصش» for a monitor that did not finish; the freeze-frame section prints only when the car stored values.
12. ورقة قبل وبعد الإصلاح — the code rows say «مفيش» instead of leaving a blank cell; the readings section, and the readiness section when neither snapshot was read, do not print at all.

### Not among the twelve, they print, and they are not proved

- تقرير الورشة (`#/workshoprep`, js/workshop.js) — prints «مفيش أكواد في آخر فحص» and «مفيش إصلاحات مسجلة» when empty, but a repair recorded with no description prints a dash, and an unset workshop name prints a dash in the header line. Still calls `window.print()` on the page instead of the print root.
- فحص قبل الشراء (`#/prebuy`, js/views5.js) — an empty odometer prints a dash, «Checks done» prints `done/total` in Latin digits, the date is not in the paper form, and every manual check prints as a tick or an empty box including the ones never looked at. Still `window.print()`.
- فحص صحة الكمبيوتر (`#/ecu`, js/views4.js) — there is no sheet element at all: `window.print()` prints the screen section, so no frame, no page number, no signature.

Also: js/reportid.js falls back to `window.print()` when both share and download fail. That prints the app screen, not the report document, so it is the one remaining print path with nothing behind it.
