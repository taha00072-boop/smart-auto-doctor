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

  /* every text node inside a block, in reading order */
  function textNodesOf(el) {
    const out = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let n; while ((n = w.nextNode())) out.push(n);
    return out;
  }

  /* a block that is a run of text, not a container of other blocks: the kind of block that may be cut
     between two lines so a page fills to its last line */
  function isTextBlock(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.classList.contains('rep-foot') || el.classList.contains('sign') || el.hasAttribute('data-keep')) return false;
    if (el.tagName === 'P' || el.tagName === 'LI' || el.tagName === 'TD') return true;
    if (el.tagName === 'DIV') return !el.querySelector('p,ul,ol,dl,table,h1,h2,h3,h4,div,section,header');
    return false;
  }

  /* how many characters of this block still fit on the page it sits on. -1 when not one line fits */
  function splitTextAt(el, holder) {
    const nodes = textNodesOf(el);
    const total = nodes.reduce((a, n) => a + n.nodeValue.length, 0);
    if (!nodes.length || !total) return -1;
    const cs = getComputedStyle(holder);
    const limit = holder.getBoundingClientRect().bottom - (parseFloat(cs.paddingBottom) || 0) - 1;
    const at = (k) => {
      let left = k;
      for (const n of nodes) { const L = n.nodeValue.length; if (left <= L) return [n, left]; left -= L; }
      const last = nodes[nodes.length - 1]; return [last, last.nodeValue.length];
    };
    const bottomAt = (k) => {
      if (k <= 0) return -Infinity;
      const [n, o] = at(k);
      const r = document.createRange();
      r.setStart(nodes[0], 0); r.setEnd(n, o);
      const rects = r.getClientRects();
      return rects.length ? rects[rects.length - 1].bottom : -Infinity;
    };
    let lo = 1, hi = total, best = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (bottomAt(mid) <= limit) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    if (best < 1) return -1;
    const flat = nodes.map((n) => n.nodeValue).join('');
    let cut = best;
    /* a word is never cut in half: the cut steps back to the space before it */
    if (cut < flat.length && !/\s/.test(flat.charAt(cut))) {
      const sp = flat.lastIndexOf(' ', cut);
      if (sp > 0 && cut - sp < 40) cut = sp + 1;
    }
    return cut;
  }

  /* where the last few lines of a block begin, in characters. -1 when the block is too short to give
     any away */
  function tailCut(el, maxLines) {
    const nodes = textNodesOf(el);
    const total = nodes.reduce((a, n) => a + n.nodeValue.length, 0);
    if (!nodes.length || !total) return -1;
    const at = (k) => {
      let left = k;
      for (const n of nodes) { const L = n.nodeValue.length; if (left <= L) return [n, left]; left -= L; }
      const l = nodes[nodes.length - 1]; return [l, l.nodeValue.length];
    };
    const linesFrom = (k) => {
      const [n, o] = at(k);
      const r = document.createRange();
      r.setStart(n, o);
      r.setEnd(nodes[nodes.length - 1], nodes[nodes.length - 1].nodeValue.length);
      return r.getClientRects().length;
    };
    let lo = 0, hi = total, best = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (linesFrom(mid) <= maxLines) { best = mid; hi = mid - 1; } else lo = mid + 1;
    }
    if (best <= 0 || best >= total) return -1;
    const flat = nodes.map((n) => n.nodeValue).join('');
    let cut = best;
    if (cut < flat.length && !/\s/.test(flat.charAt(cut))) {
      const sp = flat.lastIndexOf(' ', cut);
      if (sp > 0 && cut - sp < 40) cut = sp + 1;
    }
    return cut;
  }

  /* cut a block at a character count, keeping the markup on both sides. Null when a side comes out
     empty, because half a bold label or an empty wrapper reads as a defect on paper. */
  function cutBlock(el, cut) {
    const right = el.cloneNode(true);
    const l = textNodesOf(el), r = textNodesOf(right);
    let acc = 0, i = 0;
    for (; i < l.length; i++) {
      const L = l[i].nodeValue.length;
      if (acc + L < cut) { r[i].nodeValue = ''; acc += L; continue; }
      const keep = Math.max(0, cut - acc);
      l[i].nodeValue = l[i].nodeValue.slice(0, keep);
      r[i].nodeValue = r[i].nodeValue.slice(keep);
      i++;
      break;
    }
    for (; i < l.length; i++) l[i].nodeValue = '';
    if (!el.textContent.trim() || !right.textContent.trim()) return null;
    return right;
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
    const putBlock = (node) => {
      let cur = node, guard = 0;
      while (cur && guard++ < 60) {
        state.cur.b.appendChild(cur);
        if (fits(state.cur.holder)) return;
        const keep = cur.nodeType === 1 && (cur.classList.contains('rep-foot') || cur.classList.contains('sign') || cur.hasAttribute('data-keep'));
        const pageH = state.cur.holder.clientHeight || 1;
        /* text flows: a paragraph or a list line is cut at the page's last line and the rest of it
           carries on at the top of the next page, so a page is filled to its last line */
        if (!keep && cur.nodeType === 1 && isTextBlock(cur) && cur.getBoundingClientRect().height < pageH * 0.9) {
          const cut = splitTextAt(cur, state.cur.holder);
          if (cut > 0) {
            const right = cutBlock(cur, cut);
            if (right) { state.cur = newPage(state.wrap, state.cls); cur = right; continue; }
          }
        }
        state.cur.b.removeChild(cur);
        const h = cur.getBoundingClientRect ? cur.getBoundingClientRect().height : 0;
        const splittable = !keep && !(h > 0 && h < pageH * 0.4);
        if (splittable && cur.nodeType === 1 && cur.tagName === 'TABLE' && cur.querySelectorAll('tbody tr').length > 1) {
          splitTable(cur, state); return;
        }
        if (splittable && cur.nodeType === 1 && cur.children.length > 1) {
          splitBlock(cur, state); return;
        }
        state.cur = newPage(state.wrap, state.cls);
        state.cur.b.appendChild(cur);
        if (!fits(state.cur.holder) && !keep && cur.nodeType === 1 && cur.children.length) {
          state.cur.b.removeChild(cur);
          if (cur.tagName === 'TABLE') splitTable(cur, state); else splitBlock(cur, state);
        }
        return;
      }
    };

    /* a signature never starts a page on its own: the line that closes the sheet above it comes with it */
    const put = (node) => {
      const start = state.cur;
      putBlock(node);
      const isSign = node.nodeType === 1 && (node.classList.contains('sign') || !!node.querySelector('.sign'));
      if (!isSign || state.cur === start) return;
      /* only the short closing line above it comes along, never a whole paragraph */
      const tail = start.b.lastElementChild;
      if (!tail || !isTextBlock(tail)) return;
      const tr = document.createRange(); tr.selectNodeContents(tail);
      if (tr.getClientRects().length > 2) return;
      state.cur.b.insertBefore(tail, state.cur.b.firstChild);
      if (!fits(state.cur.holder)) start.b.appendChild(tail);
    };
    Array.from(sheet.childNodes).forEach((n) => {
      /* blank text between blocks carries nothing onto paper */
      if (n.nodeType === 3 && !n.textContent.trim()) return;
      put(n);
    });

    /* a last page holding only the signature reads as an orphan. When it is nearly empty, the last
       two lines of the page before it move down, so both pages carry real content. */
    {
      const pgs = Array.from(wrap.querySelectorAll('.page'));
      if (pgs.length > 1) {
        const lastHolder = pgs[pgs.length - 1].querySelector('.pbody');
        const lastBody = lastHolder.firstElementChild;
        const prevBody = pgs[pgs.length - 2].querySelector('.pbody').firstElementChild;
        const kids = [...lastBody.children];
        const used = kids.length ? kids[kids.length - 1].getBoundingClientRect().bottom - kids[0].getBoundingClientRect().top : 0;
        const src = prevBody.lastElementChild;
        if (used < lastHolder.clientHeight * 0.2 && src && isTextBlock(src)) {
          const cut = tailCut(src, 2);
          if (cut > 0) {
            const right = cutBlock(src, cut);
            if (right) {
              lastBody.insertBefore(right, lastBody.firstChild);
              if (!fits(lastHolder)) { right.remove(); prevBody.appendChild(right); }
            }
          }
        }
      }
    }
    /* a page never ends on a single line, and a heading never sits at the foot of a page without two
       lines under it. Whatever is left over moves to the page it belongs to, and the move is undone if
       it would overflow the page it moves to. */
    const lineCount = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getClientRects().length; };
    for (let pass = 0; pass < 3; pass++) {
      const pgs = Array.from(wrap.querySelectorAll('.page'));
      let changed = false;
      for (let i = 0; i < pgs.length - 1; i++) {
        const body = pgs[i].querySelector('.pbody').firstElementChild;
        const nextHolder = pgs[i + 1].querySelector('.pbody');
        const next = nextHolder.firstElementChild;
        const last = body.lastElementChild;
        if (!last || !next || !nextHolder) continue;
        let move = null;
        if (/^H[1-4]$/.test(last.tagName)) move = last;
        else if (isTextBlock(last) && lineCount(last) <= 1) move = last;
        if (!move) continue;
        const head = move.previousElementSibling && /^H[1-4]$/.test(move.previousElementSibling.tagName) ? move.previousElementSibling : null;
        next.insertBefore(move, next.firstChild);
        if (head) next.insertBefore(head, move);
        if (!fits(nextHolder)) {
          move.remove();
          if (head) { head.remove(); body.insertBefore(head, move); }
          body.appendChild(move);
          continue;
        }
        changed = true;
      }
      if (!changed) break;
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
