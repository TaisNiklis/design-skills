# Swimlane journey map: method

## When this map, when another
| Question | Map |
|---|---|
| How does the journey feel to one person? Where do they struggle? | `customer-journey-map` |
| Which screens and decisions does a flow go through? | `user-flow` |
| Who does what at each step, and where does work pass between people and the platform? | **swimlane journey** |
| The same, with the classic frontstage / backstage / support layers | Swimlane journey with lanes grouped that way (see "Service blueprint layout") |

## Which map
| Kind | Shows | Use when |
|---|---|---|
| Current state ("as is") | How work is split today, with real handoffs and workarounds | Research synthesis, process audit, a case's "problem" section. **Default** |
| Future state ("to be") | Who does what after the redesign | A case's "solution" section; pair it with the as-is map so the removed handoffs and manual work are visible |

## Scenario boundaries
Name where the map starts (the trigger: "Customer leaves a request") and where it ends (the
outcome: "Kitchen installed and paid"). Things after the end (warranty, returns, repeat
orders) are a second map, unless the brief is about them. If the user isn't sure, end at the
moment the customer considers the job done and say what was left out.

## Lanes
A lane is anyone or anything that acts in the scenario. 3–6 lanes read well.

| `kind` | Who | Examples |
|---|---|---|
| `customer` | The person the service is for | Patient, buyer, tenant, new employee |
| `staff` | People on the provider's side | Receptionist, courier, support agent, manager, admin |
| `platform` | The product being designed: app, web, back office, automation | Booking platform, CRM, mobile app |
| `external` | Systems or organisations outside the team's control | Payment provider, lab, bank, government registry |

Order, top to bottom: customer → frontline staff → platform → back office → external.
That keeps what the customer sees at the top. A role that does both (an operator who answers
customers and also plans the couriers) goes where most of its work is; if it talks to the
customer at all, put it above the platform. If the platform has a customer-facing app and an
internal admin, they can be two `platform` lanes.

Name lanes by **role**, not by person ("Support agent", not "Olena").

### Too many roles
Real processes often have 8–10 roles. Options, in order:
1. **Merge roles that act at different steps** into one lane and name both: "Field crews
   (measurer, installers)" when the measurer works at step 2 and the installers at step 6.
   Say which role does what in the item ("Measurer photographs walls").
2. **Merge roles that always act together** ("Designer & workshop").
3. **Group external parties** into one `external` lane ("Contractors: carrier, stone
   supplier") unless a handoff between two of them matters.
4. Still more than 6: an **overview map** with merged lanes plus a **detail map** per phase
   (e.g. "Sale" and "Fulfilment"), each with its own lanes.

## Steps
Steps are moments of the interaction, named from the scenario's point of view, in time order.
Typical sets, adapt them:
- Service visit: Book → Get ready → Arrive / check in → Receive the service → Pay → Follow up
- Marketplace order: Order → Confirm → Prepare → Deliver → Receive → Return / review
- B2B onboarding: Sign → Set up account → Import data → Train the team → First use → Review
- Internal request: Submit → Triage → Approve → Fulfil → Close
4–7 steps. A step where every lane is busy and arrows cross is two steps.

### Long processes
A process of weeks (order → production → delivery → installation) still fits 5–7 steps:
merge stretches where nothing changes hands ("Prepay and produce"), and put the duration in
`time` ("Weeks 2–5"). Leave `time` out when it isn't known; don't write `[TODO]` there. More
than 7 steps that all matter: split into two maps by phase, with the last step of the first
map repeated as the first step of the second.

## Cells
- What **this lane** does at **this step**. Verb first, 3–8 words, at most 3 items.
- For the platform: what it **shows, checks, sends, stores, calculates**. Not technology
  ("Sends SMS confirmation", not "Twilio webhook").
- Empty cell = the role does nothing at this step. Leave it empty on purpose; it shows who is
  idle and where no one owns the step.

## Marks
| `mark` | Means | Look for |
|---|---|---|
| `gap` | Should happen at this step and doesn't: the system, or a person, is silent | No status update, no reminder, no notification, no one tells the next role. Write what *should* happen ("Tells the customer the delivery date"); the map labels it "Missing" |
| `pain` | Goes wrong inside this lane | Errors, rework, a customer giving up |
| `manual` | A person does by hand what the platform could do | Retyping, calling to confirm, copying between systems, spreadsheets on the side |
| `wait` | This lane waits for another one | "Waits for a call", "waits for approval" |

An item can carry several marks, most important first: `"mark": ["manual", "pain"]` (answers
status calls by hand, and it hurts). The first one sets the colour; the others are named.

Marks are the raw material for the insight: gaps, manual work and waits are what a redesign
usually removes. Keep marks for real problems; a map with every item marked says nothing.
When half the cells are marked, keep the strongest mark per item and move the rest to
step-level pains.

## Assumptions
`"assumption": true` on an item the material doesn't back (the map shows "?"). Use it item by
item, not only in `source`: the team can then confirm or strike each one in the session.

## Handoffs
A handoff is anything that passes from one lane to another at a step: data, a request, a
document, a call, a notification, a physical thing.
- `from`, `to` (lane ids) and `what` (2–4 words: "booking request", "paper form").
- At most 3 per step. Each is drawn as an arrow from the source cell's "→ Lane · what" line
  to the target card, entering it from the side. A handoff lives in one step: something sent
  at one step and used at the next is two moments (sent; received), not one arrow across
  steps. If a session adds a fourth handoff and the team wants it, keep it; the script only
  warns.
- `toItem`: the index (from 0) of the card in the target cell that the handoff triggers.
  Default: the first card.
- `missing: true`: a handoff that should happen and doesn't (the carrier agrees a date with
  the customer, and the team never hears). Drawn dashed red. Pair it with a `gap` item in the
  lane that should send it.
- A handoff into a lane that does nothing at that step gets an automatic "Receives: what"
  item; better to write what that lane does with it.
- Look for: handoffs that go through a person when they could go through the platform,
  handoffs that go back and forth, handoffs with no clear receiver.

## Step-level pains and opportunities
- `pains`: problems **between** lanes, which no single cell holds: no owner, data lost in a
  handoff, the same data entered twice, two lanes with different versions of the truth.
- `opportunities`: what to change at this step. Ideas, not promises. One per pain where
  possible.

## Service blueprint layout
If the user wants a classic service blueprint, keep the same JSON and order the lanes by
layer: customer actions (`customer`) → frontstage (`staff` the customer sees, the
customer-facing `platform`) → backstage (`staff` the customer doesn't see) → support
processes (internal `platform`, `external`). Name the layer in the lane `description`
("frontstage", "backstage"). The renderer draws no line of visibility; mention it to the user
if they need one, and add it in Figma.

## Evidence rules
- State the source in `source`: "6 staff interviews + shadowing, Mar 2026", "process docs +
  support tickets", or "team assumptions (to validate)".
- Never present assumptions as findings. An assumption-based map is a hypothesis to test;
  say so in the case too.
- Numbers (time per step, % of manual cases) only from the user's material. Unknown → `[TODO]`.
- NDA: no client names, real people's names or internal system names unless the user
  confirms they can be shown.

## Review checklist
- [ ] Scenario, scope (as is / to be) and source stated
- [ ] 3–6 lanes, named by role, each with a `kind`; customer on top
- [ ] The platform has its own lane and does something at most steps
- [ ] 4–7 steps, named as moments of the interaction, in time order
- [ ] Every lane acts in at least one step; empty cells are deliberate
- [ ] Every handoff has `from`, `to` and `what`; ≤ 3 per step
- [ ] Where the system or a person is silent, there is a `gap` item and/or a `missing` handoff
- [ ] Manual work, waits and pains are marked where they happen, not everywhere
- [ ] Every step-level pain has an opportunity or a `[TODO]`
- [ ] No invented facts or numbers; items not backed by the material have `assumption: true`
- [ ] `lang` matches the people who will read the map
- [ ] Cells are short (≤ 3 items, 3–8 words each); readable at the target size
- [ ] The 2–3 key moments are named in the report
