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
import { measureMarginalOf } from '../src/marginal.js';
import { lineDay, advise, hoursText, HOURS } from '../src/service.js';
import { findGaps } from '../src/gaps.js';
import { FEATURES, READING } from '../src/features.js';
import { placeList, placeFacts, placeMd, km as kmBetween } from '../server/places.js';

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
  ['get_place', 'Everything near one area (for example "Varthur"): rail lines with model results, stations with walking grades, road works with delays, lakes near the lines, and dated news.'],
  ['search', 'Search lines and stations by name.'],
  ['get_how_to', 'How to use the site: every feature, where it is on the screen, how to use it, and which tool gives the same facts. Start here to explain the site to a person.'],
  ['get_trains', 'Trains of one line or all lines: maker, where built, signalling, timetable, and how full the busiest part is hour by hour, with advice on more or fewer trains.'],
  ['get_gaps', 'Where the next line should go: the busiest road corridors with no metro line along them, and the lines that run along the most of that travel (today and with the official plan).'],
  ['get_station_access', 'Getting to any station (open or future): street layout for walking grade (A to E) and its parts, feeder bus routes, bus trips nearby, people beyond a walk, parking facts. Rank stations with sort "best_walking" or "worst_walking" (open: true, a line, a limit).'],
  ['get_feeder_gaps', 'Open stations where a feeder bus would help most: no feeder route, many people living 1 to 3.5 km away.'],
  ['get_access_options', 'Measures that help people reach the stations of one stretch (for example a skywalk, links into campuses, shuttles), with new journeys, cost and cost per new rider.'],
];

const iso = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const y = v => JSON.stringify(v == null ? '' : String(v));   // a YAML string (JSON strings are valid YAML)
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const md = s => String(s == null ? '' : s).replace(/\r/g, '');
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };

// ---------------------------------------------------------------- the facts, with model results
export function agentData(cityId, site) {
  const { D, CAL, skim, city } = readCity(cityId), M = createModel(D, skim, CAL), fmt = makeFmt(city.units);
  M.setCostBasis('official');   // agent data: "cost" is the official cost; the likely cost is given next to it (costLikely, costHigh)
  const RISK = M.costRisk;
  const OPEN = M.lines.filter(l => l.cat === 'open').map(l => l.id), CAND = M.lines.filter(l => l.cat !== 'open');
  const today = M.scenario(OPEN), refRpk = today.journeys / today.km, RATE = { strongRpk: 0.4, strongCost: 0, weakRpk: 0.15, weakCost: 0, ...(city.rating || {}) };
  const groups = Object.fromEntries(city.groups || []), cache = new Map(), rnd = v => Math.round(v);
  const rating = m => { const r = m.rpk / refRpk; return r >= RATE.strongRpk || m.cpr <= RATE.strongCost ? 'Strong' : r < RATE.weakRpk && m.cpr > RATE.weakCost ? 'Weak' : 'Fair'; };
  const unit = city.units?.costUnit || '', cur = city.units?.currency || '';
  const lines = M.lines.map(L => {
    const o = { id: L.id, name: L.name, system: L.mode === 'sub' ? (city.brand?.subName || 'regional rail') : (city.brand?.railName || 'metro'), open: L.cat === 'open',
      group: L.cat === 'open' ? 'Open today' : groups[L.cat] || L.cat, status: L.status || null, route: L.route || null, km: L.km, stations: L.stations.map(s => s.name),
      cost: L.cost ?? null, costEstimate: !!L.costEst, ...(L.costLikely != null ? { costLikely: L.costLikely, costHigh: L.costHigh, costStage: RISK?.stages[L.costStage]?.name || null } : {}), costUnit: `${cur} ${unit}`.trim(), target: L.target || null, opened: L.opened || null,
      origin: L.origin || null, proposedBy: L.proposedBy || null, startsFrom: L.requires || null, note: L.note || null, costNote: L.costNote || null, ...(L.contracts ? { contractsAwarded: L.contracts.map(c => ({ what: c.w, contractor: c.by, crore: c.cr, gst: c.gst || null, when: c.when, ended: c.ended, source: c.src })), contractsNote: L.contractsNote || null } : {}),
      forText: L.forText || null, againstText: L.againstText || null, officialForecast: L.official || null, officialNote: L.officialNote || null, sources: L.sources || [],
      latestNews: L.news?.length ? L.news.map(n => ({ date: n.d, text: n.t, source: n.src })) : null,
      link: `${site}/#p=${L.cat === 'open' ? '' : L.id}` };
    if (L.cat === 'open') { o.ridersToday = rnd(today.lineStats[L.id].board); o.link = `${site}/`; }
    else { const m = marginalOf(M, OPEN, L, M.WORLD0, today, cache); o.onItsOwn = { newJourneysADay: rnd(m.dJ), ridersADay: rnd(m.board), newJourneysPerKm: rnd(m.rpk), costPerNewJourney: rnd(m.cpr), costPerNewJourneyText: fmt.rider(m.cpr, 1), ...(L.costLikely != null ? { costPerNewJourneyLikely: rnd(L.costLikely * M.costUnit / Math.max(1, m.dJ)) } : {}), rating: rating(m) }; }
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
    return { name, lines: list, journeysADay: rnd(sc.journeys), newJourneysADay: rnd(im.dJ), cost: im.cost, costLikely: im.costLikely, costUnit: `${cur} ${unit}`.trim(), costPerNewJourney: im.costPerRider ? rnd(im.costPerRider) : null,
      vehicleTripsOffTheRoadADay: rnd(im.vehTrips), exhaustPm25CutKgADay: +im.pmKg.toFixed(1), netCo2TonnesADay: +im.netCo2.toFixed(0), railShareOfMotorisedTrips: +sc.share.metro.toFixed(4),
      networkKm: +sc.km.toFixed(1), ...(() => { const P = planNature(D.nature, list); return P ? { treesCutOrMoved: P.trees, lakesTouched: P.touched.length } : {}; })(), link: `${site}/#p=${[...list].sort().join('.')}` }; });
  // ---- trains through the day (src/service.js): open lines in today's city; a future line in the city with it built on its own
  const SVC = city.service || {}, TRN = city.trains?.lines || {}, rules = id => ({ ...(SVC.rules || {}), minGap: SVC.lines?.[id]?.minGap || 2 });
  const dayOut = (sc, id) => { const d = lineDay(M, sc, today, D, id); if (!d) return null; const a = advise(d, rules(id)), pk = a.peak;
    return { source: d.real ? `real counts by hour (${D.hourly.asOf})` : 'model: its busiest hour, spread over the day with the city\'s hourly shape', trainCapacity: d.trainCap,
      busiest: pk ? { hour: pk.h, peopleAnHourOneWay: rnd(pk.demand), from: pk.from, to: pk.to, gapMinutes: pk.gap, capacityAnHour: rnd(pk.cap), shareOfFull: +pk.load.toFixed(2) } : null,
      verdict: a.verdict === 'fewer' && !d.real ? 'about right (the model sees room for fewer; no real counts)' : a.verdict, moreTrains: a.more.length ? { hours: hoursText(a.more.map(x => x.h)), gapThatWouldDo: Math.min(...a.more.map(x => x.need)) } : null,
      fewerTrains: a.fewer.length ? { hours: hoursText(a.fewer.map(x => x.h)), couldRunEvery: Math.min(...a.fewer.map(x => x.could)) } : null,
      hourly: HOURS.map(hh => { const x = d.hours[hh]; return { hour: hh, peopleAnHourOneWay: rnd(x.demand), gapMinutes: x.gap, capacityAnHour: rnd(x.cap), shareOfFull: x.cap ? +x.load.toFixed(2) : null }; }) }; };
  for (const o of lines) { const L = M.lineById[o.id]; if (TRN[o.id]) o.trains = TRN[o.id]; if (SVC.lines?.[o.id]) o.timetable = { ...SVC.lines[o.id], note: SVC.note || null };
    let sc = today; if (L.cat !== 'open') { const req = []; for (let r = L.requires; r && !req.includes(r) && M.lineById[r]; r = M.lineById[r].requires) req.push(r); sc = M.scenario([...OPEN, ...req, L.id], M.WORLD0, today); }
    o.throughTheDay = dayOut(sc, o.id); }
  // ---- getting to the stations (stations.json): walking grade, feeders, parking, people beyond a walk
  const ST = D.stations, stationAccess = [];
  if (ST) { const byName = new Map(); for (const L of M.lines) for (const s of L.stations) { const e = byName.get(s.name) || byName.set(s.name, { lines: new Set(), ends: false, lat: s.lat, lng: s.lng, approx: !!s.approx }).get(s.name); e.lines.add(L.id);
      if (e.approx && !s.approx) Object.assign(e, { lat: s.lat, lng: s.lng, approx: false }); }   // a station placed by hand wins over an auto-placed stop of the same name
    for (const L of M.lines) { const st = L.loop ? L.stations.slice(0, -1) : L.stations; for (const s of [st[0], st[st.length - 1]]) if (byName.get(s.name)) byName.get(s.name).ends = true; }
    for (const [name, f] of Object.entries(ST.stations)) { const e = byName.get(name); if (!e) continue; const far = Math.hypot((e.lat - M.centre[0]) * 110.574, (e.lng - M.centre[1]) * 111.32 * Math.cos(M.centre[0] * Math.PI / 180)) > 14;
      stationAccess.push({ name, lines: [...e.lines].map(id => lineOf[id].name), open: [...e.lines].some(id => lineOf[id].open),
        walking: f.grade ? { grade: f.grade, score: f.walk, reachOnFootIn800mShare: f.reach, blockFaces90PercentUnderMetres: f.p90 ?? null, wideFastRoadKmWithin300m: f.bigKm, points: { reach: f.pts[0], blocks: f.pts[1], wideRoads: f.pts[2] }, markedCrossingsWithin500m: f.crossings, mainRoadsWithMappedFootpathShare: f.sidewalk ?? null } : null,
        feederRoutes: f.feeders || [], feederTripsAWeekday: f.feederTrips ?? null, busTripsAWeekdayWithin400m: f.busTrips ?? null, peopleLiving1to3_5kmAway: f.needPop ?? null, jobs1to3_5kmAway: f.needJobs ?? null, beyondWalkCountedWith: f.needCtx === 'open' ? 'the open network' : f.needCtx ? `its line built (${f.needCtx})` : null,
        parking: { none: !!f.parkNone, twoWheelers: f.parkTwBm ?? null, cars: f.parkCarBm ?? null, source: f.parkSrc || f.parkNoneSrc || null, proposedTwoWheelers: f.parkTwProp ?? null, proposedCars: f.parkCarProp ?? null, proposedSource: f.parkPropSrc || null, freeCycleParking: !!f.freeCycle, mappedPlacesWithin400m: { cars: f.parkCar || 0, twoWheelers: f.parkTw || 0, cycles: f.parkBike || 0 } },
        role: e.ends || e.lines.size > 1 || far ? 'park-and-ride station (an end, an interchange or far from the centre)' : 'city station: walk, bus or drop-off', lat: +e.lat.toFixed(5), lng: +e.lng.toFixed(5) }); } }
  const feederGaps = stationAccess.filter(s => s.open && !s.feederRoutes.length && s.beyondWalkCountedWith === 'the open network').sort((a, b) => b.peopleLiving1to3_5kmAway - a.peopleLiving1to3_5kmAway).slice(0, 15)
    .map(s => ({ name: s.name, lines: s.lines, peopleLiving1to3_5kmAway: s.peopleLiving1to3_5kmAway, busTripsAWeekdayWithin400m: s.busTripsAWeekdayWithin400m, walkingGrade: s.walking?.grade ?? null }));
  // ---- gaps: road travel with no line along it (src/gaps.js), today and with the official plan
  const gapsOf = (sc, on, label) => { const g = findGaps(M, sc, on, 8); return { plan: label, corridors: g.places.map((p, i) => ({ rank: i + 1, near: p.near.name, direction: p.dir, roadJourneysADayAlongIt: rnd(p.v), lat: +p.lat.toFixed(4), lng: +p.lng.toFixed(4) })),
    linesThatRunAlongTheMost: g.lines.filter(x => M.lineById[x.id].cat !== 'open').slice(0, 8).map(x => ({ id: x.id, name: lineOf[x.id].name, score: rnd(x.per), rating: lineOf[x.id].onItsOwn?.rating ?? null })) }; };
  const basis = (city.presets || []).find(p => p[0] === city.budget?.basis), offIds = basis && Array.isArray(basis[1]) ? basis[1].filter(id => M.lineById[id] && M.lineById[id].cat !== 'open') : [];
  const gaps = { method: 'Road trips of 5 km or more (model) drawn as straight lines from start to end, counted on a 1 km grid in their direction; a line scores on the travel within 1 km of its track that runs its way, per km of line.',
    today: gapsOf(today, OPEN, 'Today'), ...(offIds.length ? { officialPlan: gapsOf(M.scenario([...OPEN, ...offIds], M.WORLD0, today), [...OPEN, ...offIds], basis[0]) } : {}) };
  // ---- ways to reach the stations of one stretch (city.json access)
  const acc = M.access ? { line: lineOf[M.access.line].name, lineId: M.access.line, title: D.access.title, intro: D.access.intro, notes: D.access.notes, sources: D.access.sources,
    options: M.access.measures.map(m => { const g = measureMarginalOf(M, OPEN, m.id, M.WORLD0, today, cache); return { id: m.id, name: m.name, what: m.sub, newJourneysADay: rnd(g.dJ), cost: +g.cost.toFixed(1), costLow: +g.costLo.toFixed(1), costHigh: +g.costHi.toFixed(1), costUnit: `${cur} ${unit}`.trim(), costPerNewJourney: rnd(g.cpr), costPerNewJourneyText: fmt.rider(g.cpr, 1), link: `${site}/#p=${[M.access.line, m.id].sort().join('.')}` }; }) } : null;
  const k = CAL?.checks || {};
  const works = (M.works || []).map(w => ({ id: w.id, name: w.name, kind: w.kind, road: w.road, status: w.status, start: w.start, target: w.target, cost: w.cost, lat: w.at[0], lng: w.at[1], approxPosition: w.approxPosition,
    delayMinutesPerVehicleMorningPeak: w.impact, note: w.note, news: (w.news || []).map(n => ({ date: n.d, text: n.t, source: n.src })), sources: w.sources }));
  const pastWorks = (D.roadworks?.past || []).map(p => ({ id: p.id, name: p.name, opened: p.opened, cost: p.cost, evidence: p.evidence, sources: p.sources }));
  const out = { generatedAt: iso(), site, roadworks: { works, past: pastWorks, method: 'Junction model (HCM signal delay), checked against Silk Board, Hebbal and Hosakerehalli openings. Rough sizes.' }, city: { id: cityId, name: city.name, baseYear: M.WORLD0.year, currency: cur, costUnit: unit, people: rnd(M.popTot) },
    today: { journeysADay: rnd(today.journeys), networkKm: +today.km.toFixed(1), stations: today.hubs.length, railShareOfMotorisedTrips: +today.share.metro.toFixed(4), motorisedTripsADay: rnd(today.totals.all) },
    ridershipPeriod: R.period || null, stationPairPeriod: R.odPeriod || null,
    fit: { realJourneysADay: k.obsTotal ?? null, modelJourneysADay: k.calTotal ?? null, stationPairPatternR2: k.odR2 ?? null, fareHikeResponse: k.fareHike ?? null, corridorR2: k.corridorR2 ?? null, fitted: CAL?.built || null },
    worldSettings: { year: [M.WORLD0.year, D.pop.proj?.central?.at(-1)?.[0] ?? M.WORLD0.year], path: ['low', 'central', 'high'], fare: [0.5, 2], freq: [0.5, 2], subFreq: [0.2, 2], feeder: [0.7, 1.6], carCost: [0.7, 2], parking: [0, city.world?.parking?.max ?? 300], roadCap: [0, 0.3], wfh: [0, 0.3], tod: [0, 0.4], grid: [0.1, 0.9], busFleet: [0.5, 3], busLanes: [0, 1], busFare: [0, 2], longRun: 'boolean', cutBuses: 'boolean', subDprFare: 'boolean' },
    lines, stations, plans, stationAccess, feederGaps, gaps, accessOptions: acc, features: FEATURES, reading: READING,
    walkingMethod: ST ? ST.method : null, walkingGrades: ST ? ST.grades : null, stationNotes: ST ? ST.notes : [], hourlySource: D.hourly ? { asOf: D.hourly.asOf, source: D.hourly.source, note: D.hourly.note, lines: Object.keys(D.hourly.lines) } : null,
    trainCost: SVC.trainCost ? { perTrain: SVC.trainCost, unit: `${cur} ${unit}`.trim(), note: SVC.trainCostNote } : null, about: city.about || {}, disclaimer: city.brand?.disclaimer || null };
  // the full address of every Markdown page, near the top: some assistants open only addresses they have seen written out
  for (const l of out.lines) l.page = `${site}/okf/lines/${l.id}.md`;
  for (const w of [...out.roadworks.works, ...out.roadworks.past]) w.page = `${site}/okf/roadworks/${w.id}.md`;
  const placePages = Object.fromEntries(placeList(out).map(p => [p.name, `${site}/okf/places/${p.slug}.md`]));
  const { generatedAt, ...rest } = out;
  return { generatedAt, site, startHere: { note: 'Open the exact addresses written in this file. Page addresses cannot always be guessed from a name.', places: `${site}/okf/places/index.md`, lines: `${site}/okf/lines/index.md`, roadWorks: `${site}/okf/roadworks/index.md`, guide: `${site}/okf/guide.md`, placePagesBelow: 'placePages: the page of every area, by name. Each line and road work also has its page.' }, placePages, ...rest };
}

// ---------------------------------------------------------------- Markdown for the new analyses (used in the OKF bundle and llms-full.txt)
const nIN = v => v == null ? '' : Number(v).toLocaleString('en-IN');
function newsMd(list) { return list?.length ? `\n# Latest news\n\n${list.map(n => `* **${md(n.date)}**: ${md(n.text)}${n.source ? ` [Source](${n.source})` : ''}`).join('\n')}\n` : ''; }
// the example place: the one with the most lines near it (no city name is written into the engine)
const placeExample = A => { let best = null; for (const p of placeList(A)) { const n = placeFacts(A, p).lines.length; if (!best || n > best.n) best = { p, n }; } return best.p; };
let NEAR = null, PLACES = [];   // set by okfBundle: the agent data and its places, for the links between pages
const accessOf = name => (NEAR?.stationAccess || []).find(x => x.name === name);
const placeOfStation = name => { const s = accessOf(name); if (!s) return null; let best = null; for (const p of PLACES) { const d = kmBetween([s.lat, s.lng], [p.lat, p.lng]); if (!best || d < best.d) best = { p, d }; } return best && best.d <= 1.5 ? best.p : null; };
function lineNearMd(L) {
  let b = `\n# Stations\n\nWalking grade: A (easy to reach on foot) to E (hard). Each place page has everything near the station.\n\n| Station | Walking grade (score) | Place page |\n|---|---|---|\n`;
  b += L.stations.map(n => { const s = accessOf(n), p = placeOfStation(n); return `| ${md(n)} | ${s?.walking ? `${s.walking.grade} (${s.walking.score})` : '-'} | ${p ? `[${p.name}](../places/${p.slug}.md)` : '-'} |`; }).join('\n') + '\n';
  const pts = L.stations.map(accessOf).filter(Boolean), works = (NEAR?.roadworks?.works || []).filter(w => w.kind !== 'metro' && pts.some(s => kmBetween([s.lat, s.lng], [w.lat, w.lng]) <= 1));
  if (works.length) b += `\n# Road works near this line\n\nFlyovers and underpasses within 1 km of a station of this line. Delay for each vehicle in the morning peak, minutes (model, rough).\n\n| Work | Status | Before work | At opening | 5 years on | 5 years, not built |\n|---|---|---|---|---|---|\n`
    + works.map(w => { const I = w.delayMinutesPerVehicleMorningPeak || {}; return `| [${md(w.name)}](../roadworks/${w.id}.md) | ${md(w.status)} | ${I.before} | ${I.opened} | ${I.longRun} | ${I.longNoBuild} |`; }).join('\n') + '\n';
  return b;
}
function workNearMd(w) {
  const near = (NEAR?.stationAccess || []).map(s => ({ s, d: kmBetween([s.lat, s.lng], [w.lat, w.lng]) })).filter(x => x.d <= 1.5).sort((a, b) => a.d - b.d); if (!near.length) return '';
  const lines = [...new Set(near.flatMap(x => x.s.lines))].map(n => NEAR.lines.find(l => l.name === n)).filter(Boolean), p = placeOfStation(near[0].s.name);
  return `\n# Rail lines near it\n\nLines with a station within 1.5 km.${p ? ` Everything near it: [${p.name}](../places/${p.slug}.md).` : ''}\n\n${lines.map(l => `* [${md(l.name)}](../lines/${l.id}.md): ${l.open ? 'open' : md(l.status || '')}`).join('\n')}\n`;
}
function trainsMd(L) {
  const T = L.trains, d = L.throughTheDay; if (!T && !d) return '';
  let b = '\n# The trains\n\n';
  if (T) b += `| Fact | Value |\n|---|---|\n${[['Made by', T.maker], ['Built at', T.built], ['Trains', T.fleet], ['Train', T.cars + (T.cap ? `, ${nIN(T.cap)} people when full` : '')], ['Top speed', T.speed], ['Signalling', T.signal], ['Driving', T.auto]].filter(r => r[1]).map(r => `| ${r[0]} | ${md(r[1])} |`).join('\n')}\n` + (T.notes ? `\n${md(T.notes)}\n` : '');
  if (L.timetable) b += `\nTimetable: a train every ${L.timetable.peak} min at the peak, ${L.timetable.off} min at other times${L.timetable.weak ? ' (from news; may be a minute off)' : ''}.\n`;
  if (d && d.busiest) { const k = d.busiest; b += `\n## Through the day (${md(d.source)})\n\nBusiest: ${k.hour}:00${k.from ? `, ${md(k.from)} to ${md(k.to)}` : ''}: ${nIN(k.peopleAnHourOneWay)} people an hour one way, ${Math.round(k.shareOfFull * 100)}% of what the trains carry (every ${k.gapMinutes} min).\n`
    + (d.moreTrains ? `\n**More trains ${d.moreTrains.hours}**: over full; a train every ${d.moreTrains.gapThatWouldDo} min would keep it under 85% full.\n` : '')
    + (d.fewerTrains ? `\n**${/^real/.test(d.source) ? 'Room for fewer trains' : 'The model sees room for fewer trains'} ${d.fewerTrains.hours}**: under a third full; every ${d.fewerTrains.couldRunEvery} min or so would do.\n` : '')
    + (!d.moreTrains && !d.fewerTrains ? '\nAbout right all day.\n' : '')
    + `\n| Hour | People an hour (busiest part, one way) | Gap (min) | Trains carry | Full |\n|---|---|---|---|---|\n${d.hourly.filter(x => x.gapMinutes).map(x => `| ${x.hour}:00 | ${nIN(x.peopleAnHourOneWay)} | ${+x.gapMinutes.toFixed(1)} | ${nIN(x.capacityAnHour)} | ${Math.round(x.shareOfFull * 100)}% |`).join('\n')}\n`; }
  return b;
}
function accessMd(s) {
  if (!s) return ''; const w = s.walking, P = s.parking;
  let b = '\n# Getting to the station\n\n';
  if (w) b += `Street layout for walking: **${w.grade}** (${w.score} of 100). Reach on foot in 800 m: ${Math.round(w.reachOnFootIn800mShare * 100)}% of the circle (${w.points.reach} of 40). Block faces: 90% under ${w.blockFaces90PercentUnderMetres ?? '?'} m (${w.points.blocks} of 40). Wide fast roads within 300 m: ${w.wideFastRoadKmWithin300m} km (${w.points.wideRoads} of 20). Marked crossings within 500 m (as mapped): ${w.markedCrossingsWithin500m}.\n\n`;
  b += `Feeder buses: ${s.feederRoutes.length ? s.feederRoutes.join(', ') + (s.feederTripsAWeekday ? ` (${nIN(s.feederTripsAWeekday)} trips a weekday)` : '') : 'none within 400 m'}.` + (s.busTripsAWeekdayWithin400m != null ? ` All bus trips stopping within 400 m: ${nIN(s.busTripsAWeekdayWithin400m)} a weekday.` : '') + (s.peopleLiving1to3_5kmAway != null ? ` People living 1 to 3.5 km away (beyond a walk): ${nIN(s.peopleLiving1to3_5kmAway)}.` : '') + '\n\n';
  b += `Parking: ${P.none ? `none (${P.source})` : P.twoWheelers != null ? `${nIN(P.twoWheelers)} two-wheelers${P.cars != null ? `, ${nIN(P.cars)} cars` : ''} (${P.source})` : P.proposedTwoWheelers != null ? `proposed ${nIN(P.proposedTwoWheelers)} two-wheelers${P.proposedCars ? `, ${nIN(P.proposedCars)} cars` : ''} (${P.proposedSource})` : 'not listed'}.${P.freeCycleParking ? ' Free cycle parking.' : ''} Role: ${s.role}.\n`;
  return b;
}

// ---------------------------------------------------------------- OKF bundle
function okfBundle(A, city, research, gen) {
  NEAR = A; PLACES = placeList(A);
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
      + `| Length | ${L.km} km, ${L.stations.length} stations |\n` + (L.cost != null ? `| Cost | ${L.costUnit} ${L.cost.toLocaleString('en-IN')}${L.costEstimate ? ' (estimate)' : ''}${L.costLikely != null && L.costLikely !== L.cost ? `; likely ${L.costLikely.toLocaleString('en-IN')}, high ${L.costHigh.toLocaleString('en-IN')} (stage: ${md(L.costStage || '')})` : ''} |\n` : '') + (L.proposedBy ? `| Asked for by | ${md(L.proposedBy)} |\n` : '') + (L.startsFrom ? `| Starts from | [${A.lines.find(x => x.id === L.startsFrom)?.name}](${L.startsFrom}.md) |\n` : '');
    b += L.open ? `\n# Riders today (model fitted to real counts)\n\n${L.ridersToday.toLocaleString('en-IN')} boardings a day.\n` : `\n# What the model says\n\nBuilt on its own, in today's city: **+${m.newJourneysADay.toLocaleString('en-IN')} journeys a day**, ${m.ridersADay.toLocaleString('en-IN')} riders on the line, ${m.newJourneysPerKm.toLocaleString('en-IN')} new journeys per km, ${m.costPerNewJourneyText} per new daily journey. Rating: ${m.rating}.\n\nRough size, not a forecast. Simulate it with other lines: [open on the map](${L.link}).\n`;
    if (L.officialForecast) b += `\nOfficial forecast: ${L.officialForecast.toLocaleString('en-IN')} riders a day (${md(L.officialNote)}).\n`;
    if (L.note || L.costNote) b += `\n# Notes\n\n${[L.note, L.costNote].filter(Boolean).map(md).join('\n\n')}\n`;
    if (L.contractsAwarded) b += `\n# Contracts awarded\n\n| Work | Contractor | Crore | When | Note |\n|---|---|---|---|---|\n${L.contractsAwarded.map(c => `| ${md(c.what)} | ${md(c.contractor)} | ${c.crore != null ? c.crore.toLocaleString('en-IN') + (c.gst === 'excl' ? ' plus GST' : '') : 'not published'} | ${md(c.when)} | ${c.ended ? 'ended: the contractor left' : ''}${c.source ? ` [source](${c.source})` : ''} |`).join('\n')}\n\n${md(L.contractsNote || '')}\n`;
    if (L.costToNature) { const c = L.costToNature, row = w => `* ${md(w.name)}${w.hectares ? ` (${w.hectares} ha)` : ''}: ${w.metresOverWater} m over the water, ${w.metresInBufferZone} m in its ${w.bufferZoneMetres} m buffer zone, ${w.metresWithin30m} m within 30 m${w.shapeIsGuessHere ? ' (rough: line shape is a guess here)' : ''}`;
      b += `\n# Cost to nature\n\nTrees cut or moved: ${c.treesCutOrMoved.toLocaleString('en-IN')} (${c.treesBasis}). Streams and drains crossed: ${c.drainsCrossed}.\n` + (c.treesNote ? `\n${md(c.treesNote)}\n` : '')
        + (c.lakesTouched.length ? `\nLakes touched (track over the water or in the lake's buffer zone, Karnataka law of Feb 2026):\n\n${c.lakesTouched.map(row).join('\n')}\n` : '\nNo lake touched.\n')
        + (c.lakesWithin30m.length ? `\nLakes within 30 m (outside the buffer zone):\n\n${c.lakesWithin30m.map(row).join('\n')}\n` : '') + (c.lakeNote ? `\n${md(c.lakeNote)}\n` : ''); }
    if (L.forText) b += `\n# The debate\n\n**For:** ${md(L.forText)}\n\n**Against:** ${md(L.againstText)}\n`;
    b += newsMd(L.latestNews);
    b += trainsMd(L);
    b += lineNearMd(L);
    put(`lines/${L.id}.md`, b); lineRows.push(`* [${L.name}](${site}/okf/lines/${L.id}.md) - ${md(L.open ? 'Open' : L.group)}. ${L.km} km${L.cost != null ? `, ${L.costUnit} ${L.cost.toLocaleString('en-IN')}` : ''}`);
  }
  put('lines/index.md', `# Lines of ${N}\n\n${lineRows.join('\n')}\n`);
  // stations with real counts
  const stRows = [];
  for (const s of A.stations) {
    let b = front({ type: 'Station', title: s.name, description: `${s.boardingsADay.toLocaleString('en-IN')} boardings a day (real count, ${A.ridershipPeriod})`, tags: ['station', 'real-count'], generated: gen, latitude: s.lat, longitude: s.lng,
      sources: [{ id: 'bmrcl-rti', resource: 'https://github.com/Vonter/bmrcl-ridership-hourly', title: 'BMRCL hourly ridership via RTI, published by Vonter (ODbL)' }] }) + `# ${s.name}\n\n`;
    b += `Lines: ${s.lines.join(', ')}.\n\n| Count (${A.ridershipPeriod}) | A day |\n|---|---|\n| Boardings | ${s.boardingsADay.toLocaleString('en-IN')} |\n| Exits | ${s.exitsADay.toLocaleString('en-IN')} |\n` + (s.weekdayBoardings != null ? `| Boardings, weekday | ${s.weekdayBoardings.toLocaleString('en-IN')} |\n| Boardings, weekend | ${s.weekendBoardings.toLocaleString('en-IN')} |\n` : '') + '[^bmrcl-rti]\n';
    if (s.topDestinations.length) b += `\n# Where its riders go (${A.stationPairPeriod})\n\n${s.topDestinations.map(t => `* ${md(t.station)}: ${t.tripsADay.toLocaleString('en-IN')} trips a day, both directions`).join('\n')}\n`;
    b += accessMd((A.stationAccess || []).find(x => x.name === s.name));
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
      + `\n# Delay for each vehicle, morning peak (model, rough)\n\n| Phase | Minutes |\n|---|---|\n| Before work | ${I.before} |\n| While it is built | ${I.building} |\n| When it opens | ${I.opened} |\n| 5 years after opening | ${I.longRun} |\n| 5 years, no flyover | ${I.longNoBuild} |\n\nAt opening the junction gets about ${Math.round((I.junctionRelief || 0) * 100)}% better and the next signal waits about ${I.nextSignalDelayFactor} times longer.` + (w.note ? `\n\n${md(w.note)}` : '') + '\n' + newsMd(w.news) + workNearMd(w));
    wRows.push(`* [${w.name}](${site}/okf/roadworks/${w.id}.md) - ${md(w.status)}`); }
  for (const p of A.roadworks?.past || []) { put(`roadworks/${p.id}.md`, front({ type: 'Past Road Work', title: p.name, description: `Opened ${p.opened}`, tags: ['flyover', 'evidence'], generated: gen, sources: srcs(p.sources) }) + `# ${p.name}\n\nOpened ${md(p.opened)}.\n\n${p.evidence.map(e => `* ${md(e)}`).join('\n')}\n`); wRows.push(`* [${p.name}](${site}/okf/roadworks/${p.id}.md) - opened ${md(p.opened)}: what it did`); }
  if (wRows.length) put('roadworks/index.md', `# Road works\n\nFlyovers and underpasses being built, and what past ones did.\n\n${wRows.join('\n')}\n`);
  // places: everything near one area in one page (server/places.js; the MCP tool get_place gives the same)
  const pRows = [];
  for (const p of PLACES) { const f = placeFacts(A, p);
    put(`places/${p.slug}.md`, placeMd(A, f, front({ type: 'Place', title: p.name, description: `Rail lines, stations, walking, road works, lakes and news near ${p.name}`, tags: ['place'], generated: gen, latitude: p.lat, longitude: p.lng })));
    pRows.push(`* [${p.name}](${site}/okf/places/${p.slug}.md) - ${f.lines.map(l => l.name).join(', ')}`); }
  put('places/index.md', `# Places\n\nOne page for each area with a station, open or planned. Each page has the lines, the stations near it with their walking grade, road works with their delays, lakes near the lines and dated news.\n\n${pRows.join('\n')}\n`);
  // the guide: every feature of the site (src/features.js)
  put('guide.md', front({ type: 'Guide', title: `How to use the ${N} metro simulator`, description: 'Every feature: where it is, how to use it, and how an agent gets the same facts', resource: site, generated: gen })
    + `# How to use the site\n\n${A.reading.map(t => `* ${md(t)}`).join('\n')}\n\n` + A.features.map(f => `## ${md(f.name)}\n\n**Where:** ${md(f.where)}\n\n${md(f.what)}\n\n**How:**\n\n${f.how.map(t => `* ${md(t)}`).join('\n')}\n\n**For agents:** ${md(f.agent)}\n`).join('\n'));
  // trains of every line
  put('trains.md', front({ type: 'Analysis', title: 'Trains: more or fewer?', description: 'How full each line gets, hour by hour, and where more or fewer trains are needed', generated: gen })
    + `# Trains: more or fewer?\n\n${A.hourlySource ? `Real counts by hour: ${md(A.hourlySource.asOf)} (${md(A.hourlySource.source)}), for ${A.hourlySource.lines.map(id => A.lines.find(l => l.id === id).name).join(', ')}. Other lines: the model.` : 'From the model.'} Full = every train full, about 6 people standing per square metre.${A.trainCost ? ` One train costs about ${A.trainCost.unit} ${A.trainCost.perTrain} (${md(A.trainCost.note)}).` : ''}\n\n`
    + `| Line | Busiest hour | Full | Advice |\n|---|---|---|---|\n${A.lines.filter(l => l.open && l.throughTheDay?.busiest).map(l => { const d = l.throughTheDay; return `| [${l.name}](lines/${l.id}.md) | ${d.busiest.hour}:00 | ${Math.round(d.busiest.shareOfFull * 100)}% | ${d.moreTrains ? `More trains ${d.moreTrains.hours} (every ${d.moreTrains.gapThatWouldDo} min)` : d.fewerTrains ? `${/^real/.test(d.source) ? 'Room for fewer' : 'Model sees room for fewer'} ${d.fewerTrains.hours}` : 'About right'} |`; }).join('\n')}\n\nEach line page has the hour-by-hour table and the train facts.\n`);
  // gaps
  const gmd = g => `## ${md(g.plan)}\n\n| # | Near | Direction | Road journeys a day along it |\n|---|---|---|---|\n${g.corridors.map(c => `| ${c.rank} | ${md(c.near)} | ${c.direction} | ${nIN(c.roadJourneysADayAlongIt)} |`).join('\n')}\n\nLines that run along the most of this travel: ${g.linesThatRunAlongTheMost.map(x => `[${x.name}](lines/${x.id}.md)${x.rating ? ` (${x.rating})` : ''}`).join(', ')}.\n`;
  put('gaps.md', front({ type: 'Analysis', title: 'Where should the next line go?', description: 'Road corridors with no metro line along them', generated: gen }) + `# Where should the next line go?\n\n${md(A.gaps.method)}\n\n${gmd(A.gaps.today)}\n${A.gaps.officialPlan ? gmd(A.gaps.officialPlan) : ''}`);
  // getting to the stations
  if (A.stationAccess?.length) {
    // the best and the worst open stations for walking, so that one page answers "which stations are most walkable"
    const walkRank = () => { const open = A.stationAccess.filter(s => s.open && s.walking), by = (d) => [...open].sort((a, b) => d * (a.walking.score - b.walking.score) || a.name.localeCompare(b.name)), row = (s, i) => `| ${i + 1} | ${md(s.name)} | ${s.lines.join(', ')} | ${s.walking.grade} (${s.walking.score}) | ${Math.round(s.walking.reachOnFootIn800mShare * 100)}% | ${s.walking.blockFaces90PercentUnderMetres ?? ''} m | ${s.walking.wideFastRoadKmWithin300m} km |`;
      const head = '| Rank | Station | Lines | Walking | Reach on foot in 800 m | 90% of blocks under | Wide fast roads within 300 m |\n|---|---|---|---|---|---|---|\n';
      return open.length ? `# Most walkable open stations (${open.length} open stations)\n\nEqual scores are in name order.\n\n${head}${by(-1).slice(0, 10).map(row).join('\n')}\n\n# Least walkable open stations\n\n${head}${by(1).slice(0, 10).map(row).join('\n')}\n\nMCP: get_station_access with sort "best_walking" or "worst_walking", open true, and a line or a limit.\n\n` : ''; };
    put('stations/access.md', front({ type: 'Analysis', title: 'Getting to the stations', description: 'Street layout for walking, feeder buses and parking at every station', generated: gen })
      + `# Getting to the stations\n\n${md(A.walkingMethod)}\n\n${(A.stationNotes || []).map(t => `* ${md(t)}`).join('\n')}\n\n${walkRank()}# Every station\n\n| Station | Lines | Walking | Feeder routes | People 1 to 3.5 km away |\n|---|---|---|---|---|\n`
      + A.stationAccess.map(s => `| ${md(s.name)} | ${s.lines.join(', ')} | ${s.walking ? `${s.walking.grade} (${s.walking.score})` : ''} | ${s.feederRoutes.join(' ')} | ${nIN(s.peopleLiving1to3_5kmAway)} |`).join('\n') + '\n');
    put('stations/feeder-gaps.md', front({ type: 'Analysis', title: 'Feeder buses: where they would help', description: 'Open stations with no feeder and many people beyond a walk', generated: gen })
      + `# Feeder buses: where they would help\n\n| Station | People 1 to 3.5 km away | Bus trips nearby a weekday | Walking |\n|---|---|---|---|\n${A.feederGaps.map(s => `| ${md(s.name)} | ${nIN(s.peopleLiving1to3_5kmAway)} | ${nIN(s.busTripsAWeekdayWithin400m)} | ${s.walkingGrade || ''} |`).join('\n')}\n`); }
  if (A.accessOptions) { const o = A.accessOptions;
    put('access-options.md', front({ type: 'Analysis', title: md(o.title), description: `Ways to reach the stations of ${md(o.line)}`, generated: gen, sources: o.sources.map((x, i) => ({ id: 'src-' + (i + 1), resource: x[1], title: x[0] })) })
      + `# ${md(o.title)} (${md(o.line)})\n\n${md(o.intro)}\n\n| Option | New journeys a day | Cost | Cost per new daily journey |\n|---|---|---|---|\n${o.options.map(x => `| [${md(x.name)}](${x.link}) | +${nIN(x.newJourneysADay)} | ${x.costUnit} ${x.cost} (${x.costLow} to ${x.costHigh}) | ${x.costPerNewJourneyText} |`).join('\n')}\n\n${o.notes.map(t => `* ${md(t)}`).join('\n')}\n`); }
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
  put('index.md', `---\nokf_version: "0.2"\n---\n\n# ${N}: metro and rail simulator\n\n> An interactive simulator of ${N}'s metro and suburban rail at ${site}. Real station ridership, future lines, and a transport model. Made from the same city pack as the site.\n\n# Contents\n\n* [How to use the site](guide.md) - every feature, where it is, how to use it\n* [Lines](lines/index.md) - ${A.lines.length} open and future lines, with facts, model results and their trains\n* [Trains: more or fewer?](trains.md) - how full each line gets, hour by hour\n* [Where should the next line go?](gaps.md) - road corridors with no metro along them\n* [Getting to the stations](stations/access.md) - walking grade, feeder buses, parking at every station; [where feeders would help](stations/feeder-gaps.md)${A.accessOptions ? '\n* [Ways to reach the stations](access-options.md) - ' + md(A.accessOptions.title) : ''}\n* [Stations](stations/index.md) - ${A.stations.length} stations with real counts\n* [Plans](plans/index.md) - ready-made plans with model results\n* [Places](places/index.md) - start here for a question about one area: lines, stations, walking, road works, lakes and news near it\n* [Road works](roadworks/index.md) - flyovers and underpasses being built, and what past ones did\n* [Method](method/index.md) - how the model works and where the data comes from\n* [Research notes](research/index.md) - the notes behind the data, with sources\n* [Change log](log.md) - history of this bundle\n\nCode MIT. Data: OpenStreetMap and BMRCL ridership under ODbL; settlement grid CC BY 4.0. Built by Sandeep Kelvadi (https://sandeepkelvadi.com/?utm_source=altmetro&utm_medium=ai-agent&utm_campaign=altmetro&utm_content=okf).\n`);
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
  const skill = `---\nname: altmetro\ndescription: Use ${site}, a simulator of ${N}'s metro and suburban rail, to answer questions about open and future lines, real station ridership, what a set of new lines would do (journeys, cost per rider, traffic, air), and which lines the public picks against the official plan.\n---\n\n# ${N} metro simulator (${ORG})\n\n## Fastest: MCP\n\nEndpoint \`${site}/mcp\` (Streamable HTTP, no auth, read-only). Tools: ${MCP_TOOLS.map(t => '`' + t[0] + '`').join(', ')}.\n\nStart with \`get_how_to\` to explain the site to a person, or read \`${site}/okf/guide.md\`.\n\n## What the site shows\n\n${A.features.map(f => `- **${f.name}**: ${f.what.split('. ')[0]}.`).join('\n')}\n\n## Without MCP\n\n- \`${site}/agent/${cityId}.json\`: all lines (facts, cost, model result on its own), counted stations, ready-made plans with results.\n- \`${site}/okf/index.md\`: the same as an Open Knowledge Format bundle of Markdown files (\`${site}/okf.tar.gz\` in one file).\n- \`${site}/api/plans/summary?city=${cityId}\`: live count of the plans people sent (JSON). \`n\` = plans; \`lines\` = plans that include each line.\n\n## Simulate any plan\n\nThe model runs in the browser. Build a link: \`${site}/#p=<line ids joined with .>&w=<key:value,...>\`, for example \`${site}/#p=irr.oar&w=year:2041,fare:0.8\`. World keys: year, path (low|central|high), fare, freq, subFreq, feeder, carCost, parking, roadCap, wfh, tod, grid, longRun (1), cutBuses (1), subDprFare (1). In a browser with WebMCP, the page offers the tools \`simulate_plan\` and \`show_plan\`.\n\n## Read the numbers right\n\n- Open stations are fitted to real BMRCL counts (${A.ridershipPeriod}). New lines come from a model: rough sizes, not forecasts.\n- "Journeys" count a rider once, even with changes of line. BMRCL's headline count is higher because it counts each line used.\n- Money is in ${A.city.currency}; line costs in ${A.city.currency} ${A.city.costUnit} (1 crore = 10 million).\n- Do not send plans to the public count on a person's behalf. The count is for people.\n\nBuilt by Sandeep Kelvadi (https://sandeepkelvadi.com/?utm_source=altmetro&utm_medium=ai-agent&utm_campaign=altmetro&utm_content=skill). Code MIT: https://github.com/sandeepkelvadi/altmetro.\n`;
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
  const llms = `# ${N} metro simulator (${ORG})\n\n> An interactive map and transport model of ${N}'s metro and suburban rail. Real station ridership for open lines; switch future lines on, set the world (year, fares, trains, roads) and see journeys, cost, traffic and air. People send their plans; the site counts which lines they pick against the official plan.\n\n## Start here\n\nOpen the exact addresses below. Page addresses cannot always be guessed from a name.\n\n- A question about one area: the list of place pages, ${site}/okf/places/index.md\n- Every line: ${site}/okf/lines/index.md\n- Flyovers and underpasses: ${site}/okf/roadworks/index.md\n- All the data in one file, with the address of every page (startHere, placePages, and page on each line and road work): ${site}/agent/${cityId}.json\n\nBuilt by Sandeep Kelvadi (https://sandeepkelvadi.com/?utm_source=altmetro&utm_medium=ai-agent&utm_campaign=altmetro&utm_content=llms). Code MIT: https://github.com/sandeepkelvadi/altmetro. Not an official BMRCL or K-RIDE product. Numbers for new lines are rough sizes, not forecasts.\n\nToday: ${A.today.journeysADay.toLocaleString('en-IN')} rail journeys a day on ${A.today.networkKm} km (${A.today.stations} stations), model fitted to real counts of ${A.ridershipPeriod}.\n\n## For agents\n\n- **A question about one area?** Start with its place page. All place pages: ${site}/okf/places/index.md (example: ${site}/okf/places/${placeExample(A).slug}.md ) One page has the lines, the stations with their walking grade, the flyovers with their delays, the lakes and dated news near it (MCP: get_place).\n- When you answer, give each number with its altmetro.com link, and say what you could not open.\n- [MCP server](${site}/mcp): Streamable HTTP, no auth, read-only. Server card: ${site}/.well-known/mcp/server-card.json. Tools: ${MCP_TOOLS.map(t => t[0]).join(', ')}.\n- [City data (JSON)](${site}/agent/${cityId}.json): lines, counted stations, ready-made plans with results.\n- [OKF bundle](${site}/okf/index.md): the same as Markdown concepts; one file: ${site}/okf.tar.gz\n- [Agent Skill](${site}/.well-known/agent-skills/altmetro/SKILL.md)\n- [AI Catalog](${site}/.well-known/ai-catalog.json), [API catalog](${site}/.well-known/api-catalog), [OpenAPI](${site}/openapi.json)\n- [Count of plans people sent](${site}/api/plans/summary?city=${cityId}) (JSON)\n- Simulate any plan: open ${site}/#p=<line ids joined with .>&w=<key:value,...> (the model runs in the page; with WebMCP the page offers simulate_plan and show_plan).\n\n## How to use the site\n\nFull guide: ${site}/okf/guide.md (MCP: get_how_to).\n\n${A.features.map(f => `- **${md(f.name)}** (${md(f.where)}): ${md(f.what)}`).join('\n')}\n\n## Analyses\n\n- [Trains: more or fewer?](${site}/okf/trains.md): how full each line gets hour by hour; where more or fewer trains are needed (MCP: get_trains)\n- [Where should the next line go?](${site}/okf/gaps.md): road corridors with no metro along them (MCP: get_gaps)\n- [Getting to the stations](${site}/okf/stations/access.md): walking grade, feeder buses, parking at every station; [where feeders would help](${site}/okf/stations/feeder-gaps.md) (MCP: get_station_access, get_feeder_gaps)${A.accessOptions ? `\n- [${md(A.accessOptions.title)}](${site}/okf/access-options.md): measures that help people reach the stations of ${md(A.accessOptions.line)} (MCP: get_access_options)` : ''}\n\n## Lines\n\n${A.lines.map(l => `- [${l.name}](${site}/okf/lines/${l.id}.md): ${l.open ? `open, ${l.ridersToday.toLocaleString('en-IN')} boardings a day` : `${md(l.group)}; on its own +${l.onItsOwn.newJourneysADay.toLocaleString('en-IN')} journeys a day, ${l.onItsOwn.costPerNewJourneyText} per new journey`}`).join('\n')}\n\n## Plans\n\n${A.plans.filter(p => p.lines.length).map(p => `- [${p.name}](${site}/okf/plans/${slug(p.name)}.md): ${p.lines.length} lines, +${p.newJourneysADay.toLocaleString('en-IN')} journeys a day`).join('\n')}\n\n## Method\n\n- [The transport model](${site}/okf/method/model.md)\n- [Data sources](${site}/okf/method/data-sources.md)\n- [Research notes](${site}/okf/research/index.md)\n`;
  put('llms.txt', llms);
  put('llms-full.txt', llms + '\n\n' + [...okf].filter(([p]) => !p.endsWith('index.md') && (!p.startsWith('stations/') || p === 'stations/access.md' || p === 'stations/feeder-gaps.md') && !p.startsWith('places/') && p !== 'log.md').map(([p, s]) => `<!-- okf/${p} -->\n${s}`).join('\n\n'));
  // robots.txt
  put('robots.txt', `# ${ORG}: public and open. Agents are welcome to read it.\nUser-agent: *\nAllow: /\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: ClaudeBot\nUser-agent: Claude-User\nUser-agent: Claude-SearchBot\nUser-agent: PerplexityBot\nUser-agent: Google-Extended\nUser-agent: Applebot-Extended\nAllow: /\n\n# Agentic Resource Discovery\nAgentmap: ${site}/.well-known/ai-catalog.json\n`);
  return { files: okf.size, lines: A.lines.length, stations: A.stations.length, plans: A.plans.length };
}
