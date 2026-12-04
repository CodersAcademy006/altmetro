// Where the Pune model's riders come from: station-to-station flows, station ends and jobs near each line.  node scripts/pune_trace.mjs
import fs from 'node:fs';
import { readCity, cityUrl } from './load.mjs';
import { createModel } from '../src/model.js';
const { D, skim } = readCity('pune', { calibrated: false }), CAL = JSON.parse(fs.readFileSync(cityUrl('pune', 'calibration.json'), 'utf8'));
const M = createModel(D, skim, CAL), km = (a, b, c, d) => Math.hypot((a - c) * 110.574, (b - d) * 105.5);
const lines = D.lines.filter(l => l.cat === 'open'), lineOf = n => lines.filter(l => l.stations.some(s => s.name === n)).map(l => l.id).join('+');
const k = v => (v / 1000).toFixed(1) + 'k';
// jobs and people within 1.5 km of each line, and of any line
const Z = D.zones.zones, totJ = Z.reduce((s, z) => s + z[3], 0), totP = Z.reduce((s, z) => s + z[2], 0);
for (const l of lines) { const near = Z.filter(z => l.stations.some(s => km(z[0], z[1], s.lat, s.lng) < 1.5));
  console.log(l.id.padEnd(7), 'within 1.5 km: people', k(near.reduce((s, z) => s + z[2], 0)), 'jobs', k(near.reduce((s, z) => s + z[3], 0))); }
console.log('city: people', k(totP), 'jobs', k(totJ));
for (const on of [['purple', 'aqua'], ['purple', 'aqua', 'pink']]) {
  const sc = M.scenario(on), { nH, flow } = sc.R, name = sc.hubs.map(h => h.name), F = [];
  for (let s = 0; s < nH; s++) for (let t = 0; t < nH; t++) { const v = 2 * flow[s * nH + t]; if (v > 0) F.push([v, s, t]); }
  F.sort((a, b) => b[0] - a[0]);
  const by = {}; for (const [v, s, t] of F) { const key = [lineOf(name[s]), lineOf(name[t])].sort().join(' <> '); by[key] = (by[key] || 0) + v; }
  console.log('\n== ' + on.join('+'), 'journeys', k(sc.journeys), Object.fromEntries(Object.entries(sc.lineStats).map(([i, x]) => [i, k(x.board)])));
  console.log('journeys by the lines of their end stations:', Object.entries(by).sort((a, b) => b[1] - a[1]).map(([a, v]) => `${a} ${k(v)}`).join('; '));
  console.log('top flows (both ways):', F.slice(0, 12).map(([v, s, t]) => `${name[s]} -> ${name[t]} ${k(v)}`).join('; '));
  console.log('top stations (board, jobs, people, changes):');
  for (const h of [...sc.hubs].sort((a, b) => b.board - a.board).slice(0, 12)) console.log('  ', h.name.padEnd(48), lineOf(h.name).padEnd(12), k(h.board), k(h.jobs), k(h.pop), k(h.xfer));
}
