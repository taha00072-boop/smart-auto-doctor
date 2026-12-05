// Usage: node tools/keygen.mjs [tier B|P|A] [months, 0=never] [count]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../js/license-keys.js'); // sets the salt before the core loads
const core = require('../js/license-core.js');
const [tier = 'B', months = '12', count = '5'] = process.argv.slice(2);
for (let i = 0; i < +count; i++) console.log(core.generate(tier, +months));
