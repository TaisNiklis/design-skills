---
name: customer-journey-map
description: Builds a customer journey map (CJM) — stages, user goals, actions, touchpoints, thoughts, emotion curve, pain points and opportunities — from research notes, interviews, support tickets, analytics or team assumptions, kept as JSON and rendered as an editable SVG for a portfolio case and/or a FigJam board. Use when the user asks for a customer journey map, CJM, user journey, journey map, service blueprint light, "карта шляху клієнта", "джорні", "сі-джей-ем", wants to find where users struggle across channels, or needs a journey image for a case, in any language.
---

# Customer Journey Map

Turn research or a description of a service into a customer journey map: one persona, one
scenario, 4–7 stages, each with goal, actions, touchpoints, thoughts, emotion, pains and
opportunities.

The map lives as **JSON first** (`templates/cjm.json`): that is the source of truth. The SVG
for a case and the FigJam board are rendered from it, so an edit happens in one place.

Talk to the user in their language (usually Ukrainian). The map's content, file names and
captions stay in English unless the user asks otherwise.

## What's in this skill

| Path | What it is | When to read |
|---|---|---|
| `references/method.md` | Map types, how to pick stages, evidence rules, emotion scale, review checklist | Steps 1–4, every time |
| `templates/cjm.json` | Data schema with every field explained by its placeholder | Step 3 |
| `examples/clinic-first-visit.json` | An illustrative finished map (not real research) | To see the expected level of detail |
| `scripts/render-cjm.cjs` | JSON → self-contained HTML at an exact size (+ optional PNG preview) | Step 5 |

The SVG step uses `html2svg.cjs` from the **ui-shots** skill (`portfolio` plugin of the same
marketplace). Find it with
`find / -path '*ui-shots/scripts/html2svg.cjs' -not -path '*/node_modules/*' 2>/dev/null | head -1`.

## Workflow

### 1. Frame it
Pin down: **persona** (who, in what situation), **scenario** (from trigger to outcome),
**scope** (current state "as is" or future "to be"), and **evidence** (what the map is based
on). If something can't be inferred, ask: at most 4 questions in one message, evidence first.

### 2. Stages
Pick 4–7 stages named from the **user's** point of view ("Compare options", not "Sales
funnel step 2"). See `references/method.md` for typical stage sets.

### 3. Fill the JSON
Copy `templates/cjm.json` and fill every stage. Rules (details in `references/method.md`):
- **Never invent** quotes, numbers or findings. A quote in `thoughts` is either a real quote
  from the material or clearly a paraphrase. Without research, set `source` to
  "team assumptions (to validate)" and say so to the user.
- `emotion` is an integer from -2 (very negative) to 2 (very positive).
- Each pain point should have a matching opportunity, or a `[TODO]`.
- Short lines: 3–8 words per item, at most 3 items per cell. Long text belongs in the case.

### 4. Review
Run the checklist at the end of `references/method.md`. Report ✅ / ⚠️ / ❌ in a short list,
then name the **2–3 moments that matter most** (lowest emotion, highest drop-off, biggest
opportunity). That is the insight; the map is the evidence.

### 5. Render and deliver
Ask where it goes, if the user didn't say. Default: SVG plus the JSON source.

- **SVG** (for a case, Behance, docs):
  ```bash
  node <skill-dir>/scripts/render-cjm.cjs --input cjm.json --out out/cjm.html --preview out/cjm.preview.png
  node <ui-shots-dir>/scripts/html2svg.cjs --input out/cjm.html --size <WxH printed above> --out out/cjm.svg
  ```
  Look at the preview. Text too small for the target size: fewer stages per image, split the
  map in two (e.g. stages 1–3 and 4–6), or drop a row. `--col 300` widens columns,
  `--theme dark` for a dark case. The PNG is only for your check; deliver the SVG.
  If ui-shots isn't installed, say so and deliver the HTML and the preview.
- **FigJam**: upload the SVG to the board with `upload_assets` (`image/svg+xml`): it lands as
  editable layers. If the user wants a working board (stickies to move around in a
  workshop), load `figma-use` and `figma-use-figjam` and build one sticky per item in a grid:
  stages as columns, rows as in the JSON, pains on red stickies, opportunities on green.
- **Into a portfolio case**: save `cjm.json` and `cjm.svg` as `images/<slug>/journey-map.*`
  next to the case MDX and add `<Figure src="./images/<slug>/journey-map.svg" caption="…" />`.
  The caption names the insight, not the artefact ("Booking was the low point: forced
  sign-up and lost slots"). To place it on a styled background, hand the SVG to `ui-shots`.

Report in 2–3 lines: files, stage count, the key moments, open TODOs.

## Iteration
Edit the same JSON and re-render. Don't patch the SVG or the board by hand for content
changes: they are lost on the next render.
