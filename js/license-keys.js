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
          graceDays: how long an activation keeps working offline after its last successful server check.
          recheckHours: how often the app re-checks the server when online.
          allowLocalKeys: in server mode, are the old local (salt) keys still accepted?
            'localhost-only' (default, only for development on your own computer), 'never', or 'always' (not recommended). */
    /* The window exists for one case: a workshop that connects the adapter first thing in the morning
       and may not open the app on a normal network for days. A phone on the adapter's own Wi-Fi has no
       internet, so the check cannot run then; it runs at app start instead, and this is how long a good
       check covers. 30 days is the shipped number. A proposal to shorten it to 14 was made during the
       Wi-Fi work and is NOT applied here, because it takes working days away from a paying workshop and
       that is the owner's call, not a side effect of adding a transport. */
    server: { graceDays: 30, recheckHours: 24, allowLocalKeys: 'localhost-only' },

    /* 6. Optional "how to buy a key" line shown on license.html. Leave empty to hide it. */
    support: { text: '', url: '' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SAD.licenseKeys;
})(typeof window !== 'undefined' ? window : globalThis);
