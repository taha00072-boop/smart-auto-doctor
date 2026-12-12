/* Web Serial byte transport (USB ELM327 cables, or Bluetooth adapters paired as a serial port on the computer).
   Desktop Chrome / Edge (and Android Chrome on recent versions with USB). Not available in Safari or Firefox. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  class SerialTransport {
    constructor(baud) { this.label = 'Serial port'; this.baud = baud || 38400; this.onData = null; this.port = null; this.reading = false; }
    async open() {
      if (!navigator.serial) throw new Error('Web Serial is not available in this browser.');
      this.port = await navigator.serial.requestPort();
      await this.port.open({ baudRate: this.baud });
      this.label = 'Serial @' + this.baud;
      this.writer = this.port.writable.getWriter(); this.reading = true;
      const dec = new TextDecoder();
      (async () => {
        while (this.reading && this.port.readable) {
          this.reader = this.port.readable.getReader();
          try { for (;;) { const { value, done } = await this.reader.read(); if (done) break; if (value && this.onData) this.onData(dec.decode(value)); } }
          catch (e) { break; } finally { try { this.reader.releaseLock(); } catch (e) { /* silent: releasing the serial reader lock: the port is closed right after */ } }
        }
      })();
    }
    async write(str) { await this.writer.write(new TextEncoder().encode(str)); }
    async close() {
      this.reading = false;
      try { if (this.reader) await this.reader.cancel(); } catch (e) { /* silent: closing a port that may already be closed */ }
      try { if (this.writer) { await this.writer.close(); } } catch (e) { /* silent: closing a port that may already be closed */ }
      try { if (this.port) await this.port.close(); } catch (e) { /* silent: closing a port that may already be closed */ }
    }
  }
  SAD.SerialTransport = SerialTransport;
  if (SAD.ports) SAD.ports.register({
    id: 'serial', label: { en: 'USB or classic Bluetooth over Web Serial', ar: 'USB أو بلوتوث كلاسيك عبر Web Serial' },
    make: (o) => new SerialTransport(o.baud),
    available: () => { const c = SAD.capabilities(); return { ok: c.serial, why: c.why.serial || '' }; }
  });
})();
