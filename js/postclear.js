/* After the codes are cleared and the car has been driven: what came back at once, what is
   still waiting on a self-check, and the readiness now against the readiness at the clear.
   The app reports what it saw on this car and never promises a distance or a time: how long a
   code takes to return depends on the car and on the monitor, so the screen says less, not more. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const num = (n) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(n) : n);
  const scans = () => (SAD.db.scans || []);
  const stamp = (ts) => { try { return SAD.fmtDate(ts); } catch (e) { return new Date(ts).toLocaleString(); } };
  const span = (ms) => {
    const m = Math.max(0, Math.round(ms / 60000));
    if (m < 1) return T('under a minute', 'أقل من دقيقة');
    if (m < 60) return T(m === 1 ? '1 minute' : m + ' minutes', num(m) + ' دقيقة');
    const h = Math.floor(m / 60), r = m % 60;
    if (h < 24) return T(h + 'h ' + r + 'm', num(h) + ' س ' + num(r) + ' د');
    const d = Math.floor(h / 24);
    return T(d === 1 ? '1 day' : d + ' days', num(d) + ' يوم');
  };
  const codeName = (c) => {
    const i = SAD.dtcInfo ? SAD.dtcInfo(c) : null;
    const nm = i && SAD.L ? SAD.L({ ar: i.ar || '', en: i.en || '' }) : '';
    return nm || '';
  };
  const monName = (m) => (SAD.L ? SAD.L(m) : (m && (m.ar || m.en)) || '');

  V.postclear = function (root) {
    const v = SAD.vehicle();
    const list = v && SAD.clearsOf ? SAD.clearsOf(v.id) : [];
    const last = list[0] || null;
    const rd = SAD.readyResult;

    if (!v) {
      root.innerHTML = `<h1>${T('After the clear', 'بعد مسح الأكواد')}</h1>
        <section class="card"><p>${T('Pick the car first. This screen compares one car with itself.', 'اختار العربية الأول. الشاشة دي بتقارن العربية بنفسها.')}</p></section>`;
      return;
    }
    if (!last) {
      root.innerHTML = `<h1>${T('After the clear', 'بعد مسح الأكواد')}</h1>
        <section class="card"><p>${T('No clear is recorded for this car. When codes are cleared the app keeps a picture of what was there before, and this screen compares it with what comes back afterwards.', 'مفيش مسح متسجل للعربية دي. لما تمسح الأكواد التطبيق بيحفظ صورة اللي كان موجود قبلها، والشاشة دي بتقارنها باللي بيرجع بعدها.')}</p>
          <div class="row wrap noprint"><a class="btn primary" href="#/diagnose">${T('Open the fault scanner', 'افتح ماسح الأعطال')}</a></div></section>`;
      return;
    }

    /* what came back: every read taken after the clear, oldest first */
    const after = scans().filter((s) => s.vehicleId === v.id && s.ts > last.ts).sort((a, b) => a.ts - b.ts);
    const firstScan = after[0] || null;
    const back = firstScan ? (firstScan.dtcs || []).map((d) => d.code) : [];
    const nowCodes = SAD.allDtcs ? SAD.allDtcs().map((d) => d.code) : [];
    const notReadyAtClear = (last.readiness && last.readiness.notReady) || [];
    const notReadyNow = (rd && rd.available && rd.notReady) ? rd.notReady : [];
    /* the same arithmetic the readiness box uses, said out loud: every monitor that was not
       ready at the clear is in the list below, so the two numbers reconcile on screen */
    const unfinishedAtClear = (last.readiness && last.readiness.total) ? last.readiness.total - last.readiness.ready : null;
    const rdy = (r) => (r ? T(r.ready + ' of ' + r.total + ' ready', num(r.ready) + ' من ' + num(r.total) + ' جاهزين') : T('not read', 'ما اتقريتش'));

    root.innerHTML = `<h1>${T('After the clear', 'بعد مسح الأكواد')}</h1>
      <section class="card">
        <h3>${T('The clear', 'المسح')}</h3>
        <p>${esc(stamp(last.ts))} · ${T(span(Date.now() - last.ts) + ' ago', 'من ' + span(Date.now() - last.ts))}</p>
        <p class="muted small">${T('Before the clear the car had ' + (last.codes || []).length + ' stored code(s).', 'قبل المسح كان في العربية ' + num((last.codes || []).length) + ' كود محفوظ.')}</p>
        ${(last.codes || []).length ? `<div class="row wrap">${last.codes.slice(0, 12).map((c) => `<span class="chip"><bdi>${esc(c.code)}</bdi>${codeName(c.code) ? ' · ' + esc(codeName(c.code)) : ''}</span>`).join('')}</div>` : ''}
      </section>

      <section class="card">
        <h3>${T('Came back at once', 'رجع على طول')}</h3>
        ${firstScan ? `<p class="muted small">${T('First read after the clear: ' + span(firstScan.ts - last.ts) + ' later.', 'أول قراءة بعد المسح: بعد ' + span(firstScan.ts - last.ts) + '.')}</p>
          ${back.length
            ? `<div class="row wrap">${back.map((c) => `<span class="chip warn"><bdi>${esc(c)}</bdi>${codeName(c) ? ' · ' + esc(codeName(c)) : ''}</span>`).join('')}</div>`
            : `<p><b>${T('Nothing came back in that read.', 'القراءة دي ملقيتش ولا كود رجع.')}</b></p>`}
          ${after.length > 1 ? `<p class="muted small">${T(after.length + ' reads since the clear. The last was ' + span(Date.now() - after[after.length - 1].ts) + ' ago.', num(after.length) + ' قراءة بعد المسح. آخرها كان من ' + span(Date.now() - after[after.length - 1].ts) + '.')}</p>` : ''}`
          : `<p>${T('No read has been taken since the clear. Scan the car again after the drive and this card will say what came back.', 'مفيش قراءة اتعملت بعد المسح. اعمل مسح تاني بعد المشوار والكارت ده هيقولك اللي رجع.')}</p>`}
      </section>

      <section class="card">
        <h3>${T('Still waiting on a self-check', 'لسه مستني فحص')}</h3>
        ${(notReadyAtClear.length || notReadyNow.length)
          ? `<p class="muted small">${T('A code cannot show until the check that carries it has finished. These were not finished when the codes were cleared' + (unfinishedAtClear != null ? ' (' + unfinishedAtClear + ' of ' + last.readiness.total + ')' : '') + ':', 'الكود مش بيظهر غير لما الفحص اللي شايله يخلص. الفحوصات دي ما كانتش خلصت وقت المسح' + (unfinishedAtClear != null ? ' (' + num(unfinishedAtClear) + ' من ' + num(last.readiness.total) + ')' : '') + ':')}</p>
             <div class="row wrap">${(notReadyAtClear.length ? notReadyAtClear : notReadyNow).map((m) => `<span class="chip">${esc(monName(m))}</span>`).join('')}</div>
             ${notReadyNow.length ? `<p class="muted small">${T('Not finished now either: ', 'ولسه ما خلصوش دلوقتي كمان: ')}${esc(notReadyNow.map(monName).join('، '))}</p>` : ''}`
          : `<p>${T('The readiness read at the clear did not name an unfinished check, or the car did not report one.', 'قراءة الجاهزية وقت المسح ما ذكرتش فحص ناقص، أو العربية ما بلغتش عن واحد.')}</p>`}
        <p class="muted small">${T('There is no fixed distance or time for this. It differs from car to car and from one check to another, so the app says what it saw on this car and promises nothing.', 'مفيش مسافة ولا وقت مضمون لكده. بيختلف من عربية لعربية ومن فحص لفحص، فالتطبيق بيقول اللي شافه على العربية دي ومش بيوعد بحاجة.')}</p>
      </section>

      <section class="card">
        <h3>${T('Readiness: at the clear and now', 'الجاهزية: وقت المسح ودلوقتي')}</h3>
        <div class="pm-sum">
          <div><small>${T('at the clear', 'وقت المسح')}</small><b>${esc(rdy(last.readiness))}</b></div>
          <div><small>${T('now', 'دلوقتي')}</small><b>${esc(rdy(rd && rd.available ? { ready: rd.available.length - rd.notReady.length, total: rd.available.length } : null))}</b></div>
        </div>
        ${last.readiness ? `<p class="muted small">${T('Lamp at the clear: ', 'اللمبة وقت المسح: ')}${last.readiness.mil ? T('on', 'شغالة') : T('off', 'مطفية')}${rd && rd.available ? ' · ' + T('lamp now: ', 'اللمبة دلوقتي: ') + (rd.mil ? T('on', 'شغالة') : T('off', 'مطفية')) : ''}</p>` : ''}
        <div class="row wrap noprint"><button class="btn" id="pc-read">${T('Read the readiness now', 'اقرا الجاهزية دلوقتي')}</button></div>
        <p class="lg-msg" id="pc-msg"></p>
      </section>

      <section class="card">
        <p class="muted small">${T('This screen only compares the car with itself: the picture kept at the clear, and what the reads after it found. It is not a diagnosis and it does not say the fault is fixed.', 'الشاشة دي بتقارن العربية بنفسها بس: الصورة اللي اتحفظت وقت المسح، واللي لقيته القراءات بعده. مش تشخيص ومش بتقول إن العطل اتصلح.')}</p>
        ${nowCodes.length ? `<p class="muted small">${T('On screen right now: ', 'على الشاشة دلوقتي: ')}<bdi>${esc(nowCodes.join(', '))}</bdi></p>` : `<p class="muted small">${T('No code is on screen right now.', 'مفيش كود على الشاشة دلوقتي.')}</p>`}
      </section>`;

    const btn = $('#pc-read', root);
    if (btn) btn.addEventListener('click', async () => {
      const msg = $('#pc-msg', root);
      if (!SAD.session || !SAD.session.readReadiness) { msg.textContent = T('Connect to the car first, then read.', 'وصّل بالعربية الأول، وبعدين اقرا.'); return; }
      btn.disabled = true; msg.textContent = T('Reading...', 'بيقرا...');
      try {
        const r = await SAD.session.readReadiness();
        if (r && r.available) { SAD.readyResult = r; SAD.toast(T('Read', 'اتقرت')); SAD.render(); return; }
        msg.textContent = T('The car did not answer.', 'العربية ما ردتش.');
      } catch (e) { msg.textContent = T('The car did not answer.', 'العربية ما ردتش.'); }
      btn.disabled = false;
    });
  };

  SAD.addTile('postclear', 'clock', 'After the clear', 'بعد مسح الأكواد', 'What came back, what is still waiting', 'اللي رجع واللي لسه مستني', 9);
})();
