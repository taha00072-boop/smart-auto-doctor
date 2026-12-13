# Push keys

The sender needs one keypair. The public half is public by design - it is handed to the browser when a
phone subscribes - and it lives here so it can never be lost. The private half is not in this repository
and must never be: it goes into the Edge Function's secrets as `VAPID_PRIVATE_KEY`, together with
`VAPID_PUBLIC_KEY` (the same string below), `VAPID_SUBJECT` (a mailto: address) and `PUSH_ADMIN_TOKEN`
(a long random string the caller must send).

## The keypair in use

Public key (`js/config.js` -> `config.push.vapidPublicKey`, and `VAPID_PUBLIC_KEY` in the function):

    BMs8qIh6bhtZhZ6wHge_xx5o334MegOn8GgIpjWolSfFyBdAqXl6sypNS6A9SyQAslaOVUZ5gB6y0hY1PVOzfOk

Private key: generated with this public half and stored in the owner's vault, not in the repo. If it is
ever lost, generate a new pair and re-run everything below: every existing subscription is tied to the
old public key and must be renewed.

## Turning it on, in order

1. Run `supabase/push-001.sql` against the project (independent of the licence migrations).
2. Deploy `supabase/functions/send-push` with the four secrets above.
3. Put the public key in `js/config.js`, bump the build, publish, and run `npm run release:live`.
4. On a phone, the card on the activation screen offers the button; the app only says "on" once the
   server has stored that device's subscription.
