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
