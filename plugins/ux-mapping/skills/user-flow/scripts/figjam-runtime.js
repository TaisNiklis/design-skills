// FigJam renderer for user flows. build-figjam.cjs prepends `const SPEC = {...}; const TARGET = {...};`
// and the result is passed as `code` to the Figma `use_figma` tool. Runs inside the Figma plugin
// sandbox: top-level await and return are allowed, no require/import.
// Styles come from the owner's legend (see references/legend.md). Keep both in sync.

const hex = s => { const n = parseInt(s.slice(1), 16); return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 }; };
const solid = (s, opacity) => [opacity == null ? { type: 'SOLID', color: hex(s) } : { type: 'SOLID', color: hex(s), opacity }];
const DASH = [16, 10];
const STYLE = {
  entry:        { label: 'Flow entry',                 shape: 'ELLIPSE',           w: 160, h: 160, fill: '#1E1E1E', stroke: '#242424', text: '#FFFFFF' },
  link:         { label: 'Link to another flow', shape: 'ELLIPSE',           w: 160, h: 160, fill: '#757575', stroke: null,      text: '#FFFFFF' },
  screen:       { label: 'Screen',                     shape: 'ROUNDED_RECTANGLE', w: 180, h: 140, fill: '#874FFF', stroke: null,      text: '#FFFFFF' },
  view:         { label: 'Screen state / overlay',     shape: 'ROUNDED_RECTANGLE', w: 180, h: 140, fill: '#FFFFFF', stroke: '#874FFF', text: '#000000', textOpacity: 0.8 },
  tab:          { label: 'Main tab / section',         shape: 'ROUNDED_RECTANGLE', w: 180, h: 80,  fill: '#FFFFFF', stroke: '#DCCCFF', text: '#000000', textOpacity: 0.8 },
  subtab:       { label: 'Sub tab / section',          shape: 'ROUNDED_RECTANGLE', w: 180, h: 80,  fill: '#FFFFFF', stroke: '#DCCCFF', text: '#000000', textOpacity: 0.8, dash: DASH },
  info:         { label: 'Info',                       shape: 'SQUARE',            w: 220, h: 140, fill: '#DCCCFF', stroke: '#874FFF', text: '#000000', textOpacity: 0.8, dash: DASH, detail: true },
  alert:        { label: 'Alert',                      shape: 'SQUARE',            w: 220, h: 140, fill: '#FFFFFF', stroke: '#F24822', text: '#000000', textOpacity: 0.8, dash: DASH, detail: true },
  notification: { label: 'Notification',               shape: 'SQUARE',            w: 220, h: 140, fill: '#C2E5FF', stroke: '#3DADFF', text: '#000000', textOpacity: 0.8, dash: DASH, detail: true },
  note:         { label: 'Note',                       shape: 'SQUARE',            w: 220, h: 140, fill: '#D9D9D9', stroke: '#A5A5A5', text: '#000000', textOpacity: 0.8, dash: DASH, detail: true },
};
const LINE = '#757575';
const GAP_X = 140, GAP_Y = 64, LANE_GAP = 220, PAD = 120;

const F = { family: 'Inter', style: 'Medium' }, FB = { family: 'Inter', style: 'Bold' };
await figma.loadFontAsync(F); await figma.loadFontAsync(FB);

// ---- target page --------------------------------------------------------------------------
let page;
if (TARGET.pageId) {
  page = await figma.getNodeByIdAsync(TARGET.pageId);
  if (!page || page.type !== 'PAGE') throw new Error('Page ' + TARGET.pageId + ' not found');
} else {
  const name = TARGET.pageName || ('User flow: ' + SPEC.title);
  page = figma.root.children.find(p => p.name === name) || (() => { const p = figma.createPage(); p.name = name; return p; })();
}
await figma.setCurrentPageAsync(page);

// Re-render: replace this flow's sections, keep their position.
let origin = null;
const removed = [];
for (const s of page.children.filter(n => n.type === 'SECTION' && (n.name === SPEC.title || n.name === SPEC.title + ' · legend'))) {
  // The legend sits at the top-left of the flow; without a legend the flow section is the anchor.
  if (s.name !== SPEC.title || !origin) origin = { x: s.x, y: s.y };
  removed.push(s.id); s.remove();
}
if (!origin) {
  const right = page.children.reduce((m, n) => Math.max(m, n.x + n.width), 0);
  origin = { x: page.children.length ? right + 400 : 0, y: 0 };
}

// ---- measuring ----------------------------------------------------------------------------
const M = figma.createText(); M.fontName = F; M.fontSize = 16;
// Set the text first, then switch to HEIGHT: otherwise the height of the previous, longer text can stick.
const textH = (t, w) => { M.textAutoResize = 'NONE'; M.resize(Math.max(1, w), 10); M.characters = t || ' '; M.textAutoResize = 'HEIGHT'; return M.height; };
const textW = t => { M.textAutoResize = 'WIDTH_AND_HEIGHT'; M.characters = t || ' '; return M.width; };

const N = SPEC.nodes;
for (const id in N) {
  const n = N[id], st = STYLE[n.type];
  if (st.shape === 'ELLIPSE') {
    let d = n.width || st.w;
    while (textH(n.text, d * 0.62 - 16) > d * 0.62 - 16 && d < 400) d += 10;
    n.w = n.h = d;
  } else {
    n.w = n.width || st.w;
    // Shapes keep ~32 px of inner padding per side; measure narrower and add room so text never clips.
    n.h = Math.max(st.h, Math.ceil(textH(n.text, n.w - 72) + 72));
  }
}

// ---- layout -------------------------------------------------------------------------------
const under = {}, beside = {};
for (const id in N) {
  if (N[id].under) (under[N[id].under] = under[N[id].under] || []).push(id);
  if (N[id].beside) (beside[N[id].beside] = beside[N[id].beside] || []).push(id);
}
const rel = {}; // position of each node's centre-top relative to its lane step's centre line
function lay(id, dx, dy) {
  const n = N[id];
  rel[id] = { dx, dy };
  let L = dx - n.w / 2, R = dx + n.w / 2, B = dy + n.h;
  let bx = dx + n.w / 2 + GAP_X;
  for (const c of beside[id] || []) {
    const r = lay(c, bx + N[c].w / 2, dy);
    L = Math.min(L, r.L); R = Math.max(R, r.R); B = Math.max(B, r.B); bx = r.R + GAP_X;
  }
  let y = dy + n.h + GAP_Y;
  for (const c of under[id] || []) {
    const r = lay(c, dx, y);
    L = Math.min(L, r.L); R = Math.max(R, r.R); B = Math.max(B, r.B); y = r.B + GAP_Y;
  }
  return { L, R, B };
}
const edgeBetween = (a, b) => (SPEC.edges || []).find(e => e.from === a && e.to === b);
const noteSide = nt => nt.side || (SPEC.lanes.some(l => l.steps.includes(nt.near)) ? 'top' : 'left');

const abs = {}; // absolute top-left inside the flow section
let laneTop = PAD;
const laneTitles = [];
for (const lane of SPEC.lanes) {
  const blocks = lane.steps.map(s => lay(s, 0, -N[s].h / 2));
  const half = Math.max(...lane.steps.map(s => N[s].h / 2));
  const hasTopNote = (SPEC.notes || []).some(nt => noteSide(nt) === 'top' && lane.steps.includes(nt.near));
  const titleRoom = lane.title ? 70 : 0;
  const center = laneTop + titleRoom + (hasTopNote ? 290 : 0) + half;
  let x = PAD, prevR = null;
  lane.steps.forEach((s, i) => {
    const b = blocks[i];
    let cx;
    if (i === 0) cx = x - b.L;
    else {
      const e = edgeBetween(lane.steps[i - 1], s) || edgeBetween(s, lane.steps[i - 1]);
      const gap = e && e.label ? Math.max(GAP_X + 40, textW(e.label) + 120) : GAP_X;
      cx = prevR + gap - b.L;
    }
    prevR = cx + b.R;
    const mark = id => { abs[id] = { x: cx + rel[id].dx - N[id].w / 2, y: center + rel[id].dy }; (under[id] || []).forEach(mark); (beside[id] || []).forEach(mark); };
    mark(s);
  });
  if (lane.title) laneTitles.push({ text: lane.title, x: PAD, y: laneTop });
  const bottom = center + Math.max(...blocks.map(b => b.B));
  laneTop = bottom + LANE_GAP;
}
M.remove();

// ---- draw ---------------------------------------------------------------------------------
const created = [];
function shape(parent, type, text, x, y, w, h) {
  const st = STYLE[type], s = figma.createShapeWithText();
  s.shapeType = st.shape;
  parent.appendChild(s);
  s.resize(w, h); s.x = x; s.y = y;
  s.fills = solid(st.fill);
  s.strokes = st.stroke ? solid(st.stroke) : [];
  s.strokeWeight = 4;
  s.dashPattern = st.dash || [];
  s.text.fontName = F; s.text.fontSize = 16;
  s.text.characters = text || '';
  s.text.fills = solid(st.text, st.textOpacity);
  if (st.detail) { try { s.text.textAlignHorizontal = 'LEFT'; } catch (_) {} }
  created.push(s.id);
  return s;
}
function connect(parent, start, end, label) {
  const c = figma.createConnector();
  parent.appendChild(c);
  c.connectorStart = start;
  c.connectorEnd = end;
  c.connectorLineType = 'ELBOWED';
  c.connectorStartStrokeCap = 'NONE'; c.connectorEndStrokeCap = 'ARROW_LINES';
  c.strokes = solid(LINE); c.strokeWeight = 4;
  if (label) {
    c.text.fontName = F; c.text.fontSize = 16; c.text.characters = label;
    c.text.fills = solid('#FFFFFF');
    // textBackground is a read-only sublayer: set its properties, not the object.
    c.textBackground.fills = solid(LINE);
    try { c.textBackground.cornerRadius = 6; } catch (_) {}
  }
  created.push(c.id);
  return c;
}
function text(parent, t, x, y, size, font) {
  const n = figma.createText(); parent.appendChild(n);
  n.fontName = font || FB; n.fontSize = size || 24; n.characters = t; n.x = x; n.y = y;
  n.fills = solid('#1E1E1E'); created.push(n.id); return n;
}
function fit(section) {
  // Pull everything inside (stickies on the left can start at a negative x), then hug the content.
  let l = Infinity, tp = Infinity;
  for (const ch of section.children) { l = Math.min(l, ch.x); tp = Math.min(tp, ch.y); }
  const sx = l < 48 ? 48 - l : 0, sy = tp < 48 ? 48 - tp : 0;
  if (sx || sy) for (const ch of section.children) { if (ch.type !== 'CONNECTOR') { ch.x += sx; ch.y += sy; } }
  let r = 0, b = 0;
  for (const ch of section.children) { r = Math.max(r, ch.x + ch.width); b = Math.max(b, ch.y + ch.height); }
  section.resize(r + PAD, b + PAD);
}

const sec = figma.createSection(); page.appendChild(sec);
sec.name = SPEC.title; sec.x = origin.x; sec.y = origin.y; sec.resize(1000, 1000);
sec.fills = solid('#F9F9F9');
created.push(sec.id);

const nodes = {};
for (const id in N) nodes[id] = shape(sec, N[id].type, N[id].text, abs[id].x, abs[id].y, N[id].w, N[id].h);
for (const t of laneTitles) text(sec, t.text, t.x, t.y, 24);
if (SPEC.goal || SPEC.persona) {
  const head = [SPEC.goal && 'Goal: ' + SPEC.goal, SPEC.persona && 'Persona: ' + SPEC.persona].filter(Boolean).join('\n');
  const t = text(sec, head, PAD, 0, 18, F); t.y = PAD - t.height - 24;
  if (t.y < 24) { const shift = 24 - t.y; for (const ch of sec.children) ch.y += shift; }
}

// Edges: explicit ones, plus parent → child for every `under` / `beside` node unless `link: false`.
const edges = (SPEC.edges || []).slice();
for (const id in N) {
  const p = N[id].under || N[id].beside;
  if (p && N[id].link !== false && !edges.some(e => e.from === p && e.to === id)) edges.push({ from: p, to: id });
}
for (const e of edges) {
  const a = nodes[e.from], b = nodes[e.to];
  let ma = 'AUTO', mb = 'AUTO';
  if (N[e.to].under === e.from) { ma = 'BOTTOM'; mb = 'TOP'; }
  else if (Math.abs((abs[e.from].y + N[e.from].h / 2) - (abs[e.to].y + N[e.to].h / 2)) < 2) {
    if (abs[e.to].x > abs[e.from].x) { ma = 'RIGHT'; mb = 'LEFT'; } else { ma = 'LEFT'; mb = 'RIGHT'; }
  }
  connect(sec, { endpointNodeId: a.id, magnet: e.magnetFrom || ma }, { endpointNodeId: b.id, magnet: e.magnetTo || mb }, e.label);
}

// Stickies: the designer's comments and assumptions.
for (const nt of SPEC.notes || []) {
  const target = abs[nt.near]; if (!target) continue;
  const st = figma.createSticky(); sec.appendChild(st);
  await figma.loadFontAsync(st.text.fontName);
  st.text.characters = nt.text;
  st.fills = solid('#FFE299');
  try { st.authorVisible = false; } catch (_) {}
  const side = noteSide(nt), n = N[nt.near];
  st.x = side === 'left' ? target.x - st.width - 40 : side === 'right' ? target.x + n.w + 40 : target.x + n.w / 2 - st.width / 2;
  st.y = side === 'top' ? target.y - st.height - 50 : side === 'bottom' ? target.y + n.h + 40 : target.y;
  if (nt.dx) st.x += nt.dx; if (nt.dy) st.y += nt.dy;
  created.push(st.id);
}
fit(sec);

// Legend: one sample of every node type used, plus a user-action chip and a comment sticky.
let legendId = null;
if (SPEC.legend !== false) {
  const lg = figma.createSection(); page.appendChild(lg);
  lg.name = SPEC.title + ' · legend'; lg.resize(1000, 400); lg.fills = solid('#FFFFFF');
  created.push(lg.id); legendId = lg.id;
  text(lg, 'Legend', 48, 40, 24);
  const used = Object.keys(STYLE).filter(t => SPEC.legend === 'all' || Object.values(N).some(n => n.type === t));
  let x = 48;
  const row = 140;
  for (const t of used) {
    const st = STYLE[t];
    const w = st.shape === 'ELLIPSE' ? 160 : 180, h = st.shape === 'ELLIPSE' ? 160 : 100;
    shape(lg, t, st.label, x, row + (st.shape === 'ELLIPSE' ? -30 : 0), w, h);
    x += w + 32;
  }
  connect(lg, { position: { x: x, y: row + 50 } }, { position: { x: x + 240, y: row + 50 } }, 'User action');
  const st = figma.createSticky(); lg.appendChild(st); await figma.loadFontAsync(st.text.fontName);
  st.text.characters = 'Comment, assumption or idea'; st.fills = solid('#FFE299');
  try { st.authorVisible = false; } catch (_) {}
  try { st.resize(160, 160); } catch (_) {}
  st.x = x + 300; st.y = row - 20; created.push(st.id);
  fit(lg);
  lg.x = origin.x; lg.y = origin.y;
  sec.y = origin.y + lg.height + 80;
}

return { pageId: page.id, pageName: page.name, sectionId: sec.id, legendSectionId: legendId, removedSectionIds: removed, createdCount: created.length, createdNodeIds: created };
