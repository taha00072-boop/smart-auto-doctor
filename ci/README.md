# Android build

`android-workflow.yml` is the GitHub Actions workflow that builds the installed-app APK.

It lives here, not in `.github/workflows/`, because the token this repository is pushed with
has no `workflow` scope: GitHub refuses any push that creates or edits a workflow file.

To turn it on, either:

1. In the GitHub web UI: **Add file → Create new file**, name it `.github/workflows/android.yml`,
   and paste the contents of `ci/android-workflow.yml`. Commit. The next push (or the
   *Run workflow* button) builds the APK and attaches it as an artifact named
   `smart-auto-doctor-apk`.

2. Or push it from a machine whose token has the `workflow` scope:
   `git mv ci/android-workflow.yml .github/workflows/android.yml && git commit && git push`

Nothing else in the repository needs to change for the build to run.

## What the build does

- `npm ci`, then `npm run web:sync` copies the web app into `www/` (models/ and vendor/ are
  excluded: they are the local voice models and the transformers runtime, 138 MB together).
- `npx cap sync android` puts those assets inside the Android project.
- `./gradlew assembleRelease` builds and signs the APK.

## Signing

The build signs with `android/app/ci-signing.jks` unless the environment provides
`KEYSTORE_FILE`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD`. The CI key is committed on
purpose: it cannot be lost, so updates always install over the previous build. It is public, so
anyone could sign a build with it. That is acceptable for handing an APK to one person and not
acceptable for a store, which is why the real release key stays out of the repository and is
supplied through the environment when the time comes.

## State as of 2026-12-08

- The workflow has **never run on GitHub**: the file cannot be pushed to `.github/workflows/` by
  the token this repository is pushed with (no `workflow` scope). It has to be copied there by
  someone with the right token or through the GitHub web UI.
- The Android shell **was** built once on a development machine: JDK 17 + Android SDK 34,
  `./gradlew assembleRelease` finished successfully and produced an APK of 3,749,870 bytes.
- **That APK was never installed on a phone.** A green build is not evidence that the app runs.
  Treat the shell as unproven until someone installs it and connects a real adapter.
- No release signing key exists. The only key in the repository is `android/app/ci-signing.jks`,
  which is public on purpose and is not suitable for a store.
- Excluded from the APK on purpose: `models/` and `vendor/` (local voice models and the
  transformers runtime, 138 MB). Anything that needs them will not work in the shell yet.

## After every release: read the live site

`npm run release:live` (`scripts/verify-live.mjs`) fetches the live site and compares it with
`js/config.js` in the tree you just pushed: the app's own build string, the cache version in `sw.js`,
the APK the download page offers, and that the APK is really there at the size on disk. It exits
non-zero on any disagreement.

Run it after the push, once Vercel has finished. It exists because both failures have already
happened: a page that reported success while serving an older APK, and a web on 1.6.170 against a
page on 1.6.89. The script's own output is not the proof; the live page is.
