/* Small items: live reference bands, trips as cards. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const origLive = V.live;
  if (origLive) V.live = function (root, arg) {
    origLive(root, arg);
    const ids = (SAD.livePidList ? SAD.livePidList() : []).filter((id) => SAD.pidById(id));
    if (!ids.length) return;
    const rows = ids.map((id) => { const p = SAD.pidById(id); const w = p.warn;
      const band = w && (w[0] != null || w[1] != null) ? (w[0] != null && w[1] != null ? T('normal between ', 'طبيعي بين ') + w[0] + ' - ' + w[1] : w[1] != null ? T('alerts above ', 'بيحذّر فوق ') + w[1] : T('alerts below ', 'بيحذّر تحت ') + w[0]) : T('no reference band', 'مفيش نطاق مرجعي');
      return `<div class="acard"><div class="ac-head"><span>${esc(SAD.L(p))}</span><span class="chip ${w && (w[0] != null || w[1] != null) ? 'good' : ''}">${esc(band)} ${esc(p.unit)}</span></div></div>`; }).join('');
    root.insertAdjacentHTML('beforeend', `<section class="card"><h3>${T('Reference bands', 'النطاقات المرجعية')}</h3>${rows}<p class="muted small">${T('These are the alert bands the app uses to colour a reading, from general engine behaviour, not from your maker\'s manual. A reading outside the band is a reason to look, not a verdict.', 'دي حدود التحذير اللي التطبيق بيلوّن بيها القراءة، مأخوذة من سلوك المحرك العام مش من كتيب شركتك. القراءة برة النطاق سبب إنك تبص، مش حكم.')}</p></section>`);
  };
  V.trips = function (root) {
    const v = SAD.vehicle(); const all = (SAD.db.trips || []).filter((t) => !v || t.vehicleId === v.id).slice().reverse();
    root.innerHTML = `<h1>${T('Trips', 'الرحلات')}</h1>${all.length ? all.map((t) => `<section class="card"><div class="row between wrap"><b>${esc(SAD.fmtDate(t.ts))}</b>${t.simulated ? SAD.tagSim() : ''}</div>
      <div class="stat-row"><div class="stat"><b>${SAD.n(t.dist, 1)}</b><span>${T('km', 'كم')}</span></div><div class="stat"><b>${SAD.n(t.ev ? t.kwh : t.fuel, 2)}</b><span>${t.ev ? 'kWh' : T('litres', 'لتر')}</span></div><div class="stat"><b>${t.l100 == null ? '-' : SAD.n(t.l100, 1)}</b><span>${t.ev ? '<bdi dir="ltr">kWh/100 km</bdi>' : '<bdi dir="ltr">L/100 km</bdi>'}</span><span class="muted small" style="display:block;margin-top:2px">${t.ev ? '' : esc(T(SAD.fuelSrc(t.method).en, SAD.fuelSrc(t.method).ar))}</span></div><div class="stat"><b>${SAD.n(t.avgSpeed, 0)}</b><span>${T('avg km/h', 'متوسط كم/س')}</span></div></div>
      <div class="t-row"><span>${T('duration', 'المدة')} <b>${T(Math.round((t.dur || 0) / 60) + ' min', SAD.arCount(Math.round((t.dur || 0) / 60), {one:'دقيقة واحدة',two:'دقيقتين',few:'دقايق',many:'دقيقة'}))}</b></span>${t.stft != null ? `<span>STFT <b>${SAD.n(t.stft, 1)}%</b></span>` : ''}${t.ltft != null ? `<span>LTFT <b>${SAD.n(t.ltft, 1)}%</b></span>` : ''}</div></section>`).join('') : `<div class="card empty"><p>${T('No trips recorded yet. Start a trip on the Fuel screen while you drive, and it lands here as a card.', 'مفيش رحلات مسجلة. ابدأ رحلة من شاشة الوقود وإنت سايق، وهتنزل هنا كارت.')}</p></div>`}`;
  };
  SAD.addTile('trips', 'car', 'Trips', 'الرحلات', 'Every drive as a card', 'كل مشوار كارت', 11);
})();
