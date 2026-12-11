/* The conversation's memory: what we are talking about, what was asked, and which cause we have
   reached. One object, owned here, so a follow-up ("وامتى؟", "وبعدين؟", "ليه؟") lands on the
   topic that is already open instead of starting the conversation from the opening line again.

   Nothing here is knowledge and nothing here is a sentence: it is the thread of the exchange,
   and it dies with the panel. */
(function () {
  'use strict';
  const SAD = window.SAD;
  if (!SAD) return;

  let st = null;

  function fresh() {
    return {
      topic: null,        /* the branch we are on, e.g. 'overheat' */
      asked: null,        /* the narrowing question waiting for an answer */
      causes: [],         /* the cause ids the last answer pointed at */
      cursor: 0,          /* how many of them we have already offered */
      note: null,         /* the safety note that came with the last answer */
      lastId: null,       /* the id of the last answer, for repeat detection */
      lastKind: null,     /* 'topic' | 'answer' | 'follow' | 'social' | 'unknown' */
      turns: 0,
      at: 0
    };
  }
  function ensure() { if (!st) st = fresh(); return st; }

  SAD.askDlg = {
    state() { return st; },
    reset() { st = null; },
    topic() { return st ? st.topic : null; },
    asked() { return st ? st.asked : null; },
    causes() { return st ? st.causes.slice() : []; },
    note() { return st ? st.note : null; },
    turns() { return st ? st.turns : 0; },

    /* a new subject: the old thread, its causes and its cursor go with it */
    setTopic(id) {
      const s = ensure();
      s.topic = id || null;
      s.causes = [];
      s.cursor = 0;
      s.note = null;
      return s;
    },
    /* a narrowing question is open, waiting for one of its options */
    ask(branchId) {
      const s = ensure();
      s.topic = branchId;
      s.asked = branchId;
      return s;
    },
    clearAsked() { if (st) st.asked = null; },
    /* the causes the last answer pointed at. The first one has already been said, so the cursor
       starts past it: "وبعدين؟" must not repeat the cause the person just read. */
    setCauses(causes, note) {
      const s = ensure();
      s.causes = (causes || []).slice();
      s.cursor = s.causes.length ? 1 : 0;
      s.note = note || null;
      return s;
    },
    /* the last answer and the causes it named */
    answered(id, kind, topic, causes, note) {
      const s = ensure();
      s.asked = null;
      s.lastId = id || null;
      s.lastKind = kind || null;
      if (topic) s.topic = topic;
      if (causes) { s.causes = causes.slice(); s.cursor = 0; }
      if (note !== undefined) s.note = note || null;
      s.turns++;
      s.at = Date.now();
      return s;
    },
    /* start the list without consuming anything: "وبعدين؟" before any answer has named a cause */
    seedCauses(causes) {
      const s = ensure();
      s.causes = (causes || []).slice();
      s.cursor = 0;
      return s;
    },
    /* the next cause we have not offered yet, or null when the list is done */
    nextCause() {
      const s = ensure();
      if (!s.causes.length || s.cursor >= s.causes.length) return null;
      const id = s.causes[s.cursor];
      s.cursor++;
      return id;
    }
  };
})();
