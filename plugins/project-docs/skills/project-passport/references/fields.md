# What goes into a project passport

The passport is the one place where the current truth about a client project lives. It is not
a task tracker, not a transcript archive and not a design file: it points to those.

The page is one column throughout: sections follow one another, never side by side. The one
exception is the category list in Documents (see below). It has five tabs: **Overview**,
**Next steps**, **Project description** (with a page per role and per feature), **Documents**
and **History**.

**Tier** says how often a field turns up in charters, project posters, RAID logs, decision logs
and client-call templates (see `research.md`): **core** in almost every source, fill it from
the first call; **common** in most, fill it when it comes up; **situational**, leave it out
rather than writing "n/a".

## Provenance: every fact says where, when and who

Every item (scope line, decision, question, action, constraint, risk, fact, metric, note, role,
feature and each `history` entry) carries:

- `source`: the id of where it came from: a `sources[]` entry (call, research, email, chat,
  workshop) or a `docs[]` entry (a document or link). The source gives **where** and **when**.
- `by`: **who** decided it or said it.

Roles and features keep a `history[]` of `{ date, source, by, text }`, oldest first, so their
whole story stays on them. Never overwrite a field silently: add a history entry. Ids written
in text (`Q-03`, `D-05`, `doc-01`) become links.

## Meta

`meta`: `lang` (`en` or `uk`: page labels), `version` (+1 on every update), `updated` (date),
`updatedAfter` (the source of the latest update; its items get a New / Updated badge),
`accent` (optional colour), `theme` (optional default: `light` or `dark`; without it the page
follows the system, and the reader can switch), `artifact` (optional id of the published page, so updates replace
it), `illustrative` (only in examples: a note that the content is made up).

## Overview

| Field | JSON | Tier | Why |
|---|---|---|---|
| Summary | `project.summary` | core | What we are changing and why, in one sentence |
| Phase, health + note | `project.phase`, `.health`, `.healthNote` | core | on-track / at-risk / off-track and the reason |
| Deadline, next milestone | `project.deadline`, `.nextMilestone`, `milestones[]` | core | The dates everyone works towards |
| Next call | `project.nextCall` | common | date, title, agenda (from open questions and actions) |
| Where we are now | `project.stageNote`, `.stageSource` | core | 2–4 sentences on the current stage; rewrite after every update |
| Risks | `risks[]` | common | text, impact (high / medium / low), mitigation, source, by; right after "where we are now", because they say what can go wrong next |
| Scope: in | `scope.in[]` | core | text, status (done / in-progress / planned), refs to features, source |
| Scope: discussed, not in | `scope.out[]` | core | text, note (phase 2, separate project…), source, by: who ruled it out, and when |
| Project team | `team[]` | core | name, role, side, who approves, how to reach them |
| Constraints | `constraints[]` | core | type (tech, brand, legal, budget, time), text, source, by |
| Assumptions | `assumptions[]` | situational | What we take as true without proof |
| Glossary | `glossary[]` | situational | The client's own words |

## Next steps

A tab of its own, second, because it is what people open the passport for between calls.

- The next call on top: `project.nextCall` (date, title, agenda).
- **We do** and **Client does**: open `actions[]` (id, text, owner, side: us / client, due,
  status, source), split by `side`. The tab count is the number of open actions.
- Done actions folded below.

## Project description

The main view describes the product in detail; roles and features each get their own page.

| Field | JSON | Tier | Why |
|---|---|---|---|
| What the product is | `product.description` | core | What it does, for whom, where it runs |
| Platforms | `product.platforms[]` | core | Web, iOS, Android, admin… |
| Who it is for | `product.users[]` | core | Segments and situations |
| Brief | `product.brief` | core | `source` (the brief document), problem, business goals, metrics (name, baseline, target, source, by) |
| What we know | `product.facts[]` | common | Facts and numbers from the client or research, each with source and by |
| Project-wide questions | `questions[]` with `about: "project"` | core | Questions not about one role or feature |
| User roles | `product.roles[]` | core | id, name, description, can[], cannot[], source, by, history[] |
| Features | `product.features[]` | core | id, name, area, status, where, figma, roles[], summary, how[], rules[], notes[], refs[] (decisions), history[] |

A **role page** shows the description, can / cannot, the features that list this role, the
questions about it, its history and the documents it draws on.

A **feature page** shows the summary, where it lives, for which roles, how it works, rules, what
we know (`notes[]`), its questions (open and answered), the decisions in `refs`, its history of
changes and the documents it draws on.

Feature `status`: idea, planned, designing, approved, in-dev, released.

## Questions

`questions[]`: id, text, `about` (`"project"`, a role id or a feature id), topic, askedBy (us /
client), owner, due, status (open / answered), answer, answeredIn, answeredBy, source.

A question is shown on the page of what it is about, and again in History → Questions, where
all of them can be filtered by open / answered. It is closed only by an answer. Anything still
being discussed is a question, not a decision.

## Documents

`docs[]`: id, label, url, kind (brief, design, access, data, tech, content, legal, research,
contract, meetings), from (client / us), by, date, status (received / requested), due,
`comment` (what is inside, in detail, and what matters in it), source (the call where it was
asked for or handed over), optional `changes[]` when the document itself changed something.

A category list sits on the left (on a phone, a row of chips on top): "Waiting from the client"
first, then each `kind` in the order it first appears, with counts. Each item is an anchor
(`#cat-waiting`, `#cat-<kind>`) and the current one is marked while scrolling.

Requested documents show first, with their due date. Each document lists where it is used,
computed from every `source` that points at it. There is no separate "from the client" list:
materials, accesses and links are all documents.

## History

- **Timeline**: `sources[]` (id, type, date, title, participants or author, summary, link,
  `changes[]`) plus documents that have `changes[]`, newest first, with the next call on top.
  A change is `{ kind: added | changed | closed | removed, type, ref, text }`.
- **Decisions**: `decisions[]` (id, date, text, why, alternatives[], by, source, supersedes,
  status). Never delete: supersede.
- **Questions**: all of them, open first, so nothing unclosed gets lost.

## What stays out

- Full transcripts and recordings: link them in `docs`.
- The whole task backlog: the tracker has it; the passport keeps agreed next steps.
- Design iterations: Figma has them; the passport links the file.
- Personal opinions about people. In a passport shared with the client, also budget and
  internal notes.
