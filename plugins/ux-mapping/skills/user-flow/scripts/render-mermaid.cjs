#!/usr/bin/env node
// Render a Mermaid flowchart (.mmd) to an SVG that imports into Figma as editable layers.
//   node render-mermaid.cjs --input flow.mmd --out flow.svg [--preview flow.png] [--theme light|dark] [--width 1600]
// Labels are plain SVG <text> (htmlLabels off), so Figma keeps them as text, not images.
// Needs Node and Playwright. Mermaid itself is installed once into ~/.cache/design-skills.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');
const { chromium } = require('playwright');

const args = {}; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; args[k] = v; }
if (!args.input || !args.out) { console.error('usage: render-mermaid.cjs --input flow.mmd --out flow.svg [--preview flow.png] [--theme light|dark] [--width 1600]'); process.exit(1); }

function mermaidPath() {
  const cache = path.join(os.homedir(), '.cache', 'design-skills');
  const file = path.join(cache, 'node_modules', 'mermaid', 'dist', 'mermaid.min.js');
  if (!fs.existsSync(file)) {
    console.error('installing mermaid into ' + cache + ' (one time)…');
    fs.mkdirSync(cache, { recursive: true });
    execSync('npm install --no-save --no-audit --no-fund --prefix "' + cache + '" mermaid@11', { stdio: 'inherit' });
  }
  return file;
}

const THEMES = {
  light: { background: '#ffffff', primaryColor: '#f4f4f5', primaryBorderColor: '#a1a1aa', primaryTextColor: '#18181b', lineColor: '#71717a', secondaryColor: '#eef2ff', tertiaryColor: '#fafafa', fontFamily: 'Inter, Arial, sans-serif', fontSize: '15px' },
  dark: { background: '#18181b', primaryColor: '#27272a', primaryBorderColor: '#52525b', primaryTextColor: '#fafafa', lineColor: '#a1a1aa', secondaryColor: '#312e81', tertiaryColor: '#27272a', fontFamily: 'Inter, Arial, sans-serif', fontSize: '15px' },
};

(async () => {
  const code = fs.readFileSync(args.input, 'utf8');
  const theme = THEMES[args.theme || 'light'] || THEMES.light;
  const width = Number(args.width || 1600);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width, height: 1000 }, deviceScaleFactor: 2 });
  await p.setContent(`<html><body style="margin:0;background:${theme.background}"><div id="out"></div></body></html>`);
  await p.addScriptTag({ path: mermaidPath() });
  const res = await p.evaluate(async ({ code, theme }) => {
    window.mermaid.initialize({ startOnLoad: false, theme: 'base', themeVariables: theme, htmlLabels: false, flowchart: { htmlLabels: false, curve: 'basis', padding: 16, nodeSpacing: 48, rankSpacing: 56 }, securityLevel: 'strict' });
    try {
      const { svg } = await window.mermaid.render('flow', code);
      document.getElementById('out').innerHTML = svg;
      const el = document.querySelector('#out svg');
      const box = el.getBBox();
      return { svg: el.outerHTML, w: Math.ceil(box.width), h: Math.ceil(box.height) };
    } catch (e) { return { error: String(e.message || e) }; }
  }, { code, theme });
  if (res.error) { await b.close(); console.error('NOT SAVED: Mermaid could not parse the flow: ' + res.error); process.exit(1); }
  let svg = res.svg;
  if (svg.includes('<foreignObject')) console.warn('warning: the SVG has <foreignObject> labels; Figma will import them as images. Avoid markdown or HTML in labels.');
  // Opaque background so the file reads the same on any canvas.
  svg = svg.replace(/(<svg[^>]*>)/, `$1<rect width="100%" height="100%" fill="${theme.background}"/>`);
  if (!svg.startsWith('<?xml')) svg = '<?xml version="1.0" encoding="UTF-8"?>\n' + svg;
  const out = String(args.out).replace(/\.(png|jpe?g|svg)$/i, '') + '.svg';
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, svg);
  if (args.preview) {
    const el = await p.$('#out svg');
    await el.screenshot({ path: args.preview });
  }
  await b.close();
  console.log(`saved ${out} (about ${res.w}x${res.h})`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
