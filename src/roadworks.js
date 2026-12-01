// Road works on the map: flyovers and underpasses being built (and past flyovers, with what they did).
// Their state follows the year in the World tab: being built, stalled, or open. Data: cities/<id>/roadworks.json.
import { S, M, D, OPEN } from './core.js';

const COLOR = { cleared: '#39d98a', building: '#ff9f1c', stalled: '#a3a9b5', open: '#7cdcff', planned: '#c9a7ff', night: '#ff9f1c', unknown: '#a3a9b5' };
const fc = f => ({ type: 'FeatureCollection', features: f }), ll = p => [p[1], p[0]];
export const PAST = D.roadworks?.past || [];
export const stateOf = w => M.workState(w, S.world.year, S.world.longRun, new Set([...OPEN, ...S.chosen]));

// ---- map badges: a dark round badge with a coloured ring and a small picture of the work
const badge = (ring, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="80" height="80"><circle cx="20" cy="20" r="17.5" fill="#0d121b" stroke="${ring}" stroke-width="3"/>${body}</svg>`;
const stripes = (x, y, w, h, a = '#ff9f1c', b = '#14171d') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${a}"/>${Array.from({ length: Math.ceil(w / 4) }, (_, i) => `<path d="M${x + i * 4},${y + h} l${h * 0.8},-${h} h2 l-${h * 0.8},${h} z" fill="${b}"/>`).join('')}`;
const ICONS = {
  // a flyover being built: deck on two piers, a crane over it
  'w-flyover-building': badge('#ff9f1c', `<path d="M8,24 H32" stroke="#e8edf5" stroke-width="2.6" stroke-linecap="round"/><path d="M13,24 V31 M27,24 V31" stroke="#c9d1dc" stroke-width="2.4"/><path d="M22,22 V9 H31 M22,9 L15,13" stroke="#ffb84d" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M29,9 V14" stroke="#ffb84d" stroke-width="1"/><rect x="27.5" y="14" width="3" height="2.2" fill="#ffb84d"/>${stripes(9, 27.5, 9, 3)}`),
  // an underpass being built: a road dipping into an arch, a barricade
  'w-underpass-building': badge('#ff9f1c', `<path d="M8,21 Q20,13 32,21" stroke="#c9d1dc" stroke-width="2.4" fill="none"/><path d="M12,30 Q20,20 28,30" fill="#1f2632" stroke="#e8edf5" stroke-width="2"/>${stripes(10, 9.5, 20, 4)}`),
  // stalled: a barricade with a pause sign
  'w-stalled': badge('#a3a9b5', `${stripes(9, 22, 22, 5, '#a3a9b5', '#14171d')}<path d="M12,27 V31 M28,27 V31" stroke="#a3a9b5" stroke-width="2"/><rect x="15.5" y="9" width="3.2" height="9" rx="1" fill="#e8edf5"/><rect x="21.3" y="9" width="3.2" height="9" rx="1" fill="#e8edf5"/>`),
  // open in the year you set: the finished deck and a tick
  'w-open': badge('#7cdcff', `<path d="M7,25 H33" stroke="#e8edf5" stroke-width="2.6" stroke-linecap="round"/><path d="M12,25 V31 M28,25 V31" stroke="#c9d1dc" stroke-width="2.4"/><path d="M13,15 L18,20 L27,10" stroke="#39d98a" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  // planned only: a dashed outline of a deck
  'w-planned': badge('#c9a7ff', `<path d="M8,22 H32" stroke="#c9a7ff" stroke-width="2.4" stroke-dasharray="3 2.4" stroke-linecap="round"/><path d="M13,22 V30 M27,22 V30" stroke="#c9a7ff" stroke-width="2" stroke-dasharray="2.2 2"/><circle cx="20" cy="12.5" r="3.4" fill="none" stroke="#e8edf5" stroke-width="1.6"/><path d="M20,10.8 V12.7 L21.3,13.6" stroke="#e8edf5" stroke-width="1.3" fill="none"/>`),
  // a past flyover: a plain white deck
  'w-past': badge('#e8edf5', `<path d="M7,22 H33" stroke="#e8edf5" stroke-width="2.6" stroke-linecap="round"/><path d="M12,22 V30 M28,22 V30" stroke="#c9d1dc" stroke-width="2.4"/><path d="M9,22 Q20,12 31,22" stroke="#8fa3c0" stroke-width="1.4" fill="none"/>`),
  // metro or rail works on a road: barricade with an M
  'w-metro': badge('#ff9f1c', `${stripes(8, 23, 24, 5)}<path d="M11,28 V32 M29,28 V32" stroke="#ff9f1c" stroke-width="2"/><path d="M13.5,19 V9.5 L20,15.5 L26.5,9.5 V19" stroke="#e8edf5" stroke-width="2.4" fill="none" stroke-linejoin="round"/>`),
};
export const workIcon = name => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ICONS[name]);
const iconOf = (kind, state) => state === 'past' ? 'w-past' : state === 'open' || state === 'cleared' ? 'w-open' : state === 'stalled' ? 'w-stalled' : state === 'planned' || state === 'unknown' ? 'w-planned' : kind === 'metro' ? 'w-metro' : kind === 'underpass' ? 'w-underpass-building' : 'w-flyover-building';

export async function addWorksLayers(map) {
  map.addSource('works', { type: 'geojson', data: fc([]) }); map.addSource('works-pts', { type: 'geojson', data: fc([]) });
  const z = (a, b) => ['interpolate', ['linear'], ['zoom'], 9, a, 14, b];
  // the path of the work: hazard stripes while it is built (an orange line with dark dashes on it), grey stripes when stalled, a plain glow when open
  map.addLayer({ id: 'works-past', type: 'line', source: 'works', filter: ['==', ['get', 'state'], 'past'], layout: { 'line-cap': 'round', visibility: 'none' }, paint: { 'line-color': '#e8edf5', 'line-width': z(1.5, 4), 'line-opacity': 0.5 } });
  map.addLayer({ id: 'works-glow', type: 'line', source: 'works', filter: ['in', ['get', 'state'], ['literal', ['open', 'cleared']]], layout: { 'line-cap': 'round', visibility: 'none' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(6, 14), 'line-blur': 6, 'line-opacity': 0.45 } });
  map.addLayer({ id: 'works-line', type: 'line', source: 'works', filter: ['!=', ['get', 'state'], 'past'], layout: { 'line-cap': 'butt', visibility: 'none' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(3.5, 9) } });
  map.addLayer({ id: 'works-stripe', type: 'line', source: 'works', filter: ['in', ['get', 'state'], ['literal', ['building', 'stalled', 'night']]], layout: { 'line-cap': 'butt', visibility: 'none' }, paint: { 'line-color': '#14171d', 'line-width': z(3.5, 9), 'line-dasharray': [0.6, 0.9] } });
  map.addLayer({ id: 'works-icon', type: 'symbol', source: 'works-pts', layout: { visibility: 'none', 'icon-image': ['get', 'icon'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 12, 0.68, 15, 0.9], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-sort-key': ['case', ['get', 'sel'], 0, 1],
    'text-field': ['step', ['zoom'], '', 12, ['get', 'short']], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 2.4], 'text-anchor': 'top', 'text-optional': true }, paint: { 'text-color': '#ffd9a8', 'text-halo-color': '#0b0f17', 'text-halo-width': 1.4, 'icon-opacity': ['case', ['get', 'sel'], 1, 0.95] } });
  map.addLayer({ id: 'works-hit', type: 'line', source: 'works', layout: { visibility: 'none' }, paint: { 'line-width': 16, 'line-opacity': 0 } });
  await Promise.all(Object.keys(ICONS).map(name => new Promise(res => { const img = new Image(); img.onload = () => { if (!map.hasImage(name)) map.addImage(name, img, { pixelRatio: 2 }); res(); }; img.onerror = res; img.src = workIcon(name); })));
}

export function drawWorks(map) {
  if (!map.getSource('works')) return;
  const on = !!S.layers.works, sel = S.sel?.type === 'work' || S.sel?.type === 'pastwork' ? S.sel.id : null, lines = [], pts = [];
  for (const w of M.works) { if (w.phase === 'future') continue; const st = stateOf(w), color = COLOR[st.state] || COLOR.unknown, props = { id: w.id, type: 'work', name: w.name, state: st.state, color, icon: iconOf(w.kind, st.state), sel: sel === w.id, short: w.name.split(/[(,]/)[0].replace(/ (flyover|underpass|elevated corridor|grade separator)$/i, '') };
    for (const p of w.path) lines.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: p.map(ll) } });
    pts.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: ll(w.at) } }); }
  for (const p of PAST) { const props = { id: p.id, type: 'pastwork', name: p.name, state: 'past', color: '#e8edf5', icon: 'w-past', past: true, sel: sel === p.id, short: p.name.split(/[(,]/)[0] };
    for (const l of p.path) lines.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: l.map(ll) } });
    if (p.at) pts.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: ll(p.at) } }); }
  map.getSource('works').setData(fc(lines)); map.getSource('works-pts').setData(fc(pts));
  for (const id of ['works-past', 'works-glow', 'works-line', 'works-stripe', 'works-icon', 'works-hit']) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
}
