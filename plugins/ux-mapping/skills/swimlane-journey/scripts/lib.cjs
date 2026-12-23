// Shared by render-swimlane.cjs and figjam.cjs: reads a swimlane map (templates/swimlane.json),
// normalises it, validates it and holds the UI labels in each supported language.
const fs = require('fs');

// Known marks (legend order). An item keeps its marks in the order written: the first one sets
// its colour, the others are named on the card.
const MARKS = ['gap', 'pain', 'manual', 'wait'];
const KINDS = ['customer', 'staff', 'platform', 'external'];

const LABELS = {
  en: {
    step: 'Step', kinds: { customer: 'Customer', staff: 'Team', platform: 'Platform', external: 'External' },
    pains: 'Pain points', painsSub: 'between roles', opps: 'Opportunities', oppsSub: 'what to change',
    scenario: 'Scenario', scope: 'Scope', source: 'Based on',
    marks: { gap: 'Missing', pain: 'Pain', manual: 'Manual work', wait: 'Waiting' },
    legend: { gap: 'Missing: should happen, doesn\u2019t', pain: 'Pain', manual: 'Manual work', wait: 'Waiting',
      assumption: 'Assumption, to validate', handoff: 'Handoff between roles', missing: 'Missing handoff',
      action: 'What a role does', platform: 'What the platform does' },
    receives: 'Receives', missingWord: 'missing',
    session: 'In the session: dot-vote the 3 places that hurt most and add stickies where the map is wrong.',
    sessionAssume: 'Confirm or strike the (?) assumptions.',
  },
  uk: {
    step: 'Крок', kinds: { customer: 'Клієнт', staff: 'Команда', platform: 'Платформа', external: 'Зовнішні' },
    pains: 'Болі', painsSub: 'між ролями', opps: 'Можливості', oppsSub: 'що змінити',
    scenario: 'Сценарій', scope: 'Стан', source: 'На основі',
    marks: { gap: 'Бракує', pain: 'Біль', manual: 'Ручна робота', wait: 'Очікування' },
    legend: { gap: 'Бракує: мало б статися, але ні', pain: 'Біль', manual: 'Ручна робота', wait: 'Очікування',
      assumption: 'Припущення, перевірити', handoff: 'Передача між ролями', missing: 'Передачі бракує',
      action: 'Що робить роль', platform: 'Що робить платформа' },
    receives: 'Отримує', missingWord: 'бракує',
    session: 'На сесії: проголосуйте крапками за 3 найболючіші місця й додайте стікери там, де карта помиляється.',
    sessionAssume: 'Підтвердьте або закресліть припущення (?).',
  },
};

const list = v => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]);
const words = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;

function normItem(x) {
  const o = typeof x === 'string' ? { text: x } : { ...(x || {}) };
  const marks = [...list(o.mark), ...list(o.marks)];
  const it = { text: String(o.text || ''), marks: [...new Set(marks.filter(m => MARKS.includes(m)))], badMarks: marks.filter(m => !MARKS.includes(m)), assumption: !!o.assumption };
  // Kept from a board read-back: dot votes and cards the team added as stickies.
  if (Number.isInteger(o.votes) && o.votes > 0) it.votes = o.votes;
  if (o.added) it.added = true;
  return it;
}

// Returns { map, errors, warnings }. map: { title, scenario, scope, source, lang, L, lanes, steps }
// steps[i]: { name, time, cells: { laneId: [item] }, handoffs: [{ from, to, what, missing, toItem }], pains, opportunities }
function load(file) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  return normalise(raw);
}

function normalise(raw) {
  const errors = [], warnings = [];
  const lang = raw.lang || 'en';
  if (!LABELS[lang]) warnings.push(`no UI labels for lang "${lang}", using English labels (add them to scripts/lib.cjs)`);
  const L = LABELS[lang] || LABELS.en;
  const lanes = list(raw.lanes).map(l => ({ id: l.id, name: l.name || l.id, kind: l.kind, description: l.description || '' }));
  const ids = new Set(lanes.map(l => l.id));
  if (!lanes.length) errors.push('the map has no lanes');
  if (lanes.some(l => !l.id) || ids.size !== lanes.length) errors.push('every lane needs a unique id');
  lanes.forEach(l => { if (!KINDS.includes(l.kind)) errors.push(`lane "${l.name}": kind must be one of ${KINDS.join(' / ')}`); });
  const steps = list(raw.steps).map((s, i) => {
    const at = `step ${i + 1} "${s.name || ''}"`;
    const cells = {};
    Object.entries(s.cells || {}).forEach(([id, v]) => {
      if (!ids.has(id)) errors.push(`${at}: cells use unknown lane "${id}"`);
      cells[id] = list(v).map(normItem);
      cells[id].forEach(it => {
        it.badMarks.forEach(m => errors.push(`${at}: unknown mark "${m}" (use ${MARKS.join(' / ')})`));
        if (!it.text) errors.push(`${at}: an item in lane "${id}" has no text`);
        else if (words(it.text) > 8) warnings.push(`${at}: "${it.text}" has ${words(it.text)} words; keep items to 3–8`);
      });
      if (cells[id].length > 3) warnings.push(`${at}: lane "${id}" has ${cells[id].length} items; keep 3 or fewer per cell`);
    });
    const handoffs = list(s.handoffs).map(h => ({ from: h.from, to: h.to, what: h.what || '', missing: !!h.missing, toItem: Number.isInteger(h.toItem) ? h.toItem : 0 }));
    handoffs.forEach(h => {
      if (!ids.has(h.from) || !ids.has(h.to)) errors.push(`${at}: handoff ${h.from} → ${h.to} uses an unknown lane`);
      else if (h.from === h.to) errors.push(`${at}: handoff from a lane to itself`);
    });
    if (handoffs.length > 3) warnings.push(`${at}: ${handoffs.length} handoffs; more than 3 get crowded: split the step, or keep it if the team agreed to it in the session`);
    const pains = list(s.pains).map(String), opportunities = list(s.opportunities).map(String);
    if (pains.length > opportunities.length) warnings.push(`${at}: ${pains.length} pain(s) but ${opportunities.length} opportunit(ies); add one or a [TODO]`);
    return { name: s.name || `Step ${i + 1}`, time: s.time || '', cells, handoffs, pains, opportunities };
  });
  if (!steps.length) errors.push('the map has no steps');
  if (lanes.length && (lanes.length < 3 || lanes.length > 6)) warnings.push(`${lanes.length} lanes; 3–6 read best (see "Too many roles" in references/method.md)`);
  if (steps.length && (steps.length < 4 || steps.length > 7)) warnings.push(`${steps.length} steps; 4–7 read best (see "Long processes" in references/method.md)`);
  if (errors.length) return { errors, warnings };
  steps.forEach(s => Object.values(s.cells).forEach(c => c.forEach(it => { delete it.badMarks; if (!it.assumption) delete it.assumption; })));

  // A handoff into a cell where the receiving lane does nothing: add an implicit item so the
  // arrow has something to land on, and say so.
  steps.forEach((s, i) => s.handoffs.forEach(h => {
    const c = s.cells[h.to] = s.cells[h.to] || [];
    if (!c.length) {
      c.push({ text: `${L.receives}: ${h.what}`, marks: h.missing ? ['gap'] : [], assumption: false, implicit: true });
      warnings.push(`step ${i + 1}: handoff to "${h.to}", which does nothing at this step; added "${L.receives}: ${h.what}"`);
    }
    if (h.toItem >= c.length) { warnings.push(`step ${i + 1}: toItem ${h.toItem} is past the end of lane "${h.to}"; using its last item`); h.toItem = c.length - 1; }
  }));
  lanes.forEach(l => { if (!steps.some(s => (s.cells[l.id] || []).length)) warnings.push(`lane "${l.name}" does nothing in any step`); });

  const map = { title: raw.title || 'Swimlane journey map', scenario: raw.scenario || '', scope: raw.scope || '', source: raw.source || '', lang, L, lanes, steps };
  return { map, errors, warnings };
}

function summary(map) {
  const items = map.steps.flatMap(s => Object.values(s.cells).flat());
  const n = m => items.filter(it => it.marks.includes(m)).length;
  const ho = map.steps.flatMap(s => s.handoffs);
  const idle = map.lanes.map(l => [l.name, map.steps.map((s, i) => (s.cells[l.id] || []).length ? 0 : i + 1).filter(Boolean)]).filter(([, v]) => v.length);
  return [
    `${map.lanes.length} lanes × ${map.steps.length} steps · ${ho.length} handoffs (${ho.filter(h => h.missing).length} missing) · gap ${n('gap')} · pain ${n('pain')} · manual ${n('manual')} · wait ${n('wait')} · assumptions ${items.filter(it => it.assumption).length}`,
    idle.length ? 'empty cells: ' + idle.map(([nm, v]) => `${nm} (step ${v.join(', ')})`).join('; ') : '',
  ].filter(Boolean).join('\n');
}

function args(argv) {
  const out = {}; const a = argv.slice(2);
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); const v = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; out[k] = v; } else (out._ = out._ || []).push(a[i]);
  return out;
}

module.exports = { MARKS, KINDS, LABELS, load, normalise, summary, args, list };
