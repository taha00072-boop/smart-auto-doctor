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
