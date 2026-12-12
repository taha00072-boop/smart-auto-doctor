/* Web Bluetooth byte transport for BLE ELM327 adapters (e.g. Vgate iCar Pro BLE, Veepeak/OBDLink BLE types).
   Works in Chrome / Edge on Android, Windows, macOS, Linux and ChromeOS over HTTPS or localhost.
   Not available in Safari / iOS browsers or Firefox. Classic-Bluetooth (SPP) ELM327 adapters are NOT visible to Web Bluetooth. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  /* What the browser must be allowed to show us after the picker closes. A device picked with
     acceptAllDevices is reachable only through the services named here, so this list is the whole
     difference between "connected" and "no service the app can talk over". One entry each. */
  const SERVICES = [
    '0000fff0-0000-1000-8000-00805f9b34fb',
    '0000ffe0-0000-1000-8000-00805f9b34fb',
    '000018f0-0000-1000-8000-00805f9b34fb',
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f'
  ];
  /* The picker is the one step that cannot be repeated for him: a second requestDevice() needs a
     fresh press, and Chrome refuses it after an await. So a cancel is a cancel, and an unavailable
     radio is named as that instead of being reported as a missed click. */
  /* the radio itself: asked, never guessed. Where the browser cannot answer, the answer is
     "unknown" and the wording stays what it was rather than naming a cause we did not check. */
  const radioOn = async () => {
    try { return navigator.bluetooth && navigator.bluetooth.getAvailability ? await navigator.bluetooth.getAvailability() : null; }
    catch (e) { return null; }
  };
  const pickerError = async (e) => {
    const m = String((e && (e.message || e.name)) || '') + ' ' + String((e && e.name) || '');
    if (/cancel/i.test(m)) { const c = new Error('cancelled'); c.cancelled = true; return c; }
    /* after the failure, ask the radio again: "no device" and "no radio" throw the same error, and
       only the radio can tell them apart */
    if (await radioOn() === false) { const off = new Error('bt_off ' + m); off.code = 'bt_off'; off.noRetry = true; return off; }
    if (/adapter not available|bluetooth adapter/i.test(m)) { const off = new Error('bt_off ' + m); off.code = 'bt_off'; off.noRetry = true; return off; }
    if (/user gesture|NotAllowedError/i.test(m)) { const g = new Error('gesture ' + m); g.code = 'gesture'; g.noRetry = true; return g; }
    return e;
  };
  class BleTransport {
    constructor() { this.label = 'Bluetooth LE'; this.onData = null; this.dev = null; this.tx = null; this.rx = null; this.dec = new TextDecoder(); }
    async open() {
      if (!navigator.bluetooth) throw new Error('Web Bluetooth is not available in this browser.');
      if (await radioOn() === false) { const off = new Error('bt_off adapter not available'); off.code = 'bt_off'; off.noRetry = true; throw off; }
      try {
        this.dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVICES });
      } catch (e) { throw await pickerError(e); }
      this.label = 'Bluetooth LE: ' + (this.dev.name || this.dev.id);
      this.name = this.dev.name || ''; this.addr = this.dev.id || '';
      const server = await this.dev.gatt.connect();
      /* Every service is inspected, not just the first: an adapter that keeps its serial
         service second would otherwise be reported as the wrong kind of adapter. */
      const services = await server.getPrimaryServices();
      const seen = [];
      const found = [];
      for (const s of services) {
        const chars = await s.getCharacteristics();
        const n = chars.find((c) => c.properties.notify || c.properties.indicate);
        const w = chars.find((c) => c.properties.write || c.properties.writeWithoutResponse);
        seen.push(s.uuid + (n ? ' [notify]' : '') + (w ? ' [write]' : ''));
        found.push({ uuid: s.uuid, n: n, w: w });
      }
      /* one service that carries both ends is the usual shape; an adapter that notifies on one
         service and accepts writes on another is still an adapter the app can talk over */
      const both = found.find((f) => f.n && f.w);
      const anyN = found.find((f) => f.n);
      const anyW = found.find((f) => f.w);
      const notify = both ? both.n : anyN && anyN.n;
      const write = both ? both.w : anyW && anyW.w;
      if (both) this.service = both.uuid;
      else if (notify && write) this.service = anyN.uuid + ' / ' + anyW.uuid;
      if (!notify || !write) {
        const err = new Error('Connected, but this adapter has no service the app can talk over. Services seen: ' + (seen.join(' | ') || 'none'));
        err.code = 'no_serial_service';
        err.services = seen;
        throw err;
      }
      this.rx = notify; this.tx = write;
      await notify.startNotifications();
      notify.addEventListener('characteristicvaluechanged', (e) => { if (this.onData) this.onData(this.dec.decode(e.target.value)); });
      this.dev.addEventListener('gattserverdisconnected', () => window.dispatchEvent(new CustomEvent('sad:transport-lost')));
    }
    async write(str) {
      const bytes = new TextEncoder().encode(str);
      for (let i = 0; i < bytes.length; i += 20) {
        const chunk = bytes.slice(i, i + 20);
        if (this.tx.properties.writeWithoutResponse) await this.tx.writeValueWithoutResponse(chunk); else await this.tx.writeValue(chunk);
      }
    }
    async close() { try { if (this.dev && this.dev.gatt.connected) this.dev.gatt.disconnect(); } catch (e) { /* silent: disconnecting a device that may already be gone */ } }
  }
  SAD.BleTransport = BleTransport;
  if (SAD.ports) SAD.ports.register({
    id: 'ble', label: { en: 'Bluetooth LE', ar: 'بلوتوث LE' },
    make: () => new BleTransport(),
    available: () => { const c = SAD.capabilities(); return { ok: c.ble, why: c.why.ble || '' }; }
  });
})();
