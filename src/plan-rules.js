// The plan box: rules shared by the site, the local server (scripts/serve.mjs) and the public server (server/worker.js).
// A player sends the list of lines in their plan. No name, no email, no location is taken.
// "client" is a random code that the browser makes once, so that the latest plan of each browser counts once.

export const MODES = ['metro', 'bus', 'two-wheeler', 'car', 'auto-cab', 'walk-cycle', 'other'];
export const AREAS = ['central', 'north', 'south', 'east', 'west', 'outside', 'not-here'];
// World settings that may come with a plan, with their allowed range
export const WORLD_KEYS = { year: [2000, 2100], growth: [0, 2], fare: [0.5, 2], freq: [0.5, 2], subFreq: [0.2, 2], feeder: [0.7, 1.6], carCost: [0.7, 2], parking: [0, 100000], roadCap: [0, 0.3], wfh: [0, 0.3], tod: [0, 0.4], grid: [0, 1.5], busFleet: [0.5, 3], busLanes: [0, 1], busFare: [0, 2] };
const BOOL = ['longRun', 'cutBuses', 'subDprFare'], PATHS = ['low', 'central', 'high'], STATS = ['journeys', 'added', 'cost', 'costPerRider', 'km', 'share', 'missions', 'suburban'];
export const CITY_ID = /^[a-z][a-z0-9-]{1,31}$/, LINE_ID = /^[a-z][a-z0-9_]{1,23}$/;
export const MAX_BODY = 4096, MAX_LINES = 60, PER_CLIENT_DAY = 20, PER_ADDRESS_DAY = 60;

// Check one submitted plan. Returns { plan } with only the known, safe fields, or { error }.
// known: { cityId: [line ids] } = the cities and lines that exist. With it, a plan for an unknown city or line is refused.
export function validatePlan(b, known = null) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { error: 'The plan is not readable.' };
  if (b.website) return { error: 'spam' };   // a hidden form field that people never fill
  if (typeof b.client !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(b.client)) return { error: 'The browser code is missing.' };
  if (typeof b.city !== 'string' || !CITY_ID.test(b.city)) return { error: 'The city is missing.' };
  if (!Array.isArray(b.lines) || b.lines.length < 1 || b.lines.length > MAX_LINES) return { error: 'A plan needs 1 to 60 lines.' };
  if (!b.lines.every(x => typeof x === 'string' && LINE_ID.test(x))) return { error: 'A line name is not valid.' };
  if (known) { const ids = Object.prototype.hasOwnProperty.call(known, b.city) ? known[b.city] : null; if (!ids) return { error: 'This city is not known here.' }; if (!b.lines.every(x => ids.includes(x))) return { error: 'The plan names a line that does not exist.' }; }
  const lines = [...new Set(b.lines)].sort(), world = {}, stats = {};
  if (b.world && typeof b.world === 'object') {
    for (const [k, [lo, hi]] of Object.entries(WORLD_KEYS)) { const v = b.world[k]; if (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi) world[k] = +v.toFixed(4); }
    for (const k of BOOL) if (b.world[k] === true) world[k] = true;
    if (PATHS.includes(b.world.path)) world.path = b.world.path;
  }
  if (b.stats && typeof b.stats === 'object') {
    for (const k of STATS) { const v = b.stats[k]; if (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e12) stats[k] = +v.toFixed(3); }
    if (typeof b.stats.grade === 'string' && /^[A-E]$/.test(b.stats.grade)) stats.grade = b.stats.grade;
  }
  return { plan: { city: b.city, client: b.client, lines, world, stats, mode: MODES.includes(b.mode) ? b.mode : null, area: AREAS.includes(b.area) ? b.area : null,
    v: Number.isInteger(b.v) && b.v > 0 && b.v < 1000 ? b.v : 1, build: typeof b.build === 'string' && /^[0-9-]{8,10}$/.test(b.build) ? b.build : null } };
}

// A network address as the key for the daily limit. One home or phone on IPv6 owns a whole /64 block, so only the first half counts.
export function addrKey(ip) {
  let s = String(ip || 'none').trim().toLowerCase(); const v4 = s.match(/(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (v4 && (!s.includes(':') || /^::(ffff:)?/.test(s))) return v4[1];
  if (!s.includes(':')) return s.slice(0, 64);
  const [head, tail = ''] = s.split('::'), a = head ? head.split(':') : [], b = tail ? tail.split(':') : [], full = s.includes('::') ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a;
  return full.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

// ---- counting. The count is kept as a small table of keys, so that the servers never read all plans to answer.
//   n = plans, sum = lines in all plans, l:<line> = plans with that line, m:<mode>, a:<area>, x:<mode>:<line> = plans with that line from people who travel that way
export function tallyKeys(plan) {
  const keys = plan.lines.map(id => 'l:' + id); if (plan.mode) { keys.push('m:' + plan.mode); for (const id of plan.lines) keys.push('x:' + plan.mode + ':' + id); } if (plan.area) keys.push('a:' + plan.area); return keys;
}
export function applyTally(tally, plan, sign) {   // tally: a Map of key -> number
  const add = (k, d) => { const v = (tally.get(k) || 0) + d; if (v > 0) tally.set(k, v); else tally.delete(k); };
  add('n', sign); add('sum', sign * plan.lines.length); for (const k of tallyKeys(plan)) add(k, sign);
}
// What the public sees: counts only, never a single plan. entries: pairs of [key, number].
export function summaryFromTally(entries, updated = 0) {
  const s = { n: 0, lines: Object.create(null), mode: Object.create(null), area: Object.create(null), byMode: Object.create(null), avgLines: 0, updated }; let sum = 0;
  for (const [k, v] of entries) { if (!(v > 0)) continue;
    if (k === 'n') s.n = v; else if (k === 'sum') sum = v; else if (k === 'ts') s.updated = v;
    else if (k.startsWith('l:')) s.lines[k.slice(2)] = v; else if (k.startsWith('m:')) s.mode[k.slice(2)] = v; else if (k.startsWith('a:')) s.area[k.slice(2)] = v;
    else if (k.startsWith('x:')) { const i = k.indexOf(':', 2); (s.byMode[k.slice(2, i)] ||= Object.create(null))[k.slice(i + 1)] = v; } }
  for (const m of Object.keys(s.byMode)) if (!(s.mode[m] >= 20)) delete s.byMode[m];   // a split by travel mode is shown only for groups of 20 plans or more
  s.avgLines = s.n ? +(sum / s.n).toFixed(2) : 0; return s;
}
// The latest plan of each browser (in each city)
export function latest(rows, city = null) { const last = new Map(); for (const r of rows) { if (city && (r.city || 'bengaluru') !== city) continue; const key = (r.city || 'bengaluru') + '|' + r.client, p = last.get(key); if (!p || r.ts >= p.ts) last.set(key, r); } return [...last.values()]; }
export function summarise(rows, city = null) { const t = new Map(); let updated = 0; for (const r of latest(rows, city)) { applyTally(t, r, 1); updated = Math.max(updated, r.ts || 0); } return summaryFromTally(t, updated); }

// For the owner: one row per browser (latest plan), as CSV. No browser code and no address in it.
export function toCsv(rows, lineIds, city = null) {
  const plans = latest(rows, city).sort((a, b) => a.ts - b.ts), ids = lineIds || [...new Set(plans.flatMap(r => r.lines))].sort();
  const esc = v => v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  const head = ['time', 'city', 'mode', 'area', 'year', 'path', 'lines', 'added', 'cost', 'costPerRider', 'grade', 'missions', 'world', ...ids];
  const out = [head.join(',')];
  for (const r of plans) { const w = r.world || {}, s = r.stats || {};
    out.push([new Date(r.ts).toISOString(), r.city || 'bengaluru', r.mode, r.area, w.year, w.path, r.lines.length, s.added, s.cost, s.costPerRider, s.grade, s.missions, JSON.stringify(w), ...ids.map(id => r.lines.includes(id) ? 1 : 0)].map(esc).join(',')); }
  return out.join('\n') + '\n';
}
