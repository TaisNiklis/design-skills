# Changelog

## 2026-12-21
- **ux-mapping 0.3.0**: `swimlane-journey` builds the map straight in FigJam (`figjam.cjs build`):
  lanes as sections, items as cards sized to their text, handoffs as bent vector arrows that
  leave the source item and enter the target card; `figjam.cjs read` turns the team's edits
  back into JSON. New schema fields: `lang` (en/uk labels), several marks per item, `gap`
  mark, `assumption`, handoff `toItem` and `missing`; validation with warnings and a summary.
  Method: scenario boundaries, too many roles, long processes.
- **portfolio 0.2.1**: `ui-shots` dom2svg keeps the whole font stack (`Inter, Arial, sans-serif`).
- **ux-mapping 0.2.0**: new skill `swimlane-journey`: steps as columns, one lane per role
  (the platform included), handoffs as arrows; JSON → SVG / FigJam.

## 2026-12-17
- **portfolio 0.2.0**: moved `case-study-writer` and `ui-shots` here from the Portfolio
  repository (the repository copies are the newest: ui-shots outputs SVG only).
- **ux-mapping 0.1.0**: new plugin with `user-flow` (Mermaid → SVG / FigJam) and
  `customer-journey-map` (JSON → SVG / FigJam).
