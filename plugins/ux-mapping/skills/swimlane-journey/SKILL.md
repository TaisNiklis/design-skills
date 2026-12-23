---
name: swimlane-journey
description: Builds a swimlane journey map straight on a FigJam board, where steps of an interaction are the columns and each role (customer, staff, partners and the platform itself) gets its own row showing what it does at every step, with handoffs between roles drawn as arrows, plus what is missing (things the system should do but doesn't), manual work, waits, pain points and opportunities. Data is kept as JSON; the board is built from it and can be read back after a team session; an editable SVG is rendered for portfolio cases. Use when the user asks for a swimlane journey map, swimlane map, swimlane diagram, multi-actor or multi-role journey, cross-functional flow, service blueprint by roles, "who does what at each step", "what the platform does at each step", "where the system is silent", "карта взаємодії ролей", "свімлейн", "доріжки по ролях", "що робить кожна роль на кожному кроці", "де система мовчить", or wants to see handoffs and gaps between people and a system, in any language.
---

# Swimlane Journey Map

Turn a brief, a process description or research into a swimlane journey map. **Steps of the
interaction** are the columns. **Lanes** are the rows: one per role, the platform included.
Each cell holds what that role does at that step. Handoffs between roles are arrows that leave
the source cell and enter the card they trigger, so the gaps are easy to see: double entry,
waiting, steps nobody owns, things the system should do and doesn't.

How it differs from the sibling skills:
- `customer-journey-map`: one persona, their emotions and thoughts: how the journey *feels*.
- `user-flow`: screens and decisions inside the product: how one *flow* works.
- `swimlane-journey` (this one): **who does what** at each step, and where work passes, or
  fails to pass, between people and the platform.

**JSON first** (`templates/swimlane.json`) is the source of truth. The FigJam board and the SVG
are built from it; after a team session the board is read back into it.

Talk to the user in their language (usually Ukrainian). Skill files stay in English.

## What's in this skill

| Path | What it is | When to read |
|---|---|---|
| `references/method.md` | Lanes, steps, cells, marks, handoffs, evidence, too many roles, long processes, review checklist | Steps 1–4, every time |
| `references/figjam.md` | How the board is laid out, rebuilding, reading it back, Figma tool rules and pitfalls | Steps 5 and 7 |
| `templates/swimlane.json` | Data schema with every field explained by its placeholder | Step 3 |
| `examples/clinic-first-visit.json` | An illustrative finished map (not real research) | To see the expected level of detail |
| `scripts/figjam.cjs` | JSON → code for the Figma tool `use_figma`: `build` (the board), `read` (board → JSON); `apply` merges what `read` returned into a new JSON | Steps 5 and 7 |
| `scripts/render-swimlane.cjs` | JSON → HTML at an exact size + PNG preview (+ PDF for print), with a review summary | Steps 4 and 6 |
| `scripts/preview-svg.cjs` | Renders the delivered SVG itself to PNG, to check it | Step 6 |
| `scripts/lib.cjs` | Shared parsing, validation and UI labels (`en`, `uk`) | When adding a language |

## Workflow

### 1. Frame it: one message of questions
Pin down, asking only what the material doesn't answer, at most 5 questions in one message:
1. **Evidence**: what the map rests on (interviews, process docs, tickets, analytics, or team
   assumptions). Can someone on the team confirm details before the session?
2. **Scope**: as is or to be, and where the scenario starts and ends (e.g. does warranty count).
3. **Roles**: who acts, including partners and the platform's parts (site, app, CRM).
4. **Where it goes**: a FigJam board (link; default), and/or an SVG for a case or a deck.
5. **Language** of the map: the language of the people who will read it. A team session in
   Ukrainian → `"lang": "uk"`; a portfolio case → English. Ask if unclear.

If the user can't answer, go on with the material and label assumptions (step 3).

### 2. Lanes and steps
- **Lanes**: 3–6, ordered customer → frontline staff → platform → back office → external, each
  with a `kind`: `customer`, `staff`, `platform` or `external`. The platform is a lane like any
  role. More roles than that: see "Too many roles" in `references/method.md`.
- **Steps**: 4–7, named as moments of the interaction ("Book a slot", "Check in"). A long
  process: see "Long processes" in `references/method.md`.

### 3. Fill the JSON
Copy `templates/swimlane.json` and fill every step. Rules (details in `references/method.md`):
- A cell lists what **this role** does at **this step**: verb first, 3–8 words, ≤ 3 items.
  A role with nothing to do at a step gets no entry: the empty cell is information.
- `mark` (one or several, most important first): `gap` (should happen and doesn't: "where the
  system is silent"), `pain`, `manual` (a person does by hand what the platform could),
  `wait`.
- `assumption: true` on an item that isn't backed by the material.
- `handoffs`: everything that passes between lanes at the step (`from`, `to`, `what`), ≤ 3.
  `missing: true` for a handoff that should happen and doesn't; `toItem` to point at the card
  it triggers.
- Step-level `pains` are problems **between** lanes; `opportunities` what to change. Both
  optional; every pain gets an opportunity or a `[TODO]`.
- No `time` known: leave the field out. **Never invent** facts, numbers or quotes.

### 4. Check
```bash
node <skill-dir>/scripts/render-swimlane.cjs --input swimlane.json --out out/swimlane.html --preview out/swimlane.preview.png
```
It refuses a map with broken references and says which; it warns about limits (lanes, steps,
items per cell, words, pains without opportunities). Look at the preview, then run the
checklist at the end of `references/method.md`. Fix the JSON, not the output.

### 5. Build it in FigJam (default)
Read `references/figjam.md` first. In short:
1. Load the Figma skills `figma-use` and `figma-use-figjam`; call `create_session` with the
   board's file key. No board link: ask for one, or create a FigJam file (skill
   `figma-create-new-file`) if the user wants a new one.
2. `node <skill-dir>/scripts/figjam.cjs build --input swimlane.json --out out/figjam-build.js [--page swimlane-journey]`
3. Run `use_figma` with the file's content as `code`. It builds the map as one section on the
   page (default page `swimlane-journey`, created if missing; other pages are not touched) and
   returns `rootId`. Keep `rootId`: rebuild with `--replace <rootId>`, read with `--root <rootId>`.
   Pass the generated file's content unchanged; don't retype or trim it.
4. `get_screenshot` of `rootId` and look: text cut, overlaps, arrows. Fix the JSON, rebuild.
   A rebuild keeps the team's comment stickies and stamps (`--drop-notes` removes them).

### 6. SVG for a case, PDF for a wall (when asked)
```bash
node <ui-shots-dir>/scripts/html2svg.cjs --input out/swimlane.html --size <WxH from step 4> --out out/swimlane.svg
node <skill-dir>/scripts/preview-svg.cjs --input out/swimlane.svg --out out/swimlane.svg.png
```
Find ui-shots with `find / -path '*ui-shots/scripts/html2svg.cjs' -not -path '*/node_modules/*' 2>/dev/null | head -1`.
Look at the SVG preview (html2svg's own `--preview` shows the HTML, not the SVG). To print a
wall map, add `--pdf out/swimlane.pdf` to `render-swimlane.cjs`: one vector page at the map's
size, which a print shop scales to A1/A0 (or export the FigJam section as PDF). Use
`render-swimlane.cjs --scale 2` for a sharper PNG, `--theme dark` for a dark case, `--col 260`
for wider columns. Into a portfolio case: save `swimlane.json` and `swimlane.svg` as
`images/<slug>/swimlane-journey.*` and add `<Figure src="./images/<slug>/swimlane-journey.svg" caption="…" />`;
the caption names the insight ("Reception retyped every form: the platform had the data").

### 7. After the team session: read the board back
1. `node <skill-dir>/scripts/figjam.cjs read --input swimlane.json --out out/figjam-read.js --root <rootId>`,
   run it with `use_figma`, and save the object it returns, as it is, to `out/read.json`.
2. `node <skill-dir>/scripts/figjam.cjs apply --read out/read.json --out swimlane.v2.json`
   prints what the team changed (cards edited, recoloured, added as stickies, deleted; arrows
   deleted; connectors drawn; dot votes; comments; anything it couldn't place), checks the map
   and saves it. Connectors drawn from one step to another are left out and listed: ask the
   user, then rerun with `--cross target` or edit the JSON.
3. Show the user that list. With their OK, rebuild from `swimlane.v2.json` (step 5,
   `--replace <rootId>`) and re-render (step 6). Comment stickies and stamps stay on the board;
   once the comments are dealt with, rebuild with `--drop-notes`.

### Report
In 3–5 lines: the board link (page and node), files, lanes × steps, the **2–3 key moments**
(the insight: where the system is silent, the busiest handoffs, manual work the platform could
take over, steps nobody owns), open questions and assumptions.
