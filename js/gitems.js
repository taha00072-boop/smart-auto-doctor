/* Small items: search a fault code on the web, and Arabic labels in the audit log. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T, $ = SAD.$, esc = SAD.esc, V = SAD.views;
  const ACT = {
    'Disconnect': 'قطع الاتصال', 'Full scan': 'فحص كامل', 'Read DTCs': 'قراءة الأكواد', 'Clear DTCs (mode 04)': 'مسح الأكواد',
    'Mode 06 read': 'قراءة مود ٦', 'Readiness read': 'قراءة الجاهزية', 'ECU health check': 'فحص صحة الكمبيوتر',
    'License activated': 'تفعيل الترخيص', 'License removed': 'إزالة الترخيص', 'License removed by server': 'السيرفر أزال الترخيص',
    'Repair logged': 'تسجيل إصلاح', 'Vehicle deleted': 'حذف عربية', 'Verification test result': 'نتيجة اختبار تحقق'
  };
  SAD.auditLabel = function (a) {
    if (SAD.lang !== 'ar') return a;
    if (ACT[a]) return ACT[a];
    let m = /^Connect \((.*)\)$/.exec(a); if (m) return 'اتصال (' + m[1] + ')';
    m = /^Bidirectional test: (.*)$/.exec(a); if (m) return 'اختبار تحكم: ' + m[1];
    m = /^Write actions (.*)$/.exec(a); if (m) return 'أوامر كتابة ' + m[1];
    return a;
  };
  /* web search for a code: opens the browser, the app itself has no internet */
  function searchRow(code) {
    const v = SAD.vehicle(); const car = v ? [v.make, v.model, v.year].filter(Boolean).join(' ') : '';
    const q = [code, car, 'fault code'].filter(Boolean).join(' ');
    return `<div class="row wrap noprint" style="margin-top:.5rem"><a class="btn sm" target="_blank" rel="noopener noreferrer" href="https://www.google.com/search?q=${encodeURIComponent(q)}">${T('Search the web for ' + code, 'دوّر على ' + code + ' على النت')}</a><span class="muted small">${T('Opens your browser. The app itself stays offline.', 'بيفتح المتصفح. التطبيق نفسه بيفضل من غير نت.')}</span></div>`;
  }
  const orig = V.diagnose;
  V.diagnose = function (root, arg) {
    orig(root, arg); if (!SAD.session) return;
    SAD.$$('details.dtc', root).forEach((el) => { const b = el.querySelector('.dbody'); const c = (el.querySelector('.code') || {}).textContent; if (b && c) b.insertAdjacentHTML('beforeend', searchRow(c.trim())); });
  };
  const origAudit = V.audit;
  V.audit = function (root) {
    origAudit(root);
    if (SAD.lang !== 'ar') return;
    const rows = SAD.db.audit.slice().reverse();
    SAD.$$('tbody tr', root).forEach((tr, i) => { const cell = tr.children[4]; if (cell && rows[i]) cell.textContent = SAD.auditLabel(rows[i].action); });
  };
})();
