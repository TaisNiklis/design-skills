#!/usr/bin/env node
// Writes the JavaScript to run with the Figma MCP tool use_figma (it runs inside FigJam), and
// turns what the board read returns back into map JSON.
//   node figjam.cjs build --input map.json --out build.js [--page swimlane-journey] [--replace <section id>] [--drop-notes]
//   node figjam.cjs read  --input map.json --out read.js  [--page swimlane-journey] [--root <section id>]
//   node figjam.cjs apply --read read.json --out map.v2.json [--cross target]
// build: the whole map as one section on the page (rebuilds in place if it is already there;
//        the team's comment stickies and stamps are kept unless --drop-notes).
// read:  the board back into map JSON with the team's changes, votes and comments.
// apply: read.json is what the read returned (save use_figma's result as it is). Prints what
//        the team changed for the user, checks the map and saves it. --cross target puts
//        connectors drawn between two steps into the target card's step (default: left out).
// Pass the generated file's content unchanged as use_figma's `code` (limit 50 000 characters).
const fs = require('fs');
const path = require('path');
const { load, normalise, args: parseArgs } = require('./lib.cjs');

const args = parseArgs(process.argv);
const cmd = (args._ || [])[0];
const USAGE = 'usage: figjam.cjs build|read --input map.json --out code.js [--page swimlane-journey] [--replace|--root <section id>] [--drop-notes]\n'
  + '       figjam.cjs apply --read read.json --out map.v2.json [--cross target]';
if (!['build', 'read', 'apply'].includes(cmd) || !args.out || !(cmd === 'apply' ? args.read : args.input)) { console.error(USAGE); process.exit(1); }

const save = (file, text) => { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, text); };

if (cmd === 'apply') {
  let res = JSON.parse(fs.readFileSync(args.read, 'utf8'));
  if (res && res.result && !res.map) res = res.result; // tolerate a wrapped tool result
  if (res && res.error) { console.error(`NOT SAVED: the read said: ${res.error}`); process.exit(1); }
  if (!res || !res.map) { console.error(`NOT SAVED: ${args.read} has no "map"; save the whole object the read returned.`); process.exit(1); }
  const map = res.map, cross = res.crossStepHandoffs || [];
  const lines = [];
  const list = (title, xs, f) => { if (xs && xs.length) lines.push(`${title}:`, ...xs.map(x => `  ${f(x)}`)); };
  const hd = h => `${h.from} → ${h.to}${h.what ? ` · ${h.what}` : ''}${h.missing ? ' (missing)' : ''}`;
  list('Changed cards', res.changes, x => x);
  list('Deleted handoffs', res.deletedHandoffs, h => `step ${h.step}: ${hd(h)}`);
  list('New handoffs (connectors)', res.newHandoffs, h => `step ${h.step}: ${hd(h)}`);
  if (cross.length) {
    const into = args.cross === 'target';
    list(into ? 'Connectors between steps, put into the target step' : 'Connectors between steps, LEFT OUT (rerun with --cross target, or add them to the JSON by hand)', cross, h => `step ${h.fromStep} → step ${h.toStep}: ${hd(h)}`);
    if (into) cross.forEach(h => { const s = map.steps[h.toStep - 1]; const { fromStep, toStep, ...rest } = h; (s.handoffs = s.handoffs || []).push(rest); });
  }
  const voted = map.steps.flatMap((s, i) => Object.entries(s.cells || {}).flatMap(([l, c]) => c.filter(it => it && it.votes).map(it => ({ step: i + 1, l, text: it.text, votes: it.votes })))).sort((a, b) => b.votes - a.votes);
  list('Most votes', voted.slice(0, 5), v => `${v.votes} · step ${v.step}, ${v.l}: ${v.text}`);
  list('Comments (stickies, not in the map)', res.comments, c => `step ${c.step}, ${c.row}: ${c.text}${c.votes ? ` (${c.votes} votes)` : ''}`);
  list('Not placed (outside the lanes)', res.unplaced, u => `step ${u.step}${u.row ? `, ${u.row}` : ''}: ${u.text}`);
  const { errors, warnings } = normalise(JSON.parse(JSON.stringify(map)));
  if (errors.length) { console.error('NOT SAVED: ' + errors.join('; ') + '.'); process.exit(1); }
  save(args.out, JSON.stringify(map, null, 2) + '\n');
  console.log(lines.length ? lines.join('\n') : 'No changes on the board.');
  console.log(`saved ${args.out}: check it, then rebuild with figjam.cjs build --input ${args.out} --replace ${res.rootId || '<rootId>'}`);
  warnings.forEach(w => console.warn('warning: ' + w));
  process.exit(0);
}

const { map, errors, warnings } = load(args.input);
if (errors.length) { console.error('NOT SAVED: ' + errors.join('; ') + '.'); process.exit(1); }
const page = typeof args.page === 'string' ? args.page : 'swimlane-journey';
const runtime = fs.readFileSync(path.join(__dirname, cmd === 'build' ? 'figjam-build.js' : 'figjam-read.js'), 'utf8')
  .replace(/^(\/\/.*\n)+/, ''); // drop the header comment
const head = [`const M = ${JSON.stringify(cmd === 'build' ? map : { title: map.title, L: map.L, lanes: map.lanes })};`];
if (cmd === 'build') head.push(`const OPT = ${JSON.stringify({ page, replaceId: typeof args.replace === 'string' ? args.replace : null, dropNotes: !!args['drop-notes'] })};`);
else head.push(`const RAW = ${JSON.stringify(JSON.parse(fs.readFileSync(args.input, 'utf8')))};`, `const OPT = ${JSON.stringify({ page, rootId: typeof args.root === 'string' ? args.root : null })};`);
const code = head.join('\n') + '\n' + runtime;
if (code.length > 50000) { console.error(`NOT SAVED: ${code.length} characters, use_figma takes 50 000. Split the map (fewer steps per board) or shorten the texts.`); process.exit(1); }
save(args.out, code);
console.log(`saved ${args.out} (${code.length} characters): pass its whole content, unchanged, as use_figma's code; page "${page}"`);
warnings.forEach(w => console.warn('warning: ' + w));
