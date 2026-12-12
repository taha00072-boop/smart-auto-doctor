# Notifications that reach the phone, and the ones it cannot

Read before building. This is what exists in the repository today, what each route can actually
deliver, and the decision that is the owner's, not ours.

## The rule

A notification is a promise the phone can keep. Where the app cannot deliver one, it says so on the
screen and falls back to something it can, rather than quietly not notifying. A notification that is
silently dropped is worse than a button that says "this phone cannot do it".

## What exists

`push-web` branch, commit 580890f, not merged, not deployed:

- `js/push.js` - Web Push registration card. Off unless `js/config.js` carries `push.vapidPublicKey`,
  so the file on its own changes nothing. Permission is asked from the tap only, never on page load.
  The card states its own limits: works only where the browser or home-screen app supports it, iPhone
  only when the app was added to the Home Screen.
- `sw.js` - `push` and `notificationclick` handlers. A push with no usable title and body shows
  nothing rather than a blank notification.
- `supabase/push-001.sql` - subscription storage, and `push_key_is_stopped`, which reads the real
  licence tables (status, expiry, blocked device).
- `supabase/functions/send-push/index.ts` - the sender. NOT DEPLOYED. Needs `VAPID_*`,
  `PUSH_ADMIN_TOKEN`, and takes an audience of all / activated / unactivated, with a dry run.
- `supabase/PUSH-DEPLOY.md` - the steps.

## The limit that decides the route

Android WebView has no Push API. Web Push therefore reaches browser and home-screen users and never
reaches anyone using the APK - which is the customer the owner actually has. Nothing on the web side
fixes that; the APK needs its own transport.

The app has no accounts and only calls the licence endpoint. So anything that reaches the user rides
on one of two things that already exist:

1. the licence check (boot, foreground, online, every 5 minutes while open) - this is where the in-app
   notice already lands, riding `p_seen_notice` on `check_license`;
2. the device's own scheduler, which works with no network at all.

## The two routes, and what each can promise

- **FCM in the APK.** Reaches APK users with the app closed. Needs Firebase, a google-services.json in
  the build, a new APK, and a server sender. It also needs the owner to accept that Google sees the
  message metadata.
- **Local notifications from the device scheduler.** No server, no network, no cost. It cannot be sent
  from a workshop panel; it can only say what the app itself knows in advance (a service due, a
  reminder to finish an activation, a "there is a newer version" note once the app has seen one).
  This is the fallback that can be promised honestly on every phone, including the APK.

A mixed route is possible and is what the honest screen would describe: web push where the browser
supports it, local notifications in the APK, and the in-app notice panel everywhere.

## The decision that is his

Which of the two he wants for "there is an update" and for "you downloaded and never activated", and
whether he accepts Firebase. He parked the subject on 9 Dec («اجل مؤقت»), so nothing here is agreed
until he reopens it. The terms & conditions he mentioned are not the OS permission: push only reaches
someone who granted it on that device, and no wording in the app can grant it for them.

## What must be true before any of this ships

- The APK on the download page must be the current build. It is: 1.6.330, `scripts/release-apk.mjs`
  points the page at it.
- A test in both directions: a device that granted permission receives a notice, a device that did not
  (or cannot) is told so on screen and gets the fallback instead. A route that only proves the
  delivered case is unproven, as with every guard in this repo.
