# Smart Auto Doctor (SAD)

Offline-first bilingual (Arabic / English) car diagnostics PWA. Plain HTML + CSS + JS. No npm, no build step, no CDN, no network calls at runtime.

Read this first, honestly: in a browser, real OBD2 access is limited (see Limitations). Demo mode (simulated car) works everywhere. Everything simulated is labelled SIMULATED. The rule engine is rules, not AI.

## 1. Run locally

Service workers need http(s) or localhost, so do not just double-click index.html (the app still opens from file:// but without offline caching).

    cd smart-auto-doctor
    python3 -m http.server 8080      # or: npx serve .  (any static server)
    # open http://localhost:8080

Phone on the same Wi-Fi: open http://YOUR-PC-IP:8080. Web Bluetooth needs HTTPS or localhost, so for a real adapter use the GitHub Pages deploy below.

Quick preview without hosting: open `dist/single-file.html` directly (double-click, or from a phone file manager/browser). Demo mode, analysis, live data, car view, records, reports and the license page work. It has no offline cache, no install, and real BLE/Serial need a hosted HTTPS page.

## 2. Free deploy on GitHub Pages (from your own repo)

1. Create a repo, e.g. `smart-auto-doctor`. Upload the contents of this folder (index.html must be at the repo root, not inside a subfolder).
2. Repo Settings > Pages > Source: "Deploy from a branch", Branch: `main`, folder `/ (root)`. Save.
3. After a minute the app is at `https://YOUR-USER.github.io/smart-auto-doctor/`. HTTPS is automatic, which Web Bluetooth and install need.
4. All paths are relative, so the subfolder URL works.
5. Updating: the service worker is cache-first. After changing any file, bump `VERSION` in `sw.js` (e.g. `sad-v1.0.1`) so users get the new files. Add any new file to the `ASSETS` list.
6. Do not publish `admin.html` / `tools/` to customers if you use the license issuer (see section 6). Delete `admin.html` from the repo and from `ASSETS` in sw.js.

### Deploy on Vercel (no build step)

1. vercel.com > Add New > Project > Import Git Repository > pick `smart-auto-doctor` (authorize GitHub if asked).
2. Framework Preset: **Other**. Root Directory: `./` (leave default). Build Command: leave EMPTY (toggle Override on, empty). Output Directory: leave EMPTY (toggle Override on, empty; the repo root is served). Install Command: empty. Environment Variables: none.
3. Click Deploy. The final URL (`https://smart-auto-doctor-xxxx.vercel.app`) shows on the success screen and under Project > Domains.
4. `vercel.json` only sets headers (sw.js and the HTML are never cached for long, the manifest gets the right content type). All paths are relative, so the same files work on GitHub Pages (`/smart-auto-doctor/`) and on Vercel (`/`).
5. Pages: app = `/` or `/index.html`, license page = `/license.html`.

## 3. Install as an app (PWA)

Icons: `icons/*.png` are binary files. If you rebuilt the folder from the text bundle and they are missing, open `tools/make-icons.html` in a browser, click the button, and put the three downloaded PNGs into `icons/`.

- Android (Chrome): open the site > menu (three dots) > "Install app" / "Add to Home screen".
- iOS (Safari only): open the site > Share button > "Add to Home Screen". iOS has no Web Bluetooth and no Web Serial, so only Demo mode works on iPhone/iPad.
- Desktop Chrome/Edge: install icon in the address bar.
- After the first load the app opens with no internet (the service worker caches every file).

## 4. Connect a real adapter

Supported by the code: ELM327-compatible adapters over Bluetooth Low Energy (BLE) and over USB/serial (Web Serial). Classic Bluetooth (SPP) adapters, the cheap ones most people have, cannot be used from a browser.

| Browser | Demo | Web Bluetooth (BLE) | Web Serial |
|---|---|---|---|
| Chrome / Edge on Android | yes | yes (HTTPS) | no |
| Chrome / Edge on Windows, macOS, Linux, ChromeOS | yes | yes | yes |
| Safari / any browser on iOS | yes | no | no |
| Firefox | yes | no | no |

Steps: buy a BLE ELM327 adapter (e.g. Vgate iCar Pro BLE, OBDLink CX, Veepeak OBDCheck BLE+). Plug into the OBD port, ignition ON. Open the app on Chrome Android > Connect > Bluetooth. Pick the adapter. The Connect screen shows what your browser supports before you try. Real adapters need an activated license (Demo is free).

The app lists all nearby BLE devices and looks for a serial-over-BLE service (the known list is `SERVICES` in `js/transports/ble.js`; add yours there if your adapter uses another). If none is found it says so (likely a classic Bluetooth adapter).

## 5. Safety model

- Read-only by default: modes 01, 02, 03, 07, 09, 0A and clear/readiness reads only.
- Anything that writes (clear codes, actuator tests) needs the write switch (About/Settings screen), a confirmation dialog with two checkboxes, speed = 0 where the car reports speed, and warns about consequences (clearing codes erases freeze-frame and resets readiness monitors).
- Every connect, read, write and confirmation is stored in the audit log (Audit screen: time, vehicle, action, old/new value, transport). 
- ECU programming, coding, key learning and security-access functions are not implemented, on purpose.
- Bidirectional tests work in Demo mode only. Not validated on a real car.

## 6. Licensing (not secure, read this)

**Where things are:** `js/license-keys.js` is the one file you edit for licensing: checksum salt, hand-written fixed keys, revoked keys, what each tier gets, and an optional "how to buy" line. `js/config.js` is only for Supabase settings. `js/license-core.js` and `js/license.js` are logic, you should not need to edit them.

**License page:** `license.html` (GitHub Pages: `https://USER.github.io/smart-auto-doctor/license.html`, Vercel: `https://YOUR-APP.vercel.app/license.html`) is a separate page. Enter a key, it verifies, saves the activation in the same browser storage as the app, shows tier and expiry, and links back to the app. It works offline once the app was opened once online. The in-app License screen still works and links to this page.

Key format: `SAD-XXXX-XXXX-XXXX`. Tier (B/P/A) and expiry are encoded inside the key and the last characters are a checksum. See `js/license-core.js`.

- Client-side verification only (`js/license.js`) works offline. It is NOT tamper-proof: the code is public, anyone can read the algorithm and generate keys or edit localStorage. It stops casual sharing only.
- Generate keys: `node tools/keygen.mjs P 12 10` (tier B/P/A, months valid or 0 for never, count) or open `admin.html` locally (not on the public site). Both are testing tools, with the same public algorithm.
- Better: server verification with Supabase (free tier).
  1. Create a Supabase project. In the SQL editor run `docs/supabase.sql` (creates `licenses` table with row-level security and a `verify_license(key, device)` function that binds a key to the first device).
  2. Put your project URL and anon key in `js/config.js` (`supabase: { url, anonKey }`, the public anon key only, never the service key). Leave empty to stay offline-only.
  3. Insert issued keys with the SQL from `admin.html` (Download SQL insert) or by hand. Revoke with `update licenses set revoked = true where key = '...'`.
  4. The app then asks the function when online and caches the answer. The anon key is public by design; the table itself is not readable by anon.
- Even with Supabase, a determined user can patch the JavaScript. For real protection you need a server that holds the logic, not a static site.

## 7. Compatibility data

`js/data/cars.js`: Egyptian-market cars, BYD first (see the list in the app: 65 entries in total), each with a status: `tested`, `documented`, `unverified`. As shipped, nothing is `tested`: the data is general knowledge (SAE J1979 / EOBD coverage), not verified on real cars. Use the Compat screen to record your own result per function. EV-specific data (battery state of health, cell voltages) is proprietary on BYD and not implemented; only the generic OBD2 PIDs and the SIMULATED EV demo exist.

## 8. Folder structure

    index.html          app shell
    license.html        standalone license/activation page
    vercel.json         Vercel headers (no build step)
    manifest.json       PWA manifest
    sw.js               service worker (cache-first, precache list)
    admin.html          testing key issuer (do not deploy publicly)
    css/app.css         UI (gold on dark, RTL-aware logical properties)
    css/print.css       print stylesheet for PDF reports
    icons/              180 (Apple), 192, 512, maskable 512 PNG
    js/core.js          helpers, storage, language switch
    js/i18n.js          shared strings
    js/config.js        Supabase settings only
    js/license-keys.js  YOUR license settings: salt, fixed keys, revoked keys, tier rules
    js/license-page.js  logic of license.html
    js/data/pids.js     PID definitions and formulas
    js/data/dtc.js      DTC database (codes, system, severity, causes, tests)
    js/data/cars.js     Egyptian-market compat data
    js/license-core.js  key format, checksum (also used by Node)
    js/license.js       activation, tiers, optional Supabase check
    js/transports/      elm.js (protocol), sim.js (demo), ble.js, serial.js, session.js
    js/engine.js        rule-based analysis engine (not AI)
    js/ui-kit.js        gauges, charts, SVG helpers
    js/app-core.js      app state, connect flow, routing, recording
    js/views1.js        home, connect, diagnose, analysis, live
    js/views2.js        car schematic, records, reports, fuel, compat, license, audit, about
    dist/single-file.html  one-file preview build (no offline cache, no install). Rebuild: python3 tools/build-single.py
    tools/build-single.py  builds dist/single-file.html
    tools/build-flat.py    builds the flat folder (no subfolders) for phone uploads: python3 tools/build-flat.py
    tools/keygen.mjs    key generator (Node)
    tools/make-icons.html  offline page that redraws the 3 PNG icons (open it, click the button, move the downloads into icons/)
    docs/supabase.sql   Supabase table + function

## 9. Features at a glance

Bilingual toggle with RTL and saved choice. Connect module (Demo, Web Bluetooth, Web Serial, capability detection). Diagnostics with confirmed codes (green tag) kept visually apart from probable diagnoses (dashed tag with confidence level), before/after comparison. Live PIDs with gauges, charts, recording and comparison. Rule-based analysis labelled "not AI". Interactive SVG car schematic (rotate, fault markers per system). Vehicle records with print-to-PDF reports. Fuel economy (MAF or fuel-rate PID, trip recorder, fill-up log). Licensing page. PWA. 68-code DTC database.

## 10. Limitations (honest)

- Browsers cannot do classic Bluetooth, so the common cheap ELM327 Bluetooth adapters do not work. You need BLE or USB. iOS cannot connect at all.
- Cheap ELM327 clones (v2.1 fakes) often lie about their version, drop frames, and support few protocols. Expect failures on some cars.
- The ELM327 parser was tested against a built-in emulator and the simulated car only. Nothing here has been tested on a real vehicle.
- Compat data is unverified general knowledge, see section 7.
- BYD EV battery and system data use proprietary protocols and are not implemented.
- Licensing is not tamper-proof.
- Bidirectional tests are Demo-only. No ECU programming or coding.
- The DTC database has 68 common codes with generic descriptions. Manufacturer-specific codes (P1xxx etc.) mostly show as unknown.
- The analysis engine is a set of fixed rules. It gives ranked hypotheses, not a diagnosis.
- Data lives in the browser (localStorage). Clearing site data deletes records. Use Export backup in the About screen.

## 11. Uploading from a phone (flat build)

GitHub's phone uploader cannot upload folders. `smart-auto-doctor-flat/` has the same app with every file at one level (names like `data-dtc.js`, `transport-ble.js`, `icon-192.png`). Upload all its files in one go (Add file > Upload files > select all > Commit). Files with the same name are replaced. Do not mix flat and nested files in one repo. The flat build is generated from the nested source with `python3 tools/build-flat.py`.
