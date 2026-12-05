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
  SAD.createSession = function (kind, opts) {
    opts = opts || {};
    if (kind === 'sim') return new SAD.SimSession(opts.def);
    if (kind === 'emu') { const s = new SAD.ElmSession(new SAD.ElmEmulatorTransport(opts.def), { kind: 'emu', simulated: true }); s.def = opts.def; s.label = 'ELM327 emulator'; s.car = s.t.car; return s; }
    if (kind === 'ble') return new SAD.ElmSession(new SAD.BleTransport(), { kind: 'ble' });
    if (kind === 'serial') return new SAD.ElmSession(new SAD.SerialTransport(opts.baud), { kind: 'serial' });
    throw new Error('Unknown transport ' + kind);
  };
})();
