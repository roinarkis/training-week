// Demo clips: a small ▶ next to an exercise. Hover (desktop) shows a quick preview, click / tap opens the full player.
import { DEMOS } from './demos.js';

let pop, modal;
const canHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const vid = (src, extra = '') => /\.svg$/.test(src) ? `<img src="${src}" alt="">` : `<video src="${src}" autoplay muted loop playsinline ${extra}></video>`;

function showPop(btn, e) {
  const clips = DEMOS[btn.dataset.demo]; if (!clips || !canHover()) return;
  if (!pop) { pop = document.createElement('div'); pop.className = 'demo-pop'; document.body.appendChild(pop); }
  pop.innerHTML = vid(clips[0]); pop.hidden = false; movePop(e);
}
function movePop(e) {
  if (!pop || pop.hidden) return;
  // Small preview: about 12% of the window width (130-170 px), 9:16 like the clips.
  const w = Math.round(Math.max(130, Math.min(170, innerWidth * 0.12))), h = Math.round(w * 16 / 9) + 2;
  pop.style.width = w + 'px';
  const x = Math.min(e.clientX + 22, innerWidth - w - 10), y = Math.max(8, Math.min(e.clientY - h * 0.3, innerHeight - h - 8));
  pop.style.left = x + 'px'; pop.style.top = y + 'px';
}
function hidePop() { if (pop) { pop.hidden = true; pop.innerHTML = ''; } }

function openModal(key, title) {
  const clips = DEMOS[key]; if (!clips) return;
  hidePop(); closeModal();
  modal = document.createElement('div'); modal.className = 'demo-modal';
  const tabs = clips.length > 1 ? `<div class="demo-tabs">${clips.map((_, i) => `<button data-clip="${i}" class="${i ? '' : 'on'}">Clip ${i + 1}</button>`).join('')}</div>` : '';
  modal.innerHTML = `<div class="demo-box"><div class="demo-h"><span>${title}</span><button class="demo-x" aria-label="Close">✕</button></div>
    <div class="demo-v">${vid(clips[0], 'controls')}</div>${tabs}</div>`;
  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('.demo-x')) return closeModal();
    const t = e.target.closest('[data-clip]');
    if (t) {
      modal.querySelectorAll('[data-clip]').forEach(b => b.classList.toggle('on', b === t));
      modal.querySelector('.demo-v').innerHTML = vid(clips[+t.dataset.clip], 'controls');
    }
  });
  document.body.appendChild(modal);
}
function closeModal() { if (modal) { modal.remove(); modal = null; } }

export function init(view) {
  view.addEventListener('click', e => {
    const b = e.target.closest('.demo'); if (!b) return;
    e.stopPropagation();
    openModal(b.dataset.demo, b.dataset.title);
  });
  view.addEventListener('mouseover', e => { const b = e.target.closest('.demo'); if (b && !b.contains(e.relatedTarget)) showPop(b, e); });
  view.addEventListener('mousemove', movePop);
  view.addEventListener('mouseout', e => { const b = e.target.closest('.demo'); if (b && !b.contains(e.relatedTarget)) hidePop(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
}
