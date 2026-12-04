// Rough Pune pack: cities/pune/.   Run:  node scripts/make-pune-city.mjs <Pune-Metro-GTFS/gtfs folder>
// REAL: lines, stations, track shapes, train gaps, fares (github.com/TracksideTransport/Pune-Metro-GTFS, ODbL).
// PLACEHOLDER: people, jobs and road times are invented from distances. No ridership counts. Do not quote any result.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const G = process.argv[2]; if (!G) throw new Error('name the GTFS folder');
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'cities', 'pune');
const csv = f => { const rows = fs.readFileSync(path.join(G, f + '.txt'), 'utf8').trim().split(/\r?\n/).map(l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')));
  const h = rows.shift(); return rows.map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? '']))); };
const KY = 110.574, KX = 111.32 * Math.cos(18.53 * Math.PI / 180), km = (la, lo, lb, lob) => Math.hypot((la - lb) * KY, (lo - lob) * KX);

// ---- lines, from the longest trip of direction 0 of each route
const stops = Object.fromEntries(csv('stops').map(s => [s.stop_id, s])), trips = csv('trips'), times = new Map(), shapes = new Map();
for (const t of csv('stop_times')) (times.get(t.trip_id) || times.set(t.trip_id, []).get(t.trip_id)).push(t);
for (const p of csv('shapes')) (shapes.get(p.shape_id) || shapes.set(p.shape_id, []).get(p.shape_id)).push(p);
const secs = s => s.split(':').reduce((a, v) => a * 60 + +v, 0);
const lines = csv('routes').map(r => {
  const ts = trips.filter(t => t.route_id === r.route_id && t.direction_id === '0');
  const trip = ts.reduce((a, b) => times.get(b.trip_id).length > times.get(a.trip_id).length ? b : a);
  const st = times.get(trip.trip_id).sort((a, b) => a.stop_sequence - b.stop_sequence);
  const shp = shapes.get(trip.shape_id).sort((a, b) => a.shape_pt_sequence - b.shape_pt_sequence);
  const stations = st.map(x => { const s = stops[x.stop_id], n = s.parent_station ? stops[s.parent_station] : s; return { name: n.stop_name, lat: +(+s.stop_lat).toFixed(5), lng: +(+s.stop_lon).toFixed(5), d: +(+x.shape_dist_traveled / 1000).toFixed(3) }; });
  const starts = ts.map(t => secs(times.get(t.trip_id)[0].departure_time)).sort((a, b) => a - b);
  const len = +shp.at(-1).shape_dist_traveled / 1000, run = secs(st.at(-1).arrival_time) - secs(st[0].departure_time);
  return { id: r.route_id.toLowerCase(), name: r.route_long_name ? `${r.route_short_name} (${r.route_long_name})` : r.route_short_name, color: '#' + r.route_color, cat: 'open',
    km: +len.toFixed(1), stations, path: shp.map(p => [+(+p.shape_pt_lat).toFixed(5), +(+p.shape_pt_lon).toFixed(5)]),
    headway: +((starts.at(-1) - starts[0]) / (starts.length - 1) / 60).toFixed(1), kmh: +(len / (run / 3600)).toFixed(1),
    status: 'Open', route: r.route_long_name, origin: 'official', sources: ['https://github.com/TracksideTransport/Pune-Metro-GTFS'] };
});

// ---- PLACEHOLDER people and jobs: a centre, plus more near the stations
const all = lines.flatMap(l => l.stations), DY = 0.005, DX = 0.005;
const north = Math.max(...all.map(s => s.lat)) + 0.06, south = Math.min(...all.map(s => s.lat)) - 0.08, west = Math.min(...all.map(s => s.lng)) - 0.07, east = Math.max(...all.map(s => s.lng)) + 0.07;
const rows = Math.ceil((north - south) / DY), cols = Math.ceil((east - west) / DX), C = [18.5196, 73.8553], PCMC = [18.628, 73.803];
const raw = [], jr = [];
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const la = north - (r + 0.5) * DY, lo = west + (c + 0.5) * DX, d = km(la, lo, ...C), near = Math.min(...all.map(s => km(la, lo, s.lat, s.lng)));
  raw.push(d > 22 ? 0 : Math.exp(-d / 7) + 0.5 * Math.exp(-km(la, lo, ...PCMC) / 4) + 0.35 * Math.exp(-near / 1.5));
  jr.push(d > 22 ? 0 : Math.exp(-d / 3.5) + 0.4 * Math.exp(-km(la, lo, ...PCMC) / 3) + 0.6 * Math.exp(-km(la, lo, 18.591, 73.739) / 2.5) + 0.04 * raw.at(-1)); }
const scale = (a, total) => { const s = a.reduce((x, y) => x + y, 0); return a.map(v => Math.round(v * total / s)); };
const cells = scale(raw, 7e6), jobs = scale(jr, 3e6);   // ponytail: assumed totals, replace with a real population grid
const g = cells.slice();

const ZS = 4, zones = [], cellZone = new Array(rows * cols).fill(-1);
for (let i = 0; i < rows; i += ZS) for (let j = 0; j < cols; j += ZS) { let p = 0, q = 0, sl = 0, so = 0; const ids = [];
  for (let r = i; r < Math.min(rows, i + ZS); r++) for (let c = j; c < Math.min(cols, j + ZS); c++) { const x = r * cols + c, w = cells[x] + jobs[x]; ids.push(x); p += cells[x]; q += jobs[x]; sl += (north - (r + 0.5) * DY) * w; so += (west + (c + 0.5) * DX) * w; }
  if (p < 800 && q < 500) continue;
  ids.forEach(x => cellZone[x] = zones.length); zones.push([+(sl / (p + q)).toFixed(5), +(so / (p + q)).toFixed(5), p, q]); }
const Z = zones.length, buf = new ArrayBuffer(8 + 8 * Z * Z), dv = new DataView(buf); [...'MLSK'].forEach((ch, i) => dv.setUint8(i, ch.charCodeAt(0))); dv.setUint32(4, Z, true);
const T = new Uint16Array(buf, 8, Z * Z), K = new Uint16Array(buf, 8 + 2 * Z * Z, Z * Z); new Uint16Array(buf, 8 + 4 * Z * Z, 2 * Z * Z).fill(0xFFFF);
for (let a = 0; a < Z; a++) for (let b = 0; b < Z; b++) { const d = 1.3 * km(zones[a][0], zones[a][1], zones[b][0], zones[b][1]); T[a * Z + b] = Math.min(65535, Math.round(d / 20 * 60 * 20)); K[a * Z + b] = Math.round(d * 50); }

const data = { built: new Date().toISOString().slice(0, 10), lines, corridors: [],
  pop: { north, west, dy: DY, dx: DX, rows, cols, cells, g, proj: Object.fromEntries(['low', 'central', 'high'].map((k, i) => [k, [[2026, 0], [2036, 0.1 + 0.08 * i], [2046, 0.2 + 0.15 * i]]])), base: { year: 2026, city: cells.reduce((a, b) => a + b, 0) } },
  zones: { n: Z, zones, cellZone, jobs } };
const demo = JSON.parse(fs.readFileSync(path.join(OUT, '..', 'demo', 'city.json'), 'utf8'));
const city = { format: 1, id: 'pune', name: 'Pune', test: true,
  brand: { title: 'Pune Metro (rough draft)', tagline: 'Real lines, placeholder people and jobs', pageTitle: 'Pune Metro simulator: rough draft', description: 'A rough draft. People, jobs and ridership results are not real.', logo: ['#7B2D8E', '#00AEEF', '#F91C91', '#f2a03d'], railName: 'metro', subName: 'local train', subTrain: 'local train', disclaimer: 'Draft. Lines and fares are real; people, jobs and road times are placeholders. Quote no number.', attribution: 'Lines: Pune-Metro-GTFS (ODbL)' },
  map: { center: [73.84, 18.545], zoom: 11.2, minZoom: 9, maxZoom: 16 }, centre: C,
  units: { numbers: 'indian', currency: '₹', costUnit: 'cr', costUnitValue: 1e7 }, baseYear: 2026,
  par: { ...demo.par, tripRate: 0.9, targetTripKm: 9, metroKmh: 32, trainCapacity: 975, vot: 150, busCo2Pkm: 25, gridCo2: 0.7,
    vehicles: [{ key: 'scooter', label: 'two-wheeler', share: 0.7, occ: 1.2, co2: 40, pm: 0.02, nox: 0.2 }, { key: 'car', label: 'car', share: 0.3, occ: 1.4, co2: 160, pm: 0.02, nox: 0.3 }] },
  fares: { metro: { slabs: [[2, 12], [4, 25], [8, 37], [12, 43], [18, 49], [null, 62]], index: 1, label: '₹10 to ₹62' } },
  calibration: { lines: ['purple', 'aqua'], privateShare: 0.8, periodLabel: '1 to 3 Dec 2026, line totals only', tripSource: 'assumed' }, groups: [], presets: [['Today', []]], budget: { options: [[0, 'No limit']], start: 0 },
  rating: demo.rating, grade: demo.grade, missions: [], traffic: demo.traffic, world: { parking: { max: 100, step: 5 } }, areas: demo.areas,
  about: { real: [['Lines, stations, train gaps and fares.', 'Pune-Metro-GTFS, ODbL.']], estimated: [['People, jobs and road times.', 'Placeholders made from distances in scripts/make-pune-city.mjs.']], limits: ['No number from this draft is a fact about Pune.'], sources: [['Lines and fares', 'Pune-Metro-GTFS', 'https://github.com/TracksideTransport/Pune-Metro-GTFS']] } };
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(data)); fs.writeFileSync(path.join(OUT, 'city.json'), JSON.stringify(city, null, 1)); fs.writeFileSync(path.join(OUT, 'skim.bin'), Buffer.from(buf));
console.log(`wrote ${OUT}: ${Z} zones; ` + lines.map(l => `${l.id} ${l.stations.length} stations ${l.km} km every ${l.headway} min`).join('; '));
