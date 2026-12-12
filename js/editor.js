// ✏️ Plan tab: build the week by dragging exercises from the pool into sections.
import { DAYS, SHORT, esc, dose, clean, clone, normalizePlan } from './plan.js';
import { SECTION_PALETTE, starterPlan } from './seed.js';
import { enableDnd } from './dnd.js';

let E = null;

const nextColor = sess => SECTION_PALETTE[E.plan.days[E.day][sess].length % SECTION_PALETTE.length];
const hhmm = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

function setStatus(msg, cls = '') {
  E.status = { msg, cls };
  const el = document.getElementById('edStatus');
  if (el) { el.textContent = msg; el.className = 'status ' + cls; }
}

// ---- saving ------------------------------------------------------------------------
function schedulePlan() {
  setStatus('Saving…');
  clearTimeout(E.planT);
  E.planT = setTimeout(flushPlan, 550);
}
async function flushPlan() {
  clearTimeout(E.planT); E.planT = null;
  if (!E.dirtyPlan) return;
  E.dirtyPlan = false;
  try {
    await E.ctx.store.savePlan(E.uid, E.plan);
    if (E.uid === E.ctx.user.uid) E.ctx.planChanged(E.plan);
    setStatus(`✅ Saved to your account ${hhmm()}`, 'ok');
  } catch (e) { E.dirtyPlan = true; setStatus(`⚠️ Not saved - ${e.message || e}`, 'err'); }
}
function touchPlan() { E.dirtyPlan = true; schedulePlan(); }

function scheduleLib() {
  setStatus('Saving…');
  clearTimeout(E.libT);
  E.libT = setTimeout(flushLib, 550);
}
async function flushLib() {
  clearTimeout(E.libT); E.libT = null;
  if (!E.dirtyLib) return;
  E.dirtyLib = false;
  try { await E.ctx.store.saveLibrary(E.lib); setStatus(`✅ Saved to your account ${hhmm()}`, 'ok'); }
  catch (e) { E.dirtyLib = true; setStatus(`⚠️ Not saved - ${e.message || e}`, 'err'); }
}
function touchLib() { E.dirtyLib = true; scheduleLib(); }

export async function flush() { if (!E) return; await flushPlan(); await flushLib(); }

// ---- rendering ----------------------------------------------------------------------
const summary = e => {
  const p = [dose(e)];
  if (clean(e.load)) p.push(e.load);
  if (clean(e.rest)) p.push(`rest ${e.rest}`);
  let s = p.filter(Boolean).join(' · ');
  if (e.weighted) s += ' · 🏋️ kg';
  if (e.logSets > 0) s += ' · reps per set';
  return s;
};

const field = (t, f, label, val, extra = '', cls = '') =>
  `<label class="fld ${cls}">${label}<input data-t="${t}" data-f="${f}" value="${esc(val)}" ${extra}></label>`;

function entryForm(e) {
  return `<div class="eform">
    ${field('e', 'name', 'Name', e.name, '', 'wide')}
    ${field('e', 'sets', 'Sets', e.sets)}${field('e', 'reps', 'Reps / time', e.reps)}
    ${field('e', 'load', 'Load', e.load)}${field('e', 'rest', 'Rest', e.rest)}
    ${field('e', 'note', 'Note', e.note, '', 'wide')}
    <label class="chk"><input type="checkbox" data-t="e" data-f="weighted" ${e.weighted ? 'checked' : ''}> Log weight (kg)</label>
    <label class="fld">Log reps for sets<input type="number" min="0" max="10" data-t="e" data-f="logSets" value="${e.logSets || 0}"></label>
  </div>`;
}

function entryHTML(e, sess, si, ei) {
  if (e.type === 'subtitle') {
    return `<div class="dnd-item ent subent" data-ei="${ei}"><span class="drag">⠿</span>
      <input class="sub-in" data-t="e" data-f="text" value="${esc(e.text)}" style="color:${e.color}">
      <input type="color" data-t="e" data-f="color" value="${e.color}"><button class="x" data-a="delent">✕</button></div>`;
  }
  const open = E.open.has(`${sess}:${si}:${ei}`);
  return `<div class="dnd-item ent" data-ei="${ei}"><div class="ent-row"><span class="drag">⠿</span>
    <div class="ent-main"><div class="en">${esc(e.name)}</div><div class="es">${esc(summary(e))}</div></div>
    <button class="x" data-a="edit">✎</button><button class="x" data-a="delent">✕</button></div>${open ? entryForm(e) : ''}</div>`;
}

function sessionHTML(sess) {
  const d = E.plan.days[E.day], secs = d[sess];
  const label = sess === 'morning' ? '☀️ Morning' : '🌙 Evening';
  const body = secs.map((s, si) => `
    <div class="dnd-item sec" data-si="${si}" style="border-left-color:${s.color}">
      <div class="sec-head"><span class="drag">⠿</span>
        <input class="sec-in" data-t="s" data-f="title" value="${esc(s.title)}" style="color:${s.color}">
        <input type="color" data-t="s" data-f="color" value="${s.color}"><button class="x" data-a="delsec">✕</button></div>
      <div class="elist" data-dnd="entries" data-si="${si}">${s.entries.map((e, ei) => entryHTML(e, sess, si, ei)).join('') || '<div class="dz">Drag exercises here</div>'}</div>
      <div class="sec-foot"><button class="btn small" data-a="addsub">+ Sub-title</button><button class="btn small" data-a="addcustom">+ Custom exercise</button></div>
    </div>`).join('');
  return `<section class="edsess ${sess}" data-sess="${sess}">
    <div class="edsess-h"><span>${label}</span><button class="btn small" data-a="addsec">+ Title</button></div>
    <div class="slist" data-dnd="sections">${body || '<div class="dz">No titles yet - tap "+ Title"</div>'}</div></section>`;
}

function libFormHTML(l) {
  return `<div class="eform">
    ${field('l', 'name', 'Name', l.name, '', 'wide')}
    ${field('l', 'sets', 'Sets', l.sets)}${field('l', 'reps', 'Reps / time', l.reps)}
    ${field('l', 'load', 'Load', l.load)}${field('l', 'rest', 'Rest', l.rest)}
    ${field('l', 'note', 'Note', l.note, '', 'wide')}${field('l', 'category', 'Category', l.category, '', 'wide')}
    <label class="chk"><input type="checkbox" data-t="l" data-f="weighted" ${l.weighted ? 'checked' : ''}> Log weight (kg)</label>
    <label class="fld">Log reps for sets<input type="number" min="0" max="10" data-t="l" data-f="logSets" value="${l.logSets || 0}"></label>
  </div>`;
}

function renderLib() {
  const box = document.getElementById('libList'); if (!box) return;
  const q = E.q.trim().toLowerCase();
  const admin = E.ctx.isAdmin;
  box.innerHTML = E.lib.map((l, i) => {
    if (q && !(l.name.toLowerCase().includes(q) || (l.category || '').toLowerCase().includes(q))) return '';
    return `<div class="dnd-item libitem" data-li="${i}"><div class="lib-row"><span class="drag">⠿</span>
      <div class="ent-main"><div class="en">${esc(l.name)}</div><div class="es">${esc(l.category || '')} · ${esc(dose(l) || '-')}</div></div>
      ${admin ? `<button class="x" data-a="libedit">✎</button><button class="x" data-a="libdel">✕</button>` : ''}</div>
      ${admin && E.libEdit === l.id ? libFormHTML(l) : ''}</div>`;
  }).join('') || '<div class="dz">Nothing matches</div>';
}

function render() {
  const y = window.scrollY;
  const d = E.plan.days[E.day], admin = E.ctx.isAdmin;
  const picker = admin ? `<label class="adm">👑 Admin · editing <select data-t="user">${(E.profiles || [{ uid: E.ctx.user.uid, email: E.ctx.user.email }])
    .map(p => `<option value="${esc(p.uid)}" ${p.uid === E.uid ? 'selected' : ''}>${esc(p.email)}${p.uid === E.ctx.user.uid ? ' (me)' : ''}</option>`).join('')}</select></label>` : '';
  E.root.innerHTML = `<div class="ed" style="--accent:${d.accent}">
    <div class="ed-head"><div class="eyebrow">Plan editor</div><h1>Build the week</h1>
      <div class="sub">Drag exercises from the library into a section · ⠿ to move · ✎ to edit</div></div>
    <div class="ed-top">${picker}
      <div class="dbtns">${SHORT.map((s, i) => `<button class="dbtn${i === E.day ? ' on' : ''}" data-a="day" data-i="${i}" style="--c:${E.plan.days[i].accent}">${s}</button>`).join('')}</div>
      <span id="edStatus" class="status ${E.status.cls}">${esc(E.status.msg)}</span></div>
    <div class="ed-fields">
      ${field('d', 'title', 'Day title', d.title, '', 'wide')}${field('d', 'subtitle', 'Subtitle', d.subtitle, '', 'wide')}
      ${field('d', 'tip', 'Coach tip', d.tip, '', 'xwide')}
      <label class="fld">Color<input type="color" data-t="d" data-f="accent" value="${d.accent}"></label></div>
    <div class="ed-grid">
      <aside class="lib"><div class="lib-h">📚 Exercise library</div>
        <input class="search" id="libSearch" placeholder="Search name or category…" value="${esc(E.q)}">
        ${admin ? '<button class="btn small full" data-a="libnew">+ New exercise</button>' : ''}
        <div id="libList" data-dnd="lib"></div></aside>
      ${sessionHTML('morning')}${sessionHTML('evening')}
    </div></div>`;
  renderLib();
  window.scrollTo(0, y);
}

// ---- model access from DOM -------------------------------------------------------------
function ctxOf(el) {
  const sess = el.closest('[data-sess]')?.dataset.sess;
  const secEl = el.closest('.sec'), entEl = el.closest('.ent'), libEl = el.closest('.libitem');
  const day = E.plan.days[E.day];
  const si = secEl ? Number(secEl.dataset.si) : null, ei = entEl ? Number(entEl.dataset.ei) : null;
  return { sess, si, ei, day, sec: sess && si != null ? day[sess][si] : null, ent: sess && si != null && ei != null ? day[sess][si].entries[ei] : null, lib: libEl ? E.lib[Number(libEl.dataset.li)] : null, entEl, libEl };
}

function target(el) {
  const c = ctxOf(el);
  return { d: c.day, s: c.sec, e: c.ent, l: c.lib }[el.dataset.t];
}

function readValue(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.dataset.f === 'logSets') return Math.max(0, Math.min(10, Math.round(Number(el.value) || 0)));
  return el.value;
}

function onInput(e) {
  const el = e.target; if (!el.dataset.t || el.dataset.t === 'user') return;
  if (el.id === 'libSearch') return;
  const obj = target(el); if (!obj) return;
  obj[el.dataset.f] = readValue(el);
  const c = ctxOf(el);
  if (el.dataset.t === 'l') { touchLib(); const row = c.libEl?.querySelector('.ent-main'); if (row) { row.querySelector('.en').textContent = c.lib.name; row.querySelector('.es').textContent = `${c.lib.category || ''} · ${dose(c.lib) || '-'}`; } }
  else {
    touchPlan();
    if (el.dataset.t === 'e' && c.entEl && c.ent.type === 'exercise') {
      c.entEl.querySelector('.en').textContent = c.ent.name; c.entEl.querySelector('.es').textContent = summary(c.ent);
    }
    if (el.dataset.t === 'e' && el.dataset.f === 'color') el.previousElementSibling.style.color = el.value;
    if (el.dataset.t === 's' && el.dataset.f === 'color') { el.previousElementSibling.style.color = el.value; c.entEl; el.closest('.sec').style.borderLeftColor = el.value; }
    if (el.dataset.t === 'd' && el.dataset.f === 'accent') document.querySelector(`.dbtn[data-i="${E.day}"]`)?.style.setProperty('--c', el.value);
  }
}

async function onChange(e) {
  const el = e.target;
  if (el.dataset.t === 'user') {
    await flush();
    const uid = el.value;
    try {
      const p = uid === E.ctx.user.uid ? E.ctx.plan() : normalizePlan(await E.ctx.store.getPlan(uid)) || starterPlan();
      E.uid = uid; E.plan = p; E.open.clear(); E.day = Math.min(E.day, 6);
    } catch (err) { setStatus(`⚠️ Couldn't load that plan - ${err.message || err}`, 'err'); }
    setTimeout(render, 0);
    return;
  }
  // checkboxes / numbers / colours change what is drawn (summary, borders) -> redraw, deferred
  if (el.type === 'checkbox' || el.dataset.f === 'logSets' || el.type === 'color') setTimeout(render, 0);
}

function onClick(e) {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a, c = ctxOf(el);
  const day = E.plan.days[E.day];
  if (a === 'day') { E.day = Number(el.dataset.i); E.open.clear(); render(); return; }
  if (a === 'addsec') { const sess = el.closest('[data-sess]').dataset.sess; day[sess].push({ title: 'New title', color: nextColor(sess), entries: [] }); }
  else if (a === 'delsec') {
    if (!confirm(`Delete "${c.sec.title}" and its ${c.sec.entries.length} item${c.sec.entries.length === 1 ? '' : 's'}?`)) return;
    day[c.sess].splice(c.si, 1); E.open.clear();
  }
  else if (a === 'addsub') c.sec.entries.push({ type: 'subtitle', text: 'Muscle group', color: c.sec.color });
  else if (a === 'addcustom') {
    c.sec.entries.push({ type: 'exercise', exerciseId: 'custom-' + Date.now(), name: 'New exercise', sets: '3', reps: '10', load: 'BW', rest: '60s', note: '', weighted: false, logSets: 0 });
    E.open.add(`${c.sess}:${c.si}:${c.sec.entries.length - 1}`);
  }
  else if (a === 'delent') { c.sec.entries.splice(c.ei, 1); E.open.clear(); }
  else if (a === 'edit') { const k = `${c.sess}:${c.si}:${c.ei}`; E.open.has(k) ? E.open.delete(k) : E.open.add(k); render(); return; }
  else if (a === 'libnew') {
    const l = { id: 'custom-' + Date.now(), name: 'New exercise', sets: '3', reps: '10', load: 'BW', rest: '60s', note: '', weighted: false, logSets: 0, category: 'Custom' };
    E.lib.unshift(l); E.libEdit = l.id; touchLib(); renderLib(); return;
  }
  else if (a === 'libedit') { E.libEdit = E.libEdit === c.lib.id ? null : c.lib.id; renderLib(); return; }
  else if (a === 'libdel') {
    if (!confirm(`Delete "${c.lib.name}" from the library?\nPlans that use it keep their copy.`)) return;
    E.lib.splice(E.lib.indexOf(c.lib), 1); touchLib(); renderLib(); return;
  }
  else return;
  touchPlan(); render();
}

function onDrop({ group, fromList, toList, oldIndex, newIndex }) {
  const day = E.plan.days[E.day];
  const sessOf = l => l.closest('[data-sess]').dataset.sess;
  if (group === 'sections') {
    const [x] = day[sessOf(fromList)].splice(oldIndex, 1);
    day[sessOf(toList)].splice(newIndex, 0, x);
  } else if (group === 'entries') {
    const from = day[sessOf(fromList)][Number(fromList.dataset.si)].entries;
    const to = day[sessOf(toList)][Number(toList.dataset.si)].entries;
    const [x] = from.splice(oldIndex, 1);
    to.splice(newIndex, 0, x);
  } else if (group === 'lib') {
    const l = E.lib[oldIndex]; if (!l) return;
    day[sessOf(toList)][Number(toList.dataset.si)].entries.splice(newIndex, 0, {
      type: 'exercise', exerciseId: l.id, name: l.name, sets: l.sets, reps: l.reps, load: l.load, rest: l.rest, note: l.note, weighted: !!l.weighted, logSets: l.logSets || 0,
    });
    E.ctx.toast(`Added ${l.name} ✅`);
  }
  E.open.clear(); touchPlan(); render();
}

export function mount(root, ctx) {
  E = {
    ctx, root, uid: ctx.user.uid, plan: ctx.plan(), lib: ctx.library(), day: new Date().getDay(), open: new Set(),
    libEdit: null, q: '', profiles: null, planT: null, libT: null, dirtyPlan: false, dirtyLib: false, status: { msg: '', cls: '' },
  };
  render();
  root.addEventListener('input', e => { if (e.target.id === 'libSearch') { E.q = e.target.value; renderLib(); } else onInput(e); });
  root.addEventListener('change', onChange);
  root.addEventListener('click', onClick);
  enableDnd(root, onDrop);
  if (ctx.isAdmin) ctx.store.listProfiles().then(p => { E.profiles = p; if (document.body.contains(root)) render(); }).catch(() => {});
}
