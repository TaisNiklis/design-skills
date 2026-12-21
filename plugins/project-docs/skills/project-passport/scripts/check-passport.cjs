#!/usr/bin/env node
// Check a project passport (JSON) before rendering: broken links between items, missing
// provenance, duplicate ids, dates in the wrong format.
//   node check-passport.cjs passport.json
// Exit code 1 if there are errors; warnings alone exit 0.
const fs = require('fs');

const file = process.argv[2];
if (!file) { console.error('usage: check-passport.cjs passport.json'); process.exit(2); }
let D;
try { D = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error(`not valid JSON: ${e.message}`); process.exit(1); }

const arr = x => (Array.isArray(x) ? x : []);
const errors = [], warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

const P = D.project || {}, PR = D.product || {}, meta = D.meta || {};
const roles = arr(PR.roles), feats = arr(PR.features), sources = arr(D.sources).concat(arr(D.calls)), docs = arr(D.docs);
const Q = arr(D.questions), DEC = arr(D.decisions), A = arr(D.actions), MS = arr(D.milestones);

// ids
const ids = new Map();
const add = (list, kind) => list.forEach((x, i) => {
  if (!x.id) return err(`${kind}[${i}]`, 'no id');
  if (ids.has(x.id)) err(x.id, `duplicate id (also a ${ids.get(x.id)})`);
  ids.set(x.id, kind);
});
add(roles, 'role'); add(feats, 'feature'); add(sources, 'source'); add(docs, 'document');
add(Q, 'question'); add(DEC, 'decision'); add(A, 'action'); add(MS, 'milestone');
const isSource = id => ids.get(id) === 'source' || ids.get(id) === 'document';
const kindOf = id => ids.get(id);

// dates
const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const date = (where, v, required) => { if (!v) { if (required) err(where, 'no date'); return; } if (!dateRe.test(v)) err(where, `date "${v}" is not YYYY-MM-DD`); };

// provenance: where, when, who
const prov = (where, it, needBy = true) => {
  if (!it.source) warn(where, 'no source (where it came from)');
  else if (!isSource(it.source)) err(where, `source "${it.source}" is not in sources[] or docs[]`);
  if (needBy && !it.by) warn(where, 'no "by" (who said or decided it)');
};
const history = (owner, list) => arr(list).forEach((h, i) => { const w = `${owner}.history[${i}]`; date(w, h.date, true); prov(w, h); if (!h.text) err(w, 'no text'); });

// meta and project
date('meta.updated', meta.updated, true);
if (meta.lang && !['en', 'uk'].includes(meta.lang)) warn('meta.lang', `"${meta.lang}" has no labels; English is used`);
if (meta.updatedAfter && !isSource(meta.updatedAfter)) err('meta.updatedAfter', `"${meta.updatedAfter}" is not a source or document`);
for (const k of ['name', 'summary', 'phase', 'health']) if (!P[k]) warn(`project.${k}`, 'empty');
if (P.health && !['on-track', 'at-risk', 'off-track'].includes(P.health)) err('project.health', 'use on-track, at-risk or off-track');
date('project.start', P.start); date('project.deadline', P.deadline);
if (P.nextMilestone && kindOf(P.nextMilestone) !== 'milestone') err('project.nextMilestone', `"${P.nextMilestone}" is not a milestone id`);
if (P.nextCall) date('project.nextCall', P.nextCall.date, true);
if (P.stageSource && !isSource(P.stageSource)) err('project.stageSource', `"${P.stageSource}" is not a source`);
MS.forEach(m => date(m.id, m.date, true));

// overview lists
const S = D.scope || {};
arr(S.in).forEach((x, i) => { const w = `scope.in[${i}]`; prov(w, x, false);
  if (x.status && !['done', 'in-progress', 'planned'].includes(x.status)) err(w, 'status: done, in-progress or planned');
  arr(x.refs).forEach(r => kindOf(r) || err(w, `ref "${r}" not found`)); });
arr(S.out).forEach((x, i) => prov(`scope.out[${i}]`, x));
arr(D.risks).forEach((x, i) => prov(`risks[${i}]`, x));
arr(D.constraints).forEach((x, i) => prov(`constraints[${i}]`, x));
arr(D.assumptions).forEach((x, i) => prov(`assumptions[${i}]`, x));
arr(D.team).forEach((p, i) => { if (!p.name || !p.role) err(`team[${i}]`, 'needs name and role'); });

// product
if (PR.brief && PR.brief.source && !isSource(PR.brief.source)) err('product.brief.source', `"${PR.brief.source}" not found`);
arr(PR.brief && PR.brief.metrics).forEach((m, i) => prov(`product.brief.metrics[${i}]`, m));
arr(PR.facts).forEach((f, i) => prov(`product.facts[${i}]`, f));
roles.forEach(r => { prov(r.id, r); history(r.id, r.history); });
const fstat = ['idea', 'planned', 'designing', 'approved', 'in-dev', 'released'];
feats.forEach(f => {
  if (f.status && !fstat.includes(f.status)) err(f.id, `status: ${fstat.join(', ')}`);
  arr(f.roles).forEach(r => kindOf(r) === 'role' || err(f.id, `role "${r}" not found`));
  arr(f.refs).forEach(r => kindOf(r) || err(f.id, `ref "${r}" not found`));
  arr(f.notes).forEach((n, i) => prov(`${f.id}.notes[${i}]`, n));
  history(f.id, f.history);
  if (!arr(f.history).length) warn(f.id, 'no history: add where the feature first came up');
});

// questions, decisions, actions
Q.forEach(q => {
  prov(q.id, q, false);
  if (!q.about) warn(q.id, 'no "about": project, a role id or a feature id');
  else if (q.about !== 'project' && !['role', 'feature'].includes(kindOf(q.about))) err(q.id, `about "${q.about}" is not a role or feature`);
  if (q.status === 'answered') {
    if (!q.answer) err(q.id, 'answered but no answer');
    if (!q.answeredIn) warn(q.id, 'answered but no answeredIn (where it was answered)');
    else if (!isSource(q.answeredIn)) err(q.id, `answeredIn "${q.answeredIn}" not found`);
    if (!q.answeredBy) warn(q.id, 'answered but no answeredBy');
  } else if (q.status && q.status !== 'open') err(q.id, 'status: open or answered');
  date(q.id, q.due);
});
DEC.forEach(d => {
  prov(d.id, d); date(d.id, d.date, true);
  if (d.supersedes && kindOf(d.supersedes) !== 'decision') err(d.id, `supersedes "${d.supersedes}": no such decision`);
});
A.forEach(x => {
  prov(x.id, x, false); date(x.id, x.due);
  if (!['us', 'client'].includes(x.side)) err(x.id, 'side: us or client');
  if (!x.owner) warn(x.id, 'no owner');
});

// sources and documents
sources.forEach(s => {
  date(s.id, s.date, true);
  if (!s.type) err(s.id, 'no type (call, research, email, chat, workshop)');
  arr(s.changes).forEach((c, i) => { if (c.ref && !kindOf(c.ref)) err(`${s.id}.changes[${i}]`, `ref "${c.ref}" not found`); });
});
docs.forEach(d => {
  if (!d.label) err(d.id, 'no label');
  if (d.status === 'requested') { if (!d.due) warn(d.id, 'requested but no due date'); date(d.id, d.due); }
  else date(d.id, d.date);
  if (!d.comment) warn(d.id, 'no comment: say what is inside');
  if (d.source && !isSource(d.source)) err(d.id, `source "${d.source}" not found`);
  arr(d.changes).forEach((c, i) => { if (c.ref && !kindOf(c.ref)) err(`${d.id}.changes[${i}]`, `ref "${c.ref}" not found`); });
});

// ids written in text that point nowhere (Q-12, D-07, doc-x…)
const idLike = /\b((?:[A-Z]{1,2}-\d+)|doc-[a-z0-9-]+|(?:call|res|email|chat|ws|ms)-\d+)\b/g;
const scan = (o, where) => {
  if (typeof o === 'string') { for (const m of o.matchAll(idLike)) if (!ids.has(m[1])) warn(where, `text mentions "${m[1]}", which is not an id here`); return; }
  if (Array.isArray(o)) return o.forEach((x, i) => scan(x, `${where}[${i}]`));
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!['id', 'url', 'figma', 'link', 'contact', 'source', 'about', 'answeredIn', 'supersedes', 'ref', 'refs', 'roles', 'nextMilestone', 'stageSource', 'updatedAfter'].includes(k)) scan(v, o.id || `${where}.${k}`);
};
scan(D, 'passport');

for (const e of errors) console.log(`error   ${e}`);
for (const w of [...new Set(warnings)]) console.log(`warning ${w}`);
console.log(`${errors.length} errors, ${new Set(warnings).size} warnings · ${roles.length} roles, ${feats.length} features, ${Q.length} questions, ${DEC.length} decisions, ${sources.length} sources, ${docs.length} documents`);
process.exit(errors.length ? 1 : 0);
