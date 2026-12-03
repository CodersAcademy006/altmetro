// Share a plan on social media: a square picture (the map of the plan, its numbers, and a call to try it) and a short text with the link.
// The picture and the text are made in this browser. Nothing is sent to the site.
import { h, $ } from './dom.js';
import { S, M, CITY, NAMES as N, fmt, isLine, isMeasure } from './core.js';
import { planMapImage, toast } from './app.js';
import { grade } from './panels.js';
import { planLink, show } from './submit.js';

const B = CITY.brand || {};
const SIZE = 1080, MAP_H = 600, HEAD = 128;   // the picture is square: it shows well on X, LinkedIn, Instagram, WhatsApp and Facebook
const shortName = L => L.name.replace(/ \(.*/, '');
const site = () => location.host.replace(/^www\./, '');
const fileName = () => (String(B.title || 'plan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan') + '-plan.png';

// the facts of the plan, once, for the picture and the text
function planFacts() {
  const im = S.imp, g = grade(), lines = [...S.chosen].filter(isLine).map(id => M.lineById[id]).sort((a, b) => (S.sc.lineStats[b.id]?.board || 0) - (S.sc.lineStats[a.id]?.board || 0));
  return { im, g, lines, measures: [...S.chosen].filter(isMeasure).length, km: Math.round(im.newKm || 0), more: (im.dJ >= 0 ? '+' : '−') + fmt.lakh(Math.abs(im.dJ)), cost: fmt.cr(im.cost) };
}
export function shareText(f = planFacts()) {
  const n = f.lines.length, tags = (B.shareTags || []).join(' ');
  return `My ${N.rail} plan for ${CITY.name}: ${n} new ${n === 1 ? 'line' : 'lines'}${f.measures ? ` and ${f.measures} ${f.measures === 1 ? 'way' : 'ways'} to reach the stations` : ''}, ${f.more} journeys a day, for ${f.cost}${f.g ? `. Grade ${f.g.g}` : ''}.`
    + ` Can you build a better one? Try it yourself: ${planLink()}${tags ? '\n\n' + tags : ''}`;
}

// ---- the picture
function colours() {
  const light = document.documentElement.dataset.theme === 'light';
  return light ? { bg: '#f4f6fa', ink: '#182230', dim: '#536174', line: 'rgba(25,38,57,.14)', chip: 'rgba(25,38,57,.06)' }
    : { bg: '#0b0f17', ink: '#eef2f8', dim: '#9aa6b8', line: 'rgba(255,255,255,.12)', chip: 'rgba(255,255,255,.06)' };
}
const FONT = getComputedStyle(document.documentElement).getPropertyValue('--font').trim() || 'system-ui, sans-serif';
const font = (px, w = 400) => `${w} ${px}px ${FONT}`;
function fit(x, text, max) { let t = String(text); while (t.length > 3 && x.measureText(t).width > max) t = t.slice(0, -2).trimEnd() + '…'; return t; }

// when the map cannot be drawn (no network for the base map): the lines alone, on a plain ground
function drawSchematic(x, f, top, c) {
  const open = M.lines.filter(L => L.cat === 'open'), pts = [...f.lines, ...open].flatMap(L => L.path); if (!pts.length) return;
  const la = pts.map(p => p[0]), lo = pts.map(p => p[1]), k = Math.cos((Math.min(...la) + Math.max(...la)) / 2 * Math.PI / 180), pad = 40;
  const sx = (SIZE - 2 * pad) / ((Math.max(...lo) - Math.min(...lo)) * k || 1), sy = (MAP_H - 2 * pad) / ((Math.max(...la) - Math.min(...la)) || 1), s = Math.min(sx, sy);
  const ox = (SIZE - (Math.max(...lo) - Math.min(...lo)) * k * s) / 2, oy = top + (MAP_H - (Math.max(...la) - Math.min(...la)) * s) / 2;
  const P = p => [ox + (p[1] - Math.min(...lo)) * k * s, oy + (Math.max(...la) - p[0]) * s];
  const stroke = (L, w, a) => { x.globalAlpha = a; x.strokeStyle = L.color; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); L.path.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(p))); x.stroke(); x.globalAlpha = 1; };
  x.fillStyle = c.chip; x.fillRect(0, top, SIZE, MAP_H);
  open.forEach(L => stroke(L, 4, 0.6)); f.lines.forEach(L => stroke(L, 9, 1));
}

export async function makeCard(f = planFacts()) {
  const c = colours(), cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const x = cv.getContext('2d');
  x.fillStyle = c.bg; x.fillRect(0, 0, SIZE, SIZE);
  // head: the logo dots, the title, the site name
  (B.logo || []).forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(56 + i * 22, 44, 8, 0, 7); x.fill(); });
  x.fillStyle = c.dim; x.font = font(24, 600); x.textAlign = 'right'; x.fillText(B.title || site(), SIZE - 48, 52); x.textAlign = 'left';
  x.fillStyle = c.ink; x.font = font(46, 700); x.fillText(fit(x, `My ${N.rail} plan for ${CITY.name}`, SIZE - 96), 48, 104);
  // the map
  const img = await planMapImage(SIZE / 2, MAP_H / 2, 2);
  if (img) x.drawImage(img.canvas, 0, HEAD, SIZE, MAP_H); else drawSchematic(x, f, HEAD, c);
  const credit = `${img ? 'Map ' + img.credit + '. ' : ''}Numbers: model estimates, not forecasts.`;
  x.font = font(17); const cw = x.measureText(credit).width + 20; x.fillStyle = c.bg; x.globalAlpha = 0.78; x.fillRect(0, HEAD + MAP_H - 30, Math.min(SIZE, cw), 30); x.globalAlpha = 1;
  x.fillStyle = c.dim; x.fillText(fit(x, credit, SIZE - 20), 10, HEAD + MAP_H - 9);
  // the numbers
  const cols = [[String(f.lines.length), f.lines.length === 1 ? 'new line' : 'new lines', f.km ? `${fmt.n(f.km)} km of track` : ''], [f.more, 'journeys a day', 'more than today'], [f.cost, 'cost', '']];
  if (f.g) cols.push([f.g.g, 'grade', '', f.g.color]);
  const top = HEAD + MAP_H + 26, cwid = (SIZE - 96) / cols.length;
  cols.forEach(([v, a, b, col], i) => { const cx = 48 + i * cwid;
    let px = 50; x.font = font(px, 700); while (px > 26 && x.measureText(v).width > cwid - 16) x.font = font(px -= 2, 700);   // a long number gets smaller, never cut
    x.fillStyle = col || c.ink; x.fillText(fit(x, v, cwid - 16), cx, top + 46);
    x.fillStyle = c.dim; x.font = font(22, 500); x.fillText(fit(x, a, cwid - 16), cx, top + 80); if (b) x.fillText(fit(x, b, cwid - 16), cx, top + 106); });
  // the lines of the plan, as chips (two rows at most)
  let lx = 48, ly = top + 138, row = 0, shown = 0; x.font = font(21, 600);
  for (const L of f.lines) { const t = fit(x, shortName(L), 300), wdt = x.measureText(t).width + 44, left = f.lines.length - shown;
    const more = `+${left} more`, needMore = x.measureText(more).width + 30;
    if (lx + wdt > SIZE - 48 - (row === 1 && left > 1 ? needMore : 0)) { if (row === 1) { x.fillStyle = c.dim; x.fillText(more, lx + 4, ly + 27); break; } row++; lx = 48; ly += 44; }
    x.fillStyle = c.chip; x.beginPath(); x.roundRect(lx, ly, wdt, 38, 19); x.fill();
    x.fillStyle = L.color; x.beginPath(); x.arc(lx + 19, ly + 19, 7, 0, 7); x.fill();
    x.fillStyle = c.ink; x.fillText(t, lx + 34, ly + 27); lx += wdt + 10; shown++; }
  // the call to try it
  const by = SIZE - 96; x.fillStyle = '#f2c029'; x.fillRect(0, by, SIZE, 96); x.fillStyle = '#141414';
  x.font = font(34, 700); x.fillText('Can you build a better plan?', 48, by + 44); x.font = font(24, 500); x.fillText('Try it yourself, free', 48, by + 78);
  x.textAlign = 'right'; x.font = font(36, 800); x.fillText(site(), SIZE - 48, by + 60); x.textAlign = 'left';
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
