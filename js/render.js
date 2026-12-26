// Read-only views: Week overview and the seven day cards.
import { DAYS, SHORT, esc, dose, detailLine, ymd, partKey, dayParts } from './plan.js';
import { demoKey } from './demos.js';

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const glow = c => `style="--accent:${c};--glow:${rgba(c, 0.22)}"`;

export function cardHead(eyebrow, title, subtitle) {
  return `<div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1>` +
    (subtitle ? `<div class="sub">${esc(subtitle)}</div>` : '') + `<div class="bar"></div>`;
}
export { glow };

const chipTitle = t => String(t).split(' - ')[0];

// done = what was logged for this date (log.parts[date]); mark = show done / missed state (days up to today)
function chips(sections, session, done, mark) {
  const seen = new Set(), out = [];
  for (const s of sections) {
    const t = chipTitle(s.title);
    if (seen.has(t)) continue;
    seen.add(t);
    const ok = mark && done[partKey(session, s.title)];
    const cls = ok ? ' done' : (mark === 'past' ? ' miss' : '');
    out.push(`<span class="chip${cls}" style="background:${s.color}">${ok ? '✓ ' : ''}${esc(t)}</span>`);
  }
  return out.join('');
}

// The dates (yyyy-mm-dd) of this week, Sunday to Saturday, and what to show for each: 'past', 'today' or '' (future).
function weekDates() {
  const t = new Date(), s = new Date(t.getFullYear(), t.getMonth(), t.getDate() - t.getDay()), today = ymd(t);
  return Array.from({ length: 7 }, (_, i) => {
    const d = ymd(new Date(s.getFullYear(), s.getMonth(), s.getDate() + i));
    return { d, mark: d < today ? 'past' : (d === today ? 'today' : '') };
  });
}

export function weekHTML(plan, user, log) {
  const first = (user.name || '').split(' ')[0] || 'My';
  const wd = weekDates(), parts = (log && log.parts) || {};
  const doneOf = i => parts[wd[i].d] || {};
  const head = plan.days.map((d, i) => {
    const ps = dayParts(d), n = ps.filter(p => doneOf(i)[p.key]).length;
    const badge = wd[i].mark && ps.length && n ? `<div class="wk-ok${n === ps.length ? ' all' : ''}">${n === ps.length ? '✓ Done' : `✓ ${n}/${ps.length}`}</div>` : '';
    return `
    <div class="wk-h${wd[i].mark === 'today' ? ' today' : ''}" data-go="${DAYS[i].toLowerCase()}" style="border-top-color:${d.accent}">
      <div class="wk-d" style="color:${d.accent}">${SHORT[i]}</div><div class="wk-t">${esc(d.title)}</div>${badge}</div>`;
  }).join('');
  const row = (key, label, cls, free) => plan.days.map((d, i) => {
    const c = chips(d[key], key === 'morning' ? 'm' : 'e', doneOf(i), wd[i].mark);
    return `<div class="wk-c" data-go="${DAYS[i].toLowerCase()}">${c || `<span class="free">${free} 😴</span>`}</div>`;
  }).join('');
  return `
  <div class="card weekcard" data-fit="both" ${glow('#38bdf8')}>
    ${cardHead('Week overview', `${first}'s Training Week`, 'Sunday → Saturday · tap a day to open it')}
    <div class="wk">
      <div></div>${head}
      <div class="wk-l m">☀️ MORNING</div>${row('morning', '', 'm', 'Free morning')}
      <div class="wk-l e">🌙 EVENING</div>${row('evening', '', 'e', 'Free evening')}
    </div>
  </div>`;
}

function entryHTML(e, tk) {
  if (e.type === 'subtitle') {
    return `<div class="dnd-item sub-row" style="color:${e.color}">${esc(e.text)}</div>`;
  }
  const d = dose(e), det = detailLine(e);
  const dk = demoKey(e.name);
  const play = dk ? `<button class="demo" data-demo="${dk}" data-title="${esc(e.name)}" title="Watch how to do it" aria-label="Watch how to do ${esc(e.name)}">▶</button>` : '';
  const tick = tk ? `<button class="tick${tk.on[e.name] ? ' on' : ''}" data-tick="${esc(tk.sess + '|' + tk.title + '|' + e.name)}" data-date="${tk.date}" aria-label="Mark ${esc(e.name)} done">${tk.on[e.name] ? '✓' : ''}</button>` : '';
  return `<div class="dnd-item ex"><div class="ex-top"><span class="ex-n"><span class="drag" title="Drag to reorder">⠿</span>${tick}${play}${esc(e.name)}</span><span class="ex-d">${esc(d)}</span></div>` +
    (det ? `<div class="ex-det">${esc(det)}</div>` : '') + `</div>`;
}

function sectionHTML(s, sess, date, ticks, si) {
  const ex = s.entries.filter(e => e.type !== 'subtitle');
  const on = {}; ex.forEach(e => { if (ticks[sess + '|' + s.title + '|' + e.name]) on[e.name] = true; });
  const tk = { sess, title: s.title, date, on }, n = ex.filter(e => on[e.name]).length;
  const cnt = ex.length ? `<span class="blk-n${n === ex.length ? ' all' : ''}">${n}/${ex.length}</span>` : '';
  return `<div class="blk" data-sess="${sess}"><div class="blk-h" style="color:${s.color}"><i style="background:${s.color}"></i>${esc(s.title)}${cnt}</div>` +
    `<div class="elist" data-dnd="entries" data-si="${si}">` + s.entries.map(e => entryHTML(e, tk)).join('') + `</div></div>`;
}

const sizeOf = secs => secs.reduce((n, s) => n + 1 + s.entries.length, 0);

export function dayHTML(plan, i, wide, log) {
  const d = plan.days[i];
  const date = weekDates()[i].d, ticks = (log && log.ticks && log.ticks[date]) || {};
  const hasM = d.morning.length > 0, hasE = d.evening.length > 0;
  const box = (key, label, color, cols, secs) =>
    `<div class="sess" style="border-color:${color}"><div class="sess-h" style="color:${color}">${label}</div>` +
    `<div class="cols" style="column-count:${cols}">${secs.map((x, si) => sectionHTML(x, key, date, ticks, si)).join('')}</div></div>`;

  let body;
  if (!hasM && !hasE) {
    body = `<div class="rest">Nothing planned 😴</div>`;
  } else if (hasM && hasE) {
    const sm = sizeOf(d.morning), se = sizeOf(d.evening);
    let cm = 1, ce = 1;
    if (wide) {
      // 3 columns only when there are enough separate blocks to fill them (blocks can't split across columns)
      if (se >= sm) { ce = (se >= 24 && se >= 3 * sm && d.evening.length >= 6) ? 3 : 2; }
      else { cm = (sm >= 24 && sm >= 3 * se && d.morning.length >= 6) ? 3 : 2; }
    }
    body = `<div class="sessions" style="grid-template-columns:${cm}fr ${ce}fr">` +
      box('m', '☀️ Morning', '#fde68a', cm, d.morning) + box('e', '🌙 Evening', '#c4b5fd', ce, d.evening) + `</div>`;
  } else if (hasM) {
    body = `<div class="sessions one">${box('m', '☀️ Morning', '#fde68a', wide ? 2 : 1, d.morning)}</div>`;
  } else {
    body = `<div class="sessions one">${box('e', '🌙 Evening', '#c4b5fd', wide ? 2 : 1, d.evening)}</div>`;
  }
  const tip = d.tip ? `<div class="tip" style="border-left-color:${d.accent}"><b style="color:${d.accent}">Coach tip · </b>${esc(d.tip)}</div>` : '';
  const rb = (hasM || hasE) ? `<button class="btn reorder-btn" data-reorder>✏️ Edit order</button>` : '';
  return `<div class="card" data-fit="both" ${glow(d.accent)}>${cardHead(DAYS[i], d.title, d.subtitle)}${rb}<div class="reorder-hint">Hold the blue ⠿ strip, drag the exercise up or down, then tap Finish.</div>${body}${tip}</div>`;
}
