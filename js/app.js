import store from './store/index.js';
import { BACKEND } from './config.js';
import { DAYS, esc, emptyLog, normalizeLog, normalizePlan, dayParts, partKey } from './plan.js';
import { freshLibrary, starterPlan, ownerPlan } from './seed.js';
import { weekHTML, dayHTML } from './render.js';
import * as tracker from './tracker.js';
import * as editor from './editor.js';
import * as demo from './demo.js';
import { enableDnd } from './dnd.js';

const $ = id => document.getElementById(id);
const gate = $('gate'), appEl = $('app'), tabsEl = $('tabs'), view = $('view'), toastEl = $('toast');
const S = { user: null, isAdmin: false, isOwner: false, plan: null, log: null, library: null, tab: 'week', logT: null };
const lc = s => String(s || '').toLowerCase();

// ---- tiny UI helpers ---------------------------------------------------------------
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}
const GOOGLE_G = `<svg width="34" height="34" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>`;

function showGate(html) { appEl.hidden = true; gate.hidden = false; gate.innerHTML = html; }
function showSignIn(err = '') {
  showGate(`<div class="signin"><div class="si-emoji">🏋️</div><h1>Training Week</h1><p>Your plan · your lifts · your jumps</p>
    <button class="gbtn" id="gbtn">${GOOGLE_G}<span>Sign in with Google</span></button>
    <div class="si-err">${esc(err)}</div>
    ${BACKEND === 'local' ? '<div class="si-local">🧪 Local test mode - Google sign-in is faked with an email prompt</div>' : ''}</div>`);
  $('gbtn').onclick = async () => { try { await store.signIn(); } catch (e) { showSignIn(e.code ? `${e.code}: ${e.message}` : (e.message || String(e))); } };
}
const showLoading = () => showGate('<div class="signin"><div class="si-emoji">⏳</div><p>⏳ Loading your plan…</p></div>');

// ---- boot after sign-in ------------------------------------------------------------------
async function boot(user) {
  S.user = user;
  const roles = await store.getRoles(user);
  S.isAdmin = roles.admin; S.isOwner = roles.owner; S.pullups = roles.pullups;
  await store.saveProfile(user);

  let lib = await store.getLibrary();
  if (!Array.isArray(lib) || !lib.length) {
    lib = freshLibrary();
    if (S.isAdmin) await store.saveLibrary(lib);
  }
  S.library = lib;

  let plan = normalizePlan(await store.getPlan(user.uid));
  if (!plan) { plan = S.isOwner ? ownerPlan() : starterPlan(); await store.savePlan(user.uid, plan); }
  S.plan = plan;
  S.log = normalizeLog(await store.getLog(user.uid));

  gate.hidden = true; appEl.hidden = false;
  buildTabs();
  show(tabFromHash(), false);
}

// ---- tabs -------------------------------------------------------------------------------
const FIXED = [
  { key: 'week', label: 'Week', color: '#38bdf8' }, null,
  { key: 'log', label: '✓ Log', color: '#34d399' }, { key: 'lifts', label: 'Lifts', color: '#fb923c' },
  { key: 'jumps', label: 'Jumps', color: '#f472b6' }, { key: 'plan', label: '✏️ Plan', color: '#fde68a' },
  { key: 'account', label: '👤', color: '#cbd5e1' },
];
function tabList() {
  const days = DAYS.map((d, i) => ({ key: d.toLowerCase(), label: d.slice(0, 3), color: S.plan.days[i].accent }));
  return [FIXED[0], ...days, ...FIXED.slice(2)];
}
const tabFromHash = () => { const k = location.hash.slice(1); return tabList().some(t => t.key === k) ? k : 'week'; };

function buildTabs() {
  tabsEl.innerHTML = tabList().map(t =>
    `<button data-tab="${t.key}" class="${t.key === S.tab ? 'on' : ''}" style="--c:${t.color}">${t.label}</button>`).join('');
}
tabsEl.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g && view.contains(g)) go(g.dataset.go);
});
function go(tab) { if (location.hash.slice(1) !== tab) location.hash = tab; else show(tab); }
window.addEventListener('hashchange', () => { if (S.user) show(tabFromHash()); });

// ---- rendering a tab -----------------------------------------------------------------------
const wide = () => innerWidth > innerHeight * 1.1;

async function show(tab, flushFirst = true) {
  if (flushFirst && S.tab === 'plan') await editor.flush();
  if (tab !== S.tab) S.reorder = false;
  S.tab = tab;
  document.body.classList.toggle('wide', wide());
  [...tabsEl.children].forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  tabsEl.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  const dayIdx = DAYS.findIndex(d => d.toLowerCase() === tab);
  if (tab === 'week') view.innerHTML = weekHTML(S.plan, S.user, S.log);
  else if (dayIdx >= 0) {
    view.innerHTML = dayHTML(S.plan, dayIdx, wide(), S.log);
    if (view.firstElementChild) enableDnd(view.firstElementChild, onDayDrop);
    syncReorder();
  }
  else if (tab === 'log') view.innerHTML = tracker.logHTML(S.user);
  else if (tab === 'lifts') view.innerHTML = tracker.liftsHTML();
  else if (tab === 'jumps') view.innerHTML = tracker.jumpsHTML();
  else if (tab === 'plan') {
    view.innerHTML = '<div id="editor"></div>';
    editor.mount($('editor'), {
      store, user: S.user, isAdmin: S.isAdmin, toast,
      plan: () => S.plan, library: () => S.library,
      planChanged: p => { S.plan = p; buildTabs(); },
    });
  } else if (tab === 'account') view.innerHTML = accountHTML();
  window.scrollTo(0, 0);
  fit();
}

// Reordering is off until the person taps "Edit order" (so exercises can't be dragged by accident); "Finish" turns it off.
function syncReorder() {
  const card = view.firstElementChild, btn = card && card.querySelector('[data-reorder]');
  if (!card || !btn) return;
  card.classList.toggle('reordering', !!S.reorder);
  btn.textContent = S.reorder ? '✓ Finish' : '✏️ Edit order';
  btn.classList.toggle('on', !!S.reorder);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-reorder]'); if (!b || !view.contains(b)) return;
  S.reorder = !S.reorder; syncReorder();
});

// Drag exercises up/down inside a training day (same list or another block of that day); saved to this user's own plan.
function onDayDrop({ group, fromList, toList, oldIndex, newIndex }) {
  if (group !== 'entries') return;
  const day = S.plan.days[DAYS.findIndex(d => d.toLowerCase() === S.tab)];
  if (!day) return;
  const entries = l => day[l.closest('[data-sess]').dataset.sess === 'm' ? 'morning' : 'evening'][Number(l.dataset.si)].entries;
  const from = entries(fromList), to = entries(toList);
  const [x] = from.splice(oldIndex, 1);
  to.splice(newIndex, 0, x);
  store.savePlan(S.user.uid, S.plan).catch(() => toast('Could not save the new order'));
  const y = window.scrollY;
  show(S.tab, false);
  window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y));
}

function accountHTML() {
  return `<div class="card" data-fit="width" style="--accent:#cbd5e1;--glow:rgba(203,213,225,.18)">
    <div class="eyebrow">Account</div><h1>${esc(S.user.name)}</h1><div class="sub">${esc(S.user.email)}</div><div class="bar"></div>
    ${S.isAdmin ? '<div class="badge gold">👑 Admin - can edit every user\'s plan and the exercise library</div>' : ''}
    ${BACKEND === 'local' ? '<div class="badge blue">🧪 Local test mode - data is saved in this browser only</div>' : ''}
    <div class="badge blue" style="word-break:break-all">Your user ID: <b>${esc(S.user.uid)}</b></div>
    ${S.isOwner ? '<button class="btn ghost full" id="loadOwnerPlan">Load my full owner plan</button>' : ''}
    <button class="btn full big" id="signout">Sign out</button></div>`;
}
view.addEventListener('click', async e => {
  if (e.target.id === 'loadOwnerPlan') {
    if (!confirm('Replace your current plan with the full owner plan? Your log is not touched.')) return;
    S.plan = ownerPlan(); await store.savePlan(S.user.uid, S.plan); buildTabs();
    // Also add any new exercises to the shared library (admins only), so they show up in the plan editor's list.
    if (S.isAdmin) {
      const have = new Set(S.library.map(x => x.id)), add = freshLibrary().filter(x => !have.has(x.id));
      if (add.length) { S.library = [...S.library, ...add]; try { await store.saveLibrary(S.library); } catch {} }
    }
    toast('Owner plan loaded ✅');
    return;
  }
  if (e.target.id !== 'signout') return;
  await editor.flush(); await flushLog(); await store.signOut();
});

// ---- fit to screen ------------------------------------------------------------------------------
const isDesktop = () => matchMedia('(hover: hover) and (pointer: fine)').matches && innerWidth >= 900;
const deskZoom = () => Math.max(0.7, Math.min(0.9, innerWidth / 1800));
function applyDesktop() {
  const d = isDesktop();
  document.body.classList.toggle('desktop', d);
  document.body.classList.toggle('phone', !d && matchMedia('(pointer: coarse)').matches);
  if (d) document.body.style.setProperty('--z', deskZoom());
  return d;
}
applyDesktop();

function fit() {
  document.body.classList.toggle('wide', wide());
  const card = view.querySelector('.card');
  if (applyDesktop()) {
    // Desktop: normal-size text, content uses the width, the page scrolls (no shrink-to-height).
    view.style.zoom = deskZoom();
    if (card) card.style.zoom = 1;
    return;
  }
  view.style.zoom = 1;
  if (!card) return;
  const mode = card.dataset.fit; if (!mode) return;
  card.style.zoom = 1; card.style.minHeight = '';
  const cw = card.offsetWidth, ch = card.offsetHeight, availH = innerHeight - tabsEl.offsetHeight;
  const availW = document.documentElement.clientWidth || innerWidth;
  const z = Math.min(availW / cw, mode === 'both' ? availH / ch : Infinity, 1.6) * 0.99;
  card.style.zoom = z;
  // Phone: let the card fill the whole screen height (no empty black area under short pages).
  card.style.minHeight = document.body.classList.contains('phone') ? Math.ceil(availH / z) + 'px' : '';
}
let lastWide = wide();
window.addEventListener('resize', () => {
  const w = wide();
  if (S.user && w !== lastWide && /^(week|sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/.test(S.tab)) show(S.tab, false);
  else fit();
  lastWide = w;
});

// ---- log autosave ----------------------------------------------------------------------------------
function logStatus(msg, cls = '') { const el = $('logStatus'); if (el) { el.textContent = msg; el.className = 'status ' + cls; } S.logMsg = { msg, cls }; }
const hhmm = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
async function flushLog() {
  if (!S.logDirty) return;
  S.logDirty = false; clearTimeout(S.logT);
  try { await store.saveLog(S.user.uid, S.log); logStatus(`✅ Saved to your account ${hhmm()}`, 'ok'); }
  catch (e) { S.logDirty = true; logStatus(`⚠️ Not saved - ${e.message || e}`, 'err'); }
}
function logChanged() { S.logDirty = true; logStatus('Saving…'); clearTimeout(S.logT); S.logT = setTimeout(flushLog, 600); }

tracker.init(view, {
  getPlan: () => S.plan, getLog: () => S.log, setLog: l => { S.log = l; },
  hasPullups: () => !!S.pullups,
  changed: logChanged, toast, refresh: () => show(S.tab, false),
});

demo.init(view);

// ---- ticks: a ✓ on every exercise. A part of the day counts as done (shown in the Week table) when all its exercises are ticked.
function syncParts(date) {
  const day = S.plan.days[new Date(date + 'T12:00:00').getDay()]; if (!day) return [];
  const L = S.log, ticks = L.ticks[date] || {}, finished = [];
  for (const p of dayParts(day)) {
    const secs = [['m', day.morning || []], ['e', day.evening || []]].flatMap(([sess, ss]) => ss.filter(x => partKey(sess, x.title) === p.key).map(x => [sess, x]));
    const ex = secs.flatMap(([sess, x]) => x.entries.filter(e => e.type !== 'subtitle').map(e => sess + '|' + x.title + '|' + e.name));
    if (!ex.length) continue;
    const all = ex.every(k => ticks[k]), was = !!(L.parts[date] && L.parts[date][p.key]);
    if (all) { (L.parts[date] ||= {})[p.key] = true; if (!was) finished.push(p.title); }
    else if (was) { delete L.parts[date][p.key]; if (!Object.keys(L.parts[date]).length) delete L.parts[date]; }
  }
  return finished;
}
view.addEventListener('click', e => {
  const b = e.target.closest('.tick'); if (!b) return;
  e.stopPropagation();
  const date = b.dataset.date, key = b.dataset.tick, L = S.log;
  const t = (L.ticks[date] ||= {});
  if (t[key]) delete t[key]; else t[key] = true;
  if (!Object.keys(t).length) delete L.ticks[date];
  b.classList.toggle('on', !!t[key]); b.textContent = t[key] ? '✓' : '';
  const blk = b.closest('.blk'), n = blk.querySelectorAll('.tick.on').length, tot = blk.querySelectorAll('.tick').length, c = blk.querySelector('.blk-n');
  if (c) { c.textContent = n + '/' + tot; c.classList.toggle('all', n === tot); }
  const done = syncParts(date);
  if (done.length) toast('✅ ' + done[0] + ' done');
  const cut = new Date(Date.now() - 28 * 864e5).toISOString().slice(0, 10);
  for (const d of Object.keys(L.ticks)) if (d < cut) delete L.ticks[d];
  logChanged();
});

window.addEventListener('pagehide', () => { flushLog(); editor.flush(); });

// ---- go ------------------------------------------------------------------------------------------------
showLoading();
store.onAuthChange(async user => {
  if (!user) { S.user = null; showSignIn(); return; }
  showLoading();
  try { await boot(user); }
  catch (e) { console.error(e); showSignIn(`Couldn't load your data: ${e.message || e}`); }
});
