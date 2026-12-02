// MetroLuru local server: the site plus the plan box.   Run:  node scripts/serve.mjs [port]   (default port 8791)
// The plan box stores submitted plans in submissions/plans.jsonl, one plan per line. The same rules run on the
// public server (server/worker.js): both use src/plan-rules.js. This server listens on this computer only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanAccess } from '../src/pack-check.js';
import { validatePlan, applyTally, summaryFromTally, toCsv, addrKey, CITY_ID, MAX_BODY, PER_CLIENT_DAY, PER_ADDRESS_DAY } from '../src/plan-rules.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.bin': 'application/octet-stream', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
// Only the site itself is served: these files and folders, nothing else (not the stored plans, the scripts or the research notes).
const SITE_FILES = new Set(['/index.html', '/style.css', '/favicon.svg', '/config.js', '/boot.js']), SITE_DIRS = ['/src/', '/vendor/', '/cities/'];
// What the page may load. The map tiles come from two outside hosts; everything else is from the site itself.
export const CSP = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.basemaps.cartocdn.com; connect-src 'self' https://cloudflareinsights.com https://tiles.openfreemap.org https://*.basemaps.cartocdn.com; worker-src 'self' blob:; child-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
const HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN' };
const send = (res, code, body, type = 'application/json', extra = {}) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', ...HEADERS, ...extra }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };

// the cities and lines that exist: a plan for anything else is refused
export function knownLines(root = ROOT, { tests = true } = {}) {   // tests = false leaves out packs that say "test": true (made-up cities)
  const known = {}; let dirs = []; try { dirs = fs.readdirSync(path.join(root, 'cities')); } catch (e) { /* no city yet */ }
  for (const id of dirs) { if (!CITY_ID.test(id)) continue; try { const read = f => JSON.parse(fs.readFileSync(path.join(root, 'cities', id, f), 'utf8')); if (!tests && read('city.json').test) continue;
    const D = read('data.json'), acc = cleanAccess(read('city.json').access, D.lines).access;   // lines, and the measures that help people reach their stations
    known[id] = [...D.lines.filter(l => l.cat !== 'open').map(l => l.id), ...(acc ? acc.measures.map(m => m.id) : [])]; } catch (e) { /* not a full pack */ } }
  return known;
}

// store = the folder that holds plans.jsonl
export function makeServer({ store = path.join(ROOT, 'submissions'), known = knownLines(), port = 0 } = {}) {
  const file = path.join(store, 'plans.jsonl'); fs.mkdirSync(store, { recursive: true });
  const rows = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(r => r && Array.isArray(r.lines) && r.client).map(r => ({ city: 'bengaluru', ...r })) : [];
  // the count is kept up to date in memory: latest plan of each browser, and a table of counts for each city
  const last = new Map(), tallies = new Map(), tally = c => tallies.get(c) || tallies.set(c, new Map()).get(c);
  const take = r => { const key = r.city + '|' + r.client, old = last.get(key); if (old) applyTally(tally(r.city), old, -1); applyTally(tally(r.city), r, 1); tally(r.city).set('ts', r.ts); last.set(key, r); return !!old; };
  rows.forEach(take);
  const today = () => new Date().toISOString().slice(0, 10), perDay = new Map();   // plans a day, by browser code and by address (kept in memory only, never written)
  const count = k => { const key = today() + '|' + k, n = (perDay.get(key) || 0) + 1; perDay.set(key, n); if (perDay.size > 50000) perDay.clear(); return n; };
  const cityOf = url => { const c = url.searchParams.get('city') || 'bengaluru'; return CITY_ID.test(c) ? c : null; };

  async function api(req, res, url) {
    if (url.pathname === '/api/plans/summary' && req.method === 'GET') { const c = cityOf(url); return c ? send(res, 200, summaryFromTally(tally(c))) : send(res, 400, { error: 'The city is missing.' }); }
    if (url.pathname === '/api/plans/export' && req.method === 'GET') return send(res, 200, toCsv(rows, null, url.searchParams.get('city') ? cityOf(url) : null), 'text/csv; charset=utf-8');   // the owner's copy; this server answers this computer only
    if (url.pathname === '/api/plans' && req.method === 'POST') {
      // A page of another website must not send plans through a visitor's browser: only JSON from this site's own pages is taken.
      if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send the plan as JSON.' });
      if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) return send(res, 403, { error: 'Plans are taken from this site only.' });
      let body = '', big = false;
      for await (const chunk of req) { body += chunk; if (body.length > MAX_BODY) { big = true; break; } }
      if (big) return send(res, 413, { error: 'The plan is too large.' });
      let data; try { data = JSON.parse(body); } catch (e) { return send(res, 400, { error: 'The plan is not readable.' }); }
      const { plan, error } = validatePlan(data, known); if (error) return send(res, 400, { error });
      if (count('c:' + plan.city + ':' + plan.client) > PER_CLIENT_DAY || count('a:' + addrKey(req.socket.remoteAddress)) > PER_ADDRESS_DAY) return send(res, 429, { error: 'Too many plans today. Try again tomorrow.' });
      const row = { ts: Date.now(), ...plan }, again = take(row);
      rows.push(row); fs.appendFileSync(file, JSON.stringify(row) + '\n');
      return send(res, 200, { ok: true, again, summary: summaryFromTally(tally(plan.city)) });
    }
    return send(res, 404, { error: 'Not found.' });
  }

  const server = http.createServer(async (req, res) => {
    try {
      // Answer only when the browser asked for this computer by name. This stops other websites that point their own name at 127.0.0.1.
      const p0 = server.address() ? server.address().port : port, host = String(req.headers.host || '').toLowerCase();
      if (![`127.0.0.1:${p0}`, `localhost:${p0}`, `[::1]:${p0}`].includes(host)) return send(res, 421, 'Wrong host', 'text/plain');
      const url = new URL(req.url, 'http://x');
      if (url.pathname.startsWith('/api/')) return await api(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed.' });
      // clean the path first, then decide: encoded slashes, dots and capital letters must not get around the list of site files
      let p; try { p = decodeURIComponent(url.pathname); } catch (e) { return send(res, 400, 'Bad address', 'text/plain'); }
      if (p.includes('\0') || p.includes('\\')) return send(res, 400, 'Bad address', 'text/plain');
      p = path.posix.normalize(p); if (p.endsWith('/')) p += 'index.html';
      if (!(SITE_FILES.has(p) || SITE_DIRS.some(d => p.startsWith(d))) || p.split('/').some(part => part.startsWith('.'))) return send(res, 404, 'Not found', 'text/plain');
      const f = path.join(ROOT, p); if (!f.startsWith(ROOT + path.sep)) return send(res, 404, 'Not found', 'text/plain');
      fs.stat(f, (err, st) => {
        if (err || !st.isFile()) return send(res, 404, 'Not found', 'text/plain');
        const type = TYPES[path.extname(f)]; if (!type) return send(res, 404, 'Not found', 'text/plain');
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'no-cache', ...HEADERS, ...(type.startsWith('text/html') ? { 'Content-Security-Policy': CSP } : {}) });
        if (req.method === 'HEAD') return res.end(); fs.createReadStream(f).pipe(res);
      });
    } catch (e) { send(res, 500, { error: 'Server error.' }); }
  });
  return { server, file, rows };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const PORT = +(process.argv[2] || process.env.PORT || 8791);
  const { server, file, rows } = makeServer({ store: process.env.METRO_STORE ? path.resolve(process.env.METRO_STORE) : undefined, port: PORT });
  server.listen(PORT, '127.0.0.1', () => console.log(`MetroLuru is at http://127.0.0.1:${PORT}/   plans: ${file} (${rows.length} so far)`));
}
