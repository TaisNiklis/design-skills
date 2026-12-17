# User flow: method

## Flow types

| Type | Shows | Use when |
|---|---|---|
| Task flow | One linear path, no branches | Explaining a single happy path quickly; a case intro |
| User flow | Path with decisions, errors, alternatives | Designing or auditing a feature. **Default** |
| Wireflow | Screens as thumbnails linked by arrows | The screens exist and the case needs to show them. Build as SVG with `ui-shots` from the flow plus screenshots |

## Notation

| Shape | Mermaid | Meaning |
|---|---|---|
| Stadium | `id([Label])` | Entry point or end state. Every flow has exactly one entry and at least one success end |
| Rectangle | `id[Label]` | A screen, page or step the user sees |
| Diamond | `id{Label?}` | A decision. Phrase it as a question. Every exit is labelled |
| Subroutine | `id[[Label]]` | Something the system does without the user (email, payment check, sync) |
| Parallelogram | `id[/Label/]` | The user enters data |
| Dashed red (`class error`) | | Error, empty or blocked state |
| Bold indigo (`class happy`) | | The happy path |

Use `subgraph Name … end` to group steps by screen, role or channel (e.g. "Mobile app",
"Email", "Admin panel"). For flows across roles, one subgraph per role reads like swimlanes.

Direction: `LR` for flows up to ~12 nodes and for wide case images; `TD` for long flows and
images that will be read on a phone.

## Finding edge cases
Walk every step and ask:
- **Entry**: can the user land here from somewhere else (deep link, notification, email)?
  Are they signed in?
- **Input**: what if it's empty, invalid, duplicated, too long?
- **System**: what if the call fails, is slow, or the data changed meanwhile (slot taken,
  item sold out, permission revoked)?
- **Exit**: can they go back, cancel, save a draft, resume later? What happens to their data?
- **Repeat**: what does a returning user see? A second time through, is anything skipped?
- **Roles**: does someone else need to approve, get notified, or see the result?

## Review checklist
- [ ] One goal, one persona, one entry, at least one success end, all named
- [ ] No dead ends: every node except an end has an outgoing arrow
- [ ] Every decision has all exits labelled
- [ ] Every system call that can fail has an error path
- [ ] Empty states and first-time use are covered where they exist
- [ ] Back / cancel / resume are shown where they matter
- [ ] Labels are short verb phrases, plain text, no invented facts; unknowns are `[TODO]`
- [ ] Happy path marked; error states marked
- [ ] Readable at the target size (≤ ~15 nodes per image, otherwise split)
