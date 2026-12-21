#!/usr/bin/env node
// Render a project passport (JSON, see examples/medvisit.json) to one self-contained HTML page with tabs:
// Overview · Project description · From the client · Questions · Decisions · Documents · History.
//   node render-passport.cjs --input passport.json --out passport.html [--preview passport.png] [--tab product] [--width 1280]
// Everything is one column. Every item points to the source it came from (a call, a document, research…)
// and says who decided or said it. Items touched by the latest source are highlighted as new.
// Without script, and in print, the tabs follow one another. Playwright is needed only for --preview.
const fs = require('fs');
const path = require('path');

const args = {}; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; args[k] = v; }
if (!args.input || !args.out) { console.error('usage: render-passport.cjs --input passport.json --out passport.html [--preview out.png] [--tab overview|product|client|questions|decisions|docs|history]'); process.exit(1); }

const D = JSON.parse(fs.readFileSync(args.input, 'utf8'));
const meta = D.meta || {}, P = D.project || {}, PR = D.product || {};
const lang = meta.lang === 'uk' ? 'uk' : 'en';

const L = {
  en: {
    tabs: { overview: 'Overview', product: 'Project description', client: 'From the client', questions: 'Questions', decisions: 'Decisions', docs: 'Documents', history: 'History' },
    updated: 'Updated', after: 'after', phase: 'Phase', health: 'Health', deadline: 'Deadline', next: 'Next milestone',
    daysLeft: n => n >= 0 ? `${n} days left` : `${-n} days overdue`, 'on-track': 'On track', 'at-risk': 'At risk', 'off-track': 'Off track',
    since: 'Since the last update', nextCall: 'Next call', agenda: 'Agenda', nextSteps: 'Next steps', us: 'Us', client: 'Client', done: 'Done',
    goals: 'Goals and success metrics', problem: 'Problem', business: 'Business goals', users: 'Who it is for', metrics: 'Success metrics', scope: 'Scope', in: 'In scope', out: 'Out of scope', deliverables: 'Deliverables',
    milestones: 'Milestones', team: 'Project team', approves: 'approves', constraints: 'Constraints', assumptions: 'Assumptions', risks: 'Risks', plan: 'Plan', glossary: 'Glossary',
    about: 'What the product is', platforms: 'Platforms', roles: 'User roles', can: 'Can', cannot: 'Cannot', features: 'Features', where: 'Where', how: 'How it works', rules: 'Rules',
    forRoles: 'For', related: 'Related', isNew: 'New', isUpdated: 'Updated', changes: 'Changes', figma: 'Figma',
    fstatus: { idea: 'Idea', planned: 'Planned', designing: 'Designing', approved: 'Approved', 'in-dev': 'In development', released: 'Released' },
    waiting: 'Waiting for', received: 'Received', facts: 'Facts and numbers from the client', evidence: 'Based on', from: 'from',
    open: 'Open', answered: 'Answered', all: 'All', asked: { us: 'we asked', client: 'client asked' }, owner: 'answers', due: 'due', overdue: 'overdue', answer: 'Answer',
    active: 'In force', superseded: 'Superseded', replacedBy: 'replaced by', replaces: 'replaces', why: 'Why', considered: 'Considered',
    fromUs: 'from us', fromClient: 'from client', with: 'With', author: 'By', search: 'Search the passport', nothing: 'Nothing found', planned: 'Planned',
    type: { call: 'Call', document: 'Document', research: 'Research', email: 'Email', chat: 'Chat', workshop: 'Workshop' },
    typePl: { call: 'Calls', document: 'Documents', research: 'Research', email: 'Emails', chat: 'Chats', workshop: 'Workshops' },
    kind: { added: 'New', changed: 'Changed', closed: 'Closed', removed: 'Removed' }, dstatus: { done: 'Done', 'in-progress': 'In progress', planned: 'Planned' },
    impact: { high: 'High', medium: 'Medium', low: 'Low' },
  },
  uk: {
    tabs: { overview: 'Огляд', product: 'Опис проєкту', client: 'Від клієнта', questions: 'Питання', decisions: 'Рішення', docs: 'Документи', history: 'Історія змін' },
    updated: 'Оновлено', after: 'після', phase: 'Етап', health: 'Стан', deadline: 'Дедлайн', next: 'Наступна віха',
    daysLeft: n => n >= 0 ? `ще ${n} дн.` : `прострочено на ${-n} дн.`, 'on-track': 'За планом', 'at-risk': 'Є ризик', 'off-track': 'Відставання',
    since: 'З останнього оновлення', nextCall: 'Наступний дзвінок', agenda: 'Порядок денний', nextSteps: 'Наступні кроки', us: 'Ми', client: 'Клієнт', done: 'Виконано',
    goals: 'Цілі та метрики успіху', problem: 'Проблема', business: 'Бізнес-цілі', users: 'Для кого', metrics: 'Метрики успіху', scope: 'Обсяг робіт', in: 'Входить', out: 'Не входить', deliverables: 'Результати',
    milestones: 'Віхи', team: 'Команда проєкту', approves: 'затверджує', constraints: 'Обмеження', assumptions: 'Припущення', risks: 'Ризики', plan: 'План', glossary: 'Глосарій',
    about: 'Що це за продукт', platforms: 'Платформи', roles: 'Ролі користувачів', can: 'Може', cannot: 'Не може', features: 'Фічі', where: 'Де', how: 'Як працює', rules: 'Правила',
    forRoles: 'Для кого', related: 'Пов’язане', isNew: 'Нове', isUpdated: 'Оновлено', changes: 'Зміни', figma: 'Figma',
    fstatus: { idea: 'Ідея', planned: 'Заплановано', designing: 'У дизайні', approved: 'Затверджено', 'in-dev': 'У розробці', released: 'Випущено' },
    waiting: 'Чекаємо', received: 'Отримано', facts: 'Факти й цифри від клієнта', evidence: 'Джерело даних', from: 'від',
    open: 'Відкриті', answered: 'Закриті', all: 'Усі', asked: { us: 'питали ми', client: 'питав клієнт' }, owner: 'відповідає', due: 'до', overdue: 'прострочено', answer: 'Відповідь',
    active: 'Чинні', superseded: 'Скасовані', replacedBy: 'замінено на', replaces: 'замість', why: 'Чому', considered: 'Розглядали',
    fromUs: 'від нас', fromClient: 'від клієнта', with: 'Учасники', author: 'Автор', search: 'Пошук по паспорту', nothing: 'Нічого не знайдено', planned: 'Заплановано',
    type: { call: 'Дзвінок', document: 'Документ', research: 'Дослідження', email: 'Лист', chat: 'Чат', workshop: 'Воркшоп' },
    typePl: { call: 'Дзвінки', document: 'Документи', research: 'Дослідження', email: 'Листи', chat: 'Чати', workshop: 'Воркшопи' },
    kind: { added: 'Нове', changed: 'Змінено', closed: 'Закрито', removed: 'Прибрано' }, dstatus: { done: 'Готово', 'in-progress': 'В роботі', planned: 'Заплановано' },
    impact: { high: 'Високий', medium: 'Середній', low: 'Низький' },
  },
}[lang];

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const arr = v => (Array.isArray(v) ? v : v ? [v] : []);
const day = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); };
const fmt = (s, year) => s ? day(s).toLocaleDateString(lang === 'uk' ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }) : '';
const ul = (items, cls = 'dots') => items.length ? `<ul class="${cls}">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
const sec = (title, body, cls = '') => body ? `<section class="sec ${cls}"><h2>${title}</h2>${body}</section>` : '';

// Sources: calls, documents, research… (older files keep them in `calls`).
const sources = arr(D.sources).concat(arr(D.calls).map(c => ({ type: 'call', ...c }))).sort((x, y) => (x.date > y.date ? 1 : -1));
const srcById = Object.fromEntries(sources.map(s => [s.id, s]));
const last = srcById[meta.updatedAfter] || sources[sources.length - 1];
const today = meta.updated ? day(meta.updated) : new Date();
const daysTo = s => Math.round((day(s) - today) / 864e5);
const isNew = it => !!(last && it && (it.source === last.id || it.answeredIn === last.id || arr(it.history).some(h => h.source === last.id)));
const nw = it => (isNew(it) ? ' new' : '');
const badge = it => isNew(it) ? `<span class="nb">${it.source === (last && last.id) ? L.isNew : L.isUpdated}</span>` : '';
// A source chip: what kind of source and when; then who decided or said it.
const chip = (id, by) => { const s = srcById[id]; if (!s && !by) return '';
  return `<span class="prov">${s ? `<a class="src t-${esc(s.type)}" href="#${esc(id)}" title="${esc(s.title)}">${esc(L.type[s.type] || s.type)} · ${esc(fmt(s.date))}</a>` : ''}${by ? `<span class="by">${esc(by)}</span>` : ''}</span>`; };
const due = (d, open) => d ? `<span class="${open && daysTo(d) < 0 ? 'late' : ''}">${L.due} ${esc(fmt(d))}${open && daysTo(d) < 0 ? ` · ${L.overdue}` : ''}</span>` : '';
const refLinks = refs => arr(refs).map(r => `<a class="ref" href="#${esc(r)}">${esc(r)}</a>`).join(' ');
const changeList = s => `<ul class="changes">${arr(s.changes).map(x => `<li><span class="k ${esc(x.kind)}">${esc(L.kind[x.kind] || x.kind)}</span><span>${esc(x.text)}${x.ref ? ` ${refLinks(x.ref)}` : ''}</span></li>`).join('')}</ul>`;
const history = h => arr(h).length ? `<details class="hist"${h.some(x => last && x.source === last.id) ? ' open' : ''}><summary>${L.changes} · ${h.length}</summary><ol>${h.slice().reverse().map(x => `<li class="${last && x.source === last.id ? 'new' : ''}"><p>${esc(x.text)}</p>${chip(x.source, x.by)}</li>`).join('')}</ol></details>` : '';
const who = s => s.author ? `${L.author}: ${esc(s.author)}` : arr(s.participants).length ? `${L.with}: ${arr(s.participants).map(esc).join(', ')}` : '';

const G = D.goals || {}, S = D.scope || {}, ms = arr(D.milestones);
const nextMs = ms.find(m => m.id === P.nextMilestone) || ms.find(m => m.status !== 'done');
const Q = arr(D.questions), openQ = Q.filter(q => q.status !== 'answered');
const A = arr(D.actions), openA = A.filter(x => x.status !== 'done'), doneA = A.filter(x => x.status === 'done');
const DEC = arr(D.decisions), liveD = DEC.filter(d => d.status !== 'superseded');
const IN = arr(D.inputs), waitIn = IN.filter(x => x.status !== 'received'), gotIn = IN.filter(x => x.status === 'received');
const replacedBy = Object.fromEntries(DEC.filter(d => d.supersedes).map(d => [d.supersedes, d.id]));
const roles = arr(PR.roles), feats = arr(PR.features), roleName = Object.fromEntries(roles.map(r => [r.id, r.name]));
const nc = P.nextCall;

// ---------- overview ----------
const kv = rows => `<dl class="kv">${rows.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const status = kv([
  [L.phase, esc(P.phase)],
  [L.health, `<span class="pill ${esc(P.health)}">${esc(L[P.health] || P.health)}</span>${P.healthNote && P.health !== 'on-track' ? `<span class="hnote">${esc(P.healthNote)}</span>` : ''}`],
  P.deadline && [L.deadline, `${esc(fmt(P.deadline, true))} <small>${L.daysLeft(daysTo(P.deadline))}</small>`],
  nextMs && [L.next, `${esc(nextMs.name)} <small>${esc(fmt(nextMs.date, true))} · ${L.daysLeft(daysTo(nextMs.date))}</small>`],
  nc && [L.nextCall, `${esc(fmt(nc.date, true))} · ${esc(nc.title || '')}${arr(nc.agenda).length ? `<span class="agenda">${L.agenda}: ${arr(nc.agenda).map(esc).join('; ')}</span>` : ''}`],
]);
const since = last ? `<section class="since"><h2>${L.since}</h2><p class="meta"><a class="src t-${esc(last.type)}" href="#${esc(last.id)}">${esc(L.type[last.type] || last.type)} · ${esc(fmt(last.date, true))}</a> <b>${esc(last.title)}</b> · ${who(last)}</p><p>${esc(last.summary)}</p>${changeList(last)}</section>` : '';
const action = x => `<li class="item s${nw(x)}" id="${esc(x.id)}"><span class="box${x.status === 'done' ? ' on' : ''}"></span><div><p>${esc(x.text)}</p><small>${esc(x.owner)} · ${due(x.due, x.status !== 'done')}</small>${chip(x.source)}</div></li>`;
const actions = `${['us', 'client'].map(s => { const l = openA.filter(x => x.side === s); return l.length ? `<h3>${L[s]}</h3><ul class="list">${l.map(action).join('')}</ul>` : ''; }).join('')}
  ${doneA.length ? `<details><summary>${L.done} · ${doneA.length}</summary><ul class="list">${doneA.map(action).join('')}</ul></details>` : ''}`;
const steps = `<ol class="vsteps">${ms.map(m => `<li class="${esc(m.status)}"><b>${esc(m.name)}</b><small>${esc(fmt(m.date, true))}</small></li>`).join('')}</ol>`;
const goals = `${G.problem ? `<h3>${L.problem}</h3><p>${esc(G.problem)}</p>` : ''}
  ${arr(G.metrics).length ? `<h3>${L.metrics}</h3><ul class="rows">${arr(G.metrics).map(m => `<li class="s${nw(m)}"><span>${esc(m.name)}</span><b>${esc(m.baseline)} → <em>${esc(m.target)}</em></b>${chip(m.source, m.by)}</li>`).join('')}</ul>` : ''}
  ${arr(G.business).length ? `<h3>${L.business}</h3>${ul(arr(G.business))}` : ''}${arr(G.users).length ? `<h3>${L.users}</h3>${ul(arr(G.users))}` : ''}`;
const scope = `<h3>${L.in}</h3>${ul(arr(S.in))}<h3>${L.out}</h3>${ul(arr(S.out), 'dots no')}
  ${arr(S.deliverables).length ? `<h3>${L.deliverables}</h3><ul class="rows">${arr(S.deliverables).map(x => `<li class="d-${esc(x.status)}"><span>${esc(x.name)}</span><small>${esc(L.dstatus[x.status] || x.status)} · ${esc(fmt(x.due))}</small></li>`).join('')}</ul>` : ''}`;
const team = `<ul class="rows">${arr(D.team).map(p => `<li class="s"><span><b>${esc(p.name)}</b> · ${esc(p.role)}${p.decides ? ` · <em class="acc">${L.approves}</em>` : ''}</span><small>${esc(L[p.side] || p.side)}${p.contact ? ` · ${esc(p.contact)}` : ''}</small></li>`).join('')}</ul>`;
const tagItem = (tag, cls, x, extra = '') => `<li class="item s${nw(x)}"><span class="tag ${cls}">${esc(tag)}</span><div><p>${esc(x.text)}</p>${extra}${chip(x.source, x.by)}</div></li>`;
const listOf = (items, f) => items.length ? `<ul class="list">${items.map(f).join('')}</ul>` : '';
const overview = `<p class="lead">${esc(P.summary)}</p>${status}${since}
  ${sec(`${L.nextSteps} <em>${openA.length}</em>`, actions)}
  ${sec(L.milestones, steps)}${sec(L.goals, goals)}${sec(L.scope, scope)}${sec(L.team, team)}
  ${sec(L.risks, listOf(arr(D.risks), r => tagItem(L.impact[r.impact] || r.impact, `imp-${esc(r.impact)}`, r, r.mitigation ? `<p class="why">${L.plan}: ${esc(r.mitigation)}</p>` : '')))}
  ${sec(L.constraints, listOf(arr(D.constraints), c => tagItem(c.type, '', c)))}
  ${sec(L.assumptions, listOf(arr(D.assumptions), x => tagItem('?', '', x)))}
  ${sec(L.glossary, arr(D.glossary).length ? `<dl class="gloss">${arr(D.glossary).map(g => `<div class="s"><dt>${esc(g.term)}</dt><dd>${esc(g.meaning)}</dd></div>`).join('')}</dl>` : '')}`;

// ---------- project description ----------
const role = r => `<article class="card s${nw(r)}" id="${esc(r.id)}"><div class="ch"><span class="qid">${esc(r.id)}</span><h3>${esc(r.name)}</h3>${badge(r)}</div>
  ${r.description ? `<p>${esc(r.description)}</p>` : ''}
  ${arr(r.can).length ? `<h4>${L.can}</h4>${ul(arr(r.can), 'dots yes')}` : ''}${arr(r.cannot).length ? `<h4>${L.cannot}</h4>${ul(arr(r.cannot), 'dots no')}` : ''}
  ${chip(r.source, r.by)}${history(r.history)}</article>`;
const feature = f => `<article class="card feat s${nw(f)}" id="${esc(f.id)}"><div class="ch"><span class="qid">${esc(f.id)}</span><h3>${esc(f.name)}</h3><span class="fs fs-${esc(f.status)}">${esc(L.fstatus[f.status] || f.status)}</span>${badge(f)}</div>
  ${f.summary ? `<p>${esc(f.summary)}</p>` : ''}
  ${kv([f.where && [L.where, `${esc(f.where)}${f.figma ? ` · <a href="${esc(f.figma)}" target="_blank" rel="noopener">${L.figma}</a>` : ''}`],
        arr(f.roles).length && [L.forRoles, arr(f.roles).map(r => `<a href="#${esc(r)}">${esc(roleName[r] || r)}</a>`).join(', ')],
        arr(f.refs).length && [L.related, refLinks(f.refs)]])}
  ${arr(f.how).length ? `<h4>${L.how}</h4><ol class="how">${arr(f.how).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
  ${arr(f.rules).length ? `<h4>${L.rules}</h4>${ul(arr(f.rules))}` : ''}
  ${history(f.history)}</article>`;
const areas = [...new Set(feats.map(f => f.area || ''))];
const product = `${PR.description ? `<h2>${L.about}</h2><p class="lead">${esc(PR.description)}</p>` : ''}
  ${arr(PR.platforms).length ? kv([[L.platforms, arr(PR.platforms).map(esc).join(' · ')]]) : ''}
  ${feats.length ? `<nav class="index" aria-label="${L.features}">${areas.map(ar => `<div><h4>${esc(ar)}</h4><ul>${feats.filter(f => (f.area || '') === ar).map(f => `<li><a href="#${esc(f.id)}">${esc(f.name)}</a>${badge(f)}<span class="fs fs-${esc(f.status)}">${esc(L.fstatus[f.status] || f.status)}</span></li>`).join('')}</ul></div>`).join('')}</nav>` : ''}
  ${sec(L.roles, roles.map(role).join(''))}
  ${feats.length ? `<section class="sec"><h2>${L.features}</h2>${areas.map(ar => `${ar ? `<h3 class="area">${esc(ar)}</h3>` : ''}${feats.filter(f => (f.area || '') === ar).map(feature).join('')}`).join('')}</section>` : ''}`;

// ---------- from the client ----------
const input = x => `<li class="item s${nw(x)}" id="${esc(x.id)}"><span class="tag">${esc(x.kind)}</span><div><p><b>${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.what)}</a>` : esc(x.what)}</b></p>${x.note ? `<p class="why">${esc(x.note)}</p>` : ''}
  <small>${L.from} ${esc(x.from || '')} · ${x.status === 'received' ? esc(fmt(x.date)) : due(x.due, true)}</small>${chip(x.source)}</div></li>`;
const client = `${waitIn.length ? sec(`${L.waiting} <em>${waitIn.length}</em>`, listOf(waitIn, input), 'wait') : ''}
  ${sec(`${L.received} <em>${gotIn.length}</em>`, listOf(gotIn, input))}
  ${sec(L.facts, listOf(arr(D.facts), f => `<li class="item fact s${nw(f)}"><div><p>${esc(f.text)}</p>${f.evidence ? `<p class="why">${L.evidence}: ${esc(f.evidence)}</p>` : ''}${chip(f.source, f.by)}</div></li>`))}`;

// ---------- questions ----------
const filt = (name, opts) => `<div class="seg" data-for="${name}">${opts.map(([v, t, n], i) => `<button type="button" data-v="${v}" aria-pressed="${i === 0}">${t} <em>${n}</em></button>`).join('')}</div>`;
const question = q => `<li class="item s${nw(q)}${q.status === 'answered' ? ' done' : ''}" id="${esc(q.id)}" data-f="${q.status === 'answered' ? 'answered' : 'open'}"><span class="qid">${esc(q.id)}</span><div>
  <p class="qt">${esc(q.text)}</p><small>${q.topic ? `<span class="tag">${esc(q.topic)}</span> ` : ''}${q.askedBy ? `${esc(L.asked[q.askedBy] || q.askedBy)} · ` : ''}${q.owner ? `${L.owner}: ${esc(q.owner)} ` : ''}${q.status !== 'answered' ? due(q.due, true) : ''}</small>${chip(q.source)}
  ${q.answer ? `<p class="ans"><b>${L.answer}:</b> ${esc(q.answer)}</p>${chip(q.answeredIn, q.answeredBy || q.owner)}` : ''}</div></li>`;
const questions = `${filt('q', [['open', L.open, openQ.length], ['answered', L.answered, Q.length - openQ.length], ['all', L.all, Q.length]])}
  <ul class="list big" data-list="q">${Q.slice().sort((x, y) => (x.status === 'answered') - (y.status === 'answered')).map(question).join('')}</ul>`;

// ---------- decisions ----------
const decision = d => `<li class="card dec s${nw(d)}${d.status === 'superseded' ? ' old' : ''}" id="${esc(d.id)}" data-f="${d.status === 'superseded' ? 'superseded' : 'active'}">
  <div class="ch"><span class="qid">${esc(d.id)}</span>${badge(d)}${replacedBy[d.id] ? `<span class="tag">${L.replacedBy} <a href="#${esc(replacedBy[d.id])}">${esc(replacedBy[d.id])}</a></span>` : ''}${d.supersedes ? `<span class="tag">${L.replaces} <a href="#${esc(d.supersedes)}">${esc(d.supersedes)}</a></span>` : ''}</div>
  <p class="dt">${esc(d.text)}</p>${d.why ? `<p><b>${L.why}:</b> ${esc(d.why)}</p>` : ''}${arr(d.alternatives).length ? `<p><b>${L.considered}:</b> ${arr(d.alternatives).map(esc).join('; ')}</p>` : ''}
  ${chip(d.source, d.by)}</li>`;
const decisions = `${filt('d', [['active', L.active, liveD.length], ['superseded', L.superseded, DEC.length - liveD.length], ['all', L.all, DEC.length]])}
  <ul class="decs" data-list="d">${DEC.slice().reverse().map(decision).join('')}</ul>`;

// ---------- documents ----------
const byKind = {}; arr(D.docs).forEach(x => (byKind[x.kind || 'other'] = byKind[x.kind || 'other'] || []).push(x));
const docs = Object.entries(byKind).map(([k, list]) => sec(esc(k[0].toUpperCase() + k.slice(1)), `<ul class="rows">${list.map(x => `<li class="s${nw(x)}"><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a><small>${x.from === 'client' ? L.fromClient : L.fromUs}${x.date ? ` · ${esc(fmt(x.date))}` : ''}${x.note ? ` · ${esc(x.note)}` : ''}</small></li>`).join('')}</ul>`)).join('');

// ---------- history (all sources) ----------
const types = [...new Set(sources.map(s => s.type))];
const historyTab = `${types.length > 1 ? filt('h', [['all', L.all, sources.length], ...types.map(t => [t, L.typePl[t] || t, sources.filter(s => s.type === t).length])]) : ''}
  ${nc ? `<article class="card plan"><p class="meta"><span class="src t-call">${L.type.call} · ${esc(fmt(nc.date, true))}</span> <b>${esc(nc.title || '')}</b> · ${L.planned}</p>${ul(arr(nc.agenda))}</article>` : ''}
  <div data-list="h">${sources.slice().reverse().map(s => `<article class="card s${s === last ? ' latest' : ''}" id="${esc(s.id)}" data-f="${esc(s.type)}">
  <p class="meta"><span class="src t-${esc(s.type)}">${esc(L.type[s.type] || s.type)} · ${esc(fmt(s.date, true))}</span> <b>${esc(s.title)}</b>${s.link ? ` · <a href="${esc(s.link)}" target="_blank" rel="noopener">↗</a>` : ''}</p>
  <p>${esc(s.summary)}</p>${changeList(s)}<small>${who(s)}</small></article>`).join('')}</div>`;

const tabs = [
  ['overview', L.tabs.overview, '', overview],
  ['product', L.tabs.product, feats.length ? `${feats.length}` : '', product],
  ['client', L.tabs.client, waitIn.length ? `${waitIn.length}` : '', client],
  ['questions', L.tabs.questions, openQ.length ? `${openQ.length}` : '', questions],
  ['decisions', L.tabs.decisions, `${liveD.length}`, decisions],
  ['docs', L.tabs.docs, `${arr(D.docs).length}`, docs],
  ['history', L.tabs.history, `${sources.length}`, historyTab],
];
const start = tabs.some(t => t[0] === args.tab) ? args.tab : 'overview';

const css = `
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#121416);--soft:light-dark(#f3f3f1,#1b1e21);--line:light-dark(#e2e2de,#2c3034);--ink:light-dark(#101418,#eef0f2);--mute:light-dark(#5e646b,#9aa2aa);
--acc:${esc(meta.accent || '#1f4fd8')};--hl:light-dark(#fff1a8,#463c0c);--ok:light-dark(#0f7a4a,#4cc58a);--warn:light-dark(#a35a00,#f0a640);--bad:light-dark(#b3261e,#ff7a70);
--t-call:light-dark(#1f4fd8,#7ea2ff);--t-document:light-dark(#8a4b00,#f0a640);--t-research:light-dark(#0f7a4a,#4cc58a);--t-other:light-dark(#6b4fbb,#b9a4f5)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Manrope,"Segoe UI",system-ui,sans-serif;overflow-x:clip}
a{color:var(--acc)}h1{font-size:clamp(30px,4.4vw,44px);line-height:1.1;margin:.15em 0 0;padding-bottom:4px;font-weight:800;letter-spacing:-.01em}
h2{font-size:22px;line-height:1.2;margin:0 0 14px;font-weight:800}h2 em,button em,.tabs em{font-style:normal;color:var(--mute);font-weight:600}
h3{font-size:17px;margin:18px 0 8px;font-weight:800}h4{font-size:14px;margin:14px 0 4px;color:var(--mute);font-weight:700}
p{margin:0 0 6px}small{color:var(--mute);font-size:13px}
.pad{padding-inline:max(5vw,16px)}.wrap{max-width:820px;margin:0 auto}
header.top-h{background:var(--soft);padding-block:clamp(24px,4vw,44px) 0}.kicker{color:var(--mute);font-size:14px;margin:0}
nav.tabs{position:sticky;top:0;z-index:3;background:var(--soft);border-bottom:1px solid var(--line)}
nav.tabs .wrap{display:flex;flex-wrap:wrap;gap:0 2px;align-items:center;padding-top:12px}
nav.tabs a{flex:none;padding:8px 10px 10px;font-weight:700;text-decoration:none;color:var(--mute);border-bottom:3px solid transparent;font-size:15px}
nav.tabs a[aria-current=page]{color:var(--ink);border-color:var(--ink)}nav.tabs a em{margin-left:5px}
.search{order:-1;flex-basis:100%;padding-bottom:6px}.search input{font:inherit;font-size:16px;width:100%;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}
main{padding-block:28px 56px}.panel>h1.ph{display:none}
.lead{font-size:19px;line-height:1.5}
.kv{margin:16px 0 24px;border-top:1px solid var(--line)}.kv>div{display:grid;grid-template-columns:150px minmax(0,1fr);gap:4px 16px;padding:10px 0;border-bottom:1px solid var(--line)}
.kv dt{color:var(--mute);font-size:14px;font-weight:700}.kv dd{margin:0}.kv small{margin-left:6px}
@media(max-width:520px){.kv>div{grid-template-columns:minmax(0,1fr)}}
.card .kv{margin:10px 0}.card .kv>div{grid-template-columns:110px minmax(0,1fr);padding:6px 0}
.pill{font-size:14px;font-weight:700;padding:2px 10px;border-radius:99px}
.on-track{color:var(--ok);background:color-mix(in srgb,var(--ok) 14%,transparent)}.at-risk{color:var(--warn);background:color-mix(in srgb,var(--warn) 16%,transparent)}.off-track{color:var(--bad);background:color-mix(in srgb,var(--bad) 14%,transparent)}
.hnote{display:block;margin-top:6px}.agenda{display:block;color:var(--mute);font-size:14px;margin-top:2px}
.since{background:var(--hl);border-radius:16px;padding:18px 20px;margin-bottom:32px}.meta{font-size:14px;margin-bottom:6px}
.changes{list-style:none;padding:0;margin:8px 0 6px;display:grid;gap:6px}.changes li{display:flex;gap:10px;align-items:baseline}
.k{flex:none;font-size:12px;font-weight:800;padding:1px 8px;border-radius:6px;background:var(--bg);border:1px solid var(--line);min-width:76px;text-align:center}
.k.changed{color:var(--warn)}.k.closed{color:var(--ok)}.k.added{color:var(--acc)}.ref{font-size:13px;font-weight:700;text-decoration:none}
.sec{margin-bottom:36px}
.list{list-style:none;padding:0;margin:0;display:grid;gap:2px}
.item{display:flex;gap:12px;padding:10px;margin:0 -10px;border-radius:10px}.item p{margin:0}.item small{display:block;margin-top:2px}
.new{background:var(--hl)}
.box{flex:none;width:16px;height:16px;border:2px solid var(--mute);border-radius:4px;margin-top:4px}.box.on{background:var(--ok);border-color:var(--ok)}
.qid{flex:none;font-size:13px;font-weight:800;color:var(--mute);min-width:40px}
.ans{margin-top:8px!important;color:var(--ok)}.ans b{color:var(--ink)}.why{color:var(--mute);font-size:14px}.late{color:var(--bad);font-weight:700}
.prov{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:4px;font-size:13px}.by{color:var(--mute);font-weight:600}
.src{--c:var(--t-other);font-size:12px;font-weight:800;text-decoration:none;color:var(--c);border:1px solid color-mix(in srgb,var(--c) 40%,transparent);background:color-mix(in srgb,var(--c) 8%,var(--bg));border-radius:6px;padding:1px 7px;white-space:nowrap}
.t-call{--c:var(--t-call)}.t-document{--c:var(--t-document)}.t-research{--c:var(--t-research)}
.tag{display:inline-block;flex:none;font-size:12px;font-weight:700;color:var(--mute);border:1px solid var(--line);border-radius:6px;padding:0 7px;height:fit-content;margin-top:2px;white-space:nowrap}
.imp-high{color:var(--bad)}.imp-medium{color:var(--warn)}
details{margin-top:6px}summary{cursor:pointer;color:var(--mute);font-size:14px;font-weight:700;padding:6px 0}
.dots{margin:0;padding-left:20px}.dots li{margin:3px 0}.dots.no{color:var(--mute)}
.rows{list-style:none;padding:0;margin:0;border-top:1px solid var(--line)}.rows li{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 16px;padding:10px 0;border-bottom:1px solid var(--line)}
.rows li.new{padding-inline:10px;margin-inline:-10px;border-radius:8px}.rows b em{font-style:normal;color:var(--acc)}.rows .prov{flex-basis:100%}
.rows .d-done span{color:var(--mute);text-decoration:line-through}.rows .d-in-progress span{font-weight:800;color:var(--acc)}.acc{font-style:normal;color:var(--acc);font-weight:700}
.vsteps{list-style:none;padding:0;margin:0;border-left:2px solid var(--line);margin-left:7px}
.vsteps li{position:relative;padding:0 0 14px 22px;display:flex;flex-wrap:wrap;gap:0 12px;align-items:baseline}
.vsteps li::before{content:"";position:absolute;left:-9px;top:5px;width:12px;height:12px;border-radius:50%;background:var(--bg);border:2px solid var(--line)}
.vsteps .done::before{background:var(--ink);border-color:var(--ink)}.vsteps .current::before{background:var(--acc);border-color:var(--acc)}.vsteps .current b{color:var(--acc)}.vsteps .done b{color:var(--mute)}
.gloss{display:grid;gap:10px;margin:0}.gloss div{background:var(--soft);border-radius:12px;padding:10px 12px}.gloss dt{font-weight:800}.gloss dd{margin:0;color:var(--mute)}
.wait h2{color:var(--warn)}.fact p:first-child{font-size:17px;font-weight:600}
.seg{display:inline-flex;gap:4px;padding:4px;border-radius:12px;background:var(--soft);margin-bottom:18px;flex-wrap:wrap}
.seg button{font:inherit;font-size:15px;font-weight:700;border:0;border-radius:9px;padding:8px 14px;min-height:40px;background:none;color:var(--mute);cursor:pointer}
.seg button[aria-pressed=true]{background:var(--bg);color:var(--ink);box-shadow:0 1px 3px rgb(0 0 0 / .12)}
button:focus-visible,a:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.list.big .item{padding:14px 12px;border-bottom:1px solid var(--line);border-radius:0;margin:0}.list.big .item.new{border-radius:10px}.qt{font-size:17px}.item.done .qt{color:var(--mute)}
.card{display:block;border:1px solid var(--line);border-radius:16px;padding:16px 20px;margin-bottom:14px}.card.new{background:none;border-color:color-mix(in srgb,var(--warn) 55%,var(--line))}
.nb{font-size:12px;font-weight:800;padding:1px 8px;border-radius:99px;background:var(--hl);color:var(--ink)}
.ch{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-bottom:6px}.ch h3{margin:0}
.decs{list-style:none;padding:0;margin:0}.dec.old{opacity:.65}.dec.old .dt{text-decoration:line-through}.dt{font-size:18px;font-weight:700}
.fs{font-size:12px;font-weight:800;padding:1px 8px;border-radius:99px;background:var(--soft);color:var(--mute);white-space:nowrap}
.fs-approved,.fs-released{color:var(--ok)}.fs-designing,.fs-in-dev{color:var(--acc)}
.how{margin:0;padding-left:22px}.how li{margin:3px 0}
.hist{border-top:1px dashed var(--line);margin-top:12px;padding-top:4px}.hist ol{list-style:none;padding:0;margin:4px 0 0;display:grid;gap:4px}
.hist li{padding:8px 10px;border-radius:10px;background:var(--soft)}.hist li.new{background:var(--hl)}.hist p{margin:0}
.area{font-size:15px;color:var(--mute);margin:24px 0 10px}
.index{border:1px solid var(--line);border-radius:16px;padding:6px 20px 14px;margin:20px 0 36px}.index ul{list-style:none;padding:0;margin:0}
.index li{display:flex;align-items:baseline;gap:8px 12px;flex-wrap:wrap;padding:5px 0;border-bottom:1px solid var(--line)}.index li:last-child{border:0}.index a{font-weight:700;text-decoration:none}.index .fs{margin-left:auto}
.card.latest{border-color:var(--ink)}.card.plan{border-style:dashed}
.note{font-size:13px;color:var(--mute);margin-top:32px}.empty{color:var(--mute)}
[id]{scroll-margin-top:130px}.flash{outline:2px solid var(--acc);outline-offset:3px}
.js .panel[hidden]{display:none}.searching .panel{display:block!important}.searching .panel>h1.ph{display:block;font-size:24px;margin:24px 0 12px}
.searching .s:not(.hit),.searching .nohit{display:none!important}.searching .seg,.searching .index{display:none}
@media print{nav.tabs,.seg,.index{display:none}.panel,.panel[hidden],[data-f][hidden]{display:block!important}.panel>h1.ph{display:block;font-size:26px;margin-top:28px}details>*{display:block}.card{break-inside:avoid}}
`;

const script = `{
const tabs=[...document.querySelectorAll('nav.tabs a')],panels=[...document.querySelectorAll('.panel')],ids=panels.map(p=>p.id),start='${start}';
document.documentElement.classList.add('js');
const show=id=>{panels.forEach(p=>p.hidden=p.id!==id);tabs.forEach(t=>t.hash==='#'+id?t.setAttribute('aria-current','page'):t.removeAttribute('aria-current'))};
const route=()=>{const h=decodeURIComponent(location.hash.slice(1));if(!h||ids.includes(h)){show(h||start);if(h)scrollTo(0,0);return}
 const el=document.getElementById(h);if(!el){show(start);return}const p=el.closest('.panel');if(p)show(p.id);
 const list=el.closest('[data-list]');if(list&&el.hidden){const b=document.querySelector('.seg[data-for="'+list.dataset.list+'"] [data-v=all]');if(b)b.click()}
 const det=el.closest('details');if(det)det.open=true;
 requestAnimationFrame(()=>{el.scrollIntoView({block:'start'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600)})};
document.querySelectorAll('.seg').forEach(seg=>{const list=document.querySelector('[data-list="'+seg.dataset.for+'"]');
 const apply=v=>{seg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));list.querySelectorAll(':scope>[data-f]').forEach(li=>li.hidden=v!=='all'&&li.dataset.f!==v)};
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
<meta name="claude:search" content="${esc(`Project passport for ${P.name || 'a project'}: a one-column tabbed project document with an overview, a product description with user roles and features, materials and facts from the client, a question bank, a decision log, documents, and a history of every call, document and research piece with what it changed, when and who decided.`)}">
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
console.log(`saved ${out} (${sources.length} sources, ${feats.length} features, ${roles.length} roles, ${openQ.length} open questions, ${liveD.length} decisions, ${waitIn.length} items awaited)`);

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
