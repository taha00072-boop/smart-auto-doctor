/* Paper, cut into real A4 pages.
   The owner asked for a frame on every sheet with the page number inside it. The browser cannot count
   pages for a stylesheet: Chrome has no page counter for @page margin boxes. So the sheet is measured
   and cut into page boxes here, once, at print time, and each box carries its own frame and its own
   «صفحة ن من م» at the foot. Content is measured inside a box of exactly the printed size, with the
   same type scale the print stylesheet uses, so what is measured is what comes out on paper. */
(function () {
  const SAD = window.SAD || (window.SAD = {});

  function num(n) {
    return SAD.lang === 'ar' && SAD.arNum ? SAD.arNum(n) : String(n);
  }

  /* one printed page: frame, a body that is exactly the printable height, and the page number at the
     foot inside the frame. The sheet keeps its own .report class inside the body so the sheet's own
     typography applies on paper as it does on screen. */
  /* a sheet with no workshop line gets no band: the frame closes at the top and the body starts
     higher, so an empty band never prints as a blank strip */
  let NOBAND = false;

  function newPage(wrap, cls) {
    const p = document.createElement('div'); p.className = 'page' + (NOBAND ? ' noband' : '');
    const f = document.createElement('div'); f.className = 'pframe';
    const holder = document.createElement('div'); holder.className = 'pbody';
    const b = document.createElement('div'); b.className = cls || 'report';
    const t = document.createElement('div'); t.className = 'pfoot';
    holder.appendChild(b);
    p.appendChild(f); p.appendChild(holder); p.appendChild(t);
    wrap.appendChild(p);
    return { p, b, holder, t };
  }

  function fits(box) { return box.scrollHeight <= box.clientHeight + 1; }

  /* a table taller than the page is cut between rows, and the header row is repeated on every part */
  function splitTable(table, state) {
    const head = table.querySelector('thead');
    const rows = Array.from(table.querySelectorAll('tbody tr'));
    if (!rows.length) return;
    const make = () => {
      const t = document.createElement('table');
      t.className = table.className;
      if (head) t.appendChild(head.cloneNode(true));
      const tb = document.createElement('tbody');
      t.appendChild(tb);
      state.cur.b.appendChild(t);
      return tb;
    };
    let tb = make();
    rows.forEach((r) => {
      tb.appendChild(r);
      if (!fits(state.cur.holder)) {
        tb.removeChild(r);
        state.cur = newPage(state.wrap, state.cls);
        tb = make();
        tb.appendChild(r);
      }
    });
  }

  /* a block taller than a whole page is cut between its children, and the wrapper is repeated on the
     next page so the shape of the sheet survives the cut */
  function splitBlock(node, state) {
    let shell = node.cloneNode(false);
    state.cur.b.appendChild(shell);
    Array.from(node.childNodes).forEach((c) => {
      if (c.nodeType === 3 && !c.textContent.trim()) return;
      shell.appendChild(c);
      if (fits(state.cur.holder)) return;
      shell.removeChild(c);
      state.cur = newPage(state.wrap, state.cls);
      shell = node.cloneNode(false);
      state.cur.b.appendChild(shell);
      shell.appendChild(c);
      if (!fits(state.cur.holder) && c.nodeType === 1 && c.children.length && c.tagName !== 'TABLE') {
        shell.removeChild(c);
        splitBlock(c, state);
      }
    });
  }

  SAD.paperize = function () {
    if (document.documentElement.classList.contains('paperizing')) return 0;
    const src = document.querySelector('#print-root .report') || document.querySelector('#view .report') || document.querySelector('.report');
    if (!src) return 0;

    const root = document.createElement('div');
    root.id = 'paper-root';
    const wrap = document.createElement('div');
    wrap.className = 'paperwrap';
    root.appendChild(wrap);
    document.body.appendChild(root);
    document.documentElement.classList.add('paperizing');

    const sheet = src.cloneNode(true);
    sheet.removeAttribute('id');
    sheet.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));

    /* the workshop line leaves the body and becomes the frame's header band, so every sheet the app
       prints starts the same way: the workshop inside the frame, a rule under it, the sheet below. */
    const bandSrc = (() => {
      const a = sheet.querySelector('.rep-shop');
      if (a && a.textContent.trim()) return a;
      const b = sheet.querySelector('.whead');
      return b && b.textContent.trim() ? b : null;
    })();
    NOBAND = !bandSrc;
    /* it leaves the sheet before the sheet is measured: the band is outside the body, so counting it
       inside would split the sheet a line too early */
    if (bandSrc) bandSrc.remove();

    const state = { wrap, cls: src.className, cur: newPage(wrap, src.className) };
    /* a page that is mostly white reads as a broken document, so a block is split at its rows or its
       items to fill the page it started on. A short block is moved whole instead, because splitting
       something that would have fitted on the next page reads worse than a small gap. */
    const put = (node) => {
      state.cur.b.appendChild(node);
      if (fits(state.cur.holder)) return;
      state.cur.b.removeChild(node);
      const h = node.getBoundingClientRect ? node.getBoundingClientRect().height : 0;
      const pageH = state.cur.holder.clientHeight || 1;
      const splittable = !(h > 0 && h < pageH * 0.4);
      if (splittable && node.nodeType === 1 && node.tagName === 'TABLE' && node.querySelectorAll('tbody tr').length > 1) {
        splitTable(node, state); return;
      }
      if (splittable && node.nodeType === 1 && node.children.length > 1) {
        splitBlock(node, state); return;
      }
      state.cur = newPage(wrap, state.cls);
      state.cur.b.appendChild(node);
      if (!fits(state.cur.holder) && node.nodeType === 1 && node.children.length) {
        state.cur.b.removeChild(node);
        if (node.tagName === 'TABLE') splitTable(node, state); else splitBlock(node, state);
      }
    };

    Array.from(sheet.childNodes).forEach((n) => {
      /* blank text between blocks carries nothing onto paper */
      if (n.nodeType === 3 && !n.textContent.trim()) return;
      put(n);
    });

    const pages = Array.from(wrap.querySelectorAll('.page'));
    /* a heading alone at the foot of a page is an orphan: it moves to the page it belongs to */
    for (let i = 0; i < pages.length - 1; i++) {
      const body = pages[i].querySelector('.pbody');
      const last = body.lastElementChild;
      if (!last) continue;
      const leaf = last.lastElementChild && /^H[1-4]$/.test(last.lastElementChild.tagName) ? last.lastElementChild : last;
      if (/^H[1-4]$/.test(leaf.tagName)) {
        const next = pages[i + 1].querySelector('.pbody');
        (next.firstElementChild || next).insertBefore(leaf, (next.firstElementChild || next).firstChild);
      }
    }
    const all = Array.from(wrap.querySelectorAll('.page'));
    const total = all.length;
    /* the band repeats on every page the sheet runs to, so page two is still the workshop's paper */
    if (bandSrc) {
      all.forEach((p, i) => {
        const band = document.createElement('div');
        band.className = 'pband';
        band.appendChild(i === 0 ? bandSrc : bandSrc.cloneNode(true));
        p.querySelector('.pframe').appendChild(band);
      });
    }
    all.forEach((p, i) => {
      p.querySelector('.pfoot').textContent = (SAD.lang === 'ar' ? 'صفحة ' : 'Page ') + num(i + 1) + (SAD.lang === 'ar' ? ' من ' : ' of ') + num(total);
    });
    return total;
  };

  SAD.unpaperize = function () {
    const root = document.getElementById('paper-root');
    if (root && root.parentNode) root.remove();
    document.documentElement.classList.remove('paperizing');
  };

  window.addEventListener('beforeprint', () => { try { SAD.paperize(); } catch (e) { SAD.unpaperize(); } });
  window.addEventListener('afterprint', () => { try { SAD.unpaperize(); } catch (e) {} });
})();
