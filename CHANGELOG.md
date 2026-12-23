# Changelog

## 2026-12-23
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
