// ✓ Log, Lifts and Jumps tabs.
import { DAYS, SHORT, esc, ymd, parseYmd, dowOf, fmtDate, dose, weightedList, normalizeLog, clean, dayParts } from './plan.js';
import { cardHead, glow } from './render.js';

let ctx = null; // { getPlan, getLog, setLog, changed, toast, view }
const log = () => ctx.getLog();
const plan = () => ctx.getPlan();

const now = new Date();
const T = { wdate: ymd(now), partdate: ymd(now), cdate: ymd(now), month: new Date(now.getFullYear(), now.getMonth(), 1) };

const METRICS = [
  { key: 'standing', label: 'Standing jump', short: 'Standing', color: '#38bdf8' },
  { key: 'approach', label: 'Two-leg approach', short: 'Approach', color: '#a78bfa' },
  { key: 'max', label: 'Full effort - best', short: 'Full effort', color: '#f472b6' },
];
const CHEERS = ['Nice work! 💪', 'Another one done! 🔥', 'Beast mode! 🦾', 'Keep stacking days! 🧱', 'Proud of you! ⭐'];

// ---- small helpers ------------------------------------------------------------
const kg = v => (Number.isInteger(v) ? String(v) : String(+Number(v).toFixed(2)));
const sum = a => a.reduce((s, x) => s + (x || 0), 0);
const asNum = v => (v === '' || v == null ? null : Number(v));
const todayStr = () => ymd(new Date());
const accent = dow => plan().days[dow].accent;
const dayName = d => DAYS[dowOf(d)];
const sortedDates = obj => Object.keys(obj).sort();

function chart(pts, color, fmt = kg) {
  if (!pts.length) return '';
  const vs = pts.map(p => p.v), mn = Math.min(...vs), mx = Math.max(...vs), n = pts.length;
  const X = i => (n === 1 ? 50 : 7 + i * (86 / (n - 1)));
  const Y = v => (mx === mn ? 55 : 82 - ((v - mn) / (mx - mn)) * 50);
  const poly = pts.map((p, i) => `${(X(i) * 6).toFixed(1)},${(Y(p.v) * 1.8).toFixed(1)}`).join(' ');
  const step = Math.ceil(n / 12);
  const marks = pts.map((p, i) =>
    `<i class="dot" style="left:${X(i)}%;top:${Y(p.v)}%;background:${color}"></i>` +
    ((i % step === 0 || i === n - 1) ? `<b class="lbl" style="left:${X(i)}%;top:${Y(p.v)}%">${fmt(p.v)}</b>` : '')).join('');
  return `<div class="chart"><svg viewBox="0 0 600 180" preserveAspectRatio="none"><polyline points="${poly}" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>${marks}</div>`;
}
function spark(vals, color) {
  if (!vals.length) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), n = vals.length;
  const X = i => (n === 1 ? 60 : 4 + i * (112 / (n - 1)));
  const Y = v => (mx === mn ? 18 : 32 - ((v - mn) / (mx - mn)) * 28);
  const poly = vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 120 36" preserveAspectRatio="none"><polyline points="${poly}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` +
    (n === 1 ? `<circle cx="60" cy="18" r="3" fill="${color}"/>` : '') + `</svg>`;
}
const change = (c, unit = 'kg') => {
  if (c == null) return '-';
  const a = kg(Math.abs(+c.toFixed(2)));
  if (Math.abs(c) < 0.005) return `0 ${unit}`;
  return c < 0 ? `<span class="dn">▼ ${a} ${unit}</span>` : `<span class="up">▲ ${a} ${unit}</span>`;
};

// ---- history lookups --------------------------------------------------------------
function kgHistory(name) {
  return sortedDates(log().weights).filter(d => log().weights[d][name] != null).map(d => ({ d, v: Number(log().weights[d][name]) }));
}
function repsHistory(name) {
  const out = [];
  for (const d of sortedDates(log().reps)) {
    const a = log().reps[d][name];
    if (Array.isArray(a) && a.some(x => x != null)) out.push({ d, a, v: sum(a) });
  }
  return out;
}
const lastBefore = (hist, date) => { let r = null; for (const h of hist) if (h.d < date) r = h; return r; };
const maxBefore = (hist, date) => { const e = hist.filter(h => h.d < date).map(h => h.v); return e.length ? Math.max(...e) : null; };
const repsText = a => a.map(x => (x == null ? '-' : x)).join(' / ') + ` = ${sum(a)} reps`;

// ---- what I did: tick off each part (Morning Routine, Hip Reset, Shoulder Rehab, ...) of a day -------------
function partsCard() {
  const date = T.partdate, dow = dowOf(date), day = plan().days[dow], today = todayStr();
  const ps = dayParts(day), done = (log().parts || {})[date] || {};
  const n = ps.filter(p => done[p.key]).length;
  const group = (session, label) => {
    const list = ps.filter(p => p.session === session);
    if (!list.length) return '';
    return `<div class="part-h">${label}</div><div class="parts">${list.map(p => {
      const on = !!done[p.key];
      return `<button class="part${on ? ' on' : ''}" data-t="togglePart" data-key="${esc(p.key)}" style="--pc:${p.color}"><i>${on ? '✓' : ''}</i><span>${esc(p.title)}</span></button>`;
    }).join('')}</div>`;
  };
  const body = ps.length ? group('m', '☀️ Morning') + group('e', '🌙 Evening') : '<div class="empty">Nothing planned on this day 😴</div>';
  return `<h2>✅ What I did</h2>
    <div class="frow"><input type="date" id="pDate" value="${date}" max="${today}"><span class="dname" style="color:${accent(dow)}">${DAYS[dow]}</span>
      ${ps.length ? `<span class="u">${n}/${ps.length} done</span>` : ''}</div>
    ${body}
    ${ps.length ? `<div class="frow"><button class="btn ghost" data-t="allParts">Mark everything done</button>${n ? '<button class="btn ghost" data-t="noParts">Clear</button>' : ''}</div>` : ''}`;
}
function setParts(keys, on) {
  const L = log(), d = T.partdate;
  if (!L.parts) L.parts = {};
  const m = L.parts[d] || (L.parts[d] = {});
  for (const k of keys) { if (on) m[k] = true; else delete m[k]; }
  if (!Object.keys(m).length) delete L.parts[d];
  ctx.changed(); rerender('parts');
}
function togglePart(key) {
  const on = !((log().parts || {})[T.partdate] || {})[key];
  setParts([key], on);
  if (on) {
    const ps = dayParts(plan().days[dowOf(T.partdate)]), m = log().parts[T.partdate] || {};
    ctx.toast(ps.length && ps.every(p => m[p.key]) ? 'Everything done today! 🔥' : CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  }
}

// ---- creatine: did I take it this day? ----------------------------------------------------------------
function creatineCard() {
  const L = log(), cr = L.creatine || {}, today = todayStr(), date = T.cdate, taken = !!cr[date];
  const set = new Set(Object.keys(cr).filter(d => cr[d]));
  let streak = 0; const s = new Date();
  if (!set.has(ymd(s))) s.setDate(s.getDate() - 1);
  while (set.has(ymd(s))) { streak++; s.setDate(s.getDate() - 1); }
  const t = new Date(), prefix = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`;
  const month = [...set].filter(x => x.startsWith(prefix)).length;
  const strip = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ds = ymd(d), on = !!cr[ds];
    return `<button class="cday${on ? ' on' : ''}${ds === date ? ' sel' : ''}" data-t="creaDay" data-d="${ds}"><span>${SHORT[d.getDay()]}</span><b>${on ? '✓' : d.getDate()}</b></button>`;
  }).join('');
  return `<h2>💊 Creatine</h2>
    <div class="tiles3">
      <div class="tile"><div class="tv">🔥 ${streak}</div><div class="tl">Day streak</div></div>
      <div class="tile"><div class="tv">${month}</div><div class="tl">This month</div></div>
      <div class="tile"><div class="tv">${set.size}</div><div class="tl">Total days</div></div></div>
    <div class="cstrip">${strip}</div>
    <div class="frow"><input type="date" id="cDateCrea" value="${date}" max="${today}"><span class="dname" style="color:${accent(dowOf(date))}">${DAYS[dowOf(date)]}</span></div>
    <button class="btn full big creabtn${taken ? ' on' : ''}" data-t="creaToggle">${taken ? '✓ Took creatine' : 'Mark creatine taken'}${date === today ? ' today' : ' on ' + fmtDate(date)}</button>`;
}
function creatineSet(date, on) {
  const L = log();
  if (!L.creatine) L.creatine = {};
  if (on) L.creatine[date] = true; else delete L.creatine[date];
  T.cdate = date; ctx.changed(); rerender('creatine');
  ctx.toast(on ? `Creatine ✓ ${date === todayStr() ? 'today' : fmtDate(date)} 💊` : `Removed creatine from ${fmtDate(date)}`);
}

// ---- stats --------------------------------------------------------------------------
function statsHTML() {
  const set = new Set(Object.keys(log().done).filter(d => log().done[d]));
  let streak = 0; const d = new Date();
  if (!set.has(ymd(d))) d.setDate(d.getDate() - 1);
  while (set.has(ymd(d))) { streak++; d.setDate(d.getDate() - 1); }
  const t = new Date(), prefix = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`;
  const month = [...set].filter(x => x.startsWith(prefix)).length;
  return `<div class="tiles3">
    <div class="tile"><div class="tv">🔥 ${streak}</div><div class="tl">day streak</div></div>
    <div class="tile"><div class="tv">✅ ${month}</div><div class="tl">this month</div></div>
    <div class="tile"><div class="tv">🏆 ${set.size}</div><div class="tl">total days</div></div></div>`;
}

// ---- body weight --------------------------------------------------------------------
const bodyEntries = () => sortedDates(log().body).filter(d => log().body[d] != null).map(d => ({ d, v: Number(log().body[d]) }));
function bodyChange(es, daysAgo) {
  if (es.length < 2) return null;
  const c = new Date(); c.setDate(c.getDate() - daysAgo);
  const cutoff = ymd(c); let ref = null;
  for (const e of es.slice(0, -1)) if (e.d <= cutoff) ref = e;
  return ref ? es[es.length - 1].v - ref.v : null;
}
function bodyCard() {
  const es = bodyEntries(), last = es[es.length - 1];
  const tiles = last ? `<div class="tiles4">
    <div class="tile"><div class="tv">${kg(last.v)} kg</div><div class="tl">${last.d === todayStr() ? 'Today' : 'Latest · ' + fmtDate(last.d)}</div></div>
    <div class="tile"><div class="tv">${change(bodyChange(es, 7))}</div><div class="tl">7 days</div></div>
    <div class="tile"><div class="tv">${change(bodyChange(es, 30))}</div><div class="tl">30 days</div></div>
    <div class="tile"><div class="tv">${change(es.length > 1 ? last.v - es[0].v : null)}</div><div class="tl">since start</div></div></div>` : '';
  const hist = es.slice(-14).reverse().map(e => `<div class="hrow"><span>${fmtDate(e.d)} · ${SHORT[dowOf(e.d)]}</span><b>${kg(e.v)} kg</b><button class="x" data-t="delBody" data-d="${e.d}">✕</button></div>`).join('');
  return `<h2>⚖️ Body weight</h2>
    <div class="frow"><input type="date" id="bDate" value="${todayStr()}"><input type="number" id="bKg" step="0.1" inputmode="decimal" placeholder="${last ? kg(last.v) : 'kg'}"><button class="btn" data-t="saveBody">Save weight</button></div>
    ${tiles}${chart(es.slice(-30).map(e => ({ v: e.v })), '#34d399', v => v.toFixed(1))}
    <div class="hist">${hist}</div>`;
}

// ---- weights ------------------------------------------------------------------------
function weightsCard() {
  const date = T.wdate, dow = dowOf(date), day = plan().days[dow];
  const list = weightedList(day);
  T.wlist = list;
  const cur = log().weights[date] || {}, curReps = log().reps[date] || {};
  const rows = list.length ? list.map((e, i) => {
    const lk = lastBefore(kgHistory(e.name), date), lr = lastBefore(repsHistory(e.name), date);
    const parts = [dose(e)];
    if (clean(e.load)) parts.push(`plan ${clean(e.load)}`);
    if (lk) parts.push(`last ${kg(lk.v)} kg`);
    if (e.logSets > 0 && lr) parts.push(`last ${repsText(lr.a)}`);
    const sets = e.logSets > 0 ? `<div class="sets">${Array.from({ length: e.logSets }, (_, k) =>
      `<label>Set ${k + 1}<input type="number" step="1" inputmode="numeric" data-ri="${i}" data-si="${k}" value="${curReps[e.name]?.[k] ?? ''}" placeholder="${lr?.a[k] ?? ''}"></label>`).join('')}<span class="u">reps</span></div>` : '';
    return `<div class="wrow"><div class="wmain"><div class="wn">${esc(e.name)}</div><div class="wd">${esc(parts.filter(Boolean).join(' · '))}</div></div>
      <div class="wkg"><input type="number" step="0.5" inputmode="decimal" data-wi="${i}" value="${cur[e.name] ?? ''}" placeholder="${lk ? kg(lk.v) : ''}"><span class="u">kg</span></div>${sets}</div>`;
  }).join('') : `<div class="empty">No weighted exercises on this day 🧘</div>`;

  const dates = [...new Set([...sortedDates(log().weights), ...sortedDates(log().reps)])].sort().reverse().slice(0, 14);
  const hist = dates.map(d => {
    const bits = [];
    for (const [n, v] of Object.entries(log().weights[d] || {})) bits.push(`${esc(n)} ${kg(v)} kg`);
    for (const [n, a] of Object.entries(log().reps[d] || {})) bits.push(`${esc(n)} ${repsText(a)}`);
    return `<div class="hrow link" data-t="openWeights" data-d="${d}"><span class="hd">${fmtDate(d)} · ${SHORT[dowOf(d)]}</span><span class="hl">${bits.join(' · ')}</span><button class="x" data-t="delWeights" data-d="${d}">✕</button></div>`;
  }).join('');

  return `<h2>🏋️ Weights</h2>
    <div class="frow"><input type="date" id="wDate" value="${date}"><span class="dname" style="color:${accent(dow)}">${DAYS[dow]}</span></div>
    ${rows}
    ${list.length ? `<button class="btn full" data-t="saveWeights">Save weights</button>` : ''}
    <div class="hist">${hist}</div>`;
}

// ---- month calendar ------------------------------------------------------------------
function calCard() {
  const m = T.month, y = m.getFullYear(), mo = m.getMonth();
  const first = new Date(y, mo, 1).getDay(), dim = new Date(y, mo + 1, 0).getDate(), today = todayStr();
  const head = SHORT.map((s, i) => `<div class="ch" style="color:${accent(i)}">${s[0]}</div>`).join('');
  let cells = '';
  for (let i = 0; i < first; i++) cells += '<div></div>';
  for (let n = 1; n <= dim; n++) {
    const d = ymd(new Date(y, mo, n)), dow = new Date(y, mo, n).getDay(), done = log().done[d], fut = d > today;
    const st = done ? ` style="background:linear-gradient(135deg,${accent(dow)},${accent(dow)}99);color:#0b0f1a"` : (d === today ? ` style="border-color:${accent(dow)}"` : '');
    cells += `<button class="cd${done ? ' on' : ''}${d === today ? ' today' : ''}${fut ? ' fut' : ''}" ${fut ? 'disabled' : ''} data-t="toggleDay" data-d="${d}"${st}><span>${n}</span>${done ? '<b>✓</b>' : ''}</button>`;
  }
  return `<div class="calnav"><button class="x" data-t="calPrev">‹</button><h2>${m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><button class="x" data-t="calNext">›</button></div>
    <div class="cal">${head}${cells}</div><div class="hint">Tap a day to mark it ✓ · tap again to remove it</div>`;
}

// ---- jumps ---------------------------------------------------------------------------
const jumpSeries = key => [...log().jumps].filter(j => j[key] != null).sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id));
function jumpsCard() {
  const tiles = METRICS.map(m => {
    const s = jumpSeries(m.key);
    if (!s.length) return `<div class="mtile" style="--c:${m.color}"><div class="mt-l">${m.short}</div><div class="mt-b">-</div></div>`;
    const best = Math.max(...s.map(j => j[m.key])), lat = s[s.length - 1][m.key], prev = s.length > 1 ? s[s.length - 2][m.key] : null;
    return `<div class="mtile" style="--c:${m.color}"><div class="mt-l">${m.short}</div><div class="mt-b">${kg(best)} <small>cm PB</small></div>
      <div class="mt-s">Latest ${kg(lat)} cm${prev != null ? ' · ' + change(lat - prev, 'cm') : ''}</div>${spark(s.map(j => j[m.key]), m.color)}</div>`;
  }).join('');
  const rows = [...log().jumps].sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)).map(j =>
    `<div class="hrow"><span>${fmtDate(j.date)}</span><span class="hl">${METRICS.map(m => `${m.short} ${j[m.key] != null ? kg(j[m.key]) : '-'}`).join(' · ')}</span><button class="x" data-t="delJump" data-id="${j.id}">✕</button></div>`).join('');
  return `<h2>📏 Jump results</h2>
    <div class="frow wrap"><input type="date" id="jDate" value="${todayStr()}">
      ${METRICS.map(m => `<input type="number" step="0.5" inputmode="decimal" id="j_${m.key}" placeholder="${m.label} (cm)">`).join('')}
      <button class="btn" data-t="saveJump">Save results</button></div>
    <div class="mtiles">${tiles}</div><div class="hist">${rows}</div>`;
}

// ---- Log tab ---------------------------------------------------------------------------
// ---- Pull-up / bar-hang counters (only for accounts with the `pullups` role) -------------
// kind -> where it is stored in the log, an optional per-set exercise to fall back on, and the buttons.
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const KINDS = {
  chin: { key: 'pullups', title: '💪 Supinated pull-ups', color: '#f87171', sets: 'Supinated pull-ups (chin-ups)', unit: 'pull-ups', fmt: v => String(v),
    steps: [[-1, '−1'], [1, '+1'], [3, '+3'], [5, '+5']], ph: 'Set the exact total', max0: 8 },
  push: { key: 'pushups', title: '🔥 Push-ups', color: '#fb923c', sets: null, unit: 'push-ups', fmt: v => String(v),
    steps: [[-1, '−1'], [1, '+1'], [5, '+5'], [10, '+10']], ph: 'Set the exact total', max0: 0 },
  hang: { key: 'hangs', title: '⏱️ Bar hang time', color: '#38bdf8', sets: null, unit: 'hanging', fmt: mmss,
    steps: [[-30, '−30 s'], [30, '30 sec'], [60, '1 min'], [90, '1.5 min'], [120, '2 min']], ph: 'Set the exact total (seconds)', max0: 60 },
};
T.pd = {};
for (const k in KINDS) T.pd[k] = ymd(now);
const hasSets = (K, d) => !!(K.sets && log().reps[d] && Array.isArray(log().reps[d][K.sets]) && log().reps[d][K.sets].some(x => x != null));
const own = (K, d) => (log()[K.key] || {})[d];
// A day's total: what was counted on the counter, else the sum of the per-set reps from the weights form.
const cDay = (K, d) => (own(K, d) != null ? Number(own(K, d)) : (hasSets(K, d) ? sum(log().reps[d][K.sets]) : 0));
function cDates(K) {
  const s = new Set(Object.keys(log()[K.key] || {}));
  if (K.sets) for (const d of Object.keys(log().reps)) if (hasSets(K, d)) s.add(d);
  return [...s].sort();
}
// Best single set ever (one number per counter). Starting values come from KINDS[...].max0 until you save your own.
const maxOf = kind => { const m = (log().maxes || {})[kind]; return m && m.v != null ? m : { v: KINDS[kind].max0, d: null }; };
function maxSave(kind) {
  const K = KINDS[kind], el = $('mx-' + kind), raw = String(el.value || '').trim();
  let v = null;
  if (kind === 'hang' && raw.includes(':')) { const [m, sec] = raw.split(':'); v = Number(m) * 60 + Number(sec); } else v = asNum(raw);
  if (v == null || !(v >= 0) || Number.isNaN(v)) { ctx.toast(kind === 'hang' ? 'Enter the time, e.g. 1:15 or 75 seconds' : 'Enter your best single set'); return; }
  v = Math.round(v);
  const prev = maxOf(kind).v;
  if (!log().maxes) log().maxes = {};
  log().maxes[kind] = { v, d: todayStr() }; ctx.changed(); rerender(kind);
  ctx.toast(v > prev ? `New record! 🏆 ${K.fmt(v)} in one set` : `Max in one set: ${K.fmt(v)}`);
}
const weekStartStr = () => { const t = new Date(); t.setDate(t.getDate() - t.getDay()); return ymd(t); };

function counterCard(kind) {
  const K = KINDS[kind], F = K.fmt;
  const today = todayStr(), d = T.pd[kind], dates = cDates(K), vals = dates.map(x => cDay(K, x));
  const cur = cDay(K, d), fromSets = own(K, d) == null && hasSets(K, d);
  const best = vals.length ? Math.max(...vals) : 0, total = sum(vals), ws = weekStartStr();
  const week = sum(dates.filter(x => x >= ws && x <= today).map(x => cDay(K, x)));
  const hist = [...dates].reverse().slice(0, 14).map(x => {
    const v = cDay(K, x);
    return `<div class="hrow link" data-t="openC" data-k="${kind}" data-d="${x}"><span>${fmtDate(x)} · ${SHORT[dowOf(x)]}</span><b>${F(v)}${v === best && best > 0 ? ' 🏆' : ''}</b>` +
      (own(K, x) != null ? `<button class="x" data-t="delC" data-k="${kind}" data-d="${x}">✕</button>` : '<span class="u">from sets</span>') + `</div>`;
  }).join('');
  const btns = K.steps.map(([n, l]) => `<button class="btn${n < 0 ? ' ghost' : ''}" data-t="cAdd" data-k="${kind}" data-n="${n}">${l}</button>`).join('');
  return `<h2>${K.title}</h2>
    <div class="tiles4">
      <div class="tile"><div class="tv">${F(cDay(K, today))}</div><div class="tl">Today</div></div>
      <div class="tile"><div class="tv">${F(week)}</div><div class="tl">This week</div></div>
      <div class="tile"><div class="tv">${F(best)}</div><div class="tl">Best day</div></div>
      <div class="tile"><div class="tv">${F(total)}</div><div class="tl">All time · ${dates.length} days</div></div></div>
    <div class="maxrow"><div class="maxv">🏆 Max in one set <b>${F(maxOf(kind).v)}</b>${maxOf(kind).d ? ` <span class="u">· set ${fmtDate(maxOf(kind).d)}</span>` : ''}</div>
      <input type="text" id="mx-${kind}" inputmode="${kind === 'hang' ? 'text' : 'numeric'}" placeholder="${kind === 'hang' ? 'New max, e.g. 1:15' : 'New max'}"><button class="btn ghost" data-t="cMax" data-k="${kind}">Save max</button></div>
    <div class="frow"><input type="date" id="cDate-${kind}" data-k="${kind}" value="${d}" max="${today}"><span class="dname" style="color:${accent(dowOf(d))}">${DAYS[dowOf(d)]}</span></div>
    <div class="pull-main"><div class="pull-n">${F(cur)}</div><div class="pull-l">${d === today ? K.unit + ' today' : K.unit + ' on ' + fmtDate(d)}${fromSets ? ' · from your set log' : ''}</div></div>
    <div class="pull-btns">${btns}</div>
    <div class="frow"><input type="number" id="cSet-${kind}" min="0" step="1" inputmode="numeric" placeholder="${K.ph}"><button class="btn ghost" data-t="cSet" data-k="${kind}">Set total</button></div>
    ${chart(vals.slice(-14).map(v => ({ v })), K.color, F)}
    <div class="hist pull-hist">${hist}</div>`;
}

export function logHTML(user) {
  return `<div class="card" data-fit="width" ${glow('#34d399')}>
    ${cardHead('Log', 'My Tracker', 'Weights · body weight · jumps · training days')}
    <div id="c-stats">${statsHTML()}</div>
    <div class="cards">
      <section class="pan full" id="c-creatine">${creatineCard()}</section>
      ${ctx.hasPullups() ? Object.keys(KINDS).map(k => `<section class="pan full" id="c-${k}">${counterCard(k)}</section>`).join('') : ''}
      <section class="pan full" id="c-body">${bodyCard()}</section>
      <section class="pan full" id="c-weights">${weightsCard()}</section>
      <section class="pan" id="c-cal">${calCard()}</section>
      <section class="pan" id="c-jumps">${jumpsCard()}</section>
    </div>
    <div class="foot-actions"><button class="btn ghost" data-t="export">💾 Export</button>
      <button class="btn ghost" data-t="import">Import</button><input type="file" id="importFile" accept="application/json,.json" hidden>
      <span id="logStatus" class="status"></span></div>
  </div>`;
}

const R = { creatine: creatineCard, parts: partsCard, stats: statsHTML, body: bodyCard, weights: weightsCard, cal: calCard, jumps: jumpsCard, chin: () => counterCard('chin'), push: () => counterCard('push'), hang: () => counterCard('hang') };
function rerender(...ids) { for (const id of ids) { const el = document.getElementById('c-' + id); if (el) el.innerHTML = R[id](); } }

// ---- Lifts tab -------------------------------------------------------------------------
export function liftsHTML() {
  const L = log();
  const planOrder = [];
  for (const d of plan().days) for (const e of weightedList(d)) if (!planOrder.includes(e.name)) planOrder.push(e.name);
  const all = new Set(); for (const d of Object.keys(L.weights)) for (const n of Object.keys(L.weights[d])) all.add(n);
  const names = [...planOrder.filter(n => all.has(n)), ...[...all].filter(n => !planOrder.includes(n)).sort()];
  const repNames = new Set(); for (const d of Object.keys(L.reps)) for (const n of Object.keys(L.reps[d])) repNames.add(n);

  const rowsFor = (hist, best, fmt) => [...hist].reverse().map(h => `<div class="hrow"><span>${fmtDate(h.d)} · ${SHORT[dowOf(h.d)]}</span><b>${fmt(h)}${h === best ? ' 🏆' : ''}</b></div>`).join('');
  const card = (title, count, hist, fmt, color) => {
    const vals = hist.map(h => h.v), best = hist.find(h => h.v === Math.max(...vals)), last = hist[hist.length - 1];
    return `<div class="lcard" style="border-top-color:${color}"><div class="lc-h"><b>${esc(title)}</b><span>${count} session${count === 1 ? '' : 's'}</span></div>
      <div class="tiles3"><div class="tile"><div class="tv">${fmt(best)}</div><div class="tl">Best</div></div>
      <div class="tile"><div class="tv">${fmt(last)}</div><div class="tl">Latest</div></div>
      <div class="tile"><div class="tv">${hist.length > 1 ? change(last.v - hist[0].v, fmt === fmtKg ? 'kg' : 'reps') : '-'}</div><div class="tl">Since start</div></div></div>
      ${chart(hist.map(h => ({ v: h.v })), color)}<div class="hist">${rowsFor(hist, best, fmt)}</div></div>`;
  };
  const fmtKg = h => `${kg(h.v)} kg`, fmtReps = h => `${h.a.map(x => (x == null ? '-' : x)).join(' / ')} = ${h.v} reps`;
  const cards = names.map(n => { const h = kgHistory(n); return card(n, h.length, h, fmtKg, accent(dowOf(h[h.length - 1].d))); });
  for (const n of repNames) { const h = repsHistory(n); if (h.length) cards.push(card(`${n} · reps`, h.length, h, h2 => `${h2.v} reps`, accent(dowOf(h[h.length - 1].d)))); }

  const dates = [...new Set([...Object.keys(L.weights), ...Object.keys(L.reps)])].sort().reverse();
  const sessions = dates.map(d => {
    const items = [];
    const rr = L.reps[d] || {};
    for (const [n, v] of Object.entries(L.weights[d] || {})) {
      items.push(`<div class="si"><span>${esc(n)}</span><b>${kg(v)} kg${Array.isArray(rr[n]) ? ' · ' + repsText(rr[n]) : ''}</b></div>`);
    }
    for (const [n, a] of Object.entries(rr)) if (!(L.weights[d] || {})[n]) items.push(`<div class="si"><span>${esc(n)}</span><b>${repsText(a)}</b></div>`);
    return `<div class="sess-card"><div class="sc-h"><span style="color:${accent(dowOf(d))}">${fmtDate(d)} · ${DAYS[dowOf(d)]}</span><button class="x" data-t="delSession" data-d="${d}">✕</button></div><div class="sc-b">${items.join('')}</div></div>`;
  }).join('');

  const body = cards.length
    ? `<h2 class="sec-t">By exercise</h2><div class="lgrid">${cards.join('')}</div><h2 class="sec-t">All sessions</h2><div class="sgrid">${sessions}</div>`
    : `<div class="empty">No weights logged yet - log them in the ✓ Log tab 🏋️</div>`;
  return `<div class="card" data-fit="width" ${glow('#fb923c')}>${cardHead('Lifts', 'My Lifts', 'Every weight you logged · per exercise and per session')}${body}</div>`;
}

// ---- Jumps tab ---------------------------------------------------------------------------
export function jumpsHTML() {
  const cards = METRICS.map(m => {
    const s = jumpSeries(m.key); if (!s.length) return '';
    const vals = s.map(j => j[m.key]), best = Math.max(...vals), bestJ = s.find(j => j[m.key] === best), lat = s[s.length - 1];
    return `<div class="lcard" style="border-top-color:${m.color}"><div class="lc-h"><b>${m.label}</b><span>${s.length} result${s.length === 1 ? '' : 's'}</span></div>
      <div class="tiles3"><div class="tile"><div class="tv">${kg(best)} cm</div><div class="tl">Best</div></div>
      <div class="tile"><div class="tv">${fmtDate(bestJ.date)}</div><div class="tl">Best on</div></div>
      <div class="tile"><div class="tv">${kg(lat[m.key])} cm</div><div class="tl">Latest</div></div></div>${chart(vals.map(v => ({ v })), m.color)}</div>`;
  }).join('');
  const bests = {}, firstBest = {};
  for (const m of METRICS) { const s = jumpSeries(m.key); if (s.length) { bests[m.key] = Math.max(...s.map(j => j[m.key])); firstBest[m.key] = s.find(j => j[m.key] === bests[m.key]); } }
  const rows = [...log().jumps].sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)).map(j =>
    `<tr><td>${fmtDate(j.date)}</td>${METRICS.map(m => `<td>${j[m.key] != null ? kg(j[m.key]) + (firstBest[m.key] === j ? ' 🏆' : '') : '-'}</td>`).join('')}</tr>`).join('');
  const body = log().jumps.length
    ? `<div class="lgrid">${cards}</div><h2 class="sec-t">All results</h2><table class="jt"><tr><th>Date</th><th>Standing</th><th>Approach</th><th>Full effort</th></tr>${rows}</table>`
    : `<div class="empty">No jumps logged yet - log them in the ✓ Log tab 🚀</div>`;
  return `<div class="card" data-fit="width" ${glow('#f472b6')}>${cardHead('Jumps', 'My Jumps', 'Every result · personal bests · progress')}${body}</div>`;
}

// ---- actions ---------------------------------------------------------------------------------
const $ = id => document.getElementById(id);

function saveBody() {
  const v = asNum($('bKg').value), d = $('bDate').value;
  if (!d || v == null || !(v > 0)) { ctx.toast('Enter a date and a weight'); return; }
  log().body[d] = v; ctx.changed(); rerender('body'); ctx.toast('Weight saved! ⚖️');
}

function saveWeights() {
  const date = T.wdate, list = T.wlist || [], L = log(), root = $('c-weights');
  const w = { ...(L.weights[date] || {}) }, r = { ...(L.reps[date] || {}) }, pbs = [];
  list.forEach((e, i) => {
    const raw = root.querySelector(`[data-wi="${i}"]`).value;
    delete w[e.name]; delete r[e.name];
    if (raw !== '') {
      const v = Number(raw), prev = maxBefore(kgHistory(e.name), date);
      w[e.name] = v; if (prev != null && v > prev) pbs.push(e.name);
    }
    if (e.logSets > 0) {
      const arr = []; let any = false;
      for (let k = 0; k < e.logSets; k++) {
        const x = root.querySelector(`[data-ri="${i}"][data-si="${k}"]`).value;
        arr.push(x === '' ? null : Math.round(Number(x))); if (x !== '') any = true;
      }
      if (any) { r[e.name] = arr; const prev = maxBefore(repsHistory(e.name), date); if (prev != null && sum(arr) > prev) pbs.push(e.name + ' reps'); }
    }
  });
  if (Object.keys(w).length) L.weights[date] = w; else delete L.weights[date];
  if (Object.keys(r).length) L.reps[date] = r; else delete L.reps[date];
  ctx.changed(); rerender('weights', 'pull');
  ctx.toast(pbs.length ? `New PB! 🏆 ${pbs.join(', ')}` : 'Weights saved! 🏋️');
}

function saveJump() {
  const date = $('jDate').value, entry = { id: Date.now(), date, standing: null, approach: null, max: null };
  let any = false;
  for (const m of METRICS) { const v = asNum($('j_' + m.key).value); if (v != null && v > 0) { entry[m.key] = v; any = true; } }
  if (!date || !any) { ctx.toast('Enter a date and at least one jump'); return; }
  const pbs = METRICS.filter(m => {
    if (entry[m.key] == null) return false;
    const earlier = log().jumps.filter(j => j[m.key] != null).map(j => j[m.key]);
    return earlier.length && entry[m.key] > Math.max(...earlier);
  }).map(m => m.short);
  log().jumps.push(entry); ctx.changed(); rerender('jumps');
  ctx.toast(pbs.length ? `New personal best! 🏆 ${pbs.join(', ')}` : 'Jump results saved! 🚀');
}

function toggleDay(d) {
  const L = log();
  if (L.done[d]) { delete L.done[d]; ctx.toast(`Removed ✓ from ${fmtDate(d)}`); rerender('stats', 'cal'); ctx.changed(); return; }
  L.done[d] = true;
  ctx.toast(CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  const has = weightedList(plan().days[dowOf(d)]).length > 0;
  if (has) T.wdate = d;
  ctx.changed(); rerender('stats', 'cal', ...(has ? ['weights'] : []));
  if (has) $('c-weights')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function counterSave(kind, n, d) {
  const K = KINDS[kind];
  n = Math.max(0, Math.round(n));
  const others = cDates(K).filter(x => x !== d).map(x => cDay(K, x)), prev = others.length ? Math.max(...others) : 0;
  if (!log()[K.key]) log()[K.key] = {};
  log()[K.key][d] = n; ctx.changed(); rerender(kind);
  const when = d === todayStr() ? 'today' : 'on ' + fmtDate(d);
  const what = kind === 'hang' ? `${mmss(n)} hanging` : `${n} pull-up${n === 1 ? '' : 's'}`;
  ctx.toast(n > prev && prev > 0 ? `New best day! 🏆 ${what}` : `${what} ${when} 💪`);
}
function counterSetFromInput(kind) {
  const v = asNum($('cSet-' + kind).value);
  if (v == null || !(v >= 0)) { ctx.toast(kind === 'hang' ? 'Enter the total seconds' : 'Enter the total number of pull-ups'); return; }
  counterSave(kind, v, T.pd[kind]);
}

function exportLog() {
  const blob = new Blob([JSON.stringify(log(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `training-backup-${todayStr()}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importLog(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { ctx.toast('⚠️ Not a valid JSON file'); return; }
  if (!data || typeof data.done !== 'object' || data.done === null || Array.isArray(data.done) || !Array.isArray(data.jumps)) {
    ctx.toast('⚠️ This is not a training backup'); return;
  }
  const n = normalizeLog(data);
  if (!confirm(`Replace your whole log with this file?\n\n${Object.keys(n.done).length} ✓ days · ${n.jumps.length} jumps · ${Object.keys(n.weights).length} weight sessions · ${Object.keys(n.body).length} weigh-ins`)) return;
  ctx.setLog(n); ctx.changed();
  ctx.refresh(); ctx.toast('Imported ✅');
}

export function init(view, c) {
  ctx = c;
  view.addEventListener('click', e => {
    const el = e.target.closest('[data-t]'); if (!el || !view.contains(el)) return;
    const t = el.dataset.t, d = el.dataset.d;
    if (t === 'saveBody') saveBody();
    else if (t === 'delBody') { if (confirm('Delete this weigh-in?')) { delete log().body[d]; ctx.changed(); rerender('body'); } }
    else if (t === 'saveWeights') saveWeights();
    else if (t === 'delWeights') { e.stopPropagation(); if (confirm(`Delete all weights logged on ${fmtDate(d)}?`)) { delete log().weights[d]; delete log().reps[d]; ctx.changed(); rerender('weights'); } }
    else if (t === 'openWeights') { T.wdate = d; rerender('weights'); $('c-weights').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (t === 'calPrev') { T.month = new Date(T.month.getFullYear(), T.month.getMonth() - 1, 1); rerender('cal'); }
    else if (t === 'calNext') { T.month = new Date(T.month.getFullYear(), T.month.getMonth() + 1, 1); rerender('cal'); }
    else if (t === 'toggleDay') toggleDay(d);
    else if (t === 'togglePart') togglePart(el.dataset.key);
    else if (t === 'creaToggle') creatineSet(T.cdate, !(log().creatine || {})[T.cdate]);
    else if (t === 'creaDay') creatineSet(d, !(log().creatine || {})[d]);
    else if (t === 'allParts') setParts(dayParts(plan().days[dowOf(T.partdate)]).map(p => p.key), true);
    else if (t === 'noParts') setParts(dayParts(plan().days[dowOf(T.partdate)]).map(p => p.key), false);
    else if (t === 'saveJump') saveJump();
    else if (t === 'delJump') { if (confirm('Delete this jump result?')) { log().jumps = log().jumps.filter(j => String(j.id) !== el.dataset.id); ctx.changed(); rerender('jumps'); } }
    else if (t === 'delSession') { if (confirm(`Delete everything logged on ${fmtDate(d)}?`)) { delete log().weights[d]; delete log().reps[d]; ctx.changed(); ctx.refresh(); } }
    else if (t === 'cAdd') { const k = el.dataset.k; counterSave(k, cDay(KINDS[k], T.pd[k]) + Number(el.dataset.n), T.pd[k]); }
    else if (t === 'cSet') counterSetFromInput(el.dataset.k);
    else if (t === 'cMax') maxSave(el.dataset.k);
    else if (t === 'openC') { const k = el.dataset.k; T.pd[k] = d; rerender(k); }
    else if (t === 'delC') { e.stopPropagation(); const k = el.dataset.k; if (confirm(`Remove this count for ${fmtDate(d)}?`)) { delete log()[KINDS[k].key][d]; ctx.changed(); rerender(k); } }
    else if (t === 'export') exportLog();
    else if (t === 'import') $('importFile').click();
  });
  view.addEventListener('change', e => {
    if (e.target.id === 'cDateCrea' && e.target.value) { T.cdate = e.target.value; setTimeout(() => rerender('creatine'), 0); }
    else if (e.target.id === 'pDate' && e.target.value) { T.partdate = e.target.value; setTimeout(() => rerender('parts'), 0); }
    else if (e.target.id === 'wDate' && e.target.value) { T.wdate = e.target.value; setTimeout(() => rerender('weights'), 0); }
    else if (e.target.dataset.k && e.target.id.startsWith('cDate-') && e.target.value) { const k = e.target.dataset.k; T.pd[k] = e.target.value; setTimeout(() => rerender(k), 0); }
    else if (e.target.id === 'importFile' && e.target.files[0]) { importLog(e.target.files[0]); e.target.value = ''; }
  });
}
