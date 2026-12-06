/* One notice from the panel, shown once per device. No accounts, no push, no new request:
   the "seen" flag rides on the next ordinary license check as p_seen_notice (js/license-client.js). */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  SAD.showNotice = function (notice, key) {
    if (!notice || !notice.id) return;
    try { if (localStorage.getItem('sad.notice.' + notice.id)) return; } catch (e) {}
    const wrap = document.createElement('div');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000a;display:flex;align-items:flex-end;justify-content:center;padding:1rem';
    const card = document.createElement('div');
    card.style.cssText = 'background:#0f1524;color:#e9edf7;border:1px solid #f5d24a55;border-radius:14px;padding:1rem;max-width:440px;width:100%;font:16px/1.6 system-ui,Tahoma,sans-serif';
    const h = document.createElement('strong');
    h.textContent = notice.title || '';
    h.setAttribute('dir', 'auto');
    h.style.cssText = 'display:block;color:#f5d24a;margin-bottom:.4rem';
    const b = document.createElement('p');
    b.textContent = notice.body || '';
    b.setAttribute('dir', 'auto');
    b.style.margin = '0 0 .9rem';
    const ok = document.createElement('button');
    ok.textContent = 'تمام';
    ok.style.cssText = 'width:100%;padding:.7rem;border-radius:10px;border:0;background:#f5d24a;color:#141414;font:inherit;font-weight:700;cursor:pointer';
    ok.onclick = function () {
      wrap.remove();
      try {
        localStorage.setItem('sad.notice.' + notice.id, '1');
        /* the next license check tells the panel it was seen: same request, one extra integer field */
        localStorage.setItem('sad.notice.pending', String(notice.id));
      } catch (e) {}
    };
    card.appendChild(h); card.appendChild(b); card.appendChild(ok);
    wrap.appendChild(card);
    document.body.appendChild(wrap);
  };
})();
