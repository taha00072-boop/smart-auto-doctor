/* Transport registry + honest capability detection. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  SAD.capabilities = function () {
    const ua = navigator.userAgent || '';
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(ua);
    const firefox = /Firefox/i.test(ua);
    const safari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|CriOS|FxiOS/i.test(ua);
    const chromium = /Chrome|Chromium|Edg/i.test(ua) && !/CriOS/i.test(ua);
    const secure = window.isSecureContext;
    const bt = !!navigator.bluetooth, serial = !!navigator.serial;
    const why = {};
    if (!bt) why.ble = ios ? 'ios' : firefox ? 'firefox' : safari ? 'safari' : !secure ? 'insecure' : 'unsupported';
    else if (!secure) why.ble = 'insecure';
    if (!serial) why.serial = ios ? 'ios' : firefox ? 'firefox' : safari ? 'safari' : !secure ? 'insecure' : 'unsupported';
    return { ios, android, firefox, safari, chromium, secure, ble: bt && secure, serial: serial && secure, why };
  };
  /* kinds: 'sim' | 'ble' | 'serial' | 'emu' */
  /* the built-in ports. A new adapter is one more SAD.ports.register() call and nothing else. */
  if (SAD.ports) {
    SAD.ports.register({
      id: 'sim', label: { en: 'Built-in demo car', ar: 'عربية التجربة' },
      make: (o) => new SAD.SimSession(o.def),
      available: () => ({ ok: true, why: '' })
    });
    SAD.ports.register({
      id: 'emu', label: { en: 'ELM327 emulator', ar: 'محاكي ELM327' },
      make: (o) => {
        const s = new SAD.ElmSession(new SAD.ElmEmulatorTransport(o.def), { kind: 'emu', simulated: true });
        s.def = o.def; s.label = 'ELM327 emulator'; s.car = s.t.car; return s;
      },
      available: () => ({ ok: true, why: '' })
    });
  }
  /* Every adapter comes through the port registry. The signature is unchanged so no caller moves. */
  SAD.createSession = function (kind, opts) {
    opts = opts || {};
    if (SAD.ports && SAD.ports.get(kind)) return SAD.ports.make(kind, opts);
    throw new Error('Unknown transport ' + kind);
  };
})();
