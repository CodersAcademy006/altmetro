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
  return { id: p.id, name: p.name, kind: p.kind, road: p.road, status: p.status, phase: p.phase, start: p.start || null, target: p.target || null, cost: p.cost || null, note: p.note || null,
    sources: p.sources || [], corridor: p.corridor, at: p.at, approxPosition: !!p.approxPosition, path: (p.osmWays || []).map(id => byId.get(id)).filter(Boolean).map(line),
    impact: { before: r1(r.before.perVehMin), building: r1(r.during.perVehMin), opened: r1(r.opened.perVehMin), longRun: r1(r.longRun.perVehMin), longNoBuild: r1(r.longNoBuild.perVehMin),
      divertedPerHour: r.during.divertedPerHour, junctionRelief: r.junctionReliefAtOpening, nextSignalDelayFactor: r1(1 + r.downstreamChangeAtOpening), yearsUnderWork: r1(years),
      lostVehicleHoursSoFar: Math.round(lost), lostValueCrore: Math.round(lost * 244 / 1e7) } }; });
const past = P.past.map(p => { const es = p.osm.flatMap(n => byName.get(n) || []), path = es.map(line), mid = path.length ? path[Math.floor(path.length / 2)][0] : null;
  return { id: p.id, name: p.name, opened: p.opened, cost: p.cost, evidence: p.evidence, sources: p.sources, at: mid, path }; });
const out = { format: 1, asOf: '2026-12-01', method: 'scripts/flyover-impact.mjs; research/flyovers/README.md', works, past };
fs.writeFileSync(new URL('../cities/bengaluru/roadworks.json', import.meta.url), JSON.stringify(out));
console.log(`roadworks.json: ${works.length} works (${works.filter(w => w.path.length).length} with paths), ${past.length} past flyovers, ${(fs.statSync(new URL('../cities/bengaluru/roadworks.json', import.meta.url)).size / 1024).toFixed(0)} KB`);
