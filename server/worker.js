// The plan box of the public site: a Cloudflare Worker with a D1 database (see server/README.md).
// The same Worker also holds the site files (wrangler.toml, [assets]); those never reach this code.
// Same rules as the local server (scripts/serve.mjs): both use src/plan-rules.js.
//   POST /api/plans                     a player sends a plan
//   GET  /api/plans/summary?city=ID     counts for the "What people chose" view
//   GET  /api/plans/export?city=ID      the owner downloads a CSV (needs the ADMIN_KEY)
//   POST /api/plans/recount?city=ID     the owner rebuilds the counts from the stored plans (needs the ADMIN_KEY)
//   GET  /api/traffic/now?city=ID       live road speeds, latest hourly round (TomTom; server/traffic.js)
//   POST /api/traffic/sample            the owner starts one round of live speeds now (needs the ADMIN_KEY)
//   GET  /api/traffic/profile?city=ID   average road speed by hour, weekday and weekend, from the stored rounds
// The public count is a small table (tally) that is updated with each plan, so no request reads all plans.
import { validatePlan, tallyKeys, applyTally, summaryFromTally, toCsv, addrKey, CITY_ID, MAX_BODY, PER_CLIENT_DAY, PER_ADDRESS_DAY } from '../src/plan-rules.js';
import PUBLIC_LINES from './known-lines.js';
import AGENT_DATA from './agent-data.js';
import { makeMcp } from './mcp.js';
import TRAFFIC_POINTS from './traffic-points.js';
import { sampleTraffic, trafficNow, trafficProfile } from './traffic.js';

const enc = new TextEncoder(), hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async s => crypto.subtle.digest('SHA-256', enc.encode(s));
// a one-day scrambled code of the network address: enough to stop floods, useless to find a person
const addrCode = async (ip, day, salt) => hex(await sha(addrKey(ip) + '|' + day + '|' + salt)).slice(0, 24);
// compare two secrets without leaking, through timing, how much of a guess was right
async function sameSecret(a, b) { const [x, y] = await Promise.all([sha(String(a)), sha(String(b))]), u = new Uint8Array(x), v = new Uint8Array(y); let d = 0; for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i]; return d === 0; }
const parse = r => ({ city: r.city, client: r.client, ts: r.ts, lines: r.lines ? r.lines.split(',') : [], mode: r.mode, area: r.area, world: r.world ? JSON.parse(r.world) : {}, stats: r.stats ? JSON.parse(r.stats) : {} });
const countKey = (url, city) => new Request(url.origin + '/api/plans/summary?city=' + city);   // the name of the count in the edge cache
const summary = async (env, city) => summaryFromTally((await env.DB.prepare('SELECT key, n FROM tally WHERE city = ?').bind(city).all()).results.map(r => [r.key, r.n]));

// KNOWN: { cityId: [line ids] } = the cities and lines that exist
export function makeWorker(KNOWN, DATA = AGENT_DATA, POINTS = TRAFFIC_POINTS) { let purged = ''; return {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // the MCP server: read-only tools for agents (server/mcp.js)
    if (url.pathname === '/mcp' || url.pathname === '/mcp/') return makeMcp(DATA, city => summary(env, city))(req);
    if (!url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    const origin = req.headers.get('Origin'), allowed = String(env.SITE_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = { ...(origin && allowed.includes(origin) ? { 'Access-Control-Allow-Origin': origin } : {}), 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cors, ...extra } });
    // Without the salt, address codes could be turned back into addresses. Without the site address, any website could send plans. So: no service.
    if (!env.ADDR_SALT || String(env.ADDR_SALT).length < 16 || !allowed.length || allowed.includes('*')) return json({ error: 'The plan box is not set up.' }, 503);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    // Address codes live for one day. The first request of a day deletes the codes of earlier days (the daily job below does the same on days with no visitor).
    { const today = new Date().toISOString().slice(0, 10); if (ctx && purged !== today) { purged = today; ctx.waitUntil(env.DB.prepare('DELETE FROM hits WHERE day < ?').bind(today).run().catch(() => { purged = ''; })); } }
    const city = url.searchParams.get('city') || '', admin = async () => !!env.ADMIN_KEY && await sameSecret(req.headers.get('Authorization') || '', 'Bearer ' + env.ADMIN_KEY);
    try {
      if (url.pathname === '/api/plans/summary' && req.method === 'GET') {
        if (!CITY_ID.test(city)) return json({ error: 'The city is missing.' }, 400);
        // The count is kept for 30 seconds at the edge, so a busy day does not read the database for each visitor.
        const edge = !origin && ctx && typeof caches !== 'undefined' && caches.default ? caches.default : null, hit = edge && await edge.match(countKey(url, city)); if (hit) return hit;
        const res = json(await summary(env, city), 200, { 'Cache-Control': 'public, max-age=30' });
        if (edge) ctx.waitUntil(edge.put(countKey(url, city), res.clone()));
        return res;
      }
      if (url.pathname.startsWith('/api/traffic/') && env.LIVE_TRAFFIC !== 'on') return json({ error: 'No live roads.' }, 404);   // off: see research/tomtom.md
      if (url.pathname === '/api/traffic/sample' && req.method === 'POST') {   // the owner starts one round now (same cap and quiet hours)
        if (!await admin()) return json({ error: 'Not allowed.' }, 401);
        const done = await sampleTraffic(env, POINTS); if (ctx && typeof caches !== 'undefined' && caches.default) for (const c of Object.keys(POINTS)) ctx.waitUntil(caches.default.delete(new Request(url.origin + '/api/traffic/now?city=' + c)));
        return json({ ok: true, done });
      }
      if ((url.pathname === '/api/traffic/now' || url.pathname === '/api/traffic/profile') && req.method === 'GET') {
        if (!CITY_ID.test(city) || !POINTS[city]) return json({ error: 'No live roads for this city.' }, 404);
        // kept at the edge: the speeds change once an hour, the profile once a day is enough
        const now = url.pathname.endsWith('/now'), key = new Request(url.origin + url.pathname + '?city=' + city), edge = ctx && typeof caches !== 'undefined' && caches.default ? caches.default : null;
        const hit = edge && await edge.match(key); if (hit) { const r = new Response(hit.body, hit); for (const [k, v] of Object.entries(cors)) r.headers.set(k, v); return r; }
        const res = json(now ? await trafficNow(env, city) : await trafficProfile(env, city, POINTS[city].tz), 200, { 'Cache-Control': `public, max-age=${now ? 300 : 3600}` });
        if (edge) { const c = res.clone(); c.headers.delete('Access-Control-Allow-Origin'); ctx.waitUntil(edge.put(key, c)); }
        return res;
      }
      if (url.pathname === '/api/plans/export' && req.method === 'GET') {
        if (!await admin()) return json({ error: 'Not allowed.' }, 401); if (!CITY_ID.test(city)) return json({ error: 'The city is missing.' }, 400);
        const { results } = await env.DB.prepare('SELECT city, client, ts, lines, mode, area, world, stats FROM latest WHERE city = ?').bind(city).all();
        return new Response(toCsv(results.map(parse), KNOWN[city] || null), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store' } });
      }
      if (url.pathname === '/api/plans/recount' && req.method === 'POST') {
        if (!await admin()) return json({ error: 'Not allowed.' }, 401); if (!CITY_ID.test(city)) return json({ error: 'The city is missing.' }, 400);
        const { results } = await env.DB.prepare('SELECT city, client, ts, lines, mode, area FROM latest WHERE city = ?').bind(city).all(), t = new Map(); let ts = 0;
        for (const r of results.map(parse)) { applyTally(t, r, 1); ts = Math.max(ts, r.ts); } if (ts) t.set('ts', ts);
        await env.DB.batch([env.DB.prepare('DELETE FROM tally WHERE city = ?').bind(city), env.DB.prepare('INSERT INTO tally (city, key, n) SELECT ?1, json_extract(value, \'$[0]\'), json_extract(value, \'$[1]\') FROM json_each(?2)').bind(city, JSON.stringify([...t]))]);
        return json({ ok: true, plans: results.length });
      }
      if (url.pathname === '/api/plans' && req.method === 'POST') {
        // A page of another website must not send plans through its visitors' browsers: only JSON from the site's own pages is taken.
        if (!/^application\/json\b/i.test(req.headers.get('Content-Type') || '')) return json({ error: 'Send the plan as JSON.' }, 415);
        if (!origin || !allowed.includes(origin)) return json({ error: 'Plans are taken from the site only.' }, 403);
        const text = await req.text(); if (text.length > MAX_BODY) return json({ error: 'The plan is too large.' }, 413);
        let data; try { data = JSON.parse(text); } catch (e) { return json({ error: 'The plan is not readable.' }, 400); }
        const { plan, error } = validatePlan(data, KNOWN); if (error) return json({ error }, 400);
        const ip = req.headers.get('cf-connecting-ip') || 'none';
        if (env.TURNSTILE_SECRET) {   // optional check that a person, not a script, sends the plan
          const form = new FormData(); form.append('secret', env.TURNSTILE_SECRET); form.append('response', String(data.token || '').slice(0, 2048)); form.append('remoteip', ip);
          const ok = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form }).then(r => r.json()).then(j => !!j.success, () => false);
          if (!ok) return json({ error: 'The check that you are a person did not pass. Try again.' }, 403);
        }
        const now = Date.now(), day = new Date(now).toISOString().slice(0, 10);
        // Daily limits. The counter goes up in one step in the database, so many requests at the same moment cannot slip past it.
        const hit = async k => (await env.DB.prepare('INSERT INTO hits (day, k, n) VALUES (?1, ?2, 1) ON CONFLICT (day, k) DO UPDATE SET n = n + 1 RETURNING n').bind(day, k).first()).n;
        if (await hit('a:' + await addrCode(ip, day, env.ADDR_SALT)) > PER_ADDRESS_DAY || await hit('c:' + plan.city + ':' + plan.client) > PER_CLIENT_DAY) return json({ error: 'Too many plans today. Try again tomorrow.' }, 429);
        // The latest plan of this browser is replaced, and the count moves by the difference. All of it is one transaction that only
        // goes through if the stored plan is still the one that was read: two requests at the same moment cannot count a plan twice.
        const old = await env.DB.prepare('SELECT ts, lines, mode, area FROM latest WHERE city = ?1 AND client = ?2').bind(plan.city, plan.client).first();
        const ts = old ? Math.max(now, old.ts + 1) : now, oldPlan = old ? parse({ ...old, city: plan.city, client: plan.client }) : null;
        const cond = old ? 'EXISTS (SELECT 1 FROM latest WHERE city = ?1 AND client = ?2 AND ts = ?3)' : 'NOT EXISTS (SELECT 1 FROM latest WHERE city = ?1 AND client = ?2 AND ?3 = ?3)';
        const P = (sql, ...more) => env.DB.prepare(sql.replace('COND', cond)).bind(plan.city, plan.client, old ? old.ts : 0, ...more);
        const add = (key, delta) => P('INSERT INTO tally (city, key, n) SELECT ?1, ?4, ?5 WHERE COND ON CONFLICT (city, key) DO UPDATE SET n = n + excluded.n', key, delta);
        const batch = [];
        if (oldPlan) batch.push(P('UPDATE tally SET n = n - 1 WHERE city = ?1 AND key IN (SELECT value FROM json_each(?4)) AND COND', JSON.stringify(tallyKeys(oldPlan))));
        batch.push(P('INSERT INTO tally (city, key, n) SELECT ?1, value, 1 FROM json_each(?4) WHERE COND ON CONFLICT (city, key) DO UPDATE SET n = n + 1', JSON.stringify(tallyKeys(plan))));
        if (!oldPlan) batch.push(add('n', 1));
        batch.push(add('sum', plan.lines.length - (oldPlan ? oldPlan.lines.length : 0)));
        batch.push(P('INSERT INTO tally (city, key, n) SELECT ?1, \'ts\', ?4 WHERE COND ON CONFLICT (city, key) DO UPDATE SET n = excluded.n', ts));
        const row = [ts, plan.lines.join(','), JSON.stringify(plan.world), JSON.stringify(plan.stats), plan.mode, plan.area, plan.v, plan.build];
        batch.push(old ? P('UPDATE latest SET ts = ?4, lines = ?5, world = ?6, stats = ?7, mode = ?8, area = ?9, v = ?10, build = ?11 WHERE city = ?1 AND client = ?2 AND ts = ?3', ...row)
          : P('INSERT INTO latest (city, client, ts, lines, world, stats, mode, area, v, build) SELECT ?1, ?2, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11 WHERE ?3 = ?3 ON CONFLICT (city, client) DO NOTHING', ...row));
        const stored = batch.length - 1;
        batch.push(env.DB.prepare('DELETE FROM hits WHERE day < ?').bind(day));   // address codes live for one day only
        const res = await env.DB.batch(batch);
        if (!(res[stored].meta && res[stored].meta.changes === 1)) return json({ error: 'Two plans came at the same moment. Send it again.' }, 409);
        if (ctx && typeof caches !== 'undefined' && caches.default) ctx.waitUntil(caches.default.delete(countKey(url, plan.city)));   // the sender sees a fresh count next time
        return json({ ok: true, again: !!old, summary: await summary(env, plan.city) });
      }
      return json({ error: 'Not found.' }, 404);
    } catch (e) {
      return json({ error: 'Server error.' }, 500);
    }
  },
  // once an hour (see wrangler.toml): live road speeds. Once a day: delete the address codes of earlier days, also when no plan comes in.
  async scheduled(event, env) { if (event && event.cron && event.cron !== DAILY_CRON) { if (env.LIVE_TRAFFIC === 'on') await sampleTraffic(env, POINTS); return; } await env.DB.prepare('DELETE FROM hits WHERE day < ?').bind(new Date().toISOString().slice(0, 10)).run(); },
}; }
export const DAILY_CRON = '17 0 * * *';
export default makeWorker(PUBLIC_LINES);
