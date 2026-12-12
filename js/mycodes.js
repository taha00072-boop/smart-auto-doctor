/* Codes the mechanic adds himself: a code read from the car that the library does not hold,
   written once with what it meant and what the car was doing, kept on this phone, and shown in
   the code view marked as his own note. A real library code always wins over it, and it is never
   counted as a verified code. Nothing leaves the device. */
(function () {
  if (!window.SAD) return;
  const T = (en, ar) => (SAD.T ? SAD.T(en, ar) : ((document.documentElement.lang === 'en') ? en : ar));
  const esc = SAD.esc;

  const norm = (c) => String(c == null ? '' : c).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const list = () => { SAD.db.myCodes = SAD.db.myCodes || []; return SAD.db.myCodes; };
  const find = (code) => list().filter((x) => x.code === norm(code))[0] || null;
  const inLib = (code) => !!(SAD.DTC && SAD.DTC[norm(code)]);

  /* One activity event when he opens the panel and one when he saves, so the record shows the
     feature was used. Counts only: never the code he typed and never his note. A new visit to
     the screen starts the pair again. */
  let opened = false;
  if (window.addEventListener) window.addEventListener('hashchange', function () { opened = false; });

  function save(rec) {
    const code = norm(rec.code);
    if (!code) return { ok: false, why: 'code' };
    if (inLib(code)) return { ok: false, why: 'lib' };
    if (!String(rec.desc || '').trim()) return { ok: false, why: 'desc' };
    const arr = list();
    const at = arr.findIndex((x) => x.code === code);
    const item = {
      code,
      desc: String(rec.desc || '').trim().slice(0, 300),
      symptoms: String(rec.symptoms || '').trim().slice(0, 300),
      make: String(rec.make || '').trim().slice(0, 40),
      ts: at >= 0 ? arr[at].ts : Date.now(),
      upd: Date.now()
    };
    if (at >= 0) arr[at] = item; else arr.push(item);
    /* a code he has explained is no longer an unexplained code from the car */
    if (SAD.db.unknownCodes) SAD.db.unknownCodes = SAD.db.unknownCodes.filter((x) => norm(x.code) !== code);
    SAD.save();
    return { ok: true, item };
  }

  function remove(code) {
    SAD.db.myCodes = list().filter((x) => x.code !== norm(code));
    SAD.save();
  }

  /* ---------- the one funnel every screen reads ---------- */
  const orig = SAD.dtcInfo;
  if (orig && !orig.__myCodes) {
    const wrapped = function (code) {
      const m = find(code);
      if (m && !inLib(code)) {
        const base = orig(code) || {};
        return Object.assign({}, base, {
          code: norm(code), mine: true, scope: 'mine',
          ar: m.desc, en: m.desc,
          desc: { ar: m.desc, en: m.desc },
          causes: []
        });
      }
      return orig(code);
    };
    wrapped.__myCodes = true;
    SAD.dtcInfo = wrapped;
  }

  /* ---------- the card in the fault-codes screen ---------- */
  function card(d) {
    const m = find(d && d.code) || {};
    return `<section class="card dtc sv2 myc">
      <div class="ac-head"><span><b class="code" dir="ltr">${esc(m.code || '')}</b> <b>${T('Code added by you', 'كود مضاف بواسطتك')}</b></span><span class="chip warn">${T('your note', 'ملاحظتك')}</span></div>
      <p style="margin:.4rem 0 .3rem"><b>${T('What you wrote it means:', 'اللي كتبته عن معناه:')}</b> ${esc(m.desc || '-')}</p>
      ${m.symptoms ? `<p class="muted small" style="margin:0 0 .4rem"><b>${T('What the car was doing:', 'العربية كانت بتعمل إيه:')}</b> ${esc(m.symptoms)}</p>` : ''}
      <p class="muted small">${T('This is your own note, saved on this phone. The app has not checked it and does not count it as library knowledge. Any real library code wins over it.', 'ده ملاحظتك إنت، محفوظة على الموبايل ده. التطبيق مادققهاش ومش بيحسبها معلومة من المكتبة. وأي كود حقيقي في المكتبة بيكسب عليها.')}</p>
      <p class="muted small">${T('Saved:', 'اتحفظ:')} ${esc(SAD.fmtDate ? SAD.fmtDate(m.ts) : '')}</p>
    </section>`;
  }

  /* ---------- the form, on the fault-codes screen ---------- */
  function formCard() {
    const log = (SAD.db.unknownCodes || []).slice().reverse();
    const mine = list().slice().reverse();
    const pend = SAD.myCodes && SAD.myCodes._edit;
    const pe = pend ? find(pend) : null;
    if (SAD.myCodes) delete SAD.myCodes._edit;
    return `<section class="card myc-f" id="myc">
      <h3>${T('Your own codes', 'أكوادك المضافة')}</h3>
      <p class="muted small">${T('A code the library does not hold: write it once with what it meant on the car in front of you. It stays on this phone, and it shows in the code cards marked as your note.',
        'كود مش في المكتبة: اكتبه مرة واحدة بمعناه على العربية اللي قدامك. بيفضل على الموبايل ده، وبيظهر في كروت الأكواد متعلّم إنه ملاحظتك.')}</p>
      <div class="row wrap myc-r">
        <label class="myc-l">${T('Code', 'الكود')}<input id="myc-code" dir="ltr" autocapitalize="characters" spellcheck="false" placeholder="P1101" maxlength="8" value="${esc(pe ? pe.code : '')}"></label>
        <label class="myc-l">${T('Make (optional)', 'الماركة (اختياري)')}<input id="myc-make" maxlength="40" value="${esc(pe ? pe.make : '')}"></label>
      </div>
      <label class="myc-l">${T('What it meant', 'معناه إيه')}<input id="myc-desc" maxlength="300" value="${esc(pe ? pe.desc : '')}" placeholder="${T('e.g. knock sensor circuit, low signal', 'مثال: دايرة حساس الطرق، إشارة واطية')}"></label>
      <label class="myc-l">${T('What the car was doing', 'العربية كانت بتعمل إيه')}<input id="myc-sym" maxlength="300" value="${esc(pe ? pe.symptoms : '')}" placeholder="${T('e.g. misfire at idle, worse cold', 'مثال: رجّة على السلانسية، بتزيد وهي باردة')}"></label>
      <p class="lg-msg" id="myc-msg"></p>
      <div class="row wrap">
        <button type="button" class="btn primary" id="myc-save">${T('Save the code', 'احفظ الكود')}</button>
        ${log.length ? `<button type="button" class="btn" id="myc-log">${T('Use a code from the log', 'استخدم كود من السجل')}</button>` : ''}
      </div>
      ${log.length ? `<div id="myc-logbox" hidden>
        <p class="muted small" style="margin:.5rem 0 .2rem">${T('Codes read from this car that the library does not hold. Pick one and it fills the box above.',
          'أكواد اتقرت من العربية دي ومش في المكتبة. اختار واحد وهو بيتكتب فوق.')}</p>
        ${log.slice(0, 40).map((x) => `<div class="acard"><div class="ac-head"><b class="code" dir="ltr">${esc(x.code)}</b><span class="muted small">${esc([x.make, x.model, x.year].filter(Boolean).join(' ') || T('car not set', 'العربية مش متسجلة'))} · ${esc(SAD.fmtDate ? SAD.fmtDate(x.lastSeen || x.ts) : '')}${x.seen > 1 ? ' · ' + esc(String(x.seen)) + '×' : ''}</span></div>
          <div class="row wrap noprint" style="margin-top:.3rem"><button type="button" class="btn sm" data-myc-pick="${esc(x.code)}">${T('Use this one', 'استخدم ده')}</button></div></div>`).join('')}
      </div>` : ''}
      ${mine.length ? `<div class="myc-mine"><p class="muted small" style="margin:.7rem 0 .2rem"><b>${T('Saved on this phone', 'المحفوظ على الموبايل ده')} (${esc(String(mine.length))})</b></p>
        ${mine.map((m) => `<div class="acard"><div class="ac-head"><b class="code" dir="ltr">${esc(m.code)}</b><span class="muted small">${esc(m.desc)}</span></div>
          <div class="row wrap noprint" style="margin-top:.3rem"><button type="button" class="btn sm" data-myc-edit="${esc(m.code)}">${T('Edit', 'عدّل')}</button><button type="button" class="btn sm" data-myc-del="${esc(m.code)}">${T('Delete', 'امسح')}</button></div></div>`).join('')}</div>` : ''}
      <p class="muted small" style="margin:.6rem 0 0">${T('Saved on this phone only. Nothing is uploaded, and the app never presents your note as something it verified.',
        'محفوظ على الموبايل ده بس. مفيش حاجة بتترفع، والتطبيق عمره ما بيقدّم ملاحظتك كحاجة هو دقّقها.')}</p>
    </section>`;
  }

  function bindForm(root) {
    const box = root.querySelector('#myc');
    if (!box) return;
    if (!opened) { opened = true; if (SAD.track) SAD.track.action('mycodes_open', { n: list().length }); }
    const msg = (t, ok) => { const m = box.querySelector('#myc-msg'); if (m) { m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad'); } };
    const val = (id) => { const e = box.querySelector('#' + id); return e ? e.value : ''; };
    const sv = box.querySelector('#myc-save');
    if (sv) sv.addEventListener('click', () => {
      const r = save({ code: val('myc-code'), make: val('myc-make'), desc: val('myc-desc'), symptoms: val('myc-sym') });
      if (!r.ok) {
        msg(r.why === 'lib' ? T('This code is already in the library, so the library meaning stays. You can add a code the library does not hold.',
                                'الكود ده موجود في المكتبة أصلاً، فمعنى المكتبة هو اللي بيفضل. تقدر تضيف كود مش موجود في المكتبة.')
              : r.why === 'desc' ? T('Write what it meant first.', 'اكتب معناه الأول.')
              : T('Write the code first.', 'اكتب الكود الأول.'), false);
        return;
      }
      if (SAD.track) SAD.track.action('mycodes_save', { n: list().length });
      if (SAD.toast) SAD.toast(T('Saved on this phone', 'اتحفظ على الموبايل ده'), 'ok');
      if (SAD.render) SAD.render();
    });
    const lg = box.querySelector('#myc-log');
    const lb = box.querySelector('#myc-logbox');
    if (lg && lb) lg.addEventListener('click', () => { lb.hidden = !lb.hidden; if (!lb.hidden) lg.scrollIntoView({ block: 'nearest' }); });
    box.querySelectorAll('[data-myc-pick]').forEach((b) => b.addEventListener('click', () => {
      const c = b.getAttribute('data-myc-pick');
      const e = box.querySelector('#myc-code'); if (e) e.value = c;
      const x = (SAD.db.unknownCodes || []).filter((y) => norm(y.code) === norm(c))[0];
      const mk = box.querySelector('#myc-make'); if (mk && x && x.make && !mk.value) mk.value = x.make;
      if (lb) lb.hidden = true;
      const d = box.querySelector('#myc-desc'); if (d) { d.focus(); try { d.scrollIntoView({ block: 'center' }); } catch (err) { /* silent: scrolling the field into view is cosmetic */ } }
      msg(T('Now write what it meant and save.', 'دلوقتي اكتب معناه واحفظ.'), true);
    }));
    box.querySelectorAll('[data-myc-edit]').forEach((b) => b.addEventListener('click', () => {
      SAD.myCodes._edit = b.getAttribute('data-myc-edit');
      if (SAD.render) SAD.render();
    }));
    box.querySelectorAll('[data-myc-del]').forEach((b) => b.addEventListener('click', async () => {
      const c = b.getAttribute('data-myc-del');
      if (!window.confirm(T('Delete your note for ' + c + '?', 'نمسح ملاحظتك عن ' + c + '؟'))) return;
      remove(c);
      if (SAD.toast) SAD.toast(T('Deleted', 'اتمسح'));
      if (SAD.render) SAD.render();
    }));
  }

  /* ---------- the card at the bottom of «المزيد» ---------- */
  function listCard() {
    const mine = list().slice().reverse();
    const n = mine.length;
    const num = (x) => (SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(x) : String(x));
    const href = SAD.routes ? SAD.routes.href('discover') : '#/discover';
    const add = `<a class="btn sm" href="${href}">${T('Add a code from the fault codes screen', 'ضيف كود من شاشة الأعطال')}</a>`;
    const rows = mine.slice(0, 3).map((m) => `<div class="mrow"><b class="code" dir="ltr">${esc(m.code)}</b><span>${esc(m.desc || '-')}</span></div>`).join('');
    const all = mine.map((m) => `<div class="acard"><div class="ac-head"><b class="code" dir="ltr">${esc(m.code)}</b><span class="muted small">${esc(m.desc)}</span></div>
        <div class="row wrap noprint" style="margin-top:.3rem"><button type="button" class="btn sm" data-myc-edit="${esc(m.code)}">${T('Edit', 'عدّل')}</button><button type="button" class="btn sm" data-myc-del="${esc(m.code)}">${T('Delete', 'امسح')}</button></div></div>`).join('');
    return `<section class="mcard mtail" id="myc-set">
      <div class="mhead2"><span class="mti">${SAD.icon('cpu')}</span><h2>${T('Your own codes', 'أكوادك المضافة')}${n ? `<span class="mcnt">${esc(num(n))}</span>` : ''}</h2></div>
      <p class="msub2">${T('Codes you wrote yourself. They show as your note, never as library knowledge.', 'أكواد كتبتها بنفسك. بتظهر كملاحظتك، مش كمعلومة من المكتبة.')}</p>
      ${n ? `<div class="mrows">${rows}</div>
      ${n > 3 ? `<button type="button" class="mact-row" id="myc-all"><span>${T('See all', 'شوف الكل')}</span><svg class="mchev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <div class="mall" id="myc-allbox" hidden>${all}</div>` : ''}
      <div class="mact">${add}</div>`
      : `<div class="mact">${add}</div>`}
    </section>`;
  }

  function bindList(root) {
    const box = root.querySelector('#myc-set');
    if (!box) return;
    const allBtn = box.querySelector('#myc-all');
    const allBox = box.querySelector('#myc-allbox');
    if (allBtn && allBox) allBtn.addEventListener('click', () => {
      allBox.hidden = !allBox.hidden;
      const lab = allBtn.querySelector('span');
      if (lab) lab.textContent = allBox.hidden ? T('See all', 'شوف الكل') : T('Hide', 'اخفيهم');
    });
    box.querySelectorAll('[data-myc-edit]').forEach((b) => b.addEventListener('click', () => {
      SAD.myCodes._edit = b.getAttribute('data-myc-edit');
      if (SAD.nav) SAD.nav('#/discover'); else location.hash = '#/discover';
      if (SAD.render) SAD.render();
    }));
    box.querySelectorAll('[data-myc-del]').forEach((b) => b.addEventListener('click', async () => {
      const c = b.getAttribute('data-myc-del');
      if (!window.confirm(T('Delete your note for ' + c + '?', 'نمسح ملاحظتك عن ' + c + '؟'))) return;
      remove(c);
      if (SAD.toast) SAD.toast(T('Deleted', 'اتمسح'));
      if (SAD.render) SAD.render();
    }));
  }

  function hook(name, html, bind) {
    const v = SAD.views && SAD.views[name];
    if (!v || v.__mycHooked) return;
    const w = function (root) {
      v.call(this, root);
      try { root.insertAdjacentHTML('beforeend', html()); bind(root); } catch (e) { SAD.softFail('my-codes card render', e); }
    };
    w.__mycHooked = true;
    SAD.views[name] = w;
  }

  function boot() {
    hook('discover', formCard, bindForm);
    hook('more', listCard, bindList);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  SAD.myCodes = {
    list, find, save, remove, card,
    /* the form and the saved list are also the body of the «أكوادك المضافة» screen, so the screen
       draws the same markup and binds the same handlers instead of a second copy */
    formCard, listCard, bindForm, bindList,
    inLibrary: inLib
  };
})();
