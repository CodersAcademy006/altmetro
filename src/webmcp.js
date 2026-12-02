// WebMCP: tools that an AI agent inside the visitor's browser can call on this page (document.modelContext).
// The model runs here, in the page, so an agent can simulate any plan. Nothing is sent anywhere; no plan goes to the count.
// Browsers without WebMCP ignore this file.
import { S, M, OPEN, CAND, WORLD0, CITY, fmt, growthOf } from './core.js';
import { setPlan } from './app.js';
import { planLink } from './submit.js';

const mc = (typeof document !== 'undefined' && document.modelContext) || (typeof navigator !== 'undefined' && navigator.modelContext);
const RO = { readOnlyHint: true };
const ids = list => { const out = [], unknown = []; for (const q of list || []) { const k = String(q).toLowerCase(), L = M.lineById[k] || CAND.find(l => l.name.toLowerCase() === k); if (L && L.cat !== 'open') out.push(L.id); else unknown.push(q); } return { out: [...new Set(out)], unknown }; };
const NUM = { fare: [0.5, 2], freq: [0.5, 2], subFreq: [0.2, 2], feeder: [0.7, 1.6], carCost: [0.7, 2], roadCap: [0, 0.3], wfh: [0, 0.3], tod: [0, 0.4], grid: [0, 1.5], busFleet: [0.5, 3], busLanes: [0, 1], busFare: [0, 2] };
function worldOf(w = {}) { const W = { ...WORLD0 };
  for (const [k, [lo, hi]] of Object.entries(NUM)) if (typeof w[k] === 'number') W[k] = Math.min(hi, Math.max(lo, w[k]));
  if (typeof w.parking === 'number') W.parking = Math.max(0, w.parking); for (const k of ['longRun', 'cutBuses', 'subDprFare']) if (typeof w[k] === 'boolean') W[k] = w[k];
  if (['low', 'central', 'high'].includes(w.path)) W.path = w.path; if (Number.isInteger(w.year)) W.year = w.year; W.growth = growthOf(W.year, W.path); return W; }
const worldSchema = { type: 'object', description: 'Optional world settings (all are factors of today unless said otherwise)', properties: {
  year: { type: 'integer', description: `year of the city, ${WORLD0.year} to 2051` }, path: { type: 'string', enum: ['low', 'central', 'high'] }, fare: { type: 'number' }, freq: { type: 'number', description: 'metro trains per hour' },
  subFreq: { type: 'number', description: 'suburban trains per hour' }, feeder: { type: 'number' }, carCost: { type: 'number' }, parking: { type: 'number', description: `charge per trip in the centre, ${fmt.cur}` },
  roadCap: { type: 'number', description: 'new road space, 0 to 0.3' }, wfh: { type: 'number', description: 'share working from home, 0 to 0.3' }, tod: { type: 'number', description: 'homes and jobs moved next to stations, 0 to 0.4 (long run)' },
  grid: { type: 'number', description: 'kg CO2 per kWh' }, longRun: { type: 'boolean' }, cutBuses: { type: 'boolean' }, subDprFare: { type: 'boolean' } } };

function simulate({ lines = [], world } = {}) {
  const { out, unknown } = ids(lines), W = worldOf(world), ref = M.scenario(OPEN, W), sc = out.length ? M.scenario([...OPEN, ...out], W, ref) : ref, im = M.impact(sc, ref);
  return { lines: out, unknown, world: { year: W.year, path: W.path, longRun: W.longRun }, journeysADay: Math.round(sc.journeys), newJourneysADay: Math.round(im.dJ), withoutNewLines: Math.round(ref.journeys),
    cost: im.cost, costBasis: M.costBasis(), costOfficial: im.costOfficial, costUnit: `${fmt.cur} ${CITY.units?.costUnit || ''}`.trim(), costPerNewJourney: im.costPerRider ? Math.round(im.costPerRider) : null, networkKm: +sc.km.toFixed(1),
    vehicleTripsOffTheRoadADay: Math.round(im.vehTrips), exhaustPm25CutKgADay: +im.pmKg.toFixed(1), netCo2TonnesADay: +im.netCo2.toFixed(0), railShareOfMotorisedTrips: +sc.share.metro.toFixed(4),
    lineRiders: Object.fromEntries(out.map(id => [id, Math.round(sc.lineStats[id].board)])), roadRelief: im.corridors.filter(c => c.rel > 0.005).sort((a, b) => b.rel - a.rel).slice(0, 5).map(c => ({ road: c.name, fewerVehicles: +c.rel.toFixed(3) })),
    note: 'Model result: a rough size, not a forecast. Total travel is fixed, so new lines only win trips that exist.' };
}

const TOOLS = [
  { name: 'list_lines', title: 'List the lines', description: 'Open and future metro and suburban rail lines, with length, cost and what each future line adds on its own.', inputSchema: { type: 'object', properties: {} }, annotations: RO,
    execute: () => ({ open: OPEN.map(id => ({ id, name: M.lineById[id].name, ridersADay: Math.round(S.today.lineStats[id].board) })),
      future: CAND.map(L => ({ id: L.id, name: L.name, km: L.km, cost: L.cost, costOfficial: L.costOfficial ?? L.cost, costLikely: L.costLikely ?? L.cost, costHigh: L.costHigh ?? L.cost, status: L.status, startsFrom: L.requires || null, onItsOwn: S.marg[L.id] ? { newJourneysADay: Math.round(S.marg[L.id].dJ), costPerNewJourney: Math.round(S.marg[L.id].cpr) } : null })) }) },
  { name: 'simulate_plan', title: 'Simulate a plan', description: 'Run the transport model for a set of future lines in a world you choose, without changing the page. Returns journeys, cost, cost per new journey, traffic, air and CO2.',
    inputSchema: { type: 'object', properties: { lines: { type: 'array', items: { type: 'string' }, description: 'ids of future lines (see list_lines)' }, world: worldSchema }, required: ['lines'] }, annotations: RO, execute: simulate },
  { name: 'show_plan', title: 'Show a plan on the map', description: 'Switch these lines on in the page (and set the world), so the person sees the plan on the map. Returns a link to it.',
    inputSchema: { type: 'object', properties: { lines: { type: 'array', items: { type: 'string' } }, world: worldSchema }, required: ['lines'] },
    execute: ({ lines = [], world } = {}) => { const { out, unknown } = ids(lines), W = worldOf(world), w = {}; for (const k of Object.keys(WORLD0)) if (k !== 'growth' && W[k] !== WORLD0[k]) w[k] = W[k];
      setPlan(out, w); return { shown: out, unknown, link: planLink(), journeysADay: Math.round(S.sc.journeys), newJourneysADay: Math.round(S.imp.dJ) }; } },
  { name: 'get_current_plan', title: 'Read the plan on the page', description: 'The lines and world that the person has set now, with the model results.', inputSchema: { type: 'object', properties: {} }, annotations: RO,
    execute: () => ({ lines: [...S.chosen], world: S.world, link: planLink(), journeysADay: Math.round(S.sc.journeys), newJourneysADay: Math.round(S.imp.dJ), cost: S.imp.cost, costPerNewJourney: S.imp.costPerRider ? Math.round(S.imp.costPerRider) : null }) },
];

export function registerWebMcp() {
  if (!mc || typeof mc.registerTool !== 'function') return false;
  for (const t of TOOLS) { const { execute, ...def } = t; try { mc.registerTool({ ...def, async execute(args) { return JSON.stringify(await execute(args || {})); } }); } catch (e) { /* an older draft of the API: skip this tool */ } }
  return true;
}
export const _webmcpTools = TOOLS;   // for tests
