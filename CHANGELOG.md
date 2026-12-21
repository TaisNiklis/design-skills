# Changelog

## 2026-12-17 (later)
- **portfolio 0.3.0**: ui-shots gets six presets from Lada Kobyk's portfolio (`glow-pair`,
  `phone-popout`, `tilted-phone`, `layered-site`, `modal-float`, `title-poster`) and a
  photo-desk reference; new options `title`, `auto-blur` + `blurSource`, and per-screen
  `rotate`, `z`, `opacity`, `device`, `frameColor`, `radius`, `shadow`, `border` in free layout.
  The cover check no longer fails on rotated images.
- **ux-mapping 0.2.0**: `user-flow` now draws straight into FigJam in the owner's legend
  (entry, screen, view, tab, info, alert, notification, note, link) from a JSON spec;
  `build-figjam.cjs` checks the spec and writes the Plugin API script. Mermaid renderer removed.

## 2026-12-17
- **portfolio 0.2.0**: moved `case-study-writer` and `ui-shots` here from the Portfolio
  repository (the repository copies are the newest: ui-shots outputs SVG only).
- **ux-mapping 0.1.0**: new plugin with `user-flow` (Mermaid → SVG / FigJam) and
  `customer-journey-map` (JSON → SVG / FigJam).
