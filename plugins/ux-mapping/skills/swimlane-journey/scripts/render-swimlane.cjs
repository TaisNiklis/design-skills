#!/usr/bin/env node
// Render a swimlane journey map (JSON, see templates/swimlane.json) to a self-contained HTML
// page at an exact size, ready for ui-shots' html2svg.cjs (→ editable SVG). Optional PNG preview.
//   node render-swimlane.cjs --input map.json --out map.html [--preview map.png] [--pdf map.pdf] [--scale 2] [--col 230] [--theme light|dark]
// --pdf: one vector page at the map's exact size, for printing a wall map.
// Steps are columns, lanes (roles, the platform, third parties) are rows. A handoff is drawn
// from the "→ Lane · what" line of the source cell, out to the gutter right of its step, and
// back into the target item. Prints the size for html2svg (--size WxH) and a review summary.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { load, summary, args: parseArgs, MARKS } = require('./lib.cjs');

const args = parseArgs(process.argv);
if (!args.input || !args.out) { console.error('usage: render-swimlane.cjs --input map.json --out map.html [--preview map.png] [--pdf map.pdf] [--scale 2] [--col 230] [--theme light|dark]'); process.exit(1); }

const { map, errors, warnings } = load(args.input);
if (errors.length) { console.error('NOT SAVED: ' + errors.join('; ') + '.'); process.exit(1); }
const { lanes, steps, L } = map;

const T = args.theme === 'dark'
  ? { bg: '#18181b', card: '#27272a', line: '#3f3f46', text: '#fafafa', muted: '#a1a1aa', accent: '#818cf8', opp: '#34d399', oppBg: '#16302a',
      mark: { gap: ['#f472b6', '#3b1d30'], pain: ['#f87171', '#3b1f22'], manual: ['#fbbf24', '#3a2e12'], wait: ['#71717a', 'transparent'] },
      kinds: { customer: '#818cf8', staff: '#fbbf24', platform: '#22d3ee', external: '#a1a1aa' }, platformBg: '#16303a', missing: '#f87171' }
  : { bg: '#ffffff', card: '#f4f4f5', line: '#e4e4e7', text: '#18181b', muted: '#71717a', accent: '#4f46e5', opp: '#059669', oppBg: '#ecfdf5',
      mark: { gap: ['#db2777', '#fdf2f8'], pain: ['#dc2626', '#fef2f2'], manual: ['#d97706', '#fffbeb'], wait: ['#a1a1aa', 'transparent'] },
      kinds: { customer: '#4f46e5', staff: '#d97706', platform: '#0891b2', external: '#71717a' }, platformBg: '#ecfeff', missing: '#dc2626' };
const COL = Number(args.col || 230), LABEL = 170, PAD = 40, GUT = 44, VGAP = 8, SCALE = Number(args.scale || 1);
const W = PAD * 2 + LABEL + steps.length * (COL + GUT); // a gutter after every column, the last one too: arrows run there
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const laneName = id => (lanes.find(l => l.id === id) || {}).name || id;
const kindColor = k => T.kinds[k] || T.kinds.external;

const allItems = steps.flatMap(s => Object.values(s.cells).flat());
const used = new Set(allItems.flatMap(it => it.marks));
const anyAssumption = allItems.some(it => it.assumption);
const anyHandoff = steps.some(s => s.handoffs.length), anyMissing = steps.some(s => s.handoffs.some(h => h.missing));
const anyPains = steps.some(s => s.pains.length), anyOpps = steps.some(s => s.opportunities.length);

const q = `<span class="qm">?</span>`;
function itemHtml(it, key) {
  const txt = `${it.marks[0] === 'gap' ? `<span class="tag">${esc(L.marks.gap)}</span>` : ''}${esc(it.text)}${it.assumption ? q : ''}`;
  if (!it.marks.length) return `<div class="li${it.implicit ? ' implicit' : ''}" data-item="${key}"><span class="dot"></span><span>${txt}</span></div>`;
  const bars = it.marks.map(m => `<span class="seg" style="background:${T.mark[m][0]}"></span>`).join('');
  return `<div class="note ${it.marks[0]}" data-item="${key}"><span class="bar">${bars}</span><span>${txt}</span></div>`;
}

function laneCell(s, i, l) {
  const items = s.cells[l.id] || [];
  const outs = s.handoffs.map((h, k) => [h, k]).filter(([h]) => h.from === l.id);
  if (!items.length && !outs.length) return `<div class="c empty"></div>`;
  const body = items.map((it, j) => itemHtml(it, `${i}|${l.id}|${j}`)).join('');
  const hand = outs.map(([h, k]) => `<div class="out${h.missing ? ' miss' : ''}" data-out="${i}-${k}"><span class="to">→ ${esc(laneName(h.to))}</span>${h.what ? ` · ${esc(h.what)}` : ''}${h.missing ? ` · ${esc(L.missingWord)}` : ''}</div>`).join('');
  return `<div class="c${l.kind === 'platform' ? ' plat' : ''}" data-cell="${i}|${esc(l.id)}">${body}${hand}</div>`;
}

const notes = (s, k, cls) => `<div class="c bare">${s[k].map(x => `<div class="note ${cls}"><span class="bar"><span class="seg"></span></span><span>${esc(x)}</span></div>`).join('')}</div>`;

const meta = [map.scenario && `<b>${esc(L.scenario)}:</b> ${esc(map.scenario)}`,
  map.scope && `<b>${esc(L.scope)}:</b> ${esc(map.scope)}`,
  map.source && `<b>${esc(L.source)}:</b> ${esc(map.source)}`].filter(Boolean).join('<span class="sep">·</span>');

const arrowSwatch = (c, dash) => `<svg width="34" height="12" viewBox="0 0 34 12"><circle cx="3" cy="6" r="3" fill="${c}"/><line x1="3" y1="6" x2="26" y2="6" stroke="${c}" stroke-width="2"${dash ? ' stroke-dasharray="4 3"' : ''}/><polygon points="33,6 25,2 25,10" fill="${c}"/></svg>`;
const legend = [
  ...MARKS.filter(m => used.has(m)).map(m => `<span class="lg"><span class="note ${m} sw"><span class="bar"><span class="seg" style="background:${T.mark[m][0]}"></span></span><span>${esc(L.legend[m])}</span></span></span>`),
  anyAssumption && `<span class="lg">${q}${esc(L.legend.assumption)}</span>`,
  anyHandoff && `<span class="lg">${arrowSwatch(T.accent)}${esc(L.legend.handoff)}</span>`,
  anyMissing && `<span class="lg">${arrowSwatch(T.missing, true)}${esc(L.legend.missing)}</span>`,
].filter(Boolean).join('');

const markCss = MARKS.map(m => `.${m}{background:${T.mark[m][1]}}.${m} .seg{background:${T.mark[m][0]}}`).join('');
const html = (H, overlay) => `<!doctype html><html lang="${esc(map.lang)}"><head><meta charset="utf-8"><style>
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
.implicit{color:${T.muted};font-style:italic}
.note{display:flex;gap:8px;border-radius:6px;padding:5px 8px 5px 6px;margin:4px 0}
.bar{flex:none;width:3px;align-self:stretch;display:flex;flex-direction:column;gap:2px}.seg{flex:1;border-radius:2px}
${markCss}
.wait{border:1px solid ${T.line};color:${T.muted}}
.gap{border:1px solid ${T.mark.gap[0]}}
.tag{font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${T.mark.gap[0]};margin-right:6px}
.qm{display:inline-block;width:14px;height:14px;line-height:14px;margin-left:6px;border-radius:7px;background:${T.muted};color:${T.bg};font-size:10px;font-weight:700;text-align:center;vertical-align:1px}
.opp{background:${T.oppBg}}.opp .seg{background:${T.opp}}
.pain-row .seg{background:${T.mark.pain[0]}}
.bare .note:first-child{margin-top:0}
.out{margin-top:8px;font-size:12px;color:${T.muted}}.out .to{color:${T.accent};font-weight:600}.out.miss,.out.miss .to{color:${T.missing}}
.legend{display:flex;flex-wrap:wrap;gap:24px;align-items:center;margin-top:20px;padding-left:${LABEL}px;font-size:12px;color:${T.muted}}
.lg{display:flex;align-items:center;gap:8px}.lg .qm{margin:0}.sw{margin:0;font-size:12px;color:${T.text}}.wait.sw{color:${T.muted}}
.overlay{position:absolute;left:0;top:0}
</style></head><body><div class="wrap">
<h1>${esc(map.title)}</h1>
${meta ? `<div class="meta">${meta}</div>` : ''}
<div class="row head"><div class="lab"><span class="k">${esc(L.step)}</span></div>${steps.map((s, i) => `<div class="c">${i + 1}. ${esc(s.name)}${s.time ? `<small>${esc(s.time)}</small>` : ''}</div>`).join('')}</div>
${lanes.map(l => `<div class="row lane"><div class="lab"><span class="stripe" style="background:${kindColor(l.kind)}"></span><div class="txt"><div class="k" style="color:${kindColor(l.kind)}">${esc(L.kinds[l.kind])}</div><div class="n">${esc(l.name)}</div>${l.description ? `<div class="d">${esc(l.description)}</div>` : ''}</div></div>${steps.map((s, i) => laneCell(s, i, l)).join('')}</div>`).join('\n')}
${anyPains ? `<div class="row pain-row"><div class="lab"><span class="k">${esc(L.pains)}</span></div>${steps.map(s => notes(s, 'pains', 'pain')).join('')}</div>` : ''}
${anyOpps ? `<div class="row"><div class="lab"><span class="k">${esc(L.opps)}</span></div>${steps.map(s => notes(s, 'opportunities', 'opp')).join('')}</div>` : ''}
${legend ? `<div class="legend">${legend}</div>` : ''}
${overlay || ''}
</div></body></html>`;

// Give each handoff of a step its own track in the gutter when their vertical spans overlap.
function tracks(spans) {
  const used = [];
  return spans.map(([a, b]) => {
    let t = 0;
    while ((used[t] || []).some(([c, d]) => a < d + 8 && c < b + 8)) t++;
    (used[t] = used[t] || []).push([a, b]);
    return t;
  });
}

function arrows(geo, w, h) {
  const r = 6, out = [];
  steps.forEach((s, i) => {
    const into = {}, seen = {};
    s.handoffs.forEach(hd => { const t = `${hd.to}|${hd.toItem}`; into[t] = (into[t] || 0) + 1; });
    const runs = s.handoffs.map((hd, k) => {
      const O = geo.outs[`${i}-${k}`], B = geo.items[`${i}|${hd.to}|${hd.toItem}`], C = geo.cells[`${i}|${hd.from}`];
      if (!O || !B || !C) return null;
      // Several arrows into one item enter it at different heights, so each head stays visible.
      const t = `${hd.to}|${hd.toItem}`, nth = seen[t] = (seen[t] === undefined ? 0 : seen[t] + 1);
      const y1 = Math.round(Math.max(B.top + 4, Math.min(B.bottom - 4, B.cy + (nth - (into[t] - 1) / 2) * 9)));
      return { hd, x0: C.right, y0: O.cy, y1 };
    });
    const t = tracks(runs.map(v => (v ? [Math.min(v.y0, v.y1), Math.max(v.y0, v.y1)] : [0, 0])));
    runs.forEach((v, k) => {
      if (!v) return;
      const c = v.hd.missing ? T.missing : T.accent, gx = v.x0 + 12 + t[k] * 10, dir = v.y1 > v.y0 ? 1 : -1;
      const d = `M${v.x0},${v.y0} H${gx - r} Q${gx},${v.y0} ${gx},${v.y0 + dir * r} V${v.y1 - dir * r} Q${gx},${v.y1} ${gx - r},${v.y1} H${v.x0 + 7}`;
      out.push(`<circle cx="${v.x0}" cy="${v.y0}" r="3" fill="${c}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"${v.hd.missing ? ' stroke-dasharray="5 4"' : ''}/><polygon points="${v.x0},${v.y1} ${v.x0 + 8},${v.y1 - 4} ${v.x0 + 8},${v.y1 + 4}" fill="${c}"/>`);
    });
  });
  return out.length ? `<svg class="overlay" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${out.join('')}</svg>` : '';
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: 800 }, deviceScaleFactor: SCALE });
  await p.setContent(html(0));
  await p.evaluate(() => document.fonts.ready);
  const geo = await p.evaluate(() => {
    const W0 = document.querySelector('.wrap').getBoundingClientRect();
    const rel = el => { const q = el.getBoundingClientRect(); return { top: q.top - W0.top, bottom: q.bottom - W0.top, right: q.right - W0.left, cy: Math.round((q.top + q.bottom) / 2 - W0.top) }; };
    const pick = sel => Object.fromEntries([...document.querySelectorAll(`[${sel}]`)].map(el => [el.getAttribute(sel), rel(el)]));
    return { cells: pick('data-cell'), items: pick('data-item'), outs: pick('data-out'), h: Math.ceil(W0.height) };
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
  if (args.pdf) {
    if (!args.preview) await p.setContent(final);
    await p.pdf({ path: args.pdf, width: `${W}px`, height: `${H}px`, printBackground: true, pageRanges: '1' });
  }
  await b.close();
  console.log(`saved ${out} (${W}x${H}); next: html2svg.cjs --input ${out} --size ${W}x${H} --out <name>.svg`);
  if (args.preview) console.log(`saved ${args.preview} (preview)`);
  if (args.pdf) console.log(`saved ${args.pdf} (print, ${W}x${H} px page)`);
  console.log(summary(map));
  warnings.forEach(w => console.warn('warning: ' + w));
})().catch(e => { console.error(e.message || e); process.exit(1); });
