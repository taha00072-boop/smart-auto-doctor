/* The browser BLE path, exercised against a fake radio instead of a real adapter.
   What this proves: a cancelled picker is a cancel and calls requestDevice once, an unavailable
   radio is named as that, and an adapter that notifies on one service and accepts writes on another
   still connects. Run: node tests/ble.mjs */
import fs from 'node:fs';

const src = fs.readFileSync('js/transports/ble.js', 'utf8');
let fails = 0;
const ok = (cond, name, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + (extra || ''))); if (!cond) fails++; };

function env(bt) {
  const w = {}; w.dispatchEvent = () => {};
  const nav = { bluetooth: bt };
  const CE = class { constructor(t) { this.type = t; } };
  global.window = w;
  new Function('window', 'navigator', 'CustomEvent', src)(w, nav, CE);
  return w.SAD.BleTransport;
}

const char = (props) => ({ properties: props, startNotifications: async () => {}, addEventListener: () => {}, writeValue: async () => {}, writeValueWithoutResponse: async () => {} });
const svc = (uuid, chars) => ({ uuid, getCharacteristics: async () => chars });
const device = (services) => ({ name: 'ARC-103', id: 'dev-1', addEventListener: () => {}, gatt: { connect: async () => ({ getPrimaryServices: async () => services }) } });

/* 1. the radio is off: asked, not guessed */
{
  const T = env({ getAvailability: async () => false, requestDevice: async () => { throw new Error('should not be called'); } });
  const t = new T(); let err = null;
  try { await t.open(); } catch (e) { err = e; }
  ok(err && err.code === 'bt_off', 'radio off is named bt_off', err && (err.code || err.message));
  ok(err && err.noRetry === true, 'radio off is not retried');
}

/* 2. RX on one service, TX on another */
{
  const T = env({ getAvailability: async () => true, requestDevice: async () => device([svc('0000ffe0-0000-1000-8000-00805f9b34fb', [char({ notify: true })]), svc('0000fff0-0000-1000-8000-00805f9b34fb', [char({ write: true })])]) });
  const t = new T(); let err = null;
  try { await t.open(); } catch (e) { err = e; }
  ok(!err, 'split services connect', err && err.message);
  ok(t.rx && t.tx, 'RX and TX both found');
  ok(/ffe0/.test(String(t.service)) && /fff0/.test(String(t.service)), 'both services recorded: ' + t.service);
}

/* 3. a service carrying both ends is preferred over two separate ones */
{
  const T = env({ getAvailability: async () => true, requestDevice: async () => device([svc('0000ffe0-0000-1000-8000-00805f9b34fb', [char({ notify: true })]), svc('000018f0-0000-1000-8000-00805f9b34fb', [char({ notify: true }), char({ write: true })])]) });
  const t = new T(); await t.open();
  ok(t.service === '000018f0-0000-1000-8000-00805f9b34fb', 'the service with both ends wins: ' + t.service);
}

/* 4. cancel: a cancel, once, and the next press works */
{
  let calls = 0;
  const bt = { getAvailability: async () => true, requestDevice: async () => { calls++; const e = new Error('User cancelled the requestDevice() chooser.'); e.name = 'NotFoundError'; throw e; } };
  const T = env(bt); const t = new T(); let err = null;
  try { await t.open(); } catch (e) { err = e; }
  ok(err && err.cancelled === true, 'cancel is flagged as cancelled', err && err.message);
  ok(calls === 1, 'requestDevice called exactly once', 'calls=' + calls);
  /* the next tap: a real device this time */
  const T2 = env({ getAvailability: async () => true, requestDevice: async () => { calls++; return device([svc('0000fff0-0000-1000-8000-00805f9b34fb', [char({ notify: true }), char({ write: true })])]); } });
  const t2 = new T2(); let err2 = null;
  try { await t2.open(); } catch (e) { err2 = e; }
  ok(!err2 && calls === 2, 'a second press connects', err2 && err2.message);
}

console.log(fails ? fails + ' failed' : 'all BLE cases passed');
process.exit(fails ? 1 : 0);
