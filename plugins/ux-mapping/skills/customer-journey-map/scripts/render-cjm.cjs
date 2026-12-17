#!/usr/bin/env node
// Render a customer journey map (JSON, see templates/cjm.json) to a self-contained HTML page
// at an exact size, ready for ui-shots' html2svg.cjs (→ editable SVG). Optional PNG preview.
//   node render-cjm.cjs --input cjm.json --out cjm.html [--preview cjm.png] [--col 260] [--theme light|dark]
// Prints the size to pass to html2svg (--size WxH).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = {}; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; args[k] = v; }
if (!args.input || !args.out) { console.error('usage: render-cjm.cjs --input cjm.json --out cjm.html [--preview cjm.png] [--col 260] [--theme light|dark]'); process.exit(1); }

const data = JSON.parse(fs.readFileSync(args.input, 'utf8'));
const stages = data.stages || [];
if (!stages.length) { console.error('NOT SAVED: the map has no stages.'); process.exit(1); }

const T = args.theme === 'dark'
  ? { bg: '#18181b', card: '#27272a', line: '#3f3f46', text: '#fafafa', muted: '#a1a1aa', accent: '#818cf8', pain: '#f87171', painBg: '#3b1f22', opp: '#34d399', oppBg: '#16302a' }
  : { bg: '#ffffff', card: '#f4f4f5', line: '#e4e4e7', text: '#18181b', muted: '#71717a', accent: '#4f46e5', pain: '#dc2626', painBg: '#fef2f2', opp: '#059669', oppBg: '#ecfdf5' };
const COL = Number(args.col || 260), LABEL = 150, PAD = 40, GAP = 8, CURVE = 150;
const W = PAD * 2 + LABEL + stages.length * (COL + GAP);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const list = v => (Array.isArray(v) ? v : v ? [v] : []);

const NOTE_ROWS = ['pains', 'opportunities'];
const ROWS = [
  ['goal', 'Goal', 'text'],
  ['actions', 'Actions', 'list'],
  ['touchpoints', 'Touchpoints', 'chips'],
  ['thoughts', 'Thinks & feels', 'quote'],
  ['emotion', 'Emotion', 'curve'],
  ['pains', 'Pain points', 'pain'],
  ['opportunities', 'Opportunities', 'opp'],
].filter(([k]) => k === 'emotion' ? stages.some(s => typeof s.emotion === 'number') : stages.some(s => list(s[k]).length));

function cell(kind, v) {
  const items = list(v);
  if (kind === 'text') return `<div class="t">${esc(v)}</div>`;
  if (kind === 'list') return items.map(x => `<div class="li"><span class="dot"></span><span>${esc(x)}</span></div>`).join('');
  if (kind === 'chips') return `<div class="chips">${items.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>`;
  if (kind === 'quote') return items.map(x => `<div class="q">“${esc(x)}”</div>`).join('');
  if (kind === 'pain') return items.map(x => `<div class="note pain"><span class="bar"></span><span>${esc(x)}</span></div>`).join('');
  if (kind === 'opp') return items.map(x => `<div class="note opp"><span class="bar"></span><span>${esc(x)}</span></div>`).join('');
  return '';
}

function curve() {
  const w = stages.length * (COL + GAP) - GAP, top = 22, bottom = CURVE - 22;
  const y = e => top + (2 - Math.max(-2, Math.min(2, e))) / 4 * (bottom - top);
  const pts = stages.map((s, i) => typeof s.emotion === 'number' ? [i * (COL + GAP) + COL / 2, y(s.emotion), s] : null).filter(Boolean);
  let d = '';
  pts.forEach(([x, yy], i) => {
    if (!i) { d = `M${x},${yy}`; return; }
    const [px, py] = pts[i - 1], mx = (px + x) / 2;
    d += ` C${mx},${py} ${mx},${yy} ${x},${yy}`;
  });
  const mid = y(0);
  const dots = pts.map(([x, yy, s]) => {
    const c = s.emotion < 0 ? T.pain : s.emotion > 0 ? T.opp : T.muted;
    const lbl = s.emotionLabel ? `<text x="${x}" y="${s.emotion < 0 ? yy + 22 : yy - 12}" text-anchor="middle" font-size="12" font-family="Inter, Arial, sans-serif" fill="${T.muted}">${esc(s.emotionLabel)}</text>` : '';
    return `<circle cx="${x}" cy="${yy}" r="7" fill="${c}" stroke="${T.bg}" stroke-width="3"/>${lbl}`;
  }).join('');
  return `<svg width="${w}" height="${CURVE}" viewBox="0 0 ${w} ${CURVE}" xmlns="http://www.w3.org/2000/svg">
<line x1="0" x2="${w}" y1="${mid}" y2="${mid}" stroke="${T.line}" stroke-width="1" stroke-dasharray="4 4"/>
<path d="${d}" fill="none" stroke="${T.accent}" stroke-width="3" stroke-linecap="round"/>${dots}</svg>`;
}

const meta = [data.persona && `<b>Persona:</b> ${esc(data.persona.name || data.persona)}${data.persona.description ? ' · ' + esc(data.persona.description) : ''}`,
  data.scenario && `<b>Scenario:</b> ${esc(data.scenario)}`,
  data.source && `<b>Based on:</b> ${esc(data.source)}`].filter(Boolean).join('<span class="sep">·</span>');

const html = (H) => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${W}px;${H ? `height:${H}px;` : ''}background:${T.bg};color:${T.text};font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.4}
.wrap{padding:${PAD}px}
h1{font-size:28px;line-height:1.2;margin:0 0 8px;font-weight:600}
.meta{color:${T.muted};font-size:14px;margin-bottom:28px}.meta b{color:${T.text};font-weight:600}.sep{margin:0 10px}
.row{display:flex;gap:${GAP}px;margin-bottom:${GAP}px}
.lab{width:${LABEL - GAP}px;flex:none;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:${T.muted};padding-top:12px}
.c{width:${COL}px;flex:none;box-sizing:border-box;padding:12px 14px;background:${T.card};border-radius:10px}
.head .c{background:${T.accent};color:#fff;font-weight:600;font-size:16px}
.head .c small{display:block;font-weight:400;font-size:12px;opacity:.8}
.li{display:flex;gap:8px;align-items:flex-start;margin:2px 0}.dot{flex:none;width:5px;height:5px;margin-top:8px;border-radius:50%;background:${T.muted}}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{border:1px solid ${T.line};background:${T.bg};border-radius:99px;padding:2px 10px;font-size:12px}
.q{font-style:italic;color:${T.muted};margin:2px 0}
.note{display:flex;gap:8px;border-radius:6px;padding:6px 8px 6px 6px;margin:0 0 6px;font-size:13px}.note:last-child{margin-bottom:0}
.bar{flex:none;width:3px;align-self:stretch;border-radius:2px}
.pain{background:${T.painBg}}.pain .bar{background:${T.pain}}.opp{background:${T.oppBg}}.opp .bar{background:${T.opp}}
.notes .c{background:none;padding:0}
.curve .c{padding:0;background:none}
</style></head><body><div class="wrap">
<h1>${esc(data.title || 'Customer journey map')}</h1>
${meta ? `<div class="meta">${meta}</div>` : ''}
<div class="row head"><div class="lab">Stage</div>${stages.map(s => `<div class="c">${esc(s.name)}${s.time ? `<small>${esc(s.time)}</small>` : ''}</div>`).join('')}</div>
${ROWS.map(([k, label, kind]) => kind === 'curve'
  ? `<div class="row curve"><div class="lab">${label}</div><div>${curve()}</div></div>`
  : `<div class="row${NOTE_ROWS.includes(k) ? ' notes' : ''}"><div class="lab">${label}</div>${stages.map(s => `<div class="c">${cell(kind, s[k])}</div>`).join('')}</div>`).join('\n')}
</div></body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: 800 } });
  await p.setContent(html(0));
  await p.evaluate(() => document.fonts.ready);
  const H = Math.ceil(await p.evaluate(() => document.querySelector('.wrap').getBoundingClientRect().height));
  const out = String(args.out).replace(/\.html?$/i, '') + '.html';
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, html(H));
  if (args.preview) {
    await p.setViewportSize({ width: W, height: H });
    await p.setContent(html(H));
    await p.screenshot({ path: args.preview, clip: { x: 0, y: 0, width: W, height: H } });
  }
  await b.close();
  console.log(`saved ${out} (${W}x${H}); next: html2svg.cjs --input ${out} --size ${W}x${H} --out <name>.svg`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
