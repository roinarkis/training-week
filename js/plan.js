// Shared helpers: dates, text, plan queries.
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SHORT = DAYS.map(d => d.slice(0, 3));

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const dowOf = s => parseYmd(s).getDay();
export const fmtDate = s => parseYmd(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const clone = o => JSON.parse(JSON.stringify(o));
export const slug = n => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// "-" and "" both mean "nothing to show".
export const clean = v => { v = String(v ?? '').trim(); return v === '-' ? '' : v; };

export function dose(e) {
  const s = clean(e.sets), r = clean(e.reps);
  return s && r ? `${s} × ${r}` : (r || s);
}

export function detailLine(e) {
  const parts = [];
  const load = clean(e.load);
  if (load && load !== 'BW') parts.push(load);
  const rest = clean(e.rest);
  if (rest) parts.push(`rest ${rest}`);
  const note = clean(e.note);
  if (note) parts.push(note);
  return parts.join(' · ');
}

export const sessionSections = (day) => [...(day.morning || []), ...(day.evening || [])];

// Unique-by-name weighted exercises of one day, in plan order (morning then evening).
export function weightedList(day) {
  const seen = new Set(), out = [];
  for (const sec of sessionSections(day)) {
    for (const e of sec.entries) {
      if (e.type === 'exercise' && e.weighted && !seen.has(e.name)) { seen.add(e.name); out.push(e); }
    }
  }
  return out;
}

// The "parts" of a day = its blocks (Morning Routine, Hip Reset, Shoulder Rehab, Warm-up ...), morning first, then evening.
// Blocks whose names only differ after " - " count as one part. The log stores them as log.parts[date][key] = true.
export const chipTitle = t => String(t).split(' - ')[0];
export const partKey = (session, title) => `${session}|${chipTitle(title)}`;
export function dayParts(day) {
  const out = [], seen = new Set();
  for (const [session, secs] of [['m', day.morning || []], ['e', day.evening || []]]) {
    for (const s of secs) {
      const key = partKey(session, s.title);
      if (seen.has(key)) continue;
      seen.add(key); out.push({ session, key, title: chipTitle(s.title), color: s.color });
    }
  }
  return out;
}

export function emptyLog() { return { done: {}, jumps: [], weights: {}, reps: {}, body: {}, pullups: {}, pushups: {}, pullsReg: {}, hangs: {}, maxes: {}, parts: {}, creatine: {}, ticks: {} }; }

export function normalizeLog(l) {
  const o = emptyLog();
  if (l && typeof l === 'object') {
    if (l.done && typeof l.done === 'object') o.done = l.done;
    if (Array.isArray(l.jumps)) o.jumps = l.jumps;
    if (l.weights && typeof l.weights === 'object') o.weights = l.weights;
    if (l.reps && typeof l.reps === 'object') o.reps = l.reps;
    if (l.body && typeof l.body === 'object') o.body = l.body;
    for (const k of ['pullups', 'pushups', 'pullsReg', 'hangs', 'maxes', 'parts', 'creatine', 'ticks']) if (l[k] && typeof l[k] === 'object' && !Array.isArray(l[k])) o[k] = l[k];
  }
  return o;
}

export function normalizePlan(p) {
  if (!p || !Array.isArray(p.days) || p.days.length !== 7) return null;
  for (const d of p.days) { d.morning ||= []; d.evening ||= []; d.title ||= ''; d.subtitle ||= ''; d.tip ||= ''; d.accent ||= '#38bdf8'; }
  p.version ||= 1;
  return p;
}
