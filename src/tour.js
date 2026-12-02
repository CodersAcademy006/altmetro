// A short guided tour for first-time visitors. It shows once; "Take the tour" in the shortcuts list starts it again.
// Each step points at a part of the page. If that part is not on screen (phone, a hidden panel), the next match in its list is used,
// and a step with no match is left out. Automated browsers (agents, tests) do not get the tour.
import { h, put, $ } from './dom.js';
import { CITY } from './core.js';
import { setView, setSnap } from './app.js';

const KEY = 'metroluru.toured', T = (CITY.brand && CITY.brand.title) || 'MetroLuru', CITYNAME = CITY.name || 'the city';
const STEPS = [
  { at: [], title: `Welcome to ${T}`, text: `Build ${CITYNAME}'s next metro and rail lines, and see what they do to journeys, traffic, air and cost. This tour takes one minute.` },
  { at: ['#kpis'], title: 'The whole city in numbers', text: 'Journeys a day, vehicles off the road, exhaust, CO₂ and cost per new rider. They change when your plan changes.' },
  { at: ['#presets', '#mtabs [data-sheet="lines"]'], title: 'Start with a plan', text: 'Pick a ready-made plan, for example the official plan. Or switch lines on one by one in the list.' },
  { at: ['#cards'], title: 'Each line on its own', text: 'A card shows what one line adds by itself, and what each new rider costs. Click a card to read about the line.' },
  { at: ['#ltabs [data-pane="world"]', '#mtabs [data-sheet="world"]'], title: 'Set the world', text: 'Change the year, fares, trains, buses and roads. Your lines are tested in the world you set.' },
  { at: ['#tabs [data-tab="city"]', '#open-right', '#mtabs [data-sheet="city"]'], title: 'See the result', text: 'The City panel grades your plan and shows riders by line, roads and air.' },
  { at: ['#layers', '#btn-layers'], title: 'What is on the map', text: 'Show or hide riders, traffic, trains, people, jobs and road works. "Hide panels" shows the map only.' },
  { at: ['#btn-submit'], title: 'Send your plan', text: 'Happy with it? Send it, and see which lines other people chose against the official plan.' },
  { at: ['#btn-about'], title: 'What is real', text: 'Data and model tells you what is real and what is estimated. Press ? for keyboard shortcuts.' },
];
const inSheet = el => innerWidth <= 860 && !!el.closest('#sheet');   // phone: the tour can pull the sheet up to show it
const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && (inSheet(el) || (r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth)); };
const target = s => { for (const q of s.at) { const el = document.querySelector(q); if (shown(el)) return el; } return null; };

export function startTour() {
  if ($('#tour')) return;
  setView({ top: true, left: true, zen: false }); setSnap('half');   // show the panels that the tour points at (setSnap: phones only)
  setTimeout(run, 350);
}
function run() {
  if ($('#tour')) return;
  const steps = STEPS.filter(s => !s.at.length || target(s)); let i = 0, pulled = -1;
  const box = document.createElement('div'); box.id = 'tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'tour-t');
  put(box, h`<div class="tour-hole"></div><div class="tour-card"></div>`); document.body.appendChild(box);
  const hole = box.querySelector('.tour-hole'), card = box.querySelector('.tour-card');
  const end = () => { setSnap('half'); try { localStorage.setItem(KEY, '1'); } catch (e) { /* private mode */ } removeEventListener('keydown', key, true); removeEventListener('resize', draw); box.remove(); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(); } else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); next(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); if (i > 0) { i--; draw(); } } };
  const next = () => { if (i < steps.length - 1) { i++; draw(); } else end(); };
  function draw() {
    const s = steps[i], el = s.at.length ? target(s) : null, last = i === steps.length - 1;
    put(card, h`<div class="tour-n">${i + 1} of ${steps.length}</div><h3 id="tour-t">${s.title}</h3><p>${s.text}</p>
      <div class="tour-acts"><button class="btn" id="tour-skip">${last ? 'Close' : 'Skip the tour'}</button><span>${i ? h`<button class="btn" id="tour-back">Back</button>` : ''}<button class="btn primary" id="tour-next">${last ? 'Start' : i ? 'Next' : 'Show me'}</button></span></div>`);
    $('#tour-next').onclick = next; $('#tour-skip').onclick = end; if ($('#tour-back')) $('#tour-back').onclick = () => { i--; draw(); };
    if (el && pulled !== i && innerWidth <= 860) {   // phone: pull the sheet up when the target is below the screen, or down when the sheet covers it
      const sheetTop = $('#sheet').getBoundingClientRect().top, r = el.getBoundingClientRect();
      if (inSheet(el) ? r.top > innerHeight * 0.6 : r.bottom > sheetTop) { pulled = i; setSnap(inSheet(el) ? 'full' : 'half'); setTimeout(draw, 450); return; } }
    if (!el) { hole.style.cssText = 'left:50%;top:50%;width:0;height:0'; card.style.cssText = 'left:50%;top:50%;transform:translate(-50%,-50%)'; box.classList.add('center'); }
    else { box.classList.remove('center'); const r = el.getBoundingClientRect(), pad = 6, W = Math.min(340, innerWidth - 24);
      hole.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + 2 * pad}px;height:${r.height + 2 * pad}px`;
      // the card goes below the target if there is room, else above, else beside it
      const ch = card.offsetHeight || 180, below = r.bottom + pad + 12, above = r.top - pad - 12 - ch;
      let top = below + ch < innerHeight - 8 ? below : above > 8 ? above : Math.max(8, Math.min(innerHeight - ch - 8, r.top));
      let left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
      if (top === Math.max(8, Math.min(innerHeight - ch - 8, r.top)) && !(below + ch < innerHeight - 8) && !(above > 8)) left = r.right + 16 + W < innerWidth ? r.right + 16 : Math.max(12, r.left - W - 16);
      card.style.cssText = `left:${left}px;top:${top}px;width:${W}px`; }
    $('#tour-next').focus({ preventScroll: true });
  }
  addEventListener('keydown', key, true); addEventListener('resize', draw); draw(); requestAnimationFrame(draw);
}
export function maybeStartTour() {
  let seen = false; try { seen = !!localStorage.getItem(KEY); } catch (e) { seen = true; }
  if (seen || navigator.webdriver || new URLSearchParams(location.search).has('notour')) return;
  setTimeout(startTour, 900);
}
