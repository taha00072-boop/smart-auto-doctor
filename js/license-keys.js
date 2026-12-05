/* Smart Auto Doctor: license keys and license settings.
   THIS IS THE FILE YOU EDIT for licensing. You do not need to touch any app code.
   It is loaded by index.html (the app), license.html (the license page) and tools (admin.html, keygen).

   HONEST SECURITY NOTE: everything in this file ships to every browser that opens the app.
   Anyone can read it. Do not put secrets here. It controls who sees which features,
   it does not stop a determined person. Real enforcement needs a server (see docs/supabase.sql). */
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

    /* 5. Optional "how to buy a key" line shown on license.html. Leave empty to hide it. */
    support: { text: '', url: '' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SAD.licenseKeys;
})(typeof window !== 'undefined' ? window : globalThis);
