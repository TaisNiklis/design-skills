#!/usr/bin/env node
// flow.json → a script for the Figma `use_figma` tool that draws the flow on a FigJam board
// in the owner's legend.
//
//   node build-figjam.cjs --input flow.json --out flow.figjam.js [--page-name "User flow: X" | --page-id 12:3]
//
// Validates the flow first (unknown types, missing nodes, dead ends) and prints problems.
// The output file's whole content is the `code` argument of use_figma.
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : undefined; };
const input = opt('input');
if (!input) { console.error('usage: build-figjam.cjs --input flow.json --out flow.figjam.js [--page-name NAME | --page-id ID]'); process.exit(2); }
const out = opt('out') || input.replace(/\.json$/, '') + '.figjam.js';

const spec = JSON.parse(fs.readFileSync(input, 'utf8'));
const TYPES = ['entry', 'link', 'screen', 'view', 'tab', 'subtab', 'info', 'alert', 'notification', 'note'];
const DETAIL = ['info', 'alert', 'notification', 'note'];
const errors = [], warnings = [];

if (!spec.title) errors.push('title is missing');
if (!Array.isArray(spec.lanes) || !spec.lanes.length) errors.push('lanes is empty');
const N = spec.nodes || {};
const inLane = new Set();
for (const lane of spec.lanes || []) {
  if (!Array.isArray(lane.steps) || !lane.steps.length) errors.push(`lane "${lane.title || lane.id}" has no steps`);
  for (const s of lane.steps || []) {
    if (!N[s]) errors.push(`lane "${lane.title || lane.id}": node "${s}" is not defined in nodes`);
    if (inLane.has(s)) errors.push(`node "${s}" is in more than one lane`);
    inLane.add(s);
    if (N[s] && (N[s].under || N[s].beside)) errors.push(`node "${s}" is a lane step and also has under/beside`);
  }
}
for (const [id, n] of Object.entries(N)) {
  if (!TYPES.includes(n.type)) errors.push(`node "${id}": unknown type "${n.type}" (use ${TYPES.join(', ')})`);
  if (!n.text) warnings.push(`node "${id}" has no text`);
  if (/<[a-z]|\*\*|[\u{1F300}-\u{1FAFF}]/u.test(n.text || '')) warnings.push(`node "${id}": plain text only (no HTML, markdown or emoji)`);
  if (/<[A-Z][^>]*>/.test(n.text || '')) warnings.push(`node "${id}": still has a template placeholder`);
  if (n.under && n.beside) errors.push(`node "${id}": use under or beside, not both`);
  const parent = n.under || n.beside;
  if (parent && !N[parent]) errors.push(`node "${id}": parent "${parent}" does not exist`);
  if (!parent && !inLane.has(id)) errors.push(`node "${id}" is not placed: add it to a lane, or give it "under" / "beside"`);
}
// cycles in under/beside
for (const id of Object.keys(N)) {
  const seen = new Set([id]); let p = N[id].under || N[id].beside;
  while (p && N[p]) { if (seen.has(p)) { errors.push(`node "${id}": under/beside forms a loop`); break; } seen.add(p); p = N[p].under || N[p].beside; }
}
const edges = (spec.edges || []).slice();
for (const e of edges) {
  if (!N[e.from]) errors.push(`edge ${e.from} → ${e.to}: "${e.from}" does not exist`);
  if (!N[e.to]) errors.push(`edge ${e.from} → ${e.to}: "${e.to}" does not exist`);
  if (e.label && e.label.length > 40) warnings.push(`edge ${e.from} → ${e.to}: label longer than 40 characters`);
}
for (const [id, n] of Object.entries(N)) {
  const p = n.under || n.beside;
  if (p && n.link !== false && !edges.some(e => e.from === p && e.to === id)) edges.push({ from: p, to: id });
}
for (const nt of spec.notes || []) if (!N[nt.near]) errors.push(`note "${(nt.text || '').slice(0, 30)}…": node "${nt.near}" does not exist`);

// Flow checks (warnings): every step must lead somewhere, and something must lead to it.
const outgoing = new Set(edges.map(e => e.from)), incoming = new Set(edges.map(e => e.to));
for (const [id, n] of Object.entries(N)) {
  if (DETAIL.includes(n.type) || n.type === 'tab' || n.type === 'subtab') continue;
  if (n.type !== 'entry' && !incoming.has(id)) warnings.push(`"${id}" (${n.type}) has no incoming arrow: how does the user get here?`);
  if (n.type === 'entry' && !outgoing.has(id)) warnings.push(`entry "${id}" leads nowhere`);
  if (['screen', 'view'].includes(n.type) && !outgoing.has(id) && !(spec.ends || []).includes(id))
    warnings.push(`"${id}" (${n.type}) is a dead end: add the next step, or list it in "ends" if the flow finishes here`);
}
const todos = Object.entries(N).filter(([, n]) => /TODO/i.test(n.text || '')).map(([id]) => id);

for (const w of warnings) console.log('warning: ' + w);
if (errors.length) { for (const e of errors) console.error('error: ' + e); console.error(`NOT BUILT: ${errors.length} error(s)`); process.exit(1); }

const target = {};
if (opt('page-id')) target.pageId = opt('page-id');
if (opt('page-name')) target.pageName = opt('page-name');
const runtime = fs.readFileSync(path.join(__dirname, 'figjam-runtime.js'), 'utf8');
const clean = JSON.parse(JSON.stringify(spec));
const code = `const SPEC = ${JSON.stringify(clean)};\nconst TARGET = ${JSON.stringify(target)};\n` + runtime;
const bytes = Buffer.byteLength(code);
if (bytes > 49000) { console.error(`NOT BUILT: the script is ${bytes} bytes; use_figma takes at most ~50 KB. Split the flow into several files (one per lane group).`); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, code);
console.log(`built ${out}: ${Object.keys(N).length} nodes, ${edges.length} arrows, ${(spec.lanes || []).length} lane(s), ${(spec.notes || []).length} sticky note(s), ${bytes} bytes` + (todos.length ? `; open TODOs: ${todos.join(', ')}` : ''));
