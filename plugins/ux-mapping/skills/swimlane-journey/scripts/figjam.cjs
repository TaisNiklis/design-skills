#!/usr/bin/env node
// Writes the JavaScript to run with the Figma MCP tool use_figma (it runs inside FigJam).
//   node figjam.cjs build --input map.json --out build.js [--page swimlane-journey] [--replace <section id>]
//   node figjam.cjs read  --input map.json --out read.js  [--page swimlane-journey] [--root <section id>]
// build: the whole map as one section on the page (rebuilds in place if it is already there).
// read:  the board back into map JSON with the team's changes, votes and comments.
// Pass the file's content as use_figma's `code` (limit 50 000 characters).
const fs = require('fs');
const path = require('path');
const { load, args: parseArgs } = require('./lib.cjs');

const args = parseArgs(process.argv);
const cmd = (args._ || [])[0];
if (!['build', 'read'].includes(cmd) || !args.input || !args.out) {
  console.error('usage: figjam.cjs build|read --input map.json --out code.js [--page swimlane-journey] [--replace|--root <section id>]');
  process.exit(1);
}
const { map, errors, warnings } = load(args.input);
if (errors.length) { console.error('NOT SAVED: ' + errors.join('; ') + '.'); process.exit(1); }
const page = typeof args.page === 'string' ? args.page : 'swimlane-journey';
const runtime = fs.readFileSync(path.join(__dirname, cmd === 'build' ? 'figjam-build.js' : 'figjam-read.js'), 'utf8')
  .replace(/^(\/\/.*\n)+/, ''); // drop the header comment
const head = [`const M = ${JSON.stringify(cmd === 'build' ? map : { title: map.title, L: map.L, lanes: map.lanes })};`];
if (cmd === 'build') head.push(`const OPT = ${JSON.stringify({ page, replaceId: typeof args.replace === 'string' ? args.replace : null })};`);
else head.push(`const RAW = ${JSON.stringify(JSON.parse(fs.readFileSync(args.input, 'utf8')))};`, `const OPT = ${JSON.stringify({ page, rootId: typeof args.root === 'string' ? args.root : null })};`);
const code = head.join('\n') + '\n' + runtime;
if (code.length > 50000) { console.error(`NOT SAVED: ${code.length} characters, use_figma takes 50 000. Split the map (fewer steps per board) or shorten the texts.`); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
fs.writeFileSync(args.out, code);
console.log(`saved ${args.out} (${code.length} characters): pass it as use_figma's code, page "${page}"`);
warnings.forEach(w => console.warn('warning: ' + w));
