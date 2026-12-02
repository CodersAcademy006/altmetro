// What one line does on its own, in a given world: the numbers on the line cards.
// Used by the page (app.js) and by the background worker (sim-worker.js), so both give the same numbers.
// cache: a Map that holds the "before" runs, so that lines that start from the same line share one run.
export function marginalOf(M, OPEN, L, world, ref, cache) {
  const req = []; let r = L.requires; while (r && !req.includes(r) && M.lineById[r]) { req.push(r); r = M.lineById[r].requires; }   // a line that starts from another line needs that line first
  const key = req.join('+'); let base = ref;
  if (req.length) { base = cache && cache.get(key); if (!base) { base = M.scenario([...OPEN, ...req], world, ref); if (cache) cache.set(key, base); } }
  const sc = M.scenario([...OPEN, ...req, L.id], world, ref), dJ = Math.max(0, sc.journeys - base.journeys);
  return { dJ, rpk: dJ / L.km, cpr: L.cost * M.costUnit / Math.max(1, dJ), board: sc.lineStats[L.id].board };
}
// What one measure that helps people reach the stations does on its own (model.js: access), in a given world: the numbers on its switch.
// It is measured with its line built (and the lines that line needs), against that line without the measure.
export function measureMarginalOf(M, OPEN, id, world, ref, cache) {
  const A = M.access; if (!A || !A.isMeasure(id)) return null;
  const req = []; let r = A.line; while (r && !req.includes(r) && M.lineById[r]) { req.push(r); r = M.lineById[r].requires; }
  const key = req.join('+'); let base = cache && cache.get(key); if (!base) { base = M.scenario([...OPEN, ...req], world, ref); if (cache) cache.set(key, base); }
  const sc = M.scenario([...OPEN, ...req, id], world, ref), dJ = Math.max(0, sc.journeys - base.journeys), cost = A.cost([id]);
  return { dJ, cost: cost[1], costLo: cost[0], costHi: cost[2], cpr: cost[1] * M.costUnit / Math.max(1, dJ), lineGain: (sc.lineStats[A.line]?.board || 0) - (base.lineStats[A.line]?.board || 0),
    vehTrips: M.impact(sc, base).vehTrips };
}
