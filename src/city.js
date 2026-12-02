// A city pack: everything that is about one city. The engine (model.js) and the screens hold no city facts.
// Files in cities/<id>/:
//   city.json          settings, names, texts, fares, missions (written by a person)
//   data.json          lines, stations, roads, people and jobs grids, zones, real counts (made by a data pipeline)
//   skim.bin           road time, distance and corridors between all zone pairs
//   calibration.json   fitted constants and the fit table (made by scripts/calibrate.mjs)
//   optional: roadworks.json, nature.json, hourly.json (real loads by hour), stations.json (walking, parking, feeders at each station)
// The format is described in docs/CITY-PACK.md. scripts/check-city.mjs checks a pack.
// A pack is data only. It is read as JSON, never run as code, and every text from it is escaped on the page.
import { cleanPack } from './pack-check.js';

const ID = /^[a-z][a-z0-9-]{1,31}$/;
// which city to show: ?city=<id> in the address, else window.METRO_CONFIG.city, else the default
export function cityId(fallback = 'bengaluru') {
  let id = null; try { id = new URLSearchParams(location.search).get('city'); } catch (e) { /* no page address (worker) */ }
  id = id || (typeof window !== 'undefined' && window.METRO_CONFIG && window.METRO_CONFIG.city) || fallback;
  return ID.test(id) ? id : fallback;
}
// Load a pack in the browser or in a worker. "root" is the address of the folder that holds cities/.
// opt.gzip: the public build also holds skim.bin.gz. That file is large, and a web server does not compress it on the way
// (it is not text), so the page unpacks the gzip copy itself. An old browser that cannot do this takes the plain file.
export async function loadCity(id, root = '', opt = {}) {
  if (!ID.test(id)) throw new Error('Bad city name');
  // a file that does not load is tried again twice (a build that was just published can take a minute to reach every server)
  const fetchRetry = async u => { for (let i = 0; ; i++) { try { const r = await fetch(u, i ? { cache: 'reload' } : undefined); if (r.ok || r.status !== 404 || i >= 2) return r; } catch (e) { if (i >= 2) throw e; } await new Promise(res => setTimeout(res, 1500 * (i + 1))); } };
  // once: an optional file that may not exist, so it is asked for once, with no waiting
  const base = `${root}cities/${id}/`, get = async (f, kind, once) => { const r = once ? await fetch(base + f) : await fetchRetry(base + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return kind === 'bin' ? r.arrayBuffer() : r.json(); };
  const unpack = async () => { const r = await fetch(base + 'skim.bin.gz'); if (!r.ok || !r.body) throw new Error('no gzip copy'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
  const skimP = opt.gzip && typeof DecompressionStream !== 'undefined' ? unpack().catch(() => get('skim.bin', 'bin')) : get('skim.bin', 'bin');
  const [city, D, skim, CAL, works, nature, hourly, stations] = await Promise.all([get('city.json'), get('data.json'), skimP, get('calibration.json').catch(() => null), get('roadworks.json', 'json', true).catch(() => null), get('nature.json', 'json', true).catch(() => null), get('hourly.json', 'json', true).catch(() => null), get('stations.json', 'json', true).catch(() => null)]);
  return cleanPack({ id, city, D, skim, CAL, works, nature, hourly, stations });
}

// ---- numbers and money, the way the city writes them
export function makeFmt(u = {}) {
  const indian = u.numbers === 'indian', loc = indian ? 'en-IN' : 'en-US', cur = u.currency || '', unit = u.costUnit || '';
  const n = v => Math.round(v).toLocaleString(loc);
  const big = v => { const a = Math.abs(v);
    if (indian) return a >= 1e7 ? (v / 1e7).toFixed(2) + ' crore' : a >= 1e5 ? (v / 1e5).toFixed(2) + ' lakh' : a >= 1e4 ? (v / 1e3).toFixed(1) + 'k' : n(v);
    return a >= 1e9 ? (v / 1e9).toFixed(2) + ' billion' : a >= 1e6 ? (v / 1e6).toFixed(2) + ' million' : a >= 1e4 ? (v / 1e3).toFixed(1) + 'k' : n(v); };
  // an amount of money in single currency units (for example cost for each new rider)
  const money = (v, d = 1) => { const a = Math.abs(v);
    if (indian) return cur + (a >= 1e7 ? (v / 1e7).toFixed(d) + ' crore' : a >= 1e5 ? (v / 1e5).toFixed(d) + ' lakh' : n(v));
    return cur + (a >= 1e9 ? (v / 1e9).toFixed(d) + ' billion' : a >= 1e6 ? (v / 1e6).toFixed(d) + ' million' : a >= 1e4 ? (v / 1e3).toFixed(d) + 'k' : n(v)); };
  // a cost in the unit that the pack uses for line costs (crore rupees for Bengaluru)
  const cost = v => cur + n(v) + (unit ? ' ' + unit : '');
  // the cost for one new rider. Indian style keeps one unit (lakh), so that the numbers on the cards compare at a glance.
  const rider = (v, d = 1) => indian ? cur + (v / 1e5).toFixed(d) + ' lakh' : money(v, d);
  return { n, big, lakh: big, money, cost, cr: cost, rider, cur, unit, loc, sign: v => (v > 0 ? '+' : v < 0 ? '−' : ''), pct: (v, d = 1) => (v * 100).toFixed(d) + '%' };
}

// ---- texts from the pack can hold {path} or {format:path}: a value from the data, for example {big:pop.base.city}
export function fill(text, ctx, fmt) {
  return String(text).replace(/\{(?:(big|n|pct|money|cost):)?([^{}]+)\}/g, (_, f, path) => {
    let v = ctx; for (const k of path.split('.')) { if (v == null || !Object.prototype.hasOwnProperty.call(Object(v), k)) return ''; v = v[k]; }
    if (v == null || typeof v === 'object' || typeof v === 'function') return '';
    return f === 'big' ? fmt.big(+v) : f === 'n' ? fmt.n(+v) : f === 'pct' ? Math.round(+v * 100) + '%' : f === 'money' ? fmt.money(+v) : f === 'cost' ? fmt.cost(+v) : String(v);
  });
}
