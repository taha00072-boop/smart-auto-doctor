/* Report identity and sharing.
   Every report gets a number that belongs to the shop, not to the app: two reports from the same
   workshop never look the same, and the number stays with the scan once it is given, so the paper in
   the customer's hand and the file on the phone carry the same one.
   Sharing uses Web Share Level 2 where the browser has it (Android Chrome does, so a technician can
   send the file straight to WhatsApp), and falls back to a download, then to print. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const T = SAD.T, esc = SAD.esc;

  function pad(n) { return String(n).padStart(2, '0'); }
  /* a short stable tag from the scan id, so the same scan always gets the same suffix */
  function tag(id) {
    let h = 0; const s = String(id || '');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h.toString(36).toUpperCase().slice(-4).padStart(4, '0');
  }
  function numberFor(scan, set) {
    if (scan.reportNo) return scan.reportNo;
    const d = new Date(scan.ts || Date.now());
    const shop = String((set && set.workshop) || '').trim().slice(0, 3).toUpperCase();
    const prefix = shop ? shop.replace(/[^A-Z0-9]/g, '') || 'SAD' : 'SAD';
    scan.reportNo = prefix + '-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + tag(scan.id);
    return scan.reportNo;
  }
  function identity(scan, vehicle, set) {
    set = set || SAD.db.settings || {};
    return {
      no: numberFor(scan, set),
      date: SAD.fmtDate(scan.ts || Date.now()),
      shop: set.workshop || T('Smart Auto Doctor', 'Smart Auto Doctor'),
      technician: set.technician || '', phone: set.phone || '',
      car: SAD.vehicleLabel(vehicle || {}), vin: (scan && scan.vin) || (vehicle && vehicle.vin) || '',
      simulated: !!(scan && scan.simulated)
    };
  }
  function headHtml(idn) {
    return `<header class="rep-head"><div><b>${esc(idn.shop)}</b>${idn.technician ? ' · ' + esc(idn.technician) : ''}${idn.phone ? ' · ' + esc(idn.phone) : ''}</div>
      <div class="rep-no">${T('Report', 'تقرير')} <bdi><b>${esc(idn.no)}</b></bdi> · ${esc(idn.date)}</div>
      <div>${esc(idn.car)}${idn.vin ? ' · VIN ' + esc(idn.vin) : ''}</div>
      ${idn.simulated ? `<div class="sim">${T('SIMULATED DATA: demo mode, not a real car.', 'بيانات محاكاة: وضع التجربة، مش عربية حقيقية.')}</div>` : ''}</header>`;
  }

  /* A self-contained document: no external files, no network, opens on any phone and prints cleanly. */
  function documentHtml(title, bodyHtml, idn) {
    const dir = SAD.lang === 'ar' ? 'rtl' : 'ltr';
    return `<!doctype html><html lang="${SAD.lang}" dir="${dir}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} ${esc(idn ? idn.no : '')}</title>
<style>
@page{margin:14mm}
body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#14161a;background:#fff;margin:0;padding:16px;line-height:1.6}
h1{font-size:20px;margin:0 0 6px}h2{font-size:15px;margin:20px 0 6px;border-bottom:1px solid #d8dbe0;padding-bottom:4px}
h3{font-size:14px;margin:14px 0 4px}h4{font-size:13px;margin:12px 0 3px}
.rep-head{border-bottom:2px solid #14161a;padding-bottom:8px;margin-bottom:12px;font-size:12px}
.rep-head b{font-size:15px}.rep-no{margin-top:4px}.sim{margin-top:6px;font-weight:700;color:#8a5a00}
table{width:100%;border-collapse:collapse;font-size:12px;margin:6px 0}th,td{border:1px solid #d8dbe0;padding:4px 6px;text-align:start}
th{background:#f2f3f5}.small{font-size:12px}.muted{color:#5a6068}
.card{border:1px solid #d8dbe0;border-radius:8px;padding:10px;margin:10px 0}
ul.plain{padding-inline-start:18px}
footer{margin-top:18px;border-top:1px solid #d8dbe0;padding-top:6px;font-size:11px;color:#5a6068}
@media print{body{padding:0}.noprint{display:none}}
</style></head><body>${bodyHtml}
<footer>${esc(idn ? idn.shop : '')} · ${T('Report', 'تقرير')} ${esc(idn ? idn.no : '')} · ${esc(idn ? idn.date : '')} · ${T('This report supports a technician; it is not a substitute for professional inspection.', 'هذا التقرير يدعم الفني ولا يغني عن فحص مهني.')}</footer></body></html>`;
  }

  function slug(s) { return String(s || 'report').replace(/[^\w\u0600-\u06FF-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'report'; }

  /* share the file, or download it, or fall back to printing. Returns which path was used. */
  async function deliver(html, filename, title) {
    const blob = new Blob([html], { type: 'text/html' });
    let file = null;
    try { file = new File([blob], filename, { type: 'text/html' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      try { await navigator.share({ files: [file], title: title }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    try {
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return 'downloaded';
    } catch (e) {}
    window.print(); return 'printed';
  }

  SAD.reportid = { numberFor, identity, headHtml, documentHtml, deliver, slug };
})();
