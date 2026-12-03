// Checks that the model behaves logically, for any city pack.   Run:  node scripts/test.mjs [city]   (default: bengaluru)
// Checks that only one city has are in scripts/city-checks/<city>.mjs.
import { readCity } from './load.mjs';
import { createModel } from '../src/model.js';
import { makeFmt } from '../src/city.js';
import { cleanAccess } from '../src/pack-check.js';
import { measureMarginalOf } from '../src/marginal.js';
import { lineDay, advise, gapAt, hoursText } from '../src/service.js';
import { findGaps } from '../src/gaps.js';
import { cleanHourly, cleanStations, cleanNews } from '../src/pack-check.js';
const cityArg = process.argv[2] || 'bengaluru', { D, CAL, skim, city } = readCity(cityArg), M = createModel(D, skim, CAL), PAR = M.PAR, WORLD0 = M.WORLD0, fmt = makeFmt(city.units);
let extra = null; try { extra = await import(`./city-checks/${cityArg}.mjs`); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
const OPEN = M.lines.filter(l => l.cat === 'open').map(l => l.id), CAND = M.lines.filter(l => l.cat !== 'open');
let pass = 0, fail = 0; const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL:', msg); } };
const finite = (o, path = '') => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'number' && !Number.isFinite(v)) return path + k; if (v && typeof v === 'object' && !ArrayBuffer.isView(v) && !(v instanceof Set) && !(v instanceof Map) && k !== 'R') { const r = finite(v, path + k + '.'); if (r) return r; } } return null; };
const t0 = Date.now(), today = M.scenario(OPEN), tToday = Date.now() - t0;
const W = w => ({ ...WORLD0, ...w }), J = (lines, w, ref) => M.scenario(lines, W(w || {}), ref).journeys;

// 1. the world of the counts reproduces the real counts (a city that is fitted)
if (CAL && CAL.k && Object.keys(CAL.k).length) { const CC = city.calibration || {};
  const cal = M.scenario((CC.lines || [...M.counted]).filter(id => M.lineById[id]), { ...WORLD0, ...(CC.world || {}) }, null, { headway: CC.headway || {} }); let worst = 0, worstName = '';
  for (const h of cal.hubs) { const o = h.obs; if (!o) continue; const e = Math.abs(h.board / ((o.board + o.exit) / 2) - 1); if (e > worst) { worst = e; worstName = h.name; } }
  ok(worst < 0.03, `stations match real counts within 3% (worst ${(worst * 100).toFixed(1)}% at ${worstName})`);
  ok(Math.abs(cal.journeys / CAL.checks.obsTotal - 1) < 0.01, 'total journeys match the real total within 1%'); }
else console.log('  (this city is not fitted yet: run  node scripts/calibrate.mjs ' + cityArg + ')');

// 2. accounting
const t = today.totals; ok(Math.abs(t.metro + t.bus + t.priv - t.all) / t.all < 1e-6, 'metro + bus + private = all trips');
ok(Math.abs(today.hubs.reduce((s, h) => s + h.board, 0) - today.journeys) / today.journeys < 1e-6, 'station boardings add up to journeys');
ok(Math.abs(today.hubs.reduce((s, h) => s + h.prod - h.attr, 0)) / today.journeys < 1e-6, 'home ends = activity ends');
ok(Math.abs(t.metro / today.journeys - 1) < 0.02, `metro trips from mode choice (${Math.round(t.metro)}) equal assigned journeys (${Math.round(today.journeys)})`);
ok(Object.values(today.lineStats).reduce((s, l) => s + l.board, 0) >= today.journeys - 1, 'line boardings are at least the journeys');
ok(!finite(today), 'no NaN in today: ' + finite(today));
const im0 = M.impact(today, today); ok(im0.dJ === 0 && im0.vehTrips === 0 && im0.pmKg === 0 && im0.cost === 0 && im0.corridors.every(c => c.rel === 0), 'no lines chosen -> no impact');

// 3. every line alone: finite, adds riders, sane corridors
for (const L of CAND) { const req = []; let r = L.requires; while (r) { req.push(r); r = M.lineById[r].requires; }
  const base = req.length ? M.scenario([...OPEN, ...req], WORLD0, today) : today, sc = M.scenario([...OPEN, ...req, L.id], WORLD0, today), im = M.impact(sc, base);
  ok(!finite(sc) && !finite(im), `${L.id}: finite numbers ${finite(sc) || finite(im) || ''}`);
  ok(sc.journeys >= base.journeys * 0.999, `${L.id}: adding a line does not lose riders (${Math.round(sc.journeys - base.journeys)})`);
  ok(sc.lineStats[L.id].board > 0, `${L.id}: the line carries riders`);
  ok(sc.corridors.every(c => c.rel >= 0 && c.rel <= 0.5 && c.speed >= c.speed0 - 1e-9), `${L.id}: road relief between 0 and 50%, speeds do not fall`);
  ok(sc.hubs.every(h => h.board >= 0), `${L.id}: no negative boardings`); }

// 4. each world lever moves ridership the right way (no new lines)
const base = today.journeys, PARK = ((city.world && city.world.parking && city.world.parking.max) || 300) / 3;   // a parking charge in the money of the city
const dir = (w, up, name) => { const j = J(OPEN, w); ok(up ? j > base : j < base, `${name}: metro journeys ${up ? 'rise' : 'fall'} (${((j / base - 1) * 100).toFixed(1)}%)`); return j / base - 1; };
const eFare = dir({ fare: 1.2 }, false, 'fares +20%'); dir({ fare: 0.8 }, true, 'fares -20%'); const eFreq = dir({ freq: 1.25 }, true, 'trains +25%'); dir({ freq: 0.7 }, false, 'trains -30%');
dir({ feeder: 1.3 }, true, 'better last mile'); dir({ carCost: 1.5 }, true, 'driving cost +50%'); dir({ parking: PARK }, true, 'parking charge'); dir({ roadCap: 0.2 }, false, 'more road space'); dir({ wfh: 0.2 }, false, 'work from home'); dir({ growth: 0.2 }, true, 'city growth');
ok(eFare / 0.2 > -0.8 && eFare / 0.2 < -0.1, `fare elasticity is plausible (${(eFare / 0.2).toFixed(2)}; literature -0.2 to -0.6)`);
ok(eFreq / 0.25 > 0.1 && eFreq / 0.25 < 1.0, `frequency elasticity is plausible (${(eFreq / 0.25).toFixed(2)}; literature about 0.5)`);
{ const b0 = today.totals.bus, bt = w => M.scenario(OPEN, W(w)).totals.bus, e = bt({ busFleet: 1.1 }) / b0 - 1, f = bt({ busFare: 0.9 }) / b0 - 1;
  ok(bt({ busFleet: 1.5 }) > b0 && bt({ busFleet: 0.7 }) < b0, 'more buses, more bus riders; fewer buses, fewer');
  ok(e / 0.1 > 0.25 && e / 0.1 < 0.9, `bus frequency elasticity is plausible (${(e / 0.1).toFixed(2)}; studies 0.4 to 0.75)`);
  ok(f / -0.1 < -0.05 && f / -0.1 > -0.6, `bus fare elasticity is plausible (${(f / -0.1).toFixed(2)}; studies -0.2 to -0.4)`);
  const L = M.scenario(OPEN, W({ busLanes: 0.5 })); ok(L.totals.bus > b0 && L.totals.priv < today.totals.priv, 'bus lanes: more bus riders, fewer private trips'); }
{ const a = M.scenario(OPEN, W({ tod: 0.3, longRun: true })), b = M.scenario(OPEN, W({ longRun: true })); const s = x => x.R.zP.reduce((p, v) => p + v, 0);
  ok(Math.abs(s(a) / s(b) - 1) < 1e-6, 'moving homes to stations keeps the city total'); ok(a.journeys > b.journeys, 'homes and jobs near stations raise ridership'); ok(Math.abs(a.totals.all / b.totals.all - 1) < 0.02, 'and total trips stay about the same (people who move in from rural zones travel a little more)'); }
{ const g = M.scenario(OPEN, W({ growth: 0.2 })), r = g.totals.all / today.totals.all; ok(r > 1.15 && r < 1.25, `growth of 20% gives about 20% more trips (${((r - 1) * 100).toFixed(1)}%; new suburbs start with a lower trip rate)`); ok(g.R.slow > 1.08 && g.R.slow < 1.3, `and slower roads (times x ${g.R.slow.toFixed(2)})`); }
// 4a. the city by year: growth is placed cell by cell
{ const full = PAR.maxDensity * M.cellKm2;
  for (const g of [0.1, 0.3, 0.6, 0.9]) { const lu = M.landUse(g); let over = 0, shrink = 0; for (let k = 0; k < lu.p.length; k++) { if (M.cellZone[k] < 0 || (M.pop[k] < 1 && M.jobs[k] < 1)) continue; if (lu.p[k] > Math.max(full, M.pop[k]) + 1) over++; if (lu.p[k] < M.pop[k] - 1e-6 || lu.j[k] < M.jobs[k] - 1e-6) shrink++; }
    ok(Math.abs(lu.popTot / M.popTot - 1 - g) < 0.002, `growth ${g}: people add up (${(lu.popTot / 1e6).toFixed(2)} million)`); ok(Math.abs(lu.jobTot / M.jobTot - 1 - g) < 0.002, `growth ${g}: jobs add up`); ok(over === 0, `growth ${g}: no cell goes over the density limit (${over})`); ok(shrink === 0, `growth ${g}: no cell loses people or jobs (${shrink})`); }
  const a = M.landUse(0.3), b = M.landUse(0.6); let back = 0; for (let k = 0; k < a.p.length; k++) if (b.p[k] < a.p[k] - 1e-6) back++; ok(back === 0, 'more growth never means fewer people in a cell');
  let prev = today.journeys; for (const g of [0.1, 0.2, 0.3, 0.45, 0.6]) { const j = J(OPEN, { growth: g }); ok(j > prev, `metro journeys rise with the year (growth ${g}: ${Math.round(j)})`); prev = j; } }
// 4b. extreme worlds stay sane
{ const g = M.scenario(OPEN, W({ growth: 0.45, longRun: true })); ok(g.share.metro < Math.max(0.2, 2 * today.share.metro) && g.journeys > today.journeys, `2041 world: metro share stays plausible (${(g.share.metro * 100).toFixed(1)}%)`); ok(PAR.peakKmh / g.R.slow > PAR.peakKmh * 0.49, `and roads do not stop (${(PAR.peakKmh / g.R.slow).toFixed(1)} km/h)`);
  const c = M.scenario(OPEN, W({ roadCap: 0.2 })), cl = M.scenario(OPEN, W({ roadCap: 0.2, longRun: true })); ok(c.journeys > today.journeys * 0.4 && c.journeys < today.journeys, `new roads cut metro use, but do not wipe it out (${((c.journeys / today.journeys - 1) * 100).toFixed(0)}%)`); ok(cl.journeys > c.journeys, 'in the long run new roads refill and the metro recovers part of it');
  const f = M.scenario(OPEN, W({ fare: 2 })), fr = M.scenario(OPEN, W({ freq: 2, feeder: 1.6, parking: 3 * PARK, carCost: 2 })); ok(f.journeys > today.journeys * 0.5, `double fares: riders fall ${((1 - f.journeys / today.journeys) * 100).toFixed(0)}%, not to zero`); ok(fr.share.metro < Math.max(0.35, 6 * today.share.metro) && !finite(fr), `every pro-metro lever at once: share ${(fr.share.metro * 100).toFixed(1)}%`); }

// 4c. the second rail system ("sub" lines), where the city has one. core = its lines that do not start from another line
{ const SUBL = M.lines.filter(l => l.mode === 'sub' && l.cat !== 'open'), core = SUBL.filter(l => !l.requires).map(l => l.id);
  if (core.length) {
    const s = M.scenario([...OPEN, ...core], WORLD0, today), slowT = M.scenario([...OPEN, ...core], W({ subFreq: 0.25 }), today), fastT = M.scenario([...OPEN, ...core], W({ subFreq: 2 }), today);
    ok(s.subUsers > 0 && s.subUsers <= s.journeys, `suburban riders are part of all rail journeys (${Math.round(s.subUsers)} of ${Math.round(s.journeys)})`);
    ok(s.subPkm / s.subUsers > 3 && s.subPkm / s.subUsers < 60, `average suburban ride is plausible (${(s.subPkm / s.subUsers).toFixed(1)} km)`);
    ok(slowT.subUsers < s.subUsers && fastT.subUsers > s.subUsers, `fewer suburban trains, fewer riders; more trains, more riders (${Math.round(slowT.subUsers)} < ${Math.round(s.subUsers)} < ${Math.round(fastT.subUsers)})`);
    ok(slowT.subUsers > 0.1 * s.subUsers, 'a train every 40 minutes still carries some riders');
    ok(M.scenario([...OPEN, ...core], W({ freq: 2 }), today).lineStats[core[0]].headway === s.lineStats[core[0]].headway, 'the metro slider does not change suburban train gaps');
    ok(fastT.mwh > s.mwh && slowT.mwh < s.mwh, 'more trains use more electricity');
    ok(core.every(id => s.lineStats[id].kmh === (M.lineById[id].kmh || PAR.subKmh) && s.lineStats[id].sub), `suburban lines use their own speed (${PAR.subKmh} km/h with stops, if the line names no other)`);
    if (extra && extra.subTests) extra.subTests({ M, ok, W, OPEN, WORLD0, today, core, s }); } }
// 5. plans: first years against long run, and world consistency
// the plan to test: the city's own test plan, or its first lines that stand on their own
const PLAN = ((extra && extra.testPlan) || CAND.filter(l => !l.requires && l.mode !== 'sub').slice(0, 5).map(l => l.id)).filter(id => M.lineById[id]), plan = [...OPEN, ...PLAN];
const s1 = M.scenario(plan, WORLD0, today), i1 = M.impact(s1, today), refL = M.scenario(OPEN, W({ longRun: true })), s2 = M.scenario(plan, W({ longRun: true }), refL), i2 = M.impact(s2, refL);
ok(i1.dJ > 0 && i1.vehTrips > 0 && i1.pmKg > 0, 'official plan: more riders, fewer vehicle trips, less exhaust');
ok(i1.fromBus > 0.05 && i1.fromBus < 0.8, `new riders come from both buses and private vehicles (${(i1.fromBus * 100).toFixed(0)}% bus)`);
ok(s2.journeys >= s1.journeys * 0.999, `long run: roads refill, so the metro keeps at least as many riders (${Math.round(s1.journeys)} -> ${Math.round(s2.journeys)})`);
ok(i1.hoursSaved > 0, `the plan saves travellers time (${Math.round(i1.hoursSaved)} hours a day)`);
ok(Math.max(...s2.corridors.map(c => c.rel)) <= Math.max(...s1.corridors.map(c => c.rel)) + 1e-9, 'long run road relief is not larger than in the first years');
ok(i1.cost === PLAN.reduce((s, id) => s + M.lineById[id].cost, 0), 'cost adds up'); ok(Math.abs(s1.mwh - today.mwh - PLAN.reduce((s, id) => s + s1.lineStats[id].mwh, 0)) < 1e-6 && i1.metroCo2 > 0, 'electricity of the new lines adds up');
{ const g = M.impact(M.scenario(plan, W({ grid: 0.2 }), M.scenario(OPEN, W({ grid: 0.2 }))), today); ok(g.metroCo2 < i1.metroCo2, 'a cleaner grid lowers metro CO2'); }
{ const a = M.scenario(plan, WORLD0, today), b = M.scenario(plan, WORLD0, today); ok(a.journeys === b.journeys, 'same input gives the same output'); }
{ const all = M.scenario(M.lines.map(l => l.id), WORLD0, today); ok(!finite(all) && all.journeys > s1.journeys && all.share.metro < Math.max(0.5, 2.5 * today.share.metro), `everything built: finite and plausible (metro share ${(all.share.metro * 100).toFixed(1)}%)`); }
const t1 = Date.now(); M.scenario(plan, WORLD0, today); const dt = Date.now() - t1; ok(dt < 2500, `a scenario with road feedback runs in ${dt} ms`);
for (const L of CAND) { const req = []; let r = L.requires; while (r) { req.push(r); r = M.lineById[r].requires; } const b = req.length ? M.scenario([...OPEN, ...req], WORLD0, today) : today, sc = M.scenario([...OPEN, ...req, L.id], WORLD0, today); console.log(`  ${L.id.padEnd(14)} +${String(Math.round(sc.journeys - b.journeys)).padStart(7)} journeys  line ${String(Math.round(sc.lineStats[L.id].board)).padStart(7)}  per km ${String(Math.round((sc.journeys - b.journeys) / L.km)).padStart(5)}  per rider ${fmt.rider(L.cost * M.costUnit / Math.max(1, sc.journeys - b.journeys), 0).padStart(10)}  peak ${String(Math.round(sc.lineStats[L.id].phpdt)).padStart(5)}  hours saved ${String(Math.round(M.impact(sc, b).hoursSaved)).padStart(7)}  per crore ${(M.impact(sc, b).hoursSaved / L.cost).toFixed(1)}`); }
// ---- the clock (time of day): only changes what the map shows
if (city.day) { const { dayFactors, cityNow, timeText } = await import('../src/clock.js'), dy = city.day, ff = PAR.freeFlowKmh / PAR.peakKmh;
  const night = dayFactors(dy, 150, false, ff), am = dayFactors(dy, 9 * 60 + 30, false, ff), noon = dayFactors(dy, 14 * 60, false, ff), we = dayFactors(dy, 9 * 60 + 30, true, ff);
  ok(night.trains === 0 && !night.open && night.road < 0.3 && night.speed > 1.5, 'clock: no trains at 2:30 am, quiet fast roads');
  ok(am.trains === 1 && am.metro > 0.9 && am.speed < 1.15, 'clock: 9:30 am is a peak hour');
  ok(noon.trains < 1 && noon.trains > 0 && noon.metro < am.metro, 'clock: fewer trains and riders at 2 pm');
  ok(we.metro < am.metro && we.road < am.road, 'clock: a weekend morning is quieter than a weekday morning');
  ok(Math.abs(dy.metro.reduce((s, v) => s + v, 0) - 100) < 2, 'clock: hourly metro shares add up to about 100%');
  const n = cityNow('Asia/Kolkata', new Date('2026-12-01T12:31:00Z')); ok(n.min === 18 * 60 + 1 && n.dow === 2 && n.date === 'Tue 1 Dec', `clock: Bengaluru time from UTC (${JSON.stringify(n)})`);
  ok(timeText(0) === '12:00 am' && timeText(13 * 60 + 5) === '1:05 pm', 'clock: time text'); }
// ---- lines added at the end of the list change nothing that was there: not today's city, not any older line (model.js, hubs)
{ const tail = M.lines.slice(-2); if (tail.every(l => l.cat !== 'open')) {
  const D2 = structuredClone(D); D2.lines = D2.lines.slice(0, -2); const M2 = createModel(D2, skim, CAL), O2 = M2.lines.filter(l => l.cat === 'open').map(l => l.id), t2 = M2.scenario(O2);
  const same = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a));
  ok(same(t2.journeys, today.journeys) && same(t2.totals.priv, today.totals.priv), `lines added at the end (${tail.map(l => l.id).join(', ')}) do not change today's city`);
  const older = M2.lines.filter(l => l.cat !== 'open' && M.lines.find(x => x.id === l.id)), shared = older.filter(l => M.H.some(h => h.plats.some(i => M.P[i].line === l.id) && h.plats.some(i => tail.some(t => t.id === M.P[i].line))));
  const check = (shared.length ? shared : older).slice(0, 6), moved = check.filter(l => !same(M.scenario([...OPEN, l.id], WORLD0, today).journeys, M2.scenario([...O2, l.id], M2.WORLD0, t2).journeys));
  ok(!moved.length, `older lines that share a station with them keep their numbers (${check.map(l => l.id).join(', ')})` + (moved.length ? ': changed ' + moved.map(l => l.id).join(', ') : '')); } }
// ---- cost to nature (nature.json): pack cleaning and plan totals
{ const { cleanNature } = await import('../src/pack-check.js'), { planNature, lineNature, touches, isClose } = await import('../src/nature.js');
  const ids = new Set(['a', 'b']), raw = { nearM: 30, rates: { elev: 100 }, lines: {
    a: { trees: 500, basis: 'count', drains: 2, sources: ['javascript:alert(1)', 'https://x.org/a'], lakes: [{ id: 'w1', name: 'L1', bufM: 12, over: 100, buffer: 40, near: 60, at: [12.9, 77.6] }, { id: 'w2', name: 'L2', over: 300, under: true }, { id: 'w3', name: 'L3', bufM: 6, near: 50 }] },
    b: { trees: 300, basis: 'oops', drains: 1, lakes: [{ id: 'w1', name: 'L1', bufM: 12, buffer: 20, near: 20 }] }, zz: { trees: 9e9 } } };
  const N = cleanNature(raw, ids);
  ok(N && !N.lines.zz && N.lines.a.sources.length === 1 && N.lines.a.sources[0].startsWith('https:'), 'nature: unknown lines and unsafe links are dropped');
  ok(N.lines.b.basis === 'estimate' && N.lines.a.basis === 'count', 'nature: an unknown basis becomes an estimate');
  const P = planNature(N, ['a', 'b']);
  ok(P.trees === 800 && P.drains === 3, 'nature: trees and drains add up over the plan');
  ok(P.touched.length === 1 && P.touched[0].over === 100 && P.touched[0].buffer === 60 && P.touched[0].lines.length === 2, 'nature: a lake touched by two lines counts once; a lake over a tunnel is not counted');
  ok(P.close.length === 1 && P.close[0].name === 'L3' && !touches(P.close[0]) && isClose(N.lines.a.lakes[2]), 'nature: a lake only within 30 m is "close", not "touched"');
  ok(planNature(N, []) === null && planNature(null, ['a']) === null && lineNature(N, 'zz') === null, 'nature: no lines or no file gives nothing');
  ok(cleanNature({ lines: 'x' }, ids) === null && cleanNature(null, ids) === null, 'nature: a broken file is ignored');
  if (D.nature) { const NN = D.nature, miss = CAND.filter(L => !NN.lines[L.id]).map(L => L.id);
    ok(!miss.length, 'nature: every line that is not open has numbers' + (miss.length ? ': missing ' + miss.join(', ') : ''));
    ok(CAND.every(L => { const x = NN.lines[L.id]; return !x || (x.trees > 0 && x.lakes.every(w => w.over + w.near > 0 && w.buffer <= w.near + 1e-9)); }), 'nature: every line cuts some trees; every lake listed is reached; buffer metres are within the 30 m metres');
    ok(CAND.every(L => { const x = NN.lines[L.id]; return !x || x.lakes.every(w => w.kind === 'wetland' ? w.bufM === 0 : [3, 6, 12, 24, 30].includes(w.bufM)); }), 'nature: lake buffer zones follow the size tiers of the law; wetlands have none');
    ok(CAND.every(L => { const x = NN.lines[L.id]; return !x || x.basis !== 'estimate' || Object.entries(x.build).reduce((s, [k, v]) => s + v * (NN.rates[k] || 0), 0) > 0; }), 'nature: every estimate comes from km of track and a rate');
    ok(CAND.every(L => { const x = NN.lines[L.id]; return !x || x.basis === 'estimate' || x.sources.length > 0; }), 'nature: every official count has a source');
    ok(OPEN.every(id => !planNature(NN, [id])), 'nature: open lines are not counted');
    ok(['pinkug', 'irr'].every(id => !NN.lines[id] || NN.lines[id].lakes.every(w => w.under)), 'nature: an underground line touches no lake (it passes under)');
    if (extra && extra.natureTests) extra.natureTests({ M, ok, D, OPEN, WORLD0, today, planNature }); } }
// line shapes: no out-and-back spike (a route that runs up a side road to a point and comes back the same way; scripts/build_data.py despike)
{ const km = (a, b) => Math.hypot((a[0] - b[0]) * 110.57, (a[1] - b[1]) * 108.4 * Math.cos(a[0] * Math.PI / 180) / Math.cos(13 * Math.PI / 180)), spikes = [];
  for (const L of CAND) { const P = L.path, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + km(P[i - 1], P[i]));
    for (let i = 0; i < P.length && !spikes.includes(L.id); i++) for (let j = P.length - 1; j > i + 1; j--) { const len = cum[j] - cum[i]; if (len < 0.15) break; if (len > 0.3 * cum[cum.length - 1] || km(P[i], P[j]) > 0.03) continue;
      let reach = 0; for (let k = i; k <= j; k++) reach = Math.max(reach, km(P[i], P[k])); if (reach >= 0.08 && len < 2.6 * reach) { spikes.push(L.id); break; } } }
  ok(!spikes.length, 'no line runs out and back along the same road' + (spikes.length ? ': ' + spikes.join(', ') : '')); }
if (extra && extra.networkTests) extra.networkTests({ M, ok, D });
// trains through the day (service.js): real counts where the pack has them, else the model; advice on more or fewer trains
{ ok(hoursText([8, 9, 10, 17, 18]) === '8 to 11 am and 5 to 7 pm' && hoursText([11, 12]) === '11 am to 1 pm', 'service: hours read as text');
  ok(gapAt({ peak: 5, off: 8, peakHours: [8], first: 6, last: 22 }, 8) === 5 && gapAt({ peak: 5, off: 8, peakHours: [8], first: 6, last: 22 }, 12) === 8 && gapAt({ peak: 5, off: 8, peakHours: [8], first: 6, last: 22 }, 3) === null, 'service: the gap by hour follows the timetable; no trains at night');
  const fake = { trainCap: 2000, svc: null, hours: [...Array(24)].map((_, hh) => ({ h: hh, demand: hh === 9 ? 30000 : hh === 14 ? 2000 : 0, gap: hh >= 6 && hh <= 22 ? 6 : null, cap: hh >= 6 && hh <= 22 ? 20000 : 0, load: hh === 9 ? 1.5 : hh === 14 ? 0.1 : 0 })) };
  const fa = advise(fake, { maxGap: 10 }); ok(fa.more.length === 1 && fa.more[0].h === 9 && fa.more[0].need < 6 && fa.fewer.some(x => x.h === 14 && x.could > 6 && x.could <= 10) && fa.peak.h === 9, 'service: over full asks for more trains (a shorter gap); under a third full allows fewer, never past the longest gap');
  for (const id of OPEN) { const d = lineDay(M, today, today, D, id); ok(d && d.hours.length === 24 && d.hours.every(x => x.demand >= 0 && (x.gap == null || x.cap > 0)) && (d.real ? Math.abs(d.scale - 1) < 1e-9 : true), `service: ${id} has 24 hours of load, and real counts are not scaled today`); }
  if (D.hourly) { const real = Object.keys(D.hourly.lines); ok(real.every(id => D.hourly.lines[id].hours.every(x => x.dirs.every(d => d.max >= 0 && d.sec.length === M.lineById[id].stations.length - 1 && Math.max(...d.sec) === d.max))), 'hourly: the busiest section is the largest of the sections, each hour and direction');
    ok(!cleanHourly({ lines: { nope: D.hourly.lines[real[0]] } }, D.lines) && cleanHourly({ lines: { [real[0]]: { ...D.hourly.lines[real[0]], hours: [] } } }, D.lines) === null, 'hourly: unknown lines and wrong shapes are dropped'); }
  { const r = cleanStations({ stations: { ['__proto__']: { walk: 1 }, constructor: { walk: 5 }, A: { walk: 50, grade: 'C' }, B: { walk: 60, grade: 'B', reach: 0.5, bigKm: 0, crossings: 2, pts: [20, 20, 20], ring: [[12.9, 77.6], [12.91, 77.61], [12.9, 77.62]] } } });
    ok(r.stations.A.walk === undefined && r.stations.B.walk === 60 && r.stations.B.ring.length === 3 && Object.getPrototypeOf(r.stations) === null && !Object.keys(r.stations).includes('__proto__'), 'stations: an entry without all walking numbers loses its walking part; outlines survive; no prototype keys'); }
  { const svcL = Object.keys((D.city.service || {}).lines || {}).find(id => OPEN.includes(id)); if (svcL) { const f2 = M.scenario(OPEN, W({ freq: 1.5 }), today), d2 = lineDay(M, f2, today, D, svcL), d1 = lineDay(M, today, today, D, svcL);
    ok(d1.hours.every((x, hh) => !x.gap || Math.abs(d2.hours[hh].gap - x.gap / 1.5) < 1e-9), 'service: the timetable follows the World tab\'s train frequency'); } }
  // gaps: road travel with no line along it
  const g0 = findGaps(M, today, OPEN, 6); ok(g0.places.length === 6 && g0.places.every(p => p.v > 0) && g0.lines.every(x => !OPEN.includes(x.id)) && g0.lines.length === CAND.length, 'gaps: six busy places; every line not in the plan gets a score');
  const pl = [...OPEN, ...PLAN], gp = findGaps(M, M.scenario(pl, WORLD0, today), pl, 6); ok(gp.grid.total < g0.grid.total && !gp.lines.some(x => PLAN.includes(x.id)), 'gaps: a plan leaves fewer road journeys, and its own lines are not suggested');
}
// ways to reach the stations (city.json access): measures that a plan holds next to its lines
if (extra && extra.stationTests) extra.stationTests({ M, ok, D, today, lineDay, advise });
if (M.access) { const AC = M.access, MS = AC.measures, line = AC.line, req = []; for (let r = line; r && !req.includes(r); r = M.lineById[r].requires) req.push(r);
  const M0 = createModel({ ...D, access: null }, skim, CAL), hardOpen = OPEN.some(id => M.lineById[id].stations.some(st => (D.access.hard.stations || []).includes(st.name) && id === line));
  if (!hardOpen) ok(M0.scenario(OPEN).journeys === today.journeys, 'access: today is the same with and without the access block (it touches no open station)');
  ok(MS.every(m => M.scenario([...OPEN, m.id]).journeys === today.journeys), 'access: a measure without its line changes nothing');
  const base = M.scenario([...OPEN, ...req], WORLD0, today), runs = MS.map(m => ({ m, sc: M.scenario([...OPEN, ...req, m.id], WORLD0, today) }));
  ok(runs.every(r => r.sc.journeys >= base.journeys - 1), 'access: no measure loses riders');
  ok(runs.every(r => Math.abs(M.impact(r.sc, base).cost - AC.cost([r.m.id])[1]) < 1e-6 && AC.cost([r.m.id]).every(v => v > 0)), 'access: the cost of a measure is the cost of its parts, and above 0');
  ok(MS.every(m => AC.cost([m.id, m.id]).every((v, k) => v === AC.cost([m.id])[k])), 'access: a measure twice costs once');
  const all = AC.cost(MS.map(m => m.id)), sum = MS.reduce((t, m) => t + AC.cost([m.id])[1], 0); ok(all[1] <= sum + 1e-6, 'access: measures that share parts pay for them once');
  ok(runs.every(r => !finite({ j: r.sc.journeys, c: M.impact(r.sc, base).cost })), 'access: no NaN');
  const mg = MS.map(m => measureMarginalOf(M, OPEN, m.id, WORLD0, today, new Map())); ok(mg.every(g => g && g.dJ >= 0 && Number.isFinite(g.cpr) && g.cost > 0), 'access: every measure has numbers for its switch');
  const r1 = cleanAccess({ ...city.access, measures: [{ id: line, name: 'x', parts: { shuttle: [] } }] }, D.lines), r2 = cleanAccess({ ...city.access, line: 'no_such_line' }, D.lines), r3 = cleanAccess({ ...city.access, measures: city.access.measures.map(m => ({ ...m, parts: { walk: ['Nowhere', 'Else'] } })) }, D.lines);
  ok(!r1.access && !r2.access && !r3.access && r1.problems.length && r2.problems.length && r3.problems.length, 'access: a block with a measure named like a line, an unknown line or unknown stations is left out');
  if (extra && extra.accessTests) extra.accessTests({ M, M0, ok, OPEN, WORLD0, today, base, runs, mg }); }
// ---- cost basis: likely cost (city.json costRisk) against official cost
{ const C = M.lines.filter(l => l.cat !== 'open' && l.cost > 0), R = city.costRisk;
  if (R && R.stages) {
    ok(C.every(l => l.costOfficial > 0 && l.costLikely >= l.costOfficial && l.costHigh >= l.costLikely), 'cost: every future line has official <= likely <= high');
    ok(C.every(l => R.stages[l.costStage]), 'cost: every future line has a known costStage');
    ok(M.costBasis() === (R.default || 'likely') && C.every(l => l.cost === (M.costBasis() === 'likely' ? l.costLikely : l.costOfficial)), 'cost: the model starts on the default basis and counts it');
    const some = C.slice(0, 3).map(l => l.id), sc = M.scenario([...OPEN, ...some], WORLD0, today), a = M.impact(sc, today);
    M.setCostBasis('official'); const b = M.impact(sc, today);
    ok(C.every(l => l.cost === l.costOfficial) && b.cost === a.costOfficial && a.cost === a.costLikely && b.costOfficial === a.costOfficial, 'cost: switching to official changes the counted cost, not the official figure');
    ok(M.setCostBasis('nonsense') === 'official', 'cost: an unknown basis falls back to official');
    M.setCostBasis(R.default || 'likely');
    const st = C.find(l => l.costStage === 'study'); if (st) ok(Math.abs(st.costLikely - st.costOfficial * (1 + R.stages.study.up[0])) <= 10, 'cost: likely = official x (1 + stage rise), rounded to 10');
    const NW = M.lines.filter(l => l.news?.length); ok(NW.every(l => l.news.every(n => n.d && n.t && (n.src == null || /^https?:/.test(n.src)))), 'news: dated news on lines has a date, a text and a safe link');
    { const n = cleanNews([{ d: 'Dec 2026', t: 'a', src: 'javascript:alert(1)' }, { t: 'no date' }, { d: '2026', t: 'b', src: 'https://example.org/' }]); ok(n.length === 2 && n[0].src === null && n[1].src === 'https://example.org/', 'news: an item without a date is dropped and an unsafe link is removed'); }
    const K = M.lines.filter(l => l.contracts); if (K.length) ok(K.every(l => l.contracts.every(c => c.w && (c.cr == null || c.cr > 0) && c.when)) && K.every(l => l.contracts.filter(c => !c.ended && c.cr).reduce((t, c) => t + c.cr, 0) < l.costOfficial), 'cost: contracts awarded are valid and smaller than the line cost');
    const m = city.money; if (m) ok(m.fare > 0 && m.running > 0 && m.runPerKm > 0 && m.borrow > 0 && m.borrow < 1 && m.years > 0, 'money: the running-network figures are there');
  } else ok(M.costBasis() === 'official' && C.every(l => l.cost === l.costOfficial && l.costLikely === l.costOfficial), 'cost: a city without costRisk counts the official cost'); }
console.log(`${pass} passed, ${fail} failed. today: ${Math.round(today.journeys)} journeys in ${tToday} ms; official plan first years +${Math.round(i1.dJ)}, long run +${Math.round(i2.dJ)}; fare elasticity ${(eFare / 0.2).toFixed(2)}, frequency elasticity ${(eFreq / 0.25).toFixed(2)}`);
process.exit(fail ? 1 : 0);
