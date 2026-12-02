// Background worker: works out what each line does on its own (30 or more model runs after each change of the world).
// The page stays smooth while this runs. The worker loads the same city pack and builds its own copy of the model.
import { createModel } from './model.js';
import { loadCity } from './city.js';
import { marginalOf, measureMarginalOf } from './marginal.js';

let M = null, OPEN = null, ready = null, job = 0;
const pause = () => new Promise(r => setTimeout(r, 0));   // lets a newer request in between two lines

self.onmessage = async e => {
  const d = e.data || {};
  if (d.type === 'init') {
    ready = loadCity(d.city, d.root, { gzip: !!d.gzip }).then(p => { M = createModel(p.D, p.skim, p.CAL); OPEN = M.lines.filter(l => l.cat === 'open').map(l => l.id); })
      .catch(err => { self.postMessage({ type: 'error', message: String((err && err.message) || err) }); });
    return;
  }
  if (d.type !== 'marginals') return;
  const mine = job = d.job; await ready; if (!M || job !== mine) return;
  try {
    const ref = M.scenario(OPEN, d.world), cache = new Map();
    for (const id of d.ids) { if (job !== mine) return; const L = M.lineById[id], m = L ? marginalOf(M, OPEN, L, d.world, ref, cache) : measureMarginalOf(M, OPEN, id, d.world, ref, cache); if (m) self.postMessage({ type: 'marginal', job: mine, id, m }); await pause(); }
    if (job === mine) self.postMessage({ type: 'done', job: mine });
  } catch (err) { self.postMessage({ type: 'error', message: String((err && err.message) || err) }); }
};
