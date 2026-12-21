# Legend (the owner's notation)

Taken from the owner's FigJam board "For test task" (legend and the ad-analytics dashboard flow
drawn with it). Every flow this skill draws uses exactly these styles; `scripts/figjam-runtime.js`
holds the same values in `STYLE`. Change both together.

All shapes are FigJam "shape with text", Inter Medium 16, stroke 4 px. Dashed = `[16, 10]`.
Dark text is `#000000` at 80 % opacity.

| `type` | Looks like | Means | Use for |
|---|---|---|---|
| `entry` | Black circle `#1E1E1E`, white text, 160 | **Flow entry**: where this flow starts | The first step of every lane: the screen or event the user comes from ("Dashboard", "Choose period") |
| `link` | Grey circle `#757575`, white text, 160 | **Relation with another flow** | A step that has its own flow (drawn in another lane or on another board), and the screen the user returns to at the end of a sub-flow |
| `screen` | Filled violet rounded rectangle `#874FFF`, white text, 180×140 | **Screen** | A key screen or page of the product |
| `view` | White rounded rectangle, violet stroke `#874FFF`, 180×140 | A state on top of a screen | Dropdown, modal, drawer, tooltip, loader, customisation panel |
| `tab` | White rounded rectangle, light-violet stroke `#DCCCFF`, 180×80 | **Main tab / section** | A tab or section inside a screen |
| `subtab` | Same, dashed | **Sub tab / section** | A sub-tab or nested section |
| `info` | Light violet `#DCCCFF`, dashed violet `#874FFF`, 220 wide | **Info** | What a screen shows or lets the user do: content, metrics, options, rules per variant (e.g. week / month / year) |
| `alert` | White, dashed red `#F24822` | **Alerts** | Empty states, errors, blocked or no-data states, with what the user is offered |
| `notification` | Light blue `#C2E5FF`, dashed blue `#3DADFF` | **Notifications** | Toasts, success and confirmation messages |
| `note` | Grey `#D9D9D9`, dashed `#A5A5A5` | **Note** | System behaviour and edge rules ("if unknown, show 'undefined'", "the filter looks active") |
| arrow | Elbowed, `#757575`, 4 px, open arrowhead | Transition | Every move from one step to the next |
| arrow label | White text on a `#757575` chip | **User action** | What the user does to move on: "Choose period (optional)", "Hover on metric". No label = the system moves on by itself |
| sticky | Yellow sticky `#FFE299` | Comment | Designer's assumptions, ideas, "not in the brief, but…", why a part is drawn separately |

## Layout rules (from the owner's board)
- The main flow runs **left to right** in one row: entry → screens, links and views, with user
  actions on the arrows.
- **Details hang below** the step they describe, in one column, chained top to bottom with arrows
  (`under`). A message that follows from a detail sits **to the right** of it (`beside`).
- **Repeated sub-flows are drawn once** in their own row (lane) below the main one, starting with
  a black `entry` and ending with a grey `link` back to the screen. In the main row the same step
  is a grey `link` circle. (Owner's note: "drawn separately because it repeats on other pages".)
- Stickies sit next to what they comment on; they never replace a step.
- One board page per product area; one FigJam section per flow, named after the flow, plus a
  legend section above it.
