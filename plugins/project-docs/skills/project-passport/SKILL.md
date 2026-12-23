---
name: project-passport
description: Creates and keeps up to date a project passport, one HTML page with everything about a client design project. It has five tabs. Overview holds the stage, health, deadline, scope with done marks, team, risks, constraints and glossary. Next steps holds what we do and what the client does. Project description holds the brief, plus a page per user role and per feature. Documents holds every file and link with a comment on what is inside. History holds calls, research, decisions and all questions. Every fact says where, when and by whom it was decided. The page is rendered from a JSON source and updated after each call, document, email or research. Use when the user asks for a project passport, project hub, project overview, project documentation, a single source of truth or a call summary that should update the project. Also when they paste a call transcript, meeting notes, a client email or a brief and want the project updated, or ask what is open, what was decided or what we are waiting for. Ukrainian phrases: "паспорт проєкту", "документація по проєкту", "онови паспорт після дзвінка", "що вирішили на дзвінку", "які питання відкриті", "що чекаємо від клієнта". Works in any language.
---

# Project passport

One living page per client project: the current truth, not an archive. After every call,
document, email or research, the passport gets one new source and a confirmed list of changes,
and every fact on the page links back to where, when and by whom it was said or decided.

The passport lives as **JSON first** (`passport.json`): that is the source of truth. The HTML
page is rendered from it, so an edit happens in one place and the page can be rebuilt at any
time.

Talk to the user in their language (usually Ukrainian). The passport's content is written in
the language the user picks for it (`meta.lang`: `en` or `uk` sets the page labels). File
names stay in English.

## What's in this skill

| Path | What it is | When to read |
|---|---|---|
| `references/fields.md` | Every tab and field, its JSON key, how common it is, provenance rules | Creating a passport; any doubt about where something goes |
| `references/update.md` | How one input becomes a source and a change list; rules for decisions, questions, who said it | Every update, every time |
| `references/research.md` | Why the passport is built this way: sources and design implications | When the user asks why, or wants to change the structure |
| `templates/passport.json` | Skeleton with one item of each kind, placeholders say what to write | Creating a passport |
| `examples/medvisit.json` | An illustrative full passport (fictional client, not real work) | To see the expected level of detail |
| `examples/ai-marketing-platform.json` | A passport rebuilt from a real case study under NDA: people by role, call dates reconstructed | To see how an NDA project is kept |
| `scripts/check-passport.cjs` | Finds broken ids, missing source / by, bad dates and statuses | Before every render |
| `scripts/render-passport.cjs` | JSON → one self-contained HTML page (+ optional PNG preview) | After every change |

## Where the files live

In the user's project folder, one folder per project:
`passports/<client>-<project>/passport.json` and `passport.html` next to it. If the user keeps
the passport elsewhere (a repo, a shared drive folder), use that and remember the path for
updates. Never keep two JSON copies of one passport.

## Create a passport

### 1. Gather
Collect whatever exists: brief, statement of work, kickoff notes or transcript, emails, links
to Figma, analytics, access. Ask at most 4 questions in one message, and only for what the
material does not say:
- who the passport is for: only us, or the client too (then leave out budget, rates and
  internal notes; see `fields.md` → What stays out);
- the language of the content;
- who on the client side decides;
- the deadline and the next call.

### 2. Fill the JSON
Copy `templates/passport.json` and fill it from the material, following `references/fields.md`:
- Register every input as a source or a document first (`references/update.md` → step 1), so
  every item can point to it.
- **Core** fields from the first input; **common** ones as they come up; leave **situational**
  ones out rather than writing "n/a".
- Roles and features get ids (`R-01`, `F-01`) and a first `history` entry: where they first
  came up.
- Each question gets `about`: the feature, the role, or `project`.
- Every item gets `source` and `by`. Never invent a fact, a name or a date: a missing fact
  becomes a question.
- Remove the template's placeholder items that the material does not fill.

### 3. Check, render, show
See "Check and render" below. Then show the user the page and list what is still missing
(open questions, documents we wait for, empty core fields).

## Update after a call, document, email or research

Follow `references/update.md`:

1. **Register the source**: the next free id, the real date, participants or author, a link
   to the recording or file.
2. **Pull out what changed**: decisions, answered and new questions, actions, facts, feature
   and role changes, scope, risks, documents promised or received. Who said each, by name.
3. **Show the change list** grouped by type, with ids and `+ ~ ✓ −` marks, plus a "Not sure"
   group for tentative or contradicting items. Wait for the user to confirm or correct it.
4. **Write the confirmed changes** into the JSON:
   - add `history` entries rather than overwriting;
   - supersede decisions rather than editing them;
   - rewrite "where we are now";
   - set the next call and its agenda;
   - set `meta.updated`, `meta.updatedAfter` and bump `meta.version`.
5. **Check and render**, then reply with what changed in 3–5 lines and what is now open:
   - questions without an answer;
   - overdue actions;
   - documents we are waiting for.

If several inputs arrive at once, process them in date order, one source each, and show one
combined change list.

## Answer questions about the project

"What did we decide about refunds?", "What are we waiting for from the client?", "What is open
on the payment step?": answer from the JSON, with ids and sources ("D-07, decided by Olena K.
on the 8 Jan call"). Do not change the passport unless the user asks.

## Check and render

```bash
node <skill-dir>/scripts/check-passport.cjs passports/<project>/passport.json
```

Fix every `error`. Look at each `warning`: a missing `by` or source is often a fact nobody
confirmed, so ask rather than fill it in.

```bash
node <skill-dir>/scripts/render-passport.cjs --input passports/<project>/passport.json --out passports/<project>/passport.html
```

- `--preview passport.png --tab steps` saves a screenshot of one tab or item: `overview`,
  `steps`, `product`, `docs`, `history`, or any id such as `F-04`. It needs Playwright; use
  it to look at the result yourself.
- The page works offline and in print (all tabs one after another). It follows the system
  theme; a button next to the search switches light / dark and remembers the choice.
  `meta.theme: light | dark` sets the default for a passport.
  Any id in the address (`passport.html#Q-03`) opens that item.
- Type is one scale: four sizes (title, section, body, meta) and two weights (400, 600),
  set as `--f1`…`--f4` and `--w` in the renderer's CSS. Change the scale there, not per
  element. `/` jumps to search, Esc clears it; an id in the text shows what it names on hover.

**Sharing.** The HTML is one file; it can be sent or put on any static host. If this session
has a tool for publishing pages (for example, Claude artifacts), offer to keep the page
there. Store the page's id in `meta.artifact`, and on each update republish the same page
rather than making a new one. Before sharing a passport with the client, check it against
`fields.md` → What stays out.

**NDA and private names.** Keep real names that must not be public (client, product, people)
in `passport.private.json` next to `passport.json`, and add it to the folder's `.gitignore`.
It holds only what differs, e.g. `{ "project": { "name": "<real name>" } }`: its objects
merge into the passport, its arrays and values replace the passport's. Render with
`--private passport.private.json`.

**Password.** For a page that may be opened by a link, render with `--password-env VAR`: the
page is encrypted (AES-256-GCM, key from PBKDF2) and shows only a password form, with
nothing about the project readable in the file, not even the title. Put the password in that
environment variable, never on the command line, in a file in the repository or in the JSON.
Generate a strong one if the user has none, tell it to them once, and keep it out of commits.
After unlocking, the page remembers the password for that browser tab only.

```bash
PASSPORT_PW='<password>' node <skill-dir>/scripts/render-passport.cjs --input passport.json \
  --private passport.private.json --password-env PASSPORT_PW --out passport.html
```

## Review checklist

- [ ] Every decision, question, action, fact, note and history entry has `source`, and
      everything said by a person has `by`.
- [ ] Nothing in the passport is a guess: unknowns are open questions with an owner.
- [ ] "Where we are now" matches the latest source; health has a reason.
- [ ] Each open question sits on the feature, role or project it is about.
- [ ] Each requested document has a due date; each received one says what is inside.
- [ ] Next steps: every open action has an owner and a due date.
- [ ] `check-passport.cjs` shows 0 errors.
