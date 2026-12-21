# User flow: method

## Flow types

| Type | Shows | Use when |
|---|---|---|
| Task flow | One linear path, no branches | Explaining a single happy path quickly; a case intro |
| User flow | Path with alternatives, empty states, errors, sub-flows | Designing or auditing a feature. **Default** |
| Wireflow | Screens as thumbnails linked by arrows | The screens exist and the case needs to show them. Draw the flow here, then place screenshots on the board next to the steps, or build the image with `ui-shots` |

## Building the JSON

The notation is in `legend.md`. How to choose the pieces:

- **Lanes.** One lane = one flow. The first lane is the main flow. A part that repeats across
  pages (a filter, a picker, sign-in) gets its own lane, drawn once, and appears in the main lane
  as a grey `link`.
- **Steps** (`lanes[].steps`) are the things the user moves through: `entry`, `screen`, `view`,
  `link`, sometimes `tab`. Keep a lane to about 8 steps; more → split it into lanes.
- **Details** (`under` / `beside`) say what a step contains or what can happen there: `info`
  (content, options, variants), `alert` (empty / error states), `notification` (success
  messages), `note` (system rules). They don't move the flow forward, so they hang off a step.
- **Edges.** List every transition between steps. Put the user's action on the arrow as a short
  verb phrase ("Choose region", "Hover on metric"); no label when the system moves on itself
  (after a loader, a redirect). Arrows from a step to its details are added automatically
  (`"link": false` on a detail turns that off).
- **Ends.** List the steps where the flow finishes in `ends`, so the dead-end check knows.
- **Notes** (stickies) carry the designer's voice: assumptions, "not in the brief, but…",
  ideas for later, why something is split. Keep them short.

## Finding edge cases
Walk every step and ask:
- **Entry**: can the user land here from somewhere else (deep link, notification, email)?
  Are they signed in? Is it the first visit (onboarding)?
- **Input**: what if it's empty, invalid, duplicated, too long?
- **Data**: what if there is no data, not enough, or too much (more than 10 items → search)?
  What if a value is unknown ("undefined")?
- **System**: what if the call fails, is slow (loader), or the data changed meanwhile?
- **Exit**: can they go back, cancel, save a draft, resume later? What do they see when they
  return (is the filter visibly active)?
- **Roles**: does someone else need to approve, get notified, or see the result?

## Review checklist
- [ ] One goal and one persona, written at the top; every lane starts with an `entry`
- [ ] No dead ends: every screen and view leads on, or is listed in `ends`
- [ ] Every user action that moves the flow is on an arrow label
- [ ] Every step that loads or filters data has an empty / no-data `alert`
- [ ] Success messages are `notification`s, system rules are `note`s
- [ ] Repeated parts are drawn once as their own lane and linked with grey `link` circles
- [ ] Labels are plain text, no invented facts; unknowns are `TODO:` with a question to the user
- [ ] Assumptions beyond the brief are marked with a sticky
