/* Odometer read from the car itself: mode 01, PID A6 (SAE J1979, 4 bytes, tenths of a kilometre).
   It is asked once per full scan. Many cars do not answer, and that is a normal result, not an error:
   the answer is then recorded as "asked, no answer" and the file shows the odometer as not recorded.
   Nothing here derives, estimates or fills in a number. The value is used only when exactly what the car
   said decodes to a plausible figure, and the raw reply is kept next to it so it can always be looked at. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const MAX_KM = 2000000; /* above this a reading is not a car odometer */

  function decode(d) { /* d = [A,B,C,D] -> km */
    return (d[0] * 16777216 + d[1] * 65536 + d[2] * 256 + d[3]) / 10;
  }

  async function read(session) {
    const out = { asked: false, answered: false, usable: false, km: null, why: 'no-link', pid: '01A6', raw: [], ecus: [], at: Date.now() };
    if (!session || typeof session.send !== 'function' || typeof session.parse !== 'function') return out;
    out.asked = true;
    let lines;
    try { lines = await session.send('01A6', 4000); }
    catch (e) { out.why = 'no-answer'; out.error = String((e && e.message) || e).slice(0, 120); return out; }
    out.raw = (lines || []).slice(0, 8).map((l) => String(l).slice(0, 80));
    let frames = [];
    try { frames = session.parse(lines || []); } catch (e) { out.why = 'unreadable'; return out; }
    const hits = frames.filter((f) => f.data && f.data[0] === 0x41 && f.data[1] === 0xA6 && f.data.length >= 6);
    if (!hits.length) { out.why = 'no-answer'; return out; }
    out.answered = true;
    out.ecus = hits.map((f) => ({ ecu: f.ecu, km: decode(f.data.slice(2, 6)), bytes: f.data.slice(2, 6) }));
    /* all FF means "not available"; zero and absurd values are not usable either */
    const good = out.ecus.filter((x) => !x.bytes.every((b) => b === 0xFF) && x.km >= 1 && x.km <= MAX_KM);
    if (!good.length) { out.why = 'implausible'; return out; }
    /* two modules giving different numbers is not a reading: both stay in raw, the value stays empty */
    if (good.some((x) => x.km !== good[0].km)) { out.why = 'conflict'; return out; }
    out.km = Math.round(good[0].km); out.usable = true; out.why = 'ok';
    return out;
  }
  SAD.odoread = { read, decode };
})();
