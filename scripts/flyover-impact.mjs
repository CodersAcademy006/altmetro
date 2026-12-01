// Traffic impact of flyovers and underpasses: before work, during construction, at opening, and in the long run.
// Run:  node scripts/flyover-impact.mjs            (reads research/flyovers/projects.json, writes research/flyovers/impact.json)
//
// A flyover changes one junction (or a chain of junctions) on one road. The city model (src/model.js) works on 28 corridors,
// which is too coarse for that, so this is a small junction model of its own, run in the morning peak hour:
//
// 1. A signal junction. The road's approach has capacity c = lanes x s x g/C (s = saturation flow per lane, g/C = share of green).
//    Delay per vehicle, HCM 2010 signal delay (uniform part + overflow part over the hour):
//      d = 0.5 C (1 - g/C)^2 / (1 - min(1, X) g/C)  +  900 T [ (X - 1) + sqrt((X - 1)^2 + 4 X / (c T)) ],   X = v / c
// 2. During construction the barricades take lanes and slow the rest (friction): c falls; X and delay rise.
// 3. At opening, through traffic (share f) rides the flyover with no signal (a short free-flow ride). The rest (turning traffic)
//    stays at grade and gets more green. The queue does not vanish: it moves to the next signal downstream, which now receives
//    the same vehicles in denser platoons. That junction is modelled the same way.
// 4. Long run (5 to 10 years): more road space draws more traffic (induced demand). Vehicle-km rise with an elasticity e
//    against the capacity added along the corridor (Duranton and Turner 2011: about 1 for interstate highways in US cities;
//    0.75 used here for city roads, as in src/model.js), on top of the background growth of traffic.
// The numbers that need local data are per project in projects.json, each with its source or marked as an assumption.
import fs from 'node:fs';

const ROOT = new URL('..', import.meta.url);
export const DEF = {
  satPerLane: 1700,      // PCU per hour of green per lane (IRC:106-1990 and Indian field studies give 1,500 to 1,900)
  cycle: 150,            // seconds; big Bengaluru junctions run 120 to 180 s cycles (assumption, typical of BTP signal plans)
  green: 0.40,           // share of the cycle that the main road gets at a big four-arm junction (assumption)
  friction: 0.85,        // a lane next to barricades, dust and pits carries 85% of a normal lane (assumption; HCM work-zone factors 0.8 to 0.9)
  flyKmh: 40,            // speed on the flyover
  peakHours: 3,          // hours a day with peak conditions (Bengaluru: about 8 to 11 and 17 to 20, in both directions in turn)
  growth: 0.04,          // background growth of traffic a year (vehicle registrations grew 6 to 8% a year; road traffic less) (assumption)
  induced: 1.0,          // long-run elasticity of traffic to capacity added at the bottleneck (Duranton and Turner 2011: about 1; Hsu and Zhang 2014: 1.24 to 1.34)
  years: 5,              // "long run" = this many years after opening (Hymel 2019: speeds return to the old level in about 5 years)
  X0: 1.0,               // counted peak flow / capacity: a count is what got through, so a busy junction counts at its capacity
  demandRatio: 1.12,     // peak demand / counted flow: 12% more want to pass than can (queues, trips moved to other hours) (assumption, calibrated below)
  downstreamRatio: 1.0,  // capacity of the next signal / this one (1 = the same size). Past openings moved the queue to the next signal within days: Silk Board to Ragigudda, Hebbal to Mehkri Circle, Hosakerehalli to Janata Bazar
  mainShare: 0.5,        // share of all traffic at the junction that comes along the main road (the rest crosses it) (assumption)
  crossRelief: 0.15,     // the crossing roads gain a little: more green when the through traffic is gone (assumption)
  detourMin: 12,         // minutes that a detour through side roads costs; past that, drivers divert (assumption)
  gradeKmh: 25,          // speed between signals at grade in the peak
  corridorShare: 0.5,    // share of the corridor's new capacity that this junction stands for (assumption)
};

// HCM signal delay in seconds per vehicle. v, c in PCU per hour; T = 1 hour.
export function signalDelay(v, c, cycle, g) {
  const X = v / c, u = 0.5 * cycle * (1 - g) ** 2 / (1 - Math.min(1, X) * g);
  const o = 900 * 1 * ((X - 1) + Math.sqrt((X - 1) ** 2 + 4 * X / (c * 1)));
  return { X, delay: u + o };
}
// A count measures the traffic that got through, so it cannot be above capacity. Each junction is therefore set up so that
// the counted peak flow uses a share X0 of its capacity today (default 0.97: a busy junction at its limit, which is what the
// counts and the queues in the news show). All phases are worked out against that. This needs no guess of lane widths or signal plans.
// Diversion: when the delay at the works grows beyond the cost of a detour on side roads, drivers take the detour. The queue at
// the works therefore stops growing at about that point, and the extra traffic shows up on the side roads instead.
function junction(vol, cap, g, P) { return signalDelay(vol, cap, P.cycle, g); }
function withDetour(demand, cap, g, P, extraMin = 0) {
  const full = junction(demand, cap, g, P); if (full.delay / 60 + extraMin <= P.detourMin) return { stay: demand, diverted: 0, perVehMin: full.delay / 60 + extraMin, X: full.X };
  let lo = 0, hi = demand; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (junction(m, cap, g, P).delay / 60 + extraMin > P.detourMin) hi = m; else lo = m; }
  const stay = lo, dv = demand - stay, dStay = junction(stay, cap, g, P).delay / 60 + extraMin;
  return { stay, diverted: dv, perVehMin: (stay * dStay + dv * P.detourMin) / demand, X: stay / cap };
}

// One project. p: { peakVehPerHour (one way, counted, PCU), lanes, lanesDuring, through (share that rides the deck), flyLanes, flyKm,
//   junctions (signals the deck skips), downstreamRatio (capacity of the next signal / capacity of this one) }
// Counts measure what got through. In the peak more people want to pass than can: demand = count x demandRatio. The junction meters
// the flow, so the next signal downstream sees only what got through. That is why a flyover moves the queue: it lets more traffic
// through, and the next signal gets it.
export function impact(p, P0 = {}) {
  const P = { ...DEF, ...P0, ...(p.params || {}) }, v = p.peakVehPerHour, J = p.junctions || 1, g = p.green ?? P.green, f = p.through ?? 0.6;
  const cap = v / P.X0, capDown = cap * (p.downstreamRatio ?? P.downstreamRatio), D = v * P.demandRatio, gA = p.greenAfter ?? Math.min(0.55, g + 0.12);
  const deckCap = (p.flyLanes || 2) * 1900, km = p.flyKm || 1;
  const sig = (vol, c, gg) => signalDelay(vol, c, P.cycle, gg);
  const minAt = (vol, c, gg) => sig(vol, c, gg).delay / 60;
  // the state of the road for a peak-hour demand, with or without the flyover, and with a given capacity at the junction
  function road(dem, { flyover, capJ = cap }) {
    if (!flyover) { const j = sig(dem, capJ, g), through = Math.min(dem, capJ * 1.02), d = sig(through, capDown, g);
      return { junctionMin: J * j.delay / 60, queueMin: J * j.delay / 60, downMin: d.delay / 60, X: j.X, downX: d.X, served: through }; }
    const vt = dem * f, vg = dem * (1 - f), turnCap = capJ * (1 - f) * gA / g;   // at grade: the turning traffic keeps its lanes and gets more green
    const ride = km / P.flyKmh * 60 * (1 + 0.15 * (vt / deckCap) ** 4) - km / P.gradeKmh * 60, grade = sig(vg, turnCap, gA);
    const served = Math.min(vt, deckCap) + Math.min(vg, turnCap * 1.02), d = sig(served, capDown, g);
    const deckJam = km / P.flyKmh * 60 * 0.15 * (vt / deckCap) ** 4;   // waiting on the deck itself, when it fills
    return { junctionMin: (vt * ride + vg * J * grade.delay / 60) / dem, queueMin: (vt * deckJam + vg * J * grade.delay / 60) / dem, downMin: d.delay / 60, X: grade.X, deckX: vt / deckCap, downX: d.X, served };
  }
  const tot = r => r.junctionMin + r.downMin;
  const before = road(D, { flyover: false });
  // construction: fewer, slower lanes; drivers who would wait longer than a detour costs take side roads
  const capDuring = cap * (p.lanesDuring ?? Math.max(1, p.lanes - 1)) / p.lanes * P.friction;
  let stay = D; const full = road(D, { flyover: false, capJ: p.nightWorkOnly ? cap : capDuring });   // night work: the road is whole in the peak
  if (!p.nightWorkOnly && tot(full) - tot(before) > P.detourMin) { let lo = 0, hi = D; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (tot(road(m, { flyover: false, capJ: capDuring })) - tot(before) > P.detourMin) hi = m; else lo = m; } stay = lo; }
  const dr = road(stay, { flyover: false, capJ: p.nightWorkOnly ? cap : capDuring }), duringMin = (stay * tot(dr) + (D - stay) * (tot(before) + P.detourMin)) / D;
  const during = { ...dr, perVehMin: duringMin, divertedPerHour: Math.round(D - stay) };
  // opening day
  const opened = road(D, { flyover: true });
  // long run: traffic grows with the city, and with the capacity added at the bottleneck (elasticity ~1: Duranton and Turner 2011; Hymel 2019)
  const grow = (1 + P.growth) ** P.years, bottle = r => Math.min(r.served, capDown);
  const capWith = Math.min(deckCap + cap * (1 - f) * gA / g, capDown), capWithout = Math.min(cap, capDown);
  const Dlong = D * grow * (capWith / capWithout) ** P.induced, longRun = { ...road(Dlong, { flyover: true }), demand: Math.round(Dlong) };
  const longNoBuild = road(D * grow, { flyover: false });
  const out = { before, during, opened, longRun, longNoBuild };
  for (const k of Object.keys(out)) { out[k].perVehMin = out[k].perVehMin ?? tot(out[k]); }
  // junction relief is for the whole junction, as the police measure it (Silk Board 42 to 56%, Hebbal 31 to 37%)
  const vh = m => m / 60 * D * 2 * P.peakHours;   // vehicle-hours a day, both directions, peak hours
  return { ...out, extraDuringVehHoursADay: Math.round(vh(during.perVehMin - before.perVehMin)), savedAtOpeningVehHoursADay: Math.round(vh(before.perVehMin - opened.perVehMin)),
    junctionReliefAtOpening: +(P.mainShare * (1 - opened.queueMin / before.queueMin) + (1 - P.mainShare) * P.crossRelief).toFixed(2), downstreamChangeAtOpening: +(opened.downMin / Math.max(0.01, before.downMin) - 1).toFixed(2) };
}

if (process.argv[1] && process.argv[1].endsWith('flyover-impact.mjs')) {
  const file = new URL('research/flyovers/projects.json', ROOT), NOW = new Date('2026-12-01');
  const projects = JSON.parse(fs.readFileSync(file, 'utf8')), out = [], vot = 244;   // value of an hour, rupees (fitted in the city model; per person, used here per vehicle: a low figure)
  const f = x => x.toFixed(1).padStart(5);
  for (const p of projects.projects) { const r = impact(p, projects.params);
    const years = p.start ? Math.max(0, (NOW - new Date(p.start + '-01')) / 3.156e10) : 0, lostVh = r.extraDuringVehHoursADay * 300 * years;   // 300 working days a year
    out.push({ id: p.id, name: p.name, at: p.at, yearsUnderWork: +years.toFixed(1), lostVehicleHoursSoFar: Math.round(lostVh), lostValueCroreSoFar: +(lostVh * vot / 1e7).toFixed(1), ...r });
    console.log(`${p.name.slice(0, 44).padEnd(44)} ${years.toFixed(1).padStart(4)} y | min/vehicle: before ${f(r.before.perVehMin)} building ${f(r.during.perVehMin)} (${String(r.during.divertedPerHour).padStart(4)}/h detour) open ${f(r.opened.perVehMin)} +5y ${f(r.longRun.perVehMin)} vs no flyover ${f(r.longNoBuild.perVehMin)} | junction ${Math.round(r.junctionReliefAtOpening * 100)}% better, next signal delay x${(1 + r.downstreamChangeAtOpening).toFixed(1)} | lost so far ${(lostVh / 1e5).toFixed(1)} lakh veh-h, ₹${(lostVh * vot / 1e7).toFixed(0)} cr`); }
  fs.writeFileSync(new URL('research/flyovers/impact.json', ROOT), JSON.stringify(out, null, 1));
}
