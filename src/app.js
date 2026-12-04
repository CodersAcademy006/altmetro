import { havKm } from './model.js';
import { D, CITY, CITY_ID, CAL, ROOT, GZ, fmt, M, PAR, WORLD0, OPEN, CAND, S, PATHS, YEAR0, YEAR1, growthOf, peopleIn, short, cap, ACCESS, ACC, MEASURES, isMeasure, isLine, basisCost, budgetOptions, budgetStart, budgetLabel, UNVAL } from './core.js';
import { lineNature, lakeName, touches, isClose } from './nature.js';
import { h, put, $, esc } from './dom.js';
import { renderCity, renderDetail, renderMissions, renderAbout, renderWorld, stationFacts } from './panels.js';
import { createFx } from './fx.js';
import { createClock, timeText, cityNow } from './clock.js';
const cityMin = ms => cityNow(CITY.day.tz, new Date(ms)).min;
import { SPRITE_KEY as ART, iconUrl } from './sprites.js';
import { initSubmit, drawSendState, syncHash, readHash, planHash, API } from './submit.js';
import { marginalOf, measureMarginalOf } from './marginal.js';
import { registerWebMcp } from './webmcp.js';
import { addPortals } from './blackhole.js';
import { findGaps, DIRS } from './gaps.js';
import { addWorksLayers, drawWorks, workIcon } from './roadworks.js';
import { maybeStartTour, startTour } from './tour.js';
import { hubSpots, linkShort, linkText } from './xlinks.js';
export { fmt, S, M, D, OPEN, CAND, PAR, WORLD0, CITY, PATHS, YEAR0, YEAR1, growthOf, peopleIn, short };

// ------------------------------------------------------------------ what the city pack says about the screen
const BRAND = CITY.brand || {}, MAPV = CITY.map || {}, FITTED = M.counted.size > 0 && !!(CAL && CAL.k);
// groups of line cards: [key, title]. A pack with no groups gets one group for each kind of line.
const CATS = CITY.groups && CITY.groups.length ? CITY.groups : [...new Set(CAND.map(l => l.cat))].map(c => [c, cap(c)]);
// sizes on the map: boardings of the largest station circle, vehicles a day of the widest road, people and jobs of a full cell
const cellKm = Math.sqrt(M.cellKm2), VW = CITY.view || {}, pCap = VW.peopleCellMax || Math.round(PAR.maxDensity * M.cellKm2 / 500) * 500 || 1, jCap = VW.jobsCellMax || Math.round(pCap * 1.15);
const FLOW_MAX = Math.max(1, ...S.today.linkFlow);   // riders a day on the busiest section today: the width scale of the rider bands
const VIEW = { stationMax: VW.stationMax || Math.max(2000, 1.5 * Math.max(...S.today.hubs.map(x => x.board), 0)), roadMax: (CITY.traffic && CITY.traffic.busiest) || Math.max(1, ...M.C.map(c => c.vol)), pCap, jCap, cellLabel: VW.cellLabel || Math.round(cellKm * 100) * 10 + ' m' };
// how good is a line on its own (see ratingOf)
const RATE = { strongRpk: 0.4, strongCost: 0, weakRpk: 0.15, weakCost: 0, ...(CITY.rating || {}) };
{ if (BRAND.pageTitle) document.title = BRAND.pageTitle; const md = document.querySelector('meta[name=description]'); if (md && BRAND.description) md.content = BRAND.description;
  if (BRAND.title) { $('#brand-title').textContent = BRAND.title; $('#loading b').textContent = BRAND.title; } if (BRAND.tagline) $('#brand-tag').textContent = BRAND.tagline;
  if (Array.isArray(BRAND.logo) && BRAND.logo.length) put($('#brand-logo'), h`${BRAND.logo.map(c => h`<i style="background:${c}"></i>`)}`); }

// kinds of road vehicle that move on the map, and their shares
const MIX = CITY.traffic && CITY.traffic.mix ? { scooter: 0, car: 0, auto: 0, bus: 0, ...CITY.traffic.mix } : { scooter: 0.6, car: 0.21, auto: 0.14, bus: 0.05 };
// handles for tests, on this computer or with ?debug=1 only
const DEBUG = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) || new URLSearchParams(location.search).has('debug');

// ------------------------------------------------------------------ geometry helpers
const cumOf = path => { const c = [0]; for (let i = 1; i < path.length; i++) c.push(c[i - 1] + havKm(path[i - 1][0], path[i - 1][1], path[i][0], path[i][1])); return c; };
for (const L of M.lines) { L._cum = cumOf(L.path); L._len = L._cum[L._cum.length - 1]; L._prog = L.cat === 'open' ? 1 : 0; }
for (const c of M.C) { c._cum = cumOf(c.path); c._len = c._cum[c._cum.length - 1]; }
function pointAt(path, cum, d) {
  let lo = 0, hi = cum.length - 1; d = Math.max(0, Math.min(d, cum[hi]));
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
  const t = (d - cum[lo]) / ((cum[hi] - cum[lo]) || 1); return [path[lo][1] + (path[hi][1] - path[lo][1]) * t, path[lo][0] + (path[hi][0] - path[lo][0]) * t];
}
function slice(path, cum, d0, d1) {
  const out = [pointAt(path, cum, d0)]; for (let i = 0; i < path.length; i++) if (cum[i] > d0 && cum[i] < d1) out.push([path[i][1], path[i][0]]); out.push(pointAt(path, cum, d1)); return out;
}
const fc = f => ({ type: 'FeatureCollection', features: f });
const feat = (properties, type, coordinates) => ({ type: 'Feature', properties, geometry: { type, coordinates } });
const ease = t => 1 - Math.pow(1 - t, 3);

// ------------------------------------------------------------------ map
// The base map follows the theme: OpenFreeMap "dark" or "positron" (same fonts, icons and sources), or CARTO dark_all / light_all as the fallback
const theme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
async function baseStyle(t = theme()) {
  try {
    const r = await fetch('https://tiles.openfreemap.org/styles/' + (t === 'light' ? 'positron' : 'dark')); if (!r.ok) throw 0; const st = await r.json();
    for (const l of st.layers) if (l.type === 'symbol' && /poi|housenumber|shield|airport/i.test(l.id)) l.layout = { ...l.layout, visibility: 'none' };
    return st;
  } catch (e) {
    return { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources: { base: { type: 'raster', tiles: ['a', 'b'].map(x => `https://${x}.basemaps.cartocdn.com/${t === 'light' ? 'light' : 'dark'}_all/{z}/{x}/{y}@2x.png`), tileSize: 256, attribution: '© OpenStreetMap contributors © CARTO' } }, layers: [{ id: 'base', type: 'raster', source: 'base' }] };
  }
}
let map, baseIds = new Set(), baseTheme = '';
// Swap only the base map layers. The lines, stations and other layers of the site stay as they are.
async function setBaseMap(t) {
  if (!map || t === baseTheme) return; baseTheme = t;
  const st = await baseStyle(t); if (t !== baseTheme) return;   // the theme changed again while the style loaded
  const before = map.getStyle().layers.find(l => !baseIds.has(l.id))?.id;
  for (const id of baseIds) if (map.getLayer(id)) map.removeLayer(id);
  for (const [k, src] of Object.entries(st.sources)) { const old = map.getStyle().sources[k];
    if (old && JSON.stringify(old) !== JSON.stringify(src)) map.removeSource(k);
    if (!map.getSource(k)) map.addSource(k, src); }
  for (const l of st.layers) map.addLayer(l, before);
  baseIds = new Set(st.layers.map(l => l.id));
}
// A picture of the plan, for sharing (share.js). A hidden map of its own draws only the quiet base map (place names of cities and towns,
// no other labels), so the map on the screen does not move. share.js draws the lines on top, so that it can fade the base map first.
// Returns { canvas, credit, project } (project: [lat, lng] to pixels of the canvas), or null when no map can be drawn.
export async function planMapImage(w, h, ratio = 2) {
  if (!window.maplibregl) return null;
  // the frame: the lines of the plan (today's lines run on past its edges), at least about 17 km across, so one short line is not blown up
  const mine = [...S.chosen].filter(isLine).map(id => M.lineById[id]), pts = (mine.length ? mine : M.lines.filter(L => L.cat === 'open')).flatMap(L => L.path); if (!pts.length) return null;
  const lat = pts.map(p => p[0]), lng = pts.map(p => p[1]), dark = theme() !== 'light', MIN = 0.155;
  for (const a of [lat, lng]) { const lo = Math.min(...a), hi = Math.max(...a); if (hi - lo < MIN) a.push((lo + hi) / 2 - MIN / 2, (lo + hi) / 2 + MIN / 2); }
  const box = document.createElement('div'); box.setAttribute('aria-hidden', 'true');
  box.style.cssText = `position:fixed;left:-${w + 200}px;top:0;width:${w}px;height:${h}px;pointer-events:none`; document.body.append(box);
  const wait = (ev, ms) => new Promise(r => { const t = setTimeout(r, ms); m2.once(ev, () => { clearTimeout(t); r(); }); });
  let m2;
  try {
    const st = JSON.parse(JSON.stringify(await baseStyle(dark ? 'dark' : 'light')));
    // keep the names of towns only: road names, shops and village names make the picture busy
    st.layers = st.layers.filter(l => l.type !== 'symbol' || /town/i.test(l.id));   // the city's own name is in the title; the line would run over it
    m2 = new maplibregl.Map({ container: box, style: st, bounds: [[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], fitBoundsOptions: { padding: 44 },
      interactive: false, attributionControl: false, pixelRatio: ratio, fadeDuration: 0, canvasContextAttributes: { preserveDrawingBuffer: true } });
    m2.on('styleimagemissing', e => { if (!m2.hasImage(e.id)) m2.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) }); });
    await wait('load', 8000); await wait('idle', 9000);
    const c = document.createElement('canvas'); c.width = Math.round(w * ratio); c.height = Math.round(h * ratio); c.getContext('2d').drawImage(m2.getCanvas(), 0, 0, c.width, c.height);
    const credit = [...new Set(Object.values(st.sources || {}).map(s => String(s.attribution || '').replace(/<[^>]*>/g, '').replace(/&copy;/g, '©').trim()).filter(Boolean))].join(' ');
    const k = c.width / w;
    const proj = new Map(); const project = p => { const key = p[0] + ',' + p[1]; let v = proj.get(key); if (!v) { const q = m2.project([p[1], p[0]]); v = [q.x * k, q.y * k]; proj.set(key, v); } return v; };
    // project every point that share.js may need while the map still exists
    for (const L of M.lines) for (const p of L.path) project(p);
    for (const L of M.lines) for (const s of L.stations) project([s.lat, s.lng]);
    for (const hb of S.sc.hubs) project([hb.lat, hb.lng]);
    return { canvas: c, credit: credit || '© OpenStreetMap contributors', project: p => proj.get(p[0] + ',' + p[1]) || null };
  } catch (e) { return null; }
  finally { try { m2?.remove(); } catch (e) { /* already gone */ } box.remove(); }
}
async function initMap() {
  const base = await baseStyle(); baseIds = new Set(base.layers.map(l => l.id)); baseTheme = theme();
  map = new maplibregl.Map({ container: 'map', style: base, center: MAPV.center, zoom: MAPV.zoom ?? 10.5, minZoom: MAPV.minZoom ?? 8, maxZoom: MAPV.maxZoom ?? 16, maxPitch: 60, attributionControl: false });
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: [BRAND.attribution ? esc(BRAND.attribution) : '', 'Built by <a href="https://sandeepkelvadi.com/?utm_source=altmetro&amp;utm_medium=referral&amp;utm_campaign=altmetro&amp;utm_content=map-credit" target="_blank" rel="author">Sandeep Kelvadi</a>'].filter(Boolean) }), 'bottom-right');   // the map shows this as HTML: escape it
  if (DEBUG) window._map = map;
  const foldCredits = () => { const at = document.querySelector('.maplibregl-ctrl-attrib'); if (at && !wide()) { at.removeAttribute('open'); at.classList.remove('maplibregl-compact-show'); } };   // phone: credits behind the (i) button, not over the map
  map.once('load', foldCredits); map.on('resize', () => setTimeout(foldCredits, 0));
  map.on('styleimagemissing', e => { if (!map.hasImage(e.id)) map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) }); });   // the base style names a pattern image that its sprite does not hold
  map.setPadding(mapPad());
  await new Promise(r => map.isStyleLoaded() ? r() : map.once('style.load', r));
  for (const id of ['grid', 'homes', 'corridors', 'gaps', 'ghost', 'flows', 'lines', 'links', 'lakehits', 'access', 'walkarea', 'xlinks', 'stations']) map.addSource(id, { type: 'geojson', data: fc([]) });
  const z = (a, b) => ['interpolate', ['linear'], ['zoom'], 9, a, 14, b];
  map.addLayer({ id: 'grid', type: 'fill', source: 'grid', paint: { 'fill-color': ['interpolate', ['linear'], ['get', 'v'], 0, 'rgba(0,0,0,0)', 0.15, '#213a5c', 0.4, '#2f7f8f', 0.7, '#e2b93b', 1, '#ff6b4a'], 'fill-opacity': 0.55 } });
  map.addLayer({ id: 'corridors', type: 'line', source: 'corridors', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['interpolate', ['linear'], ['get', 'rel'], 0, '#b8473f', 0.03, '#c9832e', 0.08, '#c9c13a', 0.15, '#39d98a'], 'line-width': z(['*', ['get', 'w'], 0.55], ['*', ['get', 'w'], 1.9]), 'line-opacity': 0.42 } });
  map.addLayer({ id: 'corr-hit', type: 'line', source: 'corridors', paint: { 'line-width': 18, 'line-opacity': 0 } });
  addWorksLayers(map);
  // gaps: road travel with no metro along it. One short stroke per 1 km cell, in the main direction of that travel; the top corridors get a number.
  map.addLayer({ id: 'gaps', type: 'line', source: 'gaps', filter: ['==', ['get', 'kind'], 'cell'], layout: { 'line-cap': 'round', visibility: 'none' }, paint: { 'line-color': ['interpolate', ['linear'], ['get', 'v'], 0, '#f6c453', 0.5, '#f08a24', 1, '#e0413b'], 'line-width': z(['+', 1, ['*', ['get', 'v'], 3.5]], ['+', 2.5, ['*', ['get', 'v'], 9]]), 'line-opacity': ['interpolate', ['linear'], ['get', 'v'], 0, 0.25, 0.6, 0.85] } });
  map.addLayer({ id: 'gaps-n', type: 'circle', source: 'gaps', filter: ['==', ['get', 'kind'], 'top'], layout: { visibility: 'none' }, paint: { 'circle-radius': z(9, 13), 'circle-color': '#e0413b', 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' } });
  map.addLayer({ id: 'gaps-t', type: 'symbol', source: 'gaps', filter: ['==', ['get', 'kind'], 'top'], layout: { visibility: 'none', 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-allow-overlap': true }, paint: { 'text-color': '#ffffff' } });
  map.addLayer({ id: 'ghost', type: 'line', source: 'ghost', filter: ['!', ['get', 'sub']], layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['get', 'sel'], 3.8, 2.4], 'line-dasharray': [1.2, 1.8], 'line-opacity': ['case', ['get', 'sel'], 1, 0.6] } });
  map.addLayer({ id: 'ghost-sub', type: 'line', source: 'ghost', filter: ['get', 'sub'], paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['get', 'sel'], 3.8, 2.4], 'line-dasharray': [4, 1.2, 0.5, 1.2], 'line-opacity': ['case', ['get', 'sel'], 1, 0.6] } });
  map.addLayer({ id: 'ghost-hit', type: 'line', source: 'ghost', paint: { 'line-width': 16, 'line-opacity': 0 } });
  // rider bands (Riders layer): each section of line as wide as the riders on it, both ways, on one scale for every plan
  map.addLayer({ id: 'flows', type: 'line', source: 'flows', layout: { 'line-cap': 'butt', 'line-join': 'round', visibility: 'none' }, paint: { 'line-color': ['get', 'color'], 'line-opacity': 0.5,
    'line-width': ['interpolate', ['linear'], ['zoom'], 9, ['+', 1.5, ['*', ['get', 'w'], 20]], 11, ['+', 2, ['*', ['get', 'w'], 44]], 13, ['+', 3, ['*', ['get', 'w'], 64]], 15, ['+', 5, ['*', ['get', 'w'], 96]]] } });
  map.addLayer({ id: 'lines-glow', type: 'line', source: 'lines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(7, 20), 'line-blur': 8, 'line-opacity': ['case', ['get', 'sel'], 0.75, 0.3] } });
  map.addLayer({ id: 'lines', type: 'line', source: 'lines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(2.6, 6.5) } });
  map.addLayer({ id: 'lines-ties', type: 'line', source: 'lines', filter: ['get', 'sub'], paint: { 'line-color': '#0b0f17', 'line-width': z(1.5, 3.6), 'line-dasharray': [0.7, 1.5] } });   // suburban rail is drawn like a railway on a map
  map.addLayer({ id: 'lines-hit', type: 'line', source: 'lines', paint: { 'line-width': 16, 'line-opacity': 0 } });
  // with the Riders layer on, the bands take the pointer: a section's own number, and a click opens its line
  map.addLayer({ id: 'flows-hit', type: 'line', source: 'flows', layout: { visibility: 'none' }, paint: { 'line-width': ['interpolate', ['linear'], ['zoom'], 9, ['+', 10, ['*', ['get', 'w'], 20]], 11, ['+', 12, ['*', ['get', 'w'], 44]], 15, ['+', 14, ['*', ['get', 'w'], 96]]], 'line-opacity': 0 } });
  map.addLayer({ id: 'links', type: 'line', source: 'links', layout: { visibility: 'none' }, paint: { 'line-color': ['interpolate', ['linear'], ['get', 'load'], 0, '#3b82f6', 0.5, '#39d98a', 0.9, '#ffc857', 1.2, '#ff5a4d'], 'line-width': z(['+', 1.5, ['*', ['get', 'load'], 5]], ['+', 3, ['*', ['get', 'load'], 12]]) } });
  // ways to reach the stations (city pack: access): a walkway beside the line, links into campuses, shuttle routes. Faint and dashed: not in the plan.
  const ghostOp = (a, b) => ['case', ['get', 'ghost'], a, b], isK = k => ['==', ['get', 'kind'], k];
  map.addLayer({ id: 'acc-shuttle', type: 'line', source: 'access', filter: isK('shuttle'), layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(1.4, 3), 'line-dasharray': [1.5, 1.6], 'line-opacity': ghostOp(0.45, 0.95) } });
  map.addLayer({ id: 'acc-walk-ghost', type: 'line', source: 'access', filter: ['all', isK('walk'), ['get', 'ghost']], paint: { 'line-color': ['get', 'color'], 'line-width': z(2, 5), 'line-offset': z(4, 13), 'line-dasharray': [2, 1.6], 'line-opacity': 0.55 } });
  map.addLayer({ id: 'acc-walk', type: 'line', source: 'access', filter: ['all', isK('walk'), ['!', ['get', 'ghost']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(2.6, 6.5), 'line-offset': z(4, 13) } });
  map.addLayer({ id: 'acc-link', type: 'line', source: 'access', filter: isK('link'), layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(2.2, 5), 'line-opacity': ghostOp(0.55, 1) } });
  map.addLayer({ id: 'acc-end', type: 'circle', source: 'access', filter: isK('end'), paint: { 'circle-radius': z(2.5, 7), 'circle-color': ['get', 'color'], 'circle-opacity': ghostOp(0.35, 1), 'circle-stroke-width': 1.5, 'circle-stroke-color': MARK().halo } });
  map.addLayer({ id: 'acc-label', type: 'symbol', source: 'access', minzoom: 12.3, filter: isK('end'), layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-optional': true }, paint: { 'text-color': MARK().text, 'text-halo-color': MARK().halo, 'text-halo-width': 1.4, 'text-opacity': ghostOp(0.7, 1) } });
  map.addLayer({ id: 'acc-hit', type: 'line', source: 'access', filter: ['!=', ['get', 'kind'], 'end'], paint: { 'line-width': 14, 'line-opacity': 0 } });
  map.addLayer({ id: 'lakehits', type: 'circle', source: 'lakehits', paint: { 'circle-radius': z(9, 20), 'circle-color': 'rgba(34,211,238,0.25)', 'circle-stroke-color': '#22d3ee', 'circle-stroke-width': ['case', ['get', 'hit'], 2.5, 1.2], 'circle-stroke-opacity': ['case', ['get', 'hit'], 1, 0.6] } });   // where the selected line touches a lake
  // walking: the selected station's 800 m circle and the area reachable on foot (stations.json), and a ring in each station's grade colour
  map.addLayer({ id: 'walk-area', type: 'fill', source: 'walkarea', filter: ['==', ['get', 'kind'], 'reach'], layout: { visibility: 'none' }, paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.22 } });
  map.addLayer({ id: 'walk-line', type: 'line', source: 'walkarea', layout: { visibility: 'none' }, paint: { 'line-color': ['case', ['==', ['get', 'kind'], 'reach'], ['get', 'color'], '#9aa4b2'], 'line-width': 2, 'line-dasharray': ['case', ['==', ['get', 'kind'], 'reach'], ['literal', [1, 0]], ['literal', [2, 2]]] } });
  // a change station in two buildings: the link between them. Solid = built, dashed = being built or planned, dotted = a walk on the street (no link known)
  const xl = st => ['==', ['get', 'dash'], st];
  map.addLayer({ id: 'xlinks-halo', type: 'line', source: 'xlinks', layout: { 'line-cap': 'round' }, paint: { 'line-color': MARK().halo, 'line-width': z(4, 8), 'line-opacity': 0.85 } });
  map.addLayer({ id: 'xlinks-solid', type: 'line', source: 'xlinks', filter: xl('solid'), layout: { 'line-cap': 'round' }, paint: { 'line-color': MARK().ring, 'line-width': z(2, 4) } });
  map.addLayer({ id: 'xlinks-dash', type: 'line', source: 'xlinks', filter: xl('dash'), paint: { 'line-color': MARK().ring, 'line-width': z(2, 4), 'line-dasharray': [1.6, 1.1] } });
  map.addLayer({ id: 'xlinks-dot', type: 'line', source: 'xlinks', filter: xl('dot'), layout: { 'line-cap': 'round' }, paint: { 'line-color': MARK().ring, 'line-width': z(2.2, 4.4), 'line-dasharray': [0.1, 1.9] } });
  map.addLayer({ id: 'xlinks-label', type: 'symbol', source: 'xlinks', minzoom: 14, layout: { 'symbol-placement': 'line-center', 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': 10.5, 'text-offset': [0, -0.9], 'text-optional': true }, paint: { 'text-color': MARK().text, 'text-halo-color': MARK().halo, 'text-halo-width': 1.4 } });
  map.addLayer({ id: 'xlinks-hit', type: 'line', source: 'xlinks', paint: { 'line-width': 16, 'line-opacity': 0 } });
  map.addLayer({ id: 'stations', type: 'circle', source: 'stations', paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, ['get', 'r9'], 13, ['get', 'r13']], 'circle-color': ['get', 'fill'],
    'circle-opacity': ['case', ['get', 'ghost'], 0, 0.92], 'circle-stroke-color': ['case', ['get', 'sel'], MARK().ring, ['get', 'color']], 'circle-stroke-width': ['case', ['get', 'sel'], 3, ['get', 'ghost'], 1, ['has', 'wk'], 3.5, 1.6], 'circle-stroke-opacity': ['case', ['get', 'ghost'], 0.5, 1] } });
  map.addLayer({ id: 'station-labels', type: 'symbol', source: 'stations', minzoom: 11.6, filter: ['!', ['get', 'ghost']], layout: { 'text-field': ['get', 'short'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'symbol-sort-key': ['-', 0, ['get', 'board']] }, paint: { 'text-color': '#e8edf5', 'text-halo-color': '#0b0f17', 'text-halo-width': 1.4 } });

  const pop = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 10 });
  const hover = (layer, tpl) => { map.on('mousemove', layer, e => { const t = tpl((e.features.find(f => f.properties.ghost === false) || e.features[0]).properties, e); if (!t) return; map.getCanvas().style.cursor = 'pointer'; pop.setLngLat(e.lngLat).setHTML(t.s).addTo(map); }); map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = ''; pop.remove(); }); };
  hover('stations', p => h`${p.name}<small>${p.ghost ? 'Not built. Switch the line on to simulate it.' : fmt.n(p.board) + ' boardings a day (model)'}${p.wk ? ` · walking: ${p.wk}` : ''}</small>`);
  hover('ghost-hit', p => h`${p.name}<small>${p.hint}</small>`);
  hover('flows-hit', p => h`${p.line}<small>${p.from} to ${p.to}: ${p.text} riders a day, both ways (model)</small>`);
  hover('xlinks-hit', p => h`${p.name}: change of line<small>${p.lines}. ${p.text}</small>`);
  const railUnder = e => S.layers.riders && map.queryRenderedFeatures(e.point, { layers: ['flows-hit'] }).length > 0;   // a rider band over a road: the band's number wins
  hover('corr-hit', (p, e) => railUnder(e) ? null : h`${p.name}<small>${fmt.lakh(p.vol)} vehicles a day${p.rel > 0.001 ? ' · ' + (p.rel * 100).toFixed(1) + '% fewer in this plan' : ''}</small>`);
  hover('lines-hit', p => S.layers.riders ? null : h`${p.name}<small>${p.hint}</small>`);
  hover('lakehits', p => h`${p.name}<small>${p.text}</small>`);

  hover('gaps-n', p => h`Gap ${p.n}: ${p.dir}<small>${p.text}</small>`);
  hover('acc-hit', p => h`${p.name}<small>${p.hint}</small>`); hover('acc-end', p => h`${p.name}<small>${p.hint}</small>`);
  let handled = false; const pick = (layer, fn, skip = () => false) => map.on('click', layer, e => { if (handled || skip()) return; handled = true; setTimeout(() => handled = false, 0); fn((e.features.find(f => f.properties.ghost === false) || e.features[0]).properties); });
  map.on('mousemove', e => { if (!fx || !S.layers.trains) return; const c = map.getCanvas(); if (fx.trainNear(e.point.x, e.point.y)) c.style.cursor = 'pointer'; else if (c.style.cursor === 'pointer' && !map.queryRenderedFeatures(e.point).some(f => /hit|stations|works-icon|acc-|gaps-n|lakehits/.test(f.layer.id))) c.style.cursor = ''; });   // a train can be clicked
  // a click on a moving train: its line, opened at "The trains" (maker, signalling, how full through the day). Before the layer clicks, so it wins.
  map.on('click', e => { if (handled || !fx || !S.layers.trains) return; if (map.queryRenderedFeatures(e.point, { layers: ['stations', 'acc-end', 'gaps-n'] }).length) return; const t = fx.trainNear(e.point.x, e.point.y); if (!t) return;   // a station under the click wins handled = true; setTimeout(() => handled = false, 0);
    const ids = String(t.id).split('+').map(x => x.replace(/:.*$/, '')).filter(x => M.lineById[x]), dist = id => Math.min(...M.lineById[id].path.map(p => havKm(p[0], p[1], t.lat, t.lng)));
    const id = ids.length > 1 ? ids.reduce((a, b) => (dist(b) < dist(a) ? b : a)) : ids[0]; if (!id) return;
    select({ type: 'line', id }, false, true); requestAnimationFrame(() => document.querySelector('#trains-sec')?.scrollIntoView({ block: 'start', behavior: 'smooth' })); });
  hover('works-icon', p => h`${p.name}<small>${{ building: 'Being built', stalled: 'Stalled', open: 'Open', planned: 'Planned', night: 'Being built (night work)', past: 'Opened earlier', unknown: 'Status unclear' }[p.state] || ''} · ${S.world.year}</small>`);
  pick('works-icon', p => select({ type: p.type, id: p.id }, false, true)); pick('works-hit', p => select({ type: p.type, id: p.id }, false, true));
  pick('xlinks-hit', p => select({ type: 'station', id: p.h }, false, true));
  pick('stations', p => select(p.ghost ? { type: 'line', id: p.line } : { type: 'station', id: p.h }, false, true));
  const pickAcc = () => { select({ type: 'line', id: ACCESS.line }, false, true); requestAnimationFrame(() => document.querySelector('#access-sec')?.scrollIntoView({ block: 'start', behavior: 'smooth' })); };
  pick('acc-hit', pickAcc); pick('acc-end', pickAcc);
  pick('lines-hit', p => select({ type: 'line', id: p.id }, false, true), () => S.layers.riders); pick('flows-hit', p => select({ type: 'line', id: p.id }, false, true)); pick('ghost-hit', p => select({ type: 'line', id: p.id }, false, true)); pick('corr-hit', p => select({ type: 'corridor', id: p.id }, false, true));
  themeMarks();   // the layers above are made with the dark map's colours; set the colours of the theme in use
}

// ------------------------------------------------------------------ map data
const isOn = L => L.cat === 'open' || S.chosen.has(L.id);
function drawLines() {
  const on = [], ghost = [];
  for (const L of M.lines) {
    const sel = S.sel?.type === 'line' && S.sel.id === L.id, st = S.sc.lineStats[L.id];
    const props = { id: L.id, name: L.name, color: L.color, sel, sub: L.mode === 'sub', hint: isOn(L) ? (st ? fmt.lakh(st.board) + ' riders a day in this plan' : '') : cardHint(L) };
    if (isOn(L)) on.push(feat(props, 'LineString', slice(L.path, L._cum, 0, Math.max(0.05, L._len * L._prog))));
    if (!isOn(L) || L._prog < 1) ghost.push(feat(props, 'LineString', L.path.map(p => [p[1], p[0]])));
  }
  map.getSource('lines').setData(fc(on)); map.getSource('ghost').setData(fc(ghost));
  const band = S.layers.riders, fl = [];
  if (band) for (const l of M.links) { if (!S.sc.lineStats[l.line]) continue; const L = M.lineById[l.line], v = S.sc.linkFlow[l.i]; if (!(v > 0)) continue;
    fl.push(feat({ id: L.id, color: L.color, w: Math.min(1.6, v / FLOW_MAX), line: L.name, from: short(M.P[l.a].name), to: short(M.P[l.b].name), text: fmt.lakh(v) }, 'LineString', slice(L.path, L._cum, l.d0, l.d1))); }
  map.getSource('flows').setData(fc(fl)); for (const id of ['flows', 'flows-hit']) map.setLayoutProperty(id, 'visibility', band ? 'visible' : 'none');
  const NL = S.sel?.type === 'line' && M.lineById[S.sel.id]?.cat !== 'open' ? lineNature(D.nature, S.sel.id) : null, near = D.nature?.nearM;   // the lakes that the selected line touches or passes close to
  map.getSource('lakehits').setData(fc(NL ? NL.lakes.filter(w => w.at && (touches(w) || isClose(w))).map(w => feat({ name: lakeName(w), hit: touches(w),
    text: [w.over ? `${fmt.n(w.over)} m over the water` : '', w.buffer ? `${fmt.n(w.buffer)} m in its ${w.bufM} m buffer zone` : '', !touches(w) ? `within ${near} m for ${fmt.n(w.near)} m` : ''].filter(Boolean).join(', ') }, 'Point', [w.at[1], w.at[0]])) : []));
}
function drawStations() {
  const f = [], xf = [], maxB = VIEW.stationMax, showR = S.layers.riders;
  for (const hb of S.sc.hubs) {
    const L = M.lineById[hb.lines[0]], r = showR ? 2.2 + 5 * Math.sqrt(Math.min(1, hb.board / maxB)) : 3.2, sel = S.sel?.type === 'station' && S.sel.id === hb.h, multi = hb.lines.length > 1;
    const wf = S.layers.walk && D.stations ? stationFacts(hb.h) : null, p = { h: hb.h, name: hb.name, short: short(hb.name), board: Math.round(hb.board), color: multi ? MARK().ring : L.color, fill: multi ? MARK().fill : L.color, r9: r * 0.55, r13: r * 1.5, ghost: false, sel };
    if (wf) { p.color = GR_COL[wf.grade]; p.wk = wf.grade; }   // walking layer: the outline shows the station's walking grade
    const sp = multi ? hubSpots(M, hb) : null;
    if (!sp) { f.push(feat(p, 'Point', [hb.lng, hb.lat])); continue; }
    // a change station in more than one building: a dot for each, where it stands, and the links between them
    for (const s of sp.spots) { const one = s.lines.length === 1, own = M.P[s.plats[0]].name, k = s === sp.anchor ? 1 : 0.75;
      f.push(feat({ ...p, color: one ? M.lineById[s.lines[0]].color : MARK().ring, fill: one ? M.lineById[s.lines[0]].color : MARK().fill, r9: p.r9 * k, r13: p.r13 * k,
        short: s === sp.anchor ? p.short : own !== hb.name ? short(own) : '', ...(wf ? { color: p.color } : {}) }, 'Point', [s.lng, s.lat])); }
    const names = ls => ls.map(id => M.lineById[id].name).join(' and ');
    for (const k of sp.links) xf.push(feat({ h: hb.h, name: hb.name, dash: k.state === 'built' ? 'solid' : k.state === 'unknown' ? 'dot' : 'dash', label: linkShort(k), text: linkText(k), lines: `${names(k.from.lines)} to ${names(k.to.lines)}` }, 'LineString', [[k.from.lng, k.from.lat], [k.to.lng, k.to.lat]]));
  }
  for (const L of CAND) if (!S.chosen.has(L.id)) for (const s of L.stations) f.push(feat({ name: s.name, line: L.id, color: L.color, fill: L.color, r9: 1.2, r13: 4, ghost: true, sel: false, board: 0 }, 'Point', [s.lng, s.lat]));
  map.getSource('stations').setData(fc(f)); map.getSource('xlinks').setData(fc(xf));
  const split = xf.length > 0; if (split !== S.splitHubs) { S.splitHubs = split; drawLegend(); }
}
// Ways to reach the stations of one line (city pack: access). Drawn when the line is in the plan or selected.
// Parts in the plan are solid; when the line is selected, the parts of the other options are faint and dashed.
const PART = { walk: '#f5a524', link: '#14b8a6', shuttle: '#22c55e' };
function drawAccess() {
  if (!ACCESS || !map.getSource('access')) return;
  const L = M.lineById[ACCESS.line], sel = S.sel?.type === 'line' && S.sel.id === L.id, onIds = [...S.chosen].filter(isMeasure);
  if (!(isOn(L) && onIds.length) && !sel) { map.getSource('access').setData(fc([])); return; }
  const colorOf = k => { const m = k === 'walk' ? MEASURES.find(x => x.parts.walk) : k === 'link' ? MEASURES.find(x => x.parts.links && !x.parts.walk) || MEASURES.find(x => x.parts.links) : MEASURES.find(x => x.parts.shuttle); return m ? m.color : PART[k]; };
  const scale = L._len / (L.stations[L.stations.length - 1].d || L._len), stD = n => L.stations.find(x => x.name === n), f = [];
  const uOn = ACCESS.union(onIds), uAll = ACCESS.union(sel ? MEASURES.map(m => m.id) : onIds);
  // walkway pieces: first the faint full set, then the pieces in the plan on top
  for (const [u, ghost] of [[uAll, true], [uOn, false]]) for (const [x, y] of u.walk) { if (ghost && !sel) continue;
    f.push(feat({ kind: 'walk', ghost, color: colorOf('walk'), name: ghost ? 'Skywalk (not in your plan)' : 'Skywalk in your plan', hint: `${(y - x).toFixed(1)} km, covered, beside the viaduct` }, 'LineString', slice(L.path, L._cum, x * scale, y * scale))); }
  for (const k of ACC.links) { const on = uOn.links.has(k.station), ghost = !on; if (ghost && !(sel && uAll.links.has(k.station))) continue; const s = stD(k.station);
    const p = { ghost, color: colorOf('link'), name: `Link into ${k.place}`, label: k.place, hint: `${Math.round(k.km * 1000)} m covered bridge from ${short(k.station)} station${ghost ? ' (not in your plan)' : ''}` };
    f.push(feat({ ...p, kind: 'link' }, 'LineString', [[s.lng, s.lat], [k.end[1], k.end[0]]]), feat({ ...p, kind: 'end' }, 'Point', [k.end[1], k.end[0]])); }
  // shuttle routes: from each shuttle station to the campuses and job centres within reach (each served by its nearest station)
  const sh = [...uAll.shuttle], reach = ACC.shuttle.reachKm, places = [...ACC.links.map(k => ({ lat: k.centre[0], lng: k.centre[1], name: k.place })), ...(D.jobs || []).map(j => ({ lat: j.lat, lng: j.lng, name: j.name }))];
  for (const q of places) { let best = null; for (const n of sh) { const s = stD(n), d = havKm(s.lat, s.lng, q.lat, q.lng); if (d <= reach && d > 0.25 && (!best || d < best.d)) best = { s, n, d }; } if (!best) continue;
    const ghost = !uOn.shuttle.has(best.n); f.push(feat({ kind: 'shuttle', ghost, color: colorOf('shuttle'), name: 'Station shuttle' + (ghost ? ' (not in your plan)' : ''), hint: `${short(best.n)} to ${q.name.replace(/ \(.*/, '')}, ${best.d.toFixed(1)} km` }, 'LineString', [[best.s.lng, best.s.lat], [q.lng, q.lat]])); }
  map.getSource('access').setData(fc(f));
}
// Gaps: road travel that no metro line in the plan runs along (gaps.js). Worked out from the plan's model run, once for each run.
let gapsFor = null, gapsRes = null;
export function flyTo(lat, lng, zoom = 12.5) { if (!wide() && snap === 'full') setSnap('half'); if (map) map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), zoom), duration: 900 }); }
export function showLayer(k, on) { S.layers[k] = on; document.querySelectorAll('#layers [data-layer]').forEach(x => x.classList.toggle('on', S.layers[x.dataset.layer])); if (!map) return; if (k === 'riders') drawLines(); drawGaps(); drawWalk(); drawStations(); drawLegend(); if (k === 'gaps') renderCity(); }
export const gapsReady = () => gapsFor === S.sc;
export function gapsNow() { if (gapsFor !== S.sc) { gapsFor = S.sc; gapsRes = findGaps(M, S.sc, [...OPEN, ...[...S.chosen].filter(isLine)], 6); } return gapsRes; }
function drawGaps() {
  const vis = S.layers.gaps ? 'visible' : 'none'; for (const l of ['gaps', 'gaps-n', 'gaps-t']) map.setLayoutProperty(l, 'visibility', vis);
  if (!S.layers.gaps) { map.getSource('gaps').setData(fc([])); return; }
  const g = gapsNow(), G = g.grid, f = [], half = G.C * 0.42, dirV = [[1, 0], [Math.SQRT1_2, Math.SQRT1_2], [0, 1], [-Math.SQRT1_2, Math.SQRT1_2]];   // x east, y north
  for (const c of G.cells) { const v = c.h[c.top] / g.max; if (v < 0.08 || g.served.has(((c.gx + 2048) * 4096 + c.gy + 2048) * 4 + c.top)) continue;
    const [ux, uy] = dirV[c.top], dl = half * ux / G.kx, dp = half * uy / G.ky;
    f.push(feat({ kind: 'cell', v: Math.min(1, v) }, 'LineString', [[c.lng - dl, c.lat - dp], [c.lng + dl, c.lat + dp]])); }
  g.places.forEach((p, i) => f.push(feat({ kind: 'top', n: String(i + 1), dir: p.dir, text: `${fmt.lakh(p.v)} road journeys a day pass here, ${p.dir}. Near ${short(p.near.name)}.` }, 'Point', [p.lng, p.lat])));
  map.getSource('gaps').setData(fc(f));
}
const GR_COL = { A: '#2fa84f', B: '#8bc34a', C: '#f2c029', D: '#f08a24', E: '#e0413b' };
if (!D.stations) document.querySelector('#layers [data-layer="walk"]')?.remove();   // a city pack without stations.json has no walking layer
function drawWalk() {
  const vis = S.layers.walk ? 'visible' : 'none'; for (const l of ['walk-area', 'walk-line']) map.setLayoutProperty(l, 'visibility', vis);
  if (!S.layers.walk || !D.stations) { map.getSource('walkarea').setData(fc([])); return; }
  const area = [];
  if (S.sel?.type === 'station') { const hb = S.sc.hubs.find(x => x.h === S.sel.id), f = hb && stationFacts(hb.h);
    if (f && f.ring && f.ring.length > 2) { const ring = f.ring.map(q => [q[1], q[0]]); ring.push(ring[0]); area.push(feat({ kind: 'reach', color: GR_COL[f.grade] }, 'Polygon', [ring]));
      const c = [], kx = 111.32 * Math.cos(hb.lat * Math.PI / 180); for (let a = 0; a <= 360; a += 6) c.push([hb.lng + 0.8 * Math.cos(a * Math.PI / 180) / kx, hb.lat + 0.8 * Math.sin(a * Math.PI / 180) / 110.574]); area.push(feat({ kind: 'circle' }, 'LineString', c)); } }
  map.getSource('walkarea').setData(fc(area));
}
function drawCorridors() {
  map.getSource('corridors').setData(fc(S.imp.corridors.map((c, i) => feat({ id: c.id, name: c.name, vol: c.vol, rel: c.rel, w: 2 + 7 * Math.sqrt(c.vol / VIEW.roadMax) }, 'LineString', M.C[i].path.map(p => [p[1], p[0]])))));
  for (const l of ['corridors', 'corr-hit']) map.setLayoutProperty(l, 'visibility', S.layers.traffic ? 'visible' : 'none');
}
function drawLinks() {
  const f = [];
  if (S.layers.crowd) for (const l of M.links) { const st = S.sc.lineStats[l.line]; if (!st) continue; const L = M.lineById[l.line]; f.push(feat({ load: S.sc.linkPeak[l.i] / st.cap }, 'LineString', slice(L.path, L._cum, l.d0, l.d1))); }
  map.getSource('links').setData(fc(f)); map.setLayoutProperty('links', 'visibility', S.layers.crowd ? 'visible' : 'none');
  map.setPaintProperty('lines', 'line-opacity', S.layers.crowd ? 0.12 : 1); map.setLayoutProperty('lines-ties', 'visibility', S.layers.crowd ? 'none' : 'visible');
}
// People and jobs: coloured cells, plus one small building per cell. Both follow the world you set (growth, homes moved to stations).
const HOME = [[VIEW.pCap / 2, 'tower'], [VIEW.pCap * 3 / 14, 'block'], [VIEW.pCap / 20, 'house']], WORK = [[VIEW.jCap * 3 / 8, 'office'], [VIEW.jCap * 3 / 32, 'shop']];
function drawGrid() {
  const which = S.layers.people ? 'pop' : S.layers.jobs ? 'jobs' : null, f = [], b = [];
  if (which) { const G = M.grid, arr = which === 'pop' ? S.sc.R.cellP : S.sc.R.cellJ, cap = which === 'pop' ? VIEW.pCap : VIEW.jCap, cls = which === 'pop' ? HOME : WORK;
    for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) { const v = arr[r * G.cols + c]; if (v < cap * 0.04) continue; const n = G.north - r * G.dy, w = G.west + c * G.dx;
      f.push(feat({ v: Math.min(1, Math.sqrt(v / cap)) }, 'Polygon', [[[w, n], [w + G.dx, n], [w + G.dx, n - G.dy], [w, n - G.dy], [w, n]]]));
      const k = cls.find(x => v >= x[0]); if (k) b.push(feat({ ic: 'b-' + k[1], v: Math.round(v) }, 'Point', [w + G.dx / 2, n - G.dy * 0.8])); } }
  map.getSource('grid').setData(fc(f)); map.getSource('homes').setData(fc(b));
}
function addBuildings() {
  for (const [k, sp] of Object.entries(fx.SP.build)) { const c = document.createElement('canvas'); c.width = sp.w * 4; c.height = sp.h * 4; const g = c.getContext('2d'); g.drawImage(sp.img, 0, 0, c.width, c.height);
    map.addImage('b-' + k, g.getImageData(0, 0, c.width, c.height), { pixelRatio: 4 }); }
  map.addLayer({ id: 'homes', type: 'symbol', source: 'homes', layout: { 'icon-image': ['get', 'ic'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.26, 11, 0.5, 13, 1.1, 15, 2.2], 'icon-anchor': 'bottom', 'icon-allow-overlap': false, 'icon-padding': 0, 'symbol-sort-key': ['-', 0, ['get', 'v']] } }, 'corridors');
}
const ico = (svg, w) => { const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); return h`<img alt="" src="${iconUrl(svg)}" width="${w}" height="${Math.round(w * m[2] / m[1])}">`; };
function drawLegend() {
  const L = S.layers, ramp = 'linear-gradient(90deg,#213a5c,#2f7f8f,#e2b93b,#ff6b4a)', row = (pic, text) => h`<div class="lg"><span class="ics">${pic}</span><span>${text}</span></div>`;
  put($('#legend'), h`<details${S.legendOpen === false ? '' : ' open'}><summary>Map key</summary>
    ${L.riders && h`${row(h`<svg width="40" height="16"><path d="M1 8 H39" stroke="#b04ad8" stroke-opacity="0.5" stroke-width="2"/><path d="M14 8 H39" stroke="#b04ad8" stroke-opacity="0.5" stroke-width="7"/><path d="M27 8 H39" stroke="#b04ad8" stroke-opacity="0.5" stroke-width="14"/><path d="M1 8 H39" stroke="#b04ad8" stroke-width="1.6"/></svg>`, `Band width = riders a day on each section of line, both ways. Point at a band for the number. Bigger dot = more boardings; ${MARK().word.toLowerCase()} centre = interchange.`)}
      ${row(h`${ico(ART.person('#ef6f6c', '#c98f62', 0), 7)}${ico(ART.person('#4f8fe8', '#a9714a', 1), 7)}${ico(ART.person('#f2c029', '#e0b08a', 0), 7)}`, 'Riders on foot. More riders, more figures. Zoom in.')}`}
    ${!L.riders ? row(h`<svg width="40" height="16"><circle cx="9" cy="8" r="3.5" fill="#b04ad8"/><circle cx="27" cy="8" r="4" fill="${MARK().fill}" stroke="${MARK().ring}" stroke-width="1.6"/></svg>`, `Station. ${MARK().word} centre = interchange. Switch on Riders to size them by boardings.`) : ''}
    ${L.trains && row(h`${ico(ART.metroCoach('#b04ad8', false), 20)}${ico(ART.metroCoach('#b04ad8', true), 20)}`, 'One model = one train. Shorter gaps, more trains.')}
    ${L.traffic && h`${row(h`<span class="ramp" style="background:linear-gradient(90deg,#b8473f,#c9832e,#c9c13a,#39d98a)"></span>`, 'Road: red = no relief, green = 15% fewer vehicles.')}
      ${row(h`${MIX.scooter > 0 ? ico(document.documentElement.dataset.theme === 'light' ? ART.scooter('#d9534f', '#1b2027') : ART.scooter('#f2c029', '#e8edf5'), 11) : ''}${MIX.car > 0 ? ico(ART.car('#eef1f5'), 15) : ''}${MIX.auto > 0 ? ico(ART.auto(), 12) : ''}`, 'Vehicles follow the traffic and speed of each road: a normal day worked out from counts, not live traffic.')}`}
    ${L.crowd && row(h`<span class="ramp" style="background:linear-gradient(90deg,#3b82f6,#39d98a,#ffc857,#ff5a4d)"></span>`, UNVAL ? 'Simulated peak load, not measured crowding: blue = empty, red = over capacity.' : 'Peak load: blue = empty, red = over capacity.')}
    ${L.people && h`${row(h`<span class="ramp" style="background:${ramp}"></span>`, `People per cell (${VIEW.cellLabel}) in ${S.world.year}.`)}${row(h`${ico(ART.house(), 12)}${ico(ART.block(), 11)}${ico(ART.tower(), 10)}`, 'Low, medium, high density.')}`}
    ${L.jobs && h`${row(h`<span class="ramp" style="background:${ramp}"></span>`, 'Jobs per cell. An estimate, not a count.')}${row(h`${ico(ART.shop(), 14)}${ico(ART.office(), 10)}`, 'Some jobs, many jobs.')}`}
    ${L.walk && D.stations ? row(h`<svg width="40" height="14">${'ABCDE'.split('').map((g, i) => h`<circle cx="${4 + i * 8}" cy="7" r="3" fill="none" stroke="${GR_COL[g]}" stroke-width="2"/>`)}</svg>`, 'Street layout for walking around each station, A (green) to E (red). Click a station: its 800 m circle (dashed) and the area people can reach on foot in 800 m.') : ''}
    ${L.gaps && row(h`<svg width="40" height="12"><line x1="3" y1="9" x2="13" y2="3" stroke="#f6c453" stroke-width="2" stroke-linecap="round"/><line x1="17" y1="9" x2="27" y2="3" stroke="#f08a24" stroke-width="3" stroke-linecap="round"/><line x1="30" y1="10" x2="39" y2="2" stroke="#e0413b" stroke-width="4.5" stroke-linecap="round"/></svg>`, 'Gaps: road journeys of 5 km or more that no metro line runs along. Each stroke points the way people travel. Thicker and redder = more.')}
    ${L.works && h`${row(h`${['w-flyover-building', 'w-underpass-building', 'w-metro'].map(n => h`<img alt="" src="${workIcon(n)}" width="16" height="16">`)}`, `Being built in ${S.world.year}: flyover, underpass, metro or rail works.`)}${row(h`<img alt="" src="${workIcon('w-stalled')}" width="16" height="16"><img alt="" src="${workIcon('w-open')}" width="16" height="16"><img alt="" src="${workIcon('w-planned')}" width="16" height="16">`, 'Stalled, open by then, only planned.')}${row(h`<svg width="40" height="8"><line x1="0" y1="4" x2="40" y2="4" stroke="#ff9f1c" stroke-width="5"/><line x1="0" y1="4" x2="40" y2="4" stroke="#14171d" stroke-width="5" stroke-dasharray="3 4.5"/></svg>`, 'Striped: the stretch under works.')}${row(h`<img alt="" src="${workIcon('w-past')}" width="16" height="16">`, 'Past flyovers: click one to see what it did.')}`}
    ${S.splitHubs ? row(h`<svg width="40" height="16"><line x1="9" y1="8" x2="31" y2="8" stroke="${MARK().ring}" stroke-width="2" stroke-dasharray="3 2.5"/><circle cx="7" cy="8" r="5" fill="#2f7fe8"/><circle cx="33" cy="8" r="4" fill="#8e6bd9"/></svg>`, 'A change of line between two buildings. The line between them: solid = link built, dashed = planned or being built, dotted = a walk on the street. Zoom in for metres and minutes.') : ''}
    ${row(h`<svg width="40" height="6"><line x1="0" y1="3" x2="40" y2="3" stroke="#aab" stroke-width="2" stroke-dasharray="3 5"/></svg>`, 'Not built yet. Click a line to inspect it.')}
    ${D.nature ? row(h`<svg width="40" height="16"><circle cx="20" cy="8" r="6.5" fill="rgba(34,211,238,0.25)" stroke="#22d3ee" stroke-width="2"/></svg>`, `Click a new line: a ring marks each lake it touches or passes within ${D.nature.nearM} m of.`) : ''}
    <div class="lg tl">Time runs 60 times faster: 1 second = 1 minute. Models are not to scale.</div></details>`);
  $('#legend details').addEventListener('toggle', e => { S.legendOpen = e.target.open; });
}

// ------------------------------------------------------------------ the living layer: miniature trains, vehicles and people
// All of it is drawn from the scenario: train gaps from the model, vehicles from corridor traffic, walkers from boardings.
let fx = null;
const stKm = L => L.stations.map(s => s.d);
// two or more lines that run through each other (same trains, no change) form one service
function joinLines(order) {
  let path = [], st = [];
  order.forEach((L, i) => {
    let p = L.path, s = stKm(L); const flip = () => { p = [...p].reverse(); s = s.map(d => L._len - d).reverse(); }, gap = (a, b) => havKm(a[0], a[1], b[0], b[1]);
    if (i === 0) { const nx = order[1].path, near = q => Math.min(gap(q, nx[0]), gap(q, nx[nx.length - 1])); if (near(p[0]) < near(p[p.length - 1])) flip(); path = [...p]; st = [...s]; return; }
    const e = path[path.length - 1]; if (gap(e, p[p.length - 1]) < gap(e, p[0])) flip();
    const base = cumOf(path).pop() + gap(e, p[0]); path = path.concat(p); for (const d of s) if (base + d > st[st.length - 1] + 0.3) st.push(base + d);
  });
  const cum = cumOf(path), len = cum[cum.length - 1]; st[st.length - 1] = len; return { path, cum, len, st };
}
function buildScene() {
  if (!fx) return;
  const on = M.lines.filter(L => isOn(L) && L._prog >= 1), ids = new Set(on.map(L => L.id)), hw = id => S.sc.lineStats[id]?.headway ?? 6, services = [];
  const base = L => ({ kind: L.mode === 'sub' ? 'sub' : 'metro', color: L.color, kmh: L.kmh || PAR.metroKmh, loop: !!L.loop });
  const single = (L, headway, tag = '') => services.push({ id: L.id + tag, ...base(L), path: L.path, cum: L._cum, len: L._len, st: stKm(L), headway });
  const adj = new Map(on.map(L => [L.id, []]));
  for (const L of on) if (L.through && ids.has(L.through) && !L.loop && !M.lineById[L.through].loop) { adj.get(L.id).push(L.through); adj.get(L.through).push(L.id); }
  const seen = new Set();
  for (const L of on) {
    if (seen.has(L.id)) continue; const comp = [], stack = [L.id];
    while (stack.length) { const x = stack.pop(); if (seen.has(x)) continue; seen.add(x); comp.push(x); stack.push(...adj.get(x)); }
    const ends = comp.filter(x => adj.get(x).length === 1);
    if (comp.length === 1 || ends.length !== 2 || comp.some(x => adj.get(x).length > 2)) { for (const x of comp) single(M.lineById[x], hw(x)); continue; }
    const order = [ends[0]]; while (order.length < comp.length) { const nx = adj.get(order[order.length - 1]).find(x => !order.includes(x)); if (!nx) break; order.push(nx); }
    // through trains run the whole chain at the widest gap of its parts; a part with closer trains gets extra short runs
    const hMax = Math.max(...order.map(hw)), j = joinLines(order.map(x => M.lineById[x]));
    services.push({ id: order.join('+'), ...base(M.lineById[order[0]]), ...j, headway: hMax });
    for (const x of order) if (hw(x) < hMax - 0.05) single(M.lineById[x], 1 / (1 / hw(x) - 1 / hMax), ':short');
  }
  // Vehicles you see on a road = flow / speed (the density of traffic). Flow is the real count times the model's change
  // in this world and plan. So a slower road shows more vehicles that move more slowly: a jam.
  const slow = S.sc.R.slow, roads = S.imp.corridors.map((ci, i) => { const c = M.C[i], world = S.today.R.cv[i] > 0 ? S.ref.R.cv[i] / S.today.R.cv[i] : 1, vol = c.vol * world * (1 - ci.rel), kmh = ci.speed / slow;
    return { id: c.id, path: c.path, cum: c._cum, len: c._len, perKm: 60 * vol / VIEW.roadMax * Math.min(3, ci.speed0 / kmh), kmh, vol }; });
  const crowds = S.layers.riders ? S.sc.hubs.map(hb => ({ id: hb.h, lng: hb.lng, lat: hb.lat, n: Math.round(hb.board / 350) })) : [];
  fx.setScene({ services, roads, crowds }); fx.setShow({ trains: S.layers.trains, traffic: S.layers.traffic, people: S.layers.riders });
  if (clock) applyLive();   // the live speeds hold only for today's network and world
}
function frame(t) {
  requestAnimationFrame(frame); if (!map || document.hidden) return;
  let animating = false, done = false;
  for (const L of CAND) if (S.chosen.has(L.id) && L._prog < 1) { const p = (t - L._t0) / 1400; L._prog = p >= 1 ? 1 : ease(Math.max(0, p)); animating = true; if (L._prog >= 1) done = true; }
  if (animating) drawLines(); if (done) buildScene();   // trains start when the line is drawn to its end
  if (fx) fx.draw(t);
}

// ------------------------------------------------------------------ left panel: line cards
// How good is a line on its own? Two tests: riders for each km of track, and cost for each new rider.
// Strong: busy track (40% of today's network or more) or cheap riders. Weak: thin track and costly riders. Else fair.
// The cost limits are money, so they come from the city pack ("rating"; Bengaluru: Rs 10 lakh and Rs 25 lakh for each new rider).
export function ratingOf(m) { if (!m || UNVAL) return null; const r = m.rpk / S.refRpk; return r >= RATE.strongRpk || m.cpr <= RATE.strongCost ? 'Strong' : r < RATE.weakRpk && m.cpr > RATE.weakCost ? 'Weak' : 'Fair'; }
export function tagFor(m) { const r = ratingOf(m); return !r ? '' : h`<span class="tag ${r === 'Strong' ? 'good' : r === 'Fair' ? 'ok' : 'bad'}">${r}</span>`; }
// the cost on a card: the likely cost (or the official one, World › Count costs as)
export const costTag = L => M.costBasis() === 'likely' && L.costLikely != null ? `${fmt.cr(L.cost)} likely` : `${fmt.cr(L.cost)}${L.costEst ? ' (est.)' : ''}`;
function cardHint(L) { const m = S.marg[L.id]; return m ? `On its own: +${fmt.lakh(m.dJ)} journeys a day · ${costTag(L)}` : `${L.km} km · ${costTag(L)}`; }
const accHint = L => { if (!ACCESS || L.id !== ACCESS.line) return ''; const n = [...S.chosen].filter(isMeasure).length;   // the ways to reach its stations are in its panel
  return h`<div class="acc-hint">${n ? `${n} way${n > 1 ? 's' : ''} to reach the stations in your plan` : `${MEASURES.length} ways to reach the stations`} ›</div>`; };
const cardInner = (L, m, on) => h`<i class="sw" style="background:${L.color}"></i><div><div class="t">${L.name}${tagFor(m)}</div><div class="m">${L.km} km · ${costTag(L)}</div><div class="p">${m ? h`<b>+${fmt.lakh(m.dJ)}</b> journeys a day${UNVAL ? ' (model, unvalidated)' : h` · <b>${fmt.rider(m.cpr, 0)}</b> per new rider`}` : 'Working out the numbers…'}</div>${accHint(L)}</div><button class="sw-toggle" aria-label="Switch ${L.name} ${on ? 'off' : 'on'}"></button>`;
// The list is long, so its groups open and close. Open at the start: today's lines and the first group. A group also opens when one of
// its lines goes into the plan or is selected. The search box finds lines by name, station or status; while it has text, every group
// with a match is open and the other cards are hidden.
const GKEY = 'metroluru.groups', GROUPS = [['open', CITY.openTitle || 'Open today'], ...CATS];
const gOpen = (() => { try { const v = JSON.parse(localStorage.getItem(GKEY)); if (Array.isArray(v)) return new Set(v.filter(x => typeof x === 'string')); } catch (e) { /* none saved */ } return new Set(['open', CATS[0] && CATS[0][0]].filter(Boolean)); })();
const saveGroups = () => { try { localStorage.setItem(GKEY, JSON.stringify([...gOpen])); } catch (e) { /* private mode */ } };
const catOf = id => (M.lineById[id] && M.lineById[id].cat) || null;
export function openGroupOf(id) { const c = catOf(id); if (c && !gOpen.has(c)) { gOpen.add(c); saveGroups(); } }
let lineQ = '';
const fold = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const findText = new Map();   // line id -> the words a search looks in
const textOf = L => { let t = findText.get(L.id); if (t == null) { t = ' ' + fold([L.name, L.id, L.status, ...(L.stations || []).map(x => x.name)].join(' ')) + ' '; findText.set(L.id, t); } return t; };
const matches = L => { if (!lineQ) return true; const t = textOf(L); return lineQ.split(' ').every(w => t.includes(' ' + w)); };
function renderCards() {
  const selId = S.sel?.type === 'line' ? S.sel.id : null, q = !!lineQ;
  const groups = GROUPS.map(([cat, title]) => {
    const all = cat === 'open' ? OPEN.map(id => M.lineById[id]) : CAND.filter(l => l.cat === cat), shown = all.filter(matches);
    if (!all.length || (q && !shown.length)) return '';
    const on = cat === 'open' ? 0 : all.filter(L => S.chosen.has(L.id)).length, open = q || gOpen.has(cat);
    const info = `${q ? `${shown.length} of ` : ''}${all.length} line${all.length > 1 ? 's' : ''}${on ? ` · ${on} on` : ''}${cat === 'open' ? ` · ${M.counted.size ? 'real counts' : 'model'}` : ''}`;
    const head = h`<button class="gbtn${open ? ' open' : ''}${on ? ' has-on' : ''}" data-g="${cat}" aria-expanded="${String(open)}"${q ? ' disabled' : ''}><svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 2l4 3-4 3"/></svg><span class="gt">${title}</span><span class="gi">${info}</span></button>`;
    if (!open) return head;
    return h`${head}${shown.map(L => cat === 'open'
      ? h`<div class="card on fixed${selId === L.id ? ' sel' : ''}" data-id="${L.id}"><i class="sw" style="background:${L.color}"></i><div><div class="t">${L.name}</div><div class="m">${L.km} km · ${fmt.lakh(S.sc.lineStats[L.id].board)} a day</div></div><span class="sw-toggle"></span></div>`
      : h`<div class="card${S.chosen.has(L.id) ? ' on' : ''}${selId === L.id ? ' sel' : ''}" data-id="${L.id}">${cardInner(L, S.marg[L.id], S.chosen.has(L.id))}</div>`)}`;
  }).filter(Boolean);
  put($('#cards'), groups.length ? h`${groups}` : h`<p class="note find-none">No line matches "${lineQ}". Try a station or an area, for example Hebbal.</p>`);
}
{ const inp = $('#line-q'); if (inp) { let t = 0; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { lineQ = fold(inp.value); renderCards(); $('#cards').scrollTop = 0; }, 120); });
  inp.addEventListener('keydown', e => { if (e.key === 'Escape' && inp.value) { inp.value = ''; lineQ = ''; renderCards(); e.stopPropagation(); } }); } }
// The numbers of the cards come in one by one. Change that card only: the list does not jump and no click is lost.
function updateCard(id) { const el = document.querySelector(`#cards .card[data-id="${id}"]`), L = M.lineById[id]; if (el && L) put(el, cardInner(L, S.marg[id], S.chosen.has(id))); }
$('#cards').addEventListener('click', e => { const g = e.target.closest('.gbtn');
  if (g) { const k = g.dataset.g; if (gOpen.has(k)) gOpen.delete(k); else gOpen.add(k); saveGroups(); renderCards(); const b = document.querySelector(`#cards .gbtn[data-g="${k}"]`); if (b) b.focus(); return; }
  const c = e.target.closest('.card'); if (!c) return; const id = c.dataset.id;
  if (e.target.closest('.sw-toggle') && !c.classList.contains('fixed')) toggle(id); else select({ type: 'line', id }); });
// where the starting budget comes from: the cost of one of the ready-made plans (city.json budget.basis)
const BASIS = (() => { const b = CITY.budget, p = b && b.basis && (CITY.presets || []).find(x => x[0] === b.basis); return p && b.start ? { name: p[0] } : null; })();
function renderBudget() {
  const spent = S.imp.cost, cap = S.budget, over = cap && spent > cap;
  put($('#budget'), h`<div class="budget-row"><span>Spent <b class="num" style="color:var(--ink)">${fmt.cr(spent)}</b>${cap ? ' of' : ''}</span><select id="budget-sel" aria-label="Budget">${budgetOptions().map(([v, t]) => v === cap ? h`<option value="${v}" selected>${t}</option>` : h`<option value="${v}">${t}</option>`)}</select></div><div class="bar${over ? ' over' : ''}"><i style="width:${cap ? Math.min(100, spent / cap * 100) : 0}%"></i></div>${over && h`<span style="color:var(--bad)">Over budget. Switch a line off.</span>`}${BASIS ? h`<p class="budget-why">One budget for metro and suburban rail. ${budgetLabel(budgetStart())} is about the ${M.costBasis() === 'likely' ? 'likely ' : ''}cost of the ${BASIS.name.toLowerCase()} (${fmt.cr(basisCost())}${M.costBasis() === 'likely' ? `; official ${fmt.cr(basisCost('official'))}` : ''}).</p>` : ''}`);
  $('#budget-sel').onchange = e => { S.budget = +e.target.value; renderBudget(); renderMissions(); };
}
// ready-made plans: [name, [line ids]], or [name, '*'] for all lines
const PRESETS = (CITY.presets || [['Today', []], ['Everything', '*']]).map(([name, ids]) => [name, ids === '*' ? CAND.map(l => l.id) : ids.filter(id => M.lineById[id] && M.lineById[id].cat !== 'open')]);
put($('#presets'), h`${PRESETS.map((p, i) => h`<button class="chip" data-i="${i}">${p[0]}</button>`)}`);
$('#presets').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b || S.playing) return; setChosen(PRESETS[+b.dataset.i][1]); tab('city', false); toast(PRESETS[+b.dataset.i][0]); });

// ------------------------------------------------------------------ state changes
function setChosen(ids) { const now = performance.now(); for (const L of CAND) { const was = S.chosen.has(L.id), will = ids.includes(L.id); if (will && !was) { L._prog = 0; L._t0 = now; } if (!will) L._prog = 0; } S.chosen = new Set(ids); recompute(); }
export function toggle(id) {
  if (S.playing) return; const ids = new Set(S.chosen), notes = [];
  if (isMeasure(id)) {   // a measure that helps people reach the stations: it needs its line; measures of one group replace each other
    if (ids.has(id)) ids.delete(id);
    else { ids.add(id); const g = ACCESS.byId[id].group; for (const o of MEASURES) if (o.id !== id && g && o.group === g && ids.has(o.id)) { ids.delete(o.id); notes.push(`It replaces ${o.name}.`); }
      const add = []; let r = ACCESS.line; while (r && !ids.has(r)) { ids.add(r); add.push(M.lineById[r].name); r = M.lineById[r].requires; } if (add.length) notes.push(`Also added ${add.join(', ')}: the stations are on it.`); }
    if (notes.length) toast(notes.join(' ')); setChosen([...ids]); return;
  }
  const L = M.lineById[id];
  if (ids.has(id)) { const drop = x => { ids.delete(x); for (const o of CAND) if (ids.has(o.id) && o.requires === x) { notes.push(o.name); drop(o.id); } }; drop(id); const msg = notes.length ? ['Also removed ' + notes.join(', ') + '. It starts from this line.'] : [];
    const gone = ACCESS && !ids.has(ACCESS.line) ? [...ids].filter(isMeasure) : []; if (gone.length) { gone.forEach(x => ids.delete(x)); msg.push(`Also removed ${gone.map(x => ACCESS.byId[x].name).join(', ')}: ${gone.length > 1 ? 'they need' : 'it needs'} ${M.lineById[ACCESS.line].name}.`); }
    if (msg.length) toast(msg.join(' ')); }
  else { ids.add(id); let r = L.requires; while (r && !ids.has(r)) { ids.add(r); notes.push(M.lineById[r].name); r = M.lineById[r].requires; } if (notes.length) toast('Also added ' + notes.join(', ') + '. This line starts from it.'); }
  setChosen([...ids]); if (ids.has(id)) select({ type: 'line', id }, false);
}
export function select(sel, fly = true, show = fly) {
  if (show && !wide() && snap === 'peek') { snap = 'half'; if (map) map.setPadding(mapPad()); springTo(snapY('half')); }   // phone: open the sheet half way; the map makes room at once, so the fly below fits the free part
  if (sel.type === 'line') openGroupOf(sel.id); S.sel = sel; tab('detail', show); renderDetail(); renderCards(); if (!map) return; drawLines(); drawStations(); drawAccess(); drawWalk(); drawWorks(map);
  if (fly && (sel.type === 'work' || sel.type === 'pastwork')) { const w = sel.type === 'work' ? M.works.find(x => x.id === sel.id) : null; if (w) map.easeTo({ center: [w.at[1], w.at[0]], zoom: Math.max(map.getZoom(), 13.2), duration: 900 }); }
  if (fly && sel.type === 'line') { const L = M.lineById[sel.id], b = new maplibregl.LngLatBounds(); L.path.forEach(p => b.extend([p[1], p[0]])); map.fitBounds(b, { duration: 900, maxZoom: 12.5, padding: 40 }); }
}
function recompute() {
  S.sc = S.chosen.size ? M.scenario([...OPEN, ...S.chosen], S.world, S.ref) : S.ref; S.imp = M.impact(S.sc, S.ref);
  renderCards(); renderBudget(); renderKpis(); renderCity(); renderDetail(); renderMissions(); renderWorld();
  if (map) { drawLines(); drawStations(); drawAccess(); drawGaps(); drawWalk(); drawCorridors(); drawLinks(); drawGrid(); drawWorks(map); if (S.layers.works) drawLegend(); buildScene(); }
  drawSendState(); syncHash();   // the page address always holds the plan, so a copied link opens the same plan
}
// Set a whole plan at once (from a shared link or from "the people's plan"): the lines, and the world.
// world = null keeps the world as it is. A world object replaces it (an empty object means today).
export function setPlan(ids, world) {
  for (const id of ids || []) if (isLine(id)) openGroupOf(id);   // a plan from a link: show its lines in the list
  const set = new Set(), groups = new Set(); for (const id of ids) { if (isMeasure(id)) continue; let L = M.lineById[id]; if (!L || L.cat === 'open') continue; set.add(id); while (L.requires && !set.has(L.requires)) { set.add(L.requires); L = M.lineById[L.requires]; } }
  for (const id of ids) { if (!isMeasure(id) || set.has(id)) continue; const g = ACCESS.byId[id].group; if (g && groups.has(g)) continue; if (g) groups.add(g); set.add(id);   // one measure of a group
    let r = ACCESS.line; while (r && !set.has(r)) { set.add(r); r = M.lineById[r].requires; } }
  if (world) { const next = { ...WORLD0, ...world }; next.growth = growthOf(next.year, next.path); if (Object.keys(next).some(k => next[k] !== S.world[k])) { S.world = next; S.ref = M.scenario(OPEN, S.world); S.refRpk = S.ref.journeys / S.ref.km; computeMarginals(true); } }
  setChosen([...set]);
}
// count the likely or the official cost of each line: the budget, the cards, the cost per new rider and the plan total follow
export function setCostBasis(b) { const before = budgetOptions(), was = M.costBasis(); if (M.setCostBasis(b) === was) return;
  const i = before.findIndex(o => o[0] === S.budget); S.budget = i >= 0 ? budgetOptions()[i][0] : budgetStart();   // the same choice in the new money
  for (const [id, m] of Object.entries(S.marg)) { const L = M.lineById[id]; if (L && m) m.cpr = L.cost * M.costUnit / Math.max(1, m.dJ); }
  recompute(); }
export function setWorld(w) { S.world = { ...S.world, ...w }; if ('year' in w || 'path' in w) S.world.growth = growthOf(S.world.year, S.world.path);   // the year and the growth path set how much the city has grown
  S.ref = M.scenario(OPEN, S.world); S.refRpk = S.ref.journeys / S.ref.km; computeMarginals(true); recompute(); }
// room that the panels take from the map, so that the city stays in the free part of the screen
const wide = () => innerWidth > 860;
function mapPad() { const top = V.zen ? 0 : $('#top').offsetHeight + 12;
  if (wide()) return { left: V.zen || !V.left ? 0 : 350, right: V.zen || !V.right ? 0 : 364, top, bottom: V.zen ? 0 : 50 };
  if (side()) return { left: V.zen ? 0 : sheetEl.getBoundingClientRect().width + 8, right: 0, top: V.zen ? 0 : top + 40, bottom: 0 };
  return { left: 0, right: 0, top: V.zen ? 0 : top + 40, bottom: V.zen ? 0 : Math.max(0, innerHeight - snapY(snap)) + 8 }; }   // below the clock and "Layers", above the sheet
// ------------------------------------------------------------------ hide and show the panels
// V.top: the numbers at the top. V.left, V.right: the side panels (wide screens). V.zen: all panels hidden, map only.
// The choice is kept in this browser. On a medium screen the right panel starts hidden, so the map has room.
const VKEY = 'metroluru.view', V = (() => { try { const v = JSON.parse(localStorage.getItem(VKEY)); if (v && typeof v === 'object') return { top: v.top !== false, left: v.left !== false, right: v.right !== false, zen: false }; } catch (e) { /* none kept */ }
  return { top: true, left: true, right: !(innerWidth > 860 && innerWidth <= 1180), zen: false }; })();
function applyView() { const b = document.body.classList; b.toggle('no-top', !V.top); b.toggle('no-left', !V.left); b.toggle('no-right', !V.right); b.toggle('zen', V.zen);
  const t = $('#btn-top'); t.textContent = V.top ? '▴︎' : '▾︎'; t.title = V.top ? 'Hide the numbers (T)' : 'Show the numbers (T)'; t.setAttribute('aria-expanded', String(V.top));
  document.body.style.setProperty('--pt', ($('#top').offsetHeight + 24) + 'px'); }
export function setView(ch) { Object.assign(V, ch); applyView(); try { localStorage.setItem(VKEY, JSON.stringify({ top: V.top, left: V.left, right: V.right })); } catch (e) { /* private mode */ }
  if (map) { map.resize(); map.easeTo({ padding: mapPad(), duration: 300 }); } }
if (innerHeight < 900 || innerWidth <= 1180) S.legendOpen = false;   // the map key starts folded where room is short
new ResizeObserver(() => document.body.style.setProperty('--chipH', $('#layers').offsetHeight + 'px')).observe($('#layers'));   // the map key sits above the layer buttons, which can wrap onto two rows
applyView(); new ResizeObserver(() => { applyView(); if (typeof sheetResize === 'function' && !wide() && sheetDrag.id == null) { placeSheet(snapY(snap)); sheetVars(); } if (map) map.setPadding(mapPad()); }).observe($('#top'));
// interchange stations and the ring of a selected station: they must stand out on both base maps
const MARK = () => document.documentElement.dataset.theme === 'light'
  ? { fill: '#ffffff', ring: '#182230', word: 'White', text: '#182230', halo: '#ffffff', works: '#8a4b00', past: '#5b6b80' }
  : { fill: '#0b0f17', ring: '#ffffff', word: 'Dark', text: '#e8edf5', halo: '#0b0f17', works: '#ffd9a8', past: '#e8edf5' };
function themeMarks() { if (!map || !map.getLayer('stations')) return; const k = MARK(), paint = (id, p, v) => { if (map.getLayer(id)) map.setPaintProperty(id, p, v); };
  paint('stations', 'circle-stroke-color', ['case', ['get', 'sel'], k.ring, ['get', 'color']]);
  paint('station-labels', 'text-color', k.text); paint('station-labels', 'text-halo-color', k.halo);   // names: dark on light, light on dark
  paint('acc-label', 'text-color', k.text); paint('acc-label', 'text-halo-color', k.halo); paint('acc-end', 'circle-stroke-color', k.halo);
  paint('works-icon', 'text-color', k.works); paint('works-icon', 'text-halo-color', k.halo); paint('works-past', 'line-color', k.past);
  for (const id of ['xlinks-solid', 'xlinks-dash', 'xlinks-dot']) paint(id, 'line-color', k.ring); paint('xlinks-halo', 'line-color', k.halo); paint('xlinks-label', 'text-color', k.text); paint('xlinks-label', 'text-halo-color', k.halo);
  drawStations(); drawLegend(); }
const themeButton = $('#btn-theme');
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.title = `Switch to ${theme === 'light' ? 'dark' : 'light'} mode`; themeButton.setAttribute('aria-label', themeButton.title);   // the icon (sun or moon) follows the theme in style.css
  themeButton.setAttribute('aria-pressed', String(theme === 'light'));
  try { localStorage.setItem('metroluru.theme', theme); } catch (e) { /* theme still works for this page */ }
  setBaseMap(theme); themeMarks();
}
setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
themeButton.onclick = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
$('#btn-top').onclick = () => setView({ top: !V.top });
// phone: the six numbers sit in one row that scrolls sideways; this button opens them all (two rows of three, with their notes)
{ const b = $('#btn-kpis'), KK = 'metroluru.kpisOpen', set = open => { document.body.classList.toggle('kpis-open', open); b.setAttribute('aria-expanded', String(open)); b.title = open ? 'Show fewer numbers' : 'Show all numbers'; b.setAttribute('aria-label', b.title); try { localStorage.setItem(KK, open ? '1' : '0'); } catch (e) { /* private mode */ } };
  let open = false; try { open = localStorage.getItem(KK) === '1'; } catch (e) { /* private mode */ } set(open); b.onclick = () => set(!document.body.classList.contains('kpis-open')); }
$('#open-left').onclick = () => setView({ left: true }); $('#open-right').onclick = () => setView({ right: true }); $('#btn-panels').onclick = () => setView({ zen: false });
document.querySelectorAll('.tabs .fold').forEach(b => { b.onclick = () => setView({ [b.dataset.fold]: false }); });
// On a phone one sheet at the bottom shows one of five panes (Lines, World, City, Selected, Missions). On a wide screen both panels show.
function sheet(name) { document.body.dataset.sheet = name; document.querySelectorAll('#mtabs button').forEach(b => b.classList.toggle('on', b.dataset.sheet === name)); }
function pane(name) { document.querySelectorAll('#ltabs button[data-pane]').forEach(x => x.classList.toggle('on', x.dataset.pane === name)); $('#pane-lines').hidden = name !== 'lines'; $('#pane-world').hidden = name !== 'world'; sheet(name); }
document.querySelector('#ltabs').addEventListener('click', e => { const b = e.target.closest('button[data-pane]'); if (b) pane(b.dataset.pane); });
// show = false: change the tab of the right panel, but do not pull the phone sheet away from what the person is doing
export function tab(name, show = true) { document.querySelectorAll('#tabs button[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === name)); for (const t of ['city', 'detail', 'missions']) $('#tab-' + t).hidden = t !== name;
  if (show) { sheet(name); if (wide() && !V.right && !V.zen) setView({ right: true }); else if (!wide() && snap === 'peek') setSnap('half'); } }   // a click on the map opens a hidden right panel
// a tap on the open pane's own button folds the sheet down, to see more of the map; a tap on any button brings it back up
$('#mtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || sheetDrag.moved) return; const n = b.dataset.sheet, same = b.classList.contains('on');
  if (n === 'lines' || n === 'world') pane(n); else tab(n);
  setSnap(same ? (snap === 'peek' ? 'half' : 'peek') : snap === 'peek' ? 'half' : snap); });
// ------------------------------------------------------------------ the phone sheet: drag it between three heights
// peek: only the tabs show, the map has the screen. half: the default. full: up to the numbers at the top.
// It follows the finger 1:1, and on release it springs to the height the flick was heading for (momentum projection),
// starting at the finger's speed. A drag or a spring can be caught at any time. Wide screens: none of this applies.
let snap = 'half', sheetY = 0, sheetAnim = 0;
const sheetEl = $('#sheet'), PEEK = 74, reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sheetTop = () => $('#top').getBoundingClientRect().bottom + 8;                 // the sheet's highest point: just under the numbers
const side = () => !wide() && innerWidth > innerHeight && innerHeight < 500;   // a phone on its side: the sheet is a panel at the left (style.css), not dragged
const sabProbe = Object.assign(document.createElement('div'), { style: 'position:fixed;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom)' }); document.body.appendChild(sabProbe);
const safeBottom = () => parseFloat(getComputedStyle(sabProbe).paddingBottom) || 0;   // the home bar on phones without a button
function snapY(name) { const H = innerHeight, top = sheetTop(), peek = H - PEEK - safeBottom();
  return name === 'full' ? top : name === 'peek' ? peek : Math.round(Math.min(peek - 140, Math.max(top + 120, H * 0.5))); }
// each frame moves only the sheet; the rest (scroll room, the things above the sheet) follows when it comes to rest
function placeSheet(y) { sheetY = y; sheetEl.style.transform = side() ? '' : `translate3d(0,${y}px,0)`; }
function sheetVars() { const top = sheetTop(), y = side() ? innerHeight : sheetY, ss = sheetEl.style, bs = document.documentElement.style;
  ss.setProperty('--sheetH', (innerHeight - top) + 'px'); ss.setProperty('--hid', (side() ? 0 : Math.max(0, y - top)) + 'px');
  bs.setProperty('--vis', Math.max(0, innerHeight - y) + 'px'); bs.setProperty('--mapH', Math.max(0, y - top) + 'px'); }
function settle() { document.body.dataset.snap = snap; sheetVars(); if (!map) return; const p = mapPad(), c = map.getPadding();
  if (['top', 'bottom', 'left', 'right'].some(k => Math.abs((p[k] || 0) - (c[k] || 0)) > 1)) map.easeTo({ padding: p, duration: reduceMotion.matches ? 0 : 350 }); }
// a critically damped spring (no overshoot); a little bounce only after a flick
function springTo(target, v0 = 0, bounce = false) {
  cancelAnimationFrame(sheetAnim);
  if (reduceMotion.matches) { placeSheet(target); settle(); return; }
  const w = 2 * Math.PI / 0.32, z = bounce ? 0.82 : 1; let x = sheetY - target, v = v0, last = performance.now();
  const step = t => { let dt = Math.min(0.05, (t - last) / 1000); last = t;
    while (dt > 0) { const h = Math.min(dt, 1 / 240); v += (-w * w * x - 2 * z * w * v) * h; x += v * h; dt -= h; }
    if (Math.abs(x) < 0.5 && Math.abs(v) < 20) { placeSheet(target); settle(); return; }
    placeSheet(target + x); sheetAnim = requestAnimationFrame(step); };
  sheetAnim = requestAnimationFrame(step);
}
export function setSnap(name, v0 = 0) { if (wide() || side()) return; snap = name; springTo(snapY(name), v0); }
// drag from the handle or the tab row. A move of 8 px or more is a drag; less is a tap on a tab.
const sheetDrag = { id: null, y0: 0, s0: 0, moved: false, hist: [] };
function sheetDown(e) { if (wide() || side() || e.button > 0) return; cancelAnimationFrame(sheetAnim); Object.assign(sheetDrag, { id: e.pointerId, y0: e.clientY, s0: sheetY, moved: false, hist: [[e.timeStamp, e.clientY]] }); }
function sheetMove(e) { const d = sheetDrag; if (d.id !== e.pointerId) return; const dy = e.clientY - d.y0;
  if (!d.moved) { if (Math.abs(dy) < 8) return; d.moved = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ } }
  const lo = snapY('full'), hi = snapY('peek'), raw = d.s0 + dy, band = (o, dim) => (o * dim * 0.55) / (dim + 0.55 * Math.abs(o));   // past the ends it gives, but less and less
  placeSheet(raw < lo ? lo - band(lo - raw, innerHeight) : raw > hi ? hi + band(raw - hi, innerHeight) : raw);
  d.hist.push([e.timeStamp, e.clientY]); if (d.hist.length > 6) d.hist.shift(); }
function sheetUp(e) { const d = sheetDrag; if (d.id !== e.pointerId) return; d.id = null; if (!d.moved) return;
  const [t0, y0] = d.hist[0], [t1, y1] = d.hist[d.hist.length - 1], v = t1 > t0 ? (y1 - y0) / (t1 - t0) * 1000 : 0;   // px a second
  const end = sheetY + (v / 1000) * 0.996 / (1 - 0.996);                                                               // where the flick is heading
  const ok = ['peek', 'half', 'full'].filter(n => Math.abs(v) < 300 || (v < 0 ? snapY(n) <= sheetY + 1 : snapY(n) >= sheetY - 1));   // a flick never goes back against itself
  snap = (ok.length ? ok : ['peek', 'half', 'full']).reduce((a, b) => Math.abs(snapY(b) - end) < Math.abs(snapY(a) - end) ? b : a);
  springTo(snapY(snap), v, Math.abs(v) > 600); setTimeout(() => { d.moved = false; }, 0); }
for (const el of [$('#grab'), $('#mtabs')]) { el.addEventListener('pointerdown', sheetDown); el.addEventListener('pointermove', sheetMove); el.addEventListener('pointerup', sheetUp); el.addEventListener('pointercancel', sheetUp); }
$('#grab').addEventListener('click', () => setSnap(snap === 'peek' ? 'half' : snap === 'half' ? 'full' : 'half'));
function sheetResize() { if (wide()) return; cancelAnimationFrame(sheetAnim); placeSheet(snapY(snap)); settle(); }
addEventListener('resize', sheetResize); if (window.visualViewport) visualViewport.addEventListener('resize', sheetResize);
if (!wide()) { placeSheet(snapY(snap)); sheetVars(); } document.body.dataset.snap = snap;
// "Layers" on a phone: the layer buttons and the map key in one box
$('#btn-layers').onclick = () => { const o = !document.body.classList.contains('layers-open'); document.body.classList.toggle('layers-open', o); $('#btn-layers').setAttribute('aria-expanded', String(o)); if (o) { const d = $('#legend details'); if (d) d.open = true; } };
$('#map').addEventListener('pointerdown', () => { if (document.body.classList.contains('layers-open')) { document.body.classList.remove('layers-open'); $('#btn-layers').setAttribute('aria-expanded', 'false'); } });
sheet('lines');
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) tab(b.dataset.tab); });
$('#layers').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !map) return;
  if (b.id === 'btn-hide') { setView({ zen: true }); return; }
  if (b.id === 'btn-tilt') { const p = map.getPitch() > 5; map.easeTo({ pitch: p ? 0 : 52, bearing: p ? 0 : -18, duration: 900 }); b.classList.toggle('on', !p); return; }
  const k = b.dataset.layer; S.layers[k] = !S.layers[k]; if (k === 'people' && S.layers[k]) S.layers.jobs = false; if (k === 'jobs' && S.layers[k]) S.layers.people = false;
  document.querySelectorAll('#layers [data-layer]').forEach(x => x.classList.toggle('on', S.layers[x.dataset.layer]));
  if (k === 'riders') drawLines(); drawStations(); drawCorridors(); drawLinks(); drawGrid(); drawGaps(); drawWalk(); drawWorks(map); drawLegend(); buildScene(); if (k === 'gaps') renderCity(); });

// The same world with no metro at all. One extra model run, kept until the world changes.
let noMetroFor = null, noMetroImp = null;
function noMetro() { if (noMetroFor !== S.ref) { noMetroFor = S.ref; noMetroImp = OPEN.length ? M.impact(S.ref, M.scenario([], S.world, S.ref)) : null; } return noMetroImp; }
export const isToday = () => Object.keys(WORLD0).every(k => S.world[k] === WORLD0[k]);
// ------------------------------------------------------------------ top numbers
const shown = {};
function tween(el, key, to, f) { const from = shown[key] ?? to, t0 = performance.now(); shown[key] = to; if (from === to) { el.textContent = f(to); return; }
  const step = t => { if (shown[key] !== to) return; const p = Math.min(1, (t - t0) / 600); el.textContent = f(from + (to - from) * ease(p)); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function renderKpis() {
  const sc = S.sc, any = S.chosen.size > 0, base = any ? null : noMetro(), im = base || S.imp;   // no lines picked: what the open network already does, against a city with no metro
  const K = [
    ['Journeys a day', 'j', sc.journeys, v => fmt.lakh(v), any ? `${fmt.sign(im.dJ)}${fmt.lakh(Math.abs(im.dJ))} from your lines` : isToday() ? (FITTED ? 'Model, fitted to real counts' : 'Model, not fitted to counts yet') : 'In the world you set', any ? 'good' : ''],
    ['Network', 'km', sc.km, v => v.toFixed(0) + ' km', `${sc.hubs.length} stations`, ''],
    ['Vehicle trips off the road', 'veh', im.vehTrips, v => fmt.lakh(v), any ? (S.world.longRun ? 'a day, long run' : 'a day, first years') : "a day, by today's metro", ''],
    ['Exhaust PM2.5', 'pm', -im.pmKg, v => (v < -0.5 ? '−' : '') + Math.abs(v).toFixed(0) + ' kg', `a day · NOx −${fmt.n(im.noxKg)} kg`, im.pmKg > 0 ? 'good' : ''],
    ['Net CO₂', 'co2', im.netCo2, v => (v > 0.5 ? '+' : v < -0.5 ? '−' : '') + Math.abs(v).toFixed(0) + ' t', im.netCo2 > 0 ? 'more a day. See City tab.' : im.netCo2 < 0 ? 'a day saved' : 'a day', im.netCo2 > 0 ? 'bad' : im.netCo2 < 0 ? 'good' : ''],
    ['Cost per new rider', 'cpr', any && !UNVAL ? im.costPerRider || 0 : 0, v => v ? fmt.rider(v, 1) : '–', UNVAL ? (any ? `Not shown. Total ${fmt.cr(im.cost)}` : 'Not shown: model not validated') : any ? `Total ${fmt.cr(im.cost)}` : 'Already built. Add a line', ''],
  ];
  if (!$('#kpis').children.length) put($('#kpis'), h`${K.map(k => h`<div class="kpi"><div class="k">${k[0]}</div><div class="v" id="kpi-${k[1]}"></div><div class="s" id="kpis-${k[1]}"></div></div>`)}`);
  for (const k of K) { tween($('#kpi-' + k[1]), k[1], k[2], k[3]); const s = $('#kpis-' + k[1]); s.textContent = k[4]; s.className = 's ' + k[5]; }
}
let toastT; export function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }

// ------------------------------------------------------------------ each line on its own (for the cards)
// 30 or more model runs after each change of the world. A background worker does them, so the map keeps moving.
// Without a worker (old browser, small phone, blocked script) the page does them itself in small steps.
let margRun = 0, worker = null, workerOff = false;
function gotMarginal(id, m) { const L = M.lineById[id]; if (L) m.cpr = L.cost * M.costUnit / Math.max(1, m.dJ); S.marg[id] = m;   // the worker counts the likely cost: follow the basis of the page
  updateCard(id); if (S.sel?.type === 'line' && (S.sel.id === id || (isMeasure(id) && S.sel.id === ACCESS.line))) renderDetail(); if (isMeasure(id) && map) drawAccess(); }
function marginalsDone() { renderCards(); if (map) drawLines(); renderMissions(); }
function startWorker() {
  if (worker || workerOff) return;
  if (typeof Worker === 'undefined' || (navigator.deviceMemory && navigator.deviceMemory < 4) || new URLSearchParams(location.search).has('noworker')) { workerOff = true; return; }   // the worker holds a second copy of the model: not on a phone with little memory
  try { worker = new Worker(new URL('./sim-worker.js', import.meta.url), { type: 'module' }); } catch (e) { workerOff = true; worker = null; return; }
  const fail = () => { if (workerOff) return; workerOff = true; try { worker.terminate(); } catch (e) { /* already gone */ } worker = null; computeMarginals(); };   // go on without the worker
  worker.onerror = fail; worker.onmessageerror = fail;
  worker.onmessage = e => { const d = e.data || {}; if (d.type === 'error') fail(); else if (d.job !== margRun) return; else if (d.type === 'marginal') gotMarginal(d.id, d.m); else if (d.type === 'done') marginalsDone(); };
  worker.postMessage({ type: 'init', city: CITY_ID, root: ROOT, gzip: GZ });
}
function computeMarginals(redo) {
  const run = ++margRun; if (redo) S.marg = {};
  const todo = [...CAND.map(L => L.id), ...MEASURES.map(m => m.id)].filter(id => !S.marg[id]); startWorker();
  if (worker) { worker.postMessage({ type: 'marginals', job: run, world: { ...S.world }, ids: todo }); return; }
  const cache = new Map(), step = () => { if (run !== margRun) return; const id = todo.shift(); if (!id) { marginalsDone(); return; } const L = M.lineById[id];
    gotMarginal(id, L ? marginalOf(M, OPEN, L, S.world, S.ref, cache) : measureMarginalOf(M, OPEN, id, S.world, S.ref, cache)); setTimeout(step, 0); };
  setTimeout(step, 30);
}

// ------------------------------------------------------------------ run the years
const yearOf = L => +(String(L.target).match(/(?:19|20|21)\d\d/) || [0])[0];
$('#btn-play').onclick = async () => {
  if (S.playing || !map) return; const plan = [...S.chosen].filter(isLine).map(id => M.lineById[id]), meas = [...S.chosen].filter(isMeasure); if (!plan.length) { toast('Switch on some lines first. Or pick a preset.'); return; }
  const dated = plan.filter(yearOf).sort((a, b) => yearOf(a) - yearOf(b)); let y = Math.max(YEAR0 + 7, ...dated.map(yearOf));
  const rest = plan.filter(l => !yearOf(l)).sort((a, b) => (S.marg[b.id]?.rpk || 0) - (S.marg[a.id]?.rpk || 0));
  const order = dated.map(L => [yearOf(L), L]); for (const L of rest) { y += 1; order.push([y, L]); }
  for (let pass = 0; pass < 3; pass++) for (const o of [...order]) if (o[1].requires) { const i = order.findIndex(x => x[1].id === o[1].requires), j = order.indexOf(o); if (i > j) { const yr = order[i][0]; const [it] = order.splice(i, 1); it[0] = Math.min(yr, o[0]); order.splice(j, 0, it); } }
  S.playing = true; $('#btn-play').disabled = true; const yr = $('#year'); yr.hidden = false; yr.textContent = String(YEAR0); setChosen([]); tab('city', false); if (!wide()) setSnap('peek');   // phone: fold the sheet, so the lines can be seen opening map.easeTo({ center: MAPV.center, zoom: (MAPV.zoom ?? 10.5) - 0.4, duration: 800 });
  const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(900); const ids = [];
  for (const [yy, L] of order) { yr.textContent = yy; const before = S.sc.journeys, with_ = ACCESS && L.id === ACCESS.line ? meas : []; ids.push(L.id, ...with_); setChosen([...ids]);   // measures at the stations open with their line
    toast(`${yy}: ${L.name} opens${with_.length ? ', with ' + with_.map(x => ACCESS.byId[x].name.toLowerCase()).join(' and ') : ''}. +${fmt.lakh(S.sc.journeys - before)} journeys a day.`, 2300); await wait(2300); }
  yr.hidden = true; S.playing = false; $('#btn-play').disabled = false; toast(`Done. ${fmt.lakh(S.sc.journeys)} journeys a day for ${fmt.cr(S.imp.cost)}. Your grade is in the City tab. Happy with it? Send your plan.`, 6000);
};
$('#btn-about').onclick = () => { renderAbout(); $('#about').hidden = false; };
$('#about-x').onclick = () => $('#about').hidden = true;
$('#about').addEventListener('click', e => { if (e.target.id === 'about') $('#about').hidden = true; });
addEventListener('keydown', e => { if (e.key === 'Escape') $('#about').hidden = true; });

// ------------------------------------------------------------------ keyboard shortcuts
const KEYS = [['Panels'], ['H', 'Hide or show all panels (map only)'], ['T', 'Hide or show the numbers at the top'], ['[', 'Hide or show the left panel'], [']', 'Hide or show the right panel'],
  ['Go to'], ['L', 'Lines'], ['W', 'World'], ['C', 'City'], ['S', 'Selected'], ['M', 'Missions'], ['D', 'Data and model'],
  ['Map'], ['1 to 6', 'Riders, road traffic, trains, people, jobs, crowding'], ['7', '3D tilt'], ['8', 'Road works (flyovers and underpasses being built)'], ['R', 'Back to the whole city'], ['+ −', 'Zoom (click the map first)'],
  ['Time of day'], ['K', 'Open the clock'], ['N', 'Run the day (one day in about a minute)'],
  ['Plan'], ['P', 'Run the years'], ['Esc', 'Close a window'], ['?', 'This list']];
function openKeys() { put($('#dlg-body'), h`<h2>Keyboard shortcuts</h2><div class="keys">${KEYS.map(k => k.length === 1 ? h`<h4>${k[0]}</h4>` : h`<span><kbd>${k[0]}</kbd></span><span>${k[1]}</span>`)}</div><div class="acts"><button class="btn" id="keys-tour">Take the tour</button></div>`); $('#dlg').hidden = false; $('#dlg-x').focus({ preventScroll: true }); $('#keys-tour').onclick = () => { $('#dlg').hidden = true; startTour(); }; }
$('#btn-keys').onclick = openKeys;
const LAYER_KEYS = ['riders', 'traffic', 'trains', 'people', 'jobs', 'crowd'];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const t = e.target; if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName))) return;   // typing or a slider: leave the keys alone
  const k = e.key, modal = !$('#about').hidden || !$('#dlg').hidden;
  if (k === '?') { e.preventDefault(); if (!modal) openKeys(); return; }
  if (k === 'Escape') { if (V.zen && !modal) setView({ zen: false }); return; }
  if (modal) return;
  const go = fn => { e.preventDefault(); fn(); }, lk = k.toLowerCase();
  if (lk === 'h') return go(() => setView({ zen: !V.zen }));
  if (lk === 't') return go(() => setView({ top: !V.top, zen: false }));
  if (k === '[') return go(() => setView({ left: !V.left, zen: false }));
  if (k === ']') return go(() => setView({ right: !V.right, zen: false }));
  if (lk === 'l' || lk === 'w') return go(() => { pane(lk === 'l' ? 'lines' : 'world'); if (snap === 'peek') setSnap('half'); setView({ left: true, zen: false }); });
  if (lk === 'c' || lk === 's' || lk === 'm') return go(() => { tab({ c: 'city', s: 'detail', m: 'missions' }[lk]); if (snap === 'peek') setSnap('half'); setView({ right: true, zen: false }); });
  if (lk === 'd') return go(() => $('#btn-about').click());
  if (lk === 'p') return go(() => $('#btn-play').click());
  if (clock && lk === 'n') return go(() => clock.run());
  if (clock && lk === 'k') return go(() => $('#clk-t').click());
  if (lk === 'r') return go(() => { if (map) map.easeTo({ center: MAPV.center, zoom: MAPV.zoom ?? 10.5, pitch: 0, bearing: 0, duration: 800 }); $('#btn-tilt').classList.remove('on'); });
  if (k >= '1' && k <= '6') return go(() => document.querySelector(`#layers [data-layer="${LAYER_KEYS[+k - 1]}"]`).click());
  if (k === '7') return go(() => $('#btn-tilt').click());
  if (k === '8') return go(() => document.querySelector('#layers [data-layer="works"]').click());
});

// ------------------------------------------------------------------ the clock
// It opens on the date and time now in the city. Trains, road vehicles and walking people on the map follow the hour.
// The numbers in the top bar stay "a day": the model works with whole days.
let clock = null, liveT = 0, clockShow = () => {};
// Live road speeds (TomTom, stored once an hour by the server: server/traffic.js). Used only while the clock is live and the
// map shows today: no new lines and the World as it is. Then each road's vehicles move at the speed measured now.
// OFF: TomTom's terms forbid storing results and serving them to many users (research/tomtom.md). Needs a written licence.
const LIVE_ROADS = false;
async function loadLive() {
  if (!LIVE_ROADS) return;
  if (Date.now() - liveT < 9 * 60000) return; liveT = Date.now();
  try { const r = await fetch(`${API}/traffic/now?city=${encodeURIComponent(CITY_ID)}`, { headers: { Accept: 'application/json' } }); if (!r.ok) return;
    const j = await r.json(); if (!j || !j.at || !Array.isArray(j.roads)) return;
    S.live = { at: +j.at, roads: new Map(j.roads.filter(x => x && typeof x.id === 'string' && x.speed > 0 && x.free > 0).map(x => [x.id, { speed: +x.speed, free: +x.free, closed: !!x.closed }])) };
    applyLive(); if (S.sel?.type === 'corridor') renderDetail(); if (clock) clockShow({ ...clock.state(), f: clock.factors() });
  } catch (e) { /* no live speeds: the model's roads stay */ }
}
const liveOn = () => !!(clock && clock.state().live && S.live && Date.now() - S.live.at < 3 * 3600000 && !S.chosen.size && isToday());
function applyLive() {
  if (!fx) return;
  if (!liveOn()) { fx.setLive(null); return; }
  const ratio = {}; S.imp.corridors.forEach(c => { const l = S.live.roads.get(c.id); if (l && c.speed > 0) ratio[c.id] = Math.max(0.1, Math.min(4, l.speed / c.speed)); });
  fx.setLive(ratio);
}
export const liveRoad = id => liveOn() ? S.live.roads.get(id) || null : null;
function startClock() {
  const day = CITY.day; if (!day || !fx) return;
  const box = $('#clock'), pop = $('#clk-pop'), r = $('#clk-r'); let wasRunning = null;
  clock = createClock(day, clockShow = c => {
    fx.setDay(c.f);
    $('#clk-d').textContent = c.live ? c.date + ' ·' : (c.weekend ? 'Weekend' : 'Weekday') + ' ·'; $('#clk-h').textContent = timeText(c.min);
    box.classList.toggle('live', c.live); box.classList.toggle('night', !c.f.open); if (wasRunning !== c.running) { wasRunning = c.running; put($('#clk-run'), c.running ? h`❚❚<span class="lg-only"> Pause</span>` : h`▶︎<span class="lg-only"> Run the day</span>`); $('#clk-run').setAttribute('aria-pressed', String(c.running)); }
    if (document.activeElement !== r) r.value = String(Math.round(c.min / 15) * 15 % 1440);
    document.querySelectorAll('#clk-pop [data-dow]').forEach(b => b.classList.toggle('on', (b.dataset.dow === '0') === c.weekend));
    if (c.live) loadLive(); applyLive();
    const riders = S.sc.journeys * c.f.share * (c.weekend ? day.weekend.metro : 1);
    const lv = liveOn() ? S.imp.corridors.map(x => ({ x, l: S.live.roads.get(x.id) })).filter(o => o.l && !M.C.find(d => d.id === o.x.id).outer).sort((a, b) => a.l.speed / a.l.free - b.l.speed / b.l.free)[0] : null;
    $('#clk-l').textContent = lv ? `Live roads (TomTom, ${timeText(cityMin(S.live.at))}): slowest is ${lv.x.name}, ${lv.l.speed} km/h (free flow ${lv.l.free}).` : '';
    $('#clk-s').textContent = c.f.open ? `This hour: about ${fmt.lakh(riders)} metro journeys. Road traffic at ${Math.round(c.f.road * 100)}% of the peak hour. ${c.f.trains < 1 ? 'Fewer trains than in the peak.' : 'Trains as often as in the peak.'}` : 'No metro trains now. They run from about 5 am to 11 pm. Roads are quiet.';
  }, { freeOverPeak: PAR.freeFlowKmh / PAR.peakKmh });
  box.hidden = false;
  $('#clk-t').onclick = () => { const open = pop.hidden; pop.hidden = !open; $('#clk-t').setAttribute('aria-expanded', String(open)); };
  $('#clk-run').onclick = () => clock.run();
  r.oninput = () => clock.set(+r.value);
  document.querySelectorAll('#clk-pop [data-dow]').forEach(b => { b.onclick = () => clock.set(clock.state().min, +b.dataset.dow); });
  $('#clk-now').onclick = () => clock.live();
}

// ------------------------------------------------------------------ start
S.sc = S.ref; S.imp = M.impact(S.sc, S.ref);
renderCards(); renderBudget(); renderKpis(); renderCity(); renderDetail(); renderMissions(); renderWorld(); drawLegend(); initSubmit();
initMap().then(async () => { fx = await createFx(map, M.lines, { mix: MIX }); if (DEBUG) window._fx = fx; addBuildings(); map.on('move', () => fx.draw(performance.now())); startClock();
  const shared = readHash(); if (shared && (shared.ids.length || Object.keys(shared.world).length)) { const today = isToday(); setPlan(shared.ids, shared.world); if (today && isToday()) computeMarginals(); toast('This link holds a plan. Change it as you like.', 4000); } else { recompute(); computeMarginals(); }
  // a plan link pasted into the address bar of the open page
  addEventListener('hashchange', () => { if (S.playing || location.hash === planHash()) return; const sh = readHash() || { ids: [], world: {} }; setPlan(sh.ids, sh.world); toast('Plan loaded from the link.'); }); requestAnimationFrame(frame); $('#loading').classList.add('gone'); registerWebMcp(); maybeStartTour(); addPortals(map, ids => { setPlan(ids, null); tab('city', false); toast('The same money, spent on rail.', 3500); }); })
  .catch(e => { $('#loading-msg').textContent = 'The map did not load: ' + e.message; console.error(e); });
if (DEBUG) { window._S = S; window._M = M; }
