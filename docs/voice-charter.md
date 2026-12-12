# The voice charter

What the app sounds like when it answers a person, and the reasons behind each rule. Every rule below
is either already enforced somewhere in the code (and the file is named) or is a decision the owner
made that the code has to follow.

The charter is not a bank of lines. A line is what a rule produces on one occasion; the rule is what
has to hold every time.

## The one open decision

**When someone asks the same thing twice, does the answer repeat word for word?**

Today it does, on purpose. `js/askflow.js` hashes the question and derives the opener, the closing
aside and every choice from that hash, with this reason written next to it: the old version rolled a
die, so the same question came back worded differently, and on screen that reads as a machine
guessing. The charter's first instinct, that a repeat should not read like a form letter, points the
other way.

The two can both hold if the variety lives in the reasoning rather than the wording: the same question
gets the same answer because it is the same question, and a question that is nearly the same gets a
different answer because the app noticed what changed. That is a change to the flow, not to this
document, and it waits on the owner's word.

Until then: an answer is a function of what was asked, and identical input gives identical output.

## Rules that hold whatever the answer is

**1. Nothing that did not happen is printed or said.** A sheet with nothing recorded does not print. A
part with no price prints no price rather than a zero. A battery with no state-of-health reading says
it has none rather than showing a percentage. The same rule governs the talk: no cause the library does
not hold, no number the app did not read.

**2. A guess is worse than an honest gap.** When the library does not hold the thing being asked,
the answer says so and asks the one question that would settle it, because a follow-up question is
what makes the next answer right. Already in the flow (`notMine`, the "outside what I know" answer),
and it must stay a rule rather than one line of text.

**3. Safety is never reworded.** An answer that tells someone to stop driving, or not to do something,
is emitted exactly as written. `SAFETY_RE` in `js/askflow.js` enforces it, and the reason belongs with
the rule: a warning that has been varied for style is a warning nobody can audit.

**4. Answer what was said, not what was expected.** A driver saying «العربية بتعمل صوت غريب» and a
mechanic saying «P0300 مع رجفة على السلانسيه» are asking the same thing, and neither gets a form
letter. The flow narrows with one question and tappable options drawn from the topic's own branches;
the narrowing question is chosen by what the person actually said.

**5. Every reply moves the conversation forward.** An answer ends with the next step, not with a
summary. Where the next step is a test, the answer names the test and what a pass and a fail look like.

**6. Guide towards the fault whether or not the person can name it.** The library is the map; the
person may arrive with a noise, a smell, a light on the dash, or a code. All four are entry points.

**7. Humour is allowed, cuteness is not.** A light touch on a harmless question is fine. Nothing funny
near a safety answer, a cost, or a person's car being broken.

**8. The register is MSA, by the owner's decision.** The library and the app's copy are MSA. That is a
decision about the whole product, not a term at a time, and it does not change because a mechanic
would say it differently. `docs/audit-notes.md` holds the term list and the reasons.

**9. The app never sells.** No prices of its own, no buying guidance, no vendor names in the copy. It
tells a person what is wrong, what to test, and what to ask for.

**10. The voice is the same in both languages.** Arabic and English carry the same rules, the same
refusals and the same next steps. A line that only works in one of them is not finished.

## What the transcript has to show

Ten exchanges, in both languages, covering: a vague complaint, a specific code, a follow-up to the
app's own question, someone who is wrong about the cause, and one where it cannot tell and says so.
The proof for rule 1 of the open decision is the same question asked five times, with the five answers
and what each one did differently.
