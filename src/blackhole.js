// The Easter egg: hidden tunnel-road portals on the map. A click on one sucks the whole page into a black hole.
// The portals and the facts come from the city pack (city.json, "easterEgg"). The portals show only when you zoom in close.
import { h, put, $ } from './dom.js';
import { S, M, OPEN, CAND, CITY, fmt } from './core.js';

const EGG = CITY.easterEgg, KEY = 'metroluru.portals.' + (CITY.id || 'city');
const found = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch (e) { return new Set(); } };
const remember = i => { const f = found(); f.add(i); try { localStorage.setItem(KEY, JSON.stringify([...f])); } catch (e) { /* private mode */ } return f.size; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPIRAL = () => h`<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M12 12m-1 0a1 1 0 1 0 2 0a3 3 0 1 0-6 0a5 5 0 1 0 10 0a7 7 0 1 0-14 0a9 9 0 1 0 18 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;

// The lines that the same money would build: the best value lines first (cost for each new journey, from the cards)
function sameMoney(budget) {
  const pick = [], used = new Set(); let left = budget;
  const ranked = CAND.filter(L => !L.requires && L.cost > 0 && S.marg[L.id]).sort((a, b) => S.marg[a.id].cpr - S.marg[b.id].cpr);
  for (const L of ranked) if (L.cost <= left && !used.has(L.id)) { pick.push(L); used.add(L.id); left -= L.cost; }
  if (!pick.length) return null;
  const sc = M.scenario([...OPEN, ...pick.map(L => L.id)], S.world, S.ref);
  return { lines: pick, cost: budget - left, added: sc.journeys - S.ref.journeys };
}

// particles that spiral into the hole
function swirl(canvas, cx, cy, ms) {
  const g = canvas.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; g.scale(dpr, dpr);
  const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)), P = Array.from({ length: 420 }, () => ({ r: R * (0.25 + Math.random() * 0.85), a: Math.random() * 6.283, s: 0.6 + Math.random() * 1.6, c: Math.random() }));
  const t0 = performance.now(); let raf;
  const step = t => { const k = Math.min(1, (t - t0) / ms); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';   // fading trails, the page stays visible behind
    for (const p of P) { const pull = 1 + 7 * k * k; p.r *= 1 - 0.012 * pull * p.s; p.a += (0.02 + 26 / Math.max(14, p.r)) * p.s; if (p.r < 6) { p.r = R * (0.6 + Math.random() * 0.5); p.a = Math.random() * 6.283; }
      const x = cx + Math.cos(p.a) * p.r, y = cy + Math.sin(p.a) * p.r * 0.92; g.fillStyle = p.c < 0.5 ? `rgba(255,${170 + (p.c * 160) | 0},90,${0.9 - p.r / R * 0.6})` : `rgba(180,200,255,${0.8 - p.r / R * 0.6})`; g.fillRect(x, y, 1.6 * p.s, 1.6 * p.s); }
    raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
}

export function blackHole(x, y, portal, onBuild) {
  if ($('#bh')) return;
  const n = remember(portal), total = EGG.portals.length, parts = ['#map', '#top', '#left', '#right', '#layers', '#legend', '#mtabs', '#open-left', '#open-right', '#year'].map(s => $(s)).filter(e => e && e.offsetParent !== null || e === $('#map'));
  const box = document.createElement('div'); box.id = 'bh'; box.style.setProperty('--x', x + 'px'); box.style.setProperty('--y', y + 'px');
  put(box, h`<canvas class="bh-dust"></canvas><div class="bh-core"></div><div class="bh-disk"></div><div class="bh-card" role="dialog" aria-modal="true" aria-labelledby="bh-t" hidden></div>`);
  document.body.appendChild(box);
  const ms = calm() ? 400 : 2600, stop = calm() ? () => {} : swirl(box.querySelector('canvas'), x, y, ms);
  const anims = calm() ? [] : parts.map(el => { const r = el.getBoundingClientRect(); el.style.transformOrigin = `${x - r.left}px ${y - r.top}px`;
    return el.animate([{ transform: 'none', filter: 'none', opacity: 1 }, { transform: 'rotate(200deg) scale(0.35)', filter: 'blur(2px)', opacity: 0.9, offset: 0.55 }, { transform: 'rotate(760deg) scale(0)', filter: 'blur(8px)', opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.55,0,.85,.35)', fill: 'forwards' }); });
  requestAnimationFrame(() => box.classList.add('on'));
  const climbOut = () => { stop(); for (const a of anims) a.cancel(); parts.forEach(el => { el.style.transformOrigin = ''; }); box.classList.add('out'); setTimeout(() => box.remove(), 450); removeEventListener('keydown', esc, true); };
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); climbOut(); } }; addEventListener('keydown', esc, true);
  setTimeout(() => {
    const alt = sameMoney(EGG.cost || 0), card = box.querySelector('.bh-card');
    put(card, h`<h2 id="bh-t">${EGG.title || 'You fell into a black hole'}</h2>
      ${EGG.facts.map(f => h`<p>${f}</p>`)}
      ${alt ? h`<div class="bh-alt"><b>The same ${fmt.cost(EGG.cost)} in this simulator:</b> ${alt.lines.map(L => L.name).join(', ')}. Together about <b>+${fmt.lakh(alt.added)} rail journeys a day</b> (model, rough size).</div>` : ''}
      <p class="bh-found">Portal ${n === total ? 'hunter: you found all' : `${n} of`} ${total} hidden portals.${EGG.note ? ' ' + EGG.note : ''}</p>
      ${EGG.sources.length ? h`<p class="bh-src">Sources: ${EGG.sources.map((s, i) => h`${i ? ' · ' : ''}<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`)}</p>` : ''}
      <div class="acts">${alt ? h`<button class="btn primary" id="bh-build">Build those lines instead</button>` : ''}<button class="btn" id="bh-out">Climb back out</button></div>`);
    card.hidden = false; box.classList.add('done'); $('#bh-out').focus();
    $('#bh-out').onclick = climbOut; if ($('#bh-build')) $('#bh-build').onclick = () => { climbOut(); onBuild(alt.lines.map(L => L.id)); };
  }, ms + 150);
}

// The hidden portals: small DOM markers that show only at close zoom
export function addPortals(map, onBuild) {
  if (!EGG || !EGG.portals.length || typeof maplibregl === 'undefined') return;
  const els = EGG.portals.map((p, i) => { const el = document.createElement('button'); el.className = 'portal'; el.type = 'button'; el.setAttribute('aria-label', EGG.hint || 'A strange hole'); el.title = EGG.hint || '';
    put(el, SPIRAL()); el.addEventListener('click', e => { e.stopPropagation(); const r = el.getBoundingClientRect(); blackHole(r.left + r.width / 2, r.top + r.height / 2, i, onBuild); });
    new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map); return el; });
  const show = () => { const z = map.getZoom(); for (const el of els) { el.classList.toggle('near', z >= 12.6); el.classList.toggle('close', z >= 14); } };
  map.on('zoom', show); show();
}
