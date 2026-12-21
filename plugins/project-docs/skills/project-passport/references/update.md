# Updating the passport from a new input

One input (a call, a document, an email or chat thread, a research readout, a workshop) becomes
one source and a short list of changes. The user confirms the list; then the JSON changes.

## 1. Register the source

| Input | Where it goes | id |
|---|---|---|
| Call, meeting, workshop | `sources[]`, `type: call` (or `workshop`), `participants[]` | `call-NN` |
| Research, test, analytics readout | `sources[]`, `type: research`, `author` | `res-NN` |
| Email, chat or Slack thread | `sources[]`, `type: email` / `chat`, `participants[]` | `email-NN`, `chat-NN` |
| Document, file, access, link | `docs[]` with a detailed `comment` | `doc-<short-slug>` |

- Dates are the day it happened (`YYYY-MM-DD`), not the day you process it. Ask if unknown.
- A transcript, recording or the email itself is not copied in: link it (`link` on the source,
  or a `docs[]` entry of kind `meetings`).
- A document that changes something (a new requirement, a legal rule) gets its own `changes[]`
  and shows in the timeline. A document that only informs needs no changes.
- Ids are never reused or renumbered. Take the next free number per prefix.

## 2. Pull out what changed

Read the whole input. For each thing said, find its type:

| Said in the input | Becomes | Rule |
|---|---|---|
| "We agreed…", "Let's go with…", "Approved" by someone who decides | `decisions[]` | Only what the decider confirmed. Keep `why` and `alternatives`. A changed decision supersedes the old one (`supersedes`), never edits it |
| "We don't know yet", "Need to check", "Will come back on" | `questions[]` | `about` = the feature, role or `project` it concerns; `owner` = who answers |
| An answer to an open question | close it | `status: answered`, `answer`, `answeredIn`, `answeredBy` |
| "X will do Y by Z" | `actions[]` | `side` us / client, owner, due. Mark done ones `done` when reported |
| A fact, a number, a rule from the client or research | `product.facts[]` or a feature's `notes[]` / `rules[]` | With `source` and `by` |
| How a feature works, where it lives, its status | the feature (`how`, `where`, `status`…) + a `history` entry | Never overwrite silently |
| What a role can or cannot do | the role + a `history` entry | |
| New part of the work, or something dropped | `scope.in[]` / `scope.out[]` | `out` keeps who ruled it out and why |
| A threat to the date or quality | `risks[]` | impact high / medium / low, mitigation |
| A limit (tech, brand, legal, budget, time) | `constraints[]` | |
| A file, access or link promised or sent | `docs[]` | `status: requested` with `due`, or `received` |
| The client's own term | `glossary[]` | |

Then update what depends on them:

- `project.stageNote`: rewrite in 2–4 sentences, `stageSource` = this source.
- `project.health` and `healthNote`, `phase`, `nextMilestone`, milestone statuses.
- `project.nextCall`: date and title if set; agenda from open questions and actions due by then.
- Scope `status` (done / in-progress / planned) from feature statuses.
- `meta.updated` = today, `meta.updatedAfter` = this source id, `meta.version` + 1.

**Who.** `by` is the person who decided or said it, not who wrote the notes. If the transcript
has no speaker names, ask rather than guess. Write names the way `team[]` has them.

**Tentative is not decided.** "Probably", "I think", "let's try" from someone who does not
decide is a question or a note, not a decision. When unsure, make it a question.

**Contradictions.** If the input contradicts the passport (a decision, a rule, a date), do not
pick one: show both to the user in the change list and ask which holds.

## 3. Show the change list before writing

One message, grouped, each line with its id:

```
Source: call-06 · 8 Jan 2027 · UI review #2 (Olena K., Dmytro P., Taisiia S.)

Decisions
+ D-07 Refunds: full refund up to 24 h before the visit (Olena K.) → F-05
Questions
✓ Q-03 Refund rules → answered by D-07
+ Q-08 Can the SMS code be resent after 30 s? → F-04, owner Andrii M.
Features
~ F-05 Pre-payment: designing → approved
Next steps
✓ A-08 done · + A-11 Prototype for the usability test (Taisiia S., 14 Jan)
Overview
~ Where we are now, health stays at-risk, next call 22 Jan
Not sure
? "We could add Apple Pay later": a phase-2 note in scope.out, or a question?
```

`+` added, `~` changed, `✓` closed or done, `−` removed (moved to out of scope or superseded).
Wait for the user's corrections; apply only what they confirm.

## 4. Write, check, render

Edit the JSON in place (keep the order of keys and items; new items go to the end of their
list). Then run `check-passport.cjs`; fix every error and look at each warning before rendering.
