/* One tap to a real PDF file, inside the installed Android app only.
   The page cannot make a PDF: the shell draws the sheet it is showing into a PDF and opens the
   share sheet with the file. On the web this is simply unavailable and every screen keeps the
   print dialog, which is the only PDF the browser itself can make. */
(function () {
  const SAD = window.SAD;
  const native = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const plugin = () => (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PdfShare) || null;

  SAD.pdfShare = {
    /* true only where the native side is really there, so a web build never shows the button */
    available: () => !!(native() && plugin()),
    async send(name, title) {
      const p = plugin();
      if (!native() || !p) return { ok: false, why: 'web' };
      try { return await p.shareSheet({ name: name || 'sheet', title: title || 'PDF' }); }
      catch (e) { return { ok: false, why: 'native', message: String((e && e.message) || e) }; }
    }
  };
})();
