# Swimlane journey map on a FigJam board

The board is built by code: `scripts/figjam.cjs build` writes JavaScript that the Figma MCP tool
`use_figma` runs inside the board. Nothing is drawn by hand, so the board always matches the
JSON and can be rebuilt in place.

## Before the first call
- Load the Figma skills `figma-use` and `figma-use-figjam` (in `skillNames` of every
  `use_figma` call: `figma-use,figma-use-figjam`).
- Call `create_session` with the board's file key (from `figma.com/board/<fileKey>/…`) and
  pass its `sessionId` to every Figma call.
- The generated code must be under 50 000 characters (`figma.cjs` refuses otherwise). A map
  that big is too big to read anyway: split it (see "Long processes" in `method.md`).

## What the build makes
One **section** named after the map's `title`, on the page given by `--page` (default
`swimlane-journey`; created if missing). Other pages and other nodes on the page are not
touched. A new map is placed to the right of what's already on the page.

| Part | Node | Notes |
|---|---|---|
| Title, scenario / scope / source line | text | Charcoal and grey |
| Legend | small colour swatches (`legend <key>`) + vector arrows + text | Only the card colours, marks and arrow kinds the map uses |
| Session hint | text | "dot-vote the 3 places that hurt most…", in the map's language; mentions (?) only if the map has assumptions |
| Step headers | violet shapes named `step N` | "N. Name" and the time on a second line |
| One band per lane | section named after the lane, tinted by `kind` | Lane label on the left |
| Items | rounded shapes named `item <step> <lane> <n>` | One per item, 320 px wide, height fitted to the text |
| Handoff label | text `→ Lane · what` under the source cell | Red with "missing" for a missing handoff |
| Handoff arrow | group of vectors named `handoff <step> <n> <from> <to>` | Leaves the label line, turns in the gutter right of the step, enters the target card from the side; dashed red if missing. Arrows into the same card enter at different heights |
| Pain points, Opportunities | two more bands | Red and green cards |

Card colours (FigJam shape palette): white = action, light teal = what the platform does,
light pink = `gap` (text starts with "Missing:"), light red = `pain`, light orange = `manual`,
light grey = `wait`, light green = opportunity. A second mark is added to the text as
"(+ Manual work)"; an assumption starts with "(?)".

### Why the arrows are vectors, not FigJam connectors
FigJam's elbow connectors pick their own route. Attached to the right edges of two cards in
the same column, they run along the card edges and end in a corner, or point at empty space,
so you can't see which card the arrow enters. The build draws each arrow as vectors with a
fixed shape: out of the source line, along the gutter, into the target card's side. The cost:
they don't follow a card that someone drags. Change the JSON and rebuild instead.

Connectors the **team** draws between cards during a session are fine: `read` turns them into
handoffs.

## Rebuilding
Pass the `rootId` the previous build returned: `figjam.cjs build … --replace <rootId>`. Without
it, the build looks for a section with the same title on the page. The old section is removed
(connectors attached to its cards first, so nothing dangles) and the new one takes its place.
**Read the board back first** if the team has worked on it, or their changes are lost.

What survives a rebuild:
- **Comment stickies** (yellow, blue, violet) stay where they were. Pass `--drop-notes` once
  they are dealt with.
- **Stamps** (dot votes) go back onto the card with the same text, at the same spot on it; a
  stamp whose card text changed stays where it was. `--drop-notes` removes them too.
- **Everything else** is drawn from the JSON. The team's coloured stickies and connectors
  become cards and arrows once they are in the JSON (`read` → `apply`); a connector not merged
  into the JSON is removed.
- `votes` and `added` (a card the team added) are kept in the JSON as a record; the board
  doesn't draw them.

The build returns `carriedOver: { notes, stamps, stampsOnCards }`.

## Reading the board back
`figjam.cjs read --input swimlane.json --out read.js --root <rootId>` → run with `use_figma`.
It places every card and sticky in the section by its position: the band it sits in gives the
lane, the nearest step header gives the step, top-to-bottom order gives the order in the cell.

| What the team did | What `read` returns |
|---|---|
| Edited a card's text | The new text, in `map` and in `changes` |
| Recoloured a card or changed its "(+ …)" | The new marks, in `map` and in `changes` ("old → new") |
| Added a sticky in a lane | An item with `added: true`; red, orange, grey, pink stickies become `pain`, `manual`, `wait`, `gap` |
| Yellow, blue or violet sticky | A comment in `comments` (not an item) |
| Deleted a card | Gone from `map`, listed in `changes` |
| Deleted an arrow | Gone from `map`, listed in `deletedHandoffs` |
| Drew a connector between two cards in different lanes | A handoff in `map` and `newHandoffs` (dashed → `missing`); its label becomes `what` |
| Drew it from a card in one step to a card in another | Not in `map`: listed in `crossStepHandoffs`; `apply --cross target` puts it in the target's step |
| Added a card above the one an arrow pointed at | The arrow still points at its card (found by layer name), `toItem` is updated |
| Put stamps (dot votes) on a card | `votes: N` on the item |
| Dropped something outside the bands | `unplaced`, with the nearest step |

Save the object `read` returns, as it is, to a file and run
`figjam.cjs apply --read read.json --out swimlane.v2.json`: it prints all of the above for the
user, checks the map and saves it. Agree with the user what goes in, then rebuild.

Limits worth telling the team:
- **Stamps** can only be placed by people in FigJam (the plugin API can't create them).
- **A deleted arrow** leaves its "→ Lane · what" line on the board until the rebuild.
- **The order of cards** in a cell is read top to bottom: a card dragged between two others
  lands there in the JSON.

## Pitfalls
- `get_figjam` gives node ids; `get_metadata` does not work on FigJam files.
- Stickies can't be resized (240 px), which is why items are shapes. Shapes keep ~32 px of
  inner padding; the build measures text with that in mind. If a FigJam update changes it and
  text gets cut ("…"), adjust `SHAPE_PAD` in `scripts/figjam-build.js`.
- Removing a section also removes connectors attached to its cards; the build removes them
  first. Don't loop over `children` while removing.
- Plugin data isn't available through `use_figma`: the build identifies nodes by their names.
  Don't rename `step N`, `item …` or `handoff …` layers.
