// Make cities/bengaluru/roadworks.json: unfinished flyovers and underpasses with their paths, phases and traffic impact,
// and past flyovers with what they did. Run:  node scripts/flyover-impact.mjs && node scripts/build-roadworks.mjs
// Inputs: research/flyovers/projects.json (facts, by hand from the research notes), research/flyovers/osm-flyovers.json (paths, OpenStreetMap).
import fs from 'node:fs';
import { impact } from './flyover-impact.mjs';
const R = f => JSON.parse(fs.readFileSync(new URL('../research/flyovers/' + f, import.meta.url), 'utf8'));
const P = R('projects.json'), osm = R('osm-flyovers.json').elements, NOW = new Date('2026-12-01');
const byId = new Map(osm.map(e => [e.id, e])), byName = new Map(); for (const e of osm) { const n = e.tags.name; if (n) (byName.get(n) || byName.set(n, []).get(n)).push(e); }
const line = e => e.geometry.map(g => [+g.lat.toFixed(5), +g.lon.toFixed(5)]);
const r1 = v => +v.toFixed(1);
const works = P.projects.map(p => { const r = impact(p, P.params), years = p.start ? Math.max(0, (NOW - new Date(p.start + '-01')) / 3.156e10) : 0, lost = r.extraDuringVehHoursADay * 300 * years;
  return { id: p.id, name: p.name, kind: p.kind, road: p.road, status: p.status, phase: p.phase, start: p.start || null, target: p.target || null, cost: p.cost || null, note: p.note || null, news: p.news || [],
    sources: p.sources || [], corridor: p.corridor, at: p.at, approxPosition: !!p.approxPosition, path: (p.osmWays || []).map(id => byId.get(id)).filter(Boolean).map(line),
    impact: { before: r1(r.before.perVehMin), building: r1(r.during.perVehMin), opened: r1(r.opened.perVehMin), longRun: r1(r.longRun.perVehMin), longNoBuild: r1(r.longNoBuild.perVehMin),
      divertedPerHour: r.during.divertedPerHour, junctionRelief: r.junctionReliefAtOpening, nextSignalDelayFactor: r1(1 + r.downstreamChangeAtOpening), yearsUnderWork: r1(years),
      lostVehicleHoursSoFar: Math.round(lost), lostValueCrore: Math.round(lost * 244 / 1e7) } }; });
const past = P.past.map(p => { const es = p.osm.flatMap(n => byName.get(n) || []), path = es.map(line), mid = path.length ? path[Math.floor(path.length / 2)][0] : null;
  return { id: p.id, name: p.name, opened: p.opened, cost: p.cost, evidence: p.evidence, sources: p.sources, at: mid, path }; });
// ---- metro building works on roads. A metro line that runs along a road corridor takes road space while it is built:
// an elevated line takes the median (lanes each way) along the stretch; an underground line takes a box at each station.
// The stretches are found from the line and corridor paths (within 120 m). Lanes lost, years and dates: research/metro-works.md.
const D = JSON.parse(fs.readFileSync(new URL('../cities/bengaluru/data.json', import.meta.url), 'utf8')), MW = P.metroWorks || {};
const KX = 111.32 * Math.cos(13 * Math.PI / 180), KY = 110.574, kmOf = (a, b) => Math.hypot((a[0] - b[0]) * KY, (a[1] - b[1]) * KX);
const segDist = (p, a, b) => { const ax = a[1] * KX, ay = a[0] * KY, bx = b[1] * KX, by = b[0] * KY, px = p[1] * KX, py = p[0] * KY, dx = bx - ax, dy = by - ay, t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const metroWorks = [];
for (const L of D.lines) { if (L.cat === 'open' || L.mode === 'sub') continue;   // suburban lines run on railway land: they cross roads, not along them
  // a line that is partly underground (tunnelKm: [from, to] km along its path) gets one works zone for each part on a road
  const cum = [0]; for (let i = 1; i < L.path.length; i++) cum.push(cum[i - 1] + kmOf(L.path[i - 1], L.path[i]));
  const inTunnel = i => (L.tunnelKm || []).some(([f, t]) => (cum[i - 1] + cum[i]) / 2 >= f && (cum[i - 1] + cum[i]) / 2 <= t);
  const allUnder = /underground/i.test(L.build || L.note || '') && !/elevated/i.test(L.build || '');
  const parts = L.tunnelKm ? [{ under: true, tag: '_u', label: ' (underground part)' }, { under: false, tag: '_e', label: ' (elevated part)' }] : [{ under: allUnder, tag: '', label: '' }];
  for (const part of parts) { const under = part.under, cfg = { ...MW.default, ...(under ? MW.underground : MW.elevated), ...(MW.lines?.[L.id] || {}) };
  if (cfg.skip) continue;   // its road works are finished (see research/metro-works.md)
  for (const c of D.corridors) { const pieces = []; let cur = null, km = 0;
    for (let i = 1; i < L.path.length; i++) { if (L.tunnelKm && inTunnel(i) !== under) { cur = null; continue; }
      const a = L.path[i - 1], b = L.path[i], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], near = Math.min(...c.path.slice(1).map((q, j) => segDist(mid, c.path[j], q))) < 0.12;
      if (near) { km += kmOf(a, b); if (!cur) { cur = [a]; pieces.push(cur); } cur.push(b); } else cur = null; }
    if (km < 0.5) continue;
    const workKm = under ? Math.min(km, (L.stations.length || 1) * (km / L.km) * cfg.boxKm) : km;
    // A works zone is a stretch of road, not a junction. Peak flow is at capacity today (X = 1; outer highways 0.8). With lanes lost and
    // friction, capacity falls; the BPR curve gives the slower speed. Drivers take other roads once the extra time passes a detour (12 min).
    const outer = !!c.outer, X0 = outer ? 0.8 : 1, keep = (cfg.lanes - cfg.lanesLost) / cfg.lanes * 0.85, minKm = 60 / (outer ? 30 : 18.2), bpr = x => 1 + 0.15 * x ** 4;
    const perKm = minKm * (bpr(X0 / keep) / bpr(X0) - 1), raw = workKm * perKm, extra = Math.min(12, raw);
    const peak = Math.max(800, Math.min(4500, Math.round(((c.volIn + c.volOut) / 2) * 0.105 * 0.6)));
    const r = { before: 0, building: r1(extra), vh: Math.round(extra / 60 * peak * 2 * 3), diverted: raw > 12 ? Math.round(peak * (1 - 12 / raw) * 0.5) : 0 };
    const building = r.building, before = 0, mid = pieces[0][Math.floor(pieces[0].length / 2)];
    metroWorks.push({ id: `${L.id}_${c.id}`.slice(0, 22) + part.tag, name: `${L.name}${part.label}: works on ${c.name.replace(/ \(.*\)/, '')}`, kind: 'metro', line: L.id, road: c.name, corridor: c.id,
      status: L.cat === 'uc' ? (cfg.status || 'being built') : 'only when this line is built', phase: L.cat === 'uc' ? 'building' : 'future', start: cfg.start || null, target: L.target || null, years: cfg.years,
      cost: null, note: `${under ? 'Underground: station boxes' : 'Elevated: pillars in the median'} on about ${workKm.toFixed(1)} km of this road; about ${cfg.lanesLost} lane${cfg.lanesLost > 1 ? 's' : ''} lost each way${L.cat === 'uc' ? (cfg.start ? ' since ' + cfg.start : '') : ` for about ${cfg.years} years`} (research/metro-works.md).`,
      sources: cfg.sources || [], at: [+mid[0].toFixed(5), +mid[1].toFixed(5)], approxPosition: false, path: pieces.map(p => p.map(q => [+q[0].toFixed(5), +q[1].toFixed(5)])),
      impact: { before, building, opened: before, longRun: before, longNoBuild: before, divertedPerHour: r.diverted, junctionRelief: 0, nextSignalDelayFactor: 1, yearsUnderWork: 0,
        workKm: r1(workKm), years: cfg.years, vehicleHoursADay: r.vh, lostVehicleHoursSoFar: 0, lostValueCrore: Math.round(r.vh * 300 * cfg.years * 244 / 1e7) } }); } } }
works.push(...metroWorks);
const out = { format: 1, asOf: '2026-12-01', method: 'scripts/flyover-impact.mjs; research/flyovers/README.md; research/metro-works.md', works, past };
fs.writeFileSync(new URL('../cities/bengaluru/roadworks.json', import.meta.url), JSON.stringify(out));
console.log(`roadworks.json: ${works.length} works (${metroWorks.length} metro) (${works.filter(w => w.path.length).length} with paths), ${past.length} past flyovers, ${(fs.statSync(new URL('../cities/bengaluru/roadworks.json', import.meta.url)).size / 1024).toFixed(0)} KB`);
