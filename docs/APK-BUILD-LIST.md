# Reasons to build the Android APK

Each line is a capability the web build cannot give, with what it buys. Nothing here is approved;
this file only keeps the reasons so they are not lost.

## One-tap real PDF, then the share sheet

**What it buys:** the workshop taps one button on a sheet, the app writes a real PDF file and opens
the phone's share sheet with it, so it reaches the customer's WhatsApp as a PDF.

**Why the web build cannot do it:** a web page has no PDF engine. The only thing on the phone that
turns the sheet into a PDF is the browser's print engine, and the only way a page can drive it is
the print dialog. Building a PDF generator into the app would mean a second layout engine that
shapes the Arabic itself, so the file would stop being the sheet the printer produces. Measured on
1.6.296: no PDF library and no Arabic shaping library in the app, and `window.printToPDF` does not
exist in a page.

**What it looks like when built:** inside the Capacitor shell, print the paperized sheet through the
WebView to a PDF file, then hand that file to the share sheet. The rendering is the same WebView, so
the Arabic, the band, the frame and the column rules are the ones already accepted on paper.

**Status:** not started. Waiting on the owner's approval to build and ship an APK.

## ملف العربية — the car file (branch `feat/car-file`, not merged)

**What it is:** one car's own history, written as it happens: every scan, every workshop job and
every visit the owner logs, each line stamped with who wrote it (read from the car's computer,
written by a workshop, written by the owner). It is the thing that can compare a car against its
own past, and the owner decides who sees it. Nothing is uploaded and nothing is rated.

**What is built and works in the plain web build** (verified on this branch at 1.6.301, headless
browser, five seeded records from three scans, one workshop job and one visit):
- the append-only recorder, hooked on save, that turns a scan, a job and a visit into one entry
  each, keyed by VIN, else plate, else the vehicle record; a sealed entry resists a backup
  overwrite, and a demo-mode scan is never recorded
- the screen `#/carfile`: a timeline per car, oldest first, three source badges, a summary line
  counting how many times and by whom, and a «محتاج تفسير» box when a later reading is lower. That
  box lists the innocent explanations and never accuses and never claims proof
- every line says «مش متسجل» in words when a value was not recorded, never a zero and never a dash
- the hand-over copy: one tall picture drawn by the browser, Arabic shaped correctly, handed to the
  share sheet or downloaded; its footer says it is not a certificate and that nobody checked it
- printing goes through the app's own paper path, so the sheet comes out framed on A4 with the
  workshop line and «صفحة ن من م», not as a screenshot of the screen (proved headless: 2 pages)
- the odometer read from the car itself (mode 01, PID A6): asked once per full scan, the raw reply
  kept, a silent answer recorded as «asked, no answer», the value used only when plausible and never
  derived. A hidden «ردود العداد» view keeps every reply for us, and it is never in the copy

**Note for the owner, not done on this branch:** the model year prints in Latin digits («تويوتا
كورولا 2018») while the rest of the sheet is Arabic-Indic. It comes from one function,
`SAD.vehicleLabel` in js/core.js, used in 33 places across 22 files, so unifying it is one change with
app-wide reach (every screen and every printed sheet), plus a review of the 25 other places that
build the year themselves. It is his decision, not this branch's.

**What is left before it can be called done:**
1. A check on a real car with a real adapter: whether the car answers PID A6 at all, and whether
   the number it answers matches the dashboard. Not testable in a browser; nothing on this branch
   proves it.
2. The owner's decision to publish it. Until then it stays on the branch, out of the live build.
