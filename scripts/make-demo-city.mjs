// Makes a small made-up city pack: cities/demo/.   Run:  node scripts/make-demo-city.mjs
// It is a template for a new city and a test that the engine holds no facts of one city.
// Every number in it is invented. It differs from Bengaluru on purpose: other currency and number style,
// other vehicle kinds, no station-to-station counts, a loop line, a rail line of the second kind ("sub").
// The pack format is described in docs/CITY-PACK.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'cities', 'demo');
const LAT0 = 20.0, LNG0 = 78.0, DY = 0.005, DX = 0.005, ROWS = 60, COLS = 60, KY = 110.574, KX = 111.32 * Math.cos(LAT0 * Math.PI / 180);
const NORTH = LAT0 + ROWS / 2 * DY, WEST = LNG0 - COLS / 2 * DX, cellKm2 = DY * KY * DX * KX;
const km = (la, lo, lb, lob) => Math.hypot((la - lb) * KY, (lo - lob) * KX), rnd = n => { let x = Math.imul(n + 11, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return (x >>> 8) / 16777216; };
const cellLat = r => NORTH - (r + 0.5) * DY, cellLng = c => WEST + (c + 0.5) * DX;

// ---- people and jobs: dense centre, thinner edge, a second work area in the east
const cells = [], jobs = [], g = []; const HUB2 = [LAT0 + 0.01, LNG0 + 0.075];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const la = cellLat(r), lo = cellLng(c), d = km(la, lo, LAT0, LNG0), axis = Math.min(Math.abs(la - LAT0) * KY, Math.abs(lo - LNG0) * KX);
  const dens = (16000 * Math.exp(-d / 4.5) + 2500 * Math.exp(-axis / 1.2) * Math.exp(-d / 12)) * (0.8 + 0.4 * rnd(r * COLS + c));
  const p = d < 16.5 ? dens * cellKm2 : 0, j = (26000 * Math.exp(-d / 2.2) + 9000 * Math.exp(-km(la, lo, ...HUB2) / 1.5)) * cellKm2 + 0.18 * p;
  cells.push(Math.round(p)); jobs.push(Math.round(j)); g.push(Math.round(p * Math.min(1, d / 9) * 100)); }
const popTot = cells.reduce((a, b) => a + b, 0);

// ---- zones: blocks of 5 x 5 cells
const ZS = 5, zones = [], cellZone = new Array(ROWS * COLS).fill(-1);
for (let i = 0; i < ROWS / ZS; i++) for (let j = 0; j < COLS / ZS; j++) { let p = 0, q = 0, sl = 0, so = 0;
  for (let r = i * ZS; r < (i + 1) * ZS; r++) for (let c = j * ZS; c < (j + 1) * ZS; c++) { const w = cells[r * COLS + c] + jobs[r * COLS + c]; p += cells[r * COLS + c]; q += jobs[r * COLS + c]; sl += cellLat(r) * w; so += cellLng(c) * w; }
  if (p < 800 && q < 500) continue;
  for (let r = i * ZS; r < (i + 1) * ZS; r++) for (let c = j * ZS; c < (j + 1) * ZS; c++) cellZone[r * COLS + c] = zones.length;
  zones.push([+(sl / (p + q)).toFixed(5), +(so / (p + q)).toFixed(5), p, q]); }
const Z = zones.length;

// ---- two main roads through the centre (east-west and north-south), with counts
const road = (id, name, a, b, vol) => ({ id, name, volIn: vol, volOut: vol, q: 'D', note: 'Made-up count.', km: +km(...a, ...b).toFixed(1), path: [a, [LAT0, LNG0], b] });
const corridors = [road('main_ew', 'East-West Avenue', [LAT0, LNG0 - 0.12], [LAT0, LNG0 + 0.12], 120000), road('main_ns', 'North-South Avenue', [LAT0 + 0.11, LNG0], [LAT0 - 0.11, LNG0], 90000)];

// ---- road times between zones: 1.3 x straight distance, slow in the centre. Trips along an avenue are counted on it.
const buf = new ArrayBuffer(8 + 8 * Z * Z), dv = new DataView(buf); 'MLSK'.split('').forEach((ch, i) => dv.setUint8(i, ch.charCodeAt(0))); dv.setUint32(4, Z, true);
const T = new Uint16Array(buf, 8, Z * Z), K = new Uint16Array(buf, 8 + 2 * Z * Z, Z * Z), C1 = new Uint16Array(buf, 8 + 4 * Z * Z, Z * Z), C2 = new Uint16Array(buf, 8 + 6 * Z * Z, Z * Z);
for (let a = 0; a < Z; a++) for (let b = 0; b < Z; b++) { const [la, lo] = zones[a], [lb, lob] = zones[b], d = 1.3 * km(la, lo, lb, lob), mid = km((la + lb) / 2, (lo + lob) / 2, LAT0, LNG0), v = 19 + Math.min(16, mid * 1.3);
  T[a * Z + b] = Math.min(65535, Math.round(d / v * 60 * 20)); K[a * Z + b] = Math.round(d * 50); C1[a * Z + b] = 0xFFFF; C2[a * Z + b] = 0xFFFF;
  const onEw = Math.abs(la - LAT0) * KY < 1.6 && Math.abs(lb - LAT0) * KY < 1.6, onNs = Math.abs(lo - LNG0) * KX < 1.6 && Math.abs(lob - LNG0) * KX < 1.6;
  if (a !== b && (onEw || onNs)) C1[a * Z + b] = ((onEw ? 0 : 1) << 11) | Math.min(2047, Math.round((onEw ? Math.abs(lo - lob) * KX : Math.abs(la - lb) * KY) * 20)); }

// ---- lines
const line = (id, name, color, cat, pts, names, extra = {}) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + km(...pts[i - 1], ...pts[i]));
  const len = cum[cum.length - 1], n = names.length, at = d => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const t = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
  const stations = names.map((nm, k) => { const d = len * k / (n - 1), [la, lo] = at(d); return { name: nm, lat: +la.toFixed(5), lng: +lo.toFixed(5), d: +d.toFixed(3) }; });
  return { id, name, color, cat, km: +len.toFixed(1), kmShape: +len.toFixed(2), stations, path: pts.map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]), sources: ['https://example.org/demo-city'], ...extra }; };
const names = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix} ${i + 1}`);
const ring = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * 2 * Math.PI; ring.push([LAT0 + 0.045 * Math.cos(a), LNG0 + 0.048 * Math.sin(a)]); }
const lines = [
  line('red', 'Red Line', '#e0483e', 'open', [[LAT0, LNG0 - 0.085], [LAT0, LNG0 + 0.085]], ['West End', ...names('Red', 5), 'Central', ...names('East', 5), 'East Gate'], { headway: 6, counted: true, status: 'Open', route: 'West End to East Gate', origin: 'open' }),
  line('teal', 'Teal Line', '#18a999', 'open', [[LAT0 + 0.07, LNG0], [LAT0 - 0.07, LNG0]], ['North Park', ...names('North', 4), 'Central', ...names('South', 4), 'South Quay'], { headway: 8, counted: true, status: 'Open', route: 'North Park to South Quay', origin: 'open' }),
  line('ring', 'Ring Line', '#f2a03d', 'plan', ring, [...names('Ring', 16), 'Ring 1'], { loop: true, cost: 2400, status: 'Approved', target: '2031', route: 'A loop 5 km from the centre', origin: 'official', forText: 'Links both lines without a trip through Central.', againstText: 'Costly for its length.' }),
  line('redx', 'Red Line east extension', '#e0483e', 'plan', [[LAT0, LNG0 + 0.085], [LAT0 + 0.012, LNG0 + 0.13]], ['East Gate', ...names('Far East', 3), 'Lakeside'], { through: 'red', cost: 700, status: 'Under study', target: 'Not set', route: 'East Gate to Lakeside', origin: 'gov' }),
  line('express', 'Airport Express', '#7d6bd9', 'ask', [[LAT0, LNG0], [LAT0 + 0.04, LNG0 + 0.06], [LAT0 + 0.075, LNG0 + 0.13]], ['Central', 'Tech Park', 'Hill Road', 'Airport'], { mode: 'sub', kmh: 55, headway: 20, trainCap: 900, cost: 900, status: 'Asked for by citizens', target: 'Not set', route: 'Central to the Airport', origin: 'citizen' }),
];

// ---- made-up counts for the two open lines: busy at the centre, with a morning and an evening peak
const stations = {}, shape = [0, 0, 0, 0, 0, 1, 3, 8, 11, 9, 5, 4, 4, 4, 4, 5, 6, 9, 11, 8, 5, 3, 2, 1], tot = shape.reduce((a, b) => a + b, 0);
for (const L of lines.filter(l => l.counted)) L.stations.forEach((s, i) => { if (stations[s.name]) return; const d = km(s.lat, s.lng, LAT0, LNG0), board = Math.round((1800 + 21000 * Math.exp(-d / 3.2)) * (0.85 + 0.3 * rnd(i * 31 + L.id.length))), home = Math.min(0.8, 0.25 + d / 12);
  const hb = shape.map((v, h) => Math.round(board * v / tot * (h < 12 ? 2 * home : 2 * (1 - home)))), he = shape.map((v, h) => Math.round(board * v / tot * (h < 12 ? 2 * (1 - home) : 2 * home)));
  stations[s.name] = { board, exit: board, boardWk: Math.round(board * 1.08), boardWe: Math.round(board * 0.8), hb, he }; });

const data = { built: new Date().toISOString().slice(0, 10), lines, corridors,
  pop: { north: NORTH, west: WEST, dy: DY, dx: DX, rows: ROWS, cols: COLS, cells, g, proj: { low: [[2026, 0], [2036, 0.08], [2046, 0.15]], central: [[2026, 0], [2036, 0.18], [2046, 0.35]], high: [[2026, 0], [2036, 0.3], [2046, 0.6]] }, base: { year: 2026, city: popTot } },
  zones: { n: Z, zones, cellZone, jobs }, ridership: { period: 'made-up month', stations } };
const city = { format: 1, id: 'demo', name: 'Demo City',
  test: true,   // a made-up city: it is not put on the public site
  brand: { title: 'Demo City Metro', tagline: 'Made-up data, to test the engine', pageTitle: 'Demo City: a made-up city for the metro simulator', description: 'A made-up city. All numbers are invented.', logo: ['#e0483e', '#18a999', '#f2a03d', '#7d6bd9'], railName: 'metro', subName: 'express rail', subTrain: 'express train', disclaimer: 'This city does not exist. All numbers are invented.', attribution: 'Made-up data' },
  map: { center: [LNG0, LAT0], zoom: 11.2, minZoom: 9, maxZoom: 16 }, centre: [LAT0, LNG0],
  units: { numbers: 'intl', currency: '$', costUnit: 'M', costUnitValue: 1e6 }, baseYear: 2026,
  par: { tripRate: 1.4, targetTripKm: 6.5, maxDensity: 30000, metroKmh: 36, trainCapacity: 1200, newHeadway: 7, feederCostKm: 0.25, privCostKm: 0.2, busCostKm: 0.08, vot: 9,
    freeFlowKmh: 45, peakKmh: 24, outerKmh: 38, outerFreeKmh: 70, subKmh: 50, subHeadway: 20, subTrainCapacity: 900, gridCo2: 0.4,
    vehicles: [{ key: 'car', label: 'car', share: 0.8, occ: 1.4, co2: 170, pm: 0.02, nox: 0.3 }, { key: 'moto', label: 'motorbike', share: 0.2, occ: 1.1, co2: 70, pm: 0.02, nox: 0.2 }], busCo2Pkm: 25,
    cityCo2TPerDay: 5000, cityPmKgPerDay: 900, cityNoxKgPerDay: 9000 },
  fares: { metro: { slabs: [[3, 1], [8, 1.5], [15, 2], [null, 2.5]], index: 1, label: '$1 to $2.50' }, sub: { stepKm: 5, steps: [2, 3, 4, 5, 6], label: '$2 to $6' } },
  calibration: { lines: ['red', 'teal'], tripKmRadius: 16, privateShare: 0.7, periodLabel: 'made-up month', tripSource: 'made-up target' },
  groups: [['plan', 'In the official plan'], ['ask', 'What citizens ask for']],
  presets: [['Today', []], ['Official plan', ['ring', 'redx']], ['Everything', '*']],
  budget: { options: [[2000, '$2,000 M'], [4000, '$4,000 M'], [0, 'No limit']], start: 4000 },
  rating: { strongRpk: 0.4, strongCost: 30000, weakRpk: 0.15, weakCost: 90000 }, grade: { densityShare: 0.45, valueCost: 40000 },
  missions: [{ t: 'Close the loop', d: 'Build the Ring Line.', need: { lines: ['ring'] }, unit: 'lines' }, { t: 'Calm the avenue', d: 'Take 3% of vehicles off East-West Avenue.', need: { 'relief:main_ew': { min: 0.03 } }, show: ['relief:main_ew'] }, { t: 'To the airport', d: 'Carry 10,000 journeys a day on express rail.', need: { suburban: { min: 10000 } }, show: ['suburban'] }],
  traffic: { mix: { scooter: 0.2, car: 0.72, bus: 0.08 }, busiest: 120000 }, world: { parking: { max: 10, step: 0.5 } },
  areas: { central: 'The centre', north: 'North', south: 'South', east: 'East', west: 'West', outside: 'Outside the city', 'not-here': 'I do not live here' },
  about: { real: [['Nothing.', 'This city is made up. It exists to test the engine and to show the form of a city pack.']], estimated: [['Everything.', 'People, jobs, roads, lines and counts come from scripts/make-demo-city.mjs.']], limits: ['Do not read any number of this city as a fact.'], sources: [['All data', 'scripts/make-demo-city.mjs', 'https://example.org/demo-city']] } };

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(data)); fs.writeFileSync(path.join(OUT, 'city.json'), JSON.stringify(city, null, 1)); fs.writeFileSync(path.join(OUT, 'skim.bin'), Buffer.from(buf));
console.log(`wrote ${OUT}: ${lines.length} lines, ${Z} zones, ${(popTot / 1e6).toFixed(2)} million people, ${Object.keys(stations).length} counted stations`);
