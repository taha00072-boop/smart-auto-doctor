/* Bluetooth Classic (SPP) transport for the installed Android app.
   In a browser this file does nothing at all: the site keeps using Web Bluetooth and Web Serial.
   Inside the Capacitor shell the native plugin opens an RFCOMM socket to the adapter, and this
   transport hands the bytes to the same ElmSession every other transport uses. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  const cap = window.Capacitor;
  const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  const plugin = isNative && cap.Plugins ? cap.Plugins.BluetoothSpp : null;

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
      const dev = await plugin.pickDevice();
      if (!dev || !dev.address) throw new Error('No paired classic adapter was chosen.');
      this.label = 'Bluetooth Classic: ' + (dev.name || dev.address);
      plugin.addListener('data', (e) => { if (this.onData) this.onData(e.data); });
      plugin.addListener('disconnected', () => window.dispatchEvent(new CustomEvent('sad:transport-lost')));
      await plugin.connect({ address: dev.address });
    }
    async write(str) { if (!plugin) throw new Error('The native Bluetooth plugin is not available in this build.'); await plugin.write({ data: str }); }
    async close() { try { if (plugin) await plugin.disconnect(); } catch (e) {} }
  }
  SAD.SppTransport = SppTransport;
  if (SAD.ports && isNative) SAD.ports.register({
    id: 'spp', label: { en: 'Bluetooth Classic adapter', ar: 'وصلة بلوتوث كلاسيك' },
    make: () => new SppTransport(),
    available: () => ({ ok: !!plugin, why: plugin ? '' : 'unsupported' })
  });
})();
