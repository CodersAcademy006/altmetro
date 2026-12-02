// Files for AI agents, made from the city pack at build time (called by scripts/build-site.mjs).
// Nothing here is written by hand: a change in the data changes all of it.
//   llms.txt, llms-full.txt          what the site is, and where everything is (Markdown)
//   agent/<city>.json                lines, counted stations, ready-made plans with model results (JSON)
//   okf/ and okf.tar.gz              Open Knowledge Format bundle: one Markdown concept per line, station, plan, method
//   .well-known/ai-catalog.json      Agentic Resource Discovery: the list of agent services
//   .well-known/mcp/server-card.json the MCP server at /mcp (server/worker.js)
//   .well-known/agent-skills/        an Agent Skill that teaches an agent to use the site
//   .well-known/api-catalog          RFC 9727 list of machine-readable files
//   openapi.json                     the HTTP API (plan box count, MCP)
//   server/agent-data.js             the same JSON, bundled into the Worker for the MCP tools
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readCity } from './load.mjs';
import { createModel } from '../src/model.js';
import { makeFmt } from '../src/city.js';
import { marginalOf } from '../src/marginal.js';
import { lineNature, planNature, lakeName, touches, isClose, BASIS } from '../src/nature.js';

export const MCP_VERSIONS = ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26'];
export const MCP_TOOLS = [
  ['get_overview', 'What the site is, today\'s numbers, how the model works, and where to find more.'],
  ['list_lines', 'List the open and future metro and suburban rail lines, with cost and what each future line adds on its own.'],
  ['get_line', 'Full facts of one line: route, stations, cost, status, the debate for and against, sources, model results.'],
  ['get_station', 'Real ridership of an open station (boardings and exits a day, weekday and weekend, where its riders go).'],
  ['list_plans', 'Ready-made plans (for example the official plan) with the model\'s results: journeys, cost, cost per new rider, traffic and air.'],
  ['get_people_choice', 'The live count of the plans that people sent: which lines they pick, against the official plan.'],
  ['make_plan_link', 'Make a link that opens any plan (lines and world settings) on the map, where the model simulates it.'],
  ['get_roadworks', 'Flyovers and underpasses being built or stalled: status, dates, cost, and modelled delay per vehicle before, during works, at opening and 5 years on; plus what past flyovers did.'],
  ['search', 'Search lines and stations by name.'],
];

const iso = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const y = v => JSON.stringify(v == null ? '' : String(v));   // a YAML string (JSON strings are valid YAML)
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const md = s => String(s == null ? '' : s).replace(/\r/g, '');
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };

// ---------------------------------------------------------------- the facts, with model results
export function agentData(cityId, site) {
  const { D, CAL, skim, city } = readCity(cityId), M = createModel(D, skim, CAL), fmt = makeFmt(city.units);
  const OPEN = M.lines.filter(l => l.cat === 'open').map(l => l.id), CAND = M.lines.filter(l => l.cat !== 'open');
  const today = M.scenario(OPEN), refRpk = today.journeys / today.km, RATE = { strongRpk: 0.4, strongCost: 0, weakRpk: 0.15, weakCost: 0, ...(city.rating || {}) };
  const groups = Object.fromEntries(city.groups || []), cache = new Map(), rnd = v => Math.round(v);
  const rating = m => { const r = m.rpk / refRpk; return r >= RATE.strongRpk || m.cpr <= RATE.strongCost ? 'Strong' : r < RATE.weakRpk && m.cpr > RATE.weakCost ? 'Weak' : 'Fair'; };
  const unit = city.units?.costUnit || '', cur = city.units?.currency || '';
  const lines = M.lines.map(L => {
    const o = { id: L.id, name: L.name, system: L.mode === 'sub' ? (city.brand?.subName || 'regional rail') : (city.brand?.railName || 'metro'), open: L.cat === 'open',
      group: L.cat === 'open' ? 'Open today' : groups[L.cat] || L.cat, status: L.status || null, route: L.route || null, km: L.km, stations: L.stations.map(s => s.name),
      cost: L.cost ?? null, costEstimate: !!L.costEst, costUnit: `${cur} ${unit}`.trim(), target: L.target || null, opened: L.opened || null,
      origin: L.origin || null, proposedBy: L.proposedBy || null, startsFrom: L.requires || null, note: L.note || null, costNote: L.costNote || null,
      forText: L.forText || null, againstText: L.againstText || null, officialForecast: L.official || null, officialNote: L.officialNote || null, sources: L.sources || [],
      link: `${site}/#p=${L.cat === 'open' ? '' : L.id}` };
    if (L.cat === 'open') { o.ridersToday = rnd(today.lineStats[L.id].board); o.link = `${site}/`; }
    else { const m = marginalOf(M, OPEN, L, M.WORLD0, today, cache); o.onItsOwn = { newJourneysADay: rnd(m.dJ), ridersADay: rnd(m.board), newJourneysPerKm: rnd(m.rpk), costPerNewJourney: rnd(m.cpr), costPerNewJourneyText: fmt.rider(m.cpr, 1), rating: rating(m) }; }
    const nat = L.cat === 'open' ? null : lineNature(D.nature, L.id);
    if (nat) { const lake = w => ({ name: lakeName(w), kind: w.kind, hectares: w.ha, bufferZoneMetres: w.bufM, metresOverWater: w.over, metresInBufferZone: w.buffer, metresWithin30m: w.near, shapeIsGuessHere: w.rough, lat: w.at?.[0], lng: w.at?.[1] });
      o.costToNature = { treesCutOrMoved: nat.trees, treesBasis: BASIS[nat.basis], treesNote: nat.treesNote || null, lakeNote: nat.lakeNote || null, drainsCrossed: nat.drains, shapeIsSketch: nat.rough,
        lakesTouched: nat.lakes.filter(touches).map(lake), lakesWithin30m: nat.lakes.filter(isClose).map(lake), sources: nat.sources }; }
    return o; });
  const lineOf = Object.fromEntries(lines.map(l => [l.id, l]));
  const R = D.ridership || {}, stations = [];
  for (const hb of today.hubs) { if (!hb.obs) continue; const key = M.H[hb.h].obsName;
    stations.push({ name: hb.name, slug: slug(hb.name), lines: hb.lines.map(id => lineOf[id].name), boardingsADay: rnd(hb.obs.board), exitsADay: rnd(hb.obs.exit),
      weekdayBoardings: hb.obs.boardWk != null ? rnd(hb.obs.boardWk) : null, weekendBoardings: hb.obs.boardWe != null ? rnd(hb.obs.boardWe) : null,
      topDestinations: (R.top?.[key] || []).slice(0, 6).map(([n, v]) => ({ station: n, tripsADay: v })), lat: +hb.lat.toFixed(5), lng: +hb.lng.toFixed(5) }); }
  stations.sort((a, b) => b.boardingsADay - a.boardingsADay);
  const plans = (city.presets || []).map(([name, ids]) => { const list = (ids === '*' ? CAND.map(l => l.id) : ids).filter(id => M.lineById[id] && M.lineById[id].cat !== 'open');
    if (!list.length) return { name, lines: [], journeysADay: rnd(today.journeys), link: `${site}/` };
    const sc = M.scenario([...OPEN, ...list], M.WORLD0, today), im = M.impact(sc, today);
    return { name, lines: list, journeysADay: rnd(sc.journeys), newJourneysADay: rnd(im.dJ), cost: im.cost, costUnit: `${cur} ${unit}`.trim(), costPerNewJourney: im.costPerRider ? rnd(im.costPerRider) : null,
      vehicleTripsOffTheRoadADay: rnd(im.vehTrips), exhaustPm25CutKgADay: +im.pmKg.toFixed(1), netCo2TonnesADay: +im.netCo2.toFixed(0), railShareOfMotorisedTrips: +sc.share.metro.toFixed(4),
      networkKm: +sc.km.toFixed(1), ...(() => { const P = planNature(D.nature, list); return P ? { treesCutOrMoved: P.trees, lakesTouched: P.touched.length } : {}; })(), link: `${site}/#p=${[...list].sort().join('.')}` }; });
  const k = CAL?.checks || {};
  const works = (M.works || []).map(w => ({ id: w.id, name: w.name, kind: w.kind, road: w.road, status: w.status, start: w.start, target: w.target, cost: w.cost, lat: w.at[0], lng: w.at[1], approxPosition: w.approxPosition,
    delayMinutesPerVehicleMorningPeak: w.impact, note: w.note, sources: w.sources }));
  const pastWorks = (D.roadworks?.past || []).map(p => ({ id: p.id, name: p.name, opened: p.opened, cost: p.cost, evidence: p.evidence, sources: p.sources }));
  return { generatedAt: iso(), site, roadworks: { works, past: pastWorks, method: 'Junction model (HCM signal delay), checked against Silk Board, Hebbal and Hosakerehalli openings. Rough sizes.' }, city: { id: cityId, name: city.name, baseYear: M.WORLD0.year, currency: cur, costUnit: unit, people: rnd(M.popTot) },
    today: { journeysADay: rnd(today.journeys), networkKm: +today.km.toFixed(1), stations: today.hubs.length, railShareOfMotorisedTrips: +today.share.metro.toFixed(4), motorisedTripsADay: rnd(today.totals.all) },
    ridershipPeriod: R.period || null, stationPairPeriod: R.odPeriod || null,
    fit: { realJourneysADay: k.obsTotal ?? null, modelJourneysADay: k.calTotal ?? null, stationPairPatternR2: k.odR2 ?? null, fareHikeResponse: k.fareHike ?? null, corridorR2: k.corridorR2 ?? null, fitted: CAL?.built || null },
    worldSettings: { year: [M.WORLD0.year, D.pop.proj?.central?.at(-1)?.[0] ?? M.WORLD0.year], path: ['low', 'central', 'high'], fare: [0.5, 2], freq: [0.5, 2], subFreq: [0.2, 2], feeder: [0.7, 1.6], carCost: [0.7, 2], parking: [0, city.world?.parking?.max ?? 300], roadCap: [0, 0.3], wfh: [0, 0.3], tod: [0, 0.4], grid: [0.1, 0.9], busFleet: [0.5, 3], busLanes: [0, 1], busFare: [0, 2], longRun: 'boolean', cutBuses: 'boolean', subDprFare: 'boolean' },
    lines, stations, plans, about: city.about || {}, disclaimer: city.brand?.disclaimer || null };
}

// ---------------------------------------------------------------- OKF bundle
function okfBundle(A, city, research, gen) {
  const F = new Map(), put = (p, s) => F.set(p, s), N = A.city.name, site = A.site;
  const front = o => '---\n' + Object.entries(o).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length)).map(([k, v]) => {
    if (k === 'sources') return 'sources:\n' + v.map(s => `  - id: ${s.id}\n    resource: ${y(s.resource)}` + (s.title ? `\n    title: ${y(s.title)}` : '')).join('\n');
    if (k === 'tags') return `tags: [${v.map(y).join(', ')}]`;
    if (k === 'generated') return `generated: { by: ${v.by}, at: ${v.at} }`;
    return `${k}: ${typeof v === 'number' || typeof v === 'boolean' ? v : y(v)}`; }).join('\n') + '\n---\n\n';
  const srcs = urls => (urls || []).map((u, i) => ({ id: slug(host(u)) + '-' + (i + 1), resource: u, title: host(u) }));
  // lines
  const lineRows = [];
  for (const L of A.lines) {
    const tags = [L.system, L.open ? 'open' : 'future', L.origin].filter(Boolean), m = L.onItsOwn;
    let b = front({ type: 'Rail Line', title: L.name, description: [L.status, L.route].filter(Boolean).join('. '), resource: L.link, tags, generated: gen, sources: srcs(L.sources), line_id: L.id, length_km: L.km, cost: L.cost, cost_unit: L.cost != null ? L.costUnit : null, cost_estimate: L.cost != null ? L.costEstimate : null, group: L.group }) + `# ${L.name}\n\n`;
    b += `| Fact | Value |\n|---|---|\n| System | ${L.system} |\n| Status | ${md(L.status)} |\n` + (L.route ? `| Route | ${md(L.route)} |\n` : '') + (L.target ? `| Target | ${md(L.target)} |\n` : '') + (L.opened ? `| Opened | ${md(L.opened)} |\n` : '')
      + `| Length | ${L.km} km, ${L.stations.length} stations |\n` + (L.cost != null ? `| Cost | ${L.costUnit} ${L.cost.toLocaleString('en-IN')}${L.costEstimate ? ' (estimate)' : ''} |\n` : '') + (L.proposedBy ? `| Asked for by | ${md(L.proposedBy)} |\n` : '') + (L.startsFrom ? `| Starts from | [${A.lines.find(x => x.id === L.startsFrom)?.name}](${L.startsFrom}.md) |\n` : '');
    b += L.open ? `\n# Riders today (model fitted to real counts)\n\n${L.ridersToday.toLocaleString('en-IN')} boardings a day.\n` : `\n# What the model says\n\nBuilt on its own, in today's city: **+${m.newJourneysADay.toLocaleString('en-IN')} journeys a day**, ${m.ridersADay.toLocaleString('en-IN')} riders on the line, ${m.newJourneysPerKm.toLocaleString('en-IN')} new journeys per km, ${m.costPerNewJourneyText} per new daily journey. Rating: ${m.rating}.\n\nRough size, not a forecast. Simulate it with other lines: [open on the map](${L.link}).\n`;
    if (L.officialForecast) b += `\nOfficial forecast: ${L.officialForecast.toLocaleString('en-IN')} riders a day (${md(L.officialNote)}).\n`;
    if (L.note || L.costNote) b += `\n# Notes\n\n${[L.note, L.costNote].filter(Boolean).map(md).join('\n\n')}\n`;
    if (L.costToNature) { const c = L.costToNature, row = w => `* ${md(w.name)}${w.hectares ? ` (${w.hectares} ha)` : ''}: ${w.metresOverWater} m over the water, ${w.metresInBufferZone} m in its ${w.bufferZoneMetres} m buffer zone, ${w.metresWithin30m} m within 30 m${w.shapeIsGuessHere ? ' (rough: line shape is a guess here)' : ''}`;
      b += `\n# Cost to nature\n\nTrees cut or moved: ${c.treesCutOrMoved.toLocaleString('en-IN')} (${c.treesBasis}). Streams and drains crossed: ${c.drainsCrossed}.\n` + (c.treesNote ? `\n${md(c.treesNote)}\n` : '')
        + (c.lakesTouched.length ? `\nLakes touched (track over the water or in the lake's buffer zone, Karnataka law of Feb 2026):\n\n${c.lakesTouched.map(row).join('\n')}\n` : '\nNo lake touched.\n')
        + (c.lakesWithin30m.length ? `\nLakes within 30 m (outside the buffer zone):\n\n${c.lakesWithin30m.map(row).join('\n')}\n` : '') + (c.lakeNote ? `\n${md(c.lakeNote)}\n` : ''); }
    if (L.forText) b += `\n# The debate\n\n**For:** ${md(L.forText)}\n\n**Against:** ${md(L.againstText)}\n`;
    b += `\n# Stations\n\n${L.stations.map(s => `* ${md(s)}`).join('\n')}\n`;
    put(`lines/${L.id}.md`, b); lineRows.push(`* [${L.name}](${L.id}.md) - ${md(L.open ? 'Open' : L.group)}. ${L.km} km${L.cost != null ? `, ${L.costUnit} ${L.cost.toLocaleString('en-IN')}` : ''}`);
  }
  put('lines/index.md', `# Lines of ${N}\n\n${lineRows.join('\n')}\n`);
  // stations with real counts
  const stRows = [];
  for (const s of A.stations) {
    let b = front({ type: 'Station', title: s.name, description: `${s.boardingsADay.toLocaleString('en-IN')} boardings a day (real count, ${A.ridershipPeriod})`, tags: ['station', 'real-count'], generated: gen, latitude: s.lat, longitude: s.lng,
      sources: [{ id: 'bmrcl-rti', resource: 'https://github.com/Vonter/bmrcl-ridership-hourly', title: 'BMRCL hourly ridership via RTI, published by Vonter (ODbL)' }] }) + `# ${s.name}\n\n`;
    b += `Lines: ${s.lines.join(', ')}.\n\n| Count (${A.ridershipPeriod}) | A day |\n|---|---|\n| Boardings | ${s.boardingsADay.toLocaleString('en-IN')} |\n| Exits | ${s.exitsADay.toLocaleString('en-IN')} |\n` + (s.weekdayBoardings != null ? `| Boardings, weekday | ${s.weekdayBoardings.toLocaleString('en-IN')} |\n| Boardings, weekend | ${s.weekendBoardings.toLocaleString('en-IN')} |\n` : '') + '[^bmrcl-rti]\n';
    if (s.topDestinations.length) b += `\n# Where its riders go (${A.stationPairPeriod})\n\n${s.topDestinations.map(t => `* ${md(t.station)}: ${t.tripsADay.toLocaleString('en-IN')} trips a day, both directions`).join('\n')}\n`;
    b += '\n[^bmrcl-rti]: BMRCL hourly ridership via RTI\n';
    put(`stations/${s.slug}.md`, b); stRows.push(`* [${s.name}](${s.slug}.md) - ${s.boardingsADay.toLocaleString('en-IN')} boardings a day`);
  }
  put('stations/index.md', `# Stations with real counts\n\n${stRows.join('\n')}\n`);
  // ready-made plans
  const plRows = [];
  for (const p of A.plans) { const id = slug(p.name);
    let b = front({ type: 'Scenario', title: p.name, description: p.lines.length ? `${p.lines.length} lines: +${(p.newJourneysADay || 0).toLocaleString('en-IN')} journeys a day` : 'The network open today', resource: p.link, tags: ['plan'], generated: gen }) + `# ${p.name}\n\n`;
    b += p.lines.length ? `Lines: ${p.lines.map(i => `[${A.lines.find(l => l.id === i).name}](../lines/${i}.md)`).join(', ')}.\n\n| Result (today's city, first years) | Value |\n|---|---|\n| Rail journeys a day | ${p.journeysADay.toLocaleString('en-IN')} (+${p.newJourneysADay.toLocaleString('en-IN')}) |\n| Cost | ${p.costUnit} ${p.cost.toLocaleString('en-IN')} |\n| Cost per new daily journey | ${p.costPerNewJourney ? A.city.currency + p.costPerNewJourney.toLocaleString('en-IN') : '-'} |\n| Vehicle trips off the road | ${p.vehicleTripsOffTheRoadADay.toLocaleString('en-IN')} a day |\n| Exhaust PM2.5 cut | ${p.exhaustPm25CutKgADay} kg a day |\n| Net CO2 | ${p.netCo2TonnesADay} t a day (positive = more) |\n| Rail share of motorised trips | ${(p.railShareOfMotorisedTrips * 100).toFixed(1)}% |\n\n[Open on the map](${p.link})\n` : `${p.journeysADay.toLocaleString('en-IN')} rail journeys a day on the open network.\n`;
    put(`plans/${id}.md`, b); plRows.push(`* [${p.name}](${id}.md) - ${p.lines.length} lines`); }
  put('plans/index.md', `# Ready-made plans\n\n${plRows.join('\n')}\n`);
  // road works
  const wRows = [];
  for (const w of A.roadworks?.works || []) { const I = w.delayMinutesPerVehicleMorningPeak || {};
    put(`roadworks/${w.id}.md`, front({ type: 'Road Work', title: w.name, description: `${w.road}. ${w.status}`, tags: [w.kind, 'roadworks'], generated: gen, latitude: w.lat, longitude: w.lng, sources: srcs(w.sources) }) + `# ${w.name}\n\n| Fact | Value |\n|---|---|\n| Road | ${md(w.road)} |\n| Status (late 2026) | ${md(w.status)} |\n` + (w.start ? `| Work started | ${w.start} |\n` : '') + (w.target ? `| Latest target | ${w.target} |\n` : '') + (w.cost ? `| Cost | ${md(w.cost)} |\n` : '')
      + `\n# Delay for each vehicle, morning peak (model, rough)\n\n| Phase | Minutes |\n|---|---|\n| Before work | ${I.before} |\n| While it is built | ${I.building} |\n| When it opens | ${I.opened} |\n| 5 years after opening | ${I.longRun} |\n| 5 years, no flyover | ${I.longNoBuild} |\n\nAt opening the junction gets about ${Math.round((I.junctionRelief || 0) * 100)}% better and the next signal waits about ${I.nextSignalDelayFactor} times longer.` + (w.note ? `\n\n${md(w.note)}` : '') + '\n');
    wRows.push(`* [${w.name}](${w.id}.md) - ${md(w.status)}`); }
  for (const p of A.roadworks?.past || []) { put(`roadworks/${p.id}.md`, front({ type: 'Past Road Work', title: p.name, description: `Opened ${p.opened}`, tags: ['flyover', 'evidence'], generated: gen, sources: srcs(p.sources) }) + `# ${p.name}\n\nOpened ${md(p.opened)}.\n\n${p.evidence.map(e => `* ${md(e)}`).join('\n')}\n`); wRows.push(`* [${p.name}](${p.id}.md) - opened ${md(p.opened)}: what it did`); }
  if (wRows.length) put('roadworks/index.md', `# Road works\n\nFlyovers and underpasses being built, and what past ones did.\n\n${wRows.join('\n')}\n`);
  // method and research notes
  const methodBody = `# How the model works\n\nA small four-step transport model that runs in the browser.\n\n1. **Trips**: people in each zone times a motorised trip rate.\n2. **Where to**: a doubly constrained gravity model on the combined cost of all modes.\n3. **Mode**: a logit choice between rail, bus and private vehicle, on door-to-door time and cost.\n4. **Routes**: rail riders take the quickest path; road trips are counted on main road corridors, and fewer vehicles make a road faster (BPR curve).\n5. **Crowding**: riding time counts more in a full train; riders and loads are solved together.\n\nEach open station has a constant fitted so that the model matches its real count. New stations borrow from their neighbours. Total travel is fixed, so a new line can only win trips that exist.\n\n# How well it fits\n\n| Check | Model | Real |\n|---|---|---|\n| Rail journeys a day | ${(A.fit.modelJourneysADay || 0).toLocaleString('en-IN')} | ${(A.fit.realJourneysADay || 0).toLocaleString('en-IN')} |\n` + (A.fit.stationPairPatternR2 != null ? `| Station-to-station pattern (R²) | ${A.fit.stationPairPatternR2} | not fitted |\n` : '') + (A.fit.fareHikeResponse != null ? `| Riders after the 2025 fare hike | ${A.fit.fareHikeResponse}% | -9.8% |\n` : '') + (A.fit.corridorR2 != null ? `| Road traffic on corridors (R², log) | ${A.fit.corridorR2} | not fitted |\n` : '') + `\n# Limits\n\n${(A.about.limits || []).map(l => `* ${md(l).replace(/\{[^}]*\}/g, '')}`).join('\n')}\n* Numbers for new lines are rough sizes, not forecasts.\n\nCode: ${A.site.replace(/\/$/, '')}/ and https://github.com/sandeepkelvadi/altmetro (MIT).\n`;
  put('method/model.md', front({ type: 'Model', title: 'The transport model', description: 'Four-step transport model with crowding, fitted to real station counts', resource: 'https://github.com/sandeepkelvadi/altmetro/blob/main/src/model.js', generated: gen }) + methodBody);
  const dsRows = (A.about.sources || []).map(s => `* [${md(s[0])}](${s[2]}) - ${md(s[1])}`);
  put('method/data-sources.md', front({ type: 'Data Sources', title: 'Data sources', description: 'Where every data set comes from, with its licence', generated: gen, sources: (A.about.sources || []).map(s => ({ id: slug(s[0]), resource: s[2], title: s[1] })) }) + `# Data sources\n\n${dsRows.join('\n')}\n`);
  const rRows = [];
  for (const [file, title, desc] of research) { const text = fs.readFileSync(file, 'utf8'), id = slug(path.basename(file, '.md'));
    put(`research/${id}.md`, front({ type: 'Research Note', title, description: desc, resource: `https://github.com/sandeepkelvadi/altmetro/blob/main/research/${path.basename(file)}`, generated: gen }) + text.replace(/^---[\s\S]*?---\n/, ''));
    rRows.push(`* [${title}](${id}.md) - ${desc}`); }
  put('research/index.md', `# Research notes\n\nThe notes behind the data, each fact with its source.\n\n${rRows.join('\n')}\n`);
  put('method/index.md', `# Method\n\n* [The transport model](model.md) - how it works, how well it fits, limits\n* [Data sources](data-sources.md) - every data set and its licence\n`);
  put('index.md', `---\nokf_version: "0.2"\n---\n\n# ${N}: metro and rail simulator\n\n> An interactive simulator of ${N}'s metro and suburban rail at ${site}. Real station ridership, future lines, and a transport model. Made from the same city pack as the site.\n\n# Contents\n\n* [Lines](lines/index.md) - ${A.lines.length} open and future lines, with facts and model results\n* [Stations](stations/index.md) - ${A.stations.length} stations with real counts\n* [Plans](plans/index.md) - ready-made plans with model results\n* [Road works](roadworks/index.md) - flyovers and underpasses being built, and what past ones did\n* [Method](method/index.md) - how the model works and where the data comes from\n* [Research notes](research/index.md) - the notes behind the data, with sources\n* [Change log](log.md) - history of this bundle\n\nCode MIT. Data: OpenStreetMap and BMRCL ridership under ODbL; settlement grid CC BY 4.0. Built by Sandeep Kelvadi (https://sandeepkelvadi.com).\n`);
  put('log.md', `# Bundle log\n\n## ${gen.at.slice(0, 10)}\n\n* **Update**: Built from the city pack (data ${md(city.built || '')}).\n\n## 2026-12-01\n\n* **Creation**: First bundle, with lines, counted stations, plans, method and research notes.\n`);
  return F;
}

// ---------------------------------------------------------------- everything, written into dist/
export function buildAgent({ ROOT, put, site, cityId = 'bengaluru' }) {
  const A = agentData(cityId, site), gen = { by: 'process:altmetro-build', at: A.generatedAt }, N = A.city.name, ORG = new URL(site).host;
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'cities', cityId, 'data.json'), 'utf8'));
  // machine-readable data
  put(`agent/${cityId}.json`, JSON.stringify(A));
  fs.writeFileSync(path.join(ROOT, 'server', 'agent-data.js'), '// Made by scripts/build-agent.mjs. Do not edit by hand.\nexport default ' + JSON.stringify({ [cityId]: { ...A, about: undefined } }) + ';\n');
  // OKF bundle
  const research = [['future-lines.md', 'Future lines', 'Every future metro line: status, cost, route, debate, with sources'], ['suburban-rail.md', 'Suburban rail (K-RIDE)', 'Lines, speeds, train gaps, fares and forecasts of the suburban rail project'],
    ['ridership.md', 'Ridership data', 'The BMRCL RTI counts and how they are used'], ['population.md', 'Population', 'People in 2026 and growth paths to 2051, with the evidence'],
    ['traffic-pollution.md', 'Traffic and air', 'Road counts, vehicle mix and emission factors'], ['model-parameters.md', 'Model settings', 'Every setting of the model and its source']]
    .map(([f, t, d]) => [path.join(ROOT, 'research', f), t, d]).filter(r => fs.existsSync(r[0]));
  const okf = okfBundle(A, D, research, gen), tmp = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || '/tmp'), 'okf-'));
  for (const [p, s] of okf) { put('okf/' + p, s); const f = path.join(tmp, 'okf', p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); }
  execFileSync('tar', ['-czf', path.join(tmp, 'okf.tar.gz'), '-C', tmp, 'okf']); put('okf.tar.gz', fs.readFileSync(path.join(tmp, 'okf.tar.gz'))); fs.rmSync(tmp, { recursive: true, force: true });
  // MCP server card
  put('.well-known/mcp/server-card.json', JSON.stringify({ name: 'altmetro', title: `${N} metro simulator`, version: '1.0.0',
    description: `Read-only MCP server for ${site}: ${N}'s open and future metro and suburban rail lines, real station ridership, ready-made plans with transport-model results, and the live count of plans that people sent.`,
    vendor: { name: 'Sandeep Kelvadi', url: 'https://sandeepkelvadi.com' }, license: { code: 'MIT', data: 'ODbL-1.0 (OpenStreetMap, BMRCL ridership)', repo: 'https://github.com/sandeepkelvadi/altmetro' },
    endpoint: `${site}/mcp`, transport: 'http', protocolVersion: MCP_VERSIONS[0], supportedProtocolVersions: MCP_VERSIONS, authentication: 'none',
    capabilities: { tools: true, prompts: false, resources: false, logging: false }, tools: MCP_TOOLS.map(([name, description]) => ({ name, description })),
    links: { site, source: 'https://github.com/sandeepkelvadi/altmetro', llms: `${site}/llms.txt` } }, null, 2));
  // Agent Skill
  const skill = `---\nname: altmetro\ndescription: Use ${site}, a simulator of ${N}'s metro and suburban rail, to answer questions about open and future lines, real station ridership, what a set of new lines would do (journeys, cost per rider, traffic, air), and which lines the public picks against the official plan.\n---\n\n# ${N} metro simulator (${ORG})\n\n## Fastest: MCP\n\nEndpoint \`${site}/mcp\` (Streamable HTTP, no auth, read-only). Tools: ${MCP_TOOLS.map(t => '`' + t[0] + '`').join(', ')}.\n\n## Without MCP\n\n- \`${site}/agent/${cityId}.json\`: all lines (facts, cost, model result on its own), counted stations, ready-made plans with results.\n- \`${site}/okf/index.md\`: the same as an Open Knowledge Format bundle of Markdown files (\`${site}/okf.tar.gz\` in one file).\n- \`${site}/api/plans/summary?city=${cityId}\`: live count of the plans people sent (JSON). \`n\` = plans; \`lines\` = plans that include each line.\n\n## Simulate any plan\n\nThe model runs in the browser. Build a link: \`${site}/#p=<line ids joined with .>&w=<key:value,...>\`, for example \`${site}/#p=irr.oar&w=year:2041,fare:0.8\`. World keys: year, path (low|central|high), fare, freq, subFreq, feeder, carCost, parking, roadCap, wfh, tod, grid, longRun (1), cutBuses (1), subDprFare (1). In a browser with WebMCP, the page offers the tools \`simulate_plan\` and \`show_plan\`.\n\n## Read the numbers right\n\n- Open stations are fitted to real BMRCL counts (${A.ridershipPeriod}). New lines come from a model: rough sizes, not forecasts.\n- "Journeys" count a rider once, even with changes of line. BMRCL's headline count is higher because it counts each line used.\n- Money is in ${A.city.currency}; line costs in ${A.city.currency} ${A.city.costUnit} (1 crore = 10 million).\n- Do not send plans to the public count on a person's behalf. The count is for people.\n\nBuilt by Sandeep Kelvadi (https://sandeepkelvadi.com). Code MIT: https://github.com/sandeepkelvadi/altmetro.\n`;
  put('.well-known/agent-skills/altmetro/SKILL.md', skill);
  put('.well-known/agent-skills/index.json', JSON.stringify({ $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json', skills: [{ name: 'altmetro', type: 'skill-md', description: skill.match(/description: (.*)/)[1], url: '/.well-known/agent-skills/altmetro/SKILL.md', digest: 'sha256:' + crypto.createHash('sha256').update(skill).digest('hex') }] }, null, 2));
  // AI Catalog (Agentic Resource Discovery)
  const entry = (kind, name, type, url, description, representativeQueries, tags) => ({ identifier: `urn:ai:${ORG}:${kind}:altmetro`, displayName: name, description, mediaType: type, type, url, representativeQueries, tags, version: '1.0.0', updatedAt: A.generatedAt });
  put('.well-known/ai-catalog.json', JSON.stringify({ specVersion: '1.0', host: { displayName: `${N} metro simulator (${ORG})`, identifier: ORG, documentationUrl: `${site}/llms.txt` }, entries: [
    entry('mcp', `${N} metro simulator: MCP server`, 'application/mcp-server-card+json', `${site}/.well-known/mcp/server-card.json`, 'Read-only tools: lines, stations with real ridership, ready-made plans with model results, the public count of plans.', ['which future Bengaluru metro line adds the most riders for the money', 'how many people board at Majestic metro station', 'which lines do people pick that are not in the official plan'], ['mcp', 'transport', 'metro', 'bengaluru']),
    entry('skill', `${N} metro simulator: Agent Skill`, 'text/markdown', `${site}/.well-known/agent-skills/altmetro/SKILL.md`, 'How to use the site, its data and its simulator.', ['simulate a new metro line in Bengaluru'], ['skill']),
    entry('bundle', `${N} metro simulator: OKF bundle`, 'application/okf-bundle+gzip', `${site}/okf.tar.gz`, 'All lines, counted stations, plans, method and research notes as Markdown concepts.', ['Bengaluru metro ridership data'], ['okf', 'dataset'])] }, null, 2));
  // RFC 9727 API catalog
  const L = (href, type, title) => ({ href: href.startsWith('http') ? href : site + href, type, title });
  put('.well-known/api-catalog', JSON.stringify({ linkset: [{ anchor: `${site}/`, describedby: [L('/llms.txt', 'text/markdown', 'Site index for LLMs'), L('/llms-full.txt', 'text/markdown', 'Full content as Markdown')],
    'service-desc': [L('/openapi.json', 'application/openapi+json', 'OpenAPI description of the HTTP API'), L('/.well-known/mcp/server-card.json', 'application/json', 'MCP server card')],
    alternate: [L(`/agent/${cityId}.json`, 'application/json', 'Lines, stations and plans as JSON'), L('/okf/index.md', 'text/markdown', 'OKF bundle (browsable)'), L('/okf.tar.gz', 'application/gzip', 'OKF bundle (one file)')],
    'service-meta': [L('/.well-known/ai-catalog.json', 'application/json', 'AI Catalog (Agentic Resource Discovery)'), L('/.well-known/agent-skills/index.json', 'application/json', 'Agent Skills')],
    related: [L('https://github.com/sandeepkelvadi/altmetro', 'text/html', 'Source code (MIT)')] }] }, null, 2));
  // OpenAPI
  put('openapi.json', JSON.stringify({ openapi: '3.1.0', info: { title: `${N} metro simulator API`, version: '1.0.0', description: 'Public read endpoints of the plan box and the MCP server. Plans are sent from the site only.', license: { name: 'MIT', identifier: 'MIT' }, contact: { name: 'Sandeep Kelvadi', url: 'https://sandeepkelvadi.com' } },
    servers: [{ url: site }], paths: {
      '/api/plans/summary': { get: { operationId: 'getPeopleChoice', summary: 'The count of plans that people sent', parameters: [{ name: 'city', in: 'query', required: true, schema: { type: 'string', example: cityId } }],
        responses: { 200: { description: 'n = plans (latest of each browser); lines = plans that include each line id; mode, area = optional answers; avgLines; updated (ms)', content: { 'application/json': { schema: { type: 'object', properties: { n: { type: 'integer' }, lines: { type: 'object', additionalProperties: { type: 'integer' } }, mode: { type: 'object' }, area: { type: 'object' }, avgLines: { type: 'number' }, updated: { type: 'integer' } } } } } } } } },
      [`/agent/${cityId}.json`]: { get: { operationId: 'getCityData', summary: 'Lines, counted stations and ready-made plans with model results', responses: { 200: { description: 'JSON' } } } },
      '/mcp': { post: { operationId: 'mcp', summary: 'MCP server (JSON-RPC 2.0, Streamable HTTP, stateless, read-only)', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object' } } } }, responses: { 200: { description: 'JSON-RPC response' } } } } } }, null, 2));
  // llms.txt and llms-full.txt
  const llms = `# ${N} metro simulator (${ORG})\n\n> An interactive map and transport model of ${N}'s metro and suburban rail. Real station ridership for open lines; switch future lines on, set the world (year, fares, trains, roads) and see journeys, cost, traffic and air. People send their plans; the site counts which lines they pick against the official plan.\n\nBuilt by Sandeep Kelvadi (https://sandeepkelvadi.com). Code MIT: https://github.com/sandeepkelvadi/altmetro. Not an official BMRCL or K-RIDE product. Numbers for new lines are rough sizes, not forecasts.\n\nToday: ${A.today.journeysADay.toLocaleString('en-IN')} rail journeys a day on ${A.today.networkKm} km (${A.today.stations} stations), model fitted to real counts of ${A.ridershipPeriod}.\n\n## For agents\n\n- [MCP server](${site}/mcp): Streamable HTTP, no auth, read-only. Server card: ${site}/.well-known/mcp/server-card.json. Tools: ${MCP_TOOLS.map(t => t[0]).join(', ')}.\n- [City data (JSON)](${site}/agent/${cityId}.json): lines, counted stations, ready-made plans with results.\n- [OKF bundle](${site}/okf/index.md): the same as Markdown concepts; one file: ${site}/okf.tar.gz\n- [Agent Skill](${site}/.well-known/agent-skills/altmetro/SKILL.md)\n- [AI Catalog](${site}/.well-known/ai-catalog.json), [API catalog](${site}/.well-known/api-catalog), [OpenAPI](${site}/openapi.json)\n- [Count of plans people sent](${site}/api/plans/summary?city=${cityId}) (JSON)\n- Simulate any plan: open ${site}/#p=<line ids joined with .>&w=<key:value,...> (the model runs in the page; with WebMCP the page offers simulate_plan and show_plan).\n\n## Lines\n\n${A.lines.map(l => `- [${l.name}](${site}/okf/lines/${l.id}.md): ${l.open ? `open, ${l.ridersToday.toLocaleString('en-IN')} boardings a day` : `${md(l.group)}; on its own +${l.onItsOwn.newJourneysADay.toLocaleString('en-IN')} journeys a day, ${l.onItsOwn.costPerNewJourneyText} per new journey`}`).join('\n')}\n\n## Plans\n\n${A.plans.filter(p => p.lines.length).map(p => `- [${p.name}](${site}/okf/plans/${slug(p.name)}.md): ${p.lines.length} lines, +${p.newJourneysADay.toLocaleString('en-IN')} journeys a day`).join('\n')}\n\n## Method\n\n- [The transport model](${site}/okf/method/model.md)\n- [Data sources](${site}/okf/method/data-sources.md)\n- [Research notes](${site}/okf/research/index.md)\n`;
  put('llms.txt', llms);
  put('llms-full.txt', llms + '\n\n' + [...okf].filter(([p]) => !p.endsWith('index.md') && !p.startsWith('stations/') && p !== 'log.md').map(([p, s]) => `<!-- okf/${p} -->\n${s}`).join('\n\n'));
  // robots.txt
  put('robots.txt', `# ${ORG}: public and open. Agents are welcome to read it.\nUser-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: ClaudeBot\nUser-agent: Claude-User\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nUser-agent: Google-Extended\nUser-agent: Applebot-Extended\nAllow: /\n\n# Agentic Resource Discovery\nAgentmap: ${site}/.well-known/ai-catalog.json\n`);
  return { files: okf.size, lines: A.lines.length, stations: A.stations.length, plans: A.plans.length };
}
