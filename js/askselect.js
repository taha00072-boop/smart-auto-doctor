/* The question chooser: which question to ask next, and when to stop asking.
   Each cause in the library is tagged once in js/data/causetags.js. Given the causes still
   standing, this scores every question by how evenly it splits them and returns the best one.
   A question that would not remove anything is never returned, so the engine cannot ask a
   question whose answer changes nothing.

   It names nothing on its own: it returns a question, or the single cause that is left, and the
   caller turns that into a sentence. */
(function () {
  'use strict';
  const SAD = window.SAD;
  if (!SAD) return;

  const data = SAD.causeTags || null;
  const AXES = data ? data.AXES : [];
  const T = data ? data.T : {};

  /* how evenly a question splits the candidates, in bits. 0 means it splits nothing. */
  function gain(cands, axis) {
    const i = AXES.findIndex((a) => a.id === axis);
    if (i < 0) return 0;
    const groups = {};
    cands.forEach((id) => {
      const row = T[id];
      if (!row) return;
      const v = row[i] || 'na';
      (groups[v] = groups[v] || []).push(id);
    });
    const N = cands.length;
    if (!N) return 0;
    /* a cause tagged 'na' is present in every branch, so it can never be eliminated by this
       question: it counts as its own group that no answer removes */
    const naCount = (groups.na || []).length;
    let after = 0;
    Object.keys(groups).forEach((k) => {
      const n = k === 'na' ? groups[k].length + naCount * 0 : groups[k].length;
      after += (n / N) * Math.log2(n || 1);
    });
    return Math.log2(N) - after;
  }

  /* the best question for these candidates, or null when nothing splits them */
  function best(cands) {
    if (!cands || cands.length < 2) return null;
    let top = null;
    AXES.forEach((a) => {
      const g = gain(cands, a.id);
      if (!top || g > top.gain) top = { axis: a.id, q: a.q, opts: a.opts, gain: g };
    });
    if (!top || top.gain <= 0.05) return null;
    return top;
  }

  /* the candidates left after an answer. A cause tagged 'na' on this axis survives every answer;
     a cause whose tag equals the answer survives; everything else is out. */
  function filter(cands, axis, value) {
    const i = AXES.findIndex((a) => a.id === axis);
    if (i < 0) return cands.slice();
    const left = cands.filter((id) => {
      const row = T[id];
      if (!row) return true;
      const v = row[i] || 'na';
      return v === 'na' || v === value;
    });
    return left;
  }

  /* does this text answer one of the options of the question just asked? */
  function answerOf(axis, text) {
    const a = AXES.find((x) => x.id === axis);
    if (!a) return null;
    const t = String(text || '').trim();
    const hit = a.opts.find((o) => t === o[1] || t.indexOf(o[1]) >= 0 || o[1].indexOf(t) >= 0);
    return hit ? hit[0] : null;
  }

  SAD.askSelect = { best: best, filter: filter, answerOf: answerOf, gain: gain, axes: () => AXES.slice(), tags: (id) => (T[id] || null) };
})();
