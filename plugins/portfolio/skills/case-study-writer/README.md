# case-study-writer · v0.1 (draft)

A Claude skill that turns raw project material into a product-design case study for the
portfolio. The case is written in English as MDX, ready for the site.

## How to use
1. Open a Claude Code session with this repository.
2. Write, for example: "Write up a case about the AI assistant at ANODA" and attach notes,
   Behance texts, screenshots and numbers.
3. Claude asks up to 5 clarifying questions, suggests 3 case titles, writes a draft,
   checks it against the checklist and gives a list of the images it needs.

For claude.ai: zip the `case-study-writer` folder and upload it in Settings → Capabilities → Skills.

## Structure
- `SKILL.md`: the workflow
- `references/`: case structure, writing rules, what recruiters look for, and the profile
- `checklists/`: raw material and quality review
- `templates/case-study.mdx`: the template

## Next versions
- v0.2: a finished example case in `examples/` after the first real case
- v0.3: a personal voice and writing style
