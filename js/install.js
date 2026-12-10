/* Install: the app asks to be put on the home screen itself, instead of sending the user
   into the browser's menu. Android/desktop Chrome fires beforeinstallprompt and we call it;
   iPhone Safari has no such event, so there we show the two steps Safari actually needs.
   Nothing appears once the app is already running from the home screen. */
(function () {
  const SAD = window.SAD, T = SAD.T, esc = SAD.esc;
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M12 3l-4 4M12 3l4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const EXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11M12 14l-4-4M12 14l4-4M4 18v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const st = { evt: null, installed: false };
  const mm = (q) => { try { return window.matchMedia(q).matches; } catch (e) { return false; } };
  const standalone = () => st.installed || navigator.standalone === true || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || mm('(display-mode: minimal-ui)');
  const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  /* a link opened inside WhatsApp, Facebook, Instagram, Line, TikTok or any Android WebView:
     there is no install there and no microphone either, so we send the user to the real browser
     instead of pretending the install button can work. On iOS there is nothing to download:
     Safari is already on the phone and it is the one that can install the app. */
  const inApp = () => {
    const ua = navigator.userAgent || '';
    if (/WhatsApp|FBAN|FBAV|Instagram|Line\/|TikTok|Twitter|Snapchat|Pinterest|MicroMessenger/i.test(ua)) return true;
    if (/;\s*wv[);]/.test(ua)) return true;
    if (ios() && !/Safari\//.test(ua)) return true;
    return false;
  };
  const browserName = () => ios() ? T('Safari', 'سفاري') : T('Chrome', 'كروم');

  /* Inside the installed app there is nothing to install, and the open-in-Chrome advice is wrong
     there: the WebView user agent carries wv, so the in-app-browser test below would fire and tell
     a person who already installed the app to go and install it. */
  const nativeApp = () => { try { const c = window.Capacitor; return !!(c && c.isNativePlatform && c.isNativePlatform()); } catch (e) { return false; } };

  SAD.isNativeApp = nativeApp;

  SAD.install = {
    get available() { return !nativeApp() && !standalone(); },
    /* the home button and the row on the More page share this one piece of markup */
    bar(kind) {
      if (nativeApp() || standalone()) return '';
      if (inApp()) {
        const lb = ios() ? T('Open in Safari', 'افتح الرابط في سفاري') : T('Open in Chrome', 'افتح في كروم');
        const sb = T('Install and the microphone only work there', 'التثبيت والمايك بيشتغلوا هناك بس');
        if (kind === 'row') return `<button type="button" class="inst-row" data-openbrowser>${EXT}<span class="it"><b>${lb}</b><small>${sb}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
        return `<button type="button" class="inst" data-openbrowser>${EXT}<span>${lb}</span></button>`;
      }
      const label = T('Install the app', 'ثبّت التطبيق');
      const sub = T('On your home screen, one tap away', 'على شاشتك الرئيسية، بعيد بضغطة');
      if (kind === 'row') return `<button type="button" class="inst-row" data-install>${DL}<span class="it"><b>${label}</b><small>${sub}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
      return `<button type="button" class="inst" data-install>${DL}<span>${label}</span></button>`;
    },
    async run() {
      SAD.beep && SAD.beep('tap');
      const e = st.evt;
      if (e) {
        st.evt = null;
        try { await e.prompt(); const c = await e.userChoice; if (c && c.outcome === 'accepted') { st.installed = true; SAD.render && SAD.render(); return; } } catch (err) {}
      }
      SAD.install.sheet();
    },
    /* the in-app case: how to get out of WhatsApp's own browser into the real one */
    browserSheet() {
      if (document.querySelector('.inst-bg')) return;
      const steps = ios()
        ? [[SHARE, T('Tap the share button at the bottom', 'دوس على زرار المشاركة اللي تحت')], ['2', T('Choose "Open in Safari"', 'اختار «فتح في سفاري»')]]
        : [['1', T('Tap the three dots at the top', 'دوس على النقط الثلاثة اللي فوق')], ['2', T('Choose "Open in browser" or "Open in Chrome"', 'اختار «فتح في المتصفح» أو «فتح في كروم»')]];
      const bg = document.createElement('div');
      bg.className = 'inst-bg';
      bg.innerHTML = `<div class="inst-sheet" role="dialog" aria-modal="true" aria-label="${esc(T('Open in your browser', 'افتح في المتصفح'))}">
        <div class="is-h"><b>${esc(T('Open in ' + browserName(), 'افتح في ' + browserName()))}</b><button type="button" class="is-x" data-inst-close aria-label="${esc(T('Close', 'إغلاق'))}">×</button></div>
        <p class="is-note">${esc(T('Install and the microphone only work in the real browser, not inside this one.', 'التثبيت والمايك بيشتغلوا في المتصفح نفسه بس، مش جوه المتصفح اللي فتحته منه.'))}</p>
        <ol class="is-steps">${steps.map(([ic, txt]) => `<li><i>${ic}</i><span>${esc(txt)}</span></li>`).join('')}</ol>
        <button type="button" class="inst wide-inst" data-copy>${esc(T('Copy the link', 'انسخ الرابط'))}</button>
      </div>`;
      document.body.appendChild(bg);
      const close = () => { if (bg.isConnected) { bg.remove(); SAD.sheetClosed?.(close); } };
      SAD.sheetOpened?.(close);
      bg.addEventListener('click', async (ev) => {
        if (ev.target === bg || ev.target.closest('[data-inst-close]')) { close(); return; }
        const cp = ev.target.closest('[data-copy]');
        if (cp) {
          const url = location.href;
          try { await navigator.clipboard.writeText(url); } catch (e) { const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) {} ta.remove(); }
          cp.textContent = T('Link copied', 'اتنسخ الرابط'); cp.classList.add('ok');
        }
      });
    },
    sheet() {
      if (document.querySelector('.inst-bg')) return;
      const steps = ios()
        ? [[SHARE, T('Tap the share button in Safari', 'دوس على زرار المشاركة في سفاري')], ['2', T('Choose "Add to Home Screen"', 'اختار «إضافة إلى الشاشة الرئيسية»')], ['3', T('Tap "Add"', 'دوس «إضافة»')]]
        : [['1', T('Open the browser menu', 'افتح قائمة المتصفح')], ['2', T('Choose "Install app" or "Add to Home Screen"', 'اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»')], ['3', T('Confirm', 'أكّد')]];
      const bg = document.createElement('div');
      bg.className = 'inst-bg';
      bg.innerHTML = `<div class="inst-sheet" role="dialog" aria-modal="true" aria-label="${esc(T('Install the app', 'ثبّت التطبيق'))}">
        <div class="is-h"><b>${T('Install the app', 'ثبّت التطبيق')}</b><button type="button" class="is-x" data-inst-close aria-label="${esc(T('Close', 'إغلاق'))}">×</button></div>
        <ol class="is-steps">${steps.map(([ic, txt]) => `<li><i>${ic}</i><span>${esc(txt)}</span></li>`).join('')}</ol>
        <button type="button" class="inst wide-inst" data-inst-close>${T('Got it', 'تمام')}</button>
      </div>`;
      document.body.appendChild(bg);
      const close = () => { if (bg.isConnected) { bg.remove(); SAD.sheetClosed?.(close); } };
      SAD.sheetOpened?.(close);
      bg.addEventListener('click', (ev) => { if (ev.target === bg || ev.target.closest('[data-inst-close]')) close(); });
    }
  };

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); st.evt = e; if (SAD.currentRoute && SAD.currentRoute() === 'home') SAD.render && SAD.render(); });
  window.addEventListener('appinstalled', () => { st.installed = true; SAD.render && SAD.render(); });
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-install]'); if (b) { e.preventDefault(); SAD.install.run(); return; } const o = e.target.closest && e.target.closest('[data-openbrowser]'); if (o) { e.preventDefault(); SAD.beep && SAD.beep('tap'); SAD.install.browserSheet(); } });
})();
