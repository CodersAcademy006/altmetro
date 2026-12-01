// Road works on the map: flyovers and underpasses being built (and past flyovers, with what they did).
// Their state follows the year in the World tab: being built, stalled, or open. Data: cities/<id>/roadworks.json.
import { S, M, D } from './core.js';

const COLOR = { building: '#ff9f1c', stalled: '#a3a9b5', open: '#7cdcff', planned: '#c9a7ff', night: '#ff9f1c', unknown: '#a3a9b5' };
const fc = f => ({ type: 'FeatureCollection', features: f }), ll = p => [p[1], p[0]];
export const PAST = D.roadworks?.past || [];
export const stateOf = w => M.workState(w, S.world.year, S.world.longRun);

export function addWorksLayers(map) {
  map.addSource('works', { type: 'geojson', data: fc([]) }); map.addSource('works-pts', { type: 'geojson', data: fc([]) });
  const z = (a, b) => ['interpolate', ['linear'], ['zoom'], 9, a, 14, b];
  map.addLayer({ id: 'works-past', type: 'line', source: 'works', filter: ['==', ['get', 'past'], true], layout: { 'line-cap': 'round', visibility: 'none' }, paint: { 'line-color': '#e8edf5', 'line-width': z(1.5, 4), 'line-opacity': 0.55 } });
  map.addLayer({ id: 'works-line', type: 'line', source: 'works', filter: ['!=', ['get', 'past'], true], layout: { 'line-cap': 'butt', visibility: 'none' }, paint: { 'line-color': ['get', 'color'], 'line-width': z(3, 8), 'line-dasharray': [1.4, 0.8] } });
  map.addLayer({ id: 'works-dot', type: 'circle', source: 'works-pts', layout: { visibility: 'none' }, paint: { 'circle-radius': z(5, 9), 'circle-color': '#0b0f17', 'circle-stroke-width': ['case', ['get', 'sel'], 3.5, 2.2], 'circle-stroke-color': ['get', 'color'] } });
  map.addLayer({ id: 'works-label', type: 'symbol', source: 'works-pts', minzoom: 12, layout: { visibility: 'none', 'text-field': ['get', 'short'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-offset': [0, 1.3], 'text-anchor': 'top', 'text-optional': true }, paint: { 'text-color': '#ffd9a8', 'text-halo-color': '#0b0f17', 'text-halo-width': 1.4 } });
  map.addLayer({ id: 'works-hit', type: 'line', source: 'works', layout: { visibility: 'none' }, paint: { 'line-width': 16, 'line-opacity': 0 } });
}

export function drawWorks(map) {
  if (!map.getSource('works')) return;
  const on = !!S.layers.works, sel = S.sel?.type === 'work' || S.sel?.type === 'pastwork' ? S.sel.id : null, lines = [], pts = [];
  for (const w of M.works) { const st = stateOf(w), color = COLOR[st.state] || COLOR.unknown, props = { id: w.id, type: 'work', name: w.name, state: st.state, color, sel: sel === w.id, short: w.name.split(/[(,]/)[0].replace(/ (flyover|underpass|elevated corridor|grade separator)$/i, '') };
    for (const p of w.path) lines.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: p.map(ll) } });
    pts.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: ll(w.at) } }); }
  for (const p of PAST) { const props = { id: p.id, type: 'pastwork', name: p.name, state: 'past', color: '#e8edf5', past: true, sel: sel === p.id, short: p.name.split(/[(,]/)[0] };
    for (const l of p.path) lines.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: l.map(ll) } });
    if (p.at) pts.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: ll(p.at) } }); }
  map.getSource('works').setData(fc(lines)); map.getSource('works-pts').setData(fc(pts));
  for (const id of ['works-past', 'works-line', 'works-dot', 'works-label', 'works-hit']) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
}
