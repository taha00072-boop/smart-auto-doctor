/* Read planner. Ask the car which mode 01 PIDs it actually supports (0100 / 0120 / 0140 / 0160),
   keep only those the app can decode, and read them in a fixed priority order. A PID the car does
   not report is skipped silently here and recorded in readplan.last.skipped, so the report can say
   "the car does not report this" instead of pretending the reading was fine. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  /* the order things are read in: engine speed and speed first (they anchor every other comparison),
     then temperature, then load and throttle, then the fuel corrections, then the slow extras */
  const ORDER = ['0C', '0D', '05', '04', '11', '42', '43', '44', '45', '4C', '06', '07', '10', '46', '3C', '41', '51',
    '0F', '14', '15', '0B', '0E', '1F', '2F', '5E', '5C', '23', '33', '31', '21', '0A', '49', '5B', '08', '09'];
  const TRIP = ['0D', '10', '0C', '05', '06', '07', '5E', '2F', '43', '44'];
  const SNAP = ['05', '06', '07', '0C', '0D', '0F', '10', '11', '14', '42', '2F', '43', '44', '45', '4C', '3C'];

  function supportedSet(session) {
    const s = session && session.info && session.info.supported;
    if (!s || !s.length) return null; /* the adapter or the car did not answer the support query */
    return new Set(s.map((x) => String(x).toUpperCase()));
  }
  function pick(list, session, fuel) {
    const sup = supportedSet(session);
    const ev = fuel === 'ev';
    const ids = list.filter((id) => {
      if (id.startsWith('X')) return !!(session && session.simulated);
      if (!SAD.pidById(id)) return false;
      if (!sup) return true; /* unknown support: ask anyway, and record the silence */
      return sup.has(id);
    });
    SAD.readplan.last = {
      at: Date.now(), simulated: !!(session && session.simulated), fuel: fuel || 'petrol',
      supported: sup ? Array.from(sup) : null, asked: list.slice(), read: ids.slice(),
      skipped: sup ? list.filter((id) => !id.startsWith('X') && SAD.pidById(id) && !sup.has(id)) : []
    };
    return ids;
  }
  SAD.readplan = {
    ORDER, TRIP, SNAP,
    core: (session, fuel) => pick(fuel === 'ev' ? SAD.EV_CORE_PIDS.slice() : ORDER.slice(), session, fuel),
    trip: (session, fuel) => pick(TRIP.slice(), session, fuel),
    snapshot: (session) => pick(SNAP.slice(), session, null),
    last: null,
    notReported: () => (SAD.readplan.last ? SAD.readplan.last.skipped.slice() : [])
  };
})();
