---
name: user-flow
description: Maps how a user moves through a product to reach a goal (user flow, task flow, screen flow with sub-flows, empty states, errors and notifications) and draws it on a FigJam board in the owner's legend (entry circles, violet screens, dashed info / alert / notification / note boxes, user actions on grey arrow chips, yellow sticky comments). The flow is kept as JSON and rendered with one script, so it can be redrawn after edits. Use when the user asks for a user flow, task flow, flow diagram, "юзер флоу", "флоу", "сценарій користувача", "схема переходів між екранами", "намалюй флоу у фігмі / FigJam", wants to map screens and states of a feature from a brief or test task, check a flow for dead ends, or needs a flow for a case, in any language.
---

# User Flow

Turn a brief, a test task, screenshots or a feature description into a user flow and draw it
in FigJam in the owner's notation.

The flow lives as **JSON first** (`flow.json`): that is the source of truth. The FigJam board is
drawn from it by `scripts/build-figjam.cjs`, so an edit happens in the JSON and the board is
redrawn.

Talk to the user in their language (usually Ukrainian). Text on the board, file names and
captions are in English unless the user asks otherwise (the brief's language is fine too).

## What's in this skill

| Path | What it is | When to read |
|---|---|---|
| `references/legend.md` | The owner's notation: every node type, its look and meaning, layout rules | Every time, before step 3 |
| `references/method.md` | Flow types, how to build lanes and details, edge cases, review checklist | Steps 2–4 |
| `templates/flow.json` | Skeleton with every field and node type | Step 3 |
| `examples/ad-analytics-dashboard.json` | A finished flow rebuilt from the owner's own test task | To see the expected level of detail |
| `scripts/build-figjam.cjs` | Validates the JSON and writes the script for `use_figma` | Step 5 |
| `scripts/figjam-runtime.js` | The drawing code (styles, layout); used by the builder | When the board looks off |

## Workflow

### 1. Frame it
Pin down in one line each: **goal**, **persona** (who, which device), **entry point**,
**success**. If something is missing and can't be taken from the material, ask: at most 3
questions in one message. One flow = one goal; a big brief becomes several lanes or flows.

### 2. List the pieces
From the brief, list the screens, the states on top of them (dropdowns, modals, loaders,
tooltips), what each screen shows, the empty and error states, the messages, and the parts that
repeat (filters, pickers). Mark what the brief does not say but the product needs: those become
steps with a sticky "Not in the brief, but…" (the owner does this on purpose; it shows
thinking). **Never invent product facts**: unknown content becomes `TODO: …` plus a question.

### 3. Write `flow.json`
Start from `templates/flow.json`, following `references/legend.md`:
- main flow left to right in the first lane; repeated parts in their own lanes;
- details hang `under` their step; a message caused by a detail goes `beside` it;
- user actions as arrow `label`s, 2–4 words;
- `ends` lists where the flow finishes; stickies in `notes`.
Save it next to the work (e.g. `flows/<name>.json` in the project, or the scratchpad).

### 4. Review
Run the checklist at the end of `references/method.md`. Report it to the user as ✅ / ⚠️ / ❌ in a
short list and fix what you can. The builder also warns about dead ends and missing arrows.

### 5. Draw it in FigJam
1. Find the board. The user gives a FigJam link (`figma.com/board/<fileKey>/…`); if not, ask
   for one. Draw on **a new page of that board** unless the user names an existing page.
2. Build the script:
   ```bash
   node <skill-dir>/scripts/build-figjam.cjs --input flow.json --out flow.figjam.js \
     --page-name "User flow: <name>"      # or --page-id <id> for an existing page
   ```
   It stops with `NOT BUILT` and the reasons if the JSON is broken.
3. Load the Figma skills `figma-use` and `figma-use-figjam` (or read their `skill://figma/...`
   resources), call `create_session` for the file, then call `use_figma` with the **whole content
   of `flow.figjam.js` as `code`**, unchanged.
4. It returns the page and section ids. Take one `get_screenshot` of the flow section and look:
   text cut off, overlapping stickies, arrows through boxes. Fix the JSON (`width` on a node,
   `side` / `dx` / `dy` on a note, `magnetFrom` / `magnetTo` on an edge) and redraw.
5. Give the user the board link and a 2–3 line report: lanes, node count, open TODOs, what was
   added beyond the brief.

Redrawing replaces the section named after `title` (and its legend) on that page, in the same
place. Other content on the page stays.

### 6. For a portfolio case (optional)
Export the flow section from FigJam as SVG (`download_assets` on the section id, format SVG) and
save it as `images/<slug>/<name>-flow.svg` next to the case MDX, with
`<Figure src="./images/<slug>/<name>-flow.svg" caption="…" />`. For a styled presentation image,
hand the SVG to the `ui-shots` skill. Big flows read badly as one image: export one lane at a time.

## Iteration
Edit the JSON and redraw. If the user changed the board by hand, ask before redrawing: a redraw
replaces the section. Offer to read their changes back first (`get_figjam` on the page) and carry
them into the JSON.
