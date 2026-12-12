/* Bluetooth Classic (SPP) and Bluetooth LE (GATT) transports for the installed Android app.
   In a browser this file does nothing at all: the site keeps using Web Bluetooth and Web Serial.
   Inside the Capacitor shell the native plugin opens an RFCOMM socket to the adapter, and this
   transport hands the bytes to the same ElmSession every other transport uses. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const cap = window.Capacitor;
  const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const plugin = isNative && cap.Plugins ? cap.Plugins.BluetoothSpp : null;
  const blePlugin = isNative && cap.Plugins ? cap.Plugins.BluetoothLe : null;

  class SppTransport {
    constructor() {
      this.label = 'Bluetooth Classic (SPP)';
      this.onData = null;
      this.handles = {};
    }
    async open() {
      if (!plugin) throw new Error('The native Bluetooth plugin is not available in this build.');
      const enabled = await plugin.isEnabled().catch(() => ({ enabled: false }));
      if (!enabled || !enabled.enabled) throw new Error('Bluetooth is switched off on the phone.');
      /* the adapter the owner picked in Settings wins; otherwise the automatic pick */
      const chosen = (SAD.db && SAD.db.settings && SAD.db.settings.sppAddress) || '';
      let dev = chosen ? { address: chosen, name: (SAD.db.settings.sppName || chosen) } : null;
      if (!dev) dev = await plugin.pickDevice();
      if (!dev || !dev.address) throw new Error('No paired classic adapter was chosen.');
      this.label = 'Bluetooth Classic: ' + (dev.name || dev.address);
      this.name = dev.name || ''; this.addr = dev.address || '';
      plugin.addListener('data', (e) => { if (this.onData) this.onData(e.data); });
      plugin.addListener('disconnected', () => window.dispatchEvent(new CustomEvent('sad:transport-lost')));
      await plugin.connect({ address: dev.address });
    }
    async write(str) { if (!plugin) throw new Error('The native Bluetooth plugin is not available in this build.'); await plugin.write({ data: str }); }
    async close() { try { if (plugin) await plugin.disconnect(); } catch (e) { /* silent: disconnecting a plugin that may already be disconnected */ } }
  }
  SAD.SppTransport = SppTransport;
  /* The Android WebView has no Web Bluetooth at all, so inside the app the BLE port is this
     native GATT link instead of the browser one. Same port id, same session, same screens. */
  class BleTransport {
    constructor() {
      this.label = 'Bluetooth LE (GATT)';
      this.onData = null;
    }
    async open() {
      if (!blePlugin) throw new Error('The native Bluetooth LE plugin is not available in this build.');
      const en = await blePlugin.isEnabled().catch(() => ({ enabled: false }));
      if (!en || !en.enabled) throw new Error('Bluetooth is switched off on the phone.');
      const dev = await blePlugin.pickDevice();
      if (!dev || !dev.address) throw new Error('No Bluetooth LE adapter was chosen.');
      this.label = 'Bluetooth LE: ' + (dev.name || dev.address);
      this.name = dev.name || ''; this.addr = dev.address || '';
      blePlugin.addListener('data', (e) => { if (this.onData) this.onData(e.data); });
      blePlugin.addListener('disconnected', () => window.dispatchEvent(new CustomEvent('sad:transport-lost')));
      await blePlugin.connect({ address: dev.address });
    }
    async write(str) { if (!blePlugin) throw new Error('The native Bluetooth LE plugin is not available in this build.'); await blePlugin.write({ data: str }); }
    async close() { try { if (blePlugin) await blePlugin.disconnect(); } catch (e) { /* silent: cleanup on a native transport that is being replaced */ } }
  }
  SAD.BleTransport = BleTransport;
  if (SAD.ports && isNative && blePlugin) SAD.ports.register({
    id: 'ble', label: { en: 'Bluetooth LE adapter', ar: 'وصلة بلوتوث BLE' },
    make: () => new BleTransport(),
    available: () => ({ ok: true, why: '' })
  });

  if (SAD.ports && isNative) SAD.ports.register({
    id: 'spp', label: { en: 'Bluetooth Classic adapter', ar: 'وصلة بلوتوث كلاسيك' },
    make: () => new SppTransport(),
    available: () => ({ ok: !!plugin, why: plugin ? '' : 'unsupported' })
  });
})();
