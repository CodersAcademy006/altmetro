// Miniature models for the map: trains, road vehicles, people and buildings.
// Every model is a small side-view drawing (SVG), turned into an image once and then drawn many times.
// The art faces right. The map layer turns and mirrors it along the direction of travel.

const INK = '#0b0f17', GLASS = '#16202c', LIT = '#ffe2a0', STEEL = '#e6ebf1', TYRE = '#0d1015', RIM = '#7c8694';
const wheel = (x, y, r = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${TYRE}" stroke="${RIM}" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="${r * 0.36}" fill="${RIM}"/>`;
const halo = '<defs><filter id="h" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation=".7" flood-color="#000" flood-opacity=".85"/></filter></defs>';
const wrap = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 8}" height="${h * 8}">${halo}<g filter="url(#h)">${body}</g></svg>`;

// ---- metro coach: steel body, a band in the colour of the line, lit windows. Namma Metro takes power from a third rail, so the roof is clean.
function metroCoach(c, head) {
  const body = head ? 'M2.5,4 H27 Q33,4 36.2,9.5 L37.5,12.5 V17 Q37.5,18 36.5,18 H2.5 Q1.5,18 1.5,17 V5 Q1.5,4 2.5,4 Z' : 'M2.5,4 H36.5 Q37.5,4 37.5,5 V17 Q37.5,18 36.5,18 H2.5 Q1.5,18 1.5,17 V5 Q1.5,4 2.5,4 Z';
  const win = head ? [[4, 5.6], [11.6, 5.6], [19.2, 5.6]] : [[4, 5.6], [11.6, 5.6], [19.2, 5.6], [26.8, 5.6]];
  return wrap(39, 23, `
    <rect x="5" y="17.5" width="29" height="2.4" fill="#232932"/>${wheel(8, 20.2, 2)}${wheel(13.5, 20.2, 2)}${wheel(25.5, 20.2, 2)}${wheel(31, 20.2, 2)}
    <path d="${body}" fill="${STEEL}" stroke="${INK}" stroke-width=".7"/>
    <path d="M1.9,13.4 H37.4 V16.4 H1.9 Z" fill="${c}"/><path d="M2.4,4.4 H${head ? 27 : 36.6} V5.5 H2.4 Z" fill="${c}" opacity=".9"/>
    ${win.map(([x, w]) => `<rect x="${x}" y="7.2" width="${w}" height="4.6" rx=".8" fill="${LIT}" stroke="${GLASS}" stroke-width=".7"/>`).join('')}
    ${win.slice(1).map(([x]) => `<rect x="${x - 1.6}" y="6.6" width="1.2" height="10.6" fill="#c3cbd6"/>`).join('')}
    ${head ? `<path d="M28,6.4 H30.6 Q32.8,6.6 34.6,9.6 L35.9,12 H28 Z" fill="${GLASS}"/><path d="M33.2,13.4 H37.4 V16.4 H33.2 Z" fill="${c}"/><circle cx="36.6" cy="14.9" r=".95" fill="#fff6c4"/>` : ''}`);
}
// ---- suburban train coach: taller and boxier, a current collector on the roof (25 kV overhead wire), a broad colour band
function subCoach(c, head, panto) {
  const body = head ? 'M2.5,5 H33.5 Q36.6,5 37.2,8 L37.5,10.5 V19 Q37.5,20 36.5,20 H2.5 Q1.5,20 1.5,19 V6 Q1.5,5 2.5,5 Z' : 'M2.5,5 H36.5 Q37.5,5 37.5,6 V19 Q37.5,20 36.5,20 H2.5 Q1.5,20 1.5,19 V6 Q1.5,5 2.5,5 Z';
  const n = head ? 4 : 5;
  return wrap(39, 25, `
    ${panto ? `<path d="M13,5 L18,1.4 L23,5 M18,1.4 L21.5,5 M12,1.4 H24" fill="none" stroke="#c9d1dc" stroke-width=".8" stroke-linecap="round"/>` : ''}
    <rect x="5" y="19.5" width="29" height="2.4" fill="#232932"/>${wheel(8, 22.2, 2)}${wheel(13.5, 22.2, 2)}${wheel(25.5, 22.2, 2)}${wheel(31, 22.2, 2)}
    <path d="${body}" fill="#f3efe4" stroke="${INK}" stroke-width=".7"/>
    <path d="M1.9,12.8 H37.4 V18.2 H1.9 Z" fill="${c}"/><path d="M1.9,5.5 H${head ? 34 : 37.2} V6.6 H1.9 Z" fill="#7a8494"/>
    ${[...Array(n)].map((_, i) => `<rect x="${3.6 + i * 6.3}" y="7.6" width="4.6" height="4.2" rx=".5" fill="${LIT}" stroke="${GLASS}" stroke-width=".7"/>`).join('')}
    <rect x="${head ? 16 : 16.5}" y="13.2" width="1.1" height="6.4" fill="#f3efe4" opacity=".8"/>
    ${head ? `<rect x="33.2" y="7.4" width="3.4" height="4.4" rx=".6" fill="${GLASS}"/><circle cx="36.5" cy="15.4" r=".95" fill="#fff6c4"/><path d="M37.2,18.6 V20 H34 Z" fill="#f2c029"/>` : ''}`);
}
// ---- road vehicles
const car = c => wrap(34, 17, `
  <path d="M2,11.4 V8.6 Q2,7.3 3.6,7 L9.2,6.2 L12.4,3 Q13.2,2.2 14.6,2.2 H21.2 Q22.8,2.2 23.9,3.1 L27.4,6.1 L30.6,6.9 Q32.4,7.4 32.4,9.2 V11.4 Q32.4,12.4 31.4,12.4 H3 Q2,12.4 2,11.4 Z" fill="${c}" stroke="${INK}" stroke-width=".7"/>
  <path d="M13.3,3.5 H16.9 V6.2 H10.8 Z M18.1,3.5 H21.2 Q22.3,3.5 23.1,4.2 L25.4,6.2 H18.1 Z" fill="${GLASS}"/>
  <rect x="31.2" y="7.9" width="1.3" height="1.5" rx=".4" fill="#fff6c4"/><rect x="1.9" y="8.2" width="1.1" height="1.5" rx=".3" fill="#ff5a4d"/>${wheel(9, 12.6, 2.7)}${wheel(25.4, 12.6, 2.7)}`);
const scooter = (c, helmet) => wrap(22, 21, `
  ${wheel(5, 17, 2.7)}${wheel(17.2, 17, 2.7)}
  <path d="M2.8,14.2 Q3.6,11.2 7.6,11.2 H12.4 L13.2,14.6 H7 Q5,14.6 4.4,15.6 Z" fill="${c}" stroke="${INK}" stroke-width=".6"/>
  <path d="M15,9.2 L16.6,9.6 L18,16 L15.6,14.8 Z" fill="${c}" stroke="${INK}" stroke-width=".6"/><path d="M14.6,8.6 L17.2,7.9" stroke="#c9d1dc" stroke-width="1" stroke-linecap="round"/>
  <path d="M9.6,11.4 L11.2,5.8 L15.4,8.6" fill="none" stroke="#3a6fb5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M10,11.2 L13.4,12.2 L13.2,15" fill="none" stroke="#2b3340" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="11.7" cy="3.5" r="2.3" fill="${helmet}" stroke="${INK}" stroke-width=".5"/><path d="M12.4,3.3 H14 V4.6 H12.6 Z" fill="${GLASS}"/><circle cx="18.2" cy="12" r=".8" fill="#fff6c4"/>`);
// Bengaluru auto-rickshaw: green body, yellow hood
const auto = () => wrap(27, 21, `
  ${wheel(7.6, 17, 2.5)}${wheel(21, 17, 2.5)}
  <path d="M4.2,9.6 L5.2,5 Q5.9,2.6 8.6,2.6 H16.2 Q19.2,2.6 20.2,5.2 L21.4,9.6 Z" fill="#f5c518" stroke="${INK}" stroke-width=".7"/>
  <path d="M3.4,9.4 H21.4 L24.2,11 Q25.4,11.6 25.4,13 V15.4 Q25.4,16.4 24.4,16.4 H4.2 Q3.2,16.4 3.2,15.4 V10.2 Q3.2,9.4 3.4,9.4 Z" fill="#2e9e4f" stroke="${INK}" stroke-width=".7"/>
  <rect x="7" y="4.8" width="7.2" height="6.4" rx=".8" fill="#1a222c"/><path d="M15.8,4.8 H18.6 L20,9.4 H15.8 Z" fill="${GLASS}"/><circle cx="10.2" cy="7.2" r="1.3" fill="#c98f62"/><path d="M8.4,11.2 Q10.2,8.2 12,11.2 Z" fill="#e8edf5"/>
  <circle cx="24.6" cy="12.6" r=".85" fill="#fff6c4"/>`);
const bus = (c1, c2) => wrap(52, 21, `
  <rect x="2" y="3" width="48" height="13.6" rx="2.2" fill="${c1}" stroke="${INK}" stroke-width=".7"/><path d="M2.4,11 H49.6 V15 Q49.6,16.2 48.4,16.2 H3.6 Q2.4,16.2 2.4,15 Z" fill="${c2}"/>
  ${[...Array(6)].map((_, i) => `<rect x="${4.6 + i * 6.7}" y="5.2" width="5.5" height="4.5" rx=".6" fill="${LIT}" stroke="${GLASS}" stroke-width=".6"/>`).join('')}
  <path d="M45.4,5 H48 Q49.2,5 49.2,6.2 V11 H45.4 Z" fill="${GLASS}"/><rect x="48.6" y="12.6" width="1.3" height="1.5" rx=".4" fill="#fff6c4"/><rect x="2.1" y="12.6" width="1" height="1.5" fill="#ff5a4d"/>
  ${wheel(12, 17, 2.7)}${wheel(40, 17, 2.7)}`);
// ---- a walking person, two poses
const person = (shirt, skin, pose) => wrap(12, 23, `
  ${pose ? `<path d="M6,13.4 L5.2,20.6 M6,13.4 L7.4,20.6" stroke="#2b3340" stroke-width="2.3" stroke-linecap="round"/><path d="M6,7.6 L5,12 M6.2,7.6 L7.4,12" stroke="${shirt}" stroke-width="1.7" stroke-linecap="round"/>`
    : `<path d="M6,13.4 L2.9,20.4 M6,13.4 L9.6,20.2" stroke="#2b3340" stroke-width="2.3" stroke-linecap="round"/><path d="M6,7.6 L2.8,11.4 M6.2,7.6 L9.6,11" stroke="${shirt}" stroke-width="1.7" stroke-linecap="round"/>`}
  <rect x="3.8" y="6.2" width="4.6" height="8" rx="2.1" fill="${shirt}" stroke="${INK}" stroke-width=".5"/>
  <circle cx="6.2" cy="3.4" r="2.5" fill="${skin}" stroke="${INK}" stroke-width=".5"/><path d="M3.8,3 Q4.4,.6 6.6,.9 Q8.8,1.2 8.6,3 Q6.6,1.8 3.8,3 Z" fill="#1c1410"/>`);
// ---- buildings (lit windows, as at dusk). "lit" picks which windows glow.
const windows = (x0, y0, cols, rows, dx, dy, w, hh, seed) => { let s = ''; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const on = ((r * 7 + c * 13 + seed * 5) % 5) > 1; s += `<rect x="${x0 + c * dx}" y="${y0 + r * dy}" width="${w}" height="${hh}" fill="${on ? LIT : '#566178'}"/>`; } return s; };
const house = () => wrap(18, 18, `<rect x="3.4" y="8.4" width="11.2" height="7.8" fill="#d7c4a3" stroke="${INK}" stroke-width=".6"/><path d="M1.6,9 L9,2.6 L16.4,9 Z" fill="#b5533c" stroke="${INK}" stroke-width=".6"/>
  <rect x="7.8" y="11.6" width="2.6" height="4.6" fill="#6b4a32"/><rect x="4.6" y="10.6" width="2.2" height="2.2" fill="${LIT}"/><rect x="11.4" y="10.6" width="2.2" height="2.2" fill="${LIT}"/>`);
const block = () => wrap(18, 25, `<rect x="2.8" y="5" width="12.4" height="18" fill="#aab3c2" stroke="${INK}" stroke-width=".6"/><rect x="2.2" y="4" width="13.6" height="1.8" fill="#7d8798" stroke="${INK}" stroke-width=".5"/>
  <rect x="10.6" y="1.6" width="3" height="2.4" rx=".5" fill="#1b2027"/>${windows(4.4, 7.4, 3, 4, 3.4, 3.7, 2.2, 2.3, 1)}<rect x="7.8" y="20.4" width="2.4" height="2.6" fill="#4a5568"/>`);
const tower = () => wrap(18, 37, `<rect x="3.2" y="4.6" width="11.6" height="30.6" fill="#8e9bb3" stroke="${INK}" stroke-width=".6"/><rect x="2.6" y="3.6" width="12.8" height="1.8" fill="#6b7890" stroke="${INK}" stroke-width=".5"/>
  <rect x="5" y="1.2" width="3" height="2.4" rx=".5" fill="#1b2027"/>${windows(4.6, 7, 3, 8, 3.3, 3.4, 2.1, 2.1, 3)}`);
const shop = () => wrap(22, 21, `<rect x="2.6" y="6" width="16.8" height="13.2" fill="#b9c3d3" stroke="${INK}" stroke-width=".6"/><rect x="2" y="4.6" width="18" height="2.2" fill="#3d7ab8" stroke="${INK}" stroke-width=".5"/>
  ${windows(4.4, 8.4, 4, 2, 3.7, 3.6, 2.4, 2.4, 2)}<rect x="4" y="15.6" width="14" height="3.6" fill="#ffd27a"/><path d="M3.2,15.6 H18.8 L17.6,13.8 H4.4 Z" fill="#e2574c"/>`);
const office = () => wrap(20, 39, `<path d="M3,6 H17 V37.2 H3 Z" fill="#4f86bf" stroke="${INK}" stroke-width=".6"/><path d="M3,6 L10,2.6 L17,6 Z" fill="#7fb4e6" stroke="${INK}" stroke-width=".5"/><path d="M10,2.6 V.4" stroke="#c9d1dc" stroke-width=".7"/>
  ${[...Array(9)].map((_, i) => `<rect x="4.2" y="${7.6 + i * 3.3}" width="11.6" height="1.9" fill="${(i * 3) % 4 ? '#bfe2ff' : '#2c5f93'}" opacity=".9"/>`).join('')}<path d="M10,6.4 V37" stroke="#2c5f93" stroke-width=".7"/>`);

const SHIRTS = ['#ef6f6c', '#4f8fe8', '#f2c029', '#39d98a', '#e8edf5', '#c77dff', '#ff9f43', '#5ec8d8'], SKINS = ['#c98f62', '#a9714a', '#e0b08a'];
const CARS = ['#eef1f5', '#c3cad3', '#8d96a3', '#c0392b', '#2f6fb3', '#4a5462'], SCOOTERS = [['#d9534f', '#1b2027'], ['#3d7ab8', '#e8edf5'], ['#8d96a3', '#c0392b'], ['#f2c029', '#1b2027']];

// (the load event also fires in a tab that is not in view; decode() can wait there for ever)
function load(svg) { return new Promise(done => { const img = new Image(); img.onload = img.onerror = () => done(img); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); }
const dims = svg => { const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); return [+m[1], +m[2]]; };

// One sprite: the image, its size in drawing units, and the point that sits on the ground (ax, ay as fractions).
class Sprite {
  constructor(svg, ax = 0.5, ay = 0.5) { this.svg = svg; [this.w, this.h] = dims(svg); this.ax = ax; this.ay = ay; this.mip = new Map(); this.img = null; }
  async ready() { this.img = await load(this.svg); return this; }
  // a copy of the image at a given width in device pixels (sizes are stepped, so few copies are made)
  at(px) { const step = Math.max(4, Math.round(Math.pow(1.12, Math.round(Math.log(px) / Math.log(1.12))))); let c = this.mip.get(step);
    if (!c) { c = document.createElement('canvas'); c.width = step; c.height = Math.max(2, Math.round(step * this.h / this.w)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (this.img?.naturalWidth) g.drawImage(this.img, 0, 0, c.width, c.height); this.mip.set(step, c); }
    return c; }
}

export async function loadSprites(lines) {
  const S = { metro: {}, sub: {}, cars: [], scooters: [], people: [], auto: null, buses: [], build: {} }, jobs = [];
  const add = (svg, put, ax, ay) => { const s = new Sprite(svg, ax, ay); jobs.push(s.ready()); put(s); };
  for (const c of new Set(lines.filter(l => l.mode !== 'sub').map(l => l.color))) { S.metro[c] = {}; add(metroCoach(c, true), s => S.metro[c].head = s); add(metroCoach(c, false), s => S.metro[c].mid = s); }
  for (const c of new Set(lines.filter(l => l.mode === 'sub').map(l => l.color))) { S.sub[c] = {}; add(subCoach(c, true, false), s => S.sub[c].head = s); add(subCoach(c, false, true), s => S.sub[c].mid = s); }
  CARS.forEach(c => add(car(c), s => S.cars.push(s))); SCOOTERS.forEach(([c, hm]) => add(scooter(c, hm), s => S.scooters.push(s)));
  add(auto(), s => S.auto = s); add(bus('#eef3f9', '#2f6fd0'), s => S.buses.push(s)); add(bus('#f4f6f2', '#2e9e4f'), s => S.buses.push(s)); add(bus('#d8433a', '#8f211c'), s => S.buses.push(s));
  SHIRTS.forEach((c, i) => { const pair = []; add(person(c, SKINS[i % 3], 0), s => pair[0] = s, 0.5, 0.92); add(person(c, SKINS[i % 3], 1), s => pair[1] = s, 0.5, 0.92); S.people.push(pair); });
  for (const [k, f] of Object.entries({ house, block, tower, shop, office })) add(f(), s => S.build[k] = s, 0.5, 1);
  await Promise.all(jobs); return S;
}
export const iconUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
export const SPRITE_KEY = { metroCoach, subCoach, car, scooter, auto, bus, person, house, block, tower, shop, office };
