/* Freeze-frame watching. A freeze frame is the car's own photograph of the moment a fault was
   stored: which code owns it, and what every reading was at that instant. The car keeps one, and a
   later fault overwrites it. So the moment a frame appears with a code we have not seen owning it,
   the app takes its own copy: after that, nothing the car does can take that evidence away.
   Frames 1 to 3 are asked for as well, and a car that does not answer them is recorded as not
   answering rather than as an empty frame. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  if (!SAD.db.freezeWatch) SAD.db.freezeWatch = [];

  function ownerOf(fr) { return (fr && fr.dtc) || null; }

  SAD.freezewatch = {
    observe(fr, extra) {
      if (!fr) return null;
      const v = SAD.vehicle(); const vid = v ? v.id : null;
      const owner = ownerOf(fr);
      const prev = SAD.db.freezeWatch.filter((x) => x.vehicleId === vid).slice(-1)[0] || null;
      const changed = owner && (!prev || prev.owner !== owner);
      const rec = {
        id: SAD.uid(), vehicleId: vid, ts: Date.now(), owner, frame: fr.frame || 0,
        answered: !!fr.answered, values: fr.values || {}, supported: fr.supported || [],
        simulated: !!(SAD.session && SAD.session.simulated),
        previousOwner: prev ? prev.owner : null,
        reason: changed ? 'appeared' : owner ? 'still' : 'none',
        note: extra || null
      };
      if (!owner) { SAD.db.freezeWatch = SAD.db.freezeWatch.filter((x) => x.vehicleId !== vid || x.owner); }
      SAD.db.freezeWatch.push(rec);
      if (SAD.db.freezeWatch.length > 80) SAD.db.freezeWatch.shift();
      SAD.save();
      return rec;
    },
    async probeFrames() {
      const s = SAD.session; if (!s || !s.readFreeze) return [];
      const out = [];
      for (const f of [1, 2, 3]) {
        let r = null; try { r = await s.readFreeze(f); } catch (e) { r = { frame: f, answered: false, error: e.message }; }
        out.push({ frame: f, answered: !!(r && r.answered), dtc: (r && r.dtc) || null, values: (r && r.values) || {} });
      }
      return out;
    },
    of(vid) { return SAD.db.freezeWatch.filter((x) => x.vehicleId === (vid || (SAD.vehicle() || {}).id)).sort((a, b) => b.ts - a.ts); },
    latest(vid) { return this.of(vid)[0] || null; },
    firstOwners(vid) {
      const seen = {}, out = [];
      this.of(vid).slice().reverse().forEach((x) => { if (x.owner && !seen[x.owner]) { seen[x.owner] = 1; out.push(x); } });
      return out;
    }
  };
})();
