// Live road speeds from the TomTom Traffic API (Flow Segment Data), for the main roads of each city pack.
// Once an hour (wrangler.toml, crons) the Worker asks TomTom for the speed now at one point of each road and stores it in D1.
// The site reads the latest speeds (GET /api/traffic/now) and, after some weeks, the average by hour (GET /api/traffic/profile).
// The key (secret TOMTOM_KEY) stays on the server. A monthly cap keeps the calls inside TomTom's free allowance.
// Points: server/traffic-points.js, made by scripts/known-lines.mjs from each pack's road corridors.

export const MONTHLY_CAP = 19000;          // TomTom free allowance: 20,000 Flow Segment Data calls a month (docs.tomtom.com/pricing, 2026-12)
export const QUIET_HOURS = [1, 2, 3, 4];   // local hours with no call: night roads flow at free speed, and the cap needs the room
const API = 'https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/10/json';

const localHour = (ms, tz) => +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date(ms)) % 24;
const localDow = (ms, tz) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short' }).format(new Date(ms)));

// One round of calls for every city. Returns what it did (for the tests and the logs).
export async function sampleTraffic(env, POINTS, now = Date.now(), fetchFn = fetch) {
  if (!env.TOMTOM_KEY) return { skipped: 'no key' };
  const month = new Date(now).toISOString().slice(0, 7), done = {};
  for (const [city, P] of Object.entries(POINTS)) {
    if (!P.points.length) continue;
    const h = localHour(now, P.tz); if (QUIET_HOURS.includes(h)) { done[city] = 'quiet hour'; continue; }
    const used = (await env.DB.prepare('SELECT n FROM traffic_calls WHERE month = ?').bind(month).first())?.n || 0;
    if (used + P.points.length > MONTHLY_CAP) { done[city] = 'monthly cap'; continue; }
    // count the calls first: a crash half way must not let the next round go over the cap
    await env.DB.prepare('INSERT INTO traffic_calls (month, n) VALUES (?1, ?2) ON CONFLICT (month) DO UPDATE SET n = n + ?2').bind(month, P.points.length).run();
    const ts = Math.floor(now / 60000) * 60000;
    const got = await Promise.all(P.points.map(async p => {
      try {
        const r = await fetchFn(`${API}?point=${p.lat},${p.lng}&unit=KMPH&key=${encodeURIComponent(env.TOMTOM_KEY)}`, { headers: { Accept: 'application/json' } });
        if (!r.ok) return null; const f = (await r.json()).flowSegmentData;
        if (!f || !(f.currentSpeed > 0) || !(f.freeFlowSpeed > 0)) return null;
        return env.DB.prepare('INSERT INTO traffic (city, road, ts, speed, free, conf, closed) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT (city, road, ts) DO NOTHING')
          .bind(city, p.id, ts, Math.round(f.currentSpeed), Math.round(f.freeFlowSpeed), Math.round((+f.confidence || 0) * 100) / 100, f.roadClosure ? 1 : 0);
      } catch (e) { return null; }
    }));
    const rows = got.filter(Boolean); if (rows.length) await env.DB.batch(rows);
    done[city] = rows.length + ' of ' + P.points.length;
  }
  return done;
}

// The latest round: speed now and free-flow speed of each road
export async function trafficNow(env, city) {
  const last = await env.DB.prepare('SELECT MAX(ts) AS ts FROM traffic WHERE city = ?').bind(city).first();
  if (!last || !last.ts) return { city, at: null, roads: [] };
  const { results } = await env.DB.prepare('SELECT road, speed, free, closed FROM traffic WHERE city = ?1 AND ts = ?2').bind(city, last.ts).all();
  return { city, at: last.ts, source: 'TomTom Traffic API', roads: results.map(r => ({ id: r.road, speed: r.speed, free: r.free, closed: !!r.closed })) };
}

// The average by local hour, weekday and weekend: speed as a share of free-flow speed, for all roads together.
// It is worked out in the Worker from the stored rows (one row a road an hour: a few thousand rows a month).
export async function trafficProfile(env, city, tz, now = Date.now()) {
  const since = now - 90 * 86400000;
  const { results } = await env.DB.prepare('SELECT ts, speed, free FROM traffic WHERE city = ?1 AND ts >= ?2').bind(city, since).all();
  const acc = { weekday: Array.from({ length: 24 }, () => [0, 0]), weekend: Array.from({ length: 24 }, () => [0, 0]) }, days = new Set();
  for (const r of results) { if (!(r.free > 0)) continue; const d = localDow(r.ts, tz), k = d === 0 || d === 6 ? 'weekend' : 'weekday', a = acc[k][localHour(r.ts, tz)]; a[0] += Math.min(1.2, r.speed / r.free); a[1]++; days.add(new Date(r.ts).toISOString().slice(0, 10)); }
  const out = k => acc[k].map(([s, n]) => n ? Math.round(s / n * 1000) / 1000 : null);
  return { city, source: 'TomTom Traffic API', days: days.size, samples: results.length, speedShare: { weekday: out('weekday'), weekend: out('weekend') } };
}
