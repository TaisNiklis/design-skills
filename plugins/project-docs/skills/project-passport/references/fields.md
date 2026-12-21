# What goes into a project passport

The passport is the one place where the current truth about a client project lives. It is not
a task tracker, not a transcript archive and not a design file: it points to those.

Fields are grouped by the tab they appear in. **Tier** says how often the field turns up in
charters, project posters, RAID logs, decision logs and client-call templates (see
`research.md`):

- **core**: in almost every source; fill it from the first call.
- **common**: in most sources; fill it when it comes up.
- **situational**: only some projects need it; leave it out rather than writing "n/a".

## Overview

| Field | JSON | Tier | Why it is there |
|---|---|---|---|
| Project name, client | `project.name`, `project.client` | core | What and for whom |
| One-line summary | `project.summary` | core | What we are changing and why, in one sentence |
| Phase | `project.phase` | core | Where we are now: discovery, research, UX, UI, test, handoff |
| Health + note | `project.health`, `project.healthNote` | core | on-track / at-risk / off-track and the reason, so a risk is never hidden in a call log |
| Start, deadline | `project.start`, `project.deadline` | core | The fixed dates |
| Milestones | `milestones[]` | core | name, date, status (done / current / next) |
| Next milestone | `project.nextMilestone` | common | The one date everyone is working towards |
| Next call | `project.nextCall` | common | date, title, agenda: built from open questions and actions |
| Since the last call | `calls[last].changes` | core | Rendered automatically from the latest call |
| Problem | `goals.problem` | core | The problem in the user's and business's terms |
| Business goals | `goals.business[]` | core | What the client wants to achieve |
| Success metrics | `goals.metrics[]` | common | name, baseline, target, source. Never invent a baseline |
| Audience | `goals.users[]` | core | Who the product is for: segments, roles, situations |
| Scope in / out | `scope.in[]`, `scope.out[]` | core | "Out" matters as much as "in": it stops scope creep |
| Deliverables | `scope.deliverables[]` | core | name, status, due |
| Team | `team[]` | core | name, role, side (us / client), who approves, how to reach them |
| Constraints | `constraints[]` | core | tech, brand, legal, budget, time: each with its source call |
| Risks | `risks[]` | common | text, impact, plan |
| Action items | `actions[]` | core | text, owner, side, due, status: only the ones agreed on calls, not the whole task list |
| Glossary | `glossary[]` | situational | The client's own words and abbreviations |
| Assumptions | `assumptions[]` | situational | What we take as true without proof; turn each into a question when it matters |

## From the client

| Field | JSON | Tier | Why it is there |
|---|---|---|---|
| Materials and access | `inputs[]` | core | what, kind, from whom, status (requested / received), date or due, link, source call |
| Facts and numbers | `facts[]` | common | What the client told us (traffic split, conversion, call volume), who said it and what it rests on |

Typical `inputs` for a product-design project:

- **brief**: brief, goals deck, previous RFP.
- **brand**: brand book, UI kit or design system, fonts, logo files, image library.
- **access**: analytics (GA, Mixpanel, Amplitude), heatmaps (Hotjar, Clarity), Figma, staging, admin panel, CMS.
- **data**: funnel exports, support tickets, call-centre logs, NPS and reviews, app-store reviews.
- **research**: earlier research reports, personas, CJMs, competitor lists.
- **tech**: API docs, data model, platform limits, release process.
- **content**: texts, prices, legal copy, translations.
- **legal**: consent wording, regulatory requirements, accessibility level.

## Questions (question bank)

| Field | JSON | Tier |
|---|---|---|
| id, text | `questions[].id`, `.text` | core |
| status: open / answered | `.status` | core |
| owner (who must answer), due | `.owner`, `.due` | core |
| answer and the call it was answered in | `.answer`, `.answeredIn` | core |
| topic | `.topic` | common |
| who asked: us / client | `.askedBy` | common |

Rule: a question is closed only by an answer, never by being forgotten. Anything still being
discussed on a call is a question, not a decision.

## Decisions (decision bank)

| Field | JSON | Tier |
|---|---|---|
| id, date, decision | `decisions[].id`, `.date`, `.text` | core |
| why | `.why` | core |
| who approved | `.by` | core |
| source call | `.source` | core |
| alternatives considered | `.alternatives[]` | common |
| replaces / replaced by | `.supersedes`, `.status: "superseded"` | common |

Rule: never delete a decision. When it changes, add a new one with `supersedes` and mark the
old one `superseded`, so "why did we do it this way?" has an answer months later.

## Documents and links

`docs[]`: label, url, kind (design, research, client, tech, contract, meetings), from (us /
client), date, note. One list, grouped by kind, so nobody searches chat history for a link.

## Calls

`calls[]`: id, date, title, participants, summary (2–3 sentences), changes, optional recording
link. Each change is `{ kind: added | changed | closed | removed, type, ref, text }`; `ref`
points at a decision, question, action or input id.

## What stays out

- Full transcripts and recordings: link them in `docs` or `calls[].recording`.
- The whole task backlog: it lives in the tracker; the passport keeps only agreed next steps.
- Design iterations and screenshots: they live in Figma; the passport links the file.
- Personal opinions about people. In a passport shared with the client, also budget and
  internal notes.
