// Runs INSIDE Figma through the use_figma tool, not in Node. figjam.cjs prepends
//   const M = <normalised map>; const RAW = <the map JSON as written>; const OPT = { page, rootId };
// Reads a board built by figjam-build.js back into map JSON, with what the team changed:
// edited, moved, added or deleted cards and stickies, deleted handoff arrows, connectors they
// drew between cards (new handoffs), stamps (dot votes) per item and other stickies (comments).
const L = M.L;
const page = figma.root.children.find(p => p.name === OPT.page);
if (!page) return { error: `no page named "${OPT.page}"` };
await figma.setCurrentPageAsync(page);
let root = OPT.rootId ? await figma.getNodeByIdAsync(OPT.rootId) : null;
if (!root || root.type !== 'SECTION') root = page.children.find(n => n.type === 'SECTION' && n.name === M.title) || null;
if (!root) return { error: `no section "${M.title}" on page "${OPT.page}"; pass --root <section id>` };

const R0 = root.absoluteBoundingBox;
const box = n => { const b = n.absoluteBoundingBox; return { x: b.x - R0.x, y: b.y - R0.y, w: b.width, h: b.height, cx: b.x - R0.x + b.width / 2, cy: b.y - R0.y + b.height / 2 }; };
const hex = n => { const f = (n.fills || [])[0]; if (!f || f.type !== 'SOLID') return ''; const c = v => Math.round(v * 255).toString(16).padStart(2, '0'); return (c(f.color.r) + c(f.color.g) + c(f.color.b)).toUpperCase(); };
// Card presets from figjam-build.js and FigJam sticky colours → mark.
const MARK_BY_FILL = { FFC2EC: 'gap', FFA8DB: 'gap', FFCDC2: 'pain', FFB8A8: 'pain', FFE0C2: 'manual', FFD3A8: 'manual', D9D9D9: 'wait', E6E6E6: 'wait' };
const NOTE_FILLS = { FFE299: 'yellow', A8DAFF: 'blue', D3BDFF: 'violet' };

const heads = root.children.filter(n => n.type === 'SHAPE_WITH_TEXT' && /^step \d+$/.test(n.name)).sort((a, b) => a.x - b.x);
if (!heads.length) return { error: 'no step headers (shapes named "step N") in the section' };
const cols = heads.map(n => box(n));
const colOf = cx => { let best = 0, d = Infinity; cols.forEach((c, i) => { const dd = Math.abs(cx - c.cx); if (dd < d) { d = dd; best = i; } }); return best; };

const bands = root.children.filter(n => n.type === 'SECTION').map(s => ({ s, b: box(s) }));
const bandName = s => s.name;
const laneByName = Object.fromEntries(M.lanes.map(l => [l.name, l.id]));
const rowOf = cy => (bands.find(({ b }) => cy >= b.y && cy <= b.y + b.h) || {}).s;

const votesFor = b => page.findAllWithCriteria({ types: ['STAMP'] }).filter(st => { const a = st.absoluteBoundingBox, cx = a.x - R0.x + a.width / 2, cy = a.y - R0.y + a.height / 2; return cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h; }).length;

function parse(str) {
  let s = str.trim(), assumption = false; const marks = [];
  if (s.startsWith('(?)')) { assumption = true; s = s.slice(3).trim(); }
  const gp = `${L.marks.gap}:`;
  if (s.startsWith(gp)) { marks.push('gap'); s = s.slice(gp.length).trim(); }
  const m = s.match(/\s*\(\+ ([^)]*)\)$/);
  const extra = [];
  if (m) { s = s.slice(0, m.index); m[1].split(',').map(x => x.trim()).forEach(x => { const k = Object.keys(L.marks).find(k => L.marks[k] === x); if (k) extra.push(k); }); }
  return { text: s, marks, extra, assumption };
}

const steps = heads.map(hd => { const [first, ...rest] = hd.text.characters.split('\n'); return { name: first.replace(/^\d+\.\s*/, ''), time: rest.join(' '), cells: {}, handoffs: [], pains: [], opportunities: [] }; });
const comments = [], unplaced = [];
const nodes = [...root.findAll(n => n.type === 'SHAPE_WITH_TEXT' || n.type === 'STICKY')]
  .filter(n => !/^step \d+$/.test(n.name) && !/^legend /.test(n.name));
const ITEM = new Map(); // node id → { step, lane, index } for connectors
const placed = nodes.map(n => ({ n, b: box(n) })).sort((a, b) => a.b.y - b.b.y);
for (const { n, b } of placed) {
  const sec = rowOf(b.cy), i = colOf(b.cx), str = n.text.characters.trim();
  if (!str) continue;
  const fill = hex(n), votes = votesFor(b);
  if (!sec) { unplaced.push({ text: str, step: i + 1 }); continue; }
  if (n.type === 'STICKY' && NOTE_FILLS[fill]) { comments.push({ text: str, step: i + 1, row: bandName(sec), color: NOTE_FILLS[fill], votes }); continue; }
  const name = bandName(sec);
  if (name === L.pains || name === L.opps) { steps[i][name === L.pains ? 'pains' : 'opportunities'].push(str); continue; }
  const lane = laneByName[name];
  if (!lane) { unplaced.push({ text: str, step: i + 1, row: name }); continue; }
  const p = parse(str), fm = MARK_BY_FILL[fill];
  const marks = [...new Set([...(fm ? [fm] : []), ...p.marks, ...p.extra])];
  const it = { text: p.text };
  if (marks.length) it.mark = marks.length === 1 ? marks[0] : marks;
  if (p.assumption) it.assumption = true;
  if (votes) it.votes = votes;
  if (n.type === 'STICKY') it.added = true;
  const cell = steps[i].cells[lane] = steps[i].cells[lane] || [];
  if (str.startsWith(`${L.receives}:`) && /^item /.test(n.name)) continue; // implicit item, rebuilt from the handoff
  ITEM.set(n.id, { step: i, lane, index: cell.length });
  cell.push(Object.keys(it).length === 1 ? it.text : it);
}

// Handoffs: arrows drawn by the build that still exist, plus connectors the team drew.
const groups = root.findAll(n => /^handoff \d+ \d+ /.test(n.name));
const kept = new Set(groups.map(g => g.name.split(' ').slice(1, 3).join(' ')));
(RAW.steps || []).forEach((s, i) => (s.handoffs || []).forEach((hd, k) => { if (kept.has(`${i} ${k}`) && steps[i]) steps[i].handoffs.push(hd); }));
const deletedHandoffs = (RAW.steps || []).flatMap((s, i) => (s.handoffs || []).filter((hd, k) => !kept.has(`${i} ${k}`)).map(hd => ({ step: i + 1, ...hd })));
const newHandoffs = [];
for (const c of page.findAllWithCriteria({ types: ['CONNECTOR'] })) {
  const a = ITEM.get(c.connectorStart.endpointNodeId), z = ITEM.get(c.connectorEnd.endpointNodeId);
  if (!a || !z || a.lane === z.lane) continue;
  const hd = { from: a.lane, to: z.lane, what: c.text.characters || '' };
  if (z.index) hd.toItem = z.index;
  if (c.dashPattern && c.dashPattern.length) hd.missing = true;
  steps[a.step].handoffs.push(hd); newHandoffs.push({ step: a.step + 1, ...hd });
}

// What changed, cell by cell (texts only; marks and order are in the map itself).
const txt = v => (typeof v === 'string' ? v : v.text);
const changes = [];
steps.forEach((s, i) => {
  const before = (RAW.steps || [])[i] || { cells: {} };
  const lanes = new Set([...Object.keys(before.cells || {}), ...Object.keys(s.cells)]);
  lanes.forEach(l => {
    const a = (before.cells[l] || []).map(txt), b = (s.cells[l] || []).map(txt);
    b.filter(x => !a.includes(x)).forEach(x => changes.push(`step ${i + 1}, ${l}: + ${x}`));
    a.filter(x => !b.includes(x)).forEach(x => changes.push(`step ${i + 1}, ${l}: − ${x}`));
  });
  ['pains', 'opportunities'].forEach(k => {
    const a = before[k] || [], b = s[k];
    b.filter(x => !a.includes(x)).forEach(x => changes.push(`step ${i + 1}, ${k}: + ${x}`));
    a.filter(x => !b.includes(x)).forEach(x => changes.push(`step ${i + 1}, ${k}: − ${x}`));
  });
  if (before.name && before.name !== s.name) changes.push(`step ${i + 1}: renamed "${before.name}" → "${s.name}"`);
});
steps.forEach(s => { if (!s.time) delete s.time; ['pains', 'opportunities', 'handoffs'].forEach(k => { if (!s[k].length) delete s[k]; }); });

const map = { ...RAW, steps };
return { rootId: root.id, map, changes, deletedHandoffs, newHandoffs, comments, unplaced };
