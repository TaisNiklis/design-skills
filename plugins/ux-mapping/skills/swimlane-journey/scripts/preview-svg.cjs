#!/usr/bin/env node
// Render an SVG file itself to PNG, to check the SVG that will be delivered (html2svg's own
// --preview shoots the HTML it started from, not the SVG it wrote).
//   node preview-svg.cjs --input map.svg --out map.svg.png [--scale 1]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { args: parseArgs } = require('./lib.cjs');

const args = parseArgs(process.argv);
if (!args.input || !args.out) { console.error('usage: preview-svg.cjs --input map.svg --out map.png [--scale 1]'); process.exit(1); }
const svg = fs.readFileSync(args.input, 'utf8');
const m = svg.match(/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/) || svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
if (!m) { console.error('NOT SAVED: no width/height or viewBox in the SVG.'); process.exit(1); }
const [W, H] = [Math.ceil(+m[1]), Math.ceil(+m[2])];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(args.scale || 1) });
  await p.goto('file://' + path.resolve(args.input));
  await p.screenshot({ path: args.out, clip: { x: 0, y: 0, width: W, height: H } });
  await b.close();
  console.log(`saved ${args.out} (${W}x${H}, rendered from the SVG)`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
