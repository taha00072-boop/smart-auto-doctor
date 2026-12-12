/* Smart Auto Doctor: license keys and license settings.
   THIS IS THE FILE YOU EDIT for licensing. You do not need to touch any app code.
   It is loaded by index.html (the app), license.html (the license page) and tools (admin.html, keygen).

   NOTE: with Supabase configured (js/config.js), keys are created and checked on the SERVER (docs/supabase.sql).
   Then the salt and fixedKeys below are used for local development only. Everything in this file is public:
   never put secrets here. The tier rules (features, maxVehicles) only decide what the app shows. */
(function (root) {
  root.SAD = root.SAD || {};
  root.SAD.licenseKeys = {
    /* 1. Checksum salt. Keys made by admin.html / tools/keygen.mjs are only valid with the salt they were made with.
          If you change this, every key issued before becomes invalid. Change it BEFORE you sell keys, then never again. */
    salt: 'sad-demo-salt-change-me',

    /* 2. Fixed activation keys you type by hand (for friends, testers, a demo client).
          Format must look like SAD-XXXX-XXXX-XXXX (letters and digits). Use capital letters.
          expires: 'YYYY-MM-DD' or null for never. Example (remove the // to use it):
          'SAD-TEST-0000-PRO1': { tier: 'pro', expires: null }, */
    fixedKeys: {
    },

    /* 3. Revoked keys: any key listed here is refused, even if its checksum is correct.
          Example: 'SAD-PAUV-JYWH-TAPL', */
    revoked: [
    ],

    /* 4. What each tier gets. Tier names: demo (no key), basic, pro, advanced. */
    maxVehicles: { demo: 2, basic: 5, pro: 9999, advanced: 9999 },
    features: {
      realTransport: ['basic', 'pro', 'advanced'],   // real OBD adapters (Bluetooth / USB)
      bidir: ['pro', 'advanced'],                    // bidirectional tests
      unlimitedVehicles: ['pro', 'advanced'],
      cleanReport: ['basic', 'pro', 'advanced']      // reports without the demo watermark
    },

    /* 5. Server mode (used when js/config.js has a Supabase url + anonKey; see docs/supabase.sql).
          offlineDays: how long an activation keeps working with no server contact at all (a network cut).
          expiryDays: how long after the period ends the app keeps working before it stops (an unrenewed period).
          recheckHours: how often the app re-checks the server when online.
          allowLocalKeys: in server mode, are the old local (salt) keys still accepted?
            'localhost-only' (default, only for development on your own computer), 'never', or 'always' (not recommended). */
    /* Two windows, and they answer two different things. The owner's numbers, in his terms:
       offlineDays (15) is for a network cut beyond anyone's control - a workshop on the adapter's
       own Wi-Fi has no internet, so the check cannot run and this is how long a good check covers.
       expiryDays (3) is for a licence whose period has ended and that has not been renewed: it
       counts from the expiry date, not from the last check, so the two dates are never confused.
       The shorter one wins where both apply, and neither one ever delays a stop the app has already
       received from the server - that stops at once. */
    server: { offlineDays: 15, expiryDays: 3, recheckHours: 24, allowLocalKeys: 'localhost-only' },

    /* 6. Optional "how to buy a key" line shown on license.html. Leave empty to hide it. */
    support: { text: '', url: '' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SAD.licenseKeys;
})(typeof window !== 'undefined' ? window : globalThis);
