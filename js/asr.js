/* Voice input, step one: turning a rough transcript into the nearest question the app
   already answers. A speech model on a phone hears Egyptian Arabic badly, and chasing a
   perfect transcript is the wrong goal: the app has a fixed, small set of questions, so
   what matters is picking the right one of them.
   The matcher works on any transcript, from the browser's service or from a model on the
   phone, and it never guesses silently: below the threshold it offers the three nearest
   questions as buttons instead of inventing an answer. */
(function () {
  'use strict';
  const SAD = window.SAD, T = SAD.T;
  const norm = (s) => (SAD.askMech && SAD.askMech.normalize ? SAD.askMech.normalize(s) : String(s || '').toLowerCase());

  /* words that carry no meaning for choosing a question */
  const STOP = new Set(('من في على عن الى الي انا انت هو هي احنا عايز عاوز عايزه محتاج ممكن لو يا ايه ايش هو ده دي دا كده ازاي إزاي ليه ليش ايه بقى طب طيب مش مش عارف يعنى يعني كان كنت يكون عشان علشان بس و او ثم ان لا اة اها تمام ok please the a is it to of').split(/\s+/).filter(Boolean));

  /* a recognizer often splits one word into two pieces ("خطي ر"); glue a stray single
     letter back onto the word before it, so the word still counts */
  const toks = (s) => {
    const raw = norm(s).split(' ').filter(Boolean), merged = [];
    raw.forEach((w) => { if (w.length === 1 && merged.length) merged[merged.length - 1] += w; else merged.push(w); });
    return merged.filter((w) => !STOP.has(w) && w.length > 1);
  };

  /* character-level similarity: survives a transcript that misspells a word */
  function dice(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const bigrams = (s) => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
    const A = bigrams(a), B = bigrams(b);
    let hit = 0, total = 0;
    A.forEach((n, g) => { total += n; const m = B.get(g); if (m) hit += Math.min(n, m); });
    B.forEach((n) => { total += n; });
    return total ? (2 * hit) / total : 0;
  }

  /* how much of the reference phrase's meaning is present in what was heard */
  function coverage(refToks, heard) {
    if (!refToks.length) return 0;
    const H = new Set(heard);
    let hit = 0;
    refToks.forEach((w) => {
      if (H.has(w)) { hit += 1; return; }
      /* a near miss still counts, at half weight: "خطير" heard as "خطيـر" or "خطر" */
      for (const h of H) { if (dice(w, h) >= 0.7) { hit += 0.5; return; } }
    });
    return hit / refToks.length;
  }

  const A = (SAD.asr = {
    /* the threshold: below it the panel asks instead of answering */
    MIN: 0.42,
    norm: norm,
    /* rank every known question against one transcript */
    rank: function (text) {
      const heard = toks(text);
      const all = norm(text);
      if (!heard.length || !SAD.askMech || !SAD.askMech.phrases) return [];
      const out = [];
      SAD.askMech.phrases().forEach((p) => {
        let best = 0, bestKey = '';
        p.keys.forEach((k) => {
          const kt = toks(k);
          const cov = coverage(kt, heard);
          const sim = dice(all, k);
          const s = 0.7 * cov + 0.3 * sim;
          if (s > best) { best = s; bestKey = k; }
        });
        out.push({ id: p.id, score: best, key: bestKey });
      });
      return out.sort((a, b) => b.score - a.score);
    },
    /* the decision: one question, or the three nearest ones when it is not sure */
    pick: function (text) {
      const ranked = A.rank(text);
      if (!ranked.length) return { id: null, score: 0, alts: [] };
      const top = ranked[0];
      const confident = top.score >= A.MIN;
      return {
        id: confident ? top.id : null,
        score: top.score,
        /* the library's own phrase: the answer engine then matches it exactly */
        phrase: confident ? top.key : '',
        alts: ranked.slice(0, 3).map((r) => ({ id: r.id, score: r.score, label: label(r.id) }))
      };
    }
  });

  /* a question id as the words a person would tap */
  function label(id) {
    const M = {
      capabilities: ['What can the app do?', 'إيه اللي التطبيق بيعمله؟'],
      'first-step': ['Where do I start?', 'أبدأ بإيه؟'],
      severity: ['Is any code serious?', 'فيه كود خطير؟'],
      code: ['What does this code mean?', 'الكود ده معناه إيه؟'],
      causes: ['What are the causes?', 'إيه الأسباب؟'],
      test: ['What is the first test?', 'إيه أول اختبار؟'],
      clear: ['Should I clear the codes?', 'أمسح الأكواد؟'],
      readiness: ['What is readiness?', 'إيه الجاهزية؟'],
      'live-term': ['What does this reading mean?', 'القراءة دي معناها إيه؟'],
      connect: ['How do I connect the adapter?', 'إزاي أوصّل الوصلة؟'],
      mode06: ['What is mode 06?', 'إيه مود ٦؟'],
      mil: ['What is the engine light?', 'إيه لمبة المحرك؟'],
      'fuel-use': ['Fuel consumption', 'استهلاك الوقود'],
      freeze: ['What is the freeze frame?', 'إيه إطار التجميد؟'],
      'not-sure': ['I am not sure what to ask', 'مش عارف أسأل إيه']
    };
    const m = M[id];
    return m ? T(m[0], m[1]) : id;
  }
})();
