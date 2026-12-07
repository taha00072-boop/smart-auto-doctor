/* The one boundary between the app and an adapter.
   Everything above this file talks to a session object; everything below it is a port: a way of
   moving bytes to an ELM327. Adding a new adapter (BLE, classic Bluetooth over RFCOMM, USB, Wi-Fi
   or a socket) means registering one more port here and nothing else in the app changes.

   A port descriptor is:
     { id, label: {en, ar}, make(opts) -> byte link, available() -> { ok, why } }
   A byte link is any object with:
     { label, async open(), async close(), async write(str), onData: fn(str) }
   That is exactly what ElmSession already consumed, so the protocol layer is untouched. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const registry = new Map();

  function register(def) {
    if (!def || !def.id || typeof def.make !== 'function') throw new Error('A port needs an id and a make() function');
    registry.set(def.id, def);
    return def;
  }
  function get(id) { return registry.get(id) || null; }
  function available(id) {
    const p = get(id);
    if (!p) return { ok: false, why: 'unknown' };
    try { return p.available ? p.available() : { ok: true, why: '' }; } catch (e) { return { ok: false, why: 'unsupported' }; }
  }
  function list() { return Array.from(registry.values()).map((p) => ({ id: p.id, label: p.label, ...available(p.id) })); }
  function make(id, opts) {
    const p = get(id);
    if (!p) throw new Error('No adapter port registered as ' + id);
    const a = available(id);
    if (!a.ok) { const e = new Error('This adapter port is not available here: ' + a.why); e.port = id; e.why = a.why; throw e; }
    return p.make(opts || {});
  }
  SAD.ports = { register, get, available, list, make, registry };
})();
