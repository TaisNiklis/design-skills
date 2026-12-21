# How people keep project information: what the research says

Desk research from December 2026, done to decide what the passport holds and how it is laid
out. Most sources are vendor guides and templates, not studies: they show common practice,
not proof. Numbers from surveys are self-reported.

## 1. Searching costs a lot of time, and the cost comes from scattered tools

- Atlassian's 2025 State of Teams survey (12,000 knowledge workers): about a quarter of the
  work week goes to searching for information. APQC (982 workers): about 2.8 hours a week
  looking for or requesting information. Older estimates (IDC, McKinsey) range from 5 to 9
  hours a week; one review traces a widely quoted IDC figure and finds it is not in the paper.
  [Cottrill Research](https://cottrillresearch.com/various-survey-statistics-workers-spend-too-much-time-searching-for-information/),
  [APQC](https://www.apqc.org/about-apqc/news-press-release/apqc-survey-finds-one-quarter-knowledge-workers-time-lost-due),
  [critique of the IDC figure](https://www.linkedin.com/pulse/time-spent-searching-chronology-myth-some-recent-research-white)
- HBR (2022, 137 people at three Fortune 500 companies): people switched between apps about
  1,200 times a day and spent just under four hours a week reorienting after switches.
  [HBR](https://store.hbr.org/product/how-much-time-and-energy-do-we-waste-toggling-between-applications/H0777V)

**For the passport:** one page that holds the current state and links out to everything else
(Figma, Drive, recordings). Search across all tabs. Every fact links to the call it came from,
so nobody has to dig through recordings.

## 2. One living document beats many documents

- GitLab's "handbook first": the handbook is the single source of truth; a change is written
  there first, and messages about it link to it.
  [GitLab handbook](https://handbook.gitlab.com/handbook/company/culture/all-remote/handbook-first/)
- Atlassian's project poster: a one-page project overview that is meant to be a living
  document, updated as the project changes.
  [Atlassian project poster](https://www.atlassian.com/software/confluence/templates/project-poster)
- Notion's guide for agencies: one top-level page per client as that client's wiki; clients
  can view and comment but not edit.
  [Notion for creative agencies](https://www.notion.com/help/guides/how-agencies-manage-work)

**For the passport:** it is updated after every call, not written once. The version and "updated
after …" sit at the top. A client-facing copy can be shared read-only.

## 3. What a charter or "project passport" contains

- Project charters (Government of Canada guide, Asana, ClickUp, The Digital Project Manager):
  objectives, scope with explicit exclusions, deliverables, stakeholders and roles,
  assumptions, constraints, risks, milestones, approvals.
  [Canada.ca charter guide](https://www.canada.ca/en/treasury-board-secretariat/services/information-technology-project-management/project-management/project-charter-guide.html),
  [Asana](https://asana.com/resources/project-charter),
  [The Digital Project Manager](https://thedigitalprojectmanager.com/projects/scope-management/project-charter/)
- "Паспорт проєкту" in post-Soviet practice (Skyeng, HSE templates): general info, goals and
  tasks, problem, participants and structure, resources and budget, stages and dates, risks,
  expected results. No official Ukrainian template turned up.
  [Skyeng](https://skyeng.ru/it-industry/management/instrukciya-po-sozdaniyu-pasporta-proekta/)

**For the passport:** the Overview tab carries the charter fields. Scope always has an "out of
scope" list.

## 4. Running logs: RAID and decision logs

- RAID log: risks, assumptions, issues, dependencies (the letters sometimes mean actions and
  decisions). Only useful if kept current.
  [Atlassian](https://www.atlassian.com/agile/project-management/raid-log),
  [Asana](https://asana.com/resources/raid-log)
- Decision logs: the decision, its context, the options considered, the rationale, who decided,
  the date, links to affected documents. Recording rejected options shows the trade-off.
  [Microsoft engineering playbook](https://playbook.microsoft.com/code-with-engineering/design/design-reviews/decision-log/),
  [Atlassian design decision](https://www.atlassian.com/software/confluence/templates/design-decision),
  [Plane](https://plane.so/blog/decision-log-what-it-is-why-teams-use-it-and-template)

**For the passport:** separate Questions and Decisions tabs ("banks"), with ids, owners, "why",
"considered" and the source call. Decisions are superseded, never deleted.

## 5. After a client call: decisions, actions, open questions

- Client-call templates agree on three lists: decisions, action items with owners and dates,
  open questions. Only settled decisions go in "decisions"; anything still discussed is an
  open question. Owners and dates are written only when confirmed, otherwise "to confirm".
  [ClickUp](https://clickup.com/blog/client-meeting-notes-templates/),
  [Zoom template](https://www.zoom.com/gallery/templates/decisions-open-questions-2ts8mphr120xz8rtq5vl8pdg0),
  [Notta](https://www.notta.ai/en/explore/tool/client-meeting-minutes-template),
  [Granola](https://www.granola.ai/blog/client-meeting-notes-template)

**For the passport:** each update after a call produces exactly these lists plus changes to
scope, dates and risks. The user confirms them before they are written.

## 6. What to ask the client for

- Onboarding checklists for design work: brand guidelines and fonts, pattern libraries or UI
  kits, analytics and heatmap access, earlier research and reports, access credentials. Ask
  through one tracked list rather than email, and check each access works.
  [Contra](https://contra.com/p/EBNRlgce-the-ultimate-web-designer-onboarding-checklist-start-your-project-right),
  [Tuts+](https://webdesign.tutsplus.com/handle-design-projects-like-a-pro-with-a-client-onboarding-process--cms-107260a)

**For the passport:** the "From the client" tab splits materials into "waiting for" (with due
date and overdue mark) and "received", and keeps client-stated facts with who said them.

## 7. Organise by what you act on

- PARA (Tiago Forte): projects, areas, resources, archives, ordered from most to least
  actionable. [Forte Labs / Every](https://every.to/praxis/para-an-introduction-827085)
- Tabs suit related content that people look at one part at a time; they are not a substitute
  for page navigation. [NN/g: Tabs, used right](https://www.nngroup.com/articles/tabs-used-right/)

**For the passport:** the tabs go from most to least actionable: Overview (what needs doing),
From the client, Questions, Decisions, Documents, Calls. Counts on tabs show open items. In
print, all tabs follow one another.
