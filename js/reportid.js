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
  /* The prefix is the workshop's initials when a workshop profile exists, and the product prefix when
     there is none. Initials are the first letter of each of the first three words, Latin or Arabic. */
  function initials(name) {
    const words = String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 3);
    const clean = words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
    let letters = clean.map((w) => w.charAt(0)).join('').toUpperCase();
    if (letters.length < 2 && clean[0]) letters = clean[0].slice(0, 2).toUpperCase();
    /* the number has to stay one readable run: Arabic initials glued to Latin digits reverse in an RTL
       line, so a prefix that is not Latin is not used. An Arabic workshop gets the product prefix. */
    return /^[A-Z0-9]+$/.test(letters) ? letters : '';
  }
  function numberFor(scan, set) {
    if (scan.reportNo) return scan.reportNo;
    const d = new Date(scan.ts || Date.now());
    const prefix = initials(set && set.workshop) || 'SAD';
    scan.reportNo = prefix + '-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + tag(scan.id);
    return scan.reportNo;
  }
  function identity(scan, vehicle, set) {
    set = set || SAD.db.settings || {};
    return {
      no: numberFor(scan, set),
      date: SAD.fmtReportDate ? (SAD.fmtReportDate(scan.ts || Date.now()).day + ' · ' + SAD.fmtReportDate(scan.ts || Date.now()).time) : SAD.fmtDate(scan.ts || Date.now()),
      shop: set.workshop || T('Smart Auto Doctor', 'Smart Auto Doctor'),
      technician: set.technician || '', phone: set.phone || '',
      car: SAD.vehicleLabel(vehicle || {}), vin: (scan && scan.vin) || (vehicle && vehicle.vin) || '',
      simulated: !!(scan && scan.simulated)
    };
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
/* an unlicensed copy carries the mark on the paper as well as on the screen */
.wm{position:fixed;top:42%;left:0;right:0;text-align:center;font-size:clamp(16px,5.6vw,26px);font-weight:800;letter-spacing:.04em;color:rgba(0,0,0,.12);white-space:nowrap;transform:rotate(-18deg);pointer-events:none;z-index:5}
td.dcode{white-space:nowrap}
/* a five-column table cannot hold a code, a severity and a meaning on a phone:
   under 560 every row becomes its own card, exactly as on the screen */
@media (max-width:560px){
 .ftab,.rtab{display:block;width:auto}
 .ftab thead,.rtab thead{display:none}
 .ftab tbody,.rtab tbody{display:block}
 .ftab tr,.rtab tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 6px;border:1px solid #d8dbe0;border-radius:8px;padding:6px 8px;margin:6px 0}
 .ftab td,.rtab td{display:block;border:0;padding:1px 0;text-align:start;overflow-wrap:break-word;word-break:normal;min-width:0}
 .ftab td.dcode{font-size:15px;font-weight:800;white-space:nowrap}
 .ftab td.dsev,.ftab td.dstatus{text-align:end;white-space:nowrap}
 .ftab td.dmeaning{grid-column:1/-1}
 .ftab td[data-label]::before,.rtab td[data-label]::before{content:attr(data-label) ": ";color:#555;font-weight:600}
 .ftab td.dcode::before,.ftab td.dsev::before,.rtab td:first-child::before{content:''}
 .rtab td:first-child{grid-column:1/-1;font-weight:600}
 .rtab td.pid{white-space:nowrap}
}
@media print{body{padding:0}.noprint{display:none}}
</style></head><body>${bodyHtml}
<footer>${esc(idn ? idn.shop : '')} · ${T('Report', 'تقرير')} ${esc(idn ? idn.no : '')} · ${esc(idn ? idn.date : '')} · ${T('This report supports a technician; it is not a substitute for professional inspection.', 'هذا التقرير يدعم الفني ولا يغني عن فحص مهني.')}</footer></body></html>`;
  }

  function slug(s) { return String(s || 'report').replace(/[^\w\u0600-\u06FF-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'report'; }

  /* share the file, or download it, or fall back to printing. Returns which path was used. */
  async function deliver(html, filename, title) {
    const blob = new Blob([html], { type: 'text/html' });
    let file = null;
    try { file = new File([blob], filename, { type: 'text/html' }); } catch (e) { /* silent: capability check: the caller tests the result for null */ }
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      try { await navigator.share({ files: [file], title: title }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    try {
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return 'downloaded';
    } catch (e) { SAD.softFail('report download', e); }
    const sheet = document.querySelector('.report');
    if (sheet && SAD.printSheet) { SAD.printSheet(sheet.cloneNode(true)); return 'printed'; }
    return 'failed';
  }

  SAD.reportid = { numberFor, identity, documentHtml, deliver, slug, initials };
})();
