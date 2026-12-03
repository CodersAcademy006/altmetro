// The plan box: send a plan, see what people chose, and keep the plan in the page address so that it can be shared.
// The server side is scripts/serve.mjs (on this computer) or server/worker.js (public site). Rules for both: plan-rules.js.
import { h, put, $ } from './dom.js';
import { S, M, D, CAND, WORLD0, CITY, CITY_ID, TEXT, NAMES as N, PATHS, fmt, ACCESS, ACC, MEASURES, isMeasure, isLine } from './core.js';
import { toast, setPlan, isToday, select } from './app.js';
import { grade, MISSIONS } from './panels.js';
import { MODES, AREAS, WORLD_KEYS } from './plan-rules.js';
import { openShare } from './share.js';

// Where the plan box lives. Same site by default. For a plan box on another address, set window.METRO_CONFIG = { api: 'https://…/api' }
// in a small script file that index.html loads before app.js (not in the page itself: the site allows no inline scripts).
export const API = String((window.METRO_CONFIG && window.METRO_CONFIG.api) || 'api').replace(/\/+$/, '');
const store = { get: k => { try { return JSON.parse(localStorage.getItem('metroluru.' + k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('metroluru.' + k, JSON.stringify(v)); } catch (e) { /* private mode: go on without it */ } } };
// a random code for this browser, so that the count uses its latest plan only. It says nothing about the person.
function clientId() { let id = store.get('client'); if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : 'c-' + Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('client', id); } return id; }
// the answers that a sender can give. The list is the same for all cities (plan-rules.js); a city pack can give its own words for them.
const MODE_TXT = { metro: N.Rail, bus: 'Bus', 'two-wheeler': 'Two-wheeler', car: 'Car', 'auto-cab': 'Taxi or cab', 'walk-cycle': 'Walk or cycle', other: 'Other', ...(TEXT.modes || {}) };
const AREA_TXT = { central: 'The centre', north: 'North', south: 'South', east: 'East', west: 'West', outside: 'A town near the city', 'not-here': 'I do not live in or near this city', ...(CITY.areas || {}) };
const SENT = 'sent.' + CITY_ID;   // what this browser sent, for each city
const ORIGIN = { official: ['#8ea0bd', 'In the official plan (approved or under construction)'], gov: ['#e0a93f', 'Government idea, not approved'], citizen: ['#39d98a', 'Asked for by citizens and experts'] };
const shortName = L => L.name.replace(/ \(.*/, '');

// ---- the plan as text: for the page address and for the plan box
export function worldDiff() { const w = {}; for (const k of Object.keys(WORLD0)) if (S.world[k] !== WORLD0[k]) w[k] = S.world[k]; return w; }
export function planHash() {
  const w = worldDiff(); delete w.growth;   // growth follows from the year and the path
  const ws = Object.entries(w).map(([k, v]) => k + ':' + (v === true ? 1 : v)).join(',');
  return S.chosen.size || ws ? '#p=' + [...S.chosen].sort().join('.') + (ws ? '&w=' + ws : '') : '';
}
export function readHash(hash = location.hash) {
  const m = hash.match(/[#&]p=([a-z0-9_.]*)/), wm = hash.match(/[#&]w=([^&]*)/); if (!m && !wm) return null;
  const known = new Set([...CAND.map(l => l.id), ...MEASURES.map(m => m.id)]), ids = m ? m[1].split('.').filter(id => known.has(id)) : [], world = {};
  let raw = ''; try { raw = wm ? decodeURIComponent(wm[1]) : ''; } catch (e) { raw = ''; }   // a broken link must not stop the page
  if (raw) for (const part of raw.split(',')) {
    const i = part.indexOf(':'), k = part.slice(0, i), v = part.slice(i + 1); if (i < 1 || !Object.prototype.hasOwnProperty.call(WORLD0, k) || k === 'growth') continue;
    const d = WORLD0[k], r = WORLD_KEYS[k], n = +v;
    if (typeof d === 'boolean') world[k] = v === '1' || v === 'true';
    else if (typeof d === 'number') { if (Number.isFinite(n) && (!r || (n >= r[0] && n <= r[1]))) world[k] = n; }
    else if (k === 'path' && PATHS.includes(v)) world[k] = v;
  }
  return { ids, world };
}
export const planLink = () => location.origin + location.pathname + planHash();
export function syncHash() { try { history.replaceState(null, '', location.pathname + location.search + planHash()); } catch (e) { /* file:// pages cannot do this */ } }
function payload(extra) {
  const im = S.imp, g = grade();
  return { v: 1, build: D.built, city: CITY_ID, client: clientId(), lines: [...S.chosen].sort(), world: worldDiff(),
    stats: { journeys: S.sc.journeys, added: im.dJ, cost: im.costOfficial, costPerRider: im.costPerRiderOfficial || 0,   // official cost, so that plans compare across time and cost basis
      km: im.newKm, share: S.sc.share.metro, suburban: S.sc.subUsers || 0, missions: MISSIONS.filter(m => m.ok()).length, ...(g ? { grade: g.g } : {}) }, ...extra };
}

// ---- dialog
export function show(body) { put($('#dlg-body'), body); $('#dlg').hidden = false; $('#dlg .modal-box').scrollTop = 0; const first = $('#dlg-body select') || $('#dlg-x'); if (first) first.focus({ preventScroll: true }); }   // keyboard users land inside the dialog
export function closeDlg() { $('#dlg').hidden = true; }
const pill = id => { const x = M.lineById[id] || ACCESS.byId[id]; return h`<span class="pill"><i style="background:${x.color}"></i>${shortName(x)}</span>`; };
const opts = (list, txt, cur) => h`<option value="">I prefer not to say</option>${list.map(k => k === cur ? h`<option value="${k}" selected>${txt[k]}</option>` : h`<option value="${k}">${txt[k]}</option>`)}`;

export function openSubmit() {
  if (!S.chosen.size) { toast('Switch on some lines first. Then send your plan.'); return; }
  const im = S.imp, g = grade(), sent = store.get(SENT), ans = store.get('answers') || {};
  show(h`<h2>Send your plan</h2>
    <p>Your plan joins the public count of the lines that people want. The count shows where people and the official plan differ.</p>
    <div class="planbox"><div class="pl">${[...S.chosen].sort().map(pill)}</div>
      <div class="kv"><span>Lines</span><b>${[...S.chosen].filter(isLine).length}</b>${[...S.chosen].some(isMeasure) ? h`<span>Ways to reach the stations</span><b>${[...S.chosen].filter(isMeasure).length}</b>` : ''}<span>Cost</span><b>${fmt.cr(im.cost)}</b><span>New journeys a day</span><b>${im.dJ >= 0 ? '+' : '−'}${fmt.lakh(Math.abs(im.dJ))}</b>${g ? h`<span>Grade</span><b style="color:${g.color}">${g.g}</b>` : ''}${isToday() ? '' : h`<span>Your world</span><b>${S.world.year}, with changed settings</b>`}</div></div>
    <div class="ask"><label for="sb-mode">How do you travel on most days? <small>You can skip this.</small></label><select id="sb-mode">${opts(MODES, MODE_TXT, ans.mode)}</select>
      <label for="sb-area">Where do you live? <small>You can skip this.</small></label><select id="sb-area">${opts(AREAS, AREA_TXT, ans.area)}</select></div>
    <input id="sb-web" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="note"><b>What is sent:</b> your list of lines (and ways to reach the stations), your World settings, the model's numbers for your plan, your two answers, and a random code that this browser makes. The code lets the count use only your latest plan. No name, no email and no location are sent.</p>
    ${sent ? h`<p class="note">You sent a plan from this browser on ${new Date(sent.ts).toLocaleDateString(fmt.loc, { day: 'numeric', month: 'short', year: 'numeric' })}. A new plan replaces it in the count.</p>` : ''}
    <div class="acts"><button class="btn primary" id="sb-go">Send my plan</button><button class="btn" id="sb-no">Cancel</button><span id="sb-msg" class="note" role="status"></span></div>`);
  $('#sb-no').onclick = closeDlg; $('#sb-go').onclick = send;
}
async function send() {
  const btn = $('#sb-go'), msg = $('#sb-msg'), mode = $('#sb-mode').value || null, area = $('#sb-area').value || null;
  btn.disabled = true; msg.textContent = 'Sending…'; store.set('answers', { mode, area });
  try {
    const r = await fetch(API + '/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload({ mode, area, website: $('#sb-web').value })) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || ([404, 405, 501].includes(r.status) ? 'closed' : 'The plan box did not take the plan. Try again later.'));
    store.set(SENT, { ts: Date.now(), lines: [...S.chosen].sort() }); drawSendState(); showCrowd(j.summary, { thanks: true, again: j.again });
  } catch (e) {
    btn.disabled = false;
    msg.textContent = e.message === 'closed' || e instanceof TypeError ? 'The plan box is not connected on this copy of the site. Your plan stays in this browser. You can still copy a link to it.' : e.message;
  }
}

// ---- what people chose
export async function openCrowd() {
  show(h`<h2>What people chose</h2><p class="note">Loading the count…</p>`);
  try { const r = await fetch(API + '/plans/summary?city=' + encodeURIComponent(CITY_ID), { cache: 'no-store' }); if (!r.ok) throw new Error('closed'); showCrowd(await r.json(), {}); }
  catch (e) { show(h`<h2>What people chose</h2><p>The plan box is not connected on this copy of the site. Start the site with <code>node scripts/serve.mjs</code>, or connect the public plan box.</p><div class="acts"><button class="btn" id="cr-x">Close</button></div>`); $('#cr-x').onclick = closeDlg; }
}
function showCrowd(sum, opt) {
  const n = sum.n || 0, pc = v => Math.round(v * 100) + '%';
  const rows = CAND.map(L => ({ L, c: sum.lines[L.id] || 0, share: n ? (sum.lines[L.id] || 0) / n : 0, mine: S.chosen.has(L.id) })).sort((a, b) => b.share - a.share || a.L.name.localeCompare(b.L.name));
  const max = Math.max(0.01, ...rows.map(r => r.share)), wanted = rows.filter(r => r.share > 0.5), topOther = rows.find(r => r.L.origin !== 'official' && r.c > 0), offRows = rows.filter(r => r.L.origin === 'official'), lowOff = offRows[offRows.length - 1];
  const both = wanted.filter(r => r.mine).length, offAvg = offRows.reduce((s, r) => s + r.share, 0) / Math.max(1, offRows.length), citRows = rows.filter(r => r.L.origin === 'citizen'), citAvg = citRows.reduce((s, r) => s + r.share, 0) / Math.max(1, citRows.length);
  show(h`<h2>What people chose</h2>
    ${opt.thanks ? h`<div class="thanks">Thank you. Your plan is in the count.${opt.again ? ' It replaced your earlier plan.' : ''}</div>` : ''}
    ${n === 0 ? h`<p>No plans yet. Build a plan and be the first to send one.</p>` : h`
    <p><b>${fmt.n(n)}</b> ${n === 1 ? 'plan' : 'plans'} so far, with ${sum.avgLines} lines each on average. Each browser counts once, with its latest plan.</p>
    ${n < 30 ? h`<p class="note">This is a small number of plans. Do not read much into the shares yet.</p>` : ''}
    <ul class="ins">
      ${topOther ? h`<li>Most wanted line that is <b>not</b> in the official plan: <b>${shortName(topOther.L)}</b>, in ${pc(topOther.share)} of plans.</li>` : ''}
      ${lowOff ? h`<li>Least wanted line of the official plan: <b>${shortName(lowOff.L)}</b>, in ${pc(lowOff.share)} of plans.</li>` : ''}
      <li>An official line is in ${pc(offAvg)} of plans on average. A line that citizens ask for is in ${pc(citAvg)}.</li>
      ${S.chosen.size && wanted.length ? h`<li>Your plan has ${both} of the ${wanted.length} lines that more than half of the people picked.</li>` : ''}</ul>
    <div class="key">${Object.values(ORIGIN).map(([c, t]) => h`<span><i style="background:${c}"></i>${t}</span>`)}</div>
    <div class="crowd">${rows.map(r => h`<div class="crow" data-id="${r.L.id}" title="${r.c} of ${n} plans"><span class="nm">${shortName(r.L)}${r.mine ? h`<em>yours</em>` : ''}</span><span class="bx"><i style="width:${Math.max(0.5, r.share / max * 100)}%;background:${(ORIGIN[r.L.origin] || ORIGIN.gov)[0]}"></i></span><span class="vl">${pc(r.share)}</span></div>`)}</div>
    <p class="note">Share of plans that include each line. Click a line to read about it.</p>
    ${MEASURES.length ? h`<h3 class="crowd-h">${ACC.title}</h3><div class="crowd">${MEASURES.map(m => ({ m, share: n ? (sum.lines[m.id] || 0) / n : 0, c: sum.lines[m.id] || 0 })).map(r => h`<div class="crow" data-id="${ACCESS.line}" title="${r.c} of ${n} plans"><span class="nm">${r.m.name}${S.chosen.has(r.m.id) ? h`<em>yours</em>` : ''}</span><span class="bx"><i style="width:${Math.max(0.5, r.share / max * 100)}%;background:${r.m.color}"></i></span><span class="vl">${pc(r.share)}</span></div>`)}</div>` : ''}`}
    <div class="acts">${wanted.length ? h`<button class="btn primary" id="cr-load">Load the people's plan</button>` : ''}${opt.thanks && [...S.chosen].some(isLine) ? h`<button class="btn${wanted.length ? '' : ' primary'}" id="cr-share">Share my plan</button>` : ''}${S.chosen.size ? h`<button class="btn" id="cr-link">Copy a link to my plan</button>` : ''}<button class="btn" id="cr-x">Close</button><span id="cr-msg" class="note" role="status"></span></div>`);
  $('#cr-x').onclick = closeDlg;
  if ($('#cr-load')) $('#cr-load').onclick = () => { setPlan(wanted.map(r => r.L.id), null); closeDlg(); toast(`The people's plan: the ${wanted.length} lines that more than half of the plans include.`, 4500); };
  if ($('#cr-share')) $('#cr-share').onclick = openShare;
  if ($('#cr-link')) $('#cr-link').onclick = async () => { try { await navigator.clipboard.writeText(planLink()); $('#cr-msg').textContent = 'Link copied.'; } catch (e) { $('#cr-msg').textContent = planLink(); } };
  document.querySelectorAll('#dlg .crow').forEach(el => { el.onclick = () => { closeDlg(); select({ type: 'line', id: el.dataset.id }); }; });
}

// ---- the buttons in the Lines pane
export function drawSendState() {
  const b = $('#btn-submit'), sent = store.get(SENT), now = [...S.chosen].sort().join('.'); if (!b) return;
  const sh = $('#btn-share'); if (sh) sh.disabled = ![...S.chosen].some(isLine);
  b.disabled = !S.chosen.size; b.textContent = sent && sent.lines.join('.') === now && now ? 'Plan sent ✓' : sent ? 'Send my new plan' : 'Send my plan';
}
export function initSubmit() {
  $('#btn-submit').onclick = openSubmit; $('#btn-crowd').onclick = openCrowd; if ($('#btn-share')) $('#btn-share').onclick = openShare; $('#dlg-x').onclick = closeDlg;
  $('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDlg(); }); addEventListener('keydown', e => { if (e.key === 'Escape') closeDlg(); });
  drawSendState();
}
