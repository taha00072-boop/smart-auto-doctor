/* ELM327 protocol layer (used by Web Bluetooth, Web Serial and the ELM emulator).
   A byte transport is any object: { label, async open(), async close(), async write(str), onData: fn(str) }.
   This class turns AT/OBD text commands into parsed results and exposes the same session interface as the simulator.
   NOTE: written to the SAE J1979 / ELM327 datasheet behaviour; verified here only against the bundled ELM327 emulator,
   NOT against physical adapters or cars. Treat real-car use as experimental until tested on your own hardware. */
(function () {
  const SAD = (window.SAD = window.SAD || {});

  function hexBytes(s) { const out = []; for (let i = 0; i + 1 < s.length; i += 2) out.push(parseInt(s.substr(i, 2), 16)); return out; }
  function decodeDTC(b1, b2) {
    const L = ['P', 'C', 'B', 'U'][b1 >> 6];
    const d1 = (b1 >> 4) & 3;
    return L + d1 + (b1 & 15).toString(16).toUpperCase() + ((b2 >> 4) & 15).toString(16).toUpperCase() + (b2 & 15).toString(16).toUpperCase();
  }

  class ElmSession {
    constructor(transport, opts) {
      this.t = transport; this.kind = (opts && opts.kind) || 'elm'; this.label = transport.label || 'ELM327';
      this.simulated = !!(opts && opts.simulated);
      this.buf = ''; this.waiter = null; this.queue = Promise.resolve();
      this.proto = ''; this.canMode = true; this.hdrChars = 3; this.info = null; this.supported = null;
      this.log = [];
      transport.onData = (chunk) => { this.buf += chunk; this._check(); };
    }
    _check() {
      if (this.waiter && this.buf.indexOf('>') >= 0) {
        const raw = this.buf.slice(0, this.buf.indexOf('>')); this.buf = this.buf.slice(this.buf.indexOf('>') + 1);
        const w = this.waiter; this.waiter = null; clearTimeout(w.timer); w.resolve(raw);
      }
    }
    /* send one command, serialised, resolve with array of non-empty response lines */
    send(cmd, timeout) {
      /* the slow-adapter switch gives every command a longer wait: a cheap clone that is still
         thinking must not be reported as "no answer" */
      const slow = !!(SAD.db && SAD.db.settings && SAD.db.settings.slowAdapter);
      const wait = Math.round((timeout || 4000) * (slow ? 1.6 : 1));
      const run = () => new Promise(async (resolve, reject) => {
        this.buf = '';
        const timer = setTimeout(() => { this.waiter = null; reject(new Error('Adapter timeout for ' + cmd)); }, wait);
        this.waiter = { resolve, timer };
        try { await this.t.write(cmd + '\r'); } catch (e) { clearTimeout(timer); this.waiter = null; reject(e); }
      }).then((raw) => {
        const lines = raw.split(/[\r\n]+/).map((l) => l.trim()).filter((l) => l && l !== cmd && !/^SEARCHING/i.test(l));
        this.log.push({ cmd, lines }); if (this.log.length > 200) this.log.shift();
        return lines;
      });
      const p = this.queue.then(run, run); this.queue = p.catch(() => {}); return p;
    }
    /* one line to the progress panel, and never a reason to fail a connection */
    step(id, state, detail) { try { if (SAD.stepSet) SAD.stepSet(id, state, detail); } catch (e) { /* silent: progress must never break a connect */ } }
    async open() {
      this.step('link', 'wait', '');
      await this.t.open();
      const t0 = this.t || {};
      this.step('link', 'done', [t0.name || t0.label || '', t0.addr || ''].filter(Boolean).join('\n'));
      this.step('adapter', 'wait', '');
      await this.send('ATZ', 6000).catch(() => []);
      await SAD.sleep(300);
      const slow = !!(SAD.db && SAD.db.settings && SAD.db.settings.slowAdapter);
      for (const c of ['ATE0', 'ATL0', 'ATS0', 'ATH1', slow ? 'ATAT0' : 'ATAT1', 'ATSP0']) {
        const r = await this.send(c, 3000);
        if (c === 'ATE0' && !r.some((l) => /OK/i.test(l))) { /* some adapters echo; tolerate */ }
      }
      this.step('protocol', 'wait', '');
      const det = await this.send('0100', 12000);
      const txt = det.join(' ').toUpperCase();
      if (/UNABLE TO CONNECT|BUS INIT|CAN ERROR|ERROR/.test(txt) && !/41 ?00/.test(txt)) throw new Error('Adapter connected, but the vehicle did not answer (ignition on? protocol supported?). Reply: ' + det.join(' | '));
      const dp = await this.send('ATDPN', 3000);
      this.proto = (dp[0] || '').replace(/^A/i, '').trim();
      this.canMode = /^[6-9A-C]$/i.test(this.proto);
      this.hdrChars = /^[79]$/.test(this.proto) ? 8 : this.canMode ? 3 : 6;
      const ati = (await this.send('ATI', 3000))[0] || 'ELM327';
      this.step('adapter', 'done', ati);
      const rv = (await this.send('ATRV', 3000))[0] || '';
      this.adapter = ati; this.adapterVoltage = rv;
      this.step('adapter', 'done', ati + (rv ? ' · ' + rv : ''));
      this.step('protocol', 'done', 'ELM327 protocol #' + this.proto + (this.canMode ? ' (CAN)' : ''));
      this.supported = await this.supportedPIDs();
    }
    async close() { try { await this.t.close(); } catch (e) { /* silent: closing a transport that may already be closed */ } }

    /* ---- response parsing ---- */
    parse(lines) {
      const frames = {};
      lines.forEach((l) => {
        const s = l.replace(/\s+/g, '').toUpperCase();
        if (!/^[0-9A-F]+$/.test(s) || s.length < this.hdrChars + 2) return;
        const hdr = s.substr(0, this.hdrChars); let bytes = hexBytes(s.substr(this.hdrChars));
        if (!this.canMode) bytes = bytes.slice(0, -1); // checksum byte
        (frames[hdr] = frames[hdr] || []).push(bytes);
      });
      const out = [];
      Object.keys(frames).forEach((hdr) => {
        let data = [];
        if (this.canMode) {
          let total = 0;
          frames[hdr].forEach((b) => {
            const t = b[0] >> 4;
            if (t === 0) data = data.concat(b.slice(1, 1 + (b[0] & 15)));
            else if (t === 1) { total = ((b[0] & 15) << 8) | b[1]; data = data.concat(b.slice(2)); }
            else if (t === 2) data = data.concat(b.slice(1));
          });
          if (total) data = data.slice(0, total);
        } else frames[hdr].forEach((b) => (data = data.concat(b)));
        out.push({ ecu: hdr, data });
      });
      return out;
    }
    ecuName(hdr) {
      if (hdr.length === 3) { const n = parseInt(hdr, 16) - 0x7e8; return { 0: 'ECM', 1: 'TCM' }[n] || 'ECU ' + hdr; }
      const a = hdr.slice(-2); return { '10': 'ECM', '18': 'TCM' }[a] || 'ECU ' + a;
    }
    async query(cmd, timeout) { return this.parse(await this.send(cmd, timeout)); }

    /* ---- session interface ---- */
    async supportedPIDs() {
      const set = new Set();
      for (const base of ['00', '20', '40', '60']) {
        let r; try { r = await this.query('01' + base, 6000); } catch (e) { break; }
        const hit = r.find((x) => x.data[0] === 0x41 && x.data[1] === parseInt(base, 16));
        if (!hit) break;
        const mask = hit.data.slice(2, 6); let more = false;
        mask.forEach((byte, i) => { for (let b = 0; b < 8; b++) if (byte & (0x80 >> b)) { const n = parseInt(base, 16) + i * 8 + b + 1; if (n % 32 === 0) more = true; set.add(n.toString(16).toUpperCase().padStart(2, '0')); } });
        if (!more) break;
      }
      return Array.from(set);
    }
    /* Mode 09 beyond the VIN: calibration ID, calibration verification number and the ECU name.
       CALID plus CVN is the honest answer to "has this ECU been reflashed": a dealer reflash changes
       both, and the ECU name is what lets a report say which module answered. A car that does not
       answer is recorded as not answering, never as a blank that reads like an answer. */
    async readCalibration() {
      const read = async (cmd, pid) => {
        const out = { answered: false, values: [], ecus: [] };
        let r; try { r = await this.query(cmd, 6000); } catch (e) { out.error = e.message; return out; }
        r.forEach((x) => {
          if (x.data[0] !== 0x49 || x.data[1] !== pid) return;
          out.answered = true;
          out.ecus.push(this.ecuName(x.ecu));
          /* multi-frame answers repeat the 49 PID header per line; keep only printable payload */
          const body = x.data.slice(x.canMode ? 3 : 2).filter((c) => c >= 32 && c < 127).map((c) => String.fromCharCode(c)).join('');
          if (body) out.values.push(body);
        });
        return out;
      };
      const calid = await read('0904', 0x04);
      const cvn = await read('0906', 0x06);
      const name = await read('090A', 0x0a);
      return {
        calid: calid.values, cvn: cvn.values, ecuName: name.values,
        answered: calid.answered || cvn.answered || name.answered,
        perQuery: { calid: calid.answered, cvn: cvn.answered, ecuName: name.answered },
        ecus: Array.from(new Set([].concat(calid.ecus, cvn.ecus, name.ecus))), simulated: false
      };
    }
    async identify() {
      let vin = '';
      this.step('vin', 'wait', '');
      try {
        const r = await this.query('0902', 8000);
        const hit = r.find((x) => x.data[0] === 0x49 && x.data[1] === 0x02);
        if (hit) { const body = hit.data.slice(3); vin = body.filter((c) => c >= 32 && c < 127).map((c) => String.fromCharCode(c)).join('').slice(-17); }
      } catch (e) { /* silent: reading the VIN is optional: the scan continues without it */ }
      this.step('vin', 'done', vin || '');
      const ecus = [];
      try { (await this.query('0100', 6000)).forEach((x) => ecus.push({ id: x.ecu, module: this.ecuName(x.ecu), simulated: false })); } catch (e) { /* silent: closing after a failed read: the read error is the one reported */ }
      let status = null; try { status = await this.status(); } catch (e) { /* silent: releasing a reader that may already be released */ }
      let cal = null; try { cal = await this.readCalibration(); } catch (e) { cal = { answered: false, error: e.message }; }
      this.info = { vin, protocol: 'ELM327 protocol #' + this.proto + (this.canMode ? ' (CAN)' : ''), adapter: this.adapter + (this.adapterVoltage ? ' / ' + this.adapterVoltage : ''), ecus, supported: this.supported, status, cal };
      return this.info;
    }
    async status() {
      const r = await this.query('0101', 5000);
      const hit = r.find((x) => x.data[0] === 0x41 && x.data[1] === 0x01);
      if (!hit) return null;
      return { mil: !!(hit.data[2] & 0x80), count: hit.data[2] & 0x7f };
    }
    async readDTCs() {
      const out = { stored: [], pending: [], permanent: [] };
      const modes = [['03', 0x43, 'stored'], ['07', 0x47, 'pending'], ['0A', 0x4a, 'permanent']];
      for (const [cmd, resp, key] of modes) {
        let r; try { r = await this.query(cmd, 8000); } catch (e) { out.errors = (out.errors || []).concat(cmd + ': ' + e.message); continue; }
        r.forEach((x) => {
          if (x.data[0] !== resp) return;
          let b = x.data.slice(1); if (this.canMode) b = b.slice(1); // CAN responses carry a DTC count byte
          for (let i = 0; i + 1 < b.length; i += 2) { if (b[i] === 0 && b[i + 1] === 0) continue; out[key].push({ code: decodeDTC(b[i], b[i + 1]), module: this.ecuName(x.ecu), ecu: x.ecu }); }
        });
      }
      return out;
    }
    async readPIDs(list) {
      const res = {};
      for (const id of list) {
        const p = SAD.pidById(id); if (!p) continue;
        /* a custom reading: the request bytes and the formula come from the owner, so the reply is
           matched on its own shape (41 for mode 01, 62 for mode 22) and the payload starts after it */
        if (p.custom) {
          let r; try { r = await this.query(String(p.mode) + String(p.hex), 4000); } catch (e) { res[id] = null; continue; }
          const want = p.mode === '01' ? 0x41 : 0x62;
          const hit = r.find((x) => x.data[0] === want && (p.mode === '01'
            ? x.data[1] === parseInt(p.hex, 16)
            : x.data[1] === parseInt(p.hex.slice(0, 2), 16) && x.data[2] === parseInt(p.hex.slice(2, 4), 16)));
          if (!hit) { res[id] = null; continue; }
          const pay = p.mode === '01' ? hit.data.slice(2) : hit.data.slice(3);
          let v = null; try { v = p.decode(pay[0], pay[1], pay[2], pay[3]); } catch (e) { v = null; }
          res[id] = (typeof v === 'number' && isFinite(v)) ? v : null;
          continue;
        }
        if (!p.std) continue;
        let r; try { r = await this.query('01' + id, 3000); } catch (e) { res[id] = null; continue; }
        const hit = r.find((x) => x.data[0] === 0x41 && x.data[1] === parseInt(id, 16));
        res[id] = hit ? p.decode(...hit.data.slice(2)) : null;
      }
      return res;
    }
    async clearDTCs() {
      const r = await this.query('04', 8000);
      return { ok: r.some((x) => x.data[0] === 0x44), raw: r };
    }
    /* Mode 06 on-board monitor test results. Raw bytes are kept; values are NOT scaled (the unit table depends on the UAS code and the car). */
    async readMode06() {
      const hex2 = (n) => n.toString(16).toUpperCase().padStart(2, '0'); const supported = [];
      for (let base = 0; base <= 0xE0; base += 0x20) {
        let r; try { r = await this.query('06' + hex2(base), 6000); } catch (e) { break; }
        const hit = r.find((x) => x.data[0] === 0x46 && x.data[1] === base); if (!hit) break;
        const mask = hit.data.slice(2, 6); let more = false;
        mask.forEach((byte, i) => { for (let b = 0; b < 8; b++) if (byte & (0x80 >> b)) { const n = base + i * 8 + b + 1; if (n % 32 === 0) more = true; else supported.push(n); } });
        if (!more) break;
      }
      supported.sort((a, b) => ((b >= 0xA1 && b <= 0xAC) - (a >= 0xA1 && a <= 0xAC)) || a - b);
      const tests = [];
      for (const mid of supported.slice(0, 12)) {
        let r; try { r = await this.query('06' + hex2(mid), 6000); } catch (e) { continue; }
        r.forEach((x) => {
          if (x.data[0] !== 0x46) return; const b = x.data.slice(1);
          for (let i = 0; i + 8 < b.length; i += 9) tests.push({ mid: b[i], tid: b[i + 1], uas: b[i + 2], value: (b[i + 3] << 8) | b[i + 4], min: (b[i + 5] << 8) | b[i + 6], max: (b[i + 7] << 8) | b[i + 8], raw: b.slice(i, i + 9).map(hex2).join(' ') });
        });
      }
      return { supported, tests, simulated: false, answered: supported.length > 0 };
    }
    /* Link stability: ask the same standard question n times and count the answers. */
    async linkStability(n) {
      n = n || 10; let answered = 0, total = 0; const t0 = Date.now();
      for (let i = 0; i < n; i++) { const a = Date.now(); try { const r = await this.query('0100', 3000); if (r.some((x) => x.data[0] === 0x41 && x.data[1] === 0)) { answered++; total += Date.now() - a; } } catch (e) { /* counted as failed */ } }
      return { asked: n, answered, failed: n - answered, avgMs: answered ? Math.round(total / answered) : null, simulated: false, took: Date.now() - t0 };
    }
    async readReadiness() {
      const r = await this.query('0101', 5000);
      const hit = r.find((x) => x.data[0] === 0x41 && x.data[1] === 0x01);
      return hit ? SAD.readiness.decode(hit.data.slice(2, 6)) : null;
    }
    /* Mode 02 freeze frame: the DTC that stored it, then the same PIDs as mode 01 for that frame. */
    /* Mode 02 freeze frame. Frame 0 is the one a fault writes; frames 1 to 3 exist on cars that store
       more than one. A frame is addressed by adding 0x20 per frame to the PID, and a car that does not
       store that frame simply does not answer, which is recorded as answered:false and never as an
       empty frame that reads like "nothing was stored". */
    async readFreeze(frame) {
      const f = Math.max(0, Math.min(3, frame || 0)), off = f * 0x20;
      const hex2 = (n) => n.toString(16).toUpperCase().padStart(2, '0');
      const dtcPid = hex2(0x02 + off), maskPid = hex2(0x00 + off);
      let dtc = null, answered = false;
      try {
        const r = await this.query('02' + dtcPid, 5000);
        const h = r.find((x) => x.data[0] === 0x42 && x.data[1] === (0x02 + off));
        if (h) { answered = true; const b = this.canMode ? h.data.slice(3) : h.data.slice(2); if (b[0] || b[1]) dtc = SAD.decodeDTC(b[0], b[1]); }
      } catch (e) { /* silent: cleanup on a transport that is being replaced */ }
      const sup = [];
      try {
        const r = await this.query('02' + maskPid, 5000);
        const h = r.find((x) => x.data[0] === 0x42 && x.data[1] === (0x00 + off));
        if (h) { answered = true; const mask = h.data.slice(2, 6); mask.forEach((byte, i) => { for (let b = 0; b < 8; b++) if (byte & (0x80 >> b)) { const n = i * 8 + b + 1; if (n % 32 !== 0) sup.push(hex2(n + off)); } }); }
      } catch (e) { /* silent: cleanup on a transport that is being replaced */ }
      const values = {};
      for (const id of sup.slice(0, 12)) {
        const base = hex2(parseInt(id, 16) - off); const p = SAD.pidById(base); if (!p || !p.std) continue;
        try { const r = await this.query('02' + id, 3000); const h = r.find((x) => x.data[0] === 0x42 && x.data[1] === parseInt(id, 16)); if (h) values[base] = p.decode(...h.data.slice(3)); } catch (e) { /* silent: cleanup on a transport that is being replaced */ }
      }
      return { frame: f, dtc, values, supported: sup, answered, simulated: false };
    }
    get supportsBidirectional() { return false; }
  }
  SAD.ElmSession = ElmSession;
  SAD.decodeDTC = decodeDTC;
})();
