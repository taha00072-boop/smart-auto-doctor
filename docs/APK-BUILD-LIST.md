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
