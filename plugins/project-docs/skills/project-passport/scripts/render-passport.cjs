#!/usr/bin/env node
// Render a project passport (JSON, see examples/medvisit.json) to one self-contained HTML page with tabs:
// Overview · From the client · Questions · Decisions · Documents · Calls.
//   node render-passport.cjs --input passport.json --out passport.html [--preview passport.png] [--tab questions] [--width 1280]
// Items whose `source` is the latest call are highlighted as new. Every tab is in the page; without
// script, and in print, they show one after another. Playwright is needed only for --preview.
const fs = require('fs');
const path = require('path');

const args = {}; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; args[k] = v; }
if (!args.input || !args.out) { console.error('usage: render-passport.cjs --input passport.json --out passport.html [--preview out.png] [--tab overview|client|questions|decisions|docs|calls]'); process.exit(1); }

const D = JSON.parse(fs.readFileSync(args.input, 'utf8'));
const meta = D.meta || {}, P = D.project || {};
const lang = meta.lang === 'uk' ? 'uk' : 'en';

const L = {
  en: {
    tabs: { overview: 'Overview', client: 'From the client', questions: 'Questions', decisions: 'Decisions', docs: 'Documents', calls: 'Calls' },
    updated: 'Updated', after: 'after', phase: 'Phase', health: 'Health', deadline: 'Deadline', next: 'Next milestone',
    daysLeft: n => n >= 0 ? `${n} days left` : `${-n} days overdue`, 'on-track': 'On track', 'at-risk': 'At risk', 'off-track': 'Off track',
    since: 'Since the last call', nextCall: 'Next call', agenda: 'Agenda', nextSteps: 'Next steps', us: 'Us', client: 'Client', done: 'Done',
    goals: 'Goals and success metrics', business: 'Business goals', users: 'Who it is for', scope: 'Scope', in: 'In scope', out: 'Out of scope', deliverables: 'Deliverables',
    milestones: 'Milestones', team: 'Team', approves: 'approves', constraints: 'Constraints', assumptions: 'Assumptions', risks: 'Risks', plan: 'Plan', glossary: 'Glossary',
    waiting: 'Waiting for', received: 'Received', facts: 'Facts and numbers from the client', evidence: 'Based on', materials: 'Materials and access', from: 'From', when: 'When',
    open: 'Open', answered: 'Answered', all: 'All', asked: { us: 'we asked', client: 'client asked' }, owner: 'answers', due: 'due', overdue: 'overdue',
    active: 'In force', superseded: 'Superseded', replacedBy: 'replaced by', replaces: 'replaces', why: 'Why', considered: 'Considered',
    by: 'Approved by', fromUs: 'from us', fromClient: 'from client', with: 'With', search: 'Search the passport', nothing: 'Nothing found',
    kind: { added: 'New', changed: 'Changed', closed: 'Closed', removed: 'Removed' }, dstatus: { done: 'Done', 'in-progress': 'In progress', planned: 'Planned' },
    impact: { high: 'High', medium: 'Medium', low: 'Low' },
  },
  uk: {
    tabs: { overview: 'Огляд', client: 'Від клієнта', questions: 'Питання', decisions: 'Рішення', docs: 'Документи', calls: 'Дзвінки' },
    updated: 'Оновлено', after: 'після', phase: 'Етап', health: 'Стан', deadline: 'Дедлайн', next: 'Наступна віха',
    daysLeft: n => n >= 0 ? `ще ${n} дн.` : `прострочено на ${-n} дн.`, 'on-track': 'За планом', 'at-risk': 'Є ризик', 'off-track': 'Відставання',
    since: 'З останнього дзвінка', nextCall: 'Наступний дзвінок', agenda: 'Порядок денний', nextSteps: 'Наступні кроки', us: 'Ми', client: 'Клієнт', done: 'Виконано',
    goals: 'Цілі та метрики успіху', business: 'Бізнес-цілі', users: 'Для кого', scope: 'Обсяг робіт', in: 'Входить', out: 'Не входить', deliverables: 'Результати',
    milestones: 'Віхи', team: 'Команда', approves: 'затверджує', constraints: 'Обмеження', assumptions: 'Припущення', risks: 'Ризики', plan: 'План', glossary: 'Глосарій',
    waiting: 'Чекаємо', received: 'Отримано', facts: 'Факти й цифри від клієнта', evidence: 'Джерело', materials: 'Матеріали і доступи', from: 'Від кого', when: 'Коли',
    open: 'Відкриті', answered: 'Закриті', all: 'Усі', asked: { us: 'питали ми', client: 'питав клієнт' }, owner: 'відповідає', due: 'до', overdue: 'прострочено',
    active: 'Чинні', superseded: 'Скасовані', replacedBy: 'замінено на', replaces: 'замість', why: 'Чому', considered: 'Розглядали',
    by: 'Затвердив(ла)', fromUs: 'від нас', fromClient: 'від клієнта', with: 'Учасники', search: 'Пошук по паспорту', nothing: 'Нічого не знайдено',
    kind: { added: 'Нове', changed: 'Змінено', closed: 'Закрито', removed: 'Прибрано' }, dstatus: { done: 'Готово', 'in-progress': 'В роботі', planned: 'Заплановано' },
    impact: { high: 'Високий', medium: 'Середній', low: 'Низький' },
  },
}[lang];

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const arr = v => (Array.isArray(v) ? v : v ? [v] : []);
const day = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); };
const fmt = (s, year) => s ? day(s).toLocaleDateString(lang === 'uk' ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }) : '';
const calls = arr(D.calls).slice().sort((x, y) => (x.date > y.date ? 1 : -1));
const callById = Object.fromEntries(calls.map(c => [c.id, c]));
const last = callById[meta.updatedAfter] || calls[calls.length - 1];
const today = meta.updated ? day(meta.updated) : new Date();
const daysTo = s => Math.round((day(s) - today) / 864e5);
const isNew = it => !!(last && it && (it.source === last.id || it.answeredIn === last.id));
const nw = it => (isNew(it) ? ' new' : '');
const src = id => id && callById[id] ? `<a class="src" href="#${esc(id)}">${esc(fmt(callById[id].date))}</a>` : '';
const due = (d, open) => d ? `<span class="${open && daysTo(d) < 0 ? 'late' : ''}">${L.due} ${esc(fmt(d))}${open && daysTo(d) < 0 ? ` · ${L.overdue}` : ''}</span>` : '';
const sec = (title, body, cls = '') => body ? `<section class="sec ${cls}"><h2>${title}</h2>${body}</section>` : '';
const ul = (items, cls = 'dots') => items.length ? `<ul class="${cls}">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';

const G = D.goals || {}, S = D.scope || {}, ms = arr(D.milestones);
const nextMs = ms.find(m => m.id === P.nextMilestone) || ms.find(m => m.status !== 'done');
const Q = arr(D.questions), openQ = Q.filter(q => q.status !== 'answered');
const A = arr(D.actions), openA = A.filter(x => x.status !== 'done'), doneA = A.filter(x => x.status === 'done');
const DEC = arr(D.decisions), liveD = DEC.filter(d => d.status !== 'superseded');
const IN = arr(D.inputs), waitIn = IN.filter(x => x.status !== 'received'), gotIn = IN.filter(x => x.status === 'received');
const replacedBy = Object.fromEntries(DEC.filter(d => d.supersedes).map(d => [d.supersedes, d.id]));

// ---------- overview ----------
const changeList = c => `<ul class="changes">${arr(c.changes).map(x => `<li><span class="k ${esc(x.kind)}">${esc(L.kind[x.kind] || x.kind)}</span><span>${esc(x.text)}${x.ref ? ` <a class="ref" href="#${esc(x.ref)}">${esc(x.ref)}</a>` : ''}</span></li>`).join('')}</ul>`;
const stats = `<div class="stats">
  <div><span>${L.phase}</span><b>${esc(P.phase)}</b></div>
  <div><span>${L.health}</span><b class="pill ${esc(P.health)}">${esc(L[P.health] || P.health)}</b></div>
  ${P.deadline ? `<div><span>${L.deadline}</span><b>${esc(fmt(P.deadline, true))}</b><small>${L.daysLeft(daysTo(P.deadline))}</small></div>` : ''}
  ${nextMs ? `<div><span>${L.next}</span><b>${esc(nextMs.name)}</b><small>${esc(fmt(nextMs.date, true))} · ${L.daysLeft(daysTo(nextMs.date))}</small></div>` : ''}
</div>${P.healthNote && P.health !== 'on-track' ? `<p class="hnote ${esc(P.health)}">${esc(P.healthNote)}</p>` : ''}`;
const steps = `<ol class="steps">${ms.map(m => `<li class="${esc(m.status)}"><i></i><b>${esc(m.name)}</b><small>${esc(fmt(m.date))}</small></li>`).join('')}</ol>`;
const action = x => `<li class="item s${nw(x)}" id="${esc(x.id)}"><span class="box${x.status === 'done' ? ' on' : ''}"></span><div><p>${esc(x.text)}</p><small>${esc(x.owner)} · ${due(x.due, x.status !== 'done')} ${src(x.source)}</small></div></li>`;
const actions = `${['us', 'client'].map(s => { const l = openA.filter(x => x.side === s); return l.length ? `<h4>${L[s]}</h4><ul class="list">${l.map(action).join('')}</ul>` : ''; }).join('')}
  ${doneA.length ? `<details><summary>${L.done} · ${doneA.length}</summary><ul class="list">${doneA.map(action).join('')}</ul></details>` : ''}`;
const nc = P.nextCall;
const goals = `${G.problem ? `<p class="lead">${esc(G.problem)}</p>` : ''}
  ${arr(G.metrics).length ? `<div class="metrics">${arr(G.metrics).map(m => `<div class="metric${nw(m)}"><span>${esc(m.name)}</span><div><b>${esc(m.baseline)}</b><i>→</i><b class="t">${esc(m.target)}</b></div></div>`).join('')}</div>` : ''}
  ${arr(G.business).length ? `<h4>${L.business}</h4>${ul(arr(G.business))}` : ''}${arr(G.users).length ? `<h4>${L.users}</h4>${ul(arr(G.users))}` : ''}`;
const scope = `<div class="two"><div><h4>${L.in}</h4>${ul(arr(S.in), 'dots yes')}</div><div><h4>${L.out}</h4>${ul(arr(S.out), 'dots no')}</div></div>
  ${arr(S.deliverables).length ? `<h4>${L.deliverables}</h4><ul class="deliv">${arr(S.deliverables).map(x => `<li class="${esc(x.status)}"><span>${esc(x.name)}</span><small>${esc(L.dstatus[x.status] || x.status)} · ${esc(fmt(x.due))}</small></li>`).join('')}</ul>` : ''}`;
const team = `<ul class="team">${arr(D.team).map(p => `<li class="s"><b>${esc(p.name)}</b><span>${esc(p.role)}${p.decides ? ` · <em>${L.approves}</em>` : ''}</span><small>${esc(L[p.side] || p.side)}${p.contact ? ` · ${esc(p.contact)}` : ''}</small></li>`).join('')}</ul>`;
const tagItem = (tag, cls, x, extra = '') => `<li class="item s${nw(x)}"><span class="tag ${cls}">${esc(tag)}</span><div><p>${esc(x.text)}</p>${extra}<small>${src(x.source)}</small></div></li>`;
const constraints = arr(D.constraints).length ? `<ul class="list">${arr(D.constraints).map(c => tagItem(c.type, '', c)).join('')}</ul>` : '';
const risks = arr(D.risks).length ? `<ul class="list">${arr(D.risks).map(r => tagItem(L.impact[r.impact] || r.impact, `imp-${esc(r.impact)}`, r, r.mitigation ? `<p class="why">${L.plan}: ${esc(r.mitigation)}</p>` : '')).join('')}</ul>` : '';
const assumptions = arr(D.assumptions).length ? `<ul class="list">${arr(D.assumptions).map(x => tagItem('?', '', x)).join('')}</ul>` : '';
const glossary = arr(D.glossary).length ? `<dl class="gloss">${arr(D.glossary).map(g => `<div class="s"><dt>${esc(g.term)}</dt><dd>${esc(g.meaning)}</dd></div>`).join('')}</dl>` : '';

const overview = `
  <p class="lead big">${esc(P.summary)}</p>${stats}
  <div class="top">
    ${last ? `<section class="since"><div class="row"><h2>${L.since}</h2><a href="#${esc(last.id)}">${esc(last.title)} · ${esc(fmt(last.date, true))}</a></div><p>${esc(last.summary)}</p>${changeList(last)}</section>` : ''}
    ${nc ? `<section class="nextc"><h2>${L.nextCall}</h2><p class="when">${esc(fmt(nc.date, true))} · ${esc(nc.title || '')}</p>${arr(nc.agenda).length ? `<h4>${L.agenda}</h4>${ul(arr(nc.agenda))}` : ''}</section>` : ''}
  </div>
  ${sec(`${L.nextSteps} <em>${openA.length}</em>`, actions)}
  ${sec(L.milestones, steps)}
  <div class="grid">${sec(L.goals, goals)}${sec(L.scope, scope)}</div>
  <div class="grid">${sec(L.team, team)}${sec(L.risks, risks)}</div>
  <div class="grid">${sec(L.constraints, constraints)}${sec(L.assumptions, assumptions)}${sec(L.glossary, glossary)}</div>`;

// ---------- from the client ----------
const input = x => `<tr class="s${nw(x)}" id="${esc(x.id)}"><td><b>${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.what)}</a>` : esc(x.what)}</b>${x.note ? `<br><small>${esc(x.note)}</small>` : ''}</td><td><span class="tag">${esc(x.kind)}</span></td><td>${esc(x.from || '')}</td>
  <td>${x.status === 'received' ? esc(fmt(x.date)) : due(x.due, true)}</td><td>${src(x.source)}</td></tr>`;
const inputTable = list => `<div class="scroll"><table class="stack"><thead><tr><th>${L.materials}</th><th></th><th>${L.from}</th><th>${L.when}</th><th></th></tr></thead><tbody>${list.map(input).join('')}</tbody></table></div>`;
const facts = arr(D.facts).length ? `<ul class="facts">${arr(D.facts).map(f => `<li class="s${nw(f)}"><p>${esc(f.text)}</p><small>${esc(f.by || '')}${f.evidence ? ` · ${L.evidence}: ${esc(f.evidence)}` : ''} ${src(f.source)}</small></li>`).join('')}</ul>` : '';
const client = `
  ${waitIn.length ? sec(`${L.waiting} <em>${waitIn.length}</em>`, inputTable(waitIn), 'wait') : ''}
  ${sec(`${L.received} <em>${gotIn.length}</em>`, gotIn.length ? inputTable(gotIn) : '')}
  ${sec(L.facts, facts)}`;

// ---------- questions ----------
const question = q => `<li class="item s${nw(q)}${q.status === 'answered' ? ' done' : ''}" id="${esc(q.id)}" data-f="${q.status === 'answered' ? 'answered' : 'open'}"><span class="qid">${esc(q.id)}</span><div>
  <p>${esc(q.text)}</p>${q.answer ? `<p class="ans">${esc(q.answer)}</p>` : ''}
  <small>${q.topic ? `<span class="tag">${esc(q.topic)}</span> ` : ''}${q.askedBy ? `${esc(L.asked[q.askedBy] || q.askedBy)} · ` : ''}${q.owner ? `${L.owner}: ${esc(q.owner)}` : ''} ${q.status !== 'answered' ? due(q.due, true) : ''} ${src(q.source)}${q.answeredIn ? ` → ${src(q.answeredIn)}` : ''}</small></div></li>`;
const filt = (name, opts) => `<div class="seg" data-for="${name}">${opts.map(([v, t, n], i) => `<button type="button" data-v="${v}" aria-pressed="${i === 0}">${t} <em>${n}</em></button>`).join('')}</div>`;
const questions = `${filt('q', [['open', L.open, openQ.length], ['answered', L.answered, Q.length - openQ.length], ['all', L.all, Q.length]])}
  <ul class="list big" data-list="q">${Q.slice().sort((x, y) => (x.status === 'answered') - (y.status === 'answered')).map(question).join('')}</ul>`;

// ---------- decisions ----------
const decision = d => `<li class="dec s${nw(d)}${d.status === 'superseded' ? ' old' : ''}" id="${esc(d.id)}" data-f="${d.status === 'superseded' ? 'superseded' : 'active'}">
  <div class="dh"><span class="qid">${esc(d.id)}</span><time>${esc(fmt(d.date, true))}</time>${replacedBy[d.id] ? `<span class="tag">${L.replacedBy} <a href="#${esc(replacedBy[d.id])}">${esc(replacedBy[d.id])}</a></span>` : ''}${d.supersedes ? `<span class="tag">${L.replaces} <a href="#${esc(d.supersedes)}">${esc(d.supersedes)}</a></span>` : ''}</div>
  <p class="dt">${esc(d.text)}</p>
  ${d.why ? `<p><b>${L.why}:</b> ${esc(d.why)}</p>` : ''}
  ${arr(d.alternatives).length ? `<p><b>${L.considered}:</b> ${arr(d.alternatives).map(esc).join('; ')}</p>` : ''}
  <small>${d.by ? `${L.by}: ${esc(d.by)} ` : ''}${src(d.source)}</small></li>`;
const decisions = `${filt('d', [['active', L.active, liveD.length], ['superseded', L.superseded, DEC.length - liveD.length], ['all', L.all, DEC.length]])}
  <ul class="decs" data-list="d">${DEC.slice().reverse().map(decision).join('')}</ul>`;

// ---------- documents ----------
const byKind = {}; arr(D.docs).forEach(x => (byKind[x.kind || 'other'] = byKind[x.kind || 'other'] || []).push(x));
const docs = Object.entries(byKind).map(([k, list]) => sec(esc(k[0].toUpperCase() + k.slice(1)), `<ul class="docs">${list.map(x => `<li class="s${nw(x)}"><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a><small>${x.from === 'client' ? L.fromClient : L.fromUs}${x.date ? ` · ${esc(fmt(x.date))}` : ''}${x.note ? ` · ${esc(x.note)}` : ''}</small></li>`).join('')}</ul>`)).join('');

// ---------- calls ----------
const callsTab = `${nc ? `<article class="call plan"><header><time>${esc(fmt(nc.date, true))} · ${L.nextCall}</time><h3>${esc(nc.title || '')}</h3></header>${ul(arr(nc.agenda))}</article>` : ''}
  ${calls.slice().reverse().map(c => `<article class="call s${c === last ? ' latest' : ''}" id="${esc(c.id)}"><header><time>${esc(fmt(c.date, true))}</time><h3>${esc(c.title)}</h3></header>
  <p>${esc(c.summary)}</p>${changeList(c)}${arr(c.participants).length ? `<small>${L.with}: ${arr(c.participants).map(esc).join(', ')}</small>` : ''}${c.recording ? ` <a href="${esc(c.recording)}" target="_blank" rel="noopener">▶</a>` : ''}</article>`).join('')}`;

const tabs = [
  ['overview', L.tabs.overview, '', overview],
  ['client', L.tabs.client, waitIn.length ? `${waitIn.length}` : '', client],
  ['questions', L.tabs.questions, openQ.length ? `${openQ.length}` : '', questions],
  ['decisions', L.tabs.decisions, `${liveD.length}`, decisions],
  ['docs', L.tabs.docs, `${arr(D.docs).length}`, docs],
  ['calls', L.tabs.calls, `${calls.length}`, callsTab],
];
const start = tabs.some(t => t[0] === args.tab) ? args.tab : 'overview';

const css = `
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#121416);--soft:light-dark(#f3f3f1,#1b1e21);--line:light-dark(#e2e2de,#2c3034);--ink:light-dark(#101418,#eef0f2);--mute:light-dark(#5e646b,#9aa2aa);
--acc:${esc(meta.accent || '#1f4fd8')};--hl:light-dark(#fff1a8,#463c0c);--ok:light-dark(#0f7a4a,#4cc58a);--warn:light-dark(#a35a00,#f0a640);--bad:light-dark(#b3261e,#ff7a70)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Manrope,"Segoe UI",system-ui,sans-serif;overflow-x:clip}
a{color:var(--acc)}h1{font-size:clamp(30px,4.4vw,46px);line-height:1.1;margin:.15em 0 0;padding-bottom:4px;font-weight:800;letter-spacing:-.01em}
h2{font-size:20px;line-height:1.2;margin:0 0 12px;font-weight:800}h2 em,button em,.tabs em{font-style:normal;color:var(--mute);font-weight:600}
h3{font-size:17px;margin:0}h4{font-size:14px;margin:16px 0 6px;color:var(--mute);font-weight:700}
p{margin:0 0 6px}small{color:var(--mute);font-size:13px}
.pad{padding-inline:max(5vw,16px)}.wrap{max-width:1040px;margin:0 auto}
header.top-h{background:var(--soft);padding-block:clamp(24px,4vw,44px) 0}.kicker{color:var(--mute);font-size:14px;margin:0}
nav.tabs{position:sticky;top:0;z-index:3;background:var(--soft);border-bottom:1px solid var(--line)}
nav.tabs .wrap{display:flex;gap:4px;align-items:center;overflow-x:auto;padding-top:18px}
nav.tabs a{flex:none;padding:10px 14px 12px;font-weight:700;text-decoration:none;color:var(--mute);border-bottom:3px solid transparent;font-size:15px}
nav.tabs a[aria-current=page]{color:var(--ink);border-color:var(--ink)}nav.tabs a em{margin-left:5px}
.search{margin-left:auto;flex:none;padding:0 0 6px 12px}.search input{font:inherit;font-size:16px;width:210px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}
main{padding-block:28px 56px}.panel>h1.ph{display:none}
.lead{font-size:17px}.lead.big{font-size:19px;max-width:62ch}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:20px 0 10px}
.stats>div{border:1px solid var(--line);border-radius:12px;padding:12px 14px;display:grid;gap:2px}.stats span{font-size:13px;color:var(--mute)}.stats b{font-size:18px}
.pill{justify-self:start;font-size:14px!important;padding:2px 10px;border-radius:99px}
.on-track{color:var(--ok);background:color-mix(in srgb,var(--ok) 14%,transparent)}.at-risk{color:var(--warn);background:color-mix(in srgb,var(--warn) 16%,transparent)}.off-track{color:var(--bad);background:color-mix(in srgb,var(--bad) 14%,transparent)}
.hnote{border-left:3px solid var(--warn);padding:4px 0 4px 12px;max-width:80ch;background:none;color:var(--ink)}.hnote.off-track{border-color:var(--bad)}
.top{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px;margin:24px 0 32px}@media(max-width:760px){.top{grid-template-columns:minmax(0,1fr)}}
.since{background:var(--hl);border-radius:16px;padding:18px 20px}.since .row{display:flex;flex-wrap:wrap;gap:2px 14px;align-items:baseline}.since .row a{font-size:14px;color:var(--ink)}
.nextc{border:1px solid var(--line);border-radius:16px;padding:18px 20px}.nextc .when{font-weight:700}
.changes{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:6px}.changes li{display:flex;gap:10px;align-items:baseline}
.k{flex:none;font-size:12px;font-weight:800;padding:1px 8px;border-radius:6px;background:var(--bg);border:1px solid var(--line);min-width:76px;text-align:center}
.k.changed{color:var(--warn)}.k.closed{color:var(--ok)}.k.added{color:var(--acc)}.ref{font-size:13px;font-weight:700;text-decoration:none}
.sec{margin-bottom:32px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:0 40px}
.list{list-style:none;padding:0;margin:0;display:grid;gap:2px}
.item{display:flex;gap:10px;padding:8px;margin:0 -8px;border-radius:10px}.item p{margin:0}.item small{display:block;margin-top:2px}
.new{background:var(--hl)}tr.new td{background:var(--hl)}
.box{flex:none;width:16px;height:16px;border:2px solid var(--mute);border-radius:4px;margin-top:4px}.box.on{background:var(--ok);border-color:var(--ok)}
.qid{flex:none;font-size:13px;font-weight:800;color:var(--mute);width:40px;padding-top:2px}
.ans{color:var(--ok);font-weight:600}.why{color:var(--mute);font-size:14px}.late{color:var(--bad);font-weight:700}
.src{font-size:12px;font-weight:700;text-decoration:none;border:1px solid var(--line);border-radius:6px;padding:0 6px;white-space:nowrap}
.tag{display:inline-block;flex:none;font-size:12px;font-weight:700;color:var(--mute);border:1px solid var(--line);border-radius:6px;padding:0 7px;height:fit-content;margin-top:2px;white-space:nowrap}
.imp-high{color:var(--bad)}.imp-medium{color:var(--warn)}
details{margin-top:6px}summary{cursor:pointer;color:var(--mute);font-size:14px;font-weight:700;padding:6px 0}
.dots{margin:0;padding-left:18px}.dots li{margin:2px 0}.dots.no{color:var(--mute)}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px}.two h4{margin-top:0}
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:14px 0}
.metric{background:var(--soft);border-radius:12px;padding:12px}.metric.new{background:var(--hl)}.metric span{font-size:13px;color:var(--mute);display:block}
.metric div{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.metric b{font-size:21px}.metric .t{color:var(--acc)}.metric i{color:var(--mute);font-style:normal}
.deliv{list-style:none;padding:0;margin:0;display:grid;gap:6px}.deliv li{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-radius:10px;background:var(--soft)}
.deliv .done span{color:var(--mute);text-decoration:line-through}.deliv .in-progress{outline:2px solid var(--acc)}
.steps{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:4px}
.steps li{display:grid;gap:2px;padding-top:14px;position:relative;font-size:14px}.steps li i{position:absolute;top:0;left:0;right:0;height:6px;border-radius:3px;background:var(--line)}
.steps .done i{background:var(--ink)}.steps .current i{background:linear-gradient(90deg,var(--ink) 50%,var(--line) 50%)}.steps .current b{color:var(--acc)}
.team{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}.team li{display:grid}.team em{font-style:normal;color:var(--acc);font-weight:700}
.gloss{display:grid;gap:10px;margin:0}.gloss div{background:var(--soft);border-radius:12px;padding:10px 12px}.gloss dt{font-weight:800}.gloss dd{margin:0;color:var(--mute)}
table{width:100%;border-collapse:collapse;font-size:15px}th{text-align:left;font-size:13px;color:var(--mute);font-weight:700;padding:6px 10px;border-bottom:1px solid var(--line)}
td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top}td:first-child{width:46%}
.wait h2{color:var(--warn)}
.facts{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}
.facts li{border:1px solid var(--line);border-radius:14px;padding:14px 16px}.facts li.new{border-color:transparent}.facts p{font-size:17px;font-weight:600}
.seg{display:inline-flex;gap:4px;padding:4px;border-radius:12px;background:var(--soft);margin-bottom:18px;flex-wrap:wrap}
.seg button{font:inherit;font-size:15px;font-weight:700;border:0;border-radius:9px;padding:8px 14px;min-height:40px;background:none;color:var(--mute);cursor:pointer}
.seg button[aria-pressed=true]{background:var(--bg);color:var(--ink);box-shadow:0 1px 3px rgb(0 0 0 / .12)}
button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.list.big .item{padding:14px 12px;border-bottom:1px solid var(--line);border-radius:0;margin:0}.list.big .item.new{border-radius:10px}.list.big p{font-size:17px}.list.big .ans{font-size:16px}
.item.done>div>p:first-child{color:var(--mute)}
.decs{list-style:none;padding:0;margin:0;display:grid;gap:14px}
.dec{border:1px solid var(--line);border-radius:16px;padding:16px 20px}.dec.new{border-color:transparent}.dec.old{opacity:.65}.dec.old .dt{text-decoration:line-through}
.dh{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;margin-bottom:4px}.dh time{font-size:13px;color:var(--mute);font-weight:700}.dt{font-size:18px;font-weight:700}
.docs{list-style:none;padding:0;margin:0;display:grid;gap:2px}.docs li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 16px;padding:10px 0;border-bottom:1px solid var(--line)}.docs a{font-weight:700}
.call{border:1px solid var(--line);border-radius:16px;padding:16px 20px;margin-bottom:14px}.call header{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-bottom:6px}
.call time{font-size:13px;color:var(--mute);font-weight:700}.call.latest{border-color:var(--ink)}.call.plan{border-style:dashed}
.note{font-size:13px;color:var(--mute);margin-top:32px}.empty{color:var(--mute)}
[id]{scroll-margin-top:80px}.flash{outline:2px solid var(--acc);outline-offset:3px}
.js .panel[hidden]{display:none}.searching .panel{display:block!important}.searching .panel>h1.ph{display:block;font-size:24px;margin:24px 0 12px}
.searching .s:not(.hit),.searching .nohit{display:none!important}.searching .seg{display:none}
.scroll{overflow-x:auto}
@media(max-width:600px){table{font-size:14px}.stack thead{display:none}.stack tr{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;padding-block:10px;border-bottom:1px solid var(--line)}.stack td{border:0;padding:0;width:auto!important}.stack td:first-child{flex-basis:100%}
nav.tabs .wrap{flex-wrap:wrap;padding-top:12px}nav.tabs a{padding:8px 10px 10px}.search{order:-1;flex-basis:100%;margin:0;padding:0 0 4px}.search input{width:100%}}
@media print{nav.tabs{display:none}.panel,.panel[hidden],[data-f][hidden]{display:block!important}.panel>h1.ph{display:block;font-size:26px;margin-top:28px}details>*{display:block}.dec,.call{break-inside:avoid}.seg{display:none}}
`;

const script = `{
const tabs=[...document.querySelectorAll('nav.tabs a')],panels=[...document.querySelectorAll('.panel')],ids=panels.map(p=>p.id),start='${start}';
document.documentElement.classList.add('js');
const show=id=>{panels.forEach(p=>p.hidden=p.id!==id);tabs.forEach(t=>t.hash==='#'+id?t.setAttribute('aria-current','page'):t.removeAttribute('aria-current'))};
const route=()=>{const h=decodeURIComponent(location.hash.slice(1));if(!h||ids.includes(h)){show(h||start);if(h)scrollTo(0,0);return}
 const el=document.getElementById(h);if(!el){show(start);return}const p=el.closest('.panel');if(p)show(p.id);
 const list=el.closest('[data-list]');if(list&&el.hidden){const b=document.querySelector('.seg[data-for="'+list.dataset.list+'"] [data-v=all]');if(b)b.click()}
 requestAnimationFrame(()=>{el.scrollIntoView({block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600)})};
document.querySelectorAll('.seg').forEach(seg=>{const list=document.querySelector('[data-list="'+seg.dataset.for+'"]');
 const apply=v=>{seg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));list.querySelectorAll('[data-f]').forEach(li=>li.hidden=v!=='all'&&li.dataset.f!==v)};
 seg.addEventListener('click',e=>{const b=e.target.closest('button');if(b)apply(b.dataset.v)});apply(seg.querySelector('button').dataset.v)});
const q=document.getElementById('q'),none=document.getElementById('none');
q.addEventListener('input',()=>{const v=q.value.trim().toLowerCase();document.body.classList.toggle('searching',!!v);let n=0;
 document.querySelectorAll('.s').forEach(el=>{const hit=!!v&&el.textContent.toLowerCase().includes(v);el.classList.toggle('hit',hit);if(hit)n++});
 document.querySelectorAll('.panel .sec,.panel').forEach(s=>s.classList.toggle('nohit',!!v&&!s.querySelector('.hit')));
 if(v)document.querySelectorAll('[data-f]').forEach(li=>li.hidden=false);else document.querySelectorAll('.seg [aria-pressed=true]').forEach(b=>b.click());
 none.hidden=!v||n>0});
addEventListener('hashchange',route);route();
}`;

const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(P.name || 'Project passport')}</title>
<meta name="claude:search" content="${esc(`Project passport for ${P.name || 'a project'}: a tabbed project document with an overview, materials and facts from the client, a bank of open and answered questions, a decision log, documents and links, and a log of client calls showing what each call changed.`)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style></head><body>
<header class="top-h pad"><div class="wrap"><p class="kicker">${esc(P.client)} · ${L.updated} ${esc(fmt(meta.updated, true))}${last ? ` ${L.after} <a href="#${esc(last.id)}">${esc(last.title)}</a>` : ''}${meta.version ? ` · v${esc(meta.version)}` : ''}</p><h1>${esc(P.name)}</h1></div></header>
<nav class="tabs pad" aria-label="Sections"><div class="wrap">${tabs.map(([id, t, n]) => `<a href="#${id}">${t}${n ? `<em>${n}</em>` : ''}</a>`).join('')}
<label class="search"><input id="q" type="search" placeholder="${L.search}" aria-label="${L.search}"></label></div></nav>
<main class="pad"><div class="wrap"><p id="none" class="empty" hidden>${L.nothing}</p>
${tabs.map(([id, t, , body]) => `<div class="panel" id="${id}"><h1 class="ph">${t}</h1>${body}</div>`).join('\n')}
${meta.illustrative ? `<p class="note">${esc(meta.illustrative)}</p>` : ''}</div></main>
<script>${script}</script></body></html>`;

const out = String(args.out);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, html);
console.log(`saved ${out} (${calls.length} calls, ${openQ.length} open questions, ${liveD.length} decisions, ${waitIn.length} items awaited from the client)`);

if (args.preview) {
  (async () => {
    const { chromium } = require('playwright');
    const b = await chromium.launch();
    const p = await b.newPage({ viewport: { width: Number(args.width || 1280), height: 900 } });
    await p.goto('file://' + path.resolve(out) + (args.tab ? '#' + args.tab : ''));
    await p.waitForTimeout(300);
    await p.screenshot({ path: args.preview, fullPage: true });
    await b.close();
    console.log(`preview ${args.preview}`);
  })().catch(e => { console.error(e.message || e); process.exit(1); });
}
