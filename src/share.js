// Share a plan on social media: a picture (the map of the plan, its numbers, and a call to try it) and a short text with the link.
// The picture and the text are made in this browser. Nothing is sent to the site.
import { h, $ } from './dom.js';
import { S, M, CITY, NAMES as N, TEXT, fmt, isLine, isMeasure } from './core.js';
import { planMapImage, toast } from './app.js';
import { grade } from './panels.js';
import { planLink, show } from './submit.js';

const B = CITY.brand || {};
// 1080 x 1350 (4:5): the tallest picture that Instagram and LinkedIn show whole in the feed; X and WhatsApp show it too
const W = 1080, H = 1350, HEAD = 120, MAP_H = 750, BAR = 100;
const shortName = L => L.name.replace(/ \(.*/, '');
const site = () => location.host.replace(/^www\./, '');
const fileName = () => (String(B.title || 'plan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan') + '-plan.png';

// the facts of the plan, once, for the picture and the text
function planFacts() {
  const im = S.imp, g = grade(), lines = [...S.chosen].filter(isLine).map(id => M.lineById[id]).sort((a, b) => (S.sc.lineStats[b.id]?.board || 0) - (S.sc.lineStats[a.id]?.board || 0));
  // the totals too: "+5 lakh" alone reads as small next to an operator's headline count, which counts each line a rider uses
  const sc = S.sc, perLine = sc.journeys + sc.hubs.reduce((a, x) => a + x.xfer, 0);
  return { im, g, lines, measures: [...S.chosen].filter(isMeasure).length, km: Math.round(im.newKm || 0), more: (im.dJ >= 0 ? '+' : '−') + fmt.lakh(Math.abs(im.dJ)), cost: fmt.cr(im.cost),
    total: fmt.lakh(sc.journeys), perLine: fmt.lakh(perLine) };
}
const countWay = () => TEXT.countWay || 'counting each line used';
export function shareText(f = planFacts()) {
  const n = f.lines.length, tags = (B.shareTags || []).join(' ');
  return `My ${N.rail} plan for ${CITY.name}: ${n} new ${n === 1 ? 'line' : 'lines'}${f.measures ? ` and ${f.measures} ${f.measures === 1 ? 'way' : 'ways'} to reach the stations` : ''}, ${f.more} journeys a day (${f.perLine} a day in all, ${countWay()}), for ${f.cost}${f.g ? `. Grade ${f.g.g}` : ''}.`
    + ` Can you build a better one? Try it yourself: ${planLink()}${tags ? '\n\n' + tags : ''}`;
}

// ---- the picture. Like the share cards of running apps: one bold route on a quiet map, one big number, little else.
function colours() {
  const light = document.documentElement.dataset.theme === 'light';
  return light ? { bg: '#f4f6fa', ink: '#182230', dim: '#536174', grey: '#8593a8', halo: '#ffffff', fade: 0.5 }
    : { bg: '#0b0f17', ink: '#eef2f8', dim: '#9aa6b8', grey: '#7a8699', halo: '#0b0f17', fade: 0.6 };
}
const FONT = getComputedStyle(document.documentElement).getPropertyValue('--font').trim() || 'system-ui, sans-serif';
const font = (px, w = 400) => `${w} ${px}px ${FONT}`;
function fit(x, text, max) { let t = String(text); while (t.length > 3 && x.measureText(t).width > max) t = t.slice(0, -2).trimEnd() + '…'; return t; }

// a plain projection of the lines into the map box, for when the base map cannot be drawn (no network)
function schematic(f) {
  const pts = [...f.lines, ...M.lines.filter(L => L.cat === 'open')].flatMap(L => L.path); if (!pts.length) return null;
  const la = pts.map(p => p[0]), lo = pts.map(p => p[1]), k = Math.cos((Math.min(...la) + Math.max(...la)) / 2 * Math.PI / 180), pad = 50;
  const s = Math.min((W - 2 * pad) / ((Math.max(...lo) - Math.min(...lo)) * k || 1), (MAP_H - 2 * pad) / ((Math.max(...la) - Math.min(...la)) || 1));
  const ox = (W - (Math.max(...lo) - Math.min(...lo)) * k * s) / 2, oy = (MAP_H - (Math.max(...la) - Math.min(...la)) * s) / 2;
  return p => [ox + (p[1] - Math.min(...lo)) * k * s, oy + (Math.max(...la) - p[0]) * s];
}

// the lines: today's network thin and grey; the plan bold, with a soft glow and a thin halo; a dot at each end, a ring where lines meet
function drawLines(x, f, P, c, top) {
  const path = L => { x.beginPath(); let started = false; for (const p of L.path) { const q = P(p); if (!q) continue; x[started ? 'lineTo' : 'moveTo'](q[0], top + q[1]); started = true; } };
  x.save(); x.beginPath(); x.rect(0, top, W, MAP_H); x.clip();   // nothing leaves the map box
  x.lineCap = x.lineJoin = 'round';
  for (const L of M.lines.filter(L => L.cat === 'open')) { path(L); x.strokeStyle = c.grey; x.lineWidth = 4.5; x.stroke(); }
  for (const L of f.lines) { path(L); x.save(); x.shadowColor = L.color; x.shadowBlur = 22; x.strokeStyle = L.color; x.globalAlpha = 0.55; x.lineWidth = 12; x.stroke(); x.restore(); }
  for (const L of f.lines) { path(L); x.strokeStyle = c.halo; x.lineWidth = 13; x.stroke(); }
  for (const L of f.lines) { path(L); x.strokeStyle = L.color; x.lineWidth = 8.5; x.stroke(); }
  const dot = (p, r, fill, ring) => { const q = P(p); if (!q) return; x.beginPath(); x.arc(q[0], top + q[1], r, 0, 7); x.fillStyle = fill; x.fill(); x.lineWidth = 3; x.strokeStyle = ring; x.stroke(); };
  const mine = new Set(f.lines.map(L => L.id));
  for (const hb of S.sc.hubs) if (hb.lines.length > 1 && hb.lines.some(id => mine.has(id))) dot([hb.lat, hb.lng], 5.5, c.halo, c.ink);   // where people change lines
  for (const L of f.lines) for (const s of [L.stations[0], L.stations[L.stations.length - 1]]) dot([s.lat, s.lng], 6.5, L.color, c.halo);   // the two ends
  x.restore();
}

export async function makeCard(f = planFacts()) {
  const c = colours(), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  x.fillStyle = c.bg; x.fillRect(0, 0, W, H);
  // head: the logo dots, the title, the site name
  (B.logo || []).forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(56 + i * 22, 42, 8, 0, 7); x.fill(); });
  x.fillStyle = c.dim; x.font = font(24, 600); x.textAlign = 'right'; x.fillText(B.title || site(), W - 48, 50); x.textAlign = 'left';
  x.fillStyle = c.ink; x.font = font(46, 700); x.fillText(fit(x, `My ${N.rail} plan for ${CITY.name}`, W - 96), 48, 100);
  // the map: a quiet base map, faded towards the ground colour, then the lines
  const img = await planMapImage(W / 2, MAP_H / 2, 2);
  if (img) { x.drawImage(img.canvas, 0, HEAD, W, MAP_H); x.fillStyle = c.bg; x.globalAlpha = c.fade; x.fillRect(0, HEAD, W, MAP_H); x.globalAlpha = 1; }
  const P = img ? img.project : schematic(f); if (P) drawLines(x, f, P, c, HEAD);
  // soft edges into the ground above and below the map
  for (const [y0, y1] of [[HEAD, HEAD + 40], [HEAD + MAP_H, HEAD + MAP_H - 60]]) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c.bg); g.addColorStop(1, c.bg + '00'); x.fillStyle = g; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }
  const credit = `${img ? 'Map ' + img.credit + '. ' : ''}Numbers: model estimates, not forecasts.`;
  // one big number, then the rest in one line
  let y = HEAD + MAP_H + 92, px = 104; x.font = font(px, 800); while (px > 60 && x.measureText(f.more).width > W - 300) x.font = font(px -= 4, 800);
  x.fillStyle = c.ink; x.fillText(f.more, 44, y);
  x.fillStyle = c.dim; x.font = font(28, 500); x.fillText('more journeys a day', 48, y + 42);
  x.font = font(24, 500); x.fillText(fit(x, `${f.total} journeys a day in all · ${f.perLine} ${countWay()}`, W - 96), 48, y + 80);
  if (f.g) { const bx = W - 48 - 130, by = y - 88; x.fillStyle = f.g.color; x.beginPath(); x.roundRect(bx, by, 130, 130, 24); x.fill();
    x.fillStyle = '#141414'; x.textAlign = 'center'; x.font = font(80, 800); x.fillText(f.g.g, bx + 65, by + 88); x.font = font(20, 700); x.fillText('GRADE', bx + 65, by + 118); x.textAlign = 'left'; }
  y += 136; const n = f.lines.length;
  const parts = [[f.cost, 'cost'], [String(n), n === 1 ? 'new line' : 'new lines'], ...(f.km ? [[fmt.n(f.km) + ' km', 'of track']] : [])];
  let tx = 48; for (const [v, t] of parts) { x.fillStyle = c.ink; x.font = font(34, 700); x.fillText(v, tx, y); tx += x.measureText(v).width + 10; x.fillStyle = c.dim; x.font = font(28, 500); x.fillText(t, tx, y); tx += x.measureText(t).width + 34; }
  // the lines of the plan: a coloured dot and the name, two rows at most
  let lx = 48, ly = y + 52, row = 0, shown = 0; x.font = font(24, 600);
  for (const L of f.lines) { const t = fit(x, shortName(L), 320), wdt = x.measureText(t).width + 34, left = n - shown, more = `+${left} more`;
    if (lx + wdt > W - 48 - (row === 1 && left > 1 ? x.measureText(more).width + 20 : 0)) { if (row === 1) { x.fillStyle = c.dim; x.fillText(more, lx, ly); break; } row++; lx = 48; ly += 40; }
    x.fillStyle = L.color; x.beginPath(); x.arc(lx + 9, ly - 8, 9, 0, 7); x.fill();
    x.fillStyle = c.ink; x.fillText(t, lx + 26, ly); lx += wdt + 22; shown++; }
  x.fillStyle = c.dim; x.font = font(17); x.fillText(fit(x, credit, W - 96), 48, H - BAR - 22);
  // the call to try it
  const by = H - BAR; x.fillStyle = '#f2c029'; x.fillRect(0, by, W, BAR); x.fillStyle = '#141414';
  x.font = font(36, 800); x.fillText('Can you build a better plan?', 48, by + 46); x.font = font(25, 500); x.fillText('Try it yourself, free', 48, by + 80);
  x.textAlign = 'right'; x.font = font(38, 800); x.fillText(site(), W - 48, by + 62); x.textAlign = 'left';
  return new Promise(r => cv.toBlob(r, 'image/png'));
}

// ---- the dialog
const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] })); } catch (e) { return false; } };
const NETS = [
  ['X', t => `https://x.com/intent/post?text=${encodeURIComponent(t)}`],
  ['LinkedIn', t => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(t)}`],
  ['WhatsApp', t => `https://wa.me/?text=${encodeURIComponent(t)}`],
  ['Facebook', () => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(planLink())}`],
];
let blob = null, url = null, run = 0;
export async function openShare() {
  if (![...S.chosen].some(isLine)) { toast('Switch on some lines first. Then share your plan.'); return; }
  const f = planFacts(), native = canShareFiles(), me = ++run; blob = null; if (url) { URL.revokeObjectURL(url); url = null; }
  show(h`<h2>Share your plan</h2>
    <p>A picture of your plan and a short text with a link. Your friends can open the link, change your plan and build their own.</p>
    <div class="sh-pic"><img id="sh-img" alt="Your plan: the map of its lines, its numbers, and the address to try it" hidden><span id="sh-wait" class="note">Making the picture…</span></div>
    <label for="sh-text" class="sh-lab">Text for your post <small>You can change it.</small></label>
    <textarea id="sh-text" rows="5">${shareText(f)}</textarea>
    <div class="acts">${native ? h`<button class="btn primary" id="sh-go" disabled>Share</button>` : ''}<button class="btn${native ? '' : ' primary'}" id="sh-dl" disabled>Download picture</button><button class="btn" id="sh-copy">Copy text</button><span id="sh-msg" class="note" role="status"></span></div>
    <div class="sh-nets"><span>Post on</span>${NETS.map(([n]) => h`<a class="btn" data-net="${n}" href="#" target="_blank" rel="noopener noreferrer">${n}</a>`)}</div>
    <p class="note">On X, LinkedIn and Facebook, add the picture to the post yourself. The picture and the text are made in your browser. Nothing is sent to us.</p>`);
  const text = () => $('#sh-text').value, msg = t => { const m = $('#sh-msg'); if (m) m.textContent = t; };
  const copy = async () => { try { await navigator.clipboard.writeText(text()); return true; } catch (e) { return false; } };
  $('#sh-copy').onclick = async () => msg(await copy() ? 'Text copied.' : 'Select the text and copy it.');
  document.querySelectorAll('#dlg [data-net]').forEach(a => { a.onclick = () => { a.href = NETS.find(n => n[0] === a.dataset.net)[1](text()); }; });
  $('#sh-dl').onclick = () => { if (!url) return; const a = document.createElement('a'); a.href = url; a.download = fileName(); document.body.append(a); a.click(); a.remove(); msg('Picture saved. Add it to your post.'); };
  if (native) $('#sh-go').onclick = () => {
    if (!blob) return; copy();   // some apps (Instagram) take the picture only: the text is then ready to paste
    navigator.share({ files: [new File([blob], fileName(), { type: 'image/png' })], text: text(), title: `My ${N.rail} plan for ${CITY.name}` })
      .then(() => msg('Shared. The text is also copied.')).catch(e => { if (e && e.name !== 'AbortError') msg('This browser could not share. Download the picture instead.'); });
  };
  const b = await makeCard(f).catch(() => null); if (me !== run || $('#dlg').hidden) return;   // the dialog was closed or opened again
  if (!b) { $('#sh-wait').textContent = 'The picture could not be made. You can still share the text and the link.'; return; }
  blob = b; url = URL.createObjectURL(b); const im = $('#sh-img'); im.src = url; im.hidden = false; $('#sh-wait').remove();
  $('#sh-dl').disabled = false; if ($('#sh-go')) $('#sh-go').disabled = false;
}
