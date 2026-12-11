/* One notice from the panel, shown once per device. No accounts, no push, no new request:
   the "seen" flag rides on the next ordinary license check as p_seen_notice (js/license-client.js).
   The panel's level is what a person sees before he reads a word: gold is routine, amber is a
   warning, red is important. Only «مهم» makes a sound, and only while the app is open. */
(function () {
  'use strict';
  const SAD = (window.SAD = window.SAD || {});
  const L = (en, ar) => (SAD.T ? SAD.T(en, ar) : ar);
  /* info is exactly what this dialog has always looked like: nothing here makes a routine notice
     quieter, it only makes the other two louder. The action button stays the app's one gold button
     at every level, so «مهم» never looks like a destructive action. */
  const LEVELS = {
    info: { border: '1px solid #f5d24a55', bg: '#0f1524', title: '#f5d24a', chip: '', chipBg: '', chipInk: '', sound: null },
    warn: { border: '1px solid #ffb74d77', bg: '#0f1524', title: '#ffb74d', chip: L('Warning', 'تنبيه'), chipBg: '#3a2a12', chipInk: '#ffb74d', sound: null },
    critical: { border: '2px solid #ef5350', bg: '#2a1113', title: '#ffb4b2', chip: L('Important', 'مهم'), chipBg: '#3a1717', chipInk: '#ff8a8a', sound: 'bad' }
  };
  SAD.showNotice = function (notice, key) {
    if (!notice || !notice.id) return;
    try { if (localStorage.getItem('sad.notice.' + notice.id)) return; } catch (e) { /* silent: storage is optional: private mode or a full quota must not stop the screen */ }
    const lv = LEVELS[notice.level] || LEVELS.info;
    const wrap = document.createElement('div');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000a;display:flex;align-items:flex-end;justify-content:center;padding:1rem';
    const card = document.createElement('div');
    card.style.cssText = 'background:' + lv.bg + ';color:#e9edf7;border:' + lv.border + ';border-radius:14px;padding:1rem;max-width:440px;width:100%;font:16px/1.6 system-ui,Tahoma,sans-serif';
    /* the level also says its name in words, so it is not carried by colour alone */
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;gap:.5rem;margin-bottom:.4rem';
    const h = document.createElement('strong');
    h.textContent = notice.title || '';
    h.setAttribute('dir', 'auto');
    h.style.cssText = 'color:' + lv.title;
    head.appendChild(h);
    if (lv.chip) {
      const c = document.createElement('span');
      c.textContent = lv.chip;
      c.style.cssText = 'flex:none;font-size:11px;font-weight:800;padding:2px 9px;border-radius:999px;background:' + lv.chipBg + ';color:' + lv.chipInk;
      head.appendChild(c);
    }
    card.appendChild(head);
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
      } catch (e) { /* silent: a seen-marker: the worst case is the notice appears once more */ }
    };
    card.appendChild(b); card.appendChild(ok);
    wrap.appendChild(card);
    document.body.appendChild(wrap);
    /* Only «مهم» speaks. Audio is optional at every level: if the phone refuses it, the setting is
       off, or the page has no sound module at all, the notice still shows and nothing throws. */
    if (lv.sound) { try { if (SAD.beep) SAD.beep(lv.sound); } catch (e) { /* silent: a beep: sound is a courtesy */ } }
  };
})();
