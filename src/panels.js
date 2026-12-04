// Panels: city summary, selected item, missions, the World controls, and the data + model page.
// Words and numbers that belong to one city come from its pack (core.js: CITY, TEXT, NAMES). The rest is the same for every city.
import { h, put, $ } from './dom.js';
import { S, M, D, PAR, WORLD0, CITY, CAL, fmt, short, NAMES as N, TEXT, HAS_SUB, PATHS, YEARS, YEAR0, YEAR1, growthOf, peopleIn, cap, ACCESS, ACC, MEASURES, isMeasure, isLine, UNVAL } from './core.js';
import { tagFor, ratingOf, toggle, select, setWorld, setCostBasis, isToday, liveRoad, gapsNow, gapsReady, flyTo, showLayer } from './app.js';
import { fill } from './city.js';
import { stateOf, PAST } from './roadworks.js';
import { lineNature, planNature, lakeName, touches, isClose, BASIS } from './nature.js';
import { lineDay, advise, hoursText, HOURS } from './service.js';
import { hubSpots, linkText } from './xlinks.js';
const NAT = D.nature;   // cost to nature of building lines (optional nature.json)

const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
const bars = (rows, max, color) => h`<div class="rows">${rows.map(r => h`<div class="row" data-sel="${r.sel || ''}"><span class="nm" title="${r.name}">${r.name}</span><span class="bx"><i style="width:${Math.max(1, r.v / max * 100)}%;background:${r.color || color}"></i>${r.mark ? h`<u style="left:${Math.min(100, r.mark / max * 100)}%" title="${r.markTitle}"></u>` : ''}</span><span class="vl">${r.label}</span></div>`)}</div>`;
function wire(el) { el.querySelectorAll('[data-sel]').forEach(r => { const v = r.dataset.sel; if (!v) return; r.onclick = () => { const [type, id] = v.split(':'); select({ type, id: type === 'station' ? +id : id }); }; }); }
const pc = (v, d = 0) => (v * 100).toFixed(d) + '%', an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
// short road names for the charts: the pack can give its own pairs, for example ["Outer Ring Road", "ORR"]
const roadName = n => { for (const [a, b] of CITY.roadShort || []) n = n.replace(a, b); return n.replace(' (city part)', ', city').replace(' (outer part)', ', outer').replace(/ \(.*\)/, ''); };

// ------------------------------------------------------------------ grade
export function grade() {
  const im = S.imp; if (UNVAL || !S.chosen.size || im.dJ <= 0 || !im.costPerRider) return null;
  const GR = { densityShare: 0.45, valueCost: 0, ...(CITY.grade || {}) };   // a full score needs this share of today's riders per km, and at most this cost for each new rider
  const density = Math.min(1, im.ridersPerKm / (GR.densityShare * S.refRpk)), value = GR.valueCost ? Math.min(1, GR.valueCost / im.costPerRider) : density, score = Math.round(50 * density + 50 * value);
  const g = score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 50 ? 'C' : score >= 35 ? 'D' : 'E';
  const text = { A: 'Strong plan. Busy lines at a fair price.', B: 'Good plan. Most of the money goes where the riders are.', C: 'Mixed plan. Some lines carry too few people for their cost.', D: 'Weak plan. Long lines through thin suburbs pull it down.', E: 'White elephant. Much track, few riders.' }[g];
  return { g, score, text, color: { A: '#39d98a', B: '#9bd94a', C: '#ffc857', D: '#ff9a4a', E: '#ff6b6b' }[g] };
}

// ------------------------------------------------------------------ city tab
// the cost to nature of the lines in the plan
function natureCity(im) {
  const P = planNature(NAT, S.chosen); if (!P) return '';
  const per = im.dJ > 1000 ? P.trees / (im.dJ / 1000) : null, top = P.lines.filter(l => l.trees > 0).slice(0, 6), est = P.lines.some(l => l.basis !== 'count');
  const ref = planRef(), same = ref && ref.ids.length === S.chosen.size && ref.ids.every(id => S.chosen.has(id));
  const round = v => est ? Math.round(v / 100) * 100 : v;
  return h`<div class="sec"><h3>Cost to nature</h3><div class="kv"><span>Trees cut or moved</span><b>${est ? 'about ' : ''}${fmt.n(round(P.trees))}</b>${per != null ? h`<span>For each 1,000 new daily journeys</span><b>${fmt.n(per)} trees</b>` : ''}
      ${ref && !same ? h`<span>${ref.name}, for comparison</span><b>about ${fmt.n(Math.round(ref.trees / 100) * 100)} trees, ${ref.lakes} lake${ref.lakes === 1 ? '' : 's'}</b>` : ''}
      <span>Lakes touched</span><b>${P.touched.length || 'none'}</b>${P.over ? h`<span>Track over water</span><b>${fmt.n(P.over)} m</b>` : ''}${P.buffer ? h`<span>Track in lake buffer zones</span><b>${fmt.n(P.buffer)} m</b>` : ''}
      ${P.close.length ? h`<span>Lakes within ${NAT.nearM} m</span><b>${P.close.length} more</b>` : ''}<span>Streams and drains crossed</span><b>${P.drains}</b></div>
    ${top.length ? bars(top.map(l => { const L = M.lineById[l.id]; return { name: L.name.replace(/ \(.*/, ''), v: l.trees, color: L.color, label: (l.basis === 'estimate' ? '~' : '') + fmt.n(l.trees), sel: 'line:' + l.id }; }), top[0].trees) : ''}
    ${P.touched.length ? lakeList(P.touched.slice(0, 6), true) : ''}${P.touched.length > 6 ? h`<p class="note">And ${P.touched.length - 6} more. Click a line to see its lakes.</p>` : ''}
    <p class="note">${NAT.note || ''} "~" marks an estimate. Lakes touched: the track runs over the water or inside the lake's buffer zone. ${NAT.bufferNote || ''}</p></div>`;
}
// the official plan, as a yardstick for the cost to nature (the preset that the city's budget is based on)
let refCache;
function planRef() {
  if (refCache !== undefined) return refCache;
  const name = CITY.budget?.basis, pre = (CITY.presets || []).find(p => p[0] === name), ids = pre && Array.isArray(pre[1]) ? pre[1].filter(id => M.lineById[id] && M.lineById[id].cat !== 'open') : null;
  const P = ids && planNature(NAT, ids); return (refCache = P ? { name, ids, trees: P.trees, lakes: P.touched.length } : null);
}
const BUSC = CITY.buses || {};
export function renderCity() {
  const sc = S.sc, im = S.imp, any = S.chosen.size > 0, gr = grade(), sh = sc.share;
  const ls = Object.values(sc.lineStats).sort((a, b) => b.board - a.board), maxL = Math.max(...ls.map(l => Math.max(l.board, M.lineById[l.id].official || 0)));
  const top = [...sc.hubs].sort((a, b) => b.board - a.board).slice(0, 8);
  const roads = [...im.corridors].sort((a, b) => b.rel - a.rel).filter(c => c.rel > 0.002).slice(0, 7);
  put($('#tab-city'), h`
    ${gr ? h`<div class="sec"><h3>Your plan</h3><div class="grade"><div class="g" style="color:${gr.color}">${gr.g}</div><div><b>${gr.text}</b><div class="sub">${fmt.n(im.ridersPerKm)} new journeys per km of new track. The network without your lines has ${fmt.n(S.refRpk)}.</div></div></div></div>`
      : h`<div class="sec"><h3>${isToday() ? 'Today' : 'This world, no new lines'}</h3><div class="big">${fmt.lakh(sc.journeys)}</div><div class="sub">${N.rail} journeys a day on ${sc.km.toFixed(0)} km. Switch on lines at the left. Change the world in the World tab.</div></div>`}
    ${sc.subUsers > 0 ? h`<div class="sec"><h3>${N.Sub}</h3><div class="kv"><span>Journeys that use ${an(N.subTrain)}</span><b>${fmt.lakh(sc.subUsers)} a day</b><span>Their average ride on it</span><b>${(sc.subPkm / sc.subUsers).toFixed(1)} km</b><span>Share of all rail journeys</span><b>${pc(sc.subUsers / sc.journeys)}</b></div><p class="note">A journey that uses both ${an(N.subTrain)} and the ${N.rail} is one journey. The rider pays two fares.</p></div>` : ''}
    ${(() => { const ws = [...S.chosen].flatMap(worksOf).filter(w => w.phase === 'future'); if (!ws.length) return ''; const vh = ws.reduce((s, w) => s + w.impact.vehicleHoursADay, 0), cr = ws.reduce((s, w) => s + w.impact.lostValueCrore, 0);
      return h`<div class="sec"><h3>Building your plan</h3><div class="kv"><span>Roads with works</span><b>${new Set(ws.map(w => w.corridor)).size}</b><span>Extra delay while built</span><b>${fmt.lakh(vh)} vehicle-hours a day</b><span>People's time, over the works</span><b>${fmt.cur}${fmt.n(cr)} crore</b></div><p class="note">If all lines were built at once, for about 4 to 5 years each. Rough: lanes lost are estimates. Lines being built today are not counted here: their works are already on the roads.</p></div>`; })()}
    ${any ? natureCity(im) : ''}
    <div class="sec"><h3>Buses</h3><div class="kv"><span>Bus trips a day (model)</span><b>${fmt.lakh(sc.totals.bus)}</b>${S.ref !== sc ? h`<span>Change from no new lines</span><b>${fmt.sign(sc.totals.bus - S.ref.totals.bus)}${fmt.lakh(Math.abs(sc.totals.bus - S.ref.totals.bus))}</b>` : ''}${BUSC.boardings ? h`<span>Real count${BUSC.period ? ', ' + BUSC.period : ''}</span><b>${fmt.lakh(BUSC.boardings)} boardings</b>` : ''}</div>
      ${BUSC.boardings ? h`<p class="note">A trip with a change of bus is one trip but two boardings. Change the fleet, bus lanes and fares in the World tab.</p>` : ''}</div>
    <div class="sec"><h3>How people travel (motorised trips)</h3><div class="stack"><i style="width:${sh.metro * 100}%;background:#b04ad8"></i><i style="width:${sh.bus * 100}%;background:#4f8fe8"></i><i style="width:${sh.priv * 100}%;background:#8a93a3"></i></div>
      <div class="keys"><span><i style="background:#b04ad8"></i>${sc.subUsers > 0 ? `${N.Rail} and ${N.sub}` : N.Rail} ${pc(sh.metro, 1)}</span><span><i style="background:#4f8fe8"></i>Bus ${pc(sh.bus, 1)}</span><span><i style="background:#8a93a3"></i>${cap(PAR.vehicles.map(v => v.label || v.key).join(', '))} ${pc(sh.priv, 1)}</span></div>
      ${any && im.dJ > 0 ? h`<p class="note">Of the riders your lines add, ${pc(im.fromBus)} come from buses and ${pc(1 - im.fromBus)} from private vehicles.</p>` : h`<p class="note">All trips in the map area, about ${fmt.lakh(sc.totals.all)} a day.</p>`}</div>
    <div class="sec"><h3>Riders a day, by line</h3>${bars(ls.map(l => { const L = M.lineById[l.id]; return { name: L.name.replace(/ \(.*/, ''), v: l.board, color: L.color, label: fmt.lakh(l.board), sel: 'line:' + l.id, mark: L.official, markTitle: 'Official forecast: ' + fmt.lakh(L.official || 0) }; }), maxL)}
      <p class="note">A rider who changes lines is counted on both. White tick = the official forecast, where one exists.${UNVAL ? ' ' + UNVAL : ''}</p></div>
    ${trainsCity()}
    ${feederCity()}
    <div class="sec"><h3>Busiest stations in this plan</h3>${bars(top.map(s => ({ name: short(s.name), v: s.board, color: s.lines.length > 1 ? 'var(--interchange)' : M.lineById[s.lines[0]].color, label: fmt.lakh(s.board), sel: 'station:' + s.h })), top[0].board)}${UNVAL ? h`<p class="note">${UNVAL}</p>` : ''}</div>
    <div class="sec"><h3>Roads: fewer vehicles</h3>${roads.length ? h`${bars(roads.map(c => ({ name: roadName(c.name), v: c.rel, color: '#39d98a', label: '−' + (c.rel * 100).toFixed(1) + '%', sel: 'corridor:' + c.id })), Math.max(0.1, roads[0].rel))}<p class="note">${S.world.longRun ? `Long run: ${pc(PAR.inducedLong)} of the freed road space fills up again, and people change where they go.` : 'First years: people keep their homes and jobs. Switch to the long run in the World tab.'}</p>`
      : h`<p class="note">No change yet. Roads are drawn in red on the map. Width shows vehicles a day.</p>`}</div>
    ${gapsSec()}
    <div class="sec"><h3>Air and climate, per day</h3><div class="kv">
      <span>Exhaust PM2.5 avoided</span><b>${im.pmKg.toFixed(0)} kg (${fmt.pct(im.pmKg / PAR.cityPmKgPerDay, 2)} of vehicle exhaust)</b>
      <span>NOx avoided</span><b>${fmt.n(im.noxKg)} kg (${fmt.pct(im.noxKg / PAR.cityNoxKgPerDay, 2)})</b>
      <span>CO₂ avoided on roads</span><b>${(im.roadCo2 + im.fuelCo2 + im.busCo2).toFixed(0)} t</b>
      <span>CO₂ added by ${N.rail} electricity</span><b>${im.metroCo2.toFixed(0)} t</b>
      <span>Net CO₂</span><b style="color:${im.netCo2 > 0.5 ? 'var(--bad)' : im.netCo2 < -0.5 ? 'var(--good)' : 'inherit'}">${im.netCo2 > 0.5 ? '+' : im.netCo2 < -0.5 ? '−' : ''}${Math.abs(im.netCo2).toFixed(0)} t</b></div>
      ${any ? h`<p class="note">The air near roads gets cleaner. The climate result depends on the power grid (now set to ${S.world.grid} kg CO₂ per kWh; ${TEXT.gridNote || `the grid of today is ${PAR.gridCo2}`}). ${TEXT.climateNote || 'Many new riders come from buses, which burn little fuel for each person.'} Change the grid in the World tab.</p>` : ''}</div>
    <div class="sec"><h3>Money</h3><div class="kv"><span>Cost of your lines</span><b>${fmt.cr(im.cost)}${RISK ? (likely() ? ' likely' : ' official') : ''}</b>${RISK && likely() && any ? h`<span>Official cost</span><b>${fmt.cr(im.costOfficial)}</b>` : ''}<span>New track</span><b>${im.newKm.toFixed(0)} km</b>${UNVAL ? '' : h`<span>Cost per new daily journey</span><b>${im.costPerRider ? fmt.rider(im.costPerRider, 1) : '–'}</b>`}
      <span>Fare income</span><b>${fmt.cur}${(sc.fareRev / M.costUnit).toFixed(2)}${fmt.unit ? ' ' + fmt.unit : ''} a day${any ? ` (${im.dFare >= 0 ? '+' : '−'}${Math.abs(im.dFare / M.costUnit).toFixed(2)})` : ''}</b><span>Average ${N.rail} trip</span><b>${sc.avgKm.toFixed(1)} km, ${sc.avgMin.toFixed(0)} min</b>${any ? h`<span>Time saved, all travellers</span><b>${fmt.lakh(im.hoursSaved)} hours a day</b>` : ''}</div>
      <p class="note">Fare income is before discounts. Time saved is weighted: a minute in traffic or waiting counts more than a minute riding. It includes road users who get faster roads.</p>${moneyFold(im, any)}</div>
    <p class="note" style="margin:14px 4px 0">${TEXT.cityFooter || (M.counted.size ? 'Open stations are fitted to real counts. ' : '') + 'New lines come from a transport model. Read them as rough sizes, not forecasts. See "Data and model".'}</p>`);
  wire($('#tab-city'));
  wireGaps();
}
// where should the next line go: road travel that no line of the plan runs along (gaps.js)
let gapsWait = 0;
function gapsSec() {
  if (!gapsReady() && !S.layers.gaps) {   // worked out just after the screen updates, so a click on a line stays quick
    clearTimeout(gapsWait); gapsWait = setTimeout(() => { const w = $('#gaps-wrap'); if (!w) return; gapsNow(); put(w, gapsBody()); wireGaps(); }, 60);
    return h`<div id="gaps-wrap"><div class="sec"><h3>Where should the next line go?</h3><p class="note">Working it out…</p></div></div>`; }
  return h`<div id="gaps-wrap">${gapsBody()}</div>`;
}
function wireGaps() { const w = $('#gaps-wrap'); if (!w) return; wire(w); w.querySelectorAll('[data-fly]').forEach(b => { b.onclick = () => { const [la, lo] = b.dataset.fly.split(',').map(Number); flyTo(la, lo, 12.6); }; }); const gb = $('#gaps-show'); if (gb) gb.onclick = () => showLayer('gaps', !S.layers.gaps); }
function gapsBody() {
  const g = gapsNow(), top = g.lines.filter(x => M.lineById[x.id].cat !== 'open').slice(0, 6), mx = Math.max(1, ...top.map(x => x.per));
  return h`<div class="sec" id="gaps-sec"><h3>Where should the next line go?</h3>
    <p class="sub">Journeys of 5 km or more that go by road because no ${N.rail} line in your plan runs along them.</p>
    <ol class="gaps">${g.places.map((p, i) => h`<li><button class="linkish" data-fly="${p.lat.toFixed(4)},${p.lng.toFixed(4)}"><b>${i + 1}.</b> Near ${short(p.near.name)}</button><span>${fmt.lakh(p.v)} a day, ${p.dir}</span></li>`)}</ol>
    <button class="btn" id="gaps-show">${S.layers.gaps ? 'Hide the gaps on the map' : 'Show the gaps on the map'}</button>
    <h3 style="margin-top:14px">Lines that run along the most of this travel</h3>
    ${bars(top.map(x => { const L = M.lineById[x.id]; return { name: L.name.replace(/ \(.*/, ''), v: x.per, color: L.color, label: ratingOf(S.marg[x.id]) || '', sel: 'line:' + x.id }; }), mx)}
    <p class="note">Each road journey is drawn as a straight line from where it starts to where it ends, and counted on a 1 km grid in its direction. A line scores on the travel within 1 km of its track that runs its way, for each km of line. Then check its numbers: some lines run along much travel but cost a lot for each new rider. From the model, not from live traffic.</p></div>`;
}

// ------------------------------------------------------------------ selected item
function hourChart(o) {
  const W = 316, H = 104, x0 = 6, x1 = W - 6, y0 = 84, hrs = [...Array(19)].map((_, i) => i + 5), mx = Math.max(...hrs.map(i => Math.max(o.hb[i], o.he[i])), 1);
  const X = i => x0 + (i - 5) / 18 * (x1 - x0), Y = v => y0 - v / mx * 68, line = a => hrs.map(i => `${X(i).toFixed(1)},${Y(a[i]).toFixed(1)}`).join(' ');
  const pk = a => hrs.reduce((m, i) => a[i] > a[m] ? i : m, 5), pb = pk(o.hb), pe = pk(o.he);
  const lab = (i, v, txt, col) => h`<text x="${Math.max(30, Math.min(W - 34, X(i)))}" y="${Math.max(10, Y(v) - 5)}" fill="${col}" font-size="10.5" text-anchor="middle">${txt}</text>`;
  return h`<svg width="${W}" height="${H}" role="img" aria-label="Riders by hour on a weekday"><line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="rgba(255,255,255,.18)"/>
    <polyline points="${line(o.he)}" fill="none" stroke="#7cc4ff" stroke-width="1.8"/><polyline points="${line(o.hb)}" fill="none" stroke="#ffffff" stroke-width="1.8"/>
    ${lab(pb, o.hb[pb], 'in ' + fmt.n(o.hb[pb]), '#ffffff')}${Math.abs(pe - pb) > 2 || Math.abs(o.he[pe] - o.hb[pb]) / mx > 0.2 ? lab(pe, o.he[pe], 'out ' + fmt.n(o.he[pe]), '#7cc4ff') : ''}
    ${[6, 9, 12, 15, 18, 21].map(i => h`<text x="${X(i)}" y="${H - 5}" fill="#6b7689" font-size="10" text-anchor="middle">${i > 12 ? i - 12 + ' pm' : i === 12 ? 'noon' : i + ' am'}</text>`)}</svg>`;
}
const pills = ids => h`${ids.map(id => h`<span class="pill"><i style="background:${M.lineById[id].color}"></i>${M.lineById[id].name}</span>`)}`;
const sources = L => h`<div class="src">Sources: ${(L.sources || []).map((u, i) => h`${i ? ' · ' : ''}<a href="${u}" target="_blank" rel="noopener">${host(u)}</a>`)}</div>`;
const sumH = (a, i, j) => a.slice(i, j).reduce((x, y) => x + y, 0);

export function renderDetail() {
  const el = $('#tab-detail'), sel = S.sel;
  if (!sel) { put(el, h`<div class="empty">Click a station, a ${N.rail} line or a road on the map.</div>`); return; }
  if (sel.type === 'station') {
    const s = S.sc.hubs.find(x => x.h === sel.id); if (!s) { put(el, h`<div class="empty">This station is not in your plan now.</div>`); return; }
    const was = S.ref.hubs.find(x => x.h === sel.id), o = s.obs, RD = D.ridership || {}, top = o && RD.top ? RD.top[M.H[s.h].obsName] : null, hours = !!(o && o.hb && o.he), mb = hours ? sumH(o.hb, 5, 12) : 0, me = hours ? sumH(o.he, 5, 12) : 0;
    const sp = s.lines.length > 1 ? hubSpots(M, s) : null, nm = ls => ls.map(id => M.lineById[id].name).join(' and ');
    put(el, h`<div class="sec"><div class="big" style="font-size:22px">${s.name}</div><div style="margin-top:8px">${pills(s.lines)}</div></div>
      ${sp ? h`<div class="sec"><h3>Changing lines here</h3>${sp.links.map(k => h`<p class="note" style="color:var(--ink)"><b>${nm(k.from.lines)} to ${nm(k.to.lines)}:</b> ${linkText(k)}${k.note ? ' ' + k.note : ''}${k.src.length ? h` Source: ${k.src.map((u, i) => h`${i ? ' · ' : ''}<a href="${u}" target="_blank" rel="noopener">${host(u)}</a>`)}` : ''}</p>`)}<p class="note">Separate buildings. The time counts the walk, the stairs and the change; the wait for the next train comes on top.</p></div>` : ''}
      ${o ? h`<div class="sec"><h3>Real count${RD.period ? ', ' + RD.period : ''}</h3><div class="big">${fmt.n(o.board)}</div><div class="sub">people board here on an average day. ${fmt.n(o.exit)} get off.</div>
        ${o.boardWk != null && o.boardWe != null ? h`<div class="kv" style="margin-top:8px"><span>Weekday</span><b>${fmt.n(o.boardWk)}</b><span>Weekend</span><b>${fmt.n(o.boardWe)}</b></div>` : ''}</div>
        ${hours ? h`<div class="sec"><h3>A weekday, hour by hour</h3>${hourChart(o)}<p class="note">${mb > me * 1.25 ? 'More people enter in the morning: mostly homes around here.' : me > mb * 1.25 ? 'More people arrive in the morning: mostly jobs around here.' : 'Morning flow is balanced: a mix of homes and jobs.'}</p></div>` : ''}
        ${top && top.length ? h`<div class="sec"><h3>Where its riders go (real${RD.odPeriod ? ', ' + RD.odPeriod : ''})</h3>${bars(top.map(([n, v]) => ({ name: short(n), v, color: '#8fa3c0', label: fmt.n(v) })), top[0][1])}<p class="note">Trips a day in both directions.</p></div>` : ''}`
        : h`<div class="sec"><p class="note">${s.approx ? 'No station list is published for this line. This position is indicative.' : 'No real count exists for this station yet.'} The numbers below come from the model.${UNVAL ? ' ' + UNVAL : ''}</p></div>`}
      ${stationAccess(s.h)}
      <div class="sec"><h3>In your plan and world</h3><div class="kv"><span>Boardings a day (model)</span><b>${fmt.n(s.board)}</b>${was && was.board > 1 ? h`<span>Change from no new lines</span><b>${fmt.sign(s.board - was.board)}${fmt.n(Math.abs(s.board - was.board))} (${fmt.sign(s.board - was.board)}${Math.abs((s.board / was.board - 1) * 100).toFixed(0)}%)</b>` : ''}
        ${s.xfer > 50 ? h`<span>Change trains here</span><b>${fmt.n(s.xfer)}</b>` : ''}<span>Riders who start from home here</span><b>${pc(s.prod / Math.max(1, s.prod + s.attr))}</b><span>People within about 1 km</span><b>${fmt.lakh(s.pop)}</b><span>Jobs and other trip ends (estimate)</span><b>${fmt.lakh(s.jobs)}</b></div>
        ${o && TEXT.countNote && isToday() && !S.chosen.size ? h`<p class="note">${TEXT.countNote}</p>` : ''}</div>`);
    return;
  }
  if (sel.type === 'work') { const w = M.works.find(x => x.id === sel.id); if (w && w.kind === 'metro') { select({ type: 'line', id: w.line }, false, true); return; } renderWork(el, w); return; }
  if (sel.type === 'pastwork') { const p = PAST.find(x => x.id === sel.id); if (!p) return;
    put(el, h`<div class="sec"><div class="big" style="font-size:22px">${p.name}</div><div class="sub">Opened ${p.opened}${p.cost ? ' · ' + p.cost : ''}</div></div>
      <div class="sec"><h3>What it did</h3>${p.evidence.map(e => h`<p class="note" style="color:var(--ink)">${e}</p>`)}</div>
      <div class="sec"><p class="note">The pattern: the junction gets better at once, the queue moves to the next signal within days, and in about 5 years traffic grows into the new space.</p>${sources(p)}</div>`); return; }
  if (sel.type === 'corridor') {
    const c = S.imp.corridors.find(x => x.id === sel.id), d = M.C.find(x => x.id === sel.id);
    put(el, h`<div class="sec"><div class="big" style="font-size:22px">${c.name}</div><div class="sub">Road corridor, ${d.km} km</div></div>
      <div class="sec"><h3>Traffic count</h3><div class="big">${fmt.lakh(c.vol)}</div><div class="sub">vehicles a day (data quality: ${{ A: 'good', B: 'fair, about 10 years old', C: 'rough', D: 'my estimate, no count found' }[d.q]})</div><p class="note">${d.note}</p></div>
      ${(() => { const l = liveRoad(sel.id); return l ? h`<div class="sec"><h3>Now (live)</h3><div class="kv"><span>Speed now</span><b>${l.speed} km/h</b><span>Free flow</span><b>${l.free} km/h</b></div><p class="note">TomTom Traffic API, at one point near the middle of the road. Updated each hour.${l.closed ? ' Closed at that point.' : ''}</p></div>` : ''; })()}
      <div class="sec"><h3>In your plan and world</h3><div class="kv"><span>Fewer vehicles</span><b>${(c.rel * 100).toFixed(1)}%</b><span>That is about</span><b>${fmt.n(c.removed)} a day</b><span>Peak speed</span><b>${c.speed0.toFixed(0)} → ${c.speed.toFixed(1)} km/h</b></div>
      <p class="note">The model routes every private trip on the OpenStreetMap main-road network and counts those that use this road. The percentage change is applied to the real count. Speed uses the standard BPR road formula. No public speed data exists per road, so each road starts from the city average.</p></div>`);
    return;
  }
  const L = M.lineById[sel.id], on = L.cat === 'open' || S.chosen.has(L.id), st = S.sc.lineStats[L.id], m = S.marg[L.id];
  const hubs = S.sc.hubs.filter(x => x.lines.includes(L.id)).sort((a, b) => b.board - a.board).slice(0, 6);
  put(el, h`<div class="sec"><div class="big" style="font-size:22px;color:${L.color}">${L.name}</div><div class="sub">${L.route}</div>
      ${L.cat !== 'open' ? h`<div style="margin-top:10px"><button class="btn${on ? '' : ' primary'}" id="d-toggle">${on ? 'Remove from my plan' : 'Add to my plan'}</button></div>` : ''}</div>
    <div class="sec"><h3>Facts</h3><div class="kv"><span>Status</span><b>${L.status}</b>${L.target ? h`<span>Target</span><b>${L.target}</b>` : ''}${L.opened ? h`<span>Opened</span><b>${L.opened}</b>` : ''}<span>Length</span><b>${L.km} km, ${L.stations.length - (L.loop ? 1 : 0)} stations</b>${L.build ? h`<span>Build</span><b>${L.build}</b>` : ''}
      ${L.cost ? costRows(L) : ''}${L.proposedBy ? h`<span>Asked for by</span><b>${L.proposedBy}</b>` : ''}</div>
      ${L.costNote ? h`<p class="note">${L.costNote}</p>` : ''}${riskNote(L)}${contractsFold(L)}${L.note ? h`<p class="note">${L.note}</p>` : ''}${L.stationsNote ? h`<p class="note">${L.stationsNote}</p>` : ''}</div>
    <div class="sec"><h3>What the model says ${m ? tagFor(m) : ''}</h3>${UNVAL ? h`<p class="note">${UNVAL}</p>` : ''}<div class="kv">
      ${st ? h`<span>Riders a day on this line</span><b>${fmt.lakh(st.board)}</b>${UNVAL ? '' : h`<span>Busiest section, peak hour</span><b>${fmt.n(st.phpdt)} one way</b><span>That is</span><b style="color:${st.load > 1 ? 'var(--bad)' : 'inherit'}">${Math.round(st.load * 100)}% of train capacity</b>`}<span>A train every (all-day average)</span><b>${st.headway.toFixed(1)} min</b><span>Speed with stops</span><b>${st.kmh} km/h</b>` : ''}
      ${m ? h`<span>New journeys if built alone</span><b>+${fmt.lakh(m.dJ)}</b><span>New journeys per km</span><b>${fmt.n(m.rpk)} (network now ${fmt.n(S.refRpk)})</b>${UNVAL ? '' : h`<span>Cost per new daily journey</span><b>${fmt.rider(m.cpr, 1)}</b>`}` : ''}
      ${L.official ? h`<span>Official forecast</span><b>${fmt.lakh(L.official)} (${L.officialNote})</b>` : ''}</div>
      ${!UNVAL && st && st.load > 1 ? h`<p class="note">Full at the peak. Crowding already puts some riders off in this number. The rest must spread over about ${(st.load * 1).toFixed(1)} hours of full trains in each peak. More trains per hour would carry them.</p>` : ''}
      ${L.official && m ? h`<p class="note">The model gives ${fmt.lakh(st ? st.board : m.board)} against the official ${fmt.lakh(L.official)}.${TEXT.forecastNote ? ' ' + TEXT.forecastNote : ''}</p>` : ''}</div>
    ${accessSec(L)}
    ${trainsSec(L)}
    ${lineAccess(L)}
    ${buildWorks(L)}
    ${natureSec(L)}
    ${L.forText ? h`<div class="sec"><h3>The debate</h3><div class="fa"><b>For</b>${L.forText}</div><div class="fa ag"><b>Against</b>${L.againstText}</div></div>` : ''}
    ${st && hubs.length ? h`<div class="sec"><h3>Its busiest stations</h3>${bars(hubs.map(s => ({ name: short(s.name), v: s.board, color: L.color, label: fmt.lakh(s.board), sel: 'station:' + s.h })), hubs[0].board)}</div>` : ''}
    <div class="sec">${sources(L)}</div>`);
  const b = $('#d-toggle'); if (b) b.onclick = () => toggle(L.id); wire(el);
  const tb = $('#trains-test'); if (tb) tb.onclick = () => testTrains(L.id);
  el.querySelectorAll('[data-acc]').forEach(r => { const id = r.dataset.acc; r.onclick = () => toggle(id);
    r.onkeydown = e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); toggle(id); document.querySelector(`[data-acc="${id}"]`)?.focus({ preventScroll: true }); }; });
}

// ------------------------------------------------------------------ getting to a station: street layout for walking, feeder buses, parking (stations.json)
const ST = D.stations, GR_COL = { A: '#2fa84f', B: '#8bc34a', C: '#f2c029', D: '#f08a24', E: '#e0413b' };
export const stationFacts = hid => { if (!ST) return null; const H = M.H[hid]; for (const n of [H.name, ...H.plats.map(x => M.P[x].name)]) if (ST.stations[n] && ST.stations[n].grade) return { name: n, ...ST.stations[n] }; return null; };   // stations with a walking grade
const gradeTxt = g => (ST.grades.find(x => x[0] === g) || [])[2] || '';
const terminalOrBig = hid => { const H = M.H[hid], ends = H.plats.some(x => { const p = M.P[x], L = M.lineById[p.line]; return p.k === 0 || p.k === L.stations.length - (L.loop ? 2 : 1); }); return ends || new Set(H.plats.map(x => M.P[x].line)).size > 1; };   // an end of a line, or an interchange
function role(hid) { const H = M.H[hid], d = Math.hypot((H.lat - M.centre[0]) * 110.574, (H.lng - M.centre[1]) * 111.32 * Math.cos(M.centre[0] * Math.PI / 180));
  return terminalOrBig(hid) || d > 14 ? 'Park-and-ride station: an end, an interchange or far from the centre' : 'City station: walk, bus or drop-off'; }
// a pack with bus routes near its stations but no walking grade
function busesOnly(hid) {
  const H = M.H[hid], f = ST && [H.name, ...H.plats.map(x => M.P[x].name)].map(n => ST.stations[n]).find(x => x?.allRoutes);
  if (!f) return '';
  return h`<div class="sec" id="access-st"><h3>Getting to the station</h3><div class="kv"><span>Nearby bus routes (busiest, not designated feeders)</span><b>${f.feeders?.length ? f.feeders.join(', ') : 'None within 400 m'}</b>
    ${f.busTrips != null ? h`<span>All bus trips stopping within 400 m</span><b>${fmt.n(f.busTrips)} a weekday</b>` : ''}</div>
    <p class="note">${ST.method}</p><p class="note">${ST.notes.join(' ')}</p>${sources({ sources: ST.sources.map(x => x[1]) })}</div>`;
}
function stationAccess(hid) {
  const f = stationFacts(hid); if (!f) return busesOnly(hid);
  const lines = new Set(M.H[hid].plats.map(x => M.P[x].line)), openNow = [...lines].some(id => M.lineById[id].cat === 'open');
  const park = f.parkNone ? `None${f.parkNoneSrc ? ` (${f.parkNoneSrc})` : ''}` : f.parkTwBm != null ? `${fmt.n(f.parkTwBm)} two-wheelers${f.parkCarBm >= 0 ? `, ${fmt.n(f.parkCarBm)} cars` : ''} (${f.parkSrc})` : f.parkTwProp != null ? `Proposed: ${fmt.n(f.parkTwProp)} two-wheelers${f.parkCarProp ? `, ${fmt.n(f.parkCarProp)} cars` : ''} ${f.parkPropSrc ? ` (${f.parkPropSrc})` : ' (proposed)'}` : openNow ? 'Not listed by BMRCL' : 'Not announced';
  const osm = [f.parkCar ? `${f.parkCar} for cars` : '', f.parkTw ? `${f.parkTw} for two-wheelers` : '', f.parkBike ? `${f.parkBike} for cycles` : ''].filter(Boolean).join(', ');
  return h`<div class="sec" id="access-st"><h3>Getting to the station</h3>
    <div class="walkgrade"><b style="background:${GR_COL[f.grade]}">${f.grade}</b><div><div class="t">Street layout for walking: ${f.walk} of 100</div><div class="m">${gradeTxt(f.grade)}</div></div></div>
    <div class="kv" style="margin-top:8px"><span>Reach on foot in 800 m</span><b>${Math.round(f.reach * 100)}% of the circle (${f.pts[0]} of 40)</b><span>Block size</span><b>${f.p90 ? `90% of street sides under ${f.p90} m` : 'no data'} (${f.pts[1]} of 40)</b><span>Wide fast roads within 300 m</span><b>${f.bigKm.toFixed(1)} km (${f.pts[2]} of 20)</b>
      <span>Marked crossings within 500 m</span><b>${f.crossings} (as mapped)</b>${f.sidewalk != null ? h`<span>Main roads with a mapped footpath</span><b>${Math.round(f.sidewalk * 100)}% (as mapped)</b>` : ''}</div>
    <div class="kv" style="margin-top:10px"><span>${f.allRoutes ? 'Nearby bus routes (busiest, not designated feeders)' : 'Feeder buses'}</span><b>${f.feeders && f.feeders.length ? h`${f.feeders.join(', ')}${f.feederTrips ? ` (${fmt.n(f.feederTrips)} trips a weekday)` : ''}` : 'None within 400 m'}</b>
      ${f.busTrips != null ? h`<span>All bus trips stopping within 400 m</span><b>${fmt.n(f.busTrips)} a weekday</b>` : ''}
      ${f.needPop != null ? h`<span>People 1 to 3.5 km away (beyond a walk)</span><b>${fmt.lakh(f.needPop)}${f.needCtx !== 'open' ? ' when its line opens' : ''}</b>` : ''}
      <span>Parking</span><b>${park}</b>${osm ? h`<span>Parking places mapped within 400 m</span><b>${osm}</b>` : ''}${f.freeCycle ? h`<span>Cycles</span><b>Free cycle parking</b>` : ''}<span>Role</span><b>${role(hid)}</b></div>
    <p class="note">${ST.method}</p><p class="note">${ST.notes.join(' ')}</p>${sources({ sources: ST.sources.map(x => x[1]) })}</div>`;
}
// for a line: the stations where a feeder bus would reach the most people beyond a walk, and the street layout of its stations
function lineAccess(L) {
  if (!ST) return ''; const rows = L.stations.map(st => ({ n: st.name, f: ST.stations[st.name] })).filter(r => r.f);
  if (!rows.length) return ''; const cnt = {}; for (const r of rows) cnt[r.f.grade] = (cnt[r.f.grade] || 0) + 1;
  const need = rows.filter(r => r.f.needPop != null && (L.cat !== 'open' || !(r.f.feeders && r.f.feeders.length))).sort((a, b) => b.f.needPop - a.f.needPop).slice(0, 4);
  return h`<div class="sec"><h3>Getting to its stations</h3><div class="grades">${'ABCDE'.split('').map(g => h`<span title="${gradeTxt(g)}"><b style="background:${GR_COL[g]}">${g}</b>${cnt[g] || 0}</span>`)}</div>
    <p class="sub" style="margin-top:4px">Street layout for walking around its ${rows.length} stations (OpenStreetMap). Click a station for the details.</p>
    ${need.length ? h`<p class="note" style="color:var(--ink)"><b>${L.cat === 'open' ? 'Feeder buses would help most at' : 'Plan feeder buses first at'}:</b> ${need.map(r => `${short(r.n)} (${fmt.lakh(r.f.needPop)} people beyond a walk${r.f.busTrips != null && r.f.busTrips < 300 ? ', few buses' : ''})`).join('; ')}.</p>` : ''}</div>`;
}
// City tab: open stations with many people beyond a walk and no feeder bus
function feederCity() {
  if (!ST) return ''; const seen = new Set(), rows = [];
  for (const hb of S.today.hubs) { const f = stationFacts(hb.h); if (!f || seen.has(f.name) || f.needCtx !== 'open' || (f.feeders && f.feeders.length)) continue; seen.add(f.name); rows.push({ h: hb.h, f }); }
  rows.sort((a, b) => b.f.needPop - a.f.needPop); const top = rows.slice(0, 7); if (!top.length) return '';
  return h`<div class="sec"><h3>Feeder buses: where they would help</h3>${bars(top.map(r => ({ name: short(r.f.name), v: r.f.needPop, color: '#4f8fe8', label: fmt.lakh(r.f.needPop), sel: 'station:' + r.h })), top[0].f.needPop)}
    <p class="note">Open stations with no ${Object.values(ST.stations)[0]?.allRoutes ? 'bus route' : 'BMTC feeder route'} within 400 m, by the people who live 1 to 3.5 km away: too far to walk, a short bus ride. Some have many ordinary buses nearby; click a station to see.${ST.notes[1] ? ' ' + ST.notes[1] : ''}</p></div>`;
}

// ------------------------------------------------------------------ the trains of a line: how full through the day, more or fewer trains, what they are
// service.js: real counts by hour where the pack has them (hourly.json), else the model; gaps from city.json service; facts from city.json trains
const SV = CITY.service || {}, TRN = (CITY.trains && CITY.trains.lines) || {};
const minText = v => (Number.isInteger(v) ? v : v.toFixed(1)) + ' min';
function dayOf(id) { return S.sc.lineStats[id] ? lineDay(M, S.sc, S.today, D, id) : null; }
function adviceOf(day) { return advise(day, { ...(SV.rules || {}), minGap: day.svc && day.svc.minGap || 2 }); }
function loadChart(day) {
  const W = 316, H = 118, x0 = 34, x1 = W - 4, y0 = 92, top = 1.6, hrs = HOURS, n = hrs.length, bw = (x1 - x0) / n, Y = v => y0 - Math.min(top, v) / top * 80, f1 = v => v.toFixed(1);
  const col = l => l > 1 ? 'var(--bad)' : l > 0.8 ? 'var(--warn)' : l >= 0.33 ? 'var(--good)' : '#6b8fbf';
  const rects = hrs.map((hh, i) => { const x = day.hours[hh]; if (!x.gap || !(x.demand > 0)) return ''; const v = x.load;
    return h`<rect x="${f1(x0 + i * bw + 1)}" y="${f1(Y(v))}" width="${f1(bw - 2)}" height="${f1(y0 - Y(v))}" rx="1.5" fill="${col(v)}"><title>${hh}:00, ${Math.round(v * 100)}% full: ${fmt.n(x.demand)} people an hour, trains carry ${fmt.n(x.cap)} (every ${minText(x.gap)})</title></rect>`; });
  const ticks = [6, 9, 12, 15, 18, 21].map(hh => h`<text x="${f1(x0 + (hh - hrs[0] + 0.5) * bw)}" y="${y0 + 14}" text-anchor="middle">${hh > 12 ? hh - 12 + 'p' : hh === 12 ? '12' : hh + 'a'}</text>`);
  const grid = [0.5, 1, 1.5].map(v => h`<line x1="${x0}" x2="${x1}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" class="${v === 1 ? 'full' : 'grid'}"/><text x="${x0 - 4}" y="${f1(Y(v) + 3)}" text-anchor="end">${v * 100}%</text>`);
  return h`<svg class="loadchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="How full the busiest part of the line is, hour by hour">${grid}${rects}${ticks}</svg>`;
}
function adviceText(L, day, a) {
  const g = x => minText(x), now = xs => { const v = [...new Set(xs.map(x => x.gap))].sort((p, q) => p - q); return v.length > 1 ? `${+v[0].toFixed(1)} to ${g(v[v.length - 1])}` : g(v[0]); }, out = [];
  if (a.more.length) { const need = Math.min(...a.more.map(x => x.need)), minG = day.svc && day.svc.minGap;
    out.push(h`<p class="advice more"><b>More trains ${hoursText(a.more.map(x => x.h))}.</b> The busiest part is over full. A train every ${g(need)} would keep it under ${Math.round(a.rules.target * 100)}% full (now every ${now(a.more)}).${minG && need < minG ? ` The signals allow a train every ${g(minG)} at best: beyond that it needs more lines, or new signals.` : ''}</p>`); }
  if (a.fewer.length) out.push(h`<p class="advice fewer"><b>${day.real ? 'Room for fewer trains' : 'The model sees room for fewer trains'} ${hoursText(a.fewer.map(x => x.h))}.</b> Under a third full. Trains could run every ${g(Math.min(...a.fewer.map(x => x.could)))} or so (now every ${now(a.fewer)}), and the trains saved could run where they are needed.</p>`);
  if (!out.length) out.push(h`<p class="advice ok"><b>About right all day.</b> The busiest part stays under full at every hour, and is never nearly empty.</p>`);
  return out;
}
function trainsSec(L) {
  const day = UNVAL ? null : dayOf(L.id), T = TRN[L.id], a = day ? adviceOf(day) : null;
  if (!day && !T) return '';
  const pk = a && a.peak, svc = day && day.svc, src = day && day.real ? `Real counts: ${D.hourly.asOf}, every trip put on its route.${Math.abs(day.scale - 1) > 0.02 ? ` In your plan the busiest part gets ${day.scale > 1 ? '+' : '−'}${Math.round(Math.abs(day.scale - 1) * 100)}% riders (model), so the bars are scaled.` : ''}` : 'From the model: its busiest hour, spread over the day as the city\'s hourly counts.';
  return h`<div class="sec" id="trains-sec"><h3>The trains</h3>
    ${day && pk ? h`<div class="sub">How full the busiest part is, hour by hour (100% = every train full, about 6 people standing per m²)</div>${loadChart(day)}
      <p class="note" style="margin-top:2px">Busiest: ${pk.h}:00${pk.from ? `, ${short(pk.from)} to ${short(pk.to)}` : ''}: ${fmt.n(pk.demand)} people an hour one way. Trains carry ${fmt.n(pk.cap)} (every ${minText(pk.gap)}, ${fmt.n(day.trainCap)} a train).</p>
      ${adviceText(L, day, a)}
      <p class="note">${src} ${svc ? `Train gaps: ${svc.peak} min at the peak, ${svc.off} min at other times${svc.weak ? ' (from news; may be a minute off)' : ''}.` : `Train gaps: the model's, ${minText(S.sc.lineStats[L.id].headway)} on average.`}</p>
      <button class="btn" id="trains-test">Test 25% more trains on this line</button><div id="trains-res" role="status"></div>` : ''}
    ${T ? h`<div class="kv" style="margin-top:10px"><span>Made by</span><b>${T.maker || '?'}</b>${T.built ? h`<span>Built at</span><b>${T.built}</b>` : ''}${T.fleet ? h`<span>Trains</span><b>${T.fleet}</b>` : ''}${T.cars ? h`<span>Train</span><b>${T.cars}${T.cap ? `, ${fmt.n(T.cap)} people when full` : ''}</b>` : ''}${T.speed ? h`<span>Top speed</span><b>${T.speed}</b>` : ''}
      ${T.signal ? h`<span>Signalling</span><b>${T.signal}</b>` : ''}${T.auto ? h`<span>Driving</span><b>${T.auto}</b>` : ''}</div>${T.notes ? h`<p class="note">${T.notes}</p>` : ''}${T.sources && T.sources.length ? sources({ sources: T.sources }) : ''}` : ''}</div>`;
}
// 25% more trains on one line in this plan: what the model says it adds, and what the trains cost
function testTrains(id) {
  const out = $('#trains-res'); if (!out) return; out.innerHTML = '<p class="note">Working it out…</p>';
  setTimeout(() => {
    const st = S.sc.lineStats[id], ids = S.sc.enabled, wf = st.sub ? S.world.subFreq : S.world.freq, sc2 = M.scenario(ids, S.world, S.ref, { headway: { [id]: st.headway * wf / 1.25 } }), im2 = M.impact(sc2, S.ref);   // opt.headway is the line's own gap: the model divides it by the World frequency
    const dJ = sc2.journeys - S.sc.journeys, dV = im2.vehTrips - S.imp.vehTrips, L = M.lineById[id], svc = (SV.lines || {})[id], gap = svc ? svc.peak / wf : st.headway * M.PAR.peakHeadwayFactor;   // the timetable's peak gap in this world
    const turn = 5, rt = 2 * L.km / st.kmh * 60 + 2 * turn, need = g => Math.ceil(rt / g), extra = need(gap / 1.25) - need(gap), cost = SV.trainCost ? extra * SV.trainCost : null;
    put(out, h`<div class="kv" style="margin-top:8px"><span>New journeys a day</span><b>${dJ >= 0 ? '+' : '−'}${fmt.n(Math.abs(dJ))}</b><span>Vehicle trips off the road</span><b>${fmt.n(Math.max(0, dV))} a day</b>
      <span>Peak gap</span><b>${minText(+gap.toFixed(1))} → ${minText(+(gap / 1.25).toFixed(1))}${svc && svc.minGap && gap / 1.25 < svc.minGap ? ` (the signals allow ${minText(svc.minGap)} at best)` : ''}</b><span>Extra trains at the peak</span><b>about ${extra}${cost ? ` (${fmt.cr(cost)} to buy)` : ''}</b></div>
      <p class="note">Model run with trains every ${minText(+(st.headway / 1.25).toFixed(1))} instead of ${minText(+st.headway.toFixed(1))} on average, all day. Shorter waits win riders from roads and buses; full trains put some off. Trains needed: a round trip of about ${Math.round(rt)} min divided by the peak gap.${SV.trainCostNote ? ' ' + SV.trainCostNote : ''}</p>`);
  }, 20);
}
// For the City tab: every line in the plan, how full at its busiest hour, and the advice
function trainsCity() {
  if (UNVAL) return '';
  const rows = Object.keys(S.sc.lineStats).map(id => { const day = dayOf(id); if (!day) return null; const a = adviceOf(day); return a.peak ? { id, a, day } : null; }).filter(Boolean).sort((p, q) => q.a.peak.load - p.a.peak.load);
  if (!rows.length) return '';
  const tag = (a, real) => a.verdict === 'more' ? h`<span class="tag bad">More trains</span>` : a.verdict === 'fewer' && real ? h`<span class="tag ok">Could run fewer</span>` : h`<span class="tag good">About right</span>`;   // "fewer" only on real counts
  return h`<div class="sec"><h3>Trains: more or fewer?</h3><div class="rows">${rows.map(r => { const L = M.lineById[r.id]; return h`<div class="row trow" data-sel="line:${r.id}"><span class="nm">${L.name.replace(/ \(.*/, '')}</span><span class="vl" style="min-width:auto">${Math.round(r.a.peak.load * 100)}% at ${r.a.peak.h}:00</span>${tag(r.a, r.day.real)}</div>`; })}</div>
    <p class="note">How full the busiest part of each line gets at its busiest hour. ${D.hourly ? `Real counts (${D.hourly.asOf}): ${Object.keys(D.hourly.lines).map(id => M.lineById[id].name.replace(/ \(.*/, '')).join(', ')}. Others: the model.` : 'From the model.'} Click a line for the hours and the trains.</p></div>`;
}

// ------------------------------------------------------------------ ways to reach the stations of one line (city pack: access)
// Each option is a switch. Its numbers: the option on its own, with the line built, against the line without it (marginal.js).
const accCost = (m, g) => { const sh = ACC.shuttle, onlyBus = m.parts.shuttle && !m.parts.walk && !m.parts.links;
  return onlyBus && sh.years ? `${fmt.cr(g.cost)} for ${sh.years} years of running (${fmt.cur}${(g.cost / sh.years).toFixed(1)}${fmt.unit ? ' ' + fmt.unit : ''} a year)` : `${fmt.cr(g.cost)} (${fmt.n(g.costLo)} to ${fmt.n(g.costHi)})`; };
function accessSec(L) {
  if (!ACCESS || L.id !== ACCESS.line) return '';
  const rows = MEASURES.map(m => ({ m, g: S.marg[m.id], on: S.chosen.has(m.id) })), max = Math.max(1, ...rows.map(r => r.g ? r.g.dJ : 0)), done = rows.filter(r => r.g && r.g.dJ > 0);
  const best = done.length > 1 ? done.reduce((a, b) => (b.g.cpr < a.g.cpr ? b : a)) : null, onN = rows.filter(r => r.on).length;
  return h`<div class="sec" id="access-sec"><h3>${ACC.title}</h3>${ACC.intro ? h`<p class="sub acc-intro">${ACC.intro}</p>` : ''}
    ${rows.map(({ m, g, on }) => h`<div class="card acc-opt${on ? ' on' : ''}" data-acc="${m.id}" role="switch" aria-checked="${on}" tabindex="0"><i class="sw" style="background:${m.color}"></i>
      <div><div class="t">${m.name}</div><div class="m">${m.sub}</div>
        ${g ? h`<div class="acc-bar"><span><i style="width:${Math.max(1.5, g.dJ / max * 100)}%;background:${m.color}"></i></span><b>+${fmt.n(g.dJ)}</b></div>
          <div class="p">${accCost(m, g)} · <b>${fmt.rider(g.cpr, 1)}</b> per new rider</div>` : h`<div class="p">Working out the numbers…</div>`}</div>
      <span class="sw-toggle"></span></div>`)}
    ${best ? h`<p class="note acc-best">Most new riders for the money: <b>${best.m.name}</b>, ${fmt.rider(best.g.cpr, 1)} for each new daily journey. ${L.name} itself: ${S.marg[L.id] ? fmt.rider(S.marg[L.id].cpr, 1) : '…'}.</p>` : ''}
    ${onN ? h`<p class="note">In your plan: ${onN} of these. The numbers at the top count them, with their cost.</p>` : ''}
    <p class="note">${ACC.notes[0] || ''}</p>${ACC.hard.note ? h`<p class="note">${ACC.hard.note}</p>` : ''}${ACC.notes.slice(1).map(t => h`<p class="note">${t}</p>`)}
    <div class="src">Sources:<ul class="acc-src">${ACC.sources.map(([t, u]) => h`<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`)}</ul></div></div>`;
}

// ------------------------------------------------------------------ the cost to nature of building a line (nature.json)
const TRACK = [['elev', 'on a viaduct'], ['ug', 'underground'], ['ground', 'at ground level']];
const trackText = b => TRACK.filter(([k]) => b[k] > 0).map(([k, t]) => `${(+b[k]).toFixed(1)} km ${t}`).join(', ');
const haText = ha => ha ? ` (${ha < 1 ? ha.toFixed(1) : fmt.n(ha)} ha)` : '';
const lakeHit = w => [w.over ? `${fmt.n(w.over)} m over the water` : '', w.buffer ? `${fmt.n(w.buffer)} m in its ${w.bufM} m buffer zone` : '',
  w.near > w.buffer ? `${fmt.n(w.near)} m within ${NAT.nearM} m` : ''].filter(Boolean).join(', ');
const lakeList = (ws, withLines) => h`<ul class="lakes">${ws.map(w => h`<li><b>${lakeName(w)}</b>${haText(w.ha)}${withLines && w.lines ? `, ${w.lines.map(id => M.lineById[id].name.replace(/ \(.*/, '')).join(' and ')}` : ''}: ${lakeHit(w)}${w.rough ? ' (rough: the line shape is a guess here)' : ''}.</li>`)}</ul>`;
const rateText = () => { const r = NAT.rates || {}; return r.elev ? `Estimate: about ${fmt.n(r.elev)} trees for each km on a viaduct${r.ground ? `, ${fmt.n(r.ground)} at ground level` : ''}${r.ug ? `, ${fmt.n(r.ug)} underground (stations and shafts)` : ''}, worked out from the official counts of other lines.` : ''; };
const srcLinks = us => us.length ? sources({ sources: us }) : '';
function natureSec(L) {
  const x = L.cat === 'open' ? null : lineNature(NAT, L.id); if (!x) return '';
  const hits = x.lakes.filter(touches), close = x.lakes.filter(isClose), under = x.lakes.filter(w => w.under);
  return h`<div class="sec"><h3>Cost to nature</h3><div class="kv"><span>Trees cut or moved</span><b>${x.basis === 'estimate' ? 'about ' : ''}${fmt.n(x.trees)}</b><span>Based on</span><b>${BASIS[x.basis]}</b>${trackText(x.build) ? h`<span>Track</span><b>${trackText(x.build)}</b>` : ''}
      <span>Lakes touched</span><b>${hits.length || 'none'}</b>${close.length ? h`<span>Lakes within ${NAT.nearM} m</span><b>${close.length} more</b>` : ''}<span>Streams and drains crossed</span><b>${x.drains}</b></div>
    ${hits.length || close.length ? lakeList([...hits, ...close]) : ''}
    ${under.length ? h`<p class="note">In a tunnel under ${under.map(lakeName).join(', ')}: not counted.</p>` : ''}
    ${x.treesNote ? h`<p class="note">${x.treesNote}</p>` : ''}${x.basis === 'estimate' ? h`<p class="note">${rateText()}</p>` : ''}${L.cat === 'uc' ? h`<p class="note">Being built: most of these trees are already gone.</p>` : ''}
    ${x.lakeNote ? h`<p class="note">${x.lakeNote}</p>` : ''}
    ${x.rough ? h`<p class="note">The shape of this line is mostly a sketch. The lakes it touches are a rough guess.</p>` : ''}
    <p class="note">Lakes, wetlands and drains: OpenStreetMap, measured along the line. See "Data and model".</p>${srcLinks(x.sources)}</div>`;
}

// ------------------------------------------------------------------ the cost of building a line: road space lost while it is built
const worksOf = id => M.works.filter(w => w.kind === 'metro' && w.line === id);
function buildWorks(L) {
  const ws = worksOf(L.id); if (!ws.length) return '';
  const vh = ws.reduce((s, w) => s + (w.impact.vehicleHoursADay || 0), 0), cr = ws.reduce((s, w) => s + (w.impact.lostValueCrore || 0), 0), yrs = Math.max(...ws.map(w => w.impact.years || 0));
  const uc = L.cat === 'uc', on = S.chosen.has(L.id);
  return h`<div class="sec"><h3>${uc ? 'Road works now' : 'While it is built'}</h3>
    ${bars(ws.map(w => ({ name: w.road.replace(/ \(.*\)/, ''), v: w.impact.building, color: '#ff9f1c', label: `+${w.impact.building} min` })), Math.max(...ws.map(w => w.impact.building), 1))}
    <p class="note">${uc ? (on ? 'In your plan this line is finished, so these roads get their lanes back.' : 'Barricades take a lane each way today. Put the line in your plan and the roads get their lanes back.') : `About ${yrs} years of works, with a lane lost each way along the line.`}
      Extra time for each vehicle at the peak, on that road. About <b>${fmt.lakh(vh)} vehicle-hours a day</b>${uc ? '' : h`, worth about <b>${fmt.cur}${fmt.n(cr)} crore</b> of people's time over the works`} (rough: an estimate of lanes lost and years).</p></div>`;
}

// ------------------------------------------------------------------ road works (flyovers and underpasses being built)
const STATE_TXT = { building: 'Being built', stalled: 'Stalled', open: 'Open', planned: 'Planned, not started', night: 'Being built, at night only', unknown: 'Status unclear' };
function renderWork(el, w) {
  if (!w) { put(el, h`<div class="empty">This road work is not in the data.</div>`); return; }
  const st = stateOf(w), I = w.impact || {}, y = S.world.year, rows = [['Before work', I.before, '#8fa3c0'], ['While it is built', I.building, '#ff9f1c'], ['When it opens', I.opened, '#39d98a'], ['5 years after opening', I.longRun, '#7cdcff'], ['5 years, no flyover', I.longNoBuild, '#8a93a3']];
  const mx = Math.max(...rows.map(r => r[1] || 0), 1), late = w.target && w.start ? '' : '';
  put(el, h`<div class="sec"><div class="big" style="font-size:22px">${w.name}</div><div class="sub">${w.road}${w.approxPosition ? ' · position approximate' : ''}</div></div>
    <div class="sec"><h3>Facts</h3><div class="kv"><span>Status (late 2026)</span><b>${w.status}</b>${w.start ? h`<span>Work started</span><b>${w.start}</b>` : ''}${w.target ? h`<span>Latest target</span><b>${w.target}</b>` : ''}${w.cost ? h`<span>Cost</span><b>${w.cost}</b>` : ''}
      ${I.yearsUnderWork ? h`<span>Years of work so far</span><b>${I.yearsUnderWork}</b>` : ''}<span>In ${y} (World tab)</span><b>${STATE_TXT[st.state] || st.state}${st.open && st.state !== 'open' ? ` · assumed open in ${st.open}` : ''}</b></div>${w.note ? h`<p class="note">${w.note}</p>` : ''}</div>
    <div class="sec"><h3>Delay for each vehicle, morning peak (model)</h3>${bars(rows.map(r => ({ name: r[0], v: r[1] || 0, color: r[2], label: (r[1] || 0).toFixed(1) + ' min' })), mx)}
      <p class="note">${I.divertedPerHour ? `While it is built, about ${fmt.n(I.divertedPerHour)} vehicles an hour take side roads. ` : ''}When it opens, the junction gets about ${Math.round((I.junctionRelief || 0) * 100)}% better, but the next signal waits about ${I.nextSignalDelayFactor} times longer: the queue moves there. After 5 years most of the gain is gone, because traffic grows into the new space.</p>
      ${I.lostVehicleHoursSoFar ? h`<p class="note">Time lost to the works so far: up to <b>${fmt.lakh(I.lostVehicleHoursSoFar)} vehicle-hours</b>, worth up to <b>${fmt.cur}${fmt.n(I.lostValueCrore)} crore</b> at ${fmt.cur}244 an hour (upper limit: it assumes the lanes were lost the whole time).</p>` : ''}</div>
    <div class="sec"><p class="note">A small junction model, checked against Silk Board, Hebbal and Hosakerehalli. Rough sizes: traffic counts and lane losses are estimates. The World tab's Year moves this work through its phases, and the city model's road times follow.</p>${sources(w)}</div>`);
}

// ------------------------------------------------------------------ missions
// The missions come from the city pack. A mission names what the plan needs: "need" maps a measure to a limit
// ({ min, max, below, above }), and "lines" lists lines that must all be in the plan. "show" names the measures of the status line.
const relOf = id => S.imp.corridors.find(c => c.id === id)?.rel || 0, weakOf = i => ratingOf(S.marg[i]) === 'Weak';
// ------------------------------------------------------------------ money: likely cost, running cost and loans
const RISK = M.costRisk, MONEY = CITY.money || null, likely = () => M.costBasis() === 'likely';
function costRows(L) { const st = RISK && RISK.stages[L.costStage], up = L.costLikely != null && L.costLikely !== L.costOfficial;
  return h`<span>Official cost</span><b>${fmt.cr(L.costOfficial ?? L.cost)}${L.costEst ? ' (our estimate)' : ''}</b>${up ? h`<span>Likely cost</span><b>${fmt.cr(L.costLikely)}</b><span>High cost</span><b>${fmt.cr(L.costHigh)}</b>` : ''}<span>Cost per km</span><b>${fmt.cr(L.cost / L.km)}${up && likely() ? ' likely' : ''}</b>${st ? h`<span>Stage</span><b>${st.name}</b>` : ''}`; }
function riskNote(L) { const st = RISK && RISK.stages[L.costStage]; if (!st || L.costLikely == null || L.costLikely === L.costOfficial) return '';
  return h`<details class="fold"><summary>Why a likely cost?</summary><p class="note">Likely = official cost +${Math.round(st.up[0] * 100)}%. High = +${Math.round(st.up[1] * 100)}%. About half of such projects end above the likely cost, and about 1 in 5 above the high cost.</p><p class="note">${st.why}</p></details>`; }
// contracts awarded so far for a line: a check on its cost (building work only)
function contractsFold(L) { const C = L.contracts; if (!C || !C.length) return '';
  const live = C.filter(c => !c.ended && c.cr != null), sum = live.reduce((t, c) => t + c.cr, 0), cr = v => `${fmt.cur}${fmt.n(v)} ${fmt.unit}`;
  return h`<details class="fold"><summary>Contracts awarded: ${cr(sum)} so far</summary>
    ${C.map(c => h`<p class="note">${c.ended ? 'Ended: ' : ''}<b>${c.w}</b>. ${c.by}${c.cr != null ? `, ${cr(c.cr)}${c.gst === 'excl' ? ' plus GST' : ''}` : ', value not published'}, ${c.when}${c.ended ? '. The contractor left; the work was given out again' : ''}.${c.src ? h` <a href="${c.src}" target="_blank" rel="noopener">${host(c.src)}</a>` : ''}</p>`)}
    <p class="note">The total counts only contracts that are still running and have a published value. ${L.contractsNote || ''}</p></details>`; }
// a year of money for the lines of the plan, at the city's own rates (city.json money): fares and other income against running cost and loans
function moneyYear(im) { const m = MONEY; if (!m || !m.runPerKm) return null;
  const real = S.today && S.today.fareRev > 0 && m.fare ? m.fare / (S.today.fareRev * 365 / M.costUnit) : 1;   // the model's fares, scaled to the real fare income of the year
  const fares = Math.max(0, im.dFare) * 365 / M.costUnit * real, other = m.fare ? fares * (m.nonFare || 0) / m.fare : 0, run = Math.max(0, im.newKm) * m.runPerKm;
  const r = m.rate || 0, n = m.years || 20, loan = im.cost * (m.borrow || 0) * (r > 0 ? r / (1 - Math.pow(1 + r, -n)) : 1 / n);
  return { fares, other, run, loan, net: fares + other - run - loan }; }
function moneyFold(im, any) { const m = MONEY; if (!m) return ''; const y = any ? moneyYear(im) : null, cr = v => fmt.cr(Math.round(v)), sgn = v => (v >= 0 ? '+' : '−') + cr(Math.abs(v));
  return h`<details class="fold"><summary>Running costs and loans</summary>
    ${y ? h`<div class="kv"><span>Fares from new riders</span><b>${cr(y.fares)} a year</b><span>Other income (shops, ads)</span><b>${cr(y.other)} a year</b><span>Running the new track</span><b>−${cr(y.run)} a year</b><span>Loan repayments</span><b>−${cr(y.loan)} a year</b>
      <span>Each year</span><b style="color:${y.net >= 0 ? 'var(--good)' : 'var(--bad)'}">${sgn(y.net)}</b></div>
      <p class="note">${y.net < 0 ? 'The state and the Union government cover the gap. ' : ''}Rough sizes, at ${m.year} rates.</p>
      <details class="fold"><summary>How this is worked out</summary><p class="note">Fares: the model's fares, scaled to the real fare income of ${m.year}. Running: ${fmt.cur}${m.runPerKm} ${fmt.unit} a year for each km of new track. ${m.runPerKmNote}</p><p class="note">Loans: ${m.loanNote}</p></details>` : h`<p class="note">Add a line to see what it earns and costs each year.</p>`}
    <div class="wgroup" style="margin:12px 0 0">${N.Rail} today: BMRCL accounts, ${m.year}</div><div class="kv"><span>Fares</span><b>${cr(m.fare)}</b><span>Other income</span><b>${cr(m.nonFare)}</b><span>Running cost</span><b>${cr(m.running)}</b><span>Loan interest</span><b>${cr(m.interest)}</b><span>Exchange-rate loss</span><b>${cr(m.fx)}</b><span>Loss before tax</span><b style="color:var(--bad)">${cr(Math.abs(m.loss))}</b></div>
    <p class="note">Fares pay the running cost ${(m.fare / m.running).toFixed(2)} times, but not the loans or the wear of the network. ${m.fareRise || ''} Source: ${m.source}.</p></details>`; }
const fullest = () => Object.values(S.sc.lineStats).sort((a, b) => b.load - a.load)[0];
const natNow = () => planNature(NAT, S.chosen) || { trees: 0, touched: [] };
const MEASURE = { trees: () => natNow().trees, lakes: () => natNow().touched.length, added: () => S.imp.dJ, cost: () => S.imp.costOfficial, costPerRider: () => S.imp.costPerRiderOfficial || null, count: () => [...S.chosen].filter(isLine).length, pm: () => S.imp.pmKg, co2: () => S.imp.netCo2,
  share: () => S.sc.share.metro, suburban: () => S.sc.subUsers || 0, year: () => S.world.year, maxLoad: () => { const w = fullest(); return w ? w.load : 0; }, weak: () => [...S.chosen].filter(isLine).filter(weakOf).length };
const measure = k => k.startsWith('relief:') ? relOf(k.slice(7)) : Object.prototype.hasOwnProperty.call(MEASURE, k) ? MEASURE[k]() : null;
const SHOW = { trees: () => `${fmt.n(natNow().trees)} trees cut or moved`, lakes: () => { const n = natNow().touched.length; return n ? `${n} lake${n > 1 ? 's' : ''} touched` : 'no lake touched'; }, added: () => '+' + fmt.lakh(Math.max(0, S.imp.dJ)), cost: () => `${fmt.cr(S.imp.costOfficial)} official cost`, count: () => `${S.chosen.size} lines`, costPerRider: () => S.imp.costPerRiderOfficial ? `${fmt.rider(S.imp.costPerRiderOfficial, 1)} (official cost)` : 'no cost yet',
  pm: () => `${S.imp.pmKg.toFixed(0)} kg now`, suburban: () => `${fmt.lakh(S.sc.subUsers || 0)} now`, share: () => `${pc(S.sc.share.metro, 1)} now`,
  co2: () => `Net CO₂ ${S.imp.netCo2 > 0 ? '+' : '−'}${Math.abs(S.imp.netCo2).toFixed(0)} t a day`,
  weak: () => { const ls = [...S.chosen].filter(isLine), w = ls.filter(weakOf); return w.length ? 'Weak: ' + w.map(i => M.lineById[i].name).join(', ') : `${ls.length} lines, none weak`; },
  maxLoad: () => { const w = fullest(); return w ? `${S.world.year} · fullest: ${M.lineById[w.id].name.replace(/ \(.*/, '')} ${Math.round(w.load * 100)}%` : ''; } };
const showOf = k => k.startsWith('relief:') ? `${(relOf(k.slice(7)) * 100).toFixed(1)}% now` : Object.prototype.hasOwnProperty.call(SHOW, k) ? SHOW[k]() : '';
function missionOf(ms) {
  const need = ms.need || {}, lines = Array.isArray(need.lines) ? need.lines : null;
  const ok = () => Object.entries(need).every(([k, lim]) => { if (k === 'lines') return lim.every(i => S.chosen.has(i)); const v = measure(k); if (v == null || Number.isNaN(v) || !lim) return false;
    return (lim.min == null || v >= lim.min) && (lim.max == null || v <= lim.max) && (lim.below == null || v < lim.below) && (lim.above == null || v > lim.above); });
  const st = () => { const parts = (ms.show || []).map(showOf).filter(Boolean); if (lines) parts.unshift(`${lines.filter(i => S.chosen.has(i)).length} of ${lines.length} ${ms.unit || 'lines'} built`); return parts.join(' · '); };
  return { t: ms.t, d: ms.d || '', ok, st };
}
export const MISSIONS = (CITY.missions || []).map(missionOf);
export function renderMissions() {
  const done = MISSIONS.filter(m => m.ok()).length, b = document.querySelector('#tabs [data-tab="missions"]');
  if (!MISSIONS.length) { put($('#tab-missions'), h`<div class="empty">This city has no missions yet.</div>`); return; }
  put($('#tab-missions'), h`<div class="sec"><h3>Missions</h3><div class="sub">${done} of ${MISSIONS.length} done. Each one needs a different network or a different world.</div></div>
    ${MISSIONS.map(m => { const ok = m.ok(); return h`<div class="mission${ok ? ' done' : ''}"><h4>${ok ? '✓ ' : ''}${m.t}</h4><p>${m.d}</p><div class="st">${m.st()}</div></div>`; })}`);
  if (b) b.textContent = `Missions ${done}/${MISSIONS.length}`;
}

// ------------------------------------------------------------------ the World pane
const pct = v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v * 100)) + '%';
// money and names of the city: the range of the parking charge, the fare label, the second rail system and its own fare table
const BUS = CITY.buses || {}, PK = { max: 300, step: 10, ...((CITY.world && CITY.world.parking) || {}) }, FARE_LABEL = CITY.fares && CITY.fares.metro && CITY.fares.metro.label, SUB_FARE = HAS_SUB && !!(CITY.fares && CITY.fares.sub);
const SLIDERS = [
  ['The city'],
  ...(YEAR1 > YEAR0 ? [['year', 'Year', YEAR0, YEAR1, 1, v => { const g = growthOf(v, S.world.path); return `${v}: ${fmt.lakh(peopleIn(g))} people` + (g ? ` (${pct(g)})` : ''); }, TEXT.year || 'New homes go where the city grew in the last years, until an area is full. Roads get slower as the city grows.']] : []),
  ...(YEAR1 > YEAR0 && PATHS.length > 1 ? [['@path']] : []),
  ['wfh', 'Work from home', 0, 0.3, 0.01, v => Math.round(v * 100) + '% of trips', 'Fewer trips on every mode.'],
  ['tod', 'Homes and jobs moved next to stations', 0, 0.4, 0.02, v => pct(v) + ' within 800 m', 'Transit-oriented development. The city total stays the same. It needs the long run.'],
  ['Trains'],
  ['fare', `${N.Rail} fares`, 0.5, 2, 0.05, v => v === 1 ? 'today' + (FARE_LABEL ? ` (${FARE_LABEL})` : '') : pct(v - 1), TEXT.fare || ''],
  ['freq', `${N.Rail} trains per hour`, 0.5, 2, 0.05, v => v === 1 ? 'today' : '×' + v.toFixed(2), 'More trains: shorter waits and more room.'],
  ...(HAS_SUB ? [['subFreq', `${N.SubTrain}s per hour`, 0.2, 2, 0.05, v => v === 1 ? 'as planned' : '×' + v.toFixed(2), TEXT.subFreq || '']] : []),
  ['feeder', 'Last mile (feeder buses, footpaths)', 0.7, 1.6, 0.05, v => v === 1 ? 'today' : v < 1 ? 'worse' : 'better ×' + v.toFixed(2), 'How fast and easy it is to reach a station.'],
  ['Buses'],
  ['busFleet', TEXT.busFleetLabel || 'Bus fleet', 0.5, 3, 0.05, v => v === 1 ? 'today' + (BUS.fleet ? ` (${fmt.n(BUS.fleet)} buses)` : '') : '×' + v.toFixed(2) + (BUS.fleet ? ` (${fmt.n(BUS.fleet * v)} buses)` : ''), TEXT.busFleet || 'More buses: shorter waits at the stop.'],
  ['busLanes', 'Bus lanes on main roads', 0, 1, 0.05, v => v ? Math.round(v * 100) + '% of main roads' : 'none', TEXT.busLanes || 'Buses move faster; other vehicles lose a lane.'],
  ['busFare', 'Bus fares', 0, 2, 0.05, v => v === 0 ? 'free for everyone' : v === 1 ? 'today' : pct(v - 1), TEXT.busFare || ''],
  ['Roads'],
  ['carCost', 'Cost of driving (fuel, tax)', 0.7, 2, 0.05, v => v === 1 ? 'today' : pct(v - 1), ''],
  ['parking', 'Parking or congestion charge in the centre', 0, PK.max, PK.step, v => v ? fmt.cur + v + ' per trip' : 'none', `For trips that end within ${PAR.parkingRadiusKm} km of the centre.`],
  ['roadCap', 'New road space (flyovers, tunnel roads)', 0, 0.3, 0.01, v => v ? pct(v) : 'none', 'Faster driving at first. In the long run traffic fills new roads.'],
  ['Energy'],
  ['grid', 'Power grid CO₂', Math.min(0.1, Math.floor(PAR.gridCo2 * 100) / 100), Math.max(0.9, Math.ceil(PAR.gridCo2 * 100) / 100), 0.01, v => v.toFixed(2) + ' kg per kWh' + (Math.abs(v - PAR.gridCo2) < 0.006 ? ` (${TEXT.gridToday || 'today'})` : ''), ''],
];
// ready-made worlds: the years of the growth paths, and some "what if" settings
const WPRESETS = [['Today', {}], ...YEARS.slice(1).map(y => [String(y), { year: y, ...(y - YEAR0 >= 10 ? { longRun: true } : {}) }]), ['Half fares', { fare: 0.5 }], ['Double trains', { freq: 2 }],
  ['Transit first', { freq: 1.5, feeder: 1.4, parking: Math.round(PK.max / 3 / PK.step) * PK.step, tod: 0.2, longRun: true }], ['Car first', { roadCap: 0.2, longRun: true }], ['Fuel shock', { carCost: 1.6 }], ...(BUS.plannedFleet && BUS.fleet ? [[`${fmt.n(BUS.plannedFleet)} buses`, { busFleet: +(BUS.plannedFleet / BUS.fleet).toFixed(2), ...(BUS.plannedYear ? { year: BUS.plannedYear } : {}) }]] : []), ['Bus first', { busFleet: 2, busLanes: 0.6, longRun: true }], ['Clean grid', { grid: Math.min(0.3, +(PAR.gridCo2 / 2).toFixed(2)) }]];
let worldBuilt = false;
export function renderWorld() {
  const el = $('#world'), W = S.world;
  if (!worldBuilt) {
    worldBuilt = true;
    put($('#world-presets'), h`${WPRESETS.map((p, i) => h`<button class="chip" data-i="${i}">${p[0]}</button>`)}`);
    put(el, h`<div class="wsum" id="wsum"></div>
      ${SLIDERS.map(s => s[0] === '@path' ? h`<div class="wrow"><label><span>Growth path</span></label><div class="seg" id="w-path">${PATHS.map(k => h`<button data-path="${k}">${cap(k)}</button>`)}</div>${TEXT.path ? h`<small>${TEXT.path}</small>` : ''}</div>`
        : s.length === 1 ? h`<div class="wgroup">${s[0]}</div>` : h`<div class="wrow"><label for="w-${s[0]}"><span>${s[1]}</span><b id="wv-${s[0]}"></b></label><input type="range" id="w-${s[0]}" data-k="${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}">${s[6] ? h`<small>${s[6]}</small>` : ''}</div>`)}
      <div class="wgroup">Time horizon</div>
      <label class="wcheck"><input type="checkbox" id="w-longRun"><span>Long run (10 years and more)<small>People change jobs and homes to suit the network. ${Math.round(PAR.inducedLong * 100)}% of freed road space fills up again. Off = the first years after opening.</small></span></label>
      <label class="wcheck"><input type="checkbox" id="w-cutBuses"><span>Take buses off where the ${N.rail} replaces them<small>Counts the diesel saved. Off = buses keep running.</small></span></label>
      ${RISK ? h`<div class="wgroup">Money</div><div class="wrow"><label><span>Count costs as</span></label><div class="seg" id="w-cost"><button data-cost="likely">Likely</button><button data-cost="official">Official</button></div><small>Likely = the official cost plus the rise that projects at the same stage saw. The budget, the cards and the cost per new rider follow.</small></div>` : ''}
      ${SUB_FARE ? h`<label class="wcheck"><input type="checkbox" id="w-subDprFare"><span>Cheaper fares on ${N.subTrain}s<small>${TEXT.subDprFare || `The own fare table of the ${N.sub}. Off = ${N.rail} fares.`}</small></span></label>` : ''}`);
    el.addEventListener('input', e => { const k = e.target.dataset.k; if (k) $('#wv-' + k).textContent = SLIDERS.find(s => s[0] === k)[5](+e.target.value); });
    if ($('#w-cost')) $('#w-cost').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !S.playing) setCostBasis(b.dataset.cost); });
    if ($('#w-path')) $('#w-path').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !S.playing) setWorld({ path: b.dataset.path }); });
    el.addEventListener('change', e => { const t = e.target, k = t.dataset.k;
      if (k) { const w = { [k]: +t.value }; if (k === 'tod' && +t.value > 0) w.longRun = true; setWorld(w); }
      else if (t.id === 'w-longRun') setWorld({ longRun: t.checked, ...(t.checked ? {} : { tod: 0 }) }); else if (t.id === 'w-cutBuses') setWorld({ cutBuses: t.checked }); else if (t.id === 'w-subDprFare') setWorld({ subDprFare: t.checked }); });
    $('#world-presets').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b && !S.playing) setWorld({ ...WORLD0, ...WPRESETS[+b.dataset.i][1] }); });
  }
  for (const s of SLIDERS) if (s.length > 1) { const inp = $('#w-' + s[0]); if (document.activeElement !== inp) inp.value = W[s[0]]; $('#wv-' + s[0]).textContent = s[5](W[s[0]]); }
  document.querySelectorAll('#w-path button').forEach(b => b.classList.toggle('on', b.dataset.path === W.path));
  document.querySelectorAll('#w-cost button').forEach(b => b.classList.toggle('on', b.dataset.cost === M.costBasis()));
  $('#w-longRun').checked = W.longRun; $('#w-cutBuses').checked = W.cutBuses; if ($('#w-subDprFare')) $('#w-subDprFare').checked = W.subDprFare;
  // a ready-made world is "on" when every setting matches (growth follows from the year, so it is not compared)
  document.querySelectorAll('#world-presets .chip').forEach((b, i) => { const p = { ...WORLD0, ...WPRESETS[i][1] }; b.classList.toggle('on', Object.keys(p).every(k => k === 'growth' || p[k] === W[k])); });
  const r = S.ref, t = S.today, speed = PAR.peakKmh / r.R.slow;
  put($('#wsum'), isToday() ? h`This is <b>today</b>: ${fmt.lakh(t.journeys)} ${N.rail} journeys a day, peak road speed about ${PAR.peakKmh} km/h, ${N.rail} share ${pc(t.share.metro, 1)}.`
    : h`${W.growth > 0 ? h`<b>${W.year}</b>, ${fmt.lakh(peopleIn(W.growth))} people. ` : ''}With no new lines, this world has <b>${fmt.lakh(r.journeys)}</b> ${N.rail} journeys a day (today ${fmt.lakh(t.journeys)}). Peak road speed about <b>${speed.toFixed(1)} km/h</b> (today ${PAR.peakKmh}). ${N.Rail} share <b>${pc(r.share.metro, 1)}</b> (today ${pc(t.share.metro, 1)}).`);
  const lt = document.querySelector('#ltabs [data-pane="world"]'); if (lt) lt.textContent = isToday() ? 'World' : 'World •';
}

// ------------------------------------------------------------------ data and model page
// Two kinds of text: how the engine works (the same for every city, written here) and what is true of this city
// (its data, sources and limits: city.json, "about"). A text of the pack can hold {values} from the data: see fill() in city.js.
const LIMITS = ['Numbers for new lines are rough. The correction factors of real stations differ a lot, which shows how much the land-use data misses. Treat a new line as big, medium or small.',
  'New lines take two to three years to reach full ridership. The model shows the settled level.',
  'The model reacts less to train frequency than studies suggest (elasticity about 0.2 against 0.5), so "more trains" is probably understated.',
  'A full train puts riders off in the model, but it does not turn them away. A line above 100% means that trains are full for more than one hour in each peak.',
  'Not in the model: walking and cycling trips, goods traffic, bus network changes, fares by ticket type, and the time of day.'];
export function renderAbout() {
  const k = CAL.checks || {}, p = CAL.par || {}, A = CITY.about || {}, SS = A.settingSources || {}, CC = CITY.calibration || {}, BR = CITY.brand || {}, PR = Object.entries((D.pop && D.pop.proj) || {});
  const ctx = { ...D, checks: k, par: PAR, model: { popTot: M.popTot }, projEndYear: YEAR1, projEnd: PR.map(([n, t]) => `${n} +${Math.round(t[t.length - 1][1] * 100)}%`).join(', ') };
  const f = t => fill(t == null ? '' : t, ctx, fmt), known = path => String(path).split('.').reduce((o, key) => (o == null ? o : o[key]), ctx) != null;
  const row = (a, b, c, d) => h`<tr><td>${a}</td><td class="n">${b}</td><td class="n">${c}</td><td>${d}</td></tr>`;
  const items = list => h`${(list || []).map(it => Array.isArray(it) ? h`<li><b>${f(it[0])}</b> ${f(it[1])}</li>` : h`<li>${f(it)}</li>`)}`;
  const counted = (k.corridors || []).filter(c => c.q !== 'D' && c.count > 0), cor = [...counted].sort((a, b) => b.count - a.count).slice(0, 8), nOD = D.ridership && D.ridership.odNames ? D.ridership.odNames.length : 0;
  const fit = [];
  if (k.obsTotal) fit.push(row(`${N.Rail} journeys a day${CC.periodLabel ? ', ' + CC.periodLabel : ''}`, fmt.lakh(k.calTotal || 0), fmt.lakh(k.obsTotal), 'Fitted, station by station'));
  if (k.metroKm) fit.push(row(`Average ${N.rail} trip`, k.metroKm[0] + ' km', k.metroKm[1] + ' km', 'Fitted'));
  if (k.tripKm != null) fit.push(row('Average motorised trip in the city', k.tripKm + ' km', PAR.targetTripKm + ' km', 'Fitted' + (CC.tripSource ? ` (${CC.tripSource})` : '')));
  if (k.fareHike != null && CC.fareHike) fit.push(row(CC.fareHike.label || 'Riders after a known fare change', k.fareHike + '%', CC.fareHike.real || '', 'Fitted'));
  if (k.odR2 != null) fit.push(row('Station-to-station pattern explained', Math.round(k.odR2 * 100) + '%', '', `Not fitted. ${fmt.n(Math.round(nOD * (nOD - 1) / 200) * 100)} station pairs`));
  for (const r of A.fitRows || []) if (Array.isArray(r) && (!r[4] || known(r[4]))) fit.push(row(f(r[0]), f(r[1]), f(r[2]), f(r[3])));
  if (k.corridorR2 != null) fit.push(row(`Road traffic on ${counted.length} corridors, model against counts`, 'R² ' + k.corridorR2, '', 'Not fitted. Log scale'));
  const settings = [['Value of time behind fares and costs', fmt.cur + (p.vot ?? PAR.vot) + ' an hour', SS.vot || 'Fitted to a known fare change, where the city has one'],
    ['Weight of walking and waiting time', PAR.waitWeight + '×', 'Suri and Cropper 2025; UK TAG'],
    ['Extra weight of time lost in traffic', '+' + (p.congWeight ?? PAR.congWeight) + '×', `Fitted so ${N.rail} trips are as long as real ones`],
    ['Change of train', PAR.transferMin + ' min plus the wait', 'UK TAG range 2 to 10 min'],
    ['Walk to a station', 'up to ' + PAR.maxWalkKm + ' km at ' + PAR.walkKmh + ' km/h', 'WRI India 2023; Delhi surveys'],
    [`${N.Rail} speed with stops`, PAR.metroKmh + ' km/h', SS.metroKmh || ''],
    ...(HAS_SUB ? [[`${N.SubTrain} speed with stops`, PAR.subKmh + ' km/h' + (SS.subKmhNote || ''), SS.subKmh || ''],
      [N.SubTrain, fmt.n(PAR.subTrainCapacity) + ' people' + (SS.subTrainNote || ''), SS.subTrainCapacity || ''],
      [`Change between ${N.rail} and ${N.sub}`, (PAR.transferMin + PAR.systemChangeMin) + ' min plus the walk and the wait; two fares', 'UK TAG range']] : []),
    ['Peak road speed', PAR.peakKmh + ' km/h', SS.peakKmh || ''],
    ['People per vehicle', PAR.vehicles.map(v => `${v.label || v.key} ${v.occ}`).join(', '), SS.vehicles || ''],
    ['Freed road space that refills, long run', Math.round(PAR.inducedLong * 100) + '%', 'Duranton and Turner 2011'],
    ['Train capacity', fmt.n(PAR.trainCapacity) + ' people' + (SS.trainNote || ''), SS.trainCapacity || ''],
    ['Weight of riding time in a full train', (1 + PAR.crowdQuad * (1 - PAR.crowdFree) ** 2).toFixed(2) + '×, for the ' + Math.round(PAR.crowdShare * 100) + '% of riders in the peak', 'Wardman and Whelan 2011'],
    ['Road time when the city grows 10%', '+' + (PAR.loadPower * 10).toFixed(0) + '% (road space fixed)', 'Between city-wide studies (Akbar and others 2023) and the BPR curve'],
    [`${N.Rail} electricity`, PAR.metroMwhPerKmDay + ' MWh per km of line per day', SS.energy || 'Delhi Metro annual energy use']];
  put($('#about-body'), h`<h2>Data and model</h2>
    <p class="note">Built by <a href="https://sandeepkelvadi.com/?utm_source=altmetro&amp;utm_medium=referral&amp;utm_campaign=altmetro&amp;utm_content=data-tab" target="_blank" rel="author">Sandeep Kelvadi</a>. The code is open (MIT): <a href="https://github.com/sandeepkelvadi/altmetro" target="_blank" rel="noopener">github.com/sandeepkelvadi/altmetro</a>.</p>
    <p>This site mixes real data with a transport model. This page tells you which is which, and how far to trust it.</p>
    ${A.real && A.real.length ? h`<h3>What is real</h3><ul>${items(A.real)}</ul>` : ''}
    ${A.estimated && A.estimated.length ? h`<h3>What is estimated</h3><ul>${items(A.estimated)}</ul>` : ''}
    <h3>How the model works</h3>
    <p>It is a small version of the "four-step model" that transport planners use.</p>
    <ol><li><b>How many trips.</b> ${PAR.tripRate} motorised trips per person per day${SS.tripRate ? ` (${SS.tripRate})` : ''}. Rural areas make fewer.</li>
      <li><b>Where to.</b> A gravity model: more trips go to places with more jobs, fewer to places that take long to reach by any mode.</li>
      <li><b>Which mode.</b> For each pair of places, people split between ${N.rail}, bus and private vehicle by door-to-door time and cost (a logit model). ${N.Rail} time includes the walk or ride to the station, the wait, changes of train and the fare. Road time comes from shortest paths on the real road network at peak speeds. Time lost in traffic counts extra.</li>
      <li><b>Which route.</b> ${N.Rail} riders take the quickest path. Road trips are counted on the corridors they use. Fewer vehicles make a road faster (BPR formula), and then a few people switch back to the road.</li>
      <li><b>Crowding.</b> Riding time counts more as a train fills up, up to 1.5 times at full load. So riders and train loads are solved together, and more trains per hour bring more riders.</li></ol>
    <p>Each open station has a correction factor so that the model matches its real count. A new station borrows the factor of its neighbours. Total travel is fixed, so a new line can only win trips that exist.</p>
    <p><b>First years and long run.</b> In the first years people keep their homes and jobs, and only the mode changes. In the long run they also choose new places to work and live along the lines, and ${Math.round(PAR.inducedLong * 100)}% of freed road space fills up again.</p>
    <h3>What moves on the map</h3>
    <ul><li><b>Trains.</b> One model is one train in service. The number comes from the length of the line, its speed and the gap between trains. Trains stop at each station.</li>
      <li><b>Road vehicles.</b> What you see on a road is flow divided by speed. So a slower road shows more vehicles that move more slowly.</li>
      <li><b>People.</b> Walking figures near a station follow its boardings. Buildings follow people or jobs per cell in the year you set.</li>
      <li>Time runs 60 times faster. Models are far larger than life, and you see only a sample of the vehicles and people.</li></ul>
    ${fit.length ? h`<h3>How well it fits</h3>
    <table class="t"><tr><th>Check</th><th class="n">Model</th><th class="n">Real</th><th>Note</th></tr>${fit}</table>` : ''}
    ${cor.length ? h`<p class="note">Roads, model against counts: ${cor.map(c => `${roadName(c.name)} ${Math.round(c.model / 1000)}k against ${Math.round(c.count / 1000)}k`).join('; ')}. The model has no goods vehicles, taxis on the move or through traffic${A.countsNote ? ', ' + A.countsNote : ''}. So the site applies the model's percentage change to the real count.</p>` : ''}
    <h3>The plan box</h3>
    <p>You can send your plan with "Send my plan". The site then counts which lines people pick, and shows the count under "What people chose". The aim is to see where people and the official plan differ.</p>
    <ul><li><b>What is sent:</b> your list of lines, your World settings, the model's numbers for your plan, and two answers if you give them (how you travel, which part of the city you live in).</li>
      <li><b>What is not sent:</b> no name, no email, no phone number, no location.</li>
      <li><b>One plan for each browser.</b> Your browser makes a random code and keeps it. The count uses the latest plan with that code. The code does not say who you are. If you clear the site data of your browser, the code is gone.</li>
      <li><b>Against spam</b> the public server keeps a scrambled code of your network address for about one day, to stop one sender from flooding the count. The code is made with a secret key. Backups of the database can hold it for up to 30 days.</li>
      <li><b>What is public:</b> only counts. No single plan is shown.</li>
      <li><b>Other services.</b> The company that hosts the site and the map services (OpenFreeMap, and CARTO if that fails) see your network address when your browser loads from them, as every web server does. The site sets no cookies. It counts visits with Cloudflare Web Analytics: no cookies, no following you to other sites. It sees the page, the time it takes to load, your browser and your country.</li>
      <li>The people who send plans are not a fair sample of the city. Read the count as the voice of the players, not as a survey.</li></ul>
    <h3>Limits</h3><ul>${items(LIMITS)}${items(A.limits)}</ul>
    <h3>Main settings</h3>
    <table class="t"><tr><th>Setting</th><th class="n">Value</th><th>Source</th></tr>${settings.map(r => h`<tr><td>${r[0]}</td><td class="n">${r[1]}</td><td>${r[2]}</td></tr>`)}</table>
    <h3>Methods and references</h3>
    <ul><li>Four-step model and gravity distribution: Ortúzar and Willumsen, <i>Modelling Transport</i> (2011); Wilson (1967).</li>
      <li>Small-area population projection by share of growth: Smith, Tayman and Swanson, <i>State and Local Population Projections</i> (2001).</li>
      <li>Mode choice by logit: McFadden (1974); Ben-Akiva and Lerman, <i>Discrete Choice Analysis</i> (1985). Combined distribution and mode choice: Williams (1977).</li>
      <li>Station demand from land use: Cervero (2006); Kuby, Barranda and Upchurch (2004); Gutiérrez, Cardozo and García-Palomares (2011).</li>
      <li>Road speed and flow: Bureau of Public Roads (1964). Induced traffic: Downs (1962, 1992); Duranton and Turner (2011).</li>
      <li>Time weights and elasticities: Wardman (2004); UK Transport Analysis Guidance M3.2; TRL Report 593 (2004); Litman, VTPI.</li>
      <li>Forecast accuracy: Flyvbjerg, Holm and Buhl (2005).</li>${items(A.references)}</ul>
    ${A.sources && A.sources.length ? h`<h3>Data sources</h3>
    <table class="t"><tr><th>Data</th><th>Source</th></tr>${A.sources.map(r => h`<tr><td>${r[0]}</td><td><a href="${r[2]}" target="_blank" rel="noopener">${r[1]}</a></td></tr>`)}</table>` : ''}
    <p class="note">Data built ${D.built || ''}. Model fitted ${CAL.built || 'not yet'}. ${BR.disclaimer || ''} ${f(A.footer)}${(A.links || []).map(l => h` <a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a>`)}</p>`);
}
