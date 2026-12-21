#!/usr/bin/env node
// Render a swimlane journey map (JSON, see templates/swimlane.json) to a self-contained HTML
// page at an exact size, ready for ui-shots' html2svg.cjs (→ editable SVG). Optional PNG preview.
//   node render-swimlane.cjs --input map.json --out map.html [--preview map.png] [--col 230] [--theme light|dark]
// Steps are columns, lanes (roles, the platform, third parties) are rows. Handoffs between
// lanes are drawn as arrows in the gutter to the right of their step.
// Prints the size to pass to html2svg (--size WxH) and a short summary for the review.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = {}; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; args[k] = v; }
if (!args.input || !args.out) { console.error('usage: render-swimlane.cjs --input map.json --out map.html [--preview map.png] [--col 230] [--theme light|dark]'); process.exit(1); }

const data = JSON.parse(fs.readFileSync(args.input, 'utf8'));
const lanes = data.lanes || [], steps = data.steps || [];
const list = v => (Array.isArray(v) ? v : v ? [v] : []);
const item = x => (typeof x === 'string' ? { text: x } : x || {});

// ---- validate: refuse on broken references, warn on gaps ----
const errors = [], warnings = [];
if (!lanes.length) errors.push('the map has no lanes');
if (!steps.length) errors.push('the map has no steps');
const laneIds = new Set(lanes.map(l => l.id));
if (laneIds.size !== lanes.length || lanes.some(l => !l.id)) errors.push('every lane needs a unique id');
const MARKS = ['pain', 'wait', 'manual'];
steps.forEach((s, i) => {
  const at = `step ${i + 1} "${s.name || ''}"`;
  Object.keys(s.cells || {}).forEach(id => { if (!laneIds.has(id)) errors.push(`${at}: cells use unknown lane "${id}"`); });
  Object.values(s.cells || {}).forEach(v => list(v).forEach(x => { const m = item(x).mark; if (m && !MARKS.includes(m)) errors.push(`${at}: unknown mark "${m}" (use ${MARKS.join(' / ')})`); }));
  list(s.handoffs).forEach(h => {
    if (!laneIds.has(h.from) || !laneIds.has(h.to)) errors.push(`${at}: handoff ${h.from} → ${h.to} uses an unknown lane`);
    else if (h.from === h.to) errors.push(`${at}: handoff from a lane to itself`);
  });
  if (list(s.handoffs).length > 3) warnings.push(`${at}: ${list(s.handoffs).length} handoffs; more than 3 get crowded, split the step`);
});
if (errors.length) { console.error('NOT SAVED: ' + errors.join('; ') + '.'); process.exit(1); }
lanes.forEach(l => {
  const busy = steps.filter(s => list((s.cells || {})[l.id]).length).length;
  if (!busy) warnings.push(`lane "${l.name}" does nothing in any step`);
});

// ---- look ----
const T = args.theme === 'dark'
  ? { bg: '#18181b', card: '#27272a', line: '#3f3f46', text: '#fafafa', muted: '#a1a1aa', accent: '#818cf8', pain: '#f87171', painBg: '#3b1f22', opp: '#34d399', oppBg: '#16302a', manual: '#fbbf24', manualBg: '#3a2e12',
      kinds: { customer: '#818cf8', staff: '#fbbf24', platform: '#22d3ee', external: '#a1a1aa' }, platformBg: '#16303a' }
  : { bg: '#ffffff', card: '#f4f4f5', line: '#e4e4e7', text: '#18181b', muted: '#71717a', accent: '#4f46e5', pain: '#dc2626', painBg: '#fef2f2', opp: '#059669', oppBg: '#ecfdf5', manual: '#d97706', manualBg: '#fffbeb',
      kinds: { customer: '#4f46e5', staff: '#d97706', platform: '#0891b2', external: '#71717a' }, platformBg: '#ecfeff' };
const KIND_LABEL = { customer: 'Customer', staff: 'Team', platform: 'Platform', external: 'External' };
const COL = Number(args.col || 230), LABEL = 170, PAD = 40, GUT = 36, VGAP = 8;
const W = PAD * 2 + LABEL + steps.length * (COL + GUT); // a gutter after every column, the last one too: arrows run there
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const laneName = id => (lanes.find(l => l.id === id) || {}).name || id;
const kindColor = k => T.kinds[k] || T.kinds.external;

const usedMarks = new Set();
steps.forEach(s => Object.values(s.cells || {}).forEach(v => list(v).forEach(x => item(x).mark && usedMarks.add(item(x).mark))));
const anyHandoff = steps.some(s => list(s.handoffs).length);
const anyPains = steps.some(s => list(s.pains).length), anyOpps = steps.some(s => list(s.opportunities).length);

function laneCell(s, i, l) {
  const items = list((s.cells || {})[l.id]).map(item);
  const outs = list(s.handoffs).map((h, k) => [h, k]).filter(([h]) => h.from === l.id);
  if (!items.length && !outs.length) return `<div class="c empty" data-step="${i}" data-lane="${esc(l.id)}"></div>`;
  const body = items.map(x => x.mark
    ? `<div class="note ${x.mark}"><span class="bar"></span><span>${esc(x.text)}</span></div>`
    : `<div class="li"><span class="dot"></span><span>${esc(x.text)}</span></div>`).join('');
  const hand = outs.map(([h, k]) => `<div class="out" data-out="${i}-${k}"><span class="to">→ ${esc(laneName(h.to))}</span>${h.what ? ` · ${esc(h.what)}` : ''}</div>`).join('');
  return `<div class="c${l.kind === 'platform' ? ' plat' : ''}" data-step="${i}" data-lane="${esc(l.id)}">${body}${hand}</div>`;
}

const notes = (s, k, cls) => `<div class="c bare">${list(s[k]).map(x => `<div class="note ${cls}"><span class="bar"></span><span>${esc(x)}</span></div>`).join('')}</div>`;

const meta = [data.scenario && `<b>Scenario:</b> ${esc(data.scenario)}`,
  data.scope && `<b>Scope:</b> ${esc(data.scope)}`,
  data.source && `<b>Based on:</b> ${esc(data.source)}`].filter(Boolean).join('<span class="sep">·</span>');

const legend = [
  usedMarks.has('pain') && `<span class="lg"><span class="note pain sw"><span class="bar"></span><span>Pain</span></span></span>`,
  usedMarks.has('manual') && `<span class="lg"><span class="note manual sw"><span class="bar"></span><span>Manual work</span></span></span>`,
  usedMarks.has('wait') && `<span class="lg"><span class="note wait sw"><span class="bar"></span><span>Waiting</span></span></span>`,
  anyHandoff && `<span class="lg"><svg width="34" height="12" viewBox="0 0 34 12"><circle cx="3" cy="6" r="3" fill="${T.accent}"/><line x1="3" y1="6" x2="26" y2="6" stroke="${T.accent}" stroke-width="2"/><polygon points="33,6 25,2 25,10" fill="${T.accent}"/></svg>Handoff between roles</span>`,
].filter(Boolean).join('');

const html = (H, overlay) => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${W}px;${H ? `height:${H}px;` : ''}background:${T.bg};color:${T.text};font-family:Inter,Arial,sans-serif;font-size:13px;line-height:1.4}
.wrap{padding:${PAD}px;position:relative}
h1{font-size:28px;line-height:1.2;margin:0 0 8px;font-weight:600}
.meta{color:${T.muted};font-size:14px;margin-bottom:28px}.meta b{color:${T.text};font-weight:600}.sep{margin:0 10px}
.row{display:flex;gap:${GUT}px;margin-bottom:${VGAP}px}
.lab{width:${LABEL - GUT}px;flex:none;padding-top:10px}
.lab .k{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:${T.muted}}
.lane .lab{display:flex;gap:10px;padding-top:0}.lane .lab .stripe{flex:none;width:4px;border-radius:2px}.lane .lab .txt{padding-top:10px}
.lane .lab .n{font-size:15px;font-weight:600;margin:2px 0}
.lane .lab .d{font-size:12px;color:${T.muted}}
.c{width:${COL}px;flex:none;box-sizing:border-box;padding:10px 12px;background:${T.card};border-radius:10px}
.c.plat{background:${T.platformBg}}
.c.empty{background:none;border:1px solid ${T.line}}
.c.bare{background:none;padding:0}
.head .c{background:${T.accent};color:#fff;font-weight:600;font-size:15px}
.head .c small{display:block;font-weight:400;font-size:12px;opacity:.8}
.li{display:flex;gap:8px;align-items:flex-start;margin:2px 0}.dot{flex:none;width:5px;height:5px;margin-top:7px;border-radius:50%;background:${T.muted}}
.note{display:flex;gap:8px;border-radius:6px;padding:5px 8px 5px 6px;margin:4px 0}
.bar{flex:none;width:3px;align-self:stretch;border-radius:2px}
.pain{background:${T.painBg}}.pain .bar{background:${T.pain}}
.manual{background:${T.manualBg}}.manual .bar{background:${T.manual}}
.wait{border:1px solid ${T.line};color:${T.muted}}.wait .bar{background:${T.line}}
.opp{background:${T.oppBg}}.opp .bar{background:${T.opp}}
.bare .note:first-child{margin-top:0}
.out{margin-top:8px;font-size:12px;color:${T.muted}}.out .to{color:${T.accent};font-weight:600}
.legend{display:flex;flex-wrap:wrap;gap:24px;align-items:center;margin-top:20px;padding-left:${LABEL}px;font-size:12px;color:${T.muted}}
.lg{display:flex;align-items:center;gap:8px}.sw{margin:0;font-size:12px;color:${T.text}}.wait.sw{color:${T.muted}}
.overlay{position:absolute;left:0;top:0}
</style></head><body><div class="wrap">
<h1>${esc(data.title || 'Swimlane journey map')}</h1>
${meta ? `<div class="meta">${meta}</div>` : ''}
<div class="row head"><div class="lab"><span class="k">Step</span></div>${steps.map((s, i) => `<div class="c">${i + 1}. ${esc(s.name)}${s.time ? `<small>${esc(s.time)}</small>` : ''}</div>`).join('')}</div>
${lanes.map(l => `<div class="row lane"><div class="lab"><span class="stripe" style="background:${kindColor(l.kind)}"></span><div class="txt"><div class="k" style="color:${kindColor(l.kind)}">${esc(KIND_LABEL[l.kind] || l.kind || 'Role')}</div><div class="n">${esc(l.name)}</div>${l.description ? `<div class="d">${esc(l.description)}</div>` : ''}</div></div>${steps.map((s, i) => laneCell(s, i, l)).join('')}</div>`).join('\n')}
${anyPains ? `<div class="row notes"><div class="lab"><span class="k">Pain points</span></div>${steps.map(s => notes(s, 'pains', 'pain')).join('')}</div>` : ''}
${anyOpps ? `<div class="row notes"><div class="lab"><span class="k">Opportunities</span></div>${steps.map(s => notes(s, 'opportunities', 'opp')).join('')}</div>` : ''}
${legend ? `<div class="legend">${legend}</div>` : ''}
${overlay || ''}
</div></body></html>`;

// Arrows: from the source cell's handoff line, out to the gutter right of the step, along the
// gutter to the target lane, back into the target cell's right edge.
function arrows(geo, w, h) {
  const r = 6, paths = [];
  steps.forEach((s, i) => {
    const incoming = {};
    list(s.handoffs).forEach((hd, k) => {
      const A = geo.cells[`${i}|${hd.from}`], B = geo.cells[`${i}|${hd.to}`], O = geo.outs[`${i}-${k}`];
      if (!A || !B) return;
      const x0 = A.right, gx = A.right + 10 + k * 9;
      const y0 = O ? O.cy : A.top + 18;
      const n = incoming[hd.to] = (incoming[hd.to] || 0) + 1;
      const y1 = Math.min(B.top + 14 + (n - 1) * 12, B.bottom - 10);
      const dir = y1 > y0 ? 1 : -1;
      const d = `M${x0},${y0} H${gx - r} Q${gx},${y0} ${gx},${y0 + dir * r} V${y1 - dir * r} Q${gx},${y1} ${gx - r},${y1} H${x0 + 7}`;
      paths.push(`<circle cx="${x0}" cy="${y0}" r="3" fill="${T.accent}"/><path d="${d}" fill="none" stroke="${T.accent}" stroke-width="2" stroke-linejoin="round"/><polygon points="${x0},${y1} ${x0 + 8},${y1 - 4} ${x0 + 8},${y1 + 4}" fill="${T.accent}"/>`);
    });
  });
  return paths.length ? `<svg class="overlay" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${paths.join('')}</svg>` : '';
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: 800 } });
  await p.setContent(html(0));
  await p.evaluate(() => document.fonts.ready);
  const geo = await p.evaluate(() => {
    const W0 = document.querySelector('.wrap').getBoundingClientRect();
    const rel = el => { const q = el.getBoundingClientRect(); return { top: q.top - W0.top, bottom: q.bottom - W0.top, left: q.left - W0.left, right: q.right - W0.left, cy: (q.top + q.bottom) / 2 - W0.top }; };
    const cells = {}, outs = {};
    document.querySelectorAll('[data-step][data-lane]').forEach(el => { cells[el.dataset.step + '|' + el.dataset.lane] = rel(el); });
    document.querySelectorAll('[data-out]').forEach(el => { outs[el.dataset.out] = rel(el); });
    return { cells, outs, h: Math.ceil(W0.height) };
  });
  const H = geo.h;
  const final = html(H, arrows(geo, W, H));
  const out = String(args.out).replace(/\.html?$/i, '') + '.html';
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, final);
  if (args.preview) {
    await p.setViewportSize({ width: W, height: H });
    await p.setContent(final);
    await p.screenshot({ path: args.preview, clip: { x: 0, y: 0, width: W, height: H } });
  }
  await b.close();

  // Summary for the review step.
  const count = m => steps.reduce((n, s) => n + Object.values(s.cells || {}).reduce((k, v) => k + list(v).filter(x => item(x).mark === m).length, 0), 0);
  const handoffs = steps.reduce((n, s) => n + list(s.handoffs).length, 0);
  const idle = lanes.map(l => [l.name, steps.filter(s => !list((s.cells || {})[l.id]).length).map(s => steps.indexOf(s) + 1)]).filter(([, v]) => v.length);
  console.log(`saved ${out} (${W}x${H}); next: html2svg.cjs --input ${out} --size ${W}x${H} --out <name>.svg`);
  console.log(`${lanes.length} lanes × ${steps.length} steps · ${handoffs} handoffs · pain ${count('pain')} · manual ${count('manual')} · wait ${count('wait')}`);
  if (idle.length) console.log('empty cells: ' + idle.map(([n, v]) => `${n} (step ${v.join(', ')})`).join('; '));
  warnings.forEach(w => console.warn('warning: ' + w));
})().catch(e => { console.error(e.message || e); process.exit(1); });
