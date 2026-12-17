# design-skills

A Claude Code plugin marketplace with the owner's product-design skills. Talk to the owner in
Ukrainian; write skill files in English.

## Layout
- `.claude-plugin/marketplace.json`: the list of plugins. Keep each entry's `version` equal
  to the plugin's own `plugin.json` version.
- `plugins/<plugin>/.claude-plugin/plugin.json`: one plugin per topic (`portfolio`,
  `ux-mapping`, …). Put a new skill in the plugin whose topic fits; start a new plugin only
  for a new topic.
- `plugins/<plugin>/skills/<skill>/`: `SKILL.md` plus `references/`, `templates/`,
  `examples/`, `scripts/` as needed.

## Rules for skills
- `description` is the trigger: say what the skill makes and list the phrases people use,
  in English and Ukrainian.
- Keep `SKILL.md` a workflow (under ~200 lines); put method and long rules in `references/`.
- Data first: a skill that makes a visual keeps a source file (Mermaid, JSON) and renders
  from it.
- Scripts are referenced as `<skill-dir>/scripts/…`, never by an absolute path. They may
  rely on Node and Playwright only; anything else is installed on first run into
  `~/.cache/design-skills`.
- Visual output is SVG with text as text layers (editable in Figma). PNG only as a preview.
- Never invent facts in examples: label illustrative examples as such.
- Personal data (profile, voice, client names) stays in clearly named reference files.

## Releasing a change
1. Bump `version` in the plugin's `plugin.json` and in `marketplace.json` (semver: patch for
   wording, minor for new behaviour or a new skill, major for breaking changes).
2. Add a line to `CHANGELOG.md`.
3. Run `claude plugin validate .` and each changed plugin's `claude plugin validate plugins/<plugin>`.
4. Test the scripts you touched on the files in `examples/`.
