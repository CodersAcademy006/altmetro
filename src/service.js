// More or fewer trains? For each line and hour: how full the busiest part of the line is, against what its trains can carry.
//  Demand: real counts where the pack has them (hourly.json: every trip put on its route, Aug 2025), else the model's peak hour spread
//  over the day with the city's hourly shape (city.json day.metro). In a plan, the real counts are scaled by the model's change on that line.
//  Supply: trains an hour from the line's timetable (city.json service) times what one train carries (full = about 6 people per m2 standing).
// Advice: "more trains" where the busiest part is over full; "fewer trains" where it is under a third full and the gap could grow
// without passing the city's longest gap. Holds no city facts.

export const HOURS = [...Array(19)].map((_, i) => i + 5);   // 05:00 to 23:00

// the gap between trains (minutes) on a line in an hour, from city.json service; null when no trains run then
export function gapAt(svc, h) {
  if (!svc) return null; if (svc.hours && svc.hours[h] != null) return svc.hours[h] || null;
  if (h < (svc.first ?? 5) || h > (svc.last ?? 23)) return null;
  return (svc.peakHours || []).includes(h) ? svc.peak : svc.off;
}

// one line in a scenario: 24 hours of { demand (people an hour, busiest part, busier way), cap, load, gap, dir }
// M: model, sc: scenario, today: today's scenario, D: data (hourly, city), id: line id
export function lineDay(M, sc, today, D, id) {
  const city = D.city || {}, SV = city.service || {}, svc = (SV.lines || {})[id] || null, L = M.lineById[id], st = sc.lineStats[id]; if (!L || !st) return null;
  const real = D.hourly && D.hourly.lines && D.hourly.lines[id], shape = (city.day && city.day.metro) || null, shapeMax = shape ? Math.max(...shape) : 1;
  const TR = city.trains && city.trains.lines && city.trains.lines[id], trainCap = (TR && TR.cap) || L.trainCap || (L.mode === 'sub' ? M.PAR.subTrainCapacity : M.PAR.trainCapacity);   // what one train carries: the pack's train facts first
  // in a plan, real loads change as much as the model's peak load on the line changes
  const base = today && today.lineStats[id], scale = real && base && base.phpdt > 0 ? st.phpdt / base.phpdt : 1;
  const out = [];
  for (let h = 0; h < 24; h++) {
    let demand, dir = null, from = null, to = null;
    if (real) { const H = real.hours[h], k = H.dirs[0].max >= H.dirs[1].max ? 0 : 1; demand = H.dirs[k].max * scale; dir = real.towards[k]; from = H.dirs[k].from; to = H.dirs[k].to; }
    else demand = shape ? st.phpdt * shape[h] / shapeMax : (h >= 7 && h <= 21 ? st.phpdt * 0.6 : 0);
    const wf = (L.mode === 'sub' ? sc.world.subFreq : sc.world.freq) || 1, tg = svc ? gapAt(svc, h) : null;   // the World tab's train frequency changes the timetable too
    const gap = svc ? (tg ? tg / wf : null) : (h >= 6 && h <= 22 ? st.headway * (shape && shape[h] >= 0.8 * shapeMax ? M.PAR.peakHeadwayFactor : 1) : null);
    const cap = gap ? trainCap * 60 / gap : 0;
    out.push({ h, demand, gap, cap, load: cap ? demand / cap : (demand > 0 ? Infinity : 0), dir, from, to });
  }
  return { id, real: !!real, scale, trainCap, svc, hours: out };
}

// advice for one line: hours that need more trains (and the gap that would carry them), and hours that could run fewer
export function advise(day, rules = {}) {
  const R = { full: 1, low: 1 / 3, target: 0.85, maxGap: 10, minGap: 2, ...rules }, more = [], fewer = [];
  for (const x of day.hours) { if (!x.gap || !(x.demand > 0)) continue;
    if (x.load > R.full) more.push({ ...x, need: Math.max(R.minGap, Math.floor(60 * day.trainCap * R.target / x.demand * 2) / 2) });
    else if (x.load < R.low && x.gap < R.maxGap) { const g = Math.min(R.maxGap, Math.floor(60 * day.trainCap * 0.6 / Math.max(1, x.demand))); if (g > x.gap) fewer.push({ ...x, could: g }); } }
  const run = day.hours.filter(x => x.gap && x.demand > 0), peak = run.length ? run.reduce((a, b) => (b.load > a.load ? b : a)) : null;   // hours with trains only
  const verdict = more.length ? 'more' : fewer.length >= 4 ? 'fewer' : 'ok';
  return { more, fewer, peak, verdict, rules: R };
}

// hours as text: [8, 9, 10, 17, 18] -> "8 to 11 am and 5 to 7 pm"
export function hoursText(hs) {
  const t = h => { const x = h % 24; return x === 0 ? ['12', 'midnight'] : x === 12 ? ['12', 'noon'] : x < 12 ? [String(x), 'am'] : [String(x - 12), 'pm']; }, runs = [];
  for (const h of [...hs].sort((a, b) => a - b)) { const r = runs[runs.length - 1]; if (r && h === r[1] + 1) r[1] = h; else runs.push([h, h]); }
  return runs.map(([a, b]) => { const s = t(a), e = t(b + 1); return s[1] === e[1] && (s[1] === 'am' || s[1] === 'pm') ? `${s[0]} to ${e[0]} ${e[1]}` : `${s.join(' ')} to ${e.join(' ')}`; }).join(' and ');
}
