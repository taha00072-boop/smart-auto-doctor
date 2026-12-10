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

**Status: written on a branch, not built, not merged, not on the live web build.**

Branch `feat/one-tap-pdf`, cut from `main` at 1.6.298. Nothing on `main` changed for this, no APK was
produced, and the live build is untouched.

Done:
- `android/app/src/main/java/com/smartautodoctor/app/PdfSharePlugin.java`: a Capacitor plugin that
  draws the page the WebView is showing, page by page, into a `PdfDocument` (A4, 595 x 842 points),
  writes it to the app cache and opens the share sheet with the file through the FileProvider the
  app already had.
- Registered in `MainActivity`.
- `js/pdfshare.js`: `SAD.pdfShare.available()` and `send()`. Off the native shell it reports
  `{ ok: false, why: 'web' }` and nothing else happens.
- `تقرير الورشة`: a second primary button «ابعت PDF على واتساب» that only exists when the native
  plugin is really there. It puts the sheet on screen at its print width, waits, calls the plugin,
  then puts the screen back. Checked on the branch's web build: `available: false`, no button, the
  print button unchanged, no errors.

Not done, and not possible without a device and a build:
- Never compiled. There is no Android SDK in the environment this was written in, so the Java has
  not been through a compiler and may not build as written.
- Never run on a phone. Unverified: whether the temporary resize of the WebView to the sheet's full
  height lands before the draw on a long sheet; whether the drawn page lands on the same A4 grid as
  the printer; whether WhatsApp accepts the file from the share sheet.
- The PDF holds pixels, not text: it looks like the printout, but the Arabic in it is not selectable
  or searchable. The browser's own PDF keeps real text. That is a decision for the owner, because a
  customer receiving the sheet cannot select anything in it.

Remaining steps: build a debug APK from this branch, send one تقرير الورشة through the button,
compare that PDF with the browser's PDF page by page, then decide whether to merge and ship.
