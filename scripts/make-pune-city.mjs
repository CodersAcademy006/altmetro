// Rough Pune pack: cities/pune/.   Run:  node scripts/make-pune-city.mjs <Pune-Metro-GTFS/gtfs folder>
// REAL: lines, stations, track shapes, train gaps, fares (github.com/TracksideTransport/Pune-Metro-GTFS, ODbL).
// REAL: people (Meta/CIESIN HRSL), roads and workplaces (OpenStreetMap). ASSUMED: job weights, road speeds. No station counts.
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

// Pink Line stations not open on 4 Dec 2026 (Wikipedia "Pink Line (Pune Metro)" station table, not checked with the operator).
const SHUT = ['Baner Gaon', 'Baner Pashan Link Road', 'Bhosalenagar - RBI', 'Shivajinagar'], pink = lines.find(l => l.id === 'pink');
const had = pink.stations.length; pink.stations = pink.stations.filter(s => !SHUT.includes(s.name));
if (had - pink.stations.length !== SHUT.length) throw new Error('Pink closed-station names do not match the feed');

// ---- people (HRSL), jobs surface and zones, from scripts/pune_zones.py (which also writes cities/pune/skim.bin)
const R = path.resolve(OUT, '..', '..', 'research', 'pune'), json = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const { north, west, dy: DY, dx: DX, rows, cols, cells } = json('popgrid.json'), { n: Z, zones, cellZone, jobs, osm_as_of } = json('zones.json'), g = cells.slice(), C = [18.5196, 73.8553];

// ---- extensions being built or approved: straight lines between OpenStreetMap stations.
// Costs in Rs crore from the project reports on punemetrorail.org/reports.aspx (research/pune/costs.md), rounded to 10 as the engine expects; price years differ.
const COST = { '1a': 910, '1b': 3650, '2a': 400, '2b': 3230 };
for (const [id, name, from, end, color, status] of [['1a', 'Purple: PCMC to Bhakti Shakti', 'purple', 0, '#7B2D8E', 'Being built'], ['1b', 'Purple: Swargate to Katraj', 'purple', -1, '#7B2D8E', 'Being built'], ['2a', 'Aqua: Vanaz to Chandani Chowk', 'aqua', 0, '#00AEEF', 'Being built'], ['2b', 'Aqua: Ramwadi to Vitthalwadi', 'aqua', -1, '#00AEEF', 'Approved']]) {
  const base = lines.find(l => l.id === from).stations.at(end), pts = [[base.name, base.lat, base.lng], ...json('extensions.json').lines[id]];
  let d = 0; const stations = pts.map(([n, lat, lng], i) => { if (i) d += km(pts[i - 1][1], pts[i - 1][2], lat, lng); return { name: n, lat, lng, d: +d.toFixed(3) }; });
  lines.push({ id: 'x' + id, name, color, cat: 'plan', km: +d.toFixed(1), stations, path: pts.map(p => [p[1], p[2]]), through: from, status, route: name, cost: COST[id], origin: 'official', note: 'Rough shape. Status from Wikipedia, not checked with Maha Metro. Cost from the project report; price years differ between lines.', sources: ['https://en.wikipedia.org/wiki/Pune_Metro', 'https://www.openstreetmap.org/copyright'] });
}

const data = { built: new Date().toISOString().slice(0, 10), lines, corridors: json('corridors_built.json'),
  pop: { north, west, dy: DY, dx: DX, rows, cols, cells, g, // central: CMP population of the study area (table 2-66), interpolated to 2026, 2036, 2046. low and high: 0.7 and 1.3 times it, assumed.
    proj: Object.fromEntries([['low', 0.7], ['central', 1], ['high', 1.3]].map(([k, m]) => [k, [[2026, 0], [2036, +(0.278 * m).toFixed(3)], [2046, +(0.567 * m).toFixed(3)]]])), base: { year: 2026, city: cells.reduce((a, b) => a + b, 0) } },
  zones: { n: Z, zones, cellZone, jobs } };
const demo = JSON.parse(fs.readFileSync(path.join(OUT, '..', 'demo', 'city.json'), 'utf8'));
const city = { format: 1, id: 'pune', name: 'Pune', test: true,
  // hides ratings, cost per new rider and train advice, and is shown beside line and station figures
  unvalidated: 'Not validated: only the Purple + Aqua total is fitted to counts. Figures by line, station and hour are simulated.',
  brand: { title: 'Pune Metro (rough draft)', tagline: 'Draft: no station counts yet', pageTitle: 'Pune Metro simulator: rough draft', description: 'A draft. Ridership by station is model output, not counts.', logo: ['#7B2D8E', '#00AEEF', '#F91C91', '#f2a03d'], railName: 'metro', subName: 'local train', subTrain: 'local train', disclaimer: 'Draft. Job locations and road speeds by class are assumed and there are no station counts. Quote no number.', attribution: 'Lines: Pune-Metro-GTFS (ODbL). Roads: OpenStreetMap (ODbL). People: Meta/CIESIN HRSL (CC BY 4.0)' },
  map: { center: [73.84, 18.545], zoom: 11.2, minZoom: 9, maxZoom: 16 }, centre: C,
  units: { numbers: 'indian', currency: '₹', costUnit: 'cr', costUnitValue: 1e7 }, baseYear: 2026,
  // Sourced from the Pune CMP, October 2024 (research/pune/mobility-plan.md). Fare slabs: see the comment on fares.
  par: { ...demo.par, tripRate: 0.9, targetTripKm: 8.7, metroKmh: 32, trainCapacity: 970, vot: 139, peakKmh: 23, busCo2Pkm: 25, gridCo2: 0.7,
    vehicles: [{ key: 'scooter', label: 'two-wheeler', share: 0.76, occ: 1.2, co2: 40, pm: 0.02, nox: 0.2 }, { key: 'car', label: 'car', share: 0.24, occ: 1.4, co2: 160, pm: 0.02, nox: 0.3 }] },
  // ponytail: one fare table for all metro. Maha Metro's (Purple, Aqua), fitted to 97% of its station pairs; Pink charges more (₹12 to ₹62).
  // Official posters: Purple and Aqua from 15 Aug 2025, Pink as in Pune-Metro-GTFS. Pink peak hours are taken to be the same.
  service: { note: 'Gaps between trains from the operators\' timetables.', rules: { full: 1, low: 0.33, target: 0.85, maxGap: 10 },
    lines: Object.fromEntries([['purple', 6, 23], ['aqua', 6, 23], ['pink', 5.5, 23]].map(([id, peak, last]) => [id, { peak, off: 10, peakHours: [8, 9, 10, 16, 17, 18, 19], first: 6, last, minGap: 3, weak: id === 'pink' }])),
    sources: [['Maha Metro timetable', 'https://www.punemetrorail.org/time-table.aspx'], ['Pune-Metro-GTFS', 'https://github.com/TracksideTransport/Pune-Metro-GTFS']] },
  fares: { metro: { slabs: [[2, 10], [4, 15], [6, 20], [12, 25], [18, 30], [null, 35]], index: 1, label: '₹10 to ₹35' } },
  calibration: { lines: ['purple', 'aqua'], privateShare: 0.87, periodLabel: 'typical weekday, 1 Oct to 3 Dec 2026, line totals only', tripSource: 'Pune CMP 2024' }, groups: [['plan', 'Being built or approved']], presets: [['Today', []], ['All extensions', ['x1a', 'x1b', 'x2a', 'x2b']]], budget: { options: [[0, 'No limit']], start: 0 },
  rating: demo.rating, grade: demo.grade, missions: [], traffic: demo.traffic, world: { parking: { max: 100, step: 5 } }, areas: demo.areas,
  about: { real: [['Lines, stations, train gaps and fares.', 'Pune-Metro-GTFS, released 27 Nov 2026.'], ['People.', 'Meta/CIESIN High Resolution Settlement Layer.'], ['Roads and workplaces.', 'OpenStreetMap, as of ' + osm_as_of.slice(0, 10) + '.'], ['City travel figures.', 'Jobs per resident, trip length, mode split and value of time: Pune Comprehensive Mobility Plan, October 2024.'], ['Line totals.', 'Purple and Aqua riders on a typical weekday (median), Maha Metro, 1 Oct to 3 Dec 2026.']], estimated: [['Where jobs are, road speeds and all station figures.', 'Assumed weights; one fitted constant for every station. Pink Line fares are modelled with the Purple and Aqua table.']], limits: ['No station-wise counts. No number from this draft is a fact about Pune.'], sources: [['Lines and fares', 'Pune-Metro-GTFS', 'https://github.com/TracksideTransport/Pune-Metro-GTFS'], ['People', 'HRSL', 'https://data.humdata.org/dataset/india-high-resolution-population-density-maps-demographic-estimates'], ['Roads', 'OpenStreetMap', 'https://www.openstreetmap.org/copyright'], ['Mobility plan', 'Maha Metro', 'https://www.punemetrorail.org/reports.aspx'], ['Ridership', 'Maha Metro', 'https://www.punemetrorail.org/Daily-Ridership-Bits']] } };
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(data)); fs.writeFileSync(path.join(OUT, 'city.json'), JSON.stringify(city, null, 1)); 
console.log(`wrote ${OUT}: ${Z} zones; ` + lines.map(l => `${l.id} ${l.stations.length} stations ${l.km} km every ${l.headway} min`).join('; '));
