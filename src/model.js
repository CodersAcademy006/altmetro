// The simulation engine. It holds no facts of one city: lines, people, roads, fares and local settings come from a city pack
// (cities/<id>/, see docs/CITY-PACK.md). The values in DEFAULTS are used where a pack says nothing.
// A sketch-planning version of the classic four-step transport model, run in the browser:
//   1. Trip generation    people x motorised trip rate
//   2. Trip distribution  doubly-constrained gravity model on the composite cost of all modes (Wilson 1967; Williams 1977)
//   3. Mode choice        multinomial logit between rail, bus and private vehicles on generalised time
//                         (McFadden 1974; Ben-Akiva & Lerman 1985); the choice of station is a logsum inside "rail"
//   4. Assignment         rail: shortest generalised-time path. Roads: fixed shortest paths on the main-road network
//                         (skim.bin); corridor speeds from a BPR curve (Bureau of Public Roads 1964)
//   5. Crowding           riding time counts more in a full train; riders and train loads are solved together
// Stations with real counts carry a constant fitted so the model reproduces the counts (pivot-point method).
// Total travel demand is fixed, so a new line can only win trips that exist.
// Rail has two kinds of line: "metro" (the main system) and "sub" (a second rail system: own speed, train gap, train size, fare gates).

// Defaults. Where a line says "Bengaluru", the value was measured there: a city pack should set its own (city.json, "par").
export const DEFAULTS = {
  tripRate: 0.91,          // motorised trips per person per day (Bengaluru: mobility plan draft 2019, survey 2015-16)
  targetTripKm: 9.7,       // mean motorised trip length of city residents, which the fit must match (Bengaluru: bus 10.7, two-wheeler 8.0, car 12.8 km)
  ruralTripFactor: 0.35,   // motorised trip rate in villages, relative to the city (assumption). It rises to the city rate between ruralLo and ruralHi people per km2
  ruralLo: 1000, ruralHi: 2000,
  jobsFollow: 0.5,         // share of new jobs that go where the new people go (shops, schools, new business parks); the rest grow where jobs are today (assumption)
  maxDensity: 45000,       // people per km2 at which a cell is full (Bengaluru: its densest wards today)
  phi: 0.045,              // mode-choice sensitivity per generalised minute (fitted in Bengaluru; a city with station-to-station counts gets its own)
  mu: 0.0675,              // station-choice sensitivity per generalised minute (nest scale; must be >= phi; fitted in Bengaluru)
  vot: 150,                // money per hour behind all money terms, in the city's currency (fitted to a known fare change, where one exists)
  metroKmh: 34,            // metro speed with stops (a line can carry its own "kmh")
  newHeadway: 6,           // minutes between trains on a metro line that says nothing itself (all-day average)
  waitWeight: 1.8, walkWeight: 1.8,    // time outside the vehicle weighs about 1.8 times riding time (Suri & Cropper 2025, Mumbai; UK TAG range 1.5 to 2.5)
  longRideMin: 45, longRideWeight: 0.6,   // minutes on the train beyond 45 count 1.6 times: long all-stop rides, often standing (Wardman & Whelan 2011 give 1.5 to 2 for standing)
  transferMin: 5,          // walk and penalty for one change of train; the wait for the next train is added
  systemChangeMin: 4,      // extra for a change between the two rail systems: other station, other ticket (UK TAG: 5 to 10 minutes in all)
  walkKmh: 4.3, detour: 1.3, maxWalkKm: 1.4,   // Delhi station surveys: 4.3 km/h; 85th percentile walk 1.2 to 1.4 km (WRI India 2023)
  feederKmh: 14, feederFixA: 7, feederFixE: 10, feederCostKm: 6, maxFeederKm: 9,   // bus, taxi or own two-wheeler to the station; cost in money per km
  privFixMin: 6, privCostKm: 3.2,      // parking and walking at both ends; running cost in money per person-km (Bengaluru: two-wheeler and car mix)
  busMoneyWeight: 2.5,     // bus riders weigh money more (a lower value of time: about Rs 100 an hour against Rs 250); gives a bus fare elasticity near -0.25 with half the riders free (Shakti)
  busWaitMin: 6,           // the waiting part of busFixMin at today's frequency (replaced from city.json par)
  busLaneGain: 0.2,        // with bus lanes on all main roads, bus time falls this share (replaced from city.json par)
  busLaneCarLoss: 0.08,    // ... and other vehicles lose this share of speed on those roads (a lane less) (assumption)
  busTimeFactor: 1.35, busFixMin: 14, busCostKm: 0.9,   // slower than traffic; fare in money per km (Bengaluru: about Rs 1.8, and about half of riders ride free)
  congWeight: 5,           // fitted in Bengaluru: generalised minutes per minute of today's traffic delay on a trip (time beyond 60 km/h). It makes long trips
                           // through congestion favour the metro, as the real trip lengths show. It is a fixed trait of each trip, not a reaction to speed changes
  congDelta: 0.5,          // when road delay CHANGES, each minute counts 1.5 minutes (Wardman & Ibanez 2012: congested time is valued 1.3 to 2 times free-flow time)
  // Road time rises 0.6% for each 1% more people on the same road space. Across cities the long-run figure is 0.1 to 0.25
  // (Couture, Duranton and Turner 2018; Akbar and others 2023, Indian cities): traffic spreads over the day and people change trips.
  // A single overloaded road reacts far more (BPR curve). 0.6 sits between them, because the slider keeps road space fixed (assumption).
  // Check on the past: from 2011 to 2026 people grew 45% and road space perhaps 25%; this rule gives 20 km/h for 2011 and 18.2 now.
  loadPower: 0.6, slowMin: 0.7, slowMax: 1.6,
  ascPriv: 0,              // fitted so that private vehicles carry their real share of the trips that are not on rail
  // kinds of private vehicle: share of private person-trips, people per vehicle, grams of CO2, PM2.5 and NOx per vehicle-km (Bengaluru)
  vehicles: [{ key: 'tw', label: 'two-wheeler', share: 0.55, occ: 1.5, co2: 36, pm: 0.01, nox: 0.25 }, { key: 'car', label: 'car', share: 0.30, occ: 2.3, co2: 140, pm: 0.03, nox: 0.25 }, { key: 'auto', label: 'auto', share: 0.15, occ: 1.8, co2: 108, pm: 0.05, nox: 0.5 }],
  busCo2Pkm: 15.2,         // grams of CO2 per bus passenger-km
  parkingRadiusKm: 7,      // the parking or congestion charge applies to trips that end this close to the centre
  freeFlowKmh: 40, peakKmh: 18.2, outerKmh: 30, outerFreeKmh: 60, bprA: 0.15, bprB: 4,
  worksDayShare: 0.315,    // road works: the delays are for the 3 peak hours, which carry 3 x 10.5% of a day's trips (peakHourShare); outside the peak a junction flows
  inducedLong: 0.75,       // long run: share of freed road space that refills (Duranton & Turner 2011: about 1.0 for highways; about 0.75 for other roads)
  peakHourShare: 0.105, peakDirShare: 0.8, trainCapacity: 2000, peakHeadwayFactor: 0.75,
  // Crowding. Riding time counts more as a train fills up: nothing up to 40% of full load (seats and easy standing), then rising to
  // 1.54 times at full load (6 people per m2), and steeply beyond that, where people cannot board (Wardman and Whelan 2011: standing
  // time counts 1.5 to 2 times). About 35% of a day's riders travel in the peak hours in the busy direction and feel it (assumption).
  crowdFree: 0.4, crowdQuad: 1.5, crowdOver: 5, crowdShare: 0.35, crowdTol: 0.05, crowdIters: 4,
  subKmh: 33, subHeadway: 24, subTrainCapacity: 2256,   // the second rail system (Bengaluru: suburban rail, project report 2019). Each line can carry its own speed, train gap and train size
  metroMwhPerKmDay: 8,     // electricity of a metro line with a train every 6 minutes (Delhi Metro annual report)
  tractionShare: 0.65, refHeadway: 6, serviceHours: 18,   // traction is about 65% of that and grows with the number of trains; the rest is stations
  subKwhPerTrainKm: 39, subServiceHours: 19,   // suburban trains: 6.5 kVAh per coach-km with station power (derived from the energy bill in the project report), 05:00 to 24:00
  fuelSpeedElasticity: 0.4, corridorGPerVkm: 75,
  cityCo2TPerDay: 34000, cityPmKgPerDay: 34400, cityNoxKgPerDay: 66000,   // what all road vehicles of the city emit a day, for the percentages on screen
  gridCo2: 0.727,          // kg of CO2 per kWh of the power grid today (India)
};
// The world the lines are tested in. Defaults mean "today". The model adds year (the pack's base year) and grid (gridCo2).
// (year and path are what the screen shows; the model itself reads growth, the growth of people and jobs against the base year.)
export const WORLD_DEFAULTS = { path: 'central', growth: 0, fare: 1, freq: 1, subFreq: 1, subDprFare: false, feeder: 1, carCost: 1, parking: 0, roadCap: 0, wfh: 0, tod: 0, longRun: false, cutBuses: false, busFleet: 1, busLanes: 0, busFare: 1 };
// Average wait is half the gap. With long gaps people time their arrival, but they cannot travel when they want:
// each extra minute of gap beyond 24 still costs 0.2 minutes ("schedule delay", Small 1982).
export const waitMin = h => h <= 24 ? h / 2 : 12 + 0.2 * (h - 24);

const rad = Math.PI / 180;
export function havKm(a, b, c, d) {
  const x = Math.sin((c - a) * rad / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin((d - b) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
const norm = s => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z]/g, '');

export function createModel(D, skimBuf, CAL = null) {
  const city = D.city || {}, PAR = { ...DEFAULTS, ...(city.par || {}), ...(CAL?.par || {}) };
  const WORLD0 = { year: city.baseYear ?? D.pop.base?.year ?? 2026, ...WORLD_DEFAULTS, grid: PAR.gridCo2 };
  const costUnit = city.units?.costUnitValue ?? 1;   // money in one unit of line cost (Bengaluru: costs are in crore, so 1e7)
  // Fares. Metro: slabs of [up to km, fare], times an index (later fare rises). Second rail system: by default the metro fare
  // for its part of the trip; with the world switch subDprFare, its own table in steps of km.
  const FM = city.fares?.metro || { slabs: [[null, 0]] }, slabs = FM.slabs.map(([k, f]) => [k == null ? Infinity : k, f]), fareIndex = FM.index ?? 1;
  const fareOf = km => { for (const [k, f] of slabs) if (km <= k) return f; return slabs[slabs.length - 1][1]; };
  const FS = city.fares?.sub, subFareOf = FS ? km => FS.steps[Math.min(FS.steps.length - 1, Math.floor(km / FS.stepKm))] : km => fareOf(km) * fareIndex;
  const [cLat0, cLng0] = city.centre || [D.pop.north - D.pop.rows * D.pop.dy / 2, D.pop.west + D.pop.cols * D.pop.dx / 2];
  const counted = new Set(D.lines.filter(l => l.counted).map(l => l.id));   // lines that have real station counts
  const lines = D.lines, lineById = Object.fromEntries(lines.map(l => [l.id, l]));
  // ---------- what a line costs: the official cost, and a likely cost (the rise that projects at the same stage saw, city.json costRisk).
  // One basis is counted everywhere (L.cost): 'likely' or 'official'. Open lines cost nothing here.
  const RISK = city.costRisk && city.costRisk.stages ? city.costRisk : null, r10 = x => Math.round(x / 10) * 10;
  for (const L of lines) if (L.cat !== 'open' && L.cost > 0) { const st = RISK && RISK.stages[L.costStage], up = st ? st.up : [0, 0];
    L.costOfficial = L.cost; L.costLikely = r10(L.cost * (1 + up[0])); L.costHigh = r10(L.cost * (1 + up[1])); }
  let costBasis = 'official';
  const setCostBasis = b => { costBasis = RISK && b === 'likely' ? 'likely' : 'official'; for (const L of lines) if (L.costOfficial != null) L.cost = costBasis === 'likely' ? L.costLikely : L.costOfficial; return costBasis; };
  setCostBasis(RISK ? (RISK.default || 'likely') : 'official');
  const STAGE = { open: 0, uc: 1, approved: 2, sub: 2 }, lineOrder = new Map(lines.map((l, n) => [l.id, n]));   // for where a shared station sits (hubs, below)
  // ---------- platforms and track links (fixed)
  const P = [], links = [];
  for (const L of lines) {
    const st = L.loop ? L.stations.slice(0, -1) : L.stations;
    L._p = st.map((s, k) => { const p = { i: P.length, line: L.id, k, name: s.name, lat: s.lat, lng: s.lng, d: s.d, approx: !!s.approx, xfer: Math.max(0, Math.min(15, +s.xferMin || 0)), link: s.link || null }; P.push(p); return p; });
    for (let k = 0; k + 1 < L._p.length; k++) links.push({ a: L._p[k].i, b: L._p[k + 1].i, km: Math.max(0.3, L._p[k + 1].d - L._p[k].d), line: L.id, d0: L._p[k].d, d1: L._p[k + 1].d });
    if (L.loop) { const n = L.stations.length; links.push({ a: L._p[L._p.length - 1].i, b: L._p[0].i, km: Math.max(0.3, L.stations[n - 1].d - L.stations[n - 2].d), line: L.id, d0: L.stations[n - 2].d, d1: L.stations[n - 1].d }); }
  }
  links.forEach((l, i) => l.i = i);
  // ---------- hubs: stations of different lines that are the same place
  const parent = P.map((_, i) => i), members = P.map((p, i) => [i]);
  const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const pairs = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    if (P[i].line === P[j].line) continue;
    const d = havKm(P[i].lat, P[i].lng, P[j].lat, P[j].lng);
    if (d < 0.6 || (d < 1.5 && norm(P[i].name) === norm(P[j].name))) pairs.push([d, i, j]);
  }
  pairs.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of pairs) {
    const a = find(i), b = find(j); if (a === b) continue;
    const la = new Set(members[a].map(x => P[x].line)); if (members[b].some(x => la.has(P[x].line))) continue;
    parent[b] = a; members[a] = members[a].concat(members[b]);
  }
  const hubOf = P.map((_, i) => find(i)), hubIds = [...new Set(hubOf)], hubIndex = new Map(hubIds.map((h, n) => [h, n]));
  const H = hubIds.map(h => {
    const m = members[h]; const open = m.find(x => counted.has(P[x].line));
    // A shared station sits where its most advanced line puts it (open, then being built, then approved or suburban rail, then the rest);
    // between lines at the same stage, the one listed first in the city pack. So a line that is added later (at the end of the list)
    // joins a station but never moves it: today's city, the fit and the numbers of every older line stay exactly as they were.
    const rank = x => STAGE[lineById[P[x].line].cat] ?? 3, best = Math.min(...m.map(rank)), top = m.filter(x => rank(x) === best), first = Math.min(...top.map(x => lineOrder.get(P[x].line)));
    const w = best === 0 ? top : top.filter(x => lineOrder.get(P[x].line) === first);   // open today: the average of the open platforms (as fitted)
    // the name: an open station's; else a stop placed by hand (a real place) before a stop that the model placed and named from the map
    return { id: hubIndex.get(h), plats: m, lat: w.reduce((s, x) => s + P[x].lat, 0) / w.length, lng: w.reduce((s, x) => s + P[x].lng, 0) / w.length, name: P[open ?? m.find(x => !P[x].approx) ?? m[0]].name, obsName: open != null ? P[open].name : null };
  });
  P.forEach(p => p.hub = hubIndex.get(hubOf[p.i]));
  // minutes to change from the platform x to the platform y of the same hub, before the wait for the next train: the fixed part,
  // a change between rail systems, the walk between the two (12 min per km) and each station's own extra (deep platforms, a long link)
  const changeMin = (x, y) => PAR.transferMin + ((lineById[P[x].line].mode === 'sub') !== (lineById[P[y].line].mode === 'sub') ? PAR.systemChangeMin : 0)
    + 12 * havKm(P[x].lat, P[x].lng, P[y].lat, P[y].lng) + P[x].xfer + P[y].xfer;
  const through = (a, b) => lineById[a].through === b || lineById[b].through === a;

  // ---------- land use: cells (about 540 m) grouped in zones (about 2.7 km in the city)
  const G = D.pop, nCell = G.rows * G.cols, pop0 = Float64Array.from(G.cells), jobs0 = Float64Array.from(D.zones.jobs), cellZone = Int32Array.from(D.zones.cellZone);
  const Z = D.zones.n, zLat = D.zones.zones.map(z => z[0]), zLng = D.zones.zones.map(z => z[1]);
  const cellLat = r => G.north - (r + 0.5) * G.dy, cellLng = c => G.west + (c + 0.5) * G.dx;
  const gRaw = G.g ? Float64Array.from(G.g) : pop0;   // where the city's growth goes: each cell's share of recent growth (scripts/build_pop.py)
  const cells = []; for (let k = 0; k < nCell; k++) if (cellZone[k] >= 0 && (pop0[k] >= 1 || jobs0[k] >= 1 || gRaw[k] > 0)) cells.push(k);
  const cLat = Float64Array.from(cells, k => cellLat(Math.floor(k / G.cols))), cLng = Float64Array.from(cells, k => cellLng(k % G.cols));
  const centreKm = Float64Array.from(zLat, (la, z) => havKm(la, zLng[z], cLat0, cLng0));
  let popTot = 0, jobTot = 0; for (const k of cells) { popTot += pop0[k]; jobTot += jobs0[k]; }
  const zCells = new Int32Array(Z); for (let k = 0; k < nCell; k++) if (cellZone[k] >= 0) zCells[cellZone[k]]++;
  const cellKm2 = G.dy * 110.574 * G.dx * 111.32 * Math.cos(cLat0 * rad), zRural = D.zones.zones.map((z, i) => z[2] / (zCells[i] * cellKm2) < 1500);
  // trip rate by how built-up a zone is: villages make fewer motorised trips. The rate rises smoothly, so a growing zone does not jump.
  const ruralF = dens => dens <= PAR.ruralLo ? PAR.ruralTripFactor : dens >= PAR.ruralHi ? 1 : PAR.ruralTripFactor + (1 - PAR.ruralTripFactor) * (dens - PAR.ruralLo) / (PAR.ruralHi - PAR.ruralLo);

  // ---------- the city in a later year. People: the "share of growth" method for small areas (Smith, Tayman and Swanson 2001):
  // each cell gets the share of the region's growth that it got in the recent past, until it is full; a full cell passes the rest on.
  // Jobs: part follows the new people, part grows where jobs are today.
  let gTot = 0; for (const k of cells) gTot += gRaw[k];
  const landCache = new Map();
  function landUse(growth) {
    const key = Math.round(growth * 1000); let lu = landCache.get(key); if (lu) return lu;
    const p = new Float64Array(nCell), j = new Float64Array(nCell); let pT = 0, jT = 0;
    if (!(growth > 0)) for (const k of cells) { p[k] = pop0[k] * (1 + growth); j[k] = jobs0[k] * (1 + growth); }
    else { const dP = popTot * growth, full = PAR.maxDensity * cellKm2, room = k => Math.max(0, Math.max(full, pop0[k]) - pop0[k]);
      const placed = lam => { let t = 0; for (const k of cells) t += Math.min(room(k), lam * dP * gRaw[k] / gTot); return t; };
      let lo = 1, hi = 1; while (placed(hi) < dP * 0.99999 && hi < 4096) hi *= 2; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (placed(m) < dP) lo = m; else hi = m; }
      for (const k of cells) { const add = Math.min(room(k), hi * dP * gRaw[k] / gTot); p[k] = pop0[k] + add; j[k] = jobs0[k] * (1 + growth * (1 - PAR.jobsFollow)) + PAR.jobsFollow * jobTot * growth * add / dP; } }
    for (const k of cells) { pT += p[k]; jT += j[k]; }
    landCache.set(key, lu = { p, j, popTot: pT, jobTot: jT }); if (landCache.size > 16) landCache.delete(landCache.keys().next().value); return lu;
  }

  // ---------- road skims between zones: peak minutes, km, and the two main corridors on the path
  const dv = new DataView(skimBuf); if (dv.getUint32(4, true) !== Z) throw new Error('skim.bin does not match the zones');
  const u16 = k => new Uint16Array(skimBuf.slice(8 + k * Z * Z * 2, 8 + (k + 1) * Z * Z * 2));
  const T0 = Float32Array.from(u16(0), v => v / 20), DK = Float32Array.from(u16(1), v => v / 50), C1 = u16(2), C2 = u16(3);
  // trips inside one zone: a short local ride (the skim only knows the way to the main road)
  for (let z = 0; z < Z; z++) { const big = zCells[z] > 30; T0[z * Z + z] = big ? 14 : 8; DK[z * Z + z] = big ? 2.6 : 1.3; }
  const C = D.corridors.map(c => ({ ...c, vol: (c.volIn + c.volOut) / 2, v0: c.outer ? PAR.outerKmh : PAR.peakKmh, ff: c.outer ? PAR.outerFreeKmh : PAR.freeFlowKmh }));   // outer = open highway outside the city

  // ---------- gravity model (Furness balancing). F is the deterrence matrix exp(-beta x composite generalised time).
  let beta = CAL?.beta ?? 0.06;
  function distribute(zP, zJ, F, W) {
    const rf = Float64Array.from(zP, (v, z) => ruralF(v / (zCells[z] * cellKm2)));
    const prod = Float64Array.from(zP, (v, z) => v * PAR.tripRate / 2 * (1 - W.wfh) * rf[z]), totP = prod.reduce((s, v) => s + v, 0);
    const aw = Float64Array.from(zJ, (v, z) => v * rf[z]), totA = aw.reduce((s, v) => s + v, 0), attr = Float64Array.from(aw, v => v / totA * totP);
    const ai = new Float64Array(Z).fill(1), bj = new Float64Array(Z).fill(1);
    for (let it = 0; it < 12; it++) {
      for (let z = 0; z < Z; z++) { let s = 0; const r = z * Z; for (let w = 0; w < Z; w++) s += bj[w] * attr[w] * F[r + w]; ai[z] = s > 0 ? 1 / s : 0; }
      for (let w = 0; w < Z; w++) { let s = 0; for (let z = 0; z < Z; z++) s += ai[z] * prod[z] * F[z * Z + w]; bj[w] = s > 0 ? 1 / s : 0; }
    }
    const Dm = new Float32Array(Z * Z); for (let z = 0; z < Z; z++) for (let w = 0; w < Z; w++) Dm[z * Z + w] = ai[z] * prod[z] * bj[w] * attr[w] * F[z * Z + w];
    return Dm;   // person round trips a day from home zone z to activity zone w (each is two journeys)
  }

  // ---------- station constants: real stations use their fitted value, new ones borrow from neighbours
  const kFit = new Map(); let kMean = 1;
  function setCal(c) { kFit.clear(); kMean = c.kMean ?? 1; for (const [name, v] of Object.entries(c.k || {})) { const h = H.find(x => x.obsName === name); if (h) kFit.set(h.id, v); } }
  if (CAL) setCal(CAL);
  function factor(h) {
    if (kFit.has(h)) return kFit.get(h);
    let ws = 0, s = 0; for (const [g, a] of kFit) { const d = havKm(H[h].lat, H[h].lng, H[g].lat, H[g].lng); if (d > 8) continue; const w = Math.exp(-((d / 3) ** 2)); ws += w; s += w * Math.log(a / kMean); }
    return kMean * Math.exp(s / (ws + 1));
  }

  // ---------- road works (flyovers and underpasses being built): each changes the time to pass its junction, by year.
  // Today's counts and speeds already include the works of today, so the change is measured against today (WORLD0.year).
  // While a work is under way, a vehicle loses (building - before) minutes; after it opens it gains (before - opened), and over 5 years
  // the gain shrinks to (longNoBuild - longRun) as traffic grows into it. A trip on a corridor passes the junction with a chance of
  // (km on the corridor / corridor length). Minutes per vehicle come from scripts/flyover-impact.mjs (roadworks.json).
  const WORKS = (D.roadworks?.works || []).filter(w => w.impact && C.some(c => c.id === w.corridor));
  const openYear = w => { const t = +(String(w.target || '').slice(0, 4)) || 0; return w.phase === 'building' ? Math.max(t, WORLD0.year + 1) : w.phase === 'stalled' ? Math.max(t, WORLD0.year + 3) : w.phase === 'night' ? Math.max(t, WORLD0.year + 1) : null; };
  function workState(w, year, longRun, on) {
    const I = w.impact;
    // metro works: they belong to a line. A line being built keeps its barricades until you put it in your plan; then the road gets its
    // lanes back. The works of a future line cost time only while it is built, before the year you look at, so they do not change road times here.
    if (w.kind === 'metro') { if (w.phase !== 'building') return { state: 'future', extra: 0 }; return on && on.has(w.line) ? { state: 'cleared', extra: -PAR.worksDayShare * (I.building - I.before) } : { state: 'building', extra: 0 }; }
    const o = openYear(w); if (!o) return { state: w.phase, extra: 0 };
    const S = PAR.worksDayShare;   // the minutes are for the peak hours only
    if (year < o) return { state: w.phase === 'stalled' ? 'stalled' : 'building', extra: w.phase === 'night' ? 0 : S * (I.building - I.before), open: o };
    // after opening the gain fades as traffic grows into the new space: to a quarter of it after 5 years (Hymel 2019: speeds back near the old level in about 5 years)
    const k = longRun ? 1 : Math.min(1, (year - o) / 5);
    return { state: 'open', extra: S * (I.opened - I.before) * (1 - 0.75 * k), open: o };
  }
  const wkCache = new Map();
  const UCW = WORKS.filter(w => w.kind === 'metro' && w.phase === 'building');
  function workMinutes(year, longRun, on) {
    if (!WORKS.length) return null; const key = year + (longRun ? 'L' : '') + UCW.filter(w => on.has(w.line)).map(w => w.id).join(','); if (wkCache.has(key)) return wkCache.get(key);
    const per = new Float64Array(C.length); let any = false;
    for (const w of WORKS) { const c = C.findIndex(x => x.id === w.corridor), now = w.kind === 'metro' ? 0 : workState(w, WORLD0.year, false).extra, then = workState(w, year, longRun, on).extra;
      if (then !== now) { per[c] += (then - now) / C[c].km; any = true; } }   // minutes per km of the corridor
    const out = any ? per : null; wkCache.set(key, out); return out;
  }

  // ---------- stations within reach of each cell, for all stations of all lines. The places are fixed, so this is worked out once.
  // A cell can use every station within maxFeederKm. Walking works for the near ones; the rest need a bus, a taxi or a two-wheeler.
  // (End-of-line stations draw riders from far beyond the last stop.) Weak options fade out through their long access time.
  const ONES = new Float64Array(H.length).fill(1);
  const NB = (() => { const HS = 0.05, grid = new Map(), start = new Int32Array(cells.length + 1), hub = [], km = [];
    H.forEach((hb, n) => { const k = Math.floor(hb.lat / HS) * 100000 + Math.floor(hb.lng / HS); (grid.get(k) || grid.set(k, []).get(k)).push(n); });
    const reach = Math.ceil(PAR.maxFeederKm / (HS * 108)) + 1;
    for (let i = 0; i < cells.length; i++) { const la = cLat[i], lo = cLng[i], kr = Math.floor(la / HS), kc = Math.floor(lo / HS);
      for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) { const arr = grid.get((kr + a) * 100000 + kc + b); if (arr) for (const n of arr) { const d = havKm(la, lo, H[n].lat, H[n].lng); if (d <= PAR.maxFeederKm) { hub.push(n); km.push(d); } } }
      start[i + 1] = hub.length; }
    return { start, hub: Int32Array.from(hub), km: Float64Array.from(km) }; })();

  // ---------- ways to reach the stations on one stretch of a line (city pack: "access", see docs/CITY-PACK.md). Built once.
  //  hard:    on the listed stations a walk feels walkFactor times as long (a wide road, walls and gates, no shade). It counts whenever
  //           the stations are built, with or without the measures below.
  //  links:   a covered bridge from a station into a campus. People near the campus walk to the bridge (an ordinary walk), then over it.
  //  walk:    a covered walkway along the line between two stations. People within lateralKm walk to it (an ordinary walk), then along it.
  //  shuttle: free small buses from the station to the jobs within reachKm. They serve the job end of a trip only.
  // A plan holds measures as ids next to its lines. A set of measures acts and costs as the union of their parts, so parts that two
  // measures share count once.
  const ACC = (() => {
    const a = D.access; if (!a || !lineById[a.line]) return null;
    const L = lineById[a.line], hubAt = name => { const p = P.find(x => x.line === a.line && x.name === name); return p ? p.hub : -1; }, dAt = name => (L.stations.find(x => x.name === name) || {}).d;
    const hardF = new Float64Array(H.length).fill(1); for (const n of a.hard?.stations || []) { const h = hubAt(n); if (h >= 0) hardF[h] = a.hard.walkFactor || 1; }
    const links = new Map(); for (const k of a.links || []) { const h = hubAt(k.station); if (h < 0) continue;
      const cl = []; for (let i = 0; i < cells.length; i++) { if (havKm(cLat[i], cLng[i], k.centre[0], k.centre[1]) <= k.r + 0.2) cl.push([i, havKm(cLat[i], cLng[i], k.end[0], k.end[1])]); }
      links.set(k.station, { ...k, h, cells: cl }); }
    const byId = Object.fromEntries((a.measures || []).map(m => [m.id, m]));
    // the walkway between two points along the line (km), merged into separate pieces
    const pieces = ms => { const iv = ms.flatMap(m => m.parts.walk ? [[dAt(m.parts.walk[0]), dAt(m.parts.walk[1])].sort((x, y) => x - y)] : []).sort((x, y) => x[0] - y[0]), out = [];
      for (const [x, y] of iv) { const last = out[out.length - 1]; if (last && x <= last[1] + 1e-6) last[1] = Math.max(last[1], y); else out.push([x, y]); } return out; };
    const union = ids => { const ms = ids.map(id => byId[id]).filter(Boolean), set = k => new Set(ms.flatMap(m => m.parts[k] || [])); return { walk: pieces(ms), links: set('links'), shuttle: set('shuttle') }; };
    // cost in the pack's cost unit: [low, middle, high]
    function cost(ids) { const u = union(ids), c = [0, 0, 0], W = a.walk?.crKm || [0, 0, 0], S = a.shuttle?.crStation || [0, 0, 0];
      for (const [x, y] of u.walk) for (let k = 0; k < 3; k++) c[k] += (y - x) * W[k];
      for (const n of u.links) { const l = links.get(n); if (l) for (let k = 0; k < 3; k++) c[k] += l.cost[k]; }
      for (let k = 0; k < 3; k++) c[k] += u.shuttle.size * S[k]; return c; }
    // cells near a walkway piece: how far from the line, and where along it
    const lat0 = L.path[0][0], kx = 111.32 * Math.cos(lat0 * rad), ky = 110.574, XY = (la, lo) => [(lo - L.path[0][1]) * kx, (la - lat0) * ky];
    const pts = L.path.map(q => XY(q[0], q[1])), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const scale = (L.stations[L.stations.length - 1].d || 1) / (cum[cum.length - 1] || 1);   // path km to the line's own km (station d)
    const near = new Map(); function walkCells(x, y) { const key = x + ':' + y; if (near.has(key)) return near.get(key); const out = [], lat = a.walk.lateralKm;
      for (let i = 0; i < cells.length; i++) { const p = XY(cLat[i], cLng[i]); let best = [Infinity, 0];
        for (let j = 1; j < pts.length; j++) { const s0 = cum[j - 1] * scale, s1 = cum[j] * scale; if (s1 < x || s0 > y) continue; const A0 = pts[j - 1], B0 = pts[j], dx = B0[0] - A0[0], dy = B0[1] - A0[1], LL = dx * dx + dy * dy,
          t = LL ? Math.max(0, Math.min(1, ((p[0] - A0[0]) * dx + (p[1] - A0[1]) * dy) / LL)) : 0, d = Math.hypot(p[0] - A0[0] - t * dx, p[1] - A0[1] - t * dy), sv = s0 + t * (s1 - s0);
          if (sv >= x - 1e-6 && sv <= y + 1e-6 && d < best[0]) best = [d, sv]; }
        if (best[0] <= lat) out.push([i, best[0], best[1]]); }
      near.set(key, out); return out; }
    const stHub = L.stations.map(st => ({ d: st.d, h: hubAt(st.name) })).filter(x => x.h >= 0);
    // per cell and station: the walk time with these measures (minutes, weighted) and the shuttle time at the job end
    const ovCache = new Map(); function overrides(ids) {
      const key = [...new Set(ids)].sort().join(','); if (ovCache.has(key)) return ovCache.get(key);
      const u = union(ids), A = PAR, walk = new Map(), shut = new Map(), flag = new Uint8Array(H.length), put = (m, k, v) => { const o = m.get(k); if (o === undefined || v < o) m.set(k, v); };
      for (const n of u.links) { const l = links.get(n); if (!l) continue; flag[l.h] = 1; const over = l.km * a.link.detour * a.link.weight;
        for (const [i, dEnd] of l.cells) put(walk, i * 100000 + l.h, (dEnd * A.detour * A.walkWeight + over) / A.walkKmh * 60); }
      for (const [x, y] of u.walk) { const hs = stHub.filter(s => s.d >= x - 1e-6 && s.d <= y + 1e-6); hs.forEach(s => flag[s.h] = 1);
        for (const [i, lat, sv] of walkCells(x, y)) for (const s of hs) { const along = Math.abs(sv - s.d); if (along <= a.walk.maxAlongKm) put(walk, i * 100000 + s.h, (lat * A.detour * A.walkWeight + along * a.walk.weight) / A.walkKmh * 60 + (a.walk.fixMin || 0)); } }
      const sh = a.shuttle, sHub = new Uint8Array(H.length); for (const n of u.shuttle) { const h = hubAt(n); if (h >= 0) { flag[h] = 1; sHub[h] = 1; } }
      if (u.shuttle.size) for (let i = 0; i < cells.length; i++) for (let q = NB.start[i]; q < NB.start[i + 1]; q++) { const h = NB.hub[q]; if (sHub[h] && NB.km[q] <= sh.reachKm) put(shut, i * 100000 + h, NB.km[q] * A.detour / sh.kmh * 60 + sh.fixMin); }
      const out = { walk, shut, flag }; ovCache.set(key, out); if (ovCache.size > 24) ovCache.delete(ovCache.keys().next().value); return out; }
    return { line: a.line, measures: a.measures || [], byId, hardF, links, union, cost, overrides, isMeasure: id => Object.prototype.hasOwnProperty.call(byId, id) };
  })();

  // ---------- access: how people and jobs of each zone reach the stations. It depends on the set of lines and on the world,
  // not on train loads or road feedback, so a scenario works it out once and uses it for all its runs.
  function access(lineIds, W, opt) {
    const A = PAR, on = new Set(lineIds), mpr = 60 / A.vot, kOf = opt.k || factor;
    const actP = P.filter(p => on.has(p.line)), actH = [...new Set(actP.map(p => p.hub))], hIdx = new Map(actH.map((h, n) => [h, n])), nH = actH.length;
    const act = new Int32Array(H.length).fill(-1); actH.forEach((h, n) => { act[h] = n; });
    const { start, hub, km } = NB;
    // --- land use in this world. Growth is placed by landUse(). Transit-oriented development moves a share of people and jobs next to stations.
    const lu = landUse(W.growth), popW = lu.popTot, jobW = lu.jobTot, nC = cells.length, todW = new Uint8Array(nC); let todPop = 0, todJob = 0;
    for (let i = 0; i < nC; i++) { let best = 9; for (let q = start[i]; q < start[i + 1]; q++) if (act[hub[q]] >= 0 && km[q] < best) best = km[q]; if (best <= 0.8) { todW[i] = 1; todPop += lu.p[cells[i]]; todJob += lu.j[cells[i]]; } }
    // moving homes and jobs to stations takes years: it applies in the long run only
    const grow = popW / popTot, inP = 1 + (W.longRun ? W.tod : 0), outP = todPop < popW ? (popW - inP * todPop) / (popW - todPop) : 1, outJ = todJob < jobW ? (jobW - inP * todJob) / (jobW - todJob) : 1;
    const zP = new Float64Array(Z), zJ = new Float64Array(Z), ks = Float64Array.from(actH, h => kOf(h)), cellP = new Float32Array(nCell), cellJ = new Float32Array(nCell);
    const accA = new Float64Array(Z * nH), accE = new Float64Array(Z * nH), hubPop = new Float64Array(nH), hubJobs = new Float64Array(nH);
    const feederV = A.feederKmh * W.feeder, fixA = A.feederFixA / W.feeder, fixE = A.feederFixE / W.feeder, walkMax = A.maxWalkKm * A.detour;
    const hardF = ACC ? ACC.hardF : ONES, ov = ACC && opt.access && opt.access.length ? ACC.overrides(opt.access) : null;   // ways to reach the stations (ACC, above)
    for (let i = 0; i < nC; i++) {
      const k = cells[i], z = cellZone[k], row = z * nH;
      const p = lu.p[k] * (todW[i] ? inP : Math.max(0, outP)), j = lu.j[k] * (todW[i] ? inP : Math.max(0, outJ)); zP[z] += p; zJ[z] += j; cellP[k] = p; cellJ[k] = j;
      for (let q = start[i]; q < start[i + 1]; q++) { const n = act[hub[q]]; if (n < 0) continue; const d0 = km[q], d = d0 * A.detour, hq = hub[q];
        let walk = d <= walkMax ? d / A.walkKmh * 60 * A.walkWeight * hardF[hq] : Infinity, shut = Infinity; const ride = d / feederV * 60 + d * A.feederCostKm * mpr;
        if (ov && ov.flag[hq]) { const k = i * 100000 + hq, w = ov.walk.get(k), b = ov.shut.get(k); if (w !== undefined && w < walk) walk = w; if (b !== undefined) shut = b; }
        if (p > 0) accA[row + n] += p * Math.exp(-A.mu * Math.min(walk, fixA + ride)) * ks[n];
        if (j > 0) accE[row + n] += j * Math.exp(-A.mu * Math.min(walk, fixE + ride, shut)) * ks[n];
        if (d0 <= 1.6) { const w = Math.exp(-((d0 / 0.8) ** 2)); hubPop[n] += p * w; hubJobs[n] += j * w; } }
    }
    // keep, per zone, every station that matters; drop only those with under 0.05% of the best station's weight
    const sparse = (acc, tot) => { const out = new Array(Z); for (let z = 0; z < Z; z++) { const e = [], row = z * nH, tz = tot[z] || 1; for (let n = 0; n < nH; n++) { const v = acc[row + n]; if (v > 0) e.push([n, v / tz]); }
      e.sort((x, y) => y[1] - x[1]); let m = e.length; if (m) { const cut = e[0][1] * 0.0005; m = 0; while (m < e.length && e[m][1] >= cut) m++; }
      const idx = new Int32Array(m), val = new Float64Array(m); for (let q = 0; q < m; q++) { idx[q] = e[q][0]; val[q] = e[q][1]; } out[z] = { idx, val }; } return out; };
    return { actP, actH, hIdx, nH, ks, hubPop, hubJobs, cellP, cellJ, zP, zJ, SA: sparse(accA, zP), SE: sparse(accE, zJ), grow };
  }

  // ---------- one run: a set of lines in a given world
  function run(lineIds, world = WORLD0, opt = {}) {
    const A = PAR, W = { ...WORLD0, ...world }, on = new Set(lineIds), mpr = 60 / A.vot;
    const sub = id => lineById[id].mode === 'sub', kmhOf = id => lineById[id].kmh || (sub(id) ? A.subKmh : A.metroKmh);
    // minutes between trains, all-day average: from the line, else the default of its kind; the world can run more or fewer trains
    const headway = id => sub(id) ? (opt.headway?.[id] ?? lineById[id].headway ?? A.subHeadway) / W.subFreq : (opt.headway?.[id] ?? lineById[id].headway ?? A.newHeadway) / W.freq;
    const X = opt.acc || access(lineIds, W, opt), { actP, actH, hIdx, nH, ks, hubPop, hubJobs, cellP, cellJ, zP, zJ, SA, SE, grow } = X;
    // --- road times in this world: growth slows roads, working from home and new road space speed them up
    const capGain = W.roadCap * (W.longRun ? 1 - A.inducedLong : 1);   // in the long run most new road space fills up again
    const loadF = grow * (1 - W.wfh * 0.6) / (1 + capGain), slow = Math.max(A.slowMin, Math.min(A.slowMax, Math.pow(loadF, A.loadPower)));
    const T = new Float32Array(Z * Z), sav = opt.saving, wk = W.roadworks === false ? null : workMinutes(W.year, W.longRun, on);
    for (let i = 0; i < Z * Z; i++) { let t = T0[i] * slow; if (wk) { const a = C1[i]; if (a !== 0xFFFF) { t += (a & 2047) / 20 * wk[a >> 11]; const b = C2[i]; if (b !== 0xFFFF) t += (b & 2047) / 20 * wk[b >> 11]; } if (t < 0.5) t = 0.5; } T[i] = sav ? Math.max(t * 0.5, t - sav[i]) : t; }
    // --- metro: shortest generalised-time paths between hubs (waits and transfers weighted)
    // Each step of a path carries: weighted minutes (what people feel), the track link (or -1 for a change of train), real minutes.
    const adj = new Map(actP.map(p => [p.i, []])), wait = id => waitMin(headway(id)) * A.waitWeight;
    const actLinks = links.filter(l => on.has(l.line));
    const cr = opt.crowd;   // extra weight of riding time on crowded track, for each direction
    for (const l of actLinks) { const m = l.km / kmhOf(l.line) * 60; adj.get(l.a).push([l.b, cr ? m * (1 + cr.ab[l.i]) : m, l.i, m]); adj.get(l.b).push([l.a, cr ? m * (1 + cr.ba[l.i]) : m, l.i, m]); }
    for (const h of actH) { const m = H[h].plats.filter(x => on.has(P[x].line));
      for (const x of m) for (const y of m) if (x !== y) { if (through(P[x].line, P[y].line)) { adj.get(x).push([y, 0.01, -1, 0]); continue; }
        const fix = changeMin(x, y);
        adj.get(x).push([y, fix + wait(P[y].line), -1, fix + waitMin(headway(P[y].line))]); } }
    const GT = new Float64Array(nH * nH).fill(Infinity), KM = new Float64Array(nH * nH), KMS = new Float64Array(nH * nH), MIN = new Float64Array(nH * nH), IVT = new Float64Array(nH * nH), prevAll = [];
    const dist = new Float64Array(P.length), dkm = new Float64Array(P.length), dks = new Float64Array(P.length), dmin = new Float64Array(P.length), div = new Float64Array(P.length), prev = new Int32Array(P.length), prevLink = new Int32Array(P.length);
    for (let s = 0; s < nH; s++) {
      dist.fill(Infinity); prev.fill(-1); prevLink.fill(-1); const heap = [];
      const push = (d, i) => { heap.push([d, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
      const popH = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let p = 0; for (;;) { let l = 2 * p + 1, r = l + 1, m = p; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === p) break; [heap[p], heap[m]] = [heap[m], heap[p]]; p = m; } } return top; };
      for (const x of H[actH[s]].plats) if (on.has(P[x].line)) { dist[x] = wait(P[x].line); dkm[x] = 0; dks[x] = 0; div[x] = 0; dmin[x] = waitMin(headway(P[x].line)); push(dist[x], x); }
      while (heap.length) { const [d, u] = popH(); if (d > dist[u]) continue;
        for (const [v, w, li, real] of adj.get(u)) { const nd = d + w; if (nd < dist[v]) { const km = li >= 0 ? links[li].km : 0; dist[v] = nd; dkm[v] = dkm[u] + km; dks[v] = dks[u] + (li >= 0 && sub(links[li].line) ? km : 0); div[v] = div[u] + (li >= 0 ? real : 0); dmin[v] = dmin[u] + real; prev[v] = u; prevLink[v] = li; push(nd, v); } } }
      const best = new Int32Array(nH).fill(-1);
      for (const p of actP) { const n = hIdx.get(p.hub); if (dist[p.i] < GT[s * nH + n]) { const i = s * nH + n; GT[i] = dist[p.i]; KM[i] = dkm[p.i]; KMS[i] = dks[p.i]; MIN[i] = dmin[p.i]; IVT[i] = div[p.i]; best[n] = p.i; } }
      prevAll.push({ prev: prev.slice(), prevLink: prevLink.slice(), best });
    }
    // fare of a rail trip: the metro part and the suburban part are paid apart (no common ticket)
    const fareAt = i => { const ks = KMS[i], km = KM[i] - ks; return (km > 0.05 ? fareOf(km) * fareIndex * W.fare : 0) + (ks > 0.05 ? (W.subDprFare ? subFareOf(ks) : fareOf(ks) * fareIndex * W.fare) : 0); };
    const Fst = new Float64Array(nH * nH);
    for (let s = 0; s < nH; s++) for (let t = 0; t < nH; t++) { const i = s * nH + t; if (s === t || !isFinite(GT[i])) continue; const km = KM[i];
      Fst[i] = Math.exp(-A.mu * (GT[i] + A.longRideWeight * Math.max(0, IVT[i] - A.longRideMin) + fareAt(i) * mpr)) * (1 - Math.exp(-((km / 1.2) ** 2))); }   // very short hops are walked
    // --- mode choice for every zone pair, then station-to-station flows
    const Q = new Float64Array(Z * nH);   // Q[z,t] = sum over s of a[z,s] F[s,t]
    for (let z = 0; z < Z; z++) { const { idx, val } = SA[z], row = z * nH; for (let q = 0; q < idx.length; q++) { const s = idx[q] * nH, a = val[q]; for (let t = 0; t < nH; t++) Q[row + t] += a * Fst[s + t]; } }
    // utilities of the three modes for every zone pair. Metro's is the logsum over station pairs.
    const Um = new Float32Array(Z * Z), Up = new Float32Array(Z * Z), Ub = new Float32Array(Z * Z), Ev = new Float32Array(Z * Z), ratio = A.phi / A.mu;
    const park = Float64Array.from(centreKm, d => d < A.parkingRadiusKm ? W.parking : 0);
    // buses: a bigger fleet runs more often (shorter waits; waiting counts more than riding, as for trains); bus lanes speed buses up and take road space from other vehicles;
    // the fare can change (0 = free for everyone)
    const busTF = A.busTimeFactor * (1 - A.busLaneGain * W.busLanes), busFix = A.busFixMin - A.busWaitMin + A.waitWeight * A.busWaitMin / Math.max(0.2, W.busFleet), laneLoss = 1 + A.busLaneCarLoss * W.busLanes;
    for (let z = 0; z < Z; z++) { const row = z * nH; for (let w = 0; w < Z; w++) { const i = z * Z + w, t = T[i], km = DK[i], d0 = Math.max(0, T0[i] - km), pen = A.congWeight * d0 + A.congDelta * (Math.max(0, t - km) - d0);
      Up[i] = Math.exp(-A.phi * (t * laneLoss + pen + A.privFixMin + (km * A.privCostKm * W.carCost + park[w]) * mpr) + A.ascPriv); Ub[i] = Math.exp(-A.phi * (t * busTF + pen + busFix + km * A.busCostKm * W.busFare * mpr * A.busMoneyWeight));
      if (z === w) continue; let E = 0; const { idx, val } = SE[w]; for (let q = 0; q < idx.length; q++) E += Q[row + idx[q]] * val[q];
      if (E > 0) { Ev[i] = E; Um[i] = Math.pow(E, ratio); } } }
    // trip distribution on the composite cost of all modes (the logsum), so a fast metro link also changes where people go
    let Dm = opt.D;
    if (!Dm) { const F = new Float32Array(Z * Z), e = beta / A.phi; for (let i = 0; i < Z * Z; i++) F[i] = Math.pow(Um[i] + Up[i] + Ub[i], e); Dm = distribute(zP, zJ, F, W); }
    const Gm = new Float32Array(Z * Z), Vp = new Float32Array(Z * Z), LS = new Float32Array(Z * Z), PM = new Float32Array(Z * Z), PB = new Float32Array(Z * Z); let tM = 0, tB = 0, tP = 0, pkmP = 0, pkmB = 0, tAll = 0, pkmAll = 0;
    for (let i = 0; i < Z * Z; i++) { const d = Dm[i]; if (!(d > 0)) continue; const km = DK[i], den = Um[i] + Up[i] + Ub[i], pm = Um[i] / den, pp = Up[i] / den;
      tAll += d; pkmAll += d * km; LS[i] = Math.log(den) / A.phi; PM[i] = pm; PB[i] = 1 - pm - pp; tM += d * pm; tP += d * pp; tB += d * (1 - pm - pp); pkmP += d * pp * km; pkmB += d * (1 - pm - pp) * km;
      if (pm > 0) Gm[i] = d * pm / Ev[i]; Vp[i] = d * pp; }
    const Hm = new Float64Array(Z * nH);  // Hm[z,t] = sum over w of Gm[z,w] e[w,t]
    for (let w = 0; w < Z; w++) { const { idx, val } = SE[w]; if (!idx.length) continue; for (let z = 0; z < Z; z++) { const g = Gm[z * Z + w]; if (g) { const row = z * nH; for (let q = 0; q < idx.length; q++) Hm[row + idx[q]] += g * val[q]; } } }
    const flow = new Float64Array(nH * nH);   // people who ride s -> t in the morning and t -> s back in the evening
    for (let z = 0; z < Z; z++) { const { idx, val } = SA[z], row = z * nH; for (let q = 0; q < idx.length; q++) { const s = idx[q] * nH, a = val[q]; for (let t = 0; t < nH; t++) { const f = Fst[s + t]; if (f) flow[s + t] += a * f * Hm[row + t]; } } }
    // --- corridor traffic: private vehicle trips whose road path uses the corridor
    const vehPer = A.vehicles.reduce((t, v) => t + v.share / v.occ, 0), cv = new Float64Array(C.length);   // vehicles for each private person-trip
    for (let i = 0; i < Z * Z; i++) { const v = Vp[i]; if (!v) continue; const a = C1[i]; if (a !== 0xFFFF) { cv[a >> 11] += v * (a & 2047); const b = C2[i]; if (b !== 0xFFFF) cv[b >> 11] += v * (b & 2047); } }
    for (let c = 0; c < C.length; c++) cv[c] *= 2 * vehPer / 20 / C[c].km;   // vehicle-km on the corridor / its length = average vehicles a day along it
    return { acc: X, on, W, actH, hIdx, nH, ks, hubPop, hubJobs, cellP, cellJ, GT, KM, KMS, MIN, IVT, fareAt, prevAll, actLinks, flow, Dm, LS, Ev, Fst, cv, zP, zJ, slow, headway, vehPer, sub, kmhOf, PM, PB, T,   // PM, PB: metro and bus share of each zone pair; T: road minutes
      totals: { all: tAll * 2, metro: tM * 2, bus: tB * 2, priv: tP * 2, pkmP: pkmP * 2, pkmB: pkmB * 2, meanKm: pkmAll / tAll } };
  }

  // electricity of one line, MWh a day: trains (grows with trains per hour) plus stations (fixed per km)
  function lineMwh(L, headway) { const A = PAR;
    if (L.mode === 'sub') return L.km * (2 * A.subServiceHours * 60 / headway) * A.subKwhPerTrainKm / 1000;
    return L.km * A.metroMwhPerKmDay * (A.tractionShare * A.refHeadway / headway + 1 - A.tractionShare); }
  // ---------- full scenario: run, road feedback, loads on every track link
  // ---------- put every station-to-station flow on its path: loads on each track link, boardings, changes of train
  function assign(R) {
    const { nH, KM, KMS, MIN, prevAll, flow } = R;
    const linkAB = new Float64Array(links.length), linkBA = new Float64Array(links.length), lineBoard = {}, board = new Float64Array(nH), prodN = new Float64Array(nH), attrN = new Float64Array(nH), xfer = new Float64Array(nH);
    let journeys = 0, pkm = 0, pmin = 0, fareRev = 0, subUsers = 0, subPkm = 0;
    for (let s = 0; s < nH; s++) { const { prev, prevLink, best } = prevAll[s];
      for (let t = 0; t < nH; t++) { const v = flow[s * nH + t]; if (!(v > 0) || best[t] < 0) continue;
        journeys += 2 * v; pkm += 2 * v * KM[s * nH + t]; pmin += 2 * v * MIN[s * nH + t]; fareRev += 2 * v * R.fareAt(s * nH + t); if (KMS[s * nH + t] > 0.05) { subUsers += 2 * v; subPkm += 2 * v * KMS[s * nH + t]; } board[s] += v; board[t] += v; prodN[s] += v; attrN[t] += v;
        let u = best[t], cur = P[u].line; lineBoard[cur] = (lineBoard[cur] || 0) + 2 * v;   // walk the path back from t to s
        while (prev[u] >= 0) { const li = prevLink[u], p = prev[u]; if (li >= 0) { if (links[li].a === p) linkAB[li] += v; else linkBA[li] += v; }
          if (P[p].line !== cur) { if (!through(P[p].line, cur)) xfer[R.hIdx.get(P[p].hub)] += 2 * v; cur = P[p].line; lineBoard[cur] = (lineBoard[cur] || 0) + 2 * v; } u = p; } } }
    return { linkAB, linkBA, lineBoard, board, prodN, attrN, xfer, journeys, pkm, pmin, fareRev, subUsers, subPkm };
  }
  // what a line can carry past one point in the peak hour, one way. Peak trains run closer together than the all-day average.
  const capOf = (R, id) => (lineById[id].trainCap || (R.sub(id) ? PAR.subTrainCapacity : PAR.trainCapacity)) * 60 / Math.max(2.5, R.headway(id) * PAR.peakHeadwayFactor);
  // peak-hour load of each track link, in each direction, as a share of that capacity
  function loadFactors(R, as) { const A = PAR, ab = new Float64Array(links.length), ba = new Float64Array(links.length), cap = {};
    for (const l of R.actLinks) { const c = cap[l.line] ??= capOf(R, l.line), x = as.linkAB[l.i], y = as.linkBA[l.i]; ab[l.i] = A.peakHourShare * 2 * (A.peakDirShare * x + (1 - A.peakDirShare) * y) / c; ba[l.i] = A.peakHourShare * 2 * (A.peakDirShare * y + (1 - A.peakDirShare) * x) / c; }
    return { ab, ba }; }
  const crowdMult = l => l <= PAR.crowdFree ? 0 : l <= 1 ? PAR.crowdQuad * (l - PAR.crowdFree) ** 2 : PAR.crowdQuad * (1 - PAR.crowdFree) ** 2 + PAR.crowdOver * (l - 1);
  const crowdPen = est => ({ ab: Float64Array.from(est.ab, l => PAR.crowdShare * crowdMult(l)), ba: Float64Array.from(est.ba, l => PAR.crowdShare * crowdMult(l)) });
  const crowdOf = R => crowdPen(loadFactors(R, assign(R)));

  // ---------- full scenario: run, crowding in the trains, road feedback, loads on every track link
  function scenario(ids, world = WORLD0, ref = null, opt = {}) {
    // a plan can hold measures that help people reach the stations (ACC) next to its lines
    const lineIds = ids.filter(id => lineById[id]), meas = ACC ? [...new Set(ids.filter(ACC.isMeasure))].sort() : [];
    if (meas.length) opt = { ...opt, access: meas };
    const A = PAR, W = { ...WORLD0, ...world }, feedback = !!ref && !opt.noFeedback;
    // Trip distribution is re-run for the new network (standard four-step practice): a fast line also changes where people go.
    // The long-run switch adds two slower effects: freed road space partly refills, and homes and jobs can move next to stations.
    // Crowding: a full train puts riders off, so loads and riders are solved together. Start from the loads of the network without the new lines.
    let est = ref?.crowd ? { ab: ref.crowd.ab.slice(), ba: ref.crowd.ba.slice() } : null, runs = 1;
    let R = run(lineIds, W, { ...opt, crowd: est ? crowdPen(est) : null }), as = assign(R), got = loadFactors(R, as), corr = null, sav = null; const first = R.totals, D0 = R.Dm;   // first: before roads respond
    const relief = r => C.map((c, i) => { const base = ref.R.cv[i]; let rel = base > 0 ? Math.max(0, 1 - r.cv[i] / base) : 0; if (W.longRun) rel *= 1 - A.inducedLong; rel = Math.min(0.5, rel);
      const x = Math.pow((c.ff / c.v0 - 1) / A.bprA, 1 / A.bprB), speed = c.ff / (1 + A.bprA * Math.pow(x * (1 - rel), A.bprB));
      return { id: c.id, name: c.name, vol: c.vol, rel, speed0: c.v0, speed, modelVeh: base }; });
    if (feedback) {   // fewer vehicles -> faster corridors -> some people go back to the road (Downs 1962, "triple convergence")
      corr = relief(R); const per = corr.map(c => 60 / c.speed0 - 60 / c.speed); sav = new Float32Array(Z * Z);   // minutes saved per km on each corridor
      for (let i = 0; i < Z * Z; i++) { const a = C1[i]; if (a === 0xFFFF) continue; let s = (a & 2047) / 20 * per[a >> 11]; const b = C2[i]; if (b !== 0xFFFF) s += (b & 2047) / 20 * per[b >> 11]; sav[i] = 0.5 * s * R.slow; }   // half step: riders who return slow the road again (method of successive averages)
    }
    for (let it = 0; it < A.crowdIters; it++) {
      let gap = 0; for (const l of R.actLinks) for (const d of ['ab', 'ba']) { const e = est ? est[d][l.i] : 0, g = got[d][l.i]; if (Math.max(e, g) > A.crowdFree) gap = Math.max(gap, Math.abs(g - e)); }
      if (gap < A.crowdTol && !(feedback && it === 0)) break;
      // first step: take the loads as they came out; later steps: go halfway (method of successive averages)
      est = it === 0 || !est ? { ab: got.ab.slice(), ba: got.ba.slice() } : { ab: est.ab.map((v, i) => (v + got.ab[i]) / 2), ba: est.ba.map((v, i) => (v + got.ba[i]) / 2) };
      R = run(lineIds, W, { ...opt, acc: R.acc, crowd: crowdPen(est), ...(feedback ? { saving: sav, D: D0 } : {}) }); as = assign(R); got = loadFactors(R, as); runs++; if (feedback) corr = relief(R);
    }
    const { nH, actH } = R, { linkAB, linkBA, lineBoard, board, prodN, attrN, xfer, journeys, pkm, pmin, fareRev, subUsers, subPkm } = as;
    const obs = D.ridership?.stations || {};
    const hubs = actH.map((h, n) => ({ h, name: H[h].name, lat: H[h].lat, lng: H[h].lng, board: board[n], prod: prodN[n], attr: attrN[n], xfer: xfer[n], pop: R.hubPop[n], jobs: R.hubJobs[n], k: R.ks[n],
      obs: H[h].obsName && H[h].plats.some(x => R.on.has(P[x].line) && counted.has(P[x].line)) ? obs[H[h].obsName] || null : null,
      lines: H[h].plats.map(x => P[x].line).filter(l => R.on.has(l)), approx: H[h].plats.every(x => P[x].approx) }));
    const linkFlow = Float64Array.from(linkAB, (v, i) => 2 * (v + linkBA[i]));   // journeys a day, both directions
    const linkPeak = Float64Array.from(linkAB, (v, i) => A.peakHourShare * 2 * (A.peakDirShare * Math.max(v, linkBA[i]) + (1 - A.peakDirShare) * Math.min(v, linkBA[i]))), lineStats = {};
    for (const id of lineIds) { const L = lineById[id]; let mx = 0; for (const l of links) if (l.line === id) mx = Math.max(mx, linkPeak[l.i]);
      const cap = capOf(R, id);
      lineStats[id] = { id, board: lineBoard[id] || 0, km: L.km, phpdt: mx, cap, load: mx / cap, headway: R.headway(id), kmh: R.kmhOf(id), sub: R.sub(id), mwh: lineMwh(L, R.headway(id)) }; }
    return { enabled: [...lineIds, ...meas], access: meas, world: W, R, hubs, linkFlow, linkPeak, lineStats, journeys, pkm, fareRev, subUsers, subPkm, crowd: est || got, runs, mwh: Object.values(lineStats).reduce((a, l) => a + l.mwh, 0), avgKm: pkm / journeys, avgMin: pmin / journeys, corridors: corr, totals: R.totals, first,
      km: lineIds.reduce((s, id) => s + lineById[id].km, 0), share: { metro: R.totals.metro / R.totals.all, bus: R.totals.bus / R.totals.all, priv: R.totals.priv / R.totals.all } };
  }

  // ---------- what the chosen lines change, against the same world without them
  function impact(sc, ref) {
    const A = PAR, W = sc.world, dJ = sc.journeys - ref.journeys, dPriv = ref.totals.priv - sc.totals.priv, dBus = ref.totals.bus - sc.totals.bus;
    const keep = W.longRun ? 1 - A.inducedLong : 1, rawP = ref.totals.pkmP - sc.totals.pkmP, dPkmP = rawP > 0 ? rawP * keep : rawP, dPkmB = ref.totals.pkmB - sc.totals.pkmB;
    const vkm = {}; let vkmTotal = 0; for (const v of A.vehicles) { vkm[v.key] = dPkmP * v.share / v.occ; vkmTotal += vkm[v.key]; }   // vehicle-km a day taken off the road, by kind of vehicle
    const sum = f => A.vehicles.reduce((t, v) => t + vkm[v.key] * v[f], 0);
    const corridors = (sc.corridors || C.map(c => ({ id: c.id, name: c.name, vol: c.vol, rel: 0, speed0: c.v0, speed: c.v0, modelVeh: ref.R.cv[C.indexOf(c)] }))).map(c => ({ ...c, removed: c.rel * c.vol }));
    let fuelCo2 = 0; corridors.forEach((c, i) => { fuelCo2 += (c.vol - c.removed) * C[i].km * A.corridorGPerVkm * A.fuelSpeedElasticity * (c.speed / c.speed0 - 1) / 1e6; });
    const newKm = sc.km - ref.km, metroCo2 = (sc.mwh - ref.mwh) * W.grid, roadCo2 = sum('co2') / 1e6, busCo2 = W.cutBuses ? dPkmB * A.busCo2Pkm / 1e6 : 0;
    const added = sc.enabled.filter(id => lineById[id] && !ref.enabled.includes(id)), accCost = ACC ? ACC.cost(sc.access || [])[1] - ACC.cost(ref.access || [])[1] : 0;   // measures: the cost of their parts, each part once
    const cost = added.reduce((s, id) => s + (lineById[id].cost || 0), 0) + accCost;
    const costOfficial = added.reduce((s, id) => s + (lineById[id].costOfficial ?? lineById[id].cost ?? 0), 0) + accCost;   // missions and old plans count the official cost
    const costLikely = added.reduce((s, id) => s + (lineById[id].costLikely ?? lineById[id].cost ?? 0), 0) + accCost;
    // time saved by all travellers, in generalised minutes: the change in the logsum ("consumer surplus"), by the rule of a half
    // (Williams 1977; de Jong et al. 2007). Each round trip is two journeys.
    let gain = 0; if (sc !== ref) { const a = sc.R, b = ref.R; for (let i = 0; i < Z * Z; i++) { const d = a.Dm[i] + b.Dm[i]; if (d > 0) gain += d * (a.LS[i] - b.LS[i]); } }
    const hoursSaved = gain / 60;
    return { dJ, dPriv, dBus, fromBus: (() => { const b = ref.totals.bus - sc.first.bus, p = ref.totals.priv - sc.first.priv; return b + p > 0 ? Math.max(0, Math.min(1, b / (b + p))) : 0; })(), vehTrips: dPriv * sc.R.vehPer * (dPriv > 0 ? keep : 1), vkmTotal, corridors, roadCo2, fuelCo2, busCo2, metroCo2,
      netCo2: metroCo2 - roadCo2 - fuelCo2 - busCo2, hoursSaved, pmKg: sum('pm') / 1000, noxKg: sum('nox') / 1000, cost, costOfficial, costLikely, newKm, costPerRider: dJ > 0 && cost > 0 ? cost * costUnit / dJ : null, costPerRiderOfficial: dJ > 0 && costOfficial > 0 ? costOfficial * costUnit / dJ : null, ridersPerKm: newKm > 0 ? dJ / newKm : 0, dFare: sc.fareRev - ref.fareRev };
  }

  return { access: ACC, works: WORKS, workState, city, PAR, changeMin, WORLD0, fareOf, subFareOf, fareIndex, costUnit, setCostBasis, costBasis: () => costBasis, costRisk: RISK, counted, centre: [cLat0, cLng0], cellKm2, lines, lineById, P, H, links, C, Z, zLat, zLng, DK, T0, centreKm, zRural, pop: pop0, jobs: jobs0, popTot, jobTot, landUse, grid: G, cellLat, cellLng, cellZone, run, crowdOf, distribute, scenario, impact, factor, setCal, kFit,
    setBeta: b => { beta = b; }, getBeta: () => beta };
}
