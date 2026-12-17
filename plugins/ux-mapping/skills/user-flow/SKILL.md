---
name: user-flow
description: Maps how a user moves through a product to reach one goal (user flow, task flow, wireflow, happy path with errors and edge cases) as a Mermaid flowchart, then renders it as an editable SVG for a portfolio case and/or a FigJam board. Use when the user asks for a user flow, task flow, flow diagram, "юзер флоу", "флоу", "сценарій користувача", "схема переходів між екранами", wants to map screens and decisions of a feature, check a flow for dead ends, or needs a flow image for a case, in any language.
---

# User Flow

Turn a feature, a brief, screenshots or a Figma file into a user flow: one goal, one
persona, every screen, decision, system action and error path on the way to it.

The flow lives as a **Mermaid file (`.mmd`) first**: that is the source of truth. Everything
else (SVG for a case, a FigJam board) is rendered from it, so an edit happens in one place.

Talk to the user in their language (usually Ukrainian). Node labels, file names and captions
stay in English unless the user asks otherwise.

## What's in this skill

| Path | What it is | When to read |
|---|---|---|
| `references/method.md` | Flow types, notation, how to find edge cases, review checklist | Steps 1–4, every time |
| `templates/flow.mmd` | Skeleton with the shape legend and classes | Step 3 |
| `examples/appointment-booking.mmd` | An illustrative finished flow (not a real project) | To see the expected level of detail |
| `scripts/render-mermaid.cjs` | `.mmd` → SVG with text layers (Figma-editable) + optional PNG preview | Step 5 |

## Workflow

### 1. Frame it
Pin down, in one line each: **goal** (what the user wants done), **persona** (who, on which
device), **entry point** (where they come from), **success** (what "done" looks like).
If any is missing and can't be inferred from the material, ask: at most 3 questions in one
message. One flow = one goal. If the user describes several goals, propose several flows.

### 2. Pick the type
From `references/method.md`: task flow (one path, no branches), user flow (branches,
decisions, errors) or wireflow (screens as thumbnails). Default: user flow.

### 3. Draft the `.mmd`
Start from `templates/flow.mmd`. Rules in short (details in `references/method.md`):
- Shapes carry meaning: `([ ])` start/end, `[ ]` screen or step, `{ }` decision,
  `[[ ]]` system action, `[/ /]` user input.
- Labels are short verb phrases ("Pick a time slot"), at most ~6 words, plain text only:
  no markdown, HTML or emoji (they break the Figma import).
- Every decision has labelled exits (`-- Yes -->`). Every error path ends somewhere: back
  into the flow, or an explicit end.
- Mark the happy path with `class … happy` and error states with `class … error`.
- **Never invent** product facts. Unknown steps get a `[TODO: …]` label and a question.

### 4. Review
Run the checklist at the end of `references/method.md` (dead ends, missing errors, empty
states, permissions, back/cancel, returning users). Report it as ✅ / ⚠️ / ❌ in a short list
and fix what you can.

### 5. Render and deliver
Ask where it goes, if the user didn't say. Default: SVG plus the `.mmd` source.

- **SVG** (for a case, Behance, docs):
  ```bash
  node <skill-dir>/scripts/render-mermaid.cjs --input flow.mmd --out out/flow.svg \
    --preview out/flow.preview.png [--theme light|dark]
  ```
  Open the preview and check it reads at the size it will be shown. More than ~15 nodes or
  wider than ~3:1: split into sub-flows or switch `flowchart LR` to `flowchart TD`. The PNG
  preview is only for your check; deliver the SVG.
- **FigJam**: load the `figma-generate-diagram` skill and pass the same Mermaid to
  `generate_diagram`. Give the user the board link.
- **Into a portfolio case**: save `flow.mmd` and `flow.svg` as `images/<slug>/<name>-flow.*`
  next to the case MDX and add `<Figure src="./images/<slug>/<name>-flow.svg" caption="…" />`.
  The caption says what the flow shows and what decision it proves. To place it in a device
  or on a styled background, hand the SVG to the `ui-shots` skill.

Report in 2–3 lines: files, node count, open TODOs.

## Iteration
Edit the same `.mmd` and re-render. Never redraw the flow from scratch in Figma: changes
made only in Figma are lost on the next render. If the user edited the board, ask whether to
bring those changes back into the `.mmd`.
