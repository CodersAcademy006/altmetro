// Ways to reach the stations on a stretch of one line: the "access" block of city.json (Bengaluru: the ORR tech parks on Blue Line 2A).
// Facts, costs and sources: research/orr-skywalk.md. Campus shapes: OpenStreetMap landuse areas (research/osm/landuse.json, 1 Dec 2026).
// It works out, for each station link, where the campus is, how far its edge is from the station, and the cost of each part.
// The texts and settings below are written by hand; the script only measures. Run: node scripts/build_access.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CITY = path.join(ROOT, 'cities', 'bengaluru', 'city.json');
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'cities', 'bengaluru', 'data.json'), 'utf8')), OSM = JSON.parse(fs.readFileSync(path.join(ROOT, 'research', 'osm', 'landuse.json'), 'utf8'));
const LINE = 'blue2a', B = D.lines.find(l => l.id === LINE), st = n => B.stations.find(s => s.name === n) || (() => { throw new Error('no station ' + n); })();
const r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3), r5 = v => +v.toFixed(5);

// the stretch where offices sit inside walled campuses next to the line, and the link from each station into the nearest large campus
const STRETCH = ['Bellandur', 'Devarabeesanahalli (Embassy TechVillage)', 'Kadubeesanahalli (Kodibeesanahalli)', 'Marathahalli', 'ISRO', 'Doddanakundi', 'DRDO Sports Complex'];
const LINKS = [['Bellandur', 361528993], ['Devarabeesanahalli (Embassy TechVillage)', 232970396], ['Kadubeesanahalli (Kodibeesanahalli)', 233001388], ['ISRO', 414833858], ['Doddanakundi', 732010480], ['DRDO Sports Complex', 91237236]];
// Marathahalli: no large named campus within about 500 m (research/orr-skywalk.md, section 2b), so no link.

// costs in crore rupees: [low, middle, high]
const WALK_CR_KM = [40, 50, 60];   // a covered walkway under the viaduct, with lifts or escalators at the stations (Uppal Rs 38 cr/km, Mumbai Rs 53 cr/km; research section 4)
const LINK_CR = 10;                // a link into the station concourse: Rs 10 crore each in the Bagmane and Prestige deals (research section 1); its length is costed as walkway
const BUS = { rsKm: [41, 55, 66], years: 12, days: 260, stations: STRETCH.length, loopKm: 5, peakHours: 6, peakGap: 5, offHours: 9, offGap: 10 };
// BMTC e-bus contracts: Rs 41.01 a km (non-AC, 12 years, with power and driver) and Rs 65.8 a km (AC). One loop of 5 km from each station into
// the campuses within 2.5 km; every 5 minutes for 6 peak hours and every 10 minutes for 9 more hours; working days only.
const busKmDay = BUS.stations * BUS.loopKm * (BUS.peakHours * 60 / BUS.peakGap + BUS.offHours * 60 / BUS.offGap);
const busCr = BUS.rsKm.map(r => r3(busKmDay * BUS.days * r * BUS.years / 1e7 / BUS.stations));   // for each station, over the contract

// local flat projection (km) around a point
const proj = lat0 => { const kx = 111.32 * Math.cos(lat0 * Math.PI / 180), ky = 110.574; return (la, lo, la0, lo0) => [(lo - lo0) * kx, (la - la0) * ky]; };
function campus(id, s) {
  const w = OSM.elements.find(e => e.id === id); if (!w || !w.geometry) throw new Error('no OSM area ' + id);
  const P = proj(s.lat), pts = w.geometry.map(g => P(g.lat, g.lon, s.lat, s.lng));
  let a = 0, cx = 0, cy = 0; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], c = x0 * y1 - x1 * y0; a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; }
  a /= 2; cx /= 6 * a; cy /= 6 * a;
  // nearest point of the edge to the station (the station is at 0, 0)
  let best = [Infinity, 0, 0]; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, -(x0 * dx + y0 * dy) / L)) : 0, x = x0 + t * dx, y = y0 + t * dy, d = Math.hypot(x, y); if (d < best[0]) best = [d, x, y]; }
  const kx = 111.32 * Math.cos(s.lat * Math.PI / 180), ky = 110.574, ll = (x, y) => [r5(s.lat + y / ky), r5(s.lng + x / kx)];
  return { place: w.tags.name, ha: r2(Math.abs(a) * 100), r: r2(Math.sqrt(Math.abs(a) / Math.PI)), end: ll(best[1], best[2]), centre: ll(cx, cy), km: r3(Math.max(0.02, best[0])) };
}
const links = LINKS.map(([name, id]) => { const s = st(name), c = campus(id, s); return { station: name, ...c, cost: WALK_CR_KM.map(r => r2(LINK_CR + r * c.km)) }; });
const kmBetween = (a, b) => r2(st(b).d - st(a).d);
const access = {
  line: LINE,
  title: 'Getting to the stations: ORR tech parks',
  intro: 'Offices here sit inside large walled campuses, across a 10-lane road. Pick how people get from the station to work.',
  hard: { stations: STRETCH, walkFactor: 1.5,
    note: 'On this stretch a walk to the station feels about 1.5 times as long as an ordinary walk: a 10-lane road, driveways, few crossings, no shade, campus walls and gates. Worked out from a Singapore MRT study (a road crossing feels like 55 m more walking, a driveway 36 m, sun 16%). It counts once Blue Line 2A is built, with or without the options below.' },
  walk: { weight: 1.55, lateralKm: 0.6, maxAlongKm: 2, fixMin: 1, crKm: WALK_CR_KM },
  link: { weight: 1.55, detour: 1.05, crFixed: LINK_CR },
  shuttle: { kmh: 15, fixMin: 7.5, reachKm: 2.5, crStation: busCr, rsKm: BUS.rsKm, years: BUS.years, kmADay: Math.round(busKmDay), days: BUS.days },
  links,
  measures: [
    { id: 'orr_skywalk', group: 'skywalk', name: 'Skywalk, Bellandur to Kadubeesanahalli', sub: `${kmBetween('Bellandur', 'Kadubeesanahalli (Kodibeesanahalli)')} km under the viaduct, with links into RMZ Ecospace, Embassy TechVillage and Prestige Tech Park`,
      parts: { walk: ['Bellandur', 'Kadubeesanahalli (Kodibeesanahalli)'], links: ['Bellandur', 'Devarabeesanahalli (Embassy TechVillage)', 'Kadubeesanahalli (Kodibeesanahalli)'] }, color: '#f5a524' },
    { id: 'orr_skywalk_full', group: 'skywalk', name: 'Skywalk to DRDO Sports Complex', sub: `${kmBetween('Bellandur', 'DRDO Sports Complex')} km, the full corridor if more parks join, with links into 6 campuses`,
      parts: { walk: ['Bellandur', 'DRDO Sports Complex'], links: links.map(l => l.station) }, color: '#f5a524' },
    { id: 'orr_links', name: 'Links from each station into a campus', sub: '6 covered bridges into the nearest large campus. No walkway along the road',
      parts: { links: links.map(l => l.station) }, color: '#14b8a6' },
    { id: 'orr_shuttle', name: 'Station shuttles to the campuses', sub: 'Free small buses from 7 stations to offices within 2.5 km: every 5 minutes at the peak, every 10 minutes the rest of the day',
      parts: { shuttle: STRETCH }, color: '#22c55e' },
  ],
  notes: [
    'Numbers: new journeys a day with Blue Line 2A built, against Blue Line 2A without the option. The skywalk options include the links at their stations: two options that share a link pay for it once.',
    'Why a skywalk wins few new riders: most people who will take the metro reach it anyway, on foot or by a short auto, bike-taxi or bus ride. A covered walk makes the walk safer and nicer, and wins only the people within a few hundred metres who would otherwise not ride. A frequent free shuttle reaches the offices deep inside the campuses.',
    'A limit of the model: it prices a short auto or bike-taxi ride by the km, with no minimum fare. So it may count too few people who walk, and too few new riders for the skywalk and the links.',
    'Where the 3.5 km proposal goes is not public yet (Deccan Herald, 2 Dec 2026). Here it starts at the busiest campuses.',
    'Shuttle cost: 12 years of running at BMTC e-bus contract rates, the length of a bus contract. Skywalk and links: building cost at recent Indian skywalk prices.',
    'Not in the numbers: safety and fewer people on foot crossing the road (about 25,000 crossed at Ecospace in the peak, 2016), shade, rain, and upkeep. Mumbai\'s skywalks show that dirty, badly placed walkways stay empty.',
  ],
  sources: [
    ['Deccan Herald, 2 Dec 2026: three firms keen on a 3.5 km skywalk under the ORR metro', 'https://www.deccanherald.com/india/karnataka/bengaluru/3-realty-firms-keen-to-develop-35-km-skywalk-under-bengalurus-orr-metro-4238505'],
    ['Deccan Herald, 8 Jan 2026: 8 km of elevated walkways planned, funding unresolved', 'https://www.deccanherald.com/india/karnataka/bengaluru/8-km-elevated-walkways-planned-under-bengalurus-orr-metro-line-funding-still-unresolved-3854856'],
    ['Deccan Herald, 11 Dec 2024: Bagmane pays Rs 10 crore for each station link', 'https://www.deccanherald.com/india/karnataka/bengaluru/bagmane-to-pay-rs-40-cr-for-naming-rights-for-drdo-metro-station-3312405'],
    ['ETV Bharat, 26 Jun 2023: Uppal skywalk, 660 m for Rs 25 crore', 'https://www.etvbharat.com/english/state/telangana/ktr-inaugurated-uppal-skywalk-circular-footover-bridge-open-for-public-use/na20230626133133716716170'],
    ['Citizen Matters, Nov 2022: Mumbai skywalks, Rs 897 crore, little used', 'https://citizenmatters.in/mumbai-skywalks-mmrda-bmc-objections/'],
    ['Deccan Herald, 2 Aug 2016: 25,000 people cross the ORR at Ecospace in the peak', 'https://www.deccanherald.com/india/karnataka/bengaluru/skywalk-ease-traffic-woes-outer-2078953'],
    ['Deccan Herald, 11 Jul 2025: BMTC e-buses for 12 years at Rs 41.01 a km, power included', 'https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-set-to-have-1779-e-buses-by-year-end-3625715'],
    ['CMV360: BMTC orders 320 AC e-buses at Rs 65.8 a km', 'https://www.cmv360.com/news/bmtc-orders-320-ac-electric-buses-from-ohm-global-mobility'],
    ['All facts, numbers and open questions', 'https://github.com/sandeepkelvadi/altmetro/blob/main/research/orr-skywalk.md'],
  ],
};
const C = JSON.parse(fs.readFileSync(CITY, 'utf8')), out = {};
for (const [k, v] of Object.entries(C)) { if (k === 'access') continue; out[k] = v; if (k === 'easterEgg') out.access = access; }
if (!out.access) out.access = access;
fs.writeFileSync(CITY, JSON.stringify(out, null, 1) + '\n');
console.log('links:'); for (const l of links) console.log(`  ${l.station.padEnd(40)} ${l.place.padEnd(40)} ${(l.km * 1000).toFixed(0).padStart(4)} m to the edge, ${l.ha} ha, Rs ${l.cost[1]} cr`);
console.log(`shuttle: ${Math.round(busKmDay)} km a day, Rs ${busCr.map(v => (v * BUS.stations).toFixed(0)).join(' / ')} cr over ${BUS.years} years for ${BUS.stations} stations`);
console.log(`walkway: ${kmBetween('Bellandur', 'Kadubeesanahalli (Kodibeesanahalli)')} km and ${kmBetween('Bellandur', 'DRDO Sports Complex')} km`);
