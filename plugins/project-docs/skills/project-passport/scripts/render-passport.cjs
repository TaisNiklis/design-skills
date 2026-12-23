#!/usr/bin/env node
// Render a project passport (JSON, see examples/medvisit.json) to one self-contained HTML page.
//   node render-passport.cjs --input passport.json --out passport.html [--preview out.png] [--tab product|F-04|…] [--width 1100]
// Tabs: Overview · Next steps · Project description (with a page per role and per feature) · Documents · History.
// One column throughout. Every item links to where it came from (a call, document, research, email…),
// when, and who decided or said it. Items touched by the latest source are marked. Without script,
// and in print, everything follows one another. Playwright is needed only for --preview.
const fs = require('fs');
const path = require('path');

const args = {}; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; args[k] = v; }
if (!args.input || !args.out) { console.error('usage: render-passport.cjs --input passport.json --out passport.html [--preview out.png] [--tab overview|steps|product|docs|history|<item id>] [--private private.json] [--password-env VAR]'); process.exit(1); }

const D = JSON.parse(fs.readFileSync(args.input, 'utf8'));
// --private: a file kept out of the repository (real names under NDA, internal notes). Its objects
// merge into the passport; its arrays and values replace the passport's.
const merge = (t, s) => { for (const [k, v] of Object.entries(s)) t[k] = v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k]) ? merge(t[k], v) : v; return t; };
if (args.private) merge(D, JSON.parse(fs.readFileSync(args.private, 'utf8')));
// --password-env: the name of an environment variable with the password (never the password itself,
// so it stays out of shell history). The page is then encrypted and opens only with that password.
const password = args['password-env'] ? process.env[args['password-env']] : '';
if (args['password-env'] && !password) { console.error(`environment variable ${args['password-env']} is empty`); process.exit(1); }
const meta = D.meta || {}, P = D.project || {}, PR = D.product || {};
const lang = meta.lang === 'uk' ? 'uk' : 'en';

const L = {
  en: {
    tabs: { overview: 'Overview', steps: 'Next steps', product: 'Project description', docs: 'Documents', history: 'History' },
    updated: 'Updated', after: 'after', phase: 'Phase', health: 'Health', deadline: 'Deadline', next: 'Next milestone', nextCall: 'Next call', agenda: 'Agenda',
    daysLeft: n => n >= 0 ? `${n} days left` : `${-n} days overdue`, 'on-track': 'On track', 'at-risk': 'At risk', 'off-track': 'Off track',
    now: 'Where we are now', lastChange: 'Latest update', scope: 'Scope', in: 'In scope', outScope: 'Discussed, not in scope',
    sstatus: { done: 'Done', 'in-progress': 'In progress', planned: 'Planned' },
    team: 'Project team', approves: 'approves', us: 'Us', client: 'Client', risks: 'Risks', plan: 'Plan', constraints: 'Constraints', assumptions: 'Assumptions', glossary: 'Glossary',
    about: 'What the product is', platforms: 'Platforms', users: 'Who it is for', brief: 'Brief', problem: 'Problem', business: 'Business goals', metrics: 'Success metrics', briefDoc: 'Brief document',
    known: 'What we know', projectQ: 'Questions about the project', roles: 'User roles', features: 'Features', back: 'Project description',
    can: 'Can', cannot: 'Cannot', roleFeatures: 'Features for this role', where: 'Where', forRoles: 'For', area: 'Area', how: 'How it works', rules: 'Rules',
    questions: 'Questions', decisions: 'Decisions', changes: 'History of changes', usedDocs: 'Documents', defined: 'Defined', figma: 'Figma', nFeatures: n => `${n} feature${n === 1 ? '' : 's'}`, nOpen: n => `${n} open question${n === 1 ? '' : 's'}`,
    fstatus: { idea: 'Idea', planned: 'Planned', designing: 'Designing', approved: 'Approved', 'in-dev': 'In development', released: 'Released' },
    waiting: 'Waiting from the client', from: { client: 'from the client', us: 'ours' }, usedIn: 'Used in', requested: 'Requested', received: 'Received',
    timeline: 'Timeline', allQ: 'Questions', steps: 'Next steps', weDo: 'We do', clientDoes: 'Client does', open: 'Open', answered: 'Answered', all: 'All', aboutQ: 'About', projectWide: 'the whole project',
    asked: { us: 'we asked', client: 'client asked' }, owner: 'answers', due: 'due', overdue: 'overdue', answer: 'Answer', done: 'Done',
    superseded: 'superseded', replacedBy: 'replaced by', replaces: 'replaces', why: 'Why', considered: 'Considered', inFeatures: 'Features',
    with: 'With', author: 'By', planned: 'Planned', search: 'Search the passport', locked: 'This project passport is protected', pass: 'Password', open: 'Open', wrong: 'Wrong password', toDark: 'Dark theme', toLight: 'Light theme', nothing: 'Nothing found', found: n => `${n} ${n === 1 ? 'match' : 'matches'}`, isNew: 'New', isUpdated: 'Updated',
    type: { call: 'Call', document: 'Document', research: 'Research', email: 'Email', chat: 'Chat', workshop: 'Workshop' },
    kind: { added: 'New', changed: 'Changed', closed: 'Closed', removed: 'Removed' }, impact: { high: 'High', medium: 'Medium', low: 'Low' },
  },
  uk: {
    tabs: { overview: 'Огляд', steps: 'Наступні кроки', product: 'Опис проєкту', docs: 'Документи', history: 'Історія' },
    updated: 'Оновлено', after: 'після', phase: 'Етап', health: 'Стан', deadline: 'Дедлайн', next: 'Наступна віха', nextCall: 'Наступний дзвінок', agenda: 'Порядок денний',
    daysLeft: n => n >= 0 ? `ще ${n} дн.` : `прострочено на ${-n} дн.`, 'on-track': 'За планом', 'at-risk': 'Є ризик', 'off-track': 'Відставання',
    now: 'Де ми зараз', lastChange: 'Останнє оновлення', scope: 'Обсяг робіт', in: 'Входить', outScope: 'Обговорили, але не входить',
    sstatus: { done: 'Зроблено', 'in-progress': 'В роботі', planned: 'Заплановано' },
    team: 'Команда проєкту', approves: 'затверджує', us: 'Ми', client: 'Клієнт', risks: 'Ризики', plan: 'План', constraints: 'Обмеження', assumptions: 'Припущення', glossary: 'Глосарій',
    about: 'Що це за продукт', platforms: 'Платформи', users: 'Для кого', brief: 'Бриф', problem: 'Проблема', business: 'Бізнес-цілі', metrics: 'Метрики успіху', briefDoc: 'Документ брифу',
    known: 'Що ми знаємо', projectQ: 'Питання по проєкту', roles: 'Ролі користувачів', features: 'Фічі', back: 'Опис проєкту',
    can: 'Може', cannot: 'Не може', roleFeatures: 'Фічі цієї ролі', where: 'Де', forRoles: 'Для кого', area: 'Розділ', how: 'Як працює', rules: 'Правила',
    questions: 'Питання', decisions: 'Рішення', changes: 'Історія змін', usedDocs: 'Документи', defined: 'Визначено', figma: 'Figma', nFeatures: n => `фіч: ${n}`, nOpen: n => `відкритих питань: ${n}`,
    fstatus: { idea: 'Ідея', planned: 'Заплановано', designing: 'У дизайні', approved: 'Затверджено', 'in-dev': 'У розробці', released: 'Випущено' },
    waiting: 'Чекаємо від клієнта', from: { client: 'від клієнта', us: 'наш' }, usedIn: 'Використано в', requested: 'Запитали', received: 'Отримали',
    timeline: 'Хронологія', allQ: 'Питання', steps: 'Наступні кроки', weDo: 'Робимо ми', clientDoes: 'Робить клієнт', open: 'Відкриті', answered: 'Закриті', all: 'Усі', aboutQ: 'Про', projectWide: 'проєкт загалом',
    asked: { us: 'питали ми', client: 'питав клієнт' }, owner: 'відповідає', due: 'до', overdue: 'прострочено', answer: 'Відповідь', done: 'Виконано',
    superseded: 'скасовано', replacedBy: 'замінено на', replaces: 'замість', why: 'Чому', considered: 'Розглядали', inFeatures: 'Фічі',
    with: 'Учасники', author: 'Автор', planned: 'Заплановано', search: 'Пошук по паспорту', locked: 'Цей паспорт проєкту захищено', pass: 'Пароль', open: 'Відкрити', wrong: 'Неправильний пароль', toDark: 'Темна тема', toLight: 'Світла тема', nothing: 'Нічого не знайдено', found: n => `Знайдено: ${n}`, isNew: 'Нове', isUpdated: 'Оновлено',
    type: { call: 'Дзвінок', document: 'Документ', research: 'Дослідження', email: 'Лист', chat: 'Чат', workshop: 'Воркшоп' },
    kind: { added: 'Нове', changed: 'Змінено', closed: 'Закрито', removed: 'Прибрано' }, impact: { high: 'Високий', medium: 'Середній', low: 'Низький' },
  },
}[lang];

// ---------- helpers ----------
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const arr = v => (Array.isArray(v) ? v : v ? [v] : []);
const day = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); };
const fmt = (s, year) => s ? day(s).toLocaleDateString(lang === 'uk' ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }) : '';
let rich = esc; // replaced below, once ids are known
const ul = (items, cls = 'dots') => items.length ? `<ul class="${cls}">${items.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : '';
const sec = (title, body, cls = '', id = '') => body ? `<section class="sec ${cls}"${id ? ` id="${esc(id)}"` : ''}><h2>${title}</h2>${body}</section>` : '';
const sub = (title, body) => body ? `<h3>${title}</h3>${body}` : '';
const kv = rows => { const r = rows.filter(Boolean); return r.length ? `<dl class="kv">${r.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''; };

const docs = arr(D.docs);
const sources = arr(D.sources).concat(arr(D.calls).map(c => ({ type: 'call', ...c }))).sort((x, y) => (x.date > y.date ? 1 : -1));
const prov = {}; // id → { type, date, title, by }
sources.forEach(s => (prov[s.id] = { type: s.type, date: s.date, title: s.title }));
docs.forEach(d => (prov[d.id] = { type: 'document', date: d.date, title: d.label }));
const events = sources.map(s => ({ ...s, ev: s.id })).concat(docs.filter(d => arr(d.changes).length).map(d => ({ id: d.id, ev: `ev-${d.id}`, type: 'document', date: d.date, title: d.label, author: d.by, summary: d.comment, changes: d.changes })))
  .sort((x, y) => (x.date > y.date ? 1 : -1));
const last = events.find(e => e.id === meta.updatedAfter) || events[events.length - 1];
const today = meta.updated ? day(meta.updated) : new Date();
const daysTo = s => Math.round((day(s) - today) / 864e5);
const touched = it => !!(last && it && (it.source === last.id || it.answeredIn === last.id || arr(it.history).some(h => h.source === last.id)));
const nw = it => (touched(it) ? ' new' : '');
const badge = it => touched(it) ? `<span class="nb">${it.source === last.id ? L.isNew : L.isUpdated}</span>` : '';
// Where, when, who: a coloured chip for the source, then the person.
const chip = (id, by) => { const s = prov[id]; if (!s && !by) return '';
  return `<span class="prov">${s ? `<a class="src t-${esc(s.type)}" href="#${esc(id)}" title="${esc(s.title)}">${esc(L.type[s.type] || s.type)}${s.date ? ` · ${esc(fmt(s.date))}` : ''}</a><span class="st">${esc(s.title)}</span>` : ''}${by ? `<span class="by">${esc(by)}</span>` : ''}</span>`; };
const due = (d, open) => d ? `<span class="${open && daysTo(d) < 0 ? 'late' : ''}">${L.due} ${esc(fmt(d))}${open && daysTo(d) < 0 ? ` · ${L.overdue}` : ''}</span>` : '';

const roles = arr(PR.roles), feats = arr(PR.features);
const byId = {}; roles.forEach(r => (byId[r.id] = { name: r.name, kind: 'role' })); feats.forEach(f => (byId[f.id] = { name: f.name, kind: 'feature' }));
const known = new Set([...Object.keys(byId), ...Object.keys(prov), ...arr(D.questions).map(q => q.id), ...arr(D.decisions).map(x => x.id), ...arr(D.actions).map(x => x.id)]);
const tip = {}; arr(D.questions).forEach(q => (tip[q.id] = q.text)); arr(D.decisions).forEach(x => (tip[x.id] = x.text)); arr(D.actions).forEach(x => (tip[x.id] = x.text));
Object.entries(byId).forEach(([k, v]) => (tip[k] = v.name)); Object.entries(prov).forEach(([k, v]) => (tip[k] = v.title));
rich = t => esc(t).replace(/\b([A-Za-z]+-[A-Za-z0-9]+)\b/g, m => known.has(m) ? `<a class="ref" href="#${m}"${tip[m] ? ` title="${esc(tip[m])}"` : ''}>${m}</a>` : m);
const ref = r => `<a class="ref" href="#${esc(r)}">${esc(byId[r] ? byId[r].name : prov[r] && prov[r].type === 'document' ? prov[r].title : r)}</a>`;
const refs = list => arr(list).map(ref).join(', ');
const Q = arr(D.questions), DEC = arr(D.decisions), A = arr(D.actions);
const decById = Object.fromEntries(DEC.map(d => [d.id, d]));
const replacedBy = Object.fromEntries(DEC.filter(d => d.supersedes).map(d => [d.supersedes, d.id]));
const openQ = Q.filter(q => q.status !== 'answered');
const qAbout = id => Q.filter(q => (q.about || 'project') === id).sort((x, y) => (x.status === 'answered') - (y.status === 'answered'));
const changeList = s => `<ul class="changes">${arr(s.changes).map(x => `<li><span class="k ${esc(x.kind)}">${esc(L.kind[x.kind] || x.kind)}</span><span>${rich(x.text)}${x.ref ? ` · ${refs(x.ref)}` : ''}</span></li>`).join('')}</ul>`;
const historyList = h => arr(h).length ? `<ol class="hist">${arr(h).slice().reverse().map(x => `<li class="${last && x.source === last.id ? 'new' : ''}"><p>${rich(x.text)}</p>${chip(x.source, x.by)}</li>`).join('')}</ol>` : '';
const who = s => s.author ? `${L.author}: ${esc(s.author)}` : arr(s.participants).length ? `${L.with}: ${arr(s.participants).map(esc).join(', ')}` : '';
const listOf = (items, f) => items.length ? `<ul class="list">${items.map(f).join('')}</ul>` : '';
const tagItem = (tag, cls, x, extra = '') => `<li class="item s${nw(x)}"><span class="tag ${cls}">${esc(tag)}</span><div><p>${esc(x.text)}</p>${extra}${chip(x.source, x.by)}</div></li>`;

// A question, in place (with its id) or in the full list (pointing to what it is about).
const question = (q, inList) => `<li class="item q s${nw(q)}${q.status === 'answered' ? ' done' : ''}"${inList ? ` data-f="${q.status === 'answered' ? 'answered' : 'open'}"` : ` id="${esc(q.id)}"`}><span class="qid">${esc(q.id)}</span><div>
  <p class="qt">${esc(q.text)}</p>
  <small>${inList ? `${L.aboutQ}: ${q.about && q.about !== 'project' ? ref(q.about) : `<a class="ref" href="#product">${L.projectWide}</a>`} · ` : ''}${q.askedBy ? `${esc(L.asked[q.askedBy] || q.askedBy)} · ` : ''}${q.owner ? `${L.owner}: ${esc(q.owner)} ` : ''}${q.status !== 'answered' ? due(q.due, true) : ''}</small>${chip(q.source)}
  ${q.answer ? `<p class="ans"><b>${L.answer}:</b> ${esc(q.answer)}</p>${chip(q.answeredIn, q.answeredBy || q.owner)}` : ''}</div></li>`;
const qBlock = id => { const l = qAbout(id); return l.length ? `<ul class="list">${l.map(q => question(q, false)).join('')}</ul>` : ''; };
const decLine = id => { const d = decById[id]; if (!d) return ''; return `<li class="item${nw(d)}${d.status === 'superseded' ? ' old' : ''}"><a class="qid" href="#${esc(d.id)}">${esc(d.id)}</a><div><p>${esc(d.text)}${d.status === 'superseded' ? ` <span class="tag">${L.superseded}</span>` : ''}</p>${d.why ? `<p class="why">${L.why}: ${esc(d.why)}</p>` : ''}${chip(d.source, d.by)}</div></li>`; };

// Which items use each document (for "Used in" on the Documents tab and "Documents" on pages).
const usedIn = {}; const docsOf = {};
const note = (docId, owner) => { if (!prov[docId] || prov[docId].type !== 'document') return; (usedIn[docId] = usedIn[docId] || new Set()).add(owner); (docsOf[owner] = docsOf[owner] || new Set()).add(docId); };
const walk = (o, owner) => { if (Array.isArray(o)) return o.forEach(x => walk(x, owner)); if (!o || typeof o !== 'object') return;
  const own = /^(F|R)-/.test(o.id || '') ? o.id : owner; if (o.source) note(o.source, own); if (o.answeredIn) note(o.answeredIn, own);
  Object.values(o).forEach(v => typeof v === 'object' && walk(v, own)); };
walk(PR, 'product'); Q.forEach(q => walk(q, q.about && q.about !== 'project' ? q.about : 'product')); DEC.forEach(d => walk(d, 'history'));
walk(D.constraints, 'overview'); walk(D.risks, 'overview'); walk(D.scope, 'overview');
const ownerLink = o => byId[o] ? ref(o) : `<a class="ref" href="#${esc(o)}">${esc(L.tabs[o] || o)}</a>`;

// ---------- overview ----------
const ms = arr(D.milestones), nextMs = ms.find(m => m.id === P.nextMilestone) || ms.find(m => m.status !== 'done'), nc = P.nextCall;
const S = D.scope || {};
const svg = d => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ring = '<circle cx="8" cy="8" r="6" stroke-width="1.5"/>';
const icon = { done: svg('<path d="M2.5 8.5l3.5 3.5 7.5-8.5"/>'), 'in-progress': svg(ring + '<path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor" stroke="none"/>'), planned: svg(ring), out: svg('<path d="M4 4l8 8M12 4l-8 8"/>') };
const scopeIcon = icon;
const overview = `<p class="lead">${esc(P.summary)}</p>
  ${kv([[L.phase, esc(P.phase)],
    [L.health, `<span class="pill ${esc(P.health)}">${esc(L[P.health] || P.health)}</span>${P.healthNote && P.health !== 'on-track' ? `<span class="hnote">${esc(P.healthNote)}</span>` : ''}`],
    P.deadline && [L.deadline, `${esc(fmt(P.deadline, true))} <small>${L.daysLeft(daysTo(P.deadline))}</small>`],
    nextMs && [L.next, `${esc(nextMs.name)} <small>${esc(fmt(nextMs.date, true))} · ${L.daysLeft(daysTo(nextMs.date))}</small>`],
    nc && [L.nextCall, `${esc(fmt(nc.date, true))} · ${esc(nc.title || '')}${arr(nc.agenda).length ? `<span class="agenda">${L.agenda}: ${arr(nc.agenda).map(esc).join('; ')}</span>` : ''}`]])}
  ${sec(L.now, P.stageNote ? `<p class="now">${rich(P.stageNote)}</p>${chip(P.stageSource)}${last ? `<p class="lastc">${L.lastChange}: <a href="#${esc(last.ev)}">${esc(L.type[last.type] || last.type)} · ${esc(fmt(last.date, true))} · ${esc(last.title)}</a></p>` : ''}` : '')}
  ${sec(L.risks, listOf(arr(D.risks), r => tagItem(L.impact[r.impact] || r.impact, `imp-${esc(r.impact)}`, r, r.mitigation ? `<p class="why">${L.plan}: ${esc(r.mitigation)}</p>` : '')))}
  ${sec(L.scope, `${S.note ? `<p>${esc(S.note)}</p>` : ''}
    ${sub(L.in, arr(S.in).length ? `<ul class="scope">${arr(S.in).map(x => `<li class="s sc-${esc(x.status)}"><span class="ic" aria-hidden="true">${scopeIcon[x.status] || ''}</span><div><p>${esc(x.text)}</p><small>${esc(L.sstatus[x.status] || x.status || '')}${arr(x.refs).length ? ` · ${refs(x.refs)}` : ''}</small>${chip(x.source, x.by)}</div></li>`).join('')}</ul>` : '')}
    ${sub(L.outScope, listOf(arr(S.out), x => `<li class="item s${nw(x)}"><span class="ic no" aria-hidden="true">${icon.out}</span><div><p>${esc(x.text)}</p>${x.note ? `<p class="why">${esc(x.note)}</p>` : ''}${chip(x.source, x.by)}</div></li>`))}`)}
  ${sec(L.team, `<ul class="rows">${arr(D.team).map(p => `<li class="s"><span><b>${esc(p.name)}</b> · ${esc(p.role)}${p.decides ? ` · <em class="acc">${L.approves}</em>` : ''}</span><small>${esc(L[p.side] || p.side)}${p.contact ? ` · ${esc(p.contact)}` : ''}</small></li>`).join('')}</ul>`)}
  ${sec(L.constraints, listOf(arr(D.constraints), c => tagItem(c.type, '', c)))}
  ${sec(L.assumptions, listOf(arr(D.assumptions), x => tagItem('?', '', x)))}
  ${sec(L.glossary, arr(D.glossary).length ? `<dl class="gloss">${arr(D.glossary).map(g => `<div class="s"><dt>${esc(g.term)}</dt><dd>${esc(g.meaning)}</dd></div>`).join('')}</dl>` : '')}`;

// ---------- project description ----------
const B = PR.brief || {};
const featsOfRole = r => feats.filter(f => arr(f.roles).includes(r.id));
const openOf = id => qAbout(id).filter(q => q.status !== 'answered').length;
const docLinks = owner => docsOf[owner] ? `<ul class="rows">${[...docsOf[owner]].map(id => { const d = docs.find(x => x.id === id); return `<li><a href="#${esc(id)}">${esc(d.label)}</a><small>${esc(L.from[d.from] || d.from || '')}${d.date ? ` · ${esc(fmt(d.date))}` : ''}</small></li>`; }).join('')}</ul>` : '';
const areas = [...new Set(feats.map(f => f.area || ''))];
const pmain = `${PR.description ? `<p class="lead">${esc(PR.description)}</p>` : ''}
  ${kv([arr(PR.platforms).length && [L.platforms, arr(PR.platforms).map(esc).join(' · ')]])}
  ${sec(L.users, ul(arr(PR.users)))}
  ${sec(L.brief, (B.problem || arr(B.business).length || arr(B.metrics).length) ? `${B.source && prov[B.source] ? `<p class="meta">${L.briefDoc}: ${chip(B.source)}</p>` : ''}
    ${B.problem ? sub(L.problem, `<p>${esc(B.problem)}</p>`) : ''}${sub(L.business, ul(arr(B.business)))}
    ${sub(L.metrics, arr(B.metrics).length ? `<ul class="rows">${arr(B.metrics).map(m => `<li class="s${nw(m)}"><span>${esc(m.name)}</span><b>${esc(m.baseline)} → <em>${esc(m.target)}</em></b>${chip(m.source, m.by)}</li>`).join('')}</ul>` : '')}` : '')}
  ${sec(L.known, listOf(arr(PR.facts), f => `<li class="item fact s${nw(f)}"><div><p>${esc(f.text)}</p>${f.evidence ? `<p class="why">${esc(f.evidence)}</p>` : ''}${chip(f.source, f.by)}</div></li>`))}
  ${sec(`${L.projectQ} <em>${openOf('project')}</em>`, qBlock('project'))}
  ${sec(L.roles, roles.length ? `<ul class="nav">${roles.map(r => `<li class="s${nw(r)}"><a href="#${esc(r.id)}"><b>${esc(r.name)}</b>${badge(r)}<span>${esc(r.description || '')}</span>${featsOfRole(r).length || openOf(r.id) ? `<small>${[featsOfRole(r).length && L.nFeatures(featsOfRole(r).length), openOf(r.id) && L.nOpen(openOf(r.id))].filter(Boolean).join(' · ')}</small>` : ''}</a></li>`).join('')}</ul>` : '')}
  ${sec(L.features, feats.length ? areas.map(ar => `${ar ? `<h3>${esc(ar)}</h3>` : ''}<ul class="nav">${feats.filter(f => (f.area || '') === ar).map(f => `<li class="s${nw(f)}"><a href="#${esc(f.id)}"><b>${esc(f.name)}</b><span class="fs fs-${esc(f.status)}">${esc(L.fstatus[f.status] || f.status)}</span>${badge(f)}<span>${esc(f.summary || '')}</span>${openOf(f.id) ? `<small>${L.nOpen(openOf(f.id))}</small>` : ''}</a></li>`).join('')}</ul>`).join('') : '')}`;

const backLink = `<a class="back" href="#product">← ${L.back}</a>`;
const rolePage = r => `<article class="page s${nw(r)}" id="${esc(r.id)}">${backLink}
  <div class="ph2"><span class="qid">${esc(r.id)}</span><h2>${esc(r.name)}</h2>${badge(r)}</div>
  ${r.description ? `<p class="lead">${esc(r.description)}</p>` : ''}
  ${r.source || r.by ? `<p class="meta">${L.defined}: ${chip(r.source, r.by)}</p>` : ''}
  ${sec(L.can, ul(arr(r.can), 'dots yes'))}${sec(L.cannot, ul(arr(r.cannot), 'dots no'))}
  ${sec(L.roleFeatures, featsOfRole(r).length ? `<ul class="nav">${featsOfRole(r).map(f => `<li><a href="#${esc(f.id)}"><b>${esc(f.name)}</b><span class="fs fs-${esc(f.status)}">${esc(L.fstatus[f.status] || f.status)}</span><span>${esc(f.summary || '')}</span></a></li>`).join('')}</ul>` : '')}
  ${sec(`${L.questions} <em>${openOf(r.id)}</em>`, qBlock(r.id))}
  ${sec(L.changes, historyList(r.history))}
  ${sec(L.usedDocs, docLinks(r.id))}</article>`;
const featurePage = f => `<article class="page s${nw(f)}" id="${esc(f.id)}">${backLink}
  <div class="ph2"><span class="qid">${esc(f.id)}</span><h2>${esc(f.name)}</h2><span class="fs fs-${esc(f.status)}">${esc(L.fstatus[f.status] || f.status)}</span>${badge(f)}</div>
  ${f.summary ? `<p class="lead">${esc(f.summary)}</p>` : ''}
  ${kv([f.where && [L.where, `${esc(f.where)}${f.figma ? ` · <a href="${esc(f.figma)}" target="_blank" rel="noopener">${L.figma}</a>` : ''}`],
        arr(f.roles).length && [L.forRoles, refs(f.roles)], f.area && [L.area, esc(f.area)]])}
  ${sec(L.how, arr(f.how).length ? `<ol class="how">${arr(f.how).map(x => `<li>${rich(x)}</li>`).join('')}</ol>` : '')}
  ${sec(L.rules, ul(arr(f.rules)))}
  ${sec(L.known, listOf(arr(f.notes), n => `<li class="item s${nw(n)}"><div><p>${rich(n.text)}</p>${chip(n.source, n.by)}</div></li>`))}
  ${sec(`${L.questions} <em>${openOf(f.id)}</em>`, qBlock(f.id))}
  ${sec(L.decisions, arr(f.refs).filter(r => decById[r]).length ? `<ul class="list">${arr(f.refs).filter(r => decById[r]).map(decLine).join('')}</ul>` : '')}
  ${sec(L.changes, historyList(f.history))}
  ${sec(L.usedDocs, docLinks(f.id))}</article>`;
const product = `<div class="pmain">${pmain}</div>${roles.map(rolePage).join('')}${feats.map(featurePage).join('')}`;

// ---------- documents ----------
const docCard = d => `<article class="card s${nw(d)}" id="${esc(d.id)}"><div class="ch"><h3>${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.label)}</a>` : esc(d.label)}</h3><span class="tag">${esc(d.kind || '')}</span>${badge(d)}</div>
  <small>${esc(L.from[d.from] || d.from || '')}${d.by ? ` · ${esc(d.by)}` : ''}${d.status === 'requested' ? ` · ${due(d.due, true)}` : d.date ? ` · ${esc(fmt(d.date, true))}` : ''}</small>
  ${d.comment ? `<p class="comment">${esc(d.comment)}</p>` : ''}
  ${d.source ? `<p class="meta">${d.status === 'requested' ? L.requested : L.received}: ${chip(d.source)}</p>` : ''}
  ${usedIn[d.id] ? `<p class="meta">${L.usedIn}: ${[...usedIn[d.id]].map(ownerLink).join(', ')}</p>` : ''}</article>`;
const waiting = docs.filter(d => d.status === 'requested'), have = docs.filter(d => d.status !== 'requested');
const kinds = [...new Set(have.map(d => d.kind || 'other'))];
const cap = k => k[0].toUpperCase() + k.slice(1);
const cats = [waiting.length && ['cat-waiting', L.waiting, waiting.length, ' wait'], ...kinds.map(k => ['cat-' + k.replace(/[^a-z0-9]+/gi, '-').toLowerCase(), cap(k), have.filter(d => (d.kind || 'other') === k).length, ''])].filter(Boolean);
const docsTab = `<div class="dlay"><nav class="cats" aria-label="${L.tabs.docs}"><ul>${cats.map(([id, t, n, c]) => `<li><a class="${c.trim()}" href="#${id}">${esc(t)} <em>${n}</em></a></li>`).join('')}</ul></nav>
  <div class="dmain">${sec(`${L.waiting} <em>${waiting.length}</em>`, waiting.map(docCard).join(''), 'wait', 'cat-waiting')}
  ${kinds.map(k => sec(`${esc(cap(k))} <em>${have.filter(d => (d.kind || 'other') === k).length}</em>`, have.filter(d => (d.kind || 'other') === k).map(docCard).join(''), '', 'cat-' + k.replace(/[^a-z0-9]+/gi, '-').toLowerCase())).join('')}</div></div>`;

// ---------- history ----------
const seg = (name, opts) => `<div class="seg" data-for="${name}">${opts.map(([v, t, n], i) => `<button type="button" data-v="${v}" aria-pressed="${i === 0}">${t}${n !== '' ? ` <em>${n}</em>` : ''}</button>`).join('')}</div>`;
const eventCard = e => `<article class="card s${e === last ? ' latest' : ''}" id="${esc(e.ev)}">
  <p class="meta"><a class="src t-${esc(e.type)}" href="#${esc(e.id)}">${esc(L.type[e.type] || e.type)} · ${esc(fmt(e.date, true))}</a> <b>${esc(e.title)}</b>${e.link ? ` · <a href="${esc(e.link)}" target="_blank" rel="noopener">↗</a>` : ''}</p>
  ${e.summary ? `<p>${esc(e.summary)}</p>` : ''}${changeList(e)}<small>${who(e)}</small></article>`;
const decisionCard = d => { const fs_ = feats.filter(f => arr(f.refs).includes(d.id)).map(f => f.id);
  return `<article class="card dec s${nw(d)}${d.status === 'superseded' ? ' old' : ''}" id="${esc(d.id)}"><div class="ch"><span class="qid">${esc(d.id)}</span>${badge(d)}${replacedBy[d.id] ? `<span class="tag">${L.replacedBy} <a href="#${esc(replacedBy[d.id])}">${esc(replacedBy[d.id])}</a></span>` : ''}${d.supersedes ? `<span class="tag">${L.replaces} <a href="#${esc(d.supersedes)}">${esc(d.supersedes)}</a></span>` : ''}</div>
  <p class="dt">${esc(d.text)}</p>${d.why ? `<p><b>${L.why}:</b> ${esc(d.why)}</p>` : ''}${arr(d.alternatives).length ? `<p><b>${L.considered}:</b> ${arr(d.alternatives).map(esc).join('; ')}</p>` : ''}
  ${fs_.length ? `<p class="meta">${L.inFeatures}: ${refs(fs_)}</p>` : ''}${chip(d.source, d.by)}</article>`; };
const action = x => `<li class="item s${nw(x)}" id="${esc(x.id)}"><span class="box${x.status === 'done' ? ' on' : ''}"></span><div><p>${esc(x.text)}</p><small>${esc(x.owner)} · ${due(x.due, x.status !== 'done')}</small>${chip(x.source)}</div></li>`;
const openA = A.filter(x => x.status !== 'done'), doneA = A.filter(x => x.status === 'done');
const stepsTab = `${nc ? `<article class="card plan"><p class="meta"><span class="src t-call">${L.nextCall} · ${esc(fmt(nc.date, true))}</span> <b>${esc(nc.title || '')}</b></p>${arr(nc.agenda).length ? `<p class="why">${L.agenda}:</p>${ul(arr(nc.agenda))}` : ''}</article>` : ''}
  ${[['us', L.weDo], ['client', L.clientDoes]].map(([s, t]) => { const l = openA.filter(x => x.side === s); return sec(`${t} <em>${l.length}</em>`, l.length ? `<ul class="list">${l.map(action).join('')}</ul>` : ''); }).join('')}
  ${doneA.length ? `<details><summary>${L.done} · ${doneA.length}</summary><ul class="list">${doneA.map(action).join('')}</ul></details>` : ''}`;
const historyTab = `${seg('h', [['timeline', L.timeline, events.length], ['decisions', L.decisions, DEC.filter(d => d.status !== 'superseded').length], ['questions', L.allQ, openQ.length]])}
  <div data-list="h">
  <div data-f="timeline">${nc ? `<article class="card plan"><p class="meta"><span class="src t-call">${L.type.call} · ${esc(fmt(nc.date, true))}</span> <b>${esc(nc.title || '')}</b> · ${L.planned}</p>${ul(arr(nc.agenda))}</article>` : ''}${events.slice().reverse().map(eventCard).join('')}</div>
  <div data-f="decisions">${DEC.slice().reverse().map(decisionCard).join('')}</div>
  <div data-f="questions">${seg('hq', [['open', L.open, openQ.length], ['answered', L.answered, Q.length - openQ.length], ['all', L.all, Q.length]])}
    <ul class="list big" data-list="hq">${Q.slice().sort((x, y) => (x.status === 'answered') - (y.status === 'answered')).map(q => question(q, true)).join('')}</ul></div>
  </div>`;

const tabs = [
  ['overview', L.tabs.overview, '', overview],
  ['steps', L.tabs.steps, openA.length ? `${openA.length}` : '', stepsTab],
  ['product', L.tabs.product, '', product],
  ['docs', L.tabs.docs, waiting.length ? `${waiting.length}` : '', docsTab],
  ['history', L.tabs.history, openQ.length ? `${openQ.length}` : '', historyTab],
];
const start = args.tab || 'overview';

const css = `
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#121416);--soft:light-dark(#f3f3f1,#1b1e21);--line:light-dark(#e2e2de,#2c3034);--ink:light-dark(#101418,#eef0f2);--mute:light-dark(#5e646b,#9aa2aa);
--acc:light-dark(${esc(meta.accent || '#1f4fd8')},color-mix(in srgb,${esc(meta.accent || '#1f4fd8')} 50%,#fff));--hl:light-dark(#fff6cc,#36301a);--ok:light-dark(#0f7a4a,#4cc58a);--warn:light-dark(#a35a00,#f0a640);--bad:light-dark(#b3261e,#ff7a70);
/* Type scale: four sizes, two weights. f1 titles, f2 section headings and the lead, f3 body and controls, f4 meta, labels and chips. */
--f1:clamp(24px,2.6vw,28px);--f2:20px;--f3:16px;--f4:13px;--w:600}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:400 var(--f3)/1.55 Manrope,"Segoe UI",system-ui,sans-serif;overflow-x:clip}
a{color:var(--acc)}b,strong,dt{font-weight:var(--w)}em{font-style:normal}
h1{font-size:var(--f1);line-height:1.15;margin:0;font-weight:var(--w);letter-spacing:-.01em}
h2{font-size:var(--f2);line-height:1.3;margin:0 0 14px;font-weight:var(--w)}h2 em,button em,.tabs em{color:var(--mute);font-weight:400}
h3{font-size:var(--f3);line-height:1.4;margin:20px 0 8px;font-weight:var(--w)}
p{margin:0 0 6px}small{color:var(--mute);font-size:var(--f4)}
.pad{padding-inline:max(5vw,16px)}.wrap{max-width:820px;margin:0 auto}
header.top-h{background:var(--soft);padding-block:clamp(20px,3vw,32px) 0}.sub{color:var(--mute);font-size:var(--f4);margin:6px 0 0}
nav.tabs{position:sticky;top:0;z-index:3;background:var(--soft);border-bottom:1px solid var(--line)}
nav.tabs .wrap{display:flex;flex-wrap:wrap;align-items:center;padding-top:14px}nav.tabs .tl{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;flex:1 1 100%}
nav.tabs a{flex:none;padding:8px 12px 10px;font-weight:var(--w);text-decoration:none;color:var(--mute);border-bottom:2px solid transparent}
nav.tabs a[aria-current=page]{color:var(--ink);border-color:var(--ink)}nav.tabs a em{margin-left:5px}
.search{order:-1;flex-basis:100%;padding-bottom:6px;display:flex;gap:8px}.search input{font:inherit;flex:1;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
.theme{flex:none;display:flex;align-items:center;gap:8px;font:inherit;font-weight:var(--w);padding:0 14px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);cursor:pointer}.theme:hover{border-color:var(--mute)}.ti{flex:none}
@media(max-width:520px){.tt{display:none}.theme{padding:0 12px}}
main{padding-block:28px 56px}.panel>h1.ph{display:none}
.lead{font-size:var(--f2);line-height:1.45}.lastc{font-size:var(--f4);margin-top:10px}
.kv{margin:16px 0 28px;border-top:1px solid var(--line)}.kv>div{display:grid;grid-template-columns:150px minmax(0,1fr);gap:4px 16px;padding:10px 0;border-bottom:1px solid var(--line)}
.kv dt{color:var(--mute);font-size:var(--f4);padding-top:2px}.kv dd{margin:0}.kv small{margin-left:6px}
@media(max-width:520px){.kv>div{grid-template-columns:minmax(0,1fr)}}
.pill{font-size:var(--f4);font-weight:var(--w);padding:2px 10px;border-radius:99px}
.on-track{color:var(--ok);background:color-mix(in srgb,var(--ok) 14%,transparent)}.at-risk{color:var(--warn);background:color-mix(in srgb,var(--warn) 16%,transparent)}.off-track{color:var(--bad);background:color-mix(in srgb,var(--bad) 14%,transparent)}
.hnote{display:block;margin-top:6px}.agenda{display:block;color:var(--mute);font-size:var(--f4);margin-top:2px}
.meta{font-size:var(--f4);margin:6px 0}.meta .prov{display:inline-flex;margin:0}
.changes{list-style:none;padding:0;margin:8px 0 6px;display:grid;gap:6px}.changes li{display:flex;gap:10px;align-items:baseline}
.k{flex:none;font-size:var(--f4);font-weight:var(--w);padding:1px 8px;border-radius:6px;background:var(--bg);border:1px solid var(--line);min-width:76px;text-align:center}
.k.changed{color:var(--warn)}.k.closed{color:var(--ok)}.ref{font-weight:var(--w);text-decoration:none}
.sec{margin-bottom:36px}
.list{list-style:none;padding:0;margin:0;display:grid;gap:2px}
.item{display:flex;gap:12px;padding:10px;margin:0 -10px;border-radius:8px}.item p{margin:0}.item small{display:block;margin-top:2px}
.new{background:var(--hl)}.item.old p:first-child{text-decoration:line-through;color:var(--mute)}
.box{flex:none;width:16px;height:16px;border:2px solid var(--mute);border-radius:4px;margin-top:4px}.box.on{background:var(--ok);border-color:var(--ok)}
.qid{flex:none;font-size:var(--f4);font-weight:var(--w);color:var(--mute);min-width:40px;text-decoration:none;padding-top:2px}
.ans{margin-top:8px!important;color:var(--ok)}.ans b{color:var(--ink)}.why{color:var(--mute);font-size:var(--f4)}.late{color:var(--bad);font-weight:var(--w)}
.prov{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;margin-top:4px;font-size:var(--f4)}.by{color:var(--ink);font-weight:var(--w)}.st{color:var(--mute)}
.src{font-size:var(--f4);font-weight:var(--w);text-decoration:none;color:var(--ink);border:1px solid var(--line);background:var(--bg);border-radius:6px;padding:1px 7px;white-space:nowrap}a.src:hover{border-color:var(--mute)}
.tag{display:inline-block;flex:none;font-size:var(--f4);color:var(--mute);border:1px solid var(--line);border-radius:6px;padding:0 7px;height:fit-content;margin-top:2px;white-space:nowrap}
.imp-high{color:var(--bad)}.imp-medium{color:var(--warn)}
.nb{font-size:var(--f4);font-weight:var(--w);padding:1px 8px;border-radius:99px;background:var(--hl);color:var(--ink);white-space:nowrap}
details{margin-top:6px}summary{cursor:pointer;color:var(--mute);font-weight:var(--w);padding:6px 0}
.dots{margin:0;padding-left:20px}.dots li{margin:3px 0}.dots.no{color:var(--mute)}
.rows{list-style:none;padding:0;margin:0;border-top:1px solid var(--line)}.rows li{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 16px;padding:10px 0;border-bottom:1px solid var(--line)}
.rows li.new{padding-inline:10px;margin-inline:-10px;border-radius:8px}.rows b em{color:var(--acc)}.rows .prov{flex-basis:100%}.acc{color:var(--acc);font-weight:var(--w)}
.scope{list-style:none;padding:0;margin:0;border-top:1px solid var(--line)}.scope li{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.scope p{margin:0}
.ic{flex:none;width:20px;height:24px;display:grid;place-items:center;color:var(--mute)}.ic svg{width:16px;height:16px}
.sc-done .ic{color:var(--ok)}.sc-done p{color:var(--mute)}.sc-in-progress .ic{color:var(--ink)}.sc-in-progress p{font-weight:var(--w)}
.gloss{display:grid;gap:10px;margin:0}.gloss div{background:var(--soft);border-radius:8px;padding:10px 12px}.gloss dd{margin:0;color:var(--mute)}
.wait h2{color:var(--warn)}.fact p:first-child{font-weight:var(--w)}
.nav{list-style:none;padding:0;margin:0;border-top:1px solid var(--line)}.nav li{border-bottom:1px solid var(--line)}
.nav a{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;padding:12px 10px;margin:0 -10px;border-radius:8px;text-decoration:none;color:var(--ink)}
.nav a:hover{background:var(--soft)}.nav b{color:var(--acc)}.nav a>span:not(.fs):not(.nb){flex-basis:100%;color:var(--ink)}.nav small{flex-basis:100%}
.seg{display:inline-flex;gap:4px;padding:4px;border-radius:10px;background:var(--soft);margin-bottom:18px;flex-wrap:wrap}
.seg button{font:inherit;font-weight:var(--w);border:1px solid transparent;border-radius:7px;padding:7px 14px;min-height:40px;background:none;color:var(--mute);cursor:pointer}
.seg button[aria-pressed=true]{background:var(--bg);color:var(--ink);border-color:var(--line)}
button:focus-visible,a:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.list.big .item{padding:14px 12px;border-bottom:1px solid var(--line);border-radius:0;margin:0}.list.big .item.new{border-radius:8px}.item.done .qt{color:var(--mute)}
.card{display:block;border:1px solid var(--line);border-radius:12px;padding:16px 20px;margin-bottom:14px}.card.new{background:none;border-color:color-mix(in srgb,var(--warn) 55%,var(--line))}
.ch{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-bottom:4px}.ch h3{margin:0}.comment{margin-top:8px}
.dec.old{opacity:.65}.dec.old .dt{text-decoration:line-through}.dt{font-weight:var(--w)}
.fs{font-size:var(--f4);font-weight:var(--w);padding:1px 8px;border-radius:99px;background:var(--soft);color:var(--mute);white-space:nowrap}
.fs-approved,.fs-released{color:var(--ok)}.fs-designing,.fs-in-dev{color:var(--ink)}
.how{margin:0;padding-left:22px}.how li{margin:4px 0}
.hist{list-style:none;padding:0;margin:0;display:grid;gap:6px}.hist li{padding:10px 12px;border-radius:8px;background:var(--soft)}.hist li.new{background:var(--hl)}.hist p{margin:0}
.page.new,.nav li.new{background:none}.page{border-top:1px solid var(--line);padding-top:24px;margin-top:24px}.back{display:inline-block;font-weight:var(--w);text-decoration:none;margin-bottom:14px}
.ph2{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-bottom:8px}.ph2 h2{margin:0;font-size:var(--f1);line-height:1.15}
.card.latest{border-color:var(--ink)}.card.plan{border-style:dashed}
.note{font-size:var(--f4);color:var(--mute);margin-top:32px}.empty{color:var(--mute)}
.dlay{position:relative}.cats ul{list-style:none;margin:0 0 20px;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.cats a{display:flex;justify-content:space-between;gap:8px;padding:8px 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;color:var(--ink)}.cats a em{color:var(--mute);margin-left:4px}
.cats a.wait{color:var(--warn)}.cats a.on{background:var(--soft);border-color:var(--ink)}
@media(min-width:760px){.dlay{display:grid;grid-template-columns:200px minmax(0,1fr);gap:32px}.cats ul{position:sticky;top:130px;display:block;border-left:1px solid var(--line)}
 .cats a{border:0;border-radius:0;padding:5px 12px;margin-left:-1px;border-left:2px solid transparent;color:var(--mute)}.cats a:hover{color:var(--ink)}.cats a.on{background:none;color:var(--ink);border-left-color:var(--ink)}.cats a.wait{color:var(--warn)}}
@media(min-width:1300px){.dlay{display:block}.cats{position:absolute;top:0;bottom:0;right:calc(100% + 40px);width:230px}}
.panel>.plan{margin-bottom:32px}[id]{scroll-margin-top:130px}.flash{outline:2px solid var(--acc);outline-offset:3px}
.js .panel[hidden],.js .page[hidden],.js .pmain[hidden]{display:none}.js .page{border:0;margin:0;padding:0}
.searching .panel,.searching .page,.searching .pmain{display:block!important}.searching .panel>h1.ph{display:block;font-size:var(--f2);margin:24px 0 12px}.searching .page{border-top:1px solid var(--line)!important;padding-top:16px!important;margin-top:16px!important}
.searching .s:not(.hit),.searching .nohit{display:none!important}.searching .seg,.searching .back,.searching .cats{display:none}.searching .dlay{display:block}
@media print{:root{color-scheme:light!important}nav.tabs,.seg,.back,.cats{display:none}.dlay{display:block}.panel,.page,.pmain,[data-f]{display:block!important}.panel>h1.ph{display:block;font-size:var(--f1);margin-top:28px}details>*{display:block}.card{break-inside:avoid}}
`;

const script = `{
const tabs=[...document.querySelectorAll('nav.tabs a')],panels=[...document.querySelectorAll('.panel')],ids=panels.map(p=>p.id),pages=[...document.querySelectorAll('.page')],pmain=document.querySelector('.pmain');
document.documentElement.classList.add('js');history.scrollRestoration='manual';
const show=id=>{panels.forEach(p=>p.hidden=p.id!==id);tabs.forEach(t=>t.hash==='#'+id?t.setAttribute('aria-current','page'):t.removeAttribute('aria-current'))};
const page=pg=>{pages.forEach(p=>p.hidden=p!==pg);if(pmain)pmain.hidden=!!pg};
const pick=(name,v)=>{const s=document.querySelector('.seg[data-for="'+name+'"]');if(!s)return;const b=s.querySelector('[data-v="'+v+'"]')||s.querySelector('[data-v=all]');if(b)b.click()};
const route=()=>{const h=decodeURIComponent(location.hash.slice(1))||'${esc(start)}';
 if(ids.includes(h)){show(h);page(null);scrollTo(0,0);requestAnimationFrame(()=>scrollTo(0,0));return}
 const el=document.getElementById(h);if(!el){show('overview');page(null);return}
 const pn=el.closest('.panel');if(pn)show(pn.id);const pg=el.closest('.page');page(pg);
 for(let n=el;n&&n!==pn;n=n.parentElement)if(n.dataset&&n.dataset.f&&n.hidden){const l=n.parentElement.closest('[data-list]');if(l)pick(l.dataset.list,n.dataset.f)}
 const det=el.closest('details');if(det)det.open=true;
 requestAnimationFrame(()=>{if(el===pg){scrollTo(0,0);return}el.scrollIntoView({block:'start'});if(el.matches('.sec'))return;el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600)})};
document.querySelectorAll('.seg').forEach(s=>{const list=document.querySelector('[data-list="'+s.dataset.for+'"]');
 const apply=v=>{s.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));list.querySelectorAll(':scope>[data-f]').forEach(c=>c.hidden=v!=='all'&&c.dataset.f!==v)};
 s.addEventListener('click',e=>{const b=e.target.closest('button');if(b)apply(b.dataset.v)});apply(s.querySelector('button').dataset.v)});
const q=document.getElementById('q'),none=document.getElementById('none');const nothingTxt=none.textContent,f1=${JSON.stringify(L.found(1).replace('1', '#'))},fn=${JSON.stringify(L.found(2).replace('2', '#'))},found=n=>(n===1?f1:fn).replace('#',n);
q.addEventListener('input',()=>{const v=q.value.trim().toLowerCase();document.body.classList.toggle('searching',!!v);let n=0;
 document.querySelectorAll('.s').forEach(el=>{const hit=!!v&&el.textContent.toLowerCase().includes(v);el.classList.toggle('hit',hit);if(hit)n++});
 document.querySelectorAll('.panel .sec,.panel,.page,.pmain').forEach(s=>s.classList.toggle('nohit',!!v&&!s.querySelector('.hit')&&!s.classList.contains('hit')));
 if(v)document.querySelectorAll('[data-f]').forEach(c=>c.hidden=false);else{document.querySelectorAll('.seg [aria-pressed=true]').forEach(b=>b.click());route()}
 none.hidden=!v;none.textContent=n?found(n):nothingTxt});
addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==q&&!e.metaKey&&!e.ctrlKey){e.preventDefault();q.focus()}else if(e.key==='Escape'&&document.activeElement===q&&q.value){q.value='';q.dispatchEvent(new Event('input'))}});
const cl=[...document.querySelectorAll('.cats a')];if(cl.length&&'IntersectionObserver' in window){const vis=new Map();
 const io=new IntersectionObserver(es=>{es.forEach(e=>vis.set(e.target.id,e.isIntersecting));const on=cl.find(a=>vis.get(a.hash.slice(1)));if(on)cl.forEach(a=>a.classList.toggle('on',a===on))},{rootMargin:'-140px 0px -55% 0px'});
 cl.forEach(a=>{const t=document.getElementById(a.hash.slice(1));if(t)io.observe(t)})}
const tb=document.getElementById('theme'),mq=matchMedia('(prefers-color-scheme: dark)');
const cur=()=>document.documentElement.dataset.theme||(mq.matches?'dark':'light');
const paint=()=>{const next=cur()==='dark'?'light':'dark';tb.querySelector('.tt').textContent=tb.dataset[next];tb.setAttribute('aria-label',tb.dataset[next]);tb.setAttribute('aria-pressed',cur()==='dark')};
tb.addEventListener('click',()=>{const t=cur()==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('passport-theme',t)}catch(e){}paint()});
mq.addEventListener('change',paint);paint();
addEventListener('hashchange',route);route();addEventListener('load',()=>setTimeout(()=>{if(ids.includes(location.hash.slice(1)))scrollTo(0,0)},0));
}`;

const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(P.name || 'Project passport')}</title>
<meta name="claude:search" content="${esc(`Project passport for ${P.name || 'a project'}: a one-column project document with an overview and scope, a project description with a page per user role and per feature, documents with notes, and a history of calls, research, decisions and questions. Every change shows its source, date and who decided.`)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style>
<script>{let t='${esc(meta.theme || '')}';try{t=localStorage.getItem('passport-theme')||t}catch(e){}if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}</script></head><body>
<header class="top-h pad"><div class="wrap"><h1>${esc(P.name)}</h1><p class="sub">${esc(P.client)} · ${L.updated} ${esc(fmt(meta.updated, true))}${last ? ` ${L.after} <a href="#${esc(last.ev)}">${esc(last.title)}</a>` : ''}${meta.version ? ` · v${esc(meta.version)}` : ''}</p></div></header>
<nav class="tabs pad" aria-label="Sections"><div class="wrap"><div class="tl">${tabs.map(([id, t, n]) => `<a href="#${id}">${t}${n ? `<em>${n}</em>` : ''}</a>`).join('')}</div>
<div class="search"><input id="q" type="search" placeholder="${L.search}" aria-label="${L.search}"><button type="button" class="theme" id="theme" data-dark="${L.toDark}" data-light="${L.toLight}"><svg class="ti" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg><span class="tt"></span></button></div></div></nav>
<main class="pad"><div class="wrap"><p id="none" class="empty" hidden>${L.nothing}</p>
${tabs.map(([id, t, , body]) => `<div class="panel" id="${id}"><h1 class="ph">${t}</h1>${body}</div>`).join('\n')}
${meta.illustrative ? `<p class="note">${esc(meta.illustrative)}</p>` : ''}</div></main>
<script>${script}</script></body></html>`;

// Encrypted page: AES-256-GCM with a key from PBKDF2-SHA256 (600k rounds). Nothing readable is left in
// the file, not even the title; the browser decrypts with the Web Crypto API and then writes the page.
function lockPage(page) {
  const crypto = require('crypto');
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), rounds = 600000;
  const key = crypto.pbkdf2Sync(password, salt, rounds, 32, 'sha256');
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(page, 'utf8'), c.final(), c.getAuthTag()]);
  const b = x => x.toString('base64');
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${L.locked}</title>
<meta name="claude:search" content="A password-protected project passport. A short form asks for the password; the passport opens after it is entered. Nothing about the project is readable before that."><meta name="robots" content="noindex">
<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:light-dark(#f3f3f1,#1b1e21);color:light-dark(#101418,#eef0f2);font:16px/1.5 Manrope,"Segoe UI",system-ui,sans-serif}
form{width:min(360px,90vw);display:grid;gap:12px}h1{font-size:20px;font-weight:600;margin:0 0 4px}input,button{font:inherit;padding:11px 14px;border-radius:10px;border:1px solid light-dark(#d5d5d0,#3a3f44)}
input{background:light-dark(#fff,#121416);color:inherit}button{background:light-dark(#101418,#eef0f2);color:light-dark(#fff,#101418);font-weight:600;cursor:pointer;border:0}p{margin:0;min-height:1.5em;color:light-dark(#b3261e,#ff7a70);font-size:14px}</style></head>
<body><form id="f"><h1>${L.locked}</h1><input id="p" type="password" autocomplete="current-password" placeholder="${L.pass}" aria-label="${L.pass}" autofocus required><button>${L.open}</button><p id="e" role="alert"></p></form>
<script>{const S='${b(salt)}',I='${b(iv)}',D='${b(data)}',R=${rounds},u=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const open=async pw=>{const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:u(S),iterations:R,hash:'SHA-256'},await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['decrypt']);
 const h=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u(I)},k,u(D)));try{sessionStorage.setItem('passport-pw',pw)}catch(e){}document.open();document.write(h);document.close()};
const f=document.getElementById('f'),e=document.getElementById('e');
f.addEventListener('submit',ev=>{ev.preventDefault();e.textContent='';open(document.getElementById('p').value).catch(()=>{e.textContent='${L.wrong}'})});
let s='';try{s=sessionStorage.getItem('passport-pw')||''}catch(e){}if(s)open(s).catch(()=>{})}</script></body></html>`;
}

const out = String(args.out);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, password ? lockPage(html) : html);
console.log(`saved ${out} (${events.length} sources, ${roles.length} roles, ${feats.length} features, ${docs.length} documents, ${openQ.length} open questions)`);

if (args.preview) {
  (async () => {
    const { chromium } = require('playwright');
    const b = await chromium.launch();
    const p = await b.newPage({ viewport: { width: Number(args.width || 1100), height: 900 } });
    await p.goto('file://' + path.resolve(out) + (args.tab ? '#' + args.tab : ''));
    if (password) { await p.fill('#p', password); await p.click('button'); await p.waitForSelector('nav.tabs'); }
    await p.waitForTimeout(300);
    await p.screenshot({ path: args.preview, fullPage: true });
    await b.close();
    console.log(`preview ${args.preview}`);
  })().catch(e => { console.error(e.message || e); process.exit(1); });
}
