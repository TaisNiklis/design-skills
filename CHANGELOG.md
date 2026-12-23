# Changelog

## 2026-12-23
- **project-docs 0.4.0**: `project-passport` page reviewed against app-screen rules and
  usability heuristics. Type cut from 10 sizes and 4 weights (46 text styles) to 4 sizes and
  2 weights (24 styles); the title drops from 44/800 to 28/600 with the client line under it;
  source chips go neutral instead of a colour per type; scope and theme icons are drawn SVG,
  not text symbols; no gradient or resting shadow; search says how many matched, `/` focuses
  it and Esc clears it; id links show what they point to on hover; the fictional example no
  longer links to example.com.
- **project-docs 0.3.0**: `project-passport` renders with `--private` (a git-ignored file with
  real names under NDA, merged on render) and `--password-env` (the page is encrypted and
  opens only with the password).
- **project-docs 0.2.0**: `project-passport` gets a light / dark theme switch (follows the
  system by default, remembers the reader's choice, `meta.theme` sets a default) and a second
  example, `ai-marketing-platform.json`, rebuilt from a real case study under NDA.

## 2026-12-21
- **project-docs 0.1.0**: new plugin with `project-passport`: one HTML page per client project
  (Overview, Next steps, Project description with role and feature pages, Documents, History),
  rendered from JSON and updated after each call, document, email or research; every fact
  links to its source and author. Includes `check-passport.cjs` for broken ids and missing
  sources.

## 2026-12-17
- **portfolio 0.2.0**: moved `case-study-writer` and `ui-shots` here from the Portfolio
  repository (the repository copies are the newest: ui-shots outputs SVG only).
- **ux-mapping 0.1.0**: new plugin with `user-flow` (Mermaid → SVG / FigJam) and
  `customer-journey-map` (JSON → SVG / FigJam).
