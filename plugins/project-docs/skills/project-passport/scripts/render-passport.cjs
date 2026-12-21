#!/usr/bin/env node
// Render a project passport (JSON, see examples/medvisit.json) to one self-contained HTML page.
//   node render-passport.cjs --input passport.json --out passport.html [--layout dashboard|document|timeline] [--preview passport.png]
// Layouts read the same data:
//   dashboard  status, what changed since the last call, open work, then the reference parts
//   document   a long read in fixed order, for sending and printing
//   timeline   the calls as a feed with what each one changed, the current state beside it
// Items whose `source` is the latest call are highlighted as new. Playwright is needed only for --preview.
const fs = require('fs');
const path = require('path');

const args = {}; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; args[k] = v; }
if (!args.input || !args.out) { console.error('usage: render-passport.cjs --input passport.json --out passport.html [--layout dashboard|document|timeline] [--preview out.png]'); process.exit(1); }

const D = JSON.parse(fs.readFileSync(args.input, 'utf8'));
const layout = args.layout || 'dashboard';
if (!['dashboard', 'document', 'timeline'].includes(layout)) { console.error(`unknown layout "${layout}"`); process.exit(1); }
const meta = D.meta || {}, P = D.project || {};
const lang = meta.lang === 'uk' ? 'uk' : 'en';

const L = {
  en: { updated: 'Updated', after: 'after', version: 'v', phase: 'Phase', health: 'Health', deadline: 'Deadline', next: 'Next milestone', daysLeft: n => n >= 0 ? `${n} days left` : `${-n} days overdue`,
    'on-track': 'On track', 'at-risk': 'At risk', 'off-track': 'Off track', since: 'Since the last call', goals: 'Goals and success metrics', problem: 'Problem', business: 'Business goals', metric: 'Metric', baseline: 'Now', target: 'Target', users: 'Who it is for',
    scope: 'Scope', in: 'In scope', out: 'Out of scope', deliverables: 'Deliverables', constraints: 'Constraints', decisions: 'Decisions', questions: 'Open questions', answered: 'Answered', actions: 'Action items', us: 'Us', client: 'Client', done: 'Done',
    risks: 'Risks', mitigation: 'Plan', team: 'Team', decides: 'approves', links: 'Links', glossary: 'Glossary', calls: 'Calls', timeline: 'Timeline', superseded: 'Superseded', replaces: 'replaces', why: 'Why', by: 'by', owner: 'Owner', due: 'Due',
    summary: 'Summary', status: 'Status', history: 'Change history', current: 'Current state', openCount: 'open', call: 'Call', participants: 'With', contents: 'Contents', impact: { high: 'High', medium: 'Medium', low: 'Low' },
    kind: { added: 'New', changed: 'Changed', closed: 'Closed', removed: 'Removed' }, dstatus: { done: 'Done', 'in-progress': 'In progress', planned: 'Planned' } },
  uk: { updated: 'Оновлено', after: 'після', version: 'v', phase: 'Етап', health: 'Стан', deadline: 'Дедлайн', next: 'Наступна віха', daysLeft: n => n >= 0 ? `ще ${n} дн.` : `прострочено на ${-n} дн.`,
    'on-track': 'За планом', 'at-risk': 'Є ризик', 'off-track': 'Відставання', since: 'З останнього дзвінка', goals: 'Цілі та метрики успіху', problem: 'Проблема', business: 'Бізнес-цілі', metric: 'Метрика', baseline: 'Зараз', target: 'Ціль', users: 'Для кого',
    scope: 'Обсяг робіт', in: 'Входить', out: 'Не входить', deliverables: 'Результати', constraints: 'Обмеження', decisions: 'Рішення', questions: 'Відкриті питання', answered: 'Закриті', actions: 'Задачі', us: 'Ми', client: 'Клієнт', done: 'Виконано',
    risks: 'Ризики', mitigation: 'План', team: 'Команда', decides: 'затверджує', links: 'Посилання', glossary: 'Глосарій', calls: 'Дзвінки', timeline: 'Таймлайн', superseded: 'Скасовано', replaces: 'замість', why: 'Чому', by: '', owner: 'Хто', due: 'До',
    summary: 'Коротко', status: 'Статус', history: 'Історія змін', current: 'Поточний стан', openCount: 'відкр.', call: 'Дзвінок', participants: 'Учасники', contents: 'Зміст', impact: { high: 'Високий', medium: 'Середній', low: 'Низький' },
    kind: { added: 'Нове', changed: 'Змінено', closed: 'Закрито', removed: 'Прибрано' }, dstatus: { done: 'Готово', 'in-progress': 'В роботі', planned: 'Заплановано' } },
}[lang];

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arr = v => (Array.isArray(v) ? v : v ? [v] : []);
const day = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); };
const fmt = (s, year) => s ? day(s).toLocaleDateString(lang === 'uk' ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }) : '';
const calls = arr(D.calls).slice().sort((x, y) => (x.date > y.date ? 1 : -1));
const callById = Object.fromEntries(calls.map(c => [c.id, c]));
const last = callById[meta.updatedAfter] || calls[calls.length - 1];
const isNew = it => last && it && it.source === last.id;
const src = id => id && callById[id] ? `<a class="src" href="#${esc(id)}">${esc(fmt(callById[id].date))}</a>` : '';
const nw = it => (isNew(it) ? ' new' : '');
const today = meta.updated ? day(meta.updated) : new Date();
const daysTo = s => Math.round((day(s) - today) / 864e5);
const ms = arr(D.milestones);
const nextMs = ms.find(m => m.id === P.nextMilestone) || ms.find(m => m.status !== 'done');
const G = D.goals || {}, S = D.scope || {};
const openQ = arr(D.questions).filter(q => q.status !== 'answered'), doneQ = arr(D.questions).filter(q => q.status === 'answered');
const openA = arr(D.actions).filter(x => x.status !== 'done'), doneA = arr(D.actions).filter(x => x.status === 'done');
const liveD = arr(D.decisions).filter(d => d.status !== 'superseded'), oldD = arr(D.decisions).filter(d => d.status === 'superseded');

// ---------- shared blocks ----------
const health = () => `<span class="pill ${esc(P.health)}">${esc(L[P.health] || P.health)}</span>`;
const updatedLine = () => `${L.updated} ${esc(fmt(meta.updated, true))}${last ? ` ${L.after} <a href="#${esc(last.id)}">${esc(last.title)}</a>` : ''}${meta.version ? ` · ${L.version}${esc(meta.version)}` : ''}`;
const sample = () => meta.illustrative ? `<p class="note">${esc(meta.illustrative)}</p>` : '';

const statusRow = () => `<div class="stats">
  <div><span>${L.phase}</span><b>${esc(P.phase)}</b></div>
  <div><span>${L.health}</span><b>${health()}</b></div>
  ${P.deadline ? `<div><span>${L.deadline}</span><b>${esc(fmt(P.deadline, true))}</b><small>${L.daysLeft(daysTo(P.deadline))}</small></div>` : ''}
  ${nextMs ? `<div><span>${L.next}</span><b>${esc(nextMs.name)}</b><small>${esc(fmt(nextMs.date, true))} · ${L.daysLeft(daysTo(nextMs.date))}</small></div>` : ''}
</div>${P.healthNote ? `<p class="hnote ${esc(P.health)}">${esc(P.healthNote)}</p>` : ''}`;

const steps = () => `<ol class="steps">${ms.map(m => `<li class="${esc(m.status)}"><i></i><b>${esc(m.name)}</b><small>${esc(fmt(m.date))}</small></li>`).join('')}</ol>`;

const changeList = c => `<ul class="changes">${arr(c.changes).map(x => `<li><span class="k ${esc(x.kind)}">${esc(L.kind[x.kind] || x.kind)}</span><span>${esc(x.text)}${x.ref ? ` <a class="ref" href="#${esc(x.ref)}">${esc(x.ref)}</a>` : ''}</span></li>`).join('')}</ul>`;

const sinceLast = () => last ? `<section class="since" id="since"><div class="since-h"><h2>${L.since}</h2><span>${esc(last.title)} · ${esc(fmt(last.date, true))}</span></div><p>${esc(last.summary)}</p>${changeList(last)}</section>` : '';

const action = x => `<li class="item${nw(x)}" id="${esc(x.id)}"><span class="box${x.status === 'done' ? ' on' : ''}"></span><div><p>${esc(x.text)}</p><small>${esc(x.owner)}${x.due ? ` · ${L.due} ${esc(fmt(x.due))}` : ''} ${src(x.source)}</small></div></li>`;
const actionsBlock = () => {
  const by = side => openA.filter(x => x.side === side);
  return `${['us', 'client'].map(s => by(s).length ? `<h4>${L[s]}</h4><ul class="list">${by(s).map(action).join('')}</ul>` : '').join('')}
  ${doneA.length ? `<details><summary>${L.done} · ${doneA.length}</summary><ul class="list">${doneA.map(action).join('')}</ul></details>` : ''}`;
};
const question = q => `<li class="item${nw(q)}${q.answeredIn && last && q.answeredIn === last.id ? ' new' : ''}" id="${esc(q.id)}"><span class="qid">${esc(q.id)}</span><div><p>${esc(q.text)}</p>${q.answer ? `<p class="ans">${esc(q.answer)}</p>` : ''}<small>${esc(q.owner || '')}${q.due ? ` · ${L.due} ${esc(fmt(q.due))}` : ''} ${src(q.answeredIn || q.source)}</small></div></li>`;
const questionsBlock = () => `<ul class="list">${openQ.map(question).join('')}</ul>${doneQ.length ? `<details><summary>${L.answered} · ${doneQ.length}</summary><ul class="list">${doneQ.map(question).join('')}</ul></details>` : ''}`;
const decision = d => `<li class="item dec${nw(d)}${d.status === 'superseded' ? ' old' : ''}" id="${esc(d.id)}"><span class="qid">${esc(d.id)}</span><div><p>${esc(d.text)}${d.supersedes ? ` <span class="muted">(${L.replaces} <a href="#${esc(d.supersedes)}">${esc(d.supersedes)}</a>)</span>` : ''}</p>${d.why ? `<p class="why">${esc(d.why)}</p>` : ''}<small>${esc(d.by || '')} ${src(d.source)}</small></div></li>`;
const decisionsBlock = (n) => { const live = liveD.slice().reverse(); const shown = n ? live.slice(0, n) : live; const rest = n ? live.slice(n) : [];
  return `<ul class="list">${shown.map(decision).join('')}</ul>${rest.length || oldD.length ? `<details><summary>${rest.length ? `+${rest.length}` : ''}${rest.length && oldD.length ? ' · ' : ''}${oldD.length ? `${L.superseded} ${oldD.length}` : ''}</summary><ul class="list">${rest.concat(oldD).map(decision).join('')}</ul></details>` : ''}`; };

const goalsBlock = () => `${G.problem ? `<p class="lead">${esc(G.problem)}</p>` : ''}
  ${arr(G.metrics).length ? `<div class="metrics">${arr(G.metrics).map(m => `<div class="metric${nw(m)}"><span>${esc(m.name)}</span><div><b>${esc(m.baseline)}</b><i>→</i><b class="t">${esc(m.target)}</b></div></div>`).join('')}</div>` : ''}
  ${arr(G.business).length ? `<h4>${L.business}</h4><ul class="dots">${arr(G.business).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  ${arr(G.users).length ? `<h4>${L.users}</h4><ul class="dots">${arr(G.users).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
const scopeBlock = () => `<div class="two"><div><h4>${L.in}</h4><ul class="dots yes">${arr(S.in).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h4>${L.out}</h4><ul class="dots no">${arr(S.out).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
  ${arr(S.deliverables).length ? `<h4>${L.deliverables}</h4><ul class="deliv">${arr(S.deliverables).map(x => `<li class="${esc(x.status)}"><span>${esc(x.name)}</span><small>${esc(L.dstatus[x.status] || x.status)} · ${esc(fmt(x.due))}</small></li>`).join('')}</ul>` : ''}`;
const constraintsBlock = () => `<ul class="list">${arr(D.constraints).map(c => `<li class="item${nw(c)}"><span class="tag">${esc(c.type)}</span><div><p>${esc(c.text)}</p><small>${src(c.source)}</small></div></li>`).join('')}</ul>`;
const risksBlock = () => `<ul class="list">${arr(D.risks).map(r => `<li class="item${nw(r)}"><span class="tag imp-${esc(r.impact)}">${esc((L.impact || {})[r.impact] || r.impact)}</span><div><p>${esc(r.text)}</p>${r.mitigation ? `<p class="why">${L.mitigation}: ${esc(r.mitigation)}</p>` : ''}<small>${src(r.source)}</small></div></li>`).join('')}</ul>`;
const teamBlock = () => `<ul class="team">${arr(D.team).map(p => `<li><b>${esc(p.name)}</b><span>${esc(p.role)}${p.decides ? ` · <em>${L.decides}</em>` : ''}</span><small>${esc(L[p.side] || p.side)}${p.contact ? ` · ${esc(p.contact)}` : ''}</small></li>`).join('')}</ul>`;
const linksBlock = () => `<ul class="links">${arr(D.links).map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a><small>${esc(l.kind || '')}</small></li>`).join('')}</ul>`;
const glossaryBlock = () => `<dl class="gloss">${arr(D.glossary).map(g => `<div><dt>${esc(g.term)}</dt><dd>${esc(g.meaning)}</dd></div>`).join('')}</dl>`;
const callCard = (c, full) => `<article class="call${c === last ? ' latest' : ''}" id="${esc(c.id)}"><header><time>${esc(fmt(c.date, true))}</time><h3>${esc(c.title)}</h3></header>
  <p>${esc(c.summary)}</p>${full ? changeList(c) : ''}${arr(c.participants).length ? `<small>${L.participants}: ${arr(c.participants).map(esc).join(', ')}</small>` : ''}</article>`;

const sec = (id, title, body, extra = '') => body ? `<section id="${id}" class="sec ${extra}"><h2>${title}</h2>${body}</section>` : '';

// ---------- layouts ----------
function dashboard() {
  return `<header class="hero band"><div class="wrap">
    <p class="kicker">${esc(P.client)} · ${updatedLine()}</p>
    <h1>${esc(P.name)}</h1><p class="sum">${esc(P.summary)}</p>${statusRow()}${steps()}</div></header>
  <main class="band"><div class="wrap">
    ${sinceLast()}
    <div class="grid3">
      ${sec('actions', `${L.actions} <em>${openA.length}</em>`, actionsBlock(), 'card')}
      ${sec('questions', `${L.questions} <em>${openQ.length}</em>`, questionsBlock(), 'card')}
      ${sec('decisions', L.decisions, decisionsBlock(4), 'card')}
    </div>
    <div class="grid2">
      ${sec('goals', L.goals, goalsBlock(), 'card')}
      ${sec('scope', L.scope, scopeBlock(), 'card')}
    </div>
    <div class="grid3">
      ${sec('risks', L.risks, risksBlock(), 'card')}
      ${sec('constraints', L.constraints, constraintsBlock(), 'card')}
      ${sec('team', L.team, teamBlock() + `<h4>${L.links}</h4>` + linksBlock(), 'card')}
    </div>
    ${sec('calls', L.calls, `<div class="calls-row">${calls.slice().reverse().map(c => callCard(c, false)).join('')}</div>`)}
    ${sec('glossary', L.glossary, glossaryBlock())}
    ${sample()}
  </div></main>`;
}

function document_() {
  const parts = [
    ['summary', L.summary, `<p class="lead">${esc(P.summary)}</p>${statusRow()}`],
    ['since', L.since, last ? `<p>${esc(last.summary)}</p>${changeList(last)}` : ''],
    ['goals', L.goals, goalsBlock()],
    ['scope', L.scope, scopeBlock()],
    ['timeline', L.timeline, steps()],
    ['decisions', L.decisions, decisionsBlock()],
    ['questions', L.questions, questionsBlock()],
    ['actions', L.actions, actionsBlock()],
    ['constraints', L.constraints, constraintsBlock()],
    ['risks', L.risks, risksBlock()],
    ['team', L.team, teamBlock()],
    ['links', L.links, linksBlock()],
    ['glossary', L.glossary, glossaryBlock()],
    ['calls', L.history, calls.slice().reverse().map(c => callCard(c, true)).join('')],
  ].filter(p => p[2]);
  return `<header class="band doc-head"><div class="wrap narrow"><p class="kicker">${esc(P.client)}</p><h1>${esc(P.name)}</h1><p class="meta">${updatedLine()}</p></div></header>
  <nav class="toc band"><div class="wrap narrow scroll">${parts.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</div></nav>
  <main class="band"><div class="wrap narrow doc">${parts.map(([id, t, b]) => sec(id, t, b)).join('')}${sample()}</div></main>`;
}

function timeline() {
  const first = calls.length ? day(calls[0].date) : today, end = P.deadline ? day(P.deadline) : today;
  const span = Math.max(1, end - first), pos = s => Math.max(0, Math.min(100, (day(s) - first) / span * 100));
  const axis = `<div class="axis"><div class="track"><span class="now" style="left:${pos(meta.updated)}%"></span>
    ${calls.map(c => `<a class="dot${c === last ? ' last' : ''}" href="#${esc(c.id)}" style="left:${pos(c.date)}%" title="${esc(c.title)}"></a>`).join('')}
    ${ms.map((m, i) => `<span class="ms ${esc(m.status)}${i % 2 ? ' up' : ''}" style="left:${pos(m.date)}%"><b>${esc(m.name)}</b><small>${esc(fmt(m.date))}</small></span>`).join('')}</div></div>`;
  return `<header class="hero band"><div class="wrap"><p class="kicker">${esc(P.client)} · ${updatedLine()}</p><h1>${esc(P.name)}</h1>${statusRow()}${axis}</div></header>
  <main class="band"><div class="wrap tl">
    <div class="feed"><h2>${L.calls}</h2>${calls.slice().reverse().map(c => callCard(c, true)).join('')}
      ${sec('goals', L.goals, goalsBlock())}${sec('scope', L.scope, scopeBlock())}${sec('glossary', L.glossary, glossaryBlock())}${sample()}</div>
    <aside class="side"><h2>${L.current}</h2>
      ${sec('actions', `${L.actions} <em>${openA.length}</em>`, actionsBlock(), 'card')}
      ${sec('questions', `${L.questions} <em>${openQ.length}</em>`, questionsBlock(), 'card')}
      ${sec('decisions', L.decisions, decisionsBlock(3), 'card')}
      ${sec('risks', L.risks, risksBlock(), 'card')}
      ${sec('team', L.team, teamBlock() + `<h4>${L.links}</h4>` + linksBlock(), 'card')}
    </aside></div></main>`;
}

const css = `
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#121416);--soft:light-dark(#f3f3f1,#1b1e21);--line:light-dark(#e2e2de,#2c3034);--ink:light-dark(#101418,#eef0f2);--mute:light-dark(#5e646b,#9aa2aa);
--acc:${esc((meta.accent) || '#1f4fd8')};--hl:light-dark(#fff1a8,#4a3f0c);--ok:light-dark(#0f7a4a,#4cc58a);--warn:light-dark(#a35a00,#f0a640);--bad:light-dark(#b3261e,#ff7a70)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Manrope,"Segoe UI",system-ui,sans-serif;overflow-x:clip}
a{color:var(--acc)}h1{font-size:clamp(30px,4.4vw,48px);line-height:1.05;margin:.2em 0 .3em;font-weight:800;letter-spacing:-.01em}
h2{font-size:20px;line-height:1.2;margin:0 0 14px;font-weight:800}h2 em{font-style:normal;color:var(--mute);font-weight:600;margin-left:4px}
h3{font-size:17px;margin:0}h4{font-size:14px;margin:18px 0 6px;color:var(--mute);font-weight:700}
p{margin:0 0 8px}small{color:var(--mute);font-size:13px}.muted{color:var(--mute)}
.band{padding:clamp(24px,4vw,56px) max(5vw,16px)}.wrap{max-width:1240px;margin:0 auto}.narrow{max-width:780px}
.hero{background:var(--soft);border-bottom:1px solid var(--line)}.kicker{color:var(--mute);font-size:14px;margin:0}.sum{font-size:18px;max-width:62ch}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:24px 0 10px}
.stats>div{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:12px 14px;display:grid;gap:2px}
.stats span{font-size:13px;color:var(--mute)}.stats b{font-size:18px}
.pill{display:inline-block;font-size:14px;padding:2px 10px;border-radius:99px;font-weight:700}
.on-track{color:var(--ok)}.at-risk{color:var(--warn)}.off-track{color:var(--bad)}.pill.on-track{background:color-mix(in srgb,var(--ok) 14%,transparent)}.pill.at-risk{background:color-mix(in srgb,var(--warn) 16%,transparent)}.pill.off-track{background:color-mix(in srgb,var(--bad) 14%,transparent)}
.hnote{border-left:3px solid currentColor;padding:4px 0 4px 12px;max-width:80ch}.hnote{color:var(--ink)}.hnote.at-risk{border-color:var(--warn)}.hnote.off-track{border-color:var(--bad)}.hnote.on-track{display:none}
.steps{list-style:none;padding:0;margin:26px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:4px}
.steps li{display:grid;gap:2px;padding-top:14px;position:relative;font-size:14px}.steps li i{position:absolute;top:0;left:0;right:0;height:6px;border-radius:3px;background:var(--line)}
.steps .done i{background:var(--ink)}.steps .current i{background:linear-gradient(90deg,var(--ink) 50%,var(--line) 50%)}.steps .current b{color:var(--acc)}
.since{background:var(--hl);border-radius:16px;padding:20px 22px;margin-bottom:28px}.since-h{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline}.since-h h2{margin:0 0 6px}.since-h span{color:var(--mute);font-size:14px}
.changes{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:6px}.changes li{display:flex;gap:10px;align-items:baseline}
.k{flex:none;font-size:12px;font-weight:800;padding:1px 8px;border-radius:6px;background:var(--bg);border:1px solid var(--line);min-width:72px;text-align:center}
.k.changed{color:var(--warn)}.k.closed{color:var(--ok)}.k.added{color:var(--acc)}
.ref{font-size:13px;font-weight:700;text-decoration:none}
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;margin-bottom:20px}.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:20px;margin-bottom:20px}
@media(max-width:440px){.grid2,.grid3{grid-template-columns:minmax(0,1fr)}}
.card{border:1px solid var(--line);border-radius:16px;padding:20px}
.sec{margin-bottom:28px}.card.sec{margin-bottom:0}
.list{list-style:none;padding:0;margin:0;display:grid;gap:4px}
.item{display:flex;gap:10px;padding:8px;margin:0 -8px;border-radius:10px}.item p{margin:0}.item small{display:block;margin-top:2px}
.item.new{background:var(--hl)}.item.old p{text-decoration:line-through;color:var(--mute)}
.box{flex:none;width:16px;height:16px;border:2px solid var(--mute);border-radius:4px;margin-top:4px}.box.on{background:var(--ok);border-color:var(--ok)}
.qid{flex:none;font-size:12px;font-weight:800;color:var(--mute);width:38px;padding-top:3px}
.ans{color:var(--ok)}.why{color:var(--mute);font-size:14px}
.src{font-size:12px;font-weight:700;text-decoration:none;border:1px solid var(--line);border-radius:6px;padding:0 6px;margin-left:4px;white-space:nowrap}
.tag{flex:none;font-size:12px;font-weight:700;color:var(--mute);border:1px solid var(--line);border-radius:6px;padding:1px 7px;height:fit-content;margin-top:2px}
.imp-high{color:var(--bad)}.imp-medium{color:var(--warn)}
details{margin-top:8px}summary{cursor:pointer;color:var(--mute);font-size:14px;font-weight:700;padding:6px 0}
.lead{font-size:17px}.dots{margin:0;padding-left:18px}.dots li{margin:2px 0}.dots.no{color:var(--mute)}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 20px}.two h4{margin-top:0}
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0}
.metric{background:var(--soft);border-radius:12px;padding:12px}.metric.new{background:var(--hl)}.metric span{font-size:13px;color:var(--mute);display:block;min-height:2.6em}
.metric div{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.metric b{font-size:22px}.metric .t{color:var(--acc)}.metric i{color:var(--mute);font-style:normal}
.deliv{list-style:none;padding:0;margin:0;display:grid;gap:6px}.deliv li{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-radius:10px;background:var(--soft)}
.deliv .done span{color:var(--mute);text-decoration:line-through}.deliv .in-progress{outline:2px solid var(--acc)}
.team,.links{list-style:none;padding:0;margin:0;display:grid;gap:8px}.team li{display:grid}.team em{font-style:normal;color:var(--acc);font-weight:700}.links li{display:flex;justify-content:space-between;gap:10px}
.gloss{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin:0}.gloss div{background:var(--soft);border-radius:12px;padding:12px}.gloss dt{font-weight:800}.gloss dd{margin:0;color:var(--mute)}
.calls-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.call{border:1px solid var(--line);border-radius:14px;padding:16px;margin-bottom:12px;scroll-margin-top:80px}.call header{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-bottom:6px}
.call time{font-size:13px;color:var(--mute);font-weight:700}.call.latest{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}.calls-row .call{margin:0}
.item,.sec,.call{scroll-margin-top:80px}:target{outline:2px solid var(--acc);outline-offset:2px}
.note{font-size:13px;color:var(--mute);margin-top:24px}
/* document */
.doc-head{border-bottom:1px solid var(--line)}.meta{color:var(--mute);font-size:14px}
.toc{padding-block:10px;border-bottom:1px solid var(--line);background:var(--bg)}@media(min-width:900px){.toc{position:sticky;top:0;z-index:2}}
.toc .scroll{display:flex;gap:18px;white-space:nowrap;overflow-x:auto}.toc a{flex:none;font-size:14px;font-weight:700;text-decoration:none;color:var(--ink)}
.doc .sec{padding-bottom:28px;border-bottom:1px solid var(--line)}.doc .stats{margin-top:12px}
/* timeline */
.axis{margin:28px 0 8px;padding:64px 8px 54px}.track{position:relative;height:6px;background:var(--line);border-radius:3px}
.track .dot{position:absolute;top:-5px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:var(--ink);border:3px solid var(--soft)}.track .dot.last{background:var(--acc)}
.track .now{position:absolute;top:-10px;bottom:-10px;width:2px;background:var(--acc)}
.track .ms{position:absolute;top:14px;transform:translateX(-50%);font-size:12px;display:grid;text-align:center;width:max-content;max-width:110px}.track .ms b{font-weight:700}
.track .ms.up{top:auto;bottom:14px}.track .ms.done{color:var(--mute)}
.tl{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:32px;align-items:start}
@media(max-width:900px){.tl{grid-template-columns:minmax(0,1fr)}.axis .ms{display:none}}
@media(min-width:901px){.side{position:sticky;top:16px;max-height:calc(100vh - 32px);overflow:auto}}
.side .card{margin-bottom:14px}.feed .call{padding:18px 20px}
@media print{.toc{display:none}.band{padding:16px 0}details{display:block}details>*{display:block}.card,.call{break-inside:avoid}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
`;

const body = layout === 'document' ? document_() : layout === 'timeline' ? timeline() : dashboard();
const title = `${P.name || 'Project passport'}`;
const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="claude:search" content="${esc(`Project passport for ${P.name || 'a project'}: status, goals, scope, decisions, open questions, action items and a log of client calls with what each call changed. ${layout} layout.`)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style></head><body class="${layout}">${body}</body></html>`;

const out = String(args.out);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, html);
console.log(`saved ${out} (${layout}, ${calls.length} calls, ${openA.length} open actions, ${openQ.length} open questions)`);

if (args.preview) {
  (async () => {
    const { chromium } = require('playwright');
    const b = await chromium.launch();
    const p = await b.newPage({ viewport: { width: Number(args.width || 1280), height: 900 } });
    await p.goto('file://' + path.resolve(out));
    await p.screenshot({ path: args.preview, fullPage: true });
    await b.close();
    console.log(`preview ${args.preview}`);
  })().catch(e => { console.error(e.message || e); process.exit(1); });
}
