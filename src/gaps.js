// Where should the next line go? The journeys that a plan leaves on the road.
// Every trip of 5 km or more between two zones that goes by bus, car, two-wheeler or auto (not by metro, in the model run of the plan)
// is drawn as a straight line from zone to zone (a "desire line"), and added to each cell of a 1 km grid that it crosses, in one of four
// directions (east-west, north-south and the two diagonals). A band of cells with much travel in one direction is a corridor that the
// metro does not serve. A line helps the travel that runs along it, so a line is scored on the travel near its track in its own direction.
// Holds no city facts. sc.R gives: Dm (round trips between zones) and PM (metro share); M.DK: road km between zones.
import { havKm } from './model.js';

export const GAP = { cellKm: 1, minKm: 5, serveKm: 1 };
export const DIRS = ['east-west', 'northeast-southwest', 'north-south', 'northwest-southeast'];
const KEY = (gx, gy) => (gx + 2048) * 4096 + gy + 2048;   // a grid cell as one number
const bin = (dx, dy) => { let a = Math.atan2(dy, dx); if (a < 0) a += Math.PI; if (a >= Math.PI) a -= Math.PI; return Math.round(a / (Math.PI / 4)) % 4; };   // 0 E-W, 1 NE-SW, 2 N-S, 3 NW-SE

export function gapGrid(M, sc) {
  const R = sc.R, Z = M.Z, lat0 = M.centre[0], lng0 = M.centre[1], kx = 111.32 * Math.cos(lat0 * Math.PI / 180), ky = 110.574, C = GAP.cellKm;
  const X = Float64Array.from(M.zLng, v => (v - lng0) * kx / C), Y = Float64Array.from(M.zLat, v => (v - lat0) * ky / C);
  const heat = new Map(); let total = 0;
  for (let z = 0; z < Z; z++) for (let w = z + 1; w < Z; w++) {   // both directions of travel together
    const i = z * Z + w, j = w * Z + z; if (M.DK[i] < GAP.minKm) continue;
    const road = 2 * ((R.Dm[i] || 0) * (1 - R.PM[i]) + (R.Dm[j] || 0) * (1 - R.PM[j])); if (road < 0.5) continue; total += road;
    const dx = X[w] - X[z], dy = Y[w] - Y[z], d = bin(dx, dy), steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2)); let last = null;
    for (let s = 0; s <= steps; s++) { const gx = Math.floor(X[z] + dx * s / steps), gy = Math.floor(Y[z] + dy * s / steps), k = KEY(gx, gy); if (k === last) continue; last = k;
      let h = heat.get(k); if (!h) heat.set(k, h = [0, 0, 0, 0]); h[d] += road; }
  }
  const cells = [...heat].map(([k, h]) => { const gx = Math.floor(k / 4096) - 2048, gy = k % 4096 - 2048, top = h.indexOf(Math.max(...h));
    return { gx, gy, h, v: h[0] + h[1] + h[2] + h[3], top, lat: lat0 + (gy + 0.5) * C / ky, lng: lng0 + (gx + 0.5) * C / kx }; });
  return { cells, total, kx, ky, lat0, lng0, C };
}

// travel that a line could carry: the cells within 1 km of its track, in the track's own direction there, each cell once
function along(G, byKey, path) {
  const got = new Map(); let km = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = (b[1] - a[1]) * G.kx, dy = (b[0] - a[0]) * G.ky, seg = Math.hypot(dx, dy); if (seg < 1e-6) continue; km += seg; const d = bin(dx, dy);
    for (let t = 0; t <= Math.ceil(seg / G.C * 2); t++) { const f = t / Math.max(1, Math.ceil(seg / G.C * 2)), gx = Math.floor((a[1] - G.lng0 + (b[1] - a[1]) * f) * G.kx / G.C), gy = Math.floor((a[0] - G.lat0 + (b[0] - a[0]) * f) * G.ky / G.C);
      for (let p = -GAP.serveKm; p <= GAP.serveKm; p++) for (let q = -GAP.serveKm; q <= GAP.serveKm; q++) { const k = KEY(gx + p, gy + q), c = byKey.get(k); if (!c) continue; got.set(k, Math.max(got.get(k) || 0, c.h[d])); } }
  }
  let sum = 0; for (const v of got.values()) sum += v; return { sum, km };
}

// on: ids of the lines in the plan (open ones too). n: how many busy corridors to name.
export function findGaps(M, sc, on, n = 6) {
  const G = gapGrid(M, sc), byKey = new Map(G.cells.map(c => [KEY(c.gx, c.gy), c])), onSet = new Set(on);
  const tops = G.cells.map(c => c.h[c.top]), max = Math.max(1, ...tops);
  // a line in the plan "runs along" a cell when its track passes within 1 km in the cell's main direction
  const served = new Set(); for (const L of M.lines) if (onSet.has(L.id)) { for (let i = 1; i < L.path.length; i++) { const a = L.path[i - 1], b = L.path[i], dx = (b[1] - a[1]) * G.kx, dy = (b[0] - a[0]) * G.ky, seg = Math.hypot(dx, dy), d = bin(dx, dy), n2 = Math.max(1, Math.ceil(seg / G.C * 2));
    for (let t = 0; t <= n2; t++) { const gx = Math.floor((a[1] - G.lng0 + (b[1] - a[1]) * t / n2) * G.kx / G.C), gy = Math.floor((a[0] - G.lat0 + (b[0] - a[0]) * t / n2) * G.ky / G.C);
      for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) served.add(KEY(gx + p, gy + q) * 4 + d); } } }
  const nameNear = c => { let best = null; for (const L of M.lines) for (const s of L.stations) { const d = havKm(s.lat, s.lng, c.lat, c.lng); if (!best || d < best.km) best = { km: d, name: s.name }; } return best; };
  // busy corridors: the cells with the most travel in one direction that no line of the plan runs along, at least 4 km apart
  const places = [];
  for (const c of [...G.cells].sort((a, b) => b.h[b.top] - a.h[a.top])) { if (places.length >= n) break;
    if (served.has(KEY(c.gx, c.gy) * 4 + c.top)) continue; if (places.some(p => havKm(p.lat, p.lng, c.lat, c.lng) < 4)) continue;
    places.push({ lat: c.lat, lng: c.lng, v: c.h[c.top], dir: DIRS[c.top], near: nameNear(c) }); }
  // lines not in the plan: road travel along their track, per km of line
  const lines = M.lines.filter(L => !onSet.has(L.id)).map(L => { const r = along(G, byKey, L.path); return { id: L.id, sum: r.sum, per: r.sum / Math.max(1, r.km) }; }).sort((a, b) => b.per - a.per);
  return { grid: G, max, places, lines, served };
}
