---
name: swimlane-journey
description: Builds a swimlane journey map, where steps of an interaction are the columns and each role (customer, staff, partners and the platform itself) gets its own row showing what it does at every step, with handoffs between roles drawn as arrows, plus manual work, waits, pain points and opportunities. Data is kept as JSON and rendered as an editable SVG for a portfolio case and/or a FigJam board. Use when the user asks for a swimlane journey map, swimlane map, swimlane diagram, multi-actor or multi-role journey, cross-functional flow, service blueprint by roles, "who does what at each step", "what the platform does at each step", "карта взаємодії ролей", "свімлейн", "доріжки по ролях", "що робить кожна роль на кожному кроці", or wants to see handoffs and gaps between people and a system, in any language.
---

# Swimlane Journey Map

Turn a description of a service, process or research into a swimlane journey map. **Steps of
the interaction** are the columns. **Lanes** are the rows: one per role, the platform
included. Each cell holds what that role does at that step. Handoffs between roles show as
arrows, so the gaps are easy to see: double entry, waiting, steps nobody owns.

How it differs from the sibling skills:
- `customer-journey-map`: one persona, their emotions and thoughts. Use it for how the journey
  *feels*.
- `user-flow`: screens and decisions inside the product. Use it for how one *flow* works.
- `swimlane-journey` (this one): **who does what** at each step, and where work passes between
  people and the platform.

The map lives as **JSON first** (`templates/swimlane.json`): that is the source of truth. The
SVG for a case and the FigJam board are rendered from it, so an edit happens in one place.

Talk to the user in their language (usually Ukrainian). The map's content, file names and
captions stay in English unless the user asks otherwise.

## What's in this skill

| Path | What it is | When to read |
|---|---|---|
| `references/method.md` | Choosing lanes and steps, cell rules, marks, handoffs, evidence, review checklist | Steps 1–4, every time |
| `templates/swimlane.json` | Data schema with every field explained by its placeholder | Step 3 |
| `examples/clinic-first-visit.json` | An illustrative finished map (not real research) | To see the expected level of detail |
| `scripts/render-swimlane.cjs` | JSON → self-contained HTML at an exact size (+ optional PNG preview), with a summary for the review | Step 5 |

The SVG step uses `html2svg.cjs` from the **ui-shots** skill (`portfolio` plugin of the same
marketplace). Find it with
`find / -path '*ui-shots/scripts/html2svg.cjs' -not -path '*/node_modules/*' 2>/dev/null | head -1`.

## Workflow

### 1. Frame it
Pin down: **scenario** (from trigger to outcome), **scope** (current state "as is" or future
"to be"), **roles** involved, and **evidence** (what the map is based on). If something can't
be inferred, ask: at most 4 questions in one message, evidence first.

### 2. Lanes and steps
- **Lanes**: 3–6. Order them from the customer down: customer → frontline staff → the
  platform → back office → external parties. Every lane has a `kind`: `customer`, `staff`,
  `platform` or `external`. The platform is a lane like any role: what it shows, checks,
  sends, stores.
- **Steps**: 4–7, named as moments of the interaction ("Book a slot", "Check in"), not as
  system events ("POST /booking"). See `references/method.md` for typical sets.

### 3. Fill the JSON
Copy `templates/swimlane.json` and fill every step. Rules (details in `references/method.md`):
- A cell lists what **this role** does at **this step**: verb first, 3–8 words, ≤ 3 items.
  A role with nothing to do at a step gets no entry: the empty cell is information.
- Mark items: `pain` (goes wrong inside this lane), `manual` (work a person does by hand that
  the platform could do), `wait` (someone waits for someone else).
- `handoffs`: every time something passes between lanes at this step (`from`, `to`, `what`).
  At most 3 per step.
- Step-level `pains` are problems **between** lanes (no owner, lost data, double entry);
  `opportunities` are what to change at the step. Both optional.
- **Never invent** facts, numbers or quotes. Without research, set `source` to
  "team assumptions (to validate)" and say so to the user.

### 4. Review
Run the checklist at the end of `references/method.md`. The renderer prints a summary
(handoffs, pains, manual work, waits, empty cells) to help. Report ✅ / ⚠️ / ❌ in a short list,
then name the **2–3 moments that matter most**: the busiest handoffs, manual work the platform
could take over, steps nobody owns. That is the insight; the map is the evidence.

### 5. Render and deliver
Ask where it goes, if the user didn't say. Default: SVG plus the JSON source.

- **SVG** (for a case, Behance, docs):
  ```bash
  node <skill-dir>/scripts/render-swimlane.cjs --input swimlane.json --out out/swimlane.html --preview out/swimlane.preview.png
  node <ui-shots-dir>/scripts/html2svg.cjs --input out/swimlane.html --size <WxH printed above> --out out/swimlane.svg
  ```
  The renderer refuses a map with unknown lane ids or broken handoffs and says which. Look at
  the preview: arrows crossing a crowded step mean the step should be split; text too small
  for the target size means fewer steps per image (split the map in two) or fewer lanes.
  `--col 260` widens columns, `--theme dark` for a dark case. The PNG is only for your check;
  deliver the SVG. If ui-shots isn't installed, say so and deliver the HTML and the preview.
- **FigJam**: upload the SVG to the board with `upload_assets` (`image/svg+xml`): it lands as
  editable layers. If the user wants a working board (stickies to move around in a
  workshop), load `figma-use` and `figma-use-figjam` and build it as a grid: steps as
  columns, one row per lane, one sticky per item (red for `pain`, amber for `manual`, grey for
  `wait`), connectors for handoffs, pains and opportunities as two rows at the bottom.
- **Into a portfolio case**: save `swimlane.json` and `swimlane.svg` as
  `images/<slug>/swimlane-journey.*` next to the case MDX and add
  `<Figure src="./images/<slug>/swimlane-journey.svg" caption="…" />`. The caption names the
  insight, not the artefact ("Reception retyped every form: the platform had the data").
  To place it on a styled background, hand the SVG to `ui-shots`.

Report in 2–3 lines: files, lanes × steps, the key moments, open TODOs.

## Iteration
Edit the same JSON and re-render. Don't patch the SVG or the board by hand for content
changes: they are lost on the next render. For a to-be map, copy the as-is JSON, change it
and render both: the pair shows what the redesign removes (handoffs, manual work, waits).
