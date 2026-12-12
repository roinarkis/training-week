// Tiny pointer-based drag & drop (mouse + touch alike), written because SortableJS couldn't be
// downloaded in the build environment. The editor model stays the source of truth: nothing in the DOM
// is moved, we only draw a drop indicator and report where the item was dropped.
//
// Markup contract:
//   list   : [data-dnd="sections" | "entries" | "lib"]   (children with .dnd-item are the items)
//   handle : .drag inside an item (touch-action:none in CSS)
// Accepting rules: sections -> sections lists, entries -> entries lists, lib -> entries lists (clone).

const ACCEPTS = { sections: 'sections', entries: 'entries', lib: 'entries' };

export function enableDnd(root, onDrop) {
  let drag = null;

  root.addEventListener('pointerdown', e => {
    const handle = e.target.closest('.drag');
    if (!handle || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const item = handle.closest('.dnd-item');
    const list = item && item.parentElement;
    if (!list || !list.dataset.dnd) return;
    e.preventDefault();
    drag = {
      item, list, group: list.dataset.dnd, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY,
      active: false, ghost: null, ind: null, target: null, timer: null, pid: e.pointerId,
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  });

  function items(list) {
    return [...list.children].filter(c => c.classList.contains('dnd-item') && c !== drag.item);
  }

  function findTarget(x, y) {
    const accepts = ACCEPTS[drag.group];
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    let list = el.closest(`[data-dnd="${accepts}"]`);
    if (!list && accepts === 'entries') {
      const sec = el.closest('.sec');
      if (sec) list = sec.querySelector('[data-dnd="entries"]');
    }
    if (!list && accepts === 'sections') {
      const s = el.closest('[data-sess]');
      if (s) list = s.querySelector('[data-dnd="sections"]');
    }
    return list;
  }

  function place() {
    const list = findTarget(drag.x, drag.y);
    if (!list) { clearInd(); drag.target = null; return; }
    const its = items(list);
    let idx = its.findIndex(c => { const r = c.getBoundingClientRect(); return drag.y < r.top + r.height / 2; });
    if (idx < 0) idx = its.length;
    if (!drag.ind) { drag.ind = document.createElement('div'); drag.ind.className = 'drop-ind'; }
    if (idx < its.length) list.insertBefore(drag.ind, its[idx]); else list.appendChild(drag.ind);
    drag.target = { list, index: idx };
  }

  function clearInd() { if (drag && drag.ind && drag.ind.parentNode) drag.ind.remove(); }

  function begin() {
    drag.active = true;
    const r = drag.item.getBoundingClientRect();
    drag.dx = drag.startX - r.left; drag.dy = drag.startY - r.top;
    // The ghost lives in <body>, outside any zoomed container, so give it the same zoom as the item.
    let z = 1;
    for (let el = drag.item; el && el !== document.documentElement; el = el.parentElement) z *= parseFloat(getComputedStyle(el).zoom) || 1;
    const wrap = document.createElement('div');
    wrap.style.cssText = `position:fixed;left:0;top:0;width:${r.width}px;pointer-events:none;z-index:9999;`;
    const g = drag.item.cloneNode(true);
    g.classList.add('ghost');
    g.style.cssText = `zoom:${z};width:${r.width / z}px;margin:0;`;
    wrap.appendChild(g);
    document.body.appendChild(wrap);
    drag.ghost = wrap;
    if (drag.group !== 'lib') drag.item.classList.add('dragging');
    document.body.classList.add('is-dragging');
    drag.timer = setInterval(() => {
      const edge = 90, speed = 22;
      if (drag.y < edge) window.scrollBy(0, -speed); else if (drag.y > innerHeight - edge) window.scrollBy(0, speed);
      place();
    }, 30);
  }

  function move(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.active) {
      if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < 6) return;
      begin();
    }
    e.preventDefault();
    drag.ghost.style.transform = `translate(${drag.x - drag.dx}px, ${drag.y - drag.dy}px)`;
    place();
  }

  function finish() {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    if (!drag) return null;
    clearInterval(drag.timer);
    clearInd();
    if (drag.ghost) drag.ghost.remove();
    drag.item.classList.remove('dragging');
    document.body.classList.remove('is-dragging');
    const d = drag; drag = null; return d;
  }

  function up(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    if (drag.active) place();
    const d = finish();
    if (d && d.active && d.target) {
      const oldIndex = d.group === 'lib'
        ? Number(d.item.dataset.li)
        : [...d.list.children].filter(c => c.classList.contains('dnd-item')).indexOf(d.item);
      onDrop({ group: d.group, fromList: d.list, toList: d.target.list, oldIndex, newIndex: d.target.index, item: d.item });
    }
  }
  function cancel() { finish(); }
}
