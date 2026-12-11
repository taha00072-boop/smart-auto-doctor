# Google Play submission pack — Smart Auto Doctor

Every answer below is taken from the code in this repo, not from a template.
Line references are the source of truth; if the code changes, change this file.

## 1. Build that can be uploaded

- Branch `play-target36`: `compileSdkVersion` and `targetSdkVersion` = **36**,
  AGP 8.9.2, Gradle 8.11.1. Play requires API 36 for new apps and updates from
  31 Aug 2026 (`developer.android.com/google/play/requirements/target-sdk`).
- `bundleRelease` produces `app-release.aab` (3,804,913 bytes at 1.6.307).
- Store builds refuse the public CI key: set `REQUIRE_UPLOAD_KEY=1` and
  `KEYSTORE_FILE`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` (`android/app/build.gradle`).
  **The upload keystore does not exist yet.** It is the one thing that cannot be
  created for him: whoever uploads the first bundle owns that key for every
  future update.

## 2. Data safety form

Does the app collect or share user data? **Yes — collects, does not share.**

| Play data type | Collected | Shared | Required | Purpose |
|---|---|---|---|---|
| Device or other IDs | Yes | No | Yes (activation needs it) | App functionality, Fraud prevention |
| App activity → App interactions | Yes | No | Yes | Analytics, App functionality |

Everything else: **No** — no personal info, no location, no financial info, no
health, no messages, no photos or files, no contacts, no calendar, no web
browsing history, no in-app search history, no installed apps, no audio.

What is actually sent (`js/track.js`, `js/license-client.js`):
- the licence key and a device id — the id comes from Android's `ANDROID_ID`,
  hashed on the phone before it leaves, and it survives clearing the app data;
- events: app opened, screen name, named action, feature counter, error name,
  app version, platform, session id. Fixed names and numbers only.

Crash logs: **No.** There is no crash reporter and no stack trace. An error is
one fixed name plus the kind of connection (`TR.error`).

Encrypted in transit: **Yes** (HTTPS to the licence server). No analytics SDK,
no ads SDK, no third-party tracker.
Deletion request: **Yes** — contact route in the privacy policy; local data can
be deleted in the app (Settings → delete all data).

## 3. Content rating questionnaire (IARC)

- Category: **Utility, productivity, communication or other**
- Violence, blood, sexuality, nudity, profanity, drugs, alcohol, tobacco,
  gambling: **none**
- User-generated content, chat, sharing between users: **none**
- Shares location: **no**. Shares personal information: **no**
- Digital purchases inside the app: **no**. Ads: **no**
- Unrestricted web access: **no** — the "search the web" button opens the
  phone's own browser (`target="_blank"`), the app has no built-in browser.
- Expected outcome: suitable for all ages. IARC decides, this is only the input.

## 4. Store listing

Assets already on this branch: `store/play-icon-512.png` (512×512),
`store/feature-graphic-1024x500.png` (1024×500), four screenshots 1080×2160 in
`store/screenshots/`. Text: `store/listing-ar.md`.
Privacy policy URL: https://smart-auto-doctor.vercel.app/privacy.html

## 5. Policy checks

- Target API 36: done on this branch.
- 64-bit: the app ships no native libraries, so nothing to split.
- Permissions in the manifest: BLUETOOTH and BLUETOOTH_ADMIN (maxSdk 30),
  BLUETOOTH_CONNECT, BLUETOOTH_SCAN (`neverForLocation`, so no location
  declaration), INTERNET, RECORD_AUDIO, MODIFY_AUDIO_SETTINGS. No SMS, no call
  log, no all-files access, no accessibility service, no foreground service.
- Data safety and the privacy page say the same thing (both updated in 1.6.307).

## 6. Open risks and what needs him

1. **Upload key** — must be created and kept by him (see §1).
2. **A test activation code for the reviewer** — without one the reviewer lands
   on the activation screen and sees nothing.
3. **Payments policy** — the app unlocks with a code bought outside Play. Play's
   payments policy expects Play Billing for digital features sold to users, and
   a licence code that unlocks the app can be read that way. This is a decision,
   not a bug: submit as is, or change what the Play build sells.
4. **Account** — which Google account publishes it, and whether that account has
   already passed the closed-testing requirement (personal accounts created
   after 13 Nov 2023 need 12 testers opted in for 14 days).
