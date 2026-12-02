// The living layer of the map: miniature trains, road vehicles and walking people, drawn on a canvas above the map.
// Time runs TIME_LAPSE times faster than real time, so one second on screen is one minute in the city.
// Everything here only SHOWS the result of the model. Counts, speeds and train gaps come from the scenario.
import { loadSprites } from './sprites.js';

export const TIME_LAPSE = 60;
const rad = Math.PI / 180;
// piecewise-linear size by zoom level
const byZoom = (z, s) => { if (z <= s[0][0]) return s[0][1]; for (let i = 1; i < s.length; i++) if (z <= s[i][0]) { const t = (z - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t; } return s[s.length - 1][1]; };
const COACH = [[9, 7], [10.5, 9.5], [12, 14], [14, 26], [16, 54]], CAR = [[9, 5.5], [10.5, 8.5], [12, 12], [14, 20], [16, 36]], MAN = [[11, 5], [12, 8], [14, 15], [16, 26]];
const TRACK = [[9, 1.4], [12, 2.6], [14, 5], [16, 10]], LANE = [[9, 1.1], [12, 2.3], [14, 5.5], [16, 12]];
// a repeatable random number in [0, 1) from two whole numbers: the same vehicle always gets the same place and colour
const rnd = (a, b) => { let x = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263); x = Math.imul(x ^ (x >>> 15), 2246822519); x = Math.imul(x ^ (x >>> 13), 3266489917); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

// ---- train timetable along one line: run, slow down, stop at each station, go on
export function timetable(st, len, kmh) {
  const n = st.length, T = len / kmh * 60, stops = Math.max(0, n - 2), dwell = stops ? Math.min(0.4, T * 0.25 / stops) : 0, v = len / (T - dwell * stops), arr = [0], dep = [0]; let t = 0;
  for (let k = 1; k < n; k++) { t += (st[k] - st[k - 1]) / v; arr.push(t); if (k < n - 1) t += dwell; dep.push(t); }
  return { arr, dep, T: t, dwell };
}
// km along the line at minute tau of a one-way trip
export function kmAt(tt, st, tau) {
  const n = st.length; if (tau <= 0) return st[0]; if (tau >= tt.T) return st[n - 1];
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tt.dep[m] <= tau) lo = m; else hi = m; }
  if (tau >= tt.arr[hi]) return st[hi];
  const u = (tau - tt.dep[lo]) / (tt.arr[hi] - tt.dep[lo]), s = u * u * (3 - 2 * u);   // ease out of one station and into the next
  return st[lo] + (st[hi] - st[lo]) * s;
}
const TURN = 2.5;   // minutes a train waits at the end of the line before it goes back
// where train i of a service is at simulated minute tSim: km along the line and direction (+1 or -1)
export function trainAt(sv, i, tSim) {
  if (sv.loop) { const half = sv.n / 2, back = i >= half, j = back ? i - half : i, cyc = sv.tt.T + sv.tt.dwell, tau = ((tSim + j * cyc / Math.max(1, half)) % cyc); const km = kmAt(sv.tt, sv.st, Math.min(tau, sv.tt.T)); return back ? [sv.len - km, -1] : [km, 1]; }
  const cyc = 2 * (sv.tt.T + TURN), tau = (tSim + i * cyc / sv.n) % cyc;
  if (tau < sv.tt.T + TURN) return [kmAt(sv.tt, sv.st, tau), 1];
  return [kmAt(sv.tt, sv.st, cyc - TURN - tau), -1];
}
// how many trains a service needs so that one passes every "headway" minutes in each direction
export function trainsNeeded(sv) { const one = sv.len / sv.kmh * 60; return sv.loop ? 2 * Math.max(1, Math.round((one + 0.4) / sv.headway)) : Math.max(1, Math.round(2 * (one + TURN) / sv.headway)); }

export async function createFx(map, lines, opt = {}) {
  // shares of the kinds of road vehicle: scooter, car, auto, bus (the rest)
  const mix = opt.mix ? { scooter: 0, car: 0, auto: 0, ...opt.mix } : { scooter: 0.6, car: 0.21, auto: 0.14 }, cut1 = mix.scooter, cut2 = cut1 + mix.car, cut3 = cut2 + mix.auto;
  const SP = await loadSprites(lines);
  const cv = document.createElement('canvas'); cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true'); map.getCanvasContainer().appendChild(cv);
  const ctx = cv.getContext('2d'); let dpr = 1, W = 0, H = 0;
  const resize = () => { const c = map.getCanvas(); dpr = Math.min(2, window.devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; };
  map.on('resize', resize); resize();
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;   // people who ask for less motion get a still picture
  let services = [], roads = [], crowds = [], show = { trains: true, traffic: true, people: true }, last = 0, tSim = 0, stats = { trains: 0, vehicles: 0, people: 0 };
  const hits = [];   // x, y, service id, lng, lat, coach length: one entry per coach drawn
  // the hour of the day (clock.js): shares of the peak hour. Without a clock the map shows the peak hour.
  let day = { road: 1, speed: 1, metro: 1, trains: 1 }, live = null;   // live: road id -> speed now / the model's peak speed (TomTom)
  const fleet = sv => { sv.n = day.trains > 0 ? trainsNeeded({ ...sv, headway: sv.headway / day.trains }) : 0; };

  function setScene(sc) {
    services = sc.services.map(s => { const tt = timetable(s.st, s.len, s.kmh), sv = { ...s, tt }; fleet(sv); sv.sp = (s.kind === 'sub' ? SP.sub : SP.metro)[s.color]; return sv; });
    // roads keep their running distance when the scene changes, so vehicles do not jump when a slider moves
    const old = new Map(roads.map(r => [r.id, r.run]));
    roads = sc.roads.map((r, i) => { const nMax = Math.round(r.len * r.perKm), rank = new Float32Array(nMax), kind = new Uint8Array(nMax), fast = new Float32Array(nMax), off = new Float32Array(nMax);
      for (let k = 0; k < nMax; k++) { const key = i * 7919 + k, q = rnd(key, 5); rank[k] = rnd(key, 3); kind[k] = q < cut1 ? 0 : q < cut2 ? 1 : q < cut3 ? 2 : 3; fast[k] = 0.75 + 0.5 * rnd(key, 7); off[k] = rnd(key, 11) * r.len; }
      return { ...r, i, run: old.get(r.id) || 0, nMax, rank, kind, fast, off }; });
    crowds = sc.crowds;
  }

  // one sprite, "len" css pixels long, facing along (fx, fy) on screen; it is mirrored instead of turned upside down
  function blit(sp, x, y, len, fx, fy, alpha, upright) {
    const h = len * sp.h / sp.w, c = sp.at(len * dpr); let a, b, c2, d;
    if (upright) { a = fx < 0 ? -1 : 1; b = 0; c2 = 0; d = 1; }
    else { const n = Math.hypot(fx, fy) || 1, ux = fx / n, uy = fy / n; if (ux >= 0) { a = ux; b = uy; c2 = -uy; d = ux; } else { a = ux; b = uy; c2 = uy; d = -ux; } }
    ctx.setTransform(a * dpr, b * dpr, c2 * dpr, d * dpr, x * dpr, y * dpr); ctx.globalAlpha = alpha; ctx.drawImage(c, -sp.ax * len, -sp.ay * h, len, h);
  }
  // point at "km" along a path ([lat, lng] points with running km in cum): position and local direction in degrees
  const P4 = [0, 0, 0, 0];
  function locate(path, cum, km) {
    let lo = 0, hi = cum.length - 1; km = km < 0 ? 0 : km > cum[hi] ? cum[hi] : km;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= km) lo = m; else hi = m; }
    const a = path[lo], b = path[hi], t = (km - cum[lo]) / ((cum[hi] - cum[lo]) || 1);
    P4[0] = a[1] + (b[1] - a[1]) * t; P4[1] = a[0] + (b[0] - a[0]) * t; P4[2] = b[1] - a[1]; P4[3] = b[0] - a[0]; return P4;
  }

  function draw(now) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; if (!still) tSim += dt * TIME_LAPSE / 60;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    const z = map.getZoom(), ctr = map.getCenter(), p0 = map.project(ctr), px = map.project([ctr.lng + 0.01, ctr.lat]), py = map.project([ctr.lng, ctr.lat + 0.01]);
    const jxx = (px.x - p0.x) * 100, jyx = (px.y - p0.y) * 100, jxy = (py.x - p0.x) * 100, jyy = (py.y - p0.y) * 100;   // screen pixels per degree
    const kmPx = 0.01 * 111.32 * Math.cos(ctr.lat * rad) / (Math.hypot(px.x - p0.x, px.y - p0.y) || 1);   // km per screen pixel
    const b = map.getBounds(), m = 0.02, w = b.getWest() - m, e = b.getEast() + m, s = b.getSouth() - m, n = b.getNorth() + m;
    const inView = (lng, lat) => lng > w && lng < e && lat > s && lat < n;
    stats = { trains: 0, vehicles: 0, people: 0 };

    // ---- road vehicles. Each road has a fixed set of vehicles; the share shown grows with zoom, so the picture is never a solid mass.
    if (show.traffic && z > 9.2) {
      const frac = Math.max(0.045, Math.min(1, Math.pow(2, z - 15.4))), car = byZoom(z, CAR), lane = byZoom(z, LANE);
      for (const r of roads) {
        const sp = live && live[r.id] ? live[r.id] : day.speed, dens = Math.max(0.01, Math.min(3, day.road / sp));   // vehicles on the road = flow / speed
        if (!still) r.run += dt * r.kmh * sp / 60 * TIME_LAPSE / 60;   // km moved by an average vehicle
        for (let k = 0; k < r.nMax; k++) {
          const rank = r.rank[k] / dens; if (rank >= frac) continue;
          const dir = k & 1 ? 1 : -1, kind = r.kind[k]; let sp, rel, vf;
          if (kind === 0) { sp = SP.scooters[(k >> 1) % SP.scooters.length]; rel = 0.62; vf = 1.12; } else if (kind === 1) { sp = SP.cars[(k >> 1) % SP.cars.length]; rel = 1; vf = 1; } else if (kind === 2) { sp = SP.auto; rel = 0.78; vf = 0.9; } else { sp = SP.buses[(k >> 1) % SP.buses.length]; rel = 1.55; vf = 0.72; }
          let d = (r.off[k] + dir * r.run * r.fast[k] * vf) % r.len; if (d < 0) d += r.len;
          const q = locate(r.path, r.cum, d); if (!inView(q[0], q[1])) continue;
          const pt = map.project([q[0], q[1]]); let ux = (jxx * q[2] + jxy * q[3]) * dir, uy = (jyx * q[2] + jyy * q[3]) * dir; const nn = Math.hypot(ux, uy) || 1; ux /= nn; uy /= nn;
          const off = lane * (1 + 0.9 * ((k >> 1) % 3)), fadeEnds = Math.min(1, d / 0.15, (r.len - d) / 0.15), fadeLod = Math.min(1, (frac - rank) / (frac * 0.15));
          blit(sp, pt.x + uy * off, pt.y - ux * off, car * rel, ux, uy, Math.max(0, Math.min(fadeEnds, fadeLod)));   // keep left: India drives on the left
          stats.vehicles++;
        }
      }
    }
    // ---- people who walk to and from stations. More riders at a station = more figures.
    if (show.people && z > 11.2) {
      const frac = Math.max(0.12, Math.min(1, Math.pow(2, z - 14))), fadeZ = Math.min(1, (z - 11.2) / 0.5), hgt = byZoom(z, MAN), len = hgt * 12 / 23, step = Math.floor(tSim * 3.2);
      for (let ci = 0; ci < crowds.length; ci++) { const c = crowds[ci]; if (!inView(c.lng, c.lat)) continue; const cosl = Math.cos(c.lat * rad);
        for (let k = 0; k < c.n; k++) {
          const rank = rnd(c.id * 131 + k, 17); if (rank >= frac || rnd(c.id * 131 + k, 31) >= day.metro) continue;
          const ang = rnd(c.id * 131 + k, 19) * 6.2832, r0 = 0.18 + 0.45 * rnd(c.id * 131 + k, 23), inbound = k & 1, u = (tSim * (4.3 / 60) / r0 + rnd(c.id * 131 + k, 29)) % 1, rr = inbound ? r0 * (1 - u) : r0 * u;
          const lat = c.lat + rr * Math.cos(ang) / 110.57, lng = c.lng + rr * Math.sin(ang) / (111.32 * cosl), pt = map.project([lng, lat]);
          const dLng = Math.sin(ang) * (inbound ? -1 : 1), dLat = Math.cos(ang) * (inbound ? -1 : 1), pose = (step + k) & 1;
          blit(SP.people[k % SP.people.length][pose], pt.x, pt.y, len, jxx * dLng + jxy * dLat, 0, fadeZ * Math.min(1, u / 0.12, (1 - u) / 0.12) * Math.min(1, (frac - rank) / (frac * 0.2)), true);
          stats.people++;
        } }
    }
    // ---- trains. The number on each line follows from its length, speed and the gap between trains.
    hits.length = 0;   // where each train is on screen this frame, for a click (trainNear)
    if (show.trains) {
      const coach = byZoom(z, COACH), nC = z < 11.2 ? 2 : z < 12.6 ? 3 : z < 14 ? 4 : 6, track = byZoom(z, TRACK), gapKm = coach * 1.02 * kmPx, half = (nC - 1) / 2 * gapKm;
      for (const sv of services) {
        const span = Math.max(0, sv.len - 2 * half) / sv.len;
        for (let i = 0; i < sv.n; i++) {
          const [km, dir] = trainAt(sv, i, tSim), mid = sv.loop ? km : half + km * span; stats.trains++;
          for (let cIdx = 0; cIdx < nC; cIdx++) {
            let d = mid + dir * (half - cIdx * gapKm); if (sv.loop) { d %= sv.len; if (d < 0) d += sv.len; }
            const q = locate(sv.path, sv.cum, d); if (!inView(q[0], q[1])) continue;
            const pt = map.project([q[0], q[1]]); let ux = (jxx * q[2] + jxy * q[3]) * dir, uy = (jyx * q[2] + jyy * q[3]) * dir; const nn = Math.hypot(ux, uy) || 1; ux /= nn; uy /= nn;
            const tail = cIdx === nC - 1, sp = cIdx === 0 || tail ? sv.sp.head : sv.sp.mid, f = tail ? -1 : 1;
            blit(sp, pt.x + uy * track, pt.y - ux * track, coach, ux * f, uy * f, 1);
            if (hits.length < 4000) hits.push(pt.x + uy * track, pt.y - ux * track, sv.id, q[0], q[1], coach);
          }
        }
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }
  // the train under a screen point (css pixels): { id: service id, lng, lat } or null
  function trainNear(x, y) { let best = null; for (let i = 0; i < hits.length; i += 6) { const d = Math.hypot(hits[i] - x, hits[i + 1] - y); if (d <= Math.max(8, hits[i + 5] * 0.55) && (!best || d < best.d)) best = { d, id: hits[i + 2], lng: hits[i + 3], lat: hits[i + 4] }; } return best; }
  return { SP, setScene, trainNear, setShow: s => { show = s; },
    setLive: m => { live = m; },
    setDay: d => { const t = day.trains; day = { road: d.road, speed: d.speed, metro: d.metro, trains: d.trains }; if (t !== day.trains) services.forEach(fleet); }, draw, canvas: cv, stats: () => ({ ...stats, tSim, services: services.map(s => ({ id: s.id, n: s.n, headway: s.headway, len: s.len })) }) };
}
