// Fit the model of one city to its real numbers and write cities/<id>/calibration.json.
// Run:  node scripts/calibrate.mjs [city] [--grid]        (the city is "bengaluru" if you give none)
// What is fitted, and the real number that each fit needs:
//   beta        how fast trips thin out with distance   <- mean motorised trip length (city.json: par.targetTripKm)
//   ascPriv     private vehicles against buses          <- their share of the trips that are not on rail (calibration.privateShare)
//   k           one constant for each counted station   <- real boardings and exits (data.json: ridership.stations)
//   vot         value of time                           <- the response to a known fare change (calibration.fareHike), if the city has one
//   congWeight  weight of time lost in traffic          <- real station-to-station trips (ridership.od), if the city has them
//   phi, mu     (with --grid) searched against the station-to-station pattern
// A fit that has no real number keeps its default. The checks table in the result shows how well the model reproduces the city.
import fs from 'node:fs';
import { readCity, cityUrl } from './load.mjs';
import { createModel } from '../src/model.js';
const cityArg = process.argv.slice(2).find(a => !a.startsWith('--')) || 'bengaluru';
const { D, skim, city } = readCity(cityArg, { calibrated: false });
const M = createModel(D, skim, null), PAR = M.PAR, WNOW = M.WORLD0, CC = city.calibration || {};
// The counts are from a known time: fit in the world of that time (fares, train gaps), not in the world of today.
const WORLD0 = { ...WNOW, ...(CC.world || {}) }, CALNET = (CC.lines || [...M.counted]).filter(id => M.lineById[id]), HW = CC.headway || {};
const obs = D.ridership?.stations || {}, OD = D.ridership?.od ? D.ridership : null, FH = CC.fareHike || null, PS = CC.privateShare ?? null, RAD = CC.tripKmRadius ?? Infinity;
// bus trips a day (linked trips: a change of bus is one trip), when the city has a real bus count. The model's trips cover the whole map
// area, so the target is scaled by the share of the map's people that the bus company serves (calibration.busServedShare, default 1).
const BT = CC.busTripsADay || null, WG = 1;
// start values of the search (the result does not depend on the defaults of the engine)
Object.assign(PAR, { phi: 0.035, mu: 0.07, ascPriv: 0 }); if (FH) PAR.vot = 150; if (OD) PAR.congWeight = 0;
const START = { phi: 0.045, mu: 0.0675, vot: PAR.vot, congWeight: PAR.congWeight };
const log = (...a) => console.log(...a);
const r2of = (x, y) => { const n = x.length, mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n; let a = 0, b = 0, c = 0; x.forEach((v, i) => { a += (v - mx) * (y[i] - my); b += (v - mx) ** 2; c += (y[i] - my) ** 2; }); return a * a / (b * c); };

// ---- beta: mean motorised trip length
const one = () => 1;
// mean trip length of people who live within the survey area (calibration.tripKmRadius, km from the centre)
const Z = M.Z, cityKm = Dm => { let a = 0, b = 0; for (let z = 0; z < Z; z++) { if (M.centreKm[z] > RAD) continue; for (let w = 0; w < Z; w++) { const d = Dm[z * Z + w]; a += d * M.DK[z * Z + w]; b += d; } } return a / b; };
const probe = M.run(CALNET, WORLD0, { headway: HW, k: one });
const k = new Map(probe.actH.map(h => [h, 1])), kf = h => k.get(h) ?? 1;
// crowding in the trains of 2025: taken from the loads of the fitted flows, and updated as the fit goes on
let calCrowd = null;
function fitBeta() { let lo = 0.002, hi = 0.3; for (let i = 0; i < 12; i++) { const b = (lo + hi) / 2; M.setBeta(b); const km = cityKm(M.run(CALNET, WORLD0, { headway: HW, k: kf, crowd: calCrowd }).Dm); if (km > PAR.targetTripKm) lo = b; else hi = b; } M.setBeta((lo + hi) / 2); return (lo + hi) / 2; }
let beta = fitBeta(); log('beta', beta.toFixed(4));
// the stations that have a real count; the others keep the constant of their neighbours
const hubsCal = probe.actH.filter(h => obs[M.H[h].obsName]), hubN = hubsCal.map(h => probe.hIdx.get(h)), target = hubsCal.map(h => { const o = obs[M.H[h].obsName]; return (o.board + o.exit) / 2; }), totalObs = target.reduce((s, v) => s + v, 0);
const runCal = (world = WORLD0, hw = HW) => M.run(CALNET, world, { headway: hw, k: kf, crowd: calCrowd });
const boardings = R => { const n = R.nH, b = new Float64Array(n); for (let s = 0; s < n; s++) for (let t = 0; t < n; t++) { const v = R.flow[s * n + t]; b[s] += v; b[t] += v; } return b; };
function fitStations(iters) {
  let err = 1;
  for (let it = 0; it < iters; it++) {
    let R = runCal(); const share = R.totals.priv / (R.totals.bus + R.totals.priv);
    if (BT) { const nb = R.totals.bus + R.totals.priv, want = Math.min(0.95 * nb, BT * WG); PAR.ascPriv += Math.log(R.totals.bus / R.totals.priv) - Math.log(want / (nb - want)); }   // bus trips = the real bus count
    else if (PS != null) PAR.ascPriv += Math.log(PS / (1 - PS)) - Math.log(share / (1 - share));
    R = runCal(); calCrowd = M.crowdOf(R); const b = boardings(R); err = 0;
    // neighbouring stations share riders, so move each constant only part of the way each round
    hubsCal.forEach((h, n) => { const r = target[n] / Math.max(1, b[hubN[n]]); err = Math.max(err, Math.abs(r - 1)); k.set(h, k.get(h) * Math.pow(r, 0.55)); });
    if (err < 0.01) break;
  }
  return err;
}
// ---- value of time from a known fare change: fares rose by the factor, riders changed by the response
// (Bengaluru: Jan to Mar 2025, average fare +46.4%, riders 8.03 -> 7.24 lakh, -9.8%)
const fareResp = () => runCal(WORLD0).totals.metro / runCal({ ...WORLD0, fare: WORLD0.fare / FH.factor }).totals.metro - 1;
function fitVot() { if (!FH) return; let lo = START.vot * 4 / 15, hi = START.vot * 10; for (let i = 0; i < 9; i++) { PAR.vot = Math.sqrt(lo * hi); fitStations(6); if (fareResp() < FH.response) lo = PAR.vot; else hi = PAR.vot; } PAR.vot = Math.round(Math.sqrt(lo * hi)); }
// ---- fit quality against the real station-to-station matrix
const odIdx = OD ? OD.odNames.map(nm => { const h = M.H.find(x => x.obsName === nm); return h ? probe.hIdx.get(h.id) ?? -1 : -1; }) : [];
function odFit(R) { if (!OD) return { r2: null, modelKm: null, obsKm: null }; const n = R.nH, mo = [], oo = []; let mk = 0, mt = 0, ok = 0, ot = 0;
  D.ridership.od.forEach((row, i) => row.forEach((v, j) => { const a = odIdx[i], b = odIdx[j]; if (i === j || a < 0 || b < 0) return; const m = R.flow[a * n + b] + R.flow[b * n + a]; mk += m * R.KM[a * n + b]; mt += m; ok += v * R.KM[a * n + b]; ot += v; if (i < j) { mo.push(2 * m); oo.push(v + D.ridership.od[j][i]); } }));
  return { r2: r2of(mo, oo), modelKm: mk / mt, obsKm: ok / ot }; }

// ---- weight on time lost in traffic, so that rail trips are as long as the real ones (Bengaluru: 12.8 km on average)
function fitPen() { if (!OD) return; let lo = 0, hi = 5; for (let i = 0; i < 7; i++) { PAR.congWeight = (lo + hi) / 2; fitStations(5); const f = odFit(runCal()); if (f.modelKm < f.obsKm) lo = PAR.congWeight; else hi = PAR.congWeight; } PAR.congWeight = +((lo + hi) / 2).toFixed(2); }
// --grid searches phi and mu (slow, and it needs station-to-station counts). The default uses the pair that the search chose in Bengaluru.
const grid = process.argv.includes('--grid') && OD ? [0.03, 0.045, 0.07, 0.1].flatMap(p => [1.5, 2.5].map(r => [p, +(p * r).toFixed(4)])) : [[START.phi, START.mu]];
let bestG = null;
for (const [phi, mu] of grid) {
  PAR.phi = phi; PAR.mu = mu; PAR.ascPriv = 0; PAR.vot = START.vot; hubsCal.forEach(h => k.set(h, 1));
  PAR.congWeight = START.congWeight; fitStations(8); beta = fitBeta(); fitPen(); fitVot(); beta = fitBeta(); fitPen(); fitVot(); const err = fitStations(30), f = odFit(runCal()), score = OD ? f.r2 - Math.abs(f.modelKm - f.obsKm) / f.obsKm - 0.05 * Math.max(0, PAR.congWeight - 1) : -err;   // prefer fits where congested time weighs at most about twice free-flow time
  log(`beta ${beta.toFixed(4)} phi ${phi} mu ${mu} pen ${PAR.congWeight}  vot ${PAR.vot}  station err ${(err * 100).toFixed(1)}%` + (OD ? `  OD r2 ${f.r2.toFixed(3)}  rail trip km model ${f.modelKm.toFixed(1)} real ${f.obsKm.toFixed(1)}` : '') + (FH ? `  fare response ${(fareResp() * 100).toFixed(1)}%` : '') + `  score ${score.toFixed(3)}`);
  if (!bestG || score > bestG.score) bestG = { score, beta, phi, mu, pen: PAR.congWeight, vot: PAR.vot, asc: PAR.ascPriv, k: new Map(k) };
}
beta = bestG.beta; M.setBeta(beta);
PAR.congWeight = bestG.pen; PAR.phi = bestG.phi; PAR.mu = bestG.mu; PAR.vot = bestG.vot; PAR.ascPriv = bestG.asc; bestG.k.forEach((v, h) => k.set(h, v));
const errFinal = fitStations(40), fit = odFit(runCal());
beta = fitBeta(); fitStations(40); fitVot(); fitStations(150);
if (k.size) { const e = [...k.entries()].sort((a, b) => a[1] - b[1]); log('lowest station constants:', e.slice(0, 5).map(([h, v]) => `${M.H[h].obsName}=${v.toPrecision(2)}`).join(', '), '| highest:', e.slice(-5).map(([h, v]) => `${M.H[h].obsName}=${v.toPrecision(3)}`).join(', ')); }
log('chosen', { beta, congWeight: PAR.congWeight, phi: PAR.phi, mu: PAR.mu, vot: PAR.vot, ascPriv: +PAR.ascPriv.toFixed(3) }, 'station error', (errFinal * 100).toFixed(2) + '%');

// ---- save, then run the checks with the calibrated model exactly as the site will use it
const kVals = hubsCal.map(h => k.get(h)), kMean = kVals.length ? Math.exp(kVals.reduce((s, v) => s + Math.log(v), 0) / kVals.length) : 1;
const CAL = { beta, par: { congWeight: PAR.congWeight, phi: PAR.phi, mu: PAR.mu, vot: PAR.vot, ascPriv: PAR.ascPriv }, kMean, k: Object.fromEntries(hubsCal.map(h => [M.H[h].obsName, +k.get(h).toPrecision(5)])) };
M.setCal(CAL);
const cal = M.scenario(CALNET, WORLD0, null, { headway: HW }), OPEN = M.lines.filter(l => l.cat === 'open').map(l => l.id), today = M.scenario(OPEN, WNOW), checks = {};
checks.obsTotal = Math.round(totalObs); checks.calTotal = Math.round(cal.journeys); if (OD) { checks.odR2 = +fit.r2.toFixed(3); checks.metroKm = [+fit.modelKm.toFixed(1), +fit.obsKm.toFixed(1)]; } checks.tripKm = +cityKm(cal.R.Dm).toFixed(2); checks.tripsAll = Math.round(cal.totals.all);
if (FH) { const a = M.scenario(CALNET, WORLD0, null, { headway: HW }).journeys, b = M.scenario(CALNET, { ...WORLD0, fare: WORLD0.fare / FH.factor }, null, { headway: HW }).journeys; checks.fareHike = +((a / b - 1) * 100).toFixed(1); }
if (BT) checks.bus = { model: Math.round(today.totals.bus), target: BT, boardings: city.buses?.boardings ?? null };
checks.share = { metro: +today.share.metro.toFixed(3), bus: +today.share.bus.toFixed(3), priv: +today.share.priv.toFixed(3) };
// morning direction: compare the model's "home end" share at each station with real morning boardings / (boardings + exits), where the counts are by hour
{ const x = [], y = []; for (const h of cal.hubs) { if (!h.obs?.hb || !h.obs?.he) continue; const b = h.obs.hb.slice(7, 11).reduce((s, v) => s + v, 0), e = h.obs.he.slice(7, 11).reduce((s, v) => s + v, 0); if (b + e > 0) { x.push(h.prod / (h.prod + h.attr)); y.push(b / (b + e)); } } if (x.length > 2) checks.directionR2 = +r2of(x, y).toFixed(3); }
checks.phpdt = Object.fromEntries(OPEN.map(id => [id, Math.round(today.lineStats[id].phpdt)]));
checks.corridors = M.C.map((c, i) => ({ id: c.id, name: c.name, count: c.vol, model: Math.round(today.R.cv[i]), q: c.q }));
{ const g = checks.corridors.filter(c => c.q !== 'D' && c.count > 0); if (g.length > 2) checks.corridorR2 = +r2of(g.map(c => Math.log(c.model + 1)), g.map(c => Math.log(c.count))).toFixed(3); }
// checks that only one city has (a line that opened, a road count after an opening, a project report): scripts/city-checks/<id>.mjs
{ let extra = null; try { extra = await import(`./city-checks/${cityArg}.mjs`); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
  if (extra?.calibration) extra.calibration({ M, D, checks, cal, today, OPEN, WORLD0, WNOW, CALNET, HW }); }
checks.kSpread = kVals.length ? [Math.min(...kVals) / kMean, Math.max(...kVals) / kMean].map(v => +v.toFixed(2)) : [1, 1]; if (D.zones.attraction) checks.attraction = D.zones.attraction; checks.todayJourneys = Math.round(today.journeys);
CAL.checks = checks; CAL.built = new Date().toISOString().slice(0, 10);
fs.writeFileSync(cityUrl(cityArg, 'calibration.json'), JSON.stringify(CAL) + '\n');
log(JSON.stringify({ ...checks, corridors: undefined }, null, 1)); log(checks.corridors.map(c => `${c.id}:${Math.round(c.model / 1000)}k/${Math.round(c.count / 1000)}k`).join('  '));
