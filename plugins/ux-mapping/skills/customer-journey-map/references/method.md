# Customer journey map: method

## Which map
| Kind | Shows | Use when |
|---|---|---|
| Current state ("as is") | How it works today, with real pains | Research synthesis, audit, a case's "problem" section. **Default** |
| Future state ("to be") | The journey after the redesign | A case's "solution" section; pair it with the as-is map |
| Day in the life | Everything around the product, not only the product | Discovery, when the product's place in the day is unclear |
| Service blueprint | Adds front-stage / back-stage / systems rows under the journey | Many teams or systems behind the service. Add rows `frontstage`, `backstage`, `systems` to each stage; the renderer shows only the standard rows, so mention this to the user |

## Stages
Name them as the user would. Typical sets, adapt them:
- Product purchase: Notice need → Explore → Compare → Buy → Onboard → Use → Renew / leave
- B2B SaaS: Trigger → Research → Evaluate / trial → Approve internally → Onboard team → Adopt → Expand
- Service: Notice → Choose → Book → Prepare → Visit / receive → Follow up
4–7 stages. Fewer: the map hides detail. More: split into two maps.

## Rows
| Row | Content | Note |
|---|---|---|
| goal | What the user wants at this stage | One line |
| actions | What they do | Verbs |
| touchpoints | Where it happens (channel, screen, person) | Short nouns; shown as chips |
| thoughts | What they think or say | Real quotes from research when there are any |
| emotion | -2 … 2 | See scale. Optional `emotionLabel`: one word |
| pains | What goes wrong, costs time or trust | Concrete, observable |
| opportunities | What the product could do | One per pain where possible; ideas, not promises |

## Emotion scale
| Value | Meaning | Typical evidence |
|---|---|---|
| 2 | Delighted | Praise, recommends, finishes faster than expected |
| 1 | Satisfied | Gets it done, mild positive remarks |
| 0 | Neutral | Routine step |
| -1 | Frustrated | Hesitates, repeats steps, asks for help |
| -2 | Angry or gives up | Drop-off, complaint, support ticket, churn |

## Evidence rules
- State the source in `source`: "8 user interviews, Mar 2026", "support tickets + funnel
  analytics", or "team assumptions (to validate)".
- Never present assumptions as findings. An assumption-based map is a hypothesis to test;
  say so in the case too.
- Numbers (drop-off %, time on task, NPS) only from the user's material. Unknown → `[TODO]`.
- NDA: no client names, real people's names or internal system names unless the user
  confirms they can be shown.

## Review checklist
- [ ] One persona, one scenario, scope (as is / to be) and source stated
- [ ] 4–7 stages, named from the user's point of view, in time order
- [ ] Every stage has a goal, actions and touchpoints
- [ ] Emotion set for every stage and backed by a pain, a quote or data
- [ ] The lowest points have pains that explain them
- [ ] Every pain has an opportunity or a `[TODO]`
- [ ] No invented quotes or numbers; assumptions are labelled
- [ ] Cells are short (≤ 3 items, 3–8 words each); readable at the target size
- [ ] The 2–3 key moments are named in the report
