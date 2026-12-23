// Runs INSIDE Figma through the use_figma tool, not in Node. figjam.cjs prepends
//   const M = <normalised map>; const OPT = { page, replaceId, dropNotes };
// Builds the map as one section on the page: title, legend, step headers, one section per
// lane with a card per item, pains and opportunities, and handoff arrows drawn as vectors
// that leave the source cell's "→ Lane · what" line and enter the target card from the side.
// Rebuilding replaces the section with the same title (or OPT.replaceId) in place. The team's
// comment stickies (yellow, blue, violet) and stamps are carried over to the new section
// unless OPT.dropNotes; a stamp goes back onto the card with the same text.
const L = M.L;
const h = (r, g, b) => ({ r: r / 255, g: g / 255, b: b / 255 });
const DARK = h(0x1e, 0x1e, 0x1e), WHITE = h(0xff, 0xff, 0xff), MUTED = h(0x75, 0x75, 0x75);
const P = { // FigJam shape presets (fill, stroke, text)
  action: [WHITE, h(0xb3, 0xb3, 0xb3), DARK],
  platform: [h(0xc6, 0xfa, 0xf6), h(0x5a, 0xd8, 0xcc), DARK],
  gap: [h(0xff, 0xc2, 0xec), h(0xf8, 0x49, 0xc1), DARK],
  pain: [h(0xff, 0xcd, 0xc2), h(0xff, 0x75, 0x56), DARK],
  manual: [h(0xff, 0xe0, 0xc2), h(0xff, 0x9e, 0x42), DARK],
  wait: [h(0xd9, 0xd9, 0xd9), h(0xb3, 0xb3, 0xb3), DARK],
  opp: [h(0xcd, 0xf4, 0xd3), h(0x66, 0xd5, 0x75), DARK],
  implicit: [WHITE, h(0xd9, 0xd9, 0xd9), MUTED],
  step: [h(0x87, 0x4f, 0xff), h(0x54, 0x27, 0xb4), WHITE],
};
const SEC = { customer: h(0xf5, 0xfb, 0xff), staff: h(0xff, 0xfb, 0xf0), platform: h(0xf1, 0xfe, 0xfd), external: h(0xf9, 0xf9, 0xf9), pains: h(0xff, 0xf5, 0xf5), opps: h(0xeb, 0xff, 0xee) };
const KC = { customer: h(0x38, 0x66, 0xbf), staff: h(0xb8, 0x61, 0x14), platform: h(0x36, 0x9e, 0x94), external: h(0x59, 0x59, 0x59) };
const ARROW = h(0x87, 0x4f, 0xff), MISS = h(0xdc, 0x30, 0x09);
const PAD = 80, LABW = 320, COL = 320, GUT = 120, GAP = 14, LPAD = 28, LGAP = 24, CARD_FS = 18;
const F = { r: { family: 'Inter', style: 'Regular' }, m: { family: 'Inter', style: 'Medium' }, sb: { family: 'Inter', style: 'Semi Bold' }, b: { family: 'Inter', style: 'Bold' } };
await Promise.all(Object.values(F).map(f => figma.loadFontAsync(f)));

let page = figma.root.children.find(p => p.name === OPT.page);
if (!page) { page = figma.createPage(); page.name = OPT.page; }
await figma.setCurrentPageAsync(page);

// Replace the previous build of this map, if any, keeping its position.
let old = OPT.replaceId ? await figma.getNodeByIdAsync(OPT.replaceId) : null;
if (old && (old.type !== 'SECTION' || old.removed)) old = null;
if (!old) old = page.children.find(n => n.type === 'SECTION' && n.name === M.title) || null;
let ox = 0, oy = 0;
const hex = n => { const f = (n.fills || [])[0]; if (!f || f.type !== 'SOLID') return ''; const c = v => Math.round(v * 255).toString(16).padStart(2, '0'); return (c(f.color.r) + c(f.color.g) + c(f.color.b)).toUpperCase(); };
const NOTE_FILLS = ['FFE299', 'A8DAFF', 'D3BDFF']; // FigJam yellow, blue, violet stickies = comments
const centre = n => { const b = n.absoluteBoundingBox; return [b.x + b.width / 2, b.y + b.height / 2]; };
const within = (n, q) => { const [cx, cy] = centre(n), b = q.absoluteBoundingBox; return cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height; };
const carry = []; // team notes and stamps to put back: { n, ax, ay, card, dx, dy }
if (old) {
  ox = old.x; oy = old.y;
  // Collect every connector attached to the old cards first, then remove each once: a connector
  // between two cards is listed on both, and reading a card's list after removing it throws.
  const conns = new Map();
  for (const n of old.findAll(() => true)) { let cs = []; try { cs = n.attachedConnectors || []; } catch (e) { /* not a connectable node */ } cs.forEach(c => conns.set(c.id, c)); }
  conns.forEach(c => { try { if (!c.removed) c.remove(); } catch (e) { /* already gone */ } });
  // Stickies lying over the map but left on the page belong to the map too (read reads them).
  const onTop = page.children.filter(n => n.type === 'STICKY' && within(n, old));
  if (!OPT.dropNotes) {
    const cards = [...old.findAll(n => n.type === 'SHAPE_WITH_TEXT' || n.type === 'STICKY'), ...onTop];
    const notes = [...old.findAll(n => n.type === 'STICKY'), ...onTop].filter(n => NOTE_FILLS.includes(hex(n)));
    const stamps = page.findAllWithCriteria({ types: ['STAMP'] }).filter(st => within(st, old));
    for (const n of [...notes, ...stamps]) {
      const b = n.absoluteBoundingBox, card = n.type === 'STAMP' ? cards.find(c => within(n, c)) : null;
      const cb = card && card.absoluteBoundingBox;
      carry.push({ n, ax: b.x, ay: b.y, card: card ? card.text.characters.trim() : null, dx: cb ? b.x - cb.x : 0, dy: cb ? b.y - cb.y : 0 });
      page.appendChild(n); n.x = b.x; n.y = b.y;
    }
  }
  // The others were read into the JSON as cards: they go with the old section.
  onTop.filter(n => !carry.some(c => c.n === n)).forEach(n => n.remove());
  old.remove();
} else if (page.children.length) {
  ox = Math.max(...page.children.map(n => n.x + n.width)) + 400;
  oy = Math.min(...page.children.map(n => n.y));
}

const root = figma.createSection();
page.appendChild(root);
root.name = M.title; root.x = ox; root.y = oy; root.fills = [{ type: 'SOLID', color: WHITE }];

function text(parent, str, font, size, color, x, y, w) {
  const t = figma.createText(); parent.appendChild(t);
  t.fontName = font; t.fontSize = size; t.fills = [{ type: 'SOLID', color }]; t.characters = str;
  if (w) { t.textAutoResize = 'HEIGHT'; t.resize(w, t.height); }
  t.x = x; t.y = y; return t;
}
const measurer = figma.createText();
// A FigJam shape keeps ~32 px of padding on each side and sets text at 150 % line height.
const SHAPE_PAD = 32;
measurer.fontName = F.m; measurer.fontSize = CARD_FS; measurer.lineHeight = { unit: 'PERCENT', value: 150 };
measurer.textAutoResize = 'HEIGHT'; measurer.resize(COL - SHAPE_PAD * 2, 20);
function card(parent, str, preset, x, y, name, w, fs) {
  w = w || COL; fs = fs || CARD_FS;
  const s = figma.createShapeWithText(); parent.appendChild(s);
  s.shapeType = 'ROUNDED_RECTANGLE';
  s.text.fontName = F.m; s.text.fontSize = fs; s.text.characters = str;
  try { s.text.textAlignHorizontal = 'LEFT'; } catch (e) { /* older FigJam: centred text */ }
  measurer.fontSize = fs; measurer.resize(w - SHAPE_PAD * 2, measurer.height); measurer.characters = str;
  s.resize(w, Math.ceil(measurer.height) + SHAPE_PAD * 2 + 4);
  s.fills = [{ type: 'SOLID', color: preset[0] }]; s.strokes = [{ type: 'SOLID', color: preset[1] }];
  s.text.fills = [{ type: 'SOLID', color: preset[2] }];
  s.x = x; s.y = y; s.name = name; return s;
}
function itemText(it) {
  let s = it.text;
  if (it.marks[0] === 'gap') s = `${L.marks.gap}: ${s}`;
  if (it.assumption) s = `(?) ${s}`;
  const extra = it.marks.slice(1).map(m => L.marks[m]);
  if (extra.length) s += ` (+ ${extra.join(', ')})`;
  return s;
}
const presetFor = (it, lane) => it.implicit ? P.implicit : it.marks[0] ? P[it.marks[0]] : lane.kind === 'platform' ? P.platform : P.action;

// Vectors: path data in root-local coordinates.
function vec(d, o) {
  const v = figma.createVector(); root.appendChild(v);
  v.vectorPaths = [{ windingRule: o.fill ? 'NONZERO' : 'NONE', data: d }];
  v.fills = o.fill ? [{ type: 'SOLID', color: o.fill }] : [];
  v.strokes = o.stroke ? [{ type: 'SOLID', color: o.stroke }] : [];
  if (o.stroke) { v.strokeWeight = 3; v.strokeJoin = 'ROUND'; if (o.dash) v.dashPattern = [10, 8]; }
  return v;
}
const circle = (cx, cy, r) => { const k = 0.5523 * r; return `M ${cx - r} ${cy} C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} C ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} C ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} Z`; };
function arrow(x0, y0, gx, y1, color, dash, name) {
  const r = 12, dir = y1 > y0 ? 1 : -1;
  const parts = [
    vec(`M ${x0} ${y0} L ${gx - r} ${y0} Q ${gx} ${y0} ${gx} ${y0 + dir * r} L ${gx} ${y1 - dir * r} Q ${gx} ${y1} ${gx - r} ${y1} L ${x0 + 12} ${y1}`, { stroke: color, dash }),
    vec(`M ${x0} ${y1} L ${x0 + 16} ${y1 - 8} L ${x0 + 16} ${y1 + 8} Z`, { fill: color }),
    vec(circle(x0, y0, 6), { fill: color }),
  ];
  try { const g = figma.group(parts, root); g.name = name; return g; } catch (e) { parts.forEach(p => { p.name = name; }); return parts[0]; }
}

// ---- header: title, meta, legend, how to use it in a session ----
let y = PAD;
const W = PAD * 2 + LABW + M.steps.length * (COL + GUT);
y += text(root, M.title, F.b, 44, DARK, PAD, y, W - PAD * 2).height + 12;
const meta = [M.scenario && `${L.scenario}: ${M.scenario}`, M.scope && `${L.scope}: ${M.scope}`, M.source && `${L.source}: ${M.source}`].filter(Boolean).join('   ·   ');
if (meta) y += text(root, meta, F.r, 20, MUTED, PAD, y, W - PAD * 2).height + 24;
const items = M.steps.flatMap(s => Object.values(s.cells).flat());
const usedMarks = ['gap', 'pain', 'manual', 'wait'].filter(m => items.some(it => it.marks.includes(m)));
// Legend: a small swatch of each card colour the map uses, then the arrow kinds.
let lx = PAD;
const legendY = y, SW = 36, legendH = SW, ay = legendY + SW / 2;
const kindsUsed = lane => M.steps.some(s => (s.cells[lane.id] || []).some(it => !it.marks.length && !it.implicit));
const swatches = [
  ...(M.lanes.some(l => l.kind !== 'platform' && kindsUsed(l)) ? [['action', P.action, L.legend.action]] : []),
  ...(M.lanes.some(l => l.kind === 'platform' && kindsUsed(l)) ? [['platform', P.platform, L.legend.platform]] : []),
  ...usedMarks.map(m => [m, P[m], L.legend[m]]),
];
for (const [key, preset, label] of swatches) {
  const sw = figma.createShapeWithText(); root.appendChild(sw);
  sw.shapeType = 'ROUNDED_RECTANGLE'; sw.resize(SW, SW); sw.x = lx; sw.y = legendY; sw.name = `legend ${key}`;
  sw.fills = [{ type: 'SOLID', color: preset[0] }]; sw.strokes = [{ type: 'SOLID', color: preset[1] }];
  const t = text(root, label, F.m, 16, DARK, lx + SW + 12, ay - 11);
  lx += SW + 12 + t.width + 36;
}
const hand = M.steps.flatMap(s => s.handoffs);
const legendArrows = [[hand.some(x => !x.missing), ARROW, false, L.legend.handoff], [hand.some(x => x.missing), MISS, true, L.legend.missing]];
for (const [on, color, dash, label] of legendArrows) {
  if (!on) continue;
  vec(`M ${lx} ${ay} L ${lx + 50} ${ay}`, { stroke: color, dash });
  vec(`M ${lx + 64} ${ay} L ${lx + 48} ${ay - 8} L ${lx + 48} ${ay + 8} Z`, { fill: color });
  const t = text(root, label, F.m, 16, DARK, lx + 76, ay - 11);
  lx += 76 + t.width + 36;
}
const anyAssumption = items.some(it => it.assumption);
if (anyAssumption) { const t = text(root, `(?)  ${L.legend.assumption}`, F.m, 16, DARK, lx, ay - 11); lx += t.width + 36; }
y = legendY + legendH + 24;
y += text(root, anyAssumption ? `${L.session} ${L.sessionAssume}` : L.session, F.r, 18, MUTED, PAD, y, W - PAD * 2).height + 40;

// ---- step headers ----
const colX = i => PAD + LABW + i * (COL + GUT);
let headH = 0;
const heads = M.steps.map((s, i) => card(root, `${i + 1}. ${s.name}${s.time ? `\n${s.time}` : ''}`, P.step, colX(i), y, `step ${i + 1}`, COL, 20));
heads.forEach(hd => { headH = Math.max(headH, hd.height); });
heads.forEach(hd => hd.resize(COL, headH));
y += headH + LGAP;

// ---- lanes ----
const abs = {}; // `${i}|${lane}|${j}` → card rect in root coords; `out ${i}-${k}` → label rect
function band(name, fill, label) {
  const sec = figma.createSection(); root.appendChild(sec);
  sec.name = name; sec.fills = [{ type: 'SOLID', color: fill }]; sec.x = PAD; sec.y = y;
  let ly = LPAD;
  if (label.kind) ly += text(sec, label.kind.toUpperCase(), F.b, 14, label.color, 28, ly).height + 4;
  ly += text(sec, label.name, F.b, 28, DARK, 28, ly, LABW - 60).height + 6;
  if (label.desc) ly += text(sec, label.desc, F.r, 16, MUTED, 28, ly, LABW - 60).height;
  return { sec, labelH: ly };
}
function finishBand(b, contentH) {
  const H = Math.max(contentH, b.labelH) + LPAD;
  b.sec.resize(W - PAD * 2, H);
  y += H + LGAP;
}
let cards = 0;
for (const lane of M.lanes) {
  const b = band(lane.name, SEC[lane.kind] || SEC.external, { kind: L.kinds[lane.kind], color: KC[lane.kind] || KC.external, name: lane.name, desc: lane.description });
  let maxH = 0;
  M.steps.forEach((s, i) => {
    let cy = LPAD;
    (s.cells[lane.id] || []).forEach((it, j) => {
      const c = card(b.sec, itemText(it), presetFor(it, lane), LABW + i * (COL + GUT), cy, `item ${i} ${lane.id} ${j}`);
      abs[`${i}|${lane.id}|${j}`] = { y: y + cy, h: c.height }; cy += c.height + GAP; cards++;
    });
    s.handoffs.forEach((hd, k) => {
      if (hd.from !== lane.id) return;
      const to = (M.lanes.find(l => l.id === hd.to) || {}).name || hd.to;
      const t = text(b.sec, `→ ${to}${hd.what ? ` · ${hd.what}` : ''}${hd.missing ? ` · ${L.missingWord}` : ''}`, F.sb, 15, hd.missing ? MISS : ARROW, LABW + i * (COL + GUT), cy + 2, COL - 24); // clear of the arrow's start dot
      t.name = `out ${i} ${k}`;
      abs[`out ${i}-${k}`] = { y: y + cy + 2, h: t.height }; cy += t.height + GAP;
    });
    maxH = Math.max(maxH, cy - GAP);
  });
  finishBand(b, maxH);
}
for (const [key, title, sub, preset] of [['pains', L.pains, L.painsSub, P.pain], ['opportunities', L.opps, L.oppsSub, P.opp]]) {
  if (!M.steps.some(s => s[key].length)) continue;
  const b = band(title, key === 'pains' ? SEC.pains : SEC.opps, { kind: sub, color: MUTED, name: title });
  let maxH = 0;
  M.steps.forEach((s, i) => {
    let cy = LPAD;
    s[key].forEach((x, j) => { const c = card(b.sec, x, preset, LABW + i * (COL + GUT), cy, `${key} ${i} ${j}`); cy += c.height + GAP; cards++; });
    maxH = Math.max(maxH, cy - GAP);
  });
  finishBand(b, maxH);
}
measurer.remove();

// ---- handoff arrows: own gutter track per overlapping span ----
let arrowsN = 0;
M.steps.forEach((s, i) => {
  const x0 = colX(i) + COL, taken = [], into = {}, seen = {};
  s.handoffs.forEach(hd => { const t = `${hd.to}|${hd.toItem}`; into[t] = (into[t] || 0) + 1; });
  s.handoffs.forEach((hd, k) => {
    const O = abs[`out ${i}-${k}`], B = abs[`${i}|${hd.to}|${hd.toItem}`];
    if (!O || !B) return;
    // Several arrows into one card enter it at different heights, so each head stays visible.
    const tk = `${hd.to}|${hd.toItem}`, nth = seen[tk] = (seen[tk] === undefined ? 0 : seen[tk] + 1);
    const mid = B.y + Math.min(B.h / 2, 36) + (nth - (into[tk] - 1) / 2) * 20;
    const y0 = Math.round(O.y + O.h / 2), y1 = Math.round(Math.max(B.y + 14, Math.min(B.y + B.h - 14, mid)));
    const a = Math.min(y0, y1), z = Math.max(y0, y1);
    let t = 0; while ((taken[t] || []).some(([c, d]) => a < d + 20 && c < z + 20)) t++;
    (taken[t] = taken[t] || []).push([a, z]);
    arrow(x0, y0, x0 + 28 + t * 22, y1, hd.missing ? MISS : ARROW, hd.missing, `handoff ${i} ${k} ${hd.from} ${hd.to}`);
    arrowsN++;
  });
});

root.resize(W, y - LGAP + PAD);

// Put the team's comment stickies back where they were, and each stamp back on its card.
let stampsOnCards = 0;
const newCards = root.findAll(n => n.type === 'SHAPE_WITH_TEXT' && /^item /.test(n.name));
for (const c of carry) {
  let ax = c.ax, ay2 = c.ay;
  const target = c.card && newCards.find(n => n.text.characters.trim() === c.card);
  if (target) { const b = target.absoluteBoundingBox; ax = b.x + Math.min(c.dx, b.width - 20); ay2 = b.y + Math.min(c.dy, b.height - 20); stampsOnCards++; }
  try { root.appendChild(c.n); c.n.x = ax - root.x; c.n.y = ay2 - root.y; } catch (e) { c.n.x = ax; c.n.y = ay2; }
}
return { rootId: root.id, pageId: page.id, replaced: !!old, size: [Math.round(root.width), Math.round(root.height)], cards, arrows: arrowsN, lanes: M.lanes.length, steps: M.steps.length,
  carriedOver: { notes: carry.filter(c => c.n.type === 'STICKY').length, stamps: carry.filter(c => c.n.type === 'STAMP').length, stampsOnCards } };
