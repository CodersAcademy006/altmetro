// Checks for the plan box: the rules, the local server and the public server code (run against a real SQLite database).
// Run:  node scripts/test-plans.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { validatePlan, summarise, summaryFromTally, applyTally, tallyKeys, toCsv, latest, addrKey, MAX_BODY, PER_CLIENT_DAY, PER_ADDRESS_DAY } from '../src/plan-rules.js';
import { makeServer, knownLines, CSP } from './serve.mjs';
import { makeWorker, DAILY_CRON } from '../server/worker.js';
import { sampleTraffic, MONTHLY_CAP } from '../server/traffic.js';

let pass = 0, fail = 0; const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL:', msg); } };
const worker = makeWorker(knownLines());   // the public server code, with all city packs of this folder (also the made-up demo city)
const KNOWN = { bengaluru: ['pinkug', 'irr', 'oar', 'blue2a', 'tumakuru', 'constructor'], demo: ['ring', 'redx'] };
const good = (client, lines, extra = {}) => ({ v: 1, build: '2026-12-01', city: 'bengaluru', client, lines, world: { year: 2041, path: 'central', growth: 0.307, longRun: true }, stats: { added: 512345.678, cost: 93619, grade: 'B', missions: 3 }, mode: 'bus', area: 'east', ...extra });
const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

// ---- 1. rules
{ const r = validatePlan(good('browser-0001', ['pinkug', 'irr', 'irr', 'blue2a']), KNOWN);
  ok(r.plan && r.plan.lines.join() === 'blue2a,irr,pinkug' && r.plan.city === 'bengaluru', 'a good plan is taken; lines are sorted and counted once');
  ok(r.plan.world.year === 2041 && r.plan.world.longRun === true && r.plan.world.path === 'central', 'world settings are kept');
  ok(r.plan.stats.added === 512345.678 && r.plan.stats.grade === 'B', 'model numbers are kept');
  const x = validatePlan(good('browser-0001', ['irr'], { world: { year: 1900, fare: 99, evil: '<script>', path: 'x', longRun: 'yes' }, stats: { added: 'many', grade: 'Z', secret: 1 }, mode: 'rocket', area: 'moon', name: 'A Person', email: 'a@b.c' }), KNOWN);
  ok(x.plan && Object.keys(x.plan.world).length === 0 && Object.keys(x.plan.stats).length === 0 && x.plan.mode === null && x.plan.area === null, 'values out of range and unknown answers are dropped');
  ok(!('name' in x.plan) && !('email' in x.plan) && Object.keys(x.plan).sort().join() === 'area,build,city,client,lines,mode,stats,v,world', 'fields that are not part of a plan (name, email) are never stored');
  ok(validatePlan(null).error && validatePlan([]).error && validatePlan('x').error, 'something that is not a plan is refused');
  ok(validatePlan(good('short', ['irr'])).error, 'a plan without a browser code is refused');
  ok(validatePlan(good('browser-0001', ['irr'], { city: undefined })).error && validatePlan(good('browser-0001', ['irr'], { city: '../x' })).error, 'a plan without a valid city is refused');
  ok(validatePlan(good('browser-0001', [])).error && validatePlan(good('browser-0001', Array(61).fill('irr'))).error, 'a plan needs 1 to 60 lines');
  ok(validatePlan(good('browser-0001', ['irr; DROP TABLE plans'])).error && validatePlan(good('browser-0001', ['<b>'])).error && validatePlan(good('browser-0001', [42])).error, 'bad line names are refused');
  ok(validatePlan(good('browser-0001', ['made_up_line']), KNOWN).error && validatePlan(good('browser-0001', ['irr'], { city: 'atlantis' }), KNOWN).error && validatePlan(good('browser-0001', ['ring']), KNOWN).error && validatePlan(good('browser-0001', ['irr'], { city: 'constructor' }), KNOWN).error, 'lines and cities that do not exist are refused');
  ok(validatePlan(good('browser-0001', ['irr'], { website: 'http://spam' })).error === 'spam', 'a filled trap field marks spam');
  { const K = knownLines(), p = validatePlan(good('browser-0010', ['blue2a', 'orr_shuttle']), K); ok(!p.error && p.plan.lines.includes('orr_shuttle') && tallyKeys(p.plan).includes('l:orr_shuttle') && validatePlan(good('browser-0010', ['orr_nothing']), K).error,
    'a plan can hold ways to reach the stations (city.json access) next to its lines; they are counted; unknown ones are refused'); }
  const rows = [{ city: 'bengaluru', client: 'a', ts: 1, lines: ['irr'] }, { city: 'bengaluru', client: 'a', ts: 5, lines: ['irr', 'oar'], mode: 'bus' }, { city: 'bengaluru', client: 'b', ts: 3, lines: ['oar'], area: 'east' }, { city: 'bengaluru', client: 'c', ts: 4, lines: ['tumakuru'] }, { city: 'demo', client: 'a', ts: 9, lines: ['ring'] }];
  const s = summarise(rows, 'bengaluru'); ok(s.n === 3 && s.lines.irr === 1 && s.lines.oar === 2 && s.lines.tumakuru === 1 && !s.lines.ring, 'the count uses the latest plan of each browser, city by city');
  ok(latest(rows, 'bengaluru').length === 3 && s.avgLines === 1.33 && s.updated === 5 && summarise(rows, 'demo').n === 1, 'average plan size and time of the last plan');
  ok(!JSON.stringify(s).includes('"a"') && !('clients' in s) && Object.keys(s.byMode).length === 0, 'the public count holds no browser codes, and no split for groups under 20');
  const odd = summarise([{ city: 'bengaluru', client: 'z', ts: 1, lines: ['constructor', 'irr'], mode: 'bus' }], 'bengaluru'); ok(odd.lines.constructor === 1 && odd.lines.irr === 1 && Object.getPrototypeOf(odd.lines) === null, 'a line named like a built-in word is counted as a plain line');
  const many = []; for (let i = 0; i < 25; i++) many.push({ city: 'bengaluru', client: 'm' + i, ts: i, lines: i % 2 ? ['irr'] : ['oar'], mode: 'metro' }); ok(summarise(many).byMode.metro && summarise(many).byMode.metro.irr === 12, 'a split by travel mode appears from 20 plans');
  const t = new Map(); applyTally(t, rows[1], 1); applyTally(t, rows[2], 1); applyTally(t, rows[1], -1); ok(t.get('n') === 1 && t.get('l:oar') === 1 && !t.has('l:irr') && !t.has('m:bus') && same(summaryFromTally(t).lines, { oar: 1 }), 'a plan can be taken out of the count again');
  ok(tallyKeys(rows[1]).sort().join() === 'l:irr,l:oar,m:bus,x:bus:irr,x:bus:oar', 'count keys of a plan');
  const csv = toCsv(rows, null, 'bengaluru'); ok(csv.split('\n')[0].startsWith('time,city,mode,area,') && csv.trim().split('\n').length === 4 && !csv.includes(',a,') , 'the owner CSV has one row for each browser');
  ok(addrKey('203.0.113.9') === '203.0.113.9' && addrKey('::ffff:203.0.113.9') === '203.0.113.9' && addrKey('2001:db8:1:2:aaaa:bbbb:cccc:dddd') === addrKey('2001:db8:1:2::1') && addrKey('2001:db8:1:2::1') !== addrKey('2001:db8:1:3::1') && addrKey('2001:0db8::1') === '2001:db8:0:0::/64', 'an IPv6 home network counts as one address (its /64 block)'); }

// ---- 2. local server
const store = fs.mkdtempSync(path.join(os.tmpdir(), 'metroluru-test-'));
fs.writeFileSync(path.join(store, 'plans.jsonl'), JSON.stringify({ ts: 1, client: 'old-browser-1', lines: ['irr'], world: {}, stats: {} }) + '\nnot json\n');   // a row from before cities existed, and a broken line
const { server, file } = makeServer({ store, known: KNOWN });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port, base = 'http://127.0.0.1:' + port;
const post = (body, raw, headers = { 'Content-Type': 'application/json' }) => fetch(base + '/api/plans', { method: 'POST', headers, body: raw ?? JSON.stringify(body) });
const rawGet = (p, headers = {}) => new Promise((res, rej) => { const rq = http.request({ host: '127.0.0.1', port, path: p, method: 'GET', headers }, r => { let b = ''; r.on('data', c => b += c); r.on('end', () => res({ status: r.statusCode, body: b, headers: r.headers })); }); rq.on('error', rej); rq.end(); });
try {
  let r = await fetch(base + '/api/plans/summary?city=bengaluru'), j = await r.json(); ok(r.ok && j.n === 1 && j.lines.irr === 1, 'plans stored before cities existed count for Bengaluru; a broken line in the file is skipped');
  ok((await (await fetch(base + '/api/plans/summary?city=demo')).json()).n === 0 && (await fetch(base + '/api/plans/summary?city=..%2Fx')).status === 400, 'each city has its own count');
  r = await post(good('browser-0001', ['pinkug', 'irr'])); j = await r.json(); ok(r.ok && j.ok && j.again === false && j.summary.n === 2, 'a first plan is stored');
  await post(good('browser-0002', ['irr', 'oar'])); await post(good('browser-0003', ['tumakuru'])); await post(good('browser-0001', ['ring'], { city: 'demo' }));
  r = await post(good('browser-0001', ['oar'])); j = await r.json(); ok(j.again === true && j.summary.n === 4 && j.summary.lines.oar === 2 && j.summary.lines.irr === 2 && !j.summary.lines.pinkug && !j.summary.lines.ring, 'a second plan from the same browser replaces the first in the count');
  ok((await (await fetch(base + '/api/plans/summary?city=demo')).json()).lines.ring === 1, 'the same browser can have a plan in another city');
  ok((await post(null, '{not json')).status === 400 && (await post(good('x', ['irr']))).status === 400 && (await post(good('browser-0005', ['nope']))).status === 400 && (await post(good('browser-0005', ['irr'], { city: 'atlantis' }))).status === 400, 'unreadable plans, unknown lines and unknown cities get an error');
  ok((await post(null, JSON.stringify(good('browser-0009', ['irr'], { pad: 'x'.repeat(MAX_BODY) })))).status === 413, 'a very large plan is refused');
  ok((await post(good('browser-0006', ['irr']), null, { 'Content-Type': 'text/plain' })).status === 415 && (await post(good('browser-0006', ['irr']), null, {})).status === 415, 'a plan that is not sent as JSON is refused (this stops forms on other websites)');
  ok((await post(good('browser-0006', ['irr']), null, { 'Content-Type': 'application/json', Origin: 'https://evil.example' })).status === 403 && (await post(good('browser-0006', ['irr']), null, { 'Content-Type': 'application/json', Origin: base })).status === 200, 'a plan sent by a page of another website is refused');
  ok((await rawGet('/index.html', { Host: 'evil.example' })).status === 421 && (await rawGet('/api/plans/export', { Host: 'evil.example:' + port })).status === 421 && (await rawGet('/index.html', { Host: 'localhost:' + port })).status === 200, 'requests that name another host are refused (a website cannot reach this server under its own name)');
  ok((await fetch(base + '/api/plans', { method: 'GET' })).status === 404 && (await fetch(base + '/api/other')).status === 404, 'unknown addresses of the plan box give 404');
  let last = 0; for (let i = 0; i < PER_CLIENT_DAY + 1; i++) last = (await post(good('browser-flood', ['irr']))).status; ok(last === 429, `more than ${PER_CLIENT_DAY} plans a day from one browser are refused`);
  const saved = fs.readFileSync(file, 'utf8').trim().split('\n').slice(2).map(l => JSON.parse(l));
  ok(saved.length === 6 + PER_CLIENT_DAY && saved.every(x => x.ts > 0 && x.client && x.city && !('addr' in x) && !('ip' in x) && !('website' in x)), 'the file holds one line for each stored plan, with no address');
  r = await fetch(base + '/api/plans/export?city=bengaluru'); const csv = await r.text(); ok(r.ok && csv.includes('tumakuru') && !csv.includes('browser-0001') && !csv.includes('demo'), 'the owner can read a CSV without browser codes');
  const page = await rawGet('/index.html'); ok(page.status === 200 && page.headers['content-security-policy'] === CSP && page.headers['x-content-type-options'] === 'nosniff' && (await rawGet('/')).status === 200, 'the page comes with a content security policy');
  ok((await fetch(base + '/src/model.js')).headers.get('content-type').startsWith('text/javascript') && (await fetch(base + '/cities/bengaluru/city.json')).status === 200 && (await fetch(base + '/vendor/maplibre-gl.js')).status === 200, 'the site itself is served');
  const hidden = ['/submissions/plans.jsonl', '/data%2f..%2fsubmissions%2fplans.jsonl', '/src/%2e%2e/submissions/plans.jsonl', '/src/../submissions/plans.jsonl', '/cities/..%2fsubmissions/plans.jsonl', '/Submissions/plans.jsonl', '/SUBMISSIONS/PLANS.JSONL', '/scripts/serve.mjs', '/server/worker.js', '/research/population.md', '/README.md', '/.DS_Store', '/src/.hidden', '/%2e%2e/%2e%2e/etc/passwd', '/src/%2e%2e/%2e%2e/%2e%2e/etc/hosts', '/src%5c..%5csubmissions%5cplans.jsonl', '/src/model.js%00.png', '/cities/bengaluru/%zz'];
  const got = []; for (const p of hidden) got.push((await rawGet(p)).status); ok(got.every(s => s === 404 || s === 400), 'stored plans, scripts, notes and files outside the site are never served, also with tricks in the address: ' + got.join(' '));
  ok((await fetch(base + '/index.html', { method: 'DELETE' })).status === 405, 'only reading is allowed for site files');
  ok(Object.keys(knownLines()).includes('bengaluru'), 'the list of known lines is read from the city packs');
  ok(Object.keys(knownLines()).includes('demo') && !Object.keys(knownLines(undefined, { tests: false })).includes('demo'), 'a made-up test city is left out of the public list');
} finally { server.close(); fs.rmSync(store, { recursive: true, force: true }); }

// ---- 3. public server code (Cloudflare Worker) against a real SQLite database with the real table layout
// (a batch runs as one unbroken transaction, as in D1: no other request can come in between its statements)
function d1() { const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => { const runSync = () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }); return { runSync, bind: (...a) => stmt(sql, a), async all() { return { results: db.prepare(sql).all(...args) }; }, async first() { return db.prepare(sql).get(...args) ?? null; }, async run() { return runSync(); } }; };
  return { db, prepare: sql => stmt(sql), async batch(list) { db.exec('BEGIN'); try { const out = list.map(s => s.runSync()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } }; }
{ const SITE = 'https://metroluru.example', env = { DB: d1(), ADDR_SALT: 'a-long-random-salt-for-tests', ADMIN_KEY: 'key-123', SITE_ORIGIN: SITE + ', https://www.metroluru.example' };
  const call = (p, init = {}, e = env) => worker.fetch(new Request('https://plans.example.org' + p, init), e);
  const send = (body, ip = '10.0.0.1', headers = {}) => call('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: SITE, 'cf-connecting-ip': ip, ...headers }, body: JSON.stringify(body) });
  const sum = async (c = 'bengaluru') => (await call('/api/plans/summary?city=' + c)).json();
  const recount = c => summarise(env.DB.db.prepare('SELECT city, client, ts, lines, mode, area FROM latest').all().map(r => ({ ...r, lines: r.lines.split(',') })), c);
  const agree = async c => { const a = await sum(c), b = recount(c); return a.n === b.n && same(a.lines, b.lines) && same(a.mode, b.mode) && same(a.area, b.area) && a.avgLines === b.avgLines; };
  ok((await call('/api/plans/summary?city=bengaluru', {}, { ...env, ADDR_SALT: '' })).status === 503 && (await call('/api/plans/summary?city=bengaluru', {}, { ...env, SITE_ORIGIN: '*' })).status === 503 && (await call('/api/plans/summary?city=bengaluru', {}, { ...env, SITE_ORIGIN: '' })).status === 503, 'worker: no service without the address salt and the site address');
  let r = await call('/api/plans/summary?city=bengaluru', { headers: { Origin: SITE } }), j = await r.json(); ok(r.status === 200 && j.n === 0 && r.headers.get('Access-Control-Allow-Origin') === SITE, 'worker: empty count for the site');
  ok((await call('/api/plans/summary?city=bengaluru', { headers: { Origin: 'https://evil.example' } })).headers.get('Access-Control-Allow-Origin') === null && (await call('/api/plans/summary')).status === 400, 'worker: other websites get no permission to read; a count needs a city');
  ok((await call('/api/plans', { method: 'OPTIONS', headers: { Origin: SITE } })).status === 204, 'worker: the browser pre-check is answered');
  ok((await send(good('browser-0001', ['irr']), '10.0.0.1', { Origin: 'https://evil.example' })).status === 403 && (await call('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(good('browser-0001', ['irr'])) })).status === 403, 'worker: a plan from another website, or with no site named, is refused');
  ok((await send(good('browser-0001', ['irr']), '10.0.0.1', { 'Content-Type': 'text/plain' })).status === 415, 'worker: a plan that is not sent as JSON is refused');
  r = await send(good('browser-0001', ['pinkug', 'irr'])); j = await r.json(); ok(r.status === 200 && j.ok && !j.again && j.summary.n === 1 && j.summary.lines.irr === 1, 'worker: a first plan is stored');
  await send(good('browser-0002', ['irr'], { mode: 'metro', area: null }), '10.0.0.2'); r = await send(good('browser-0001', ['oar'], { mode: 'car' })); j = await r.json();
  ok(j.again && j.summary.n === 2 && j.summary.lines.oar === 1 && j.summary.lines.irr === 1 && !j.summary.lines.pinkug && j.summary.mode.car === 1 && !j.summary.mode.bus && j.summary.avgLines === 1, 'worker: the latest plan of a browser replaces its earlier one in the count');
  await send(good('browser-0001', ['ring'], { city: 'demo' })); ok((await sum('demo')).n === 1 && (await sum()).n === 2 && await agree('bengaluru') && await agree('demo'), 'worker: each city has its own count, and the count table agrees with the stored plans');
  ok((await send(good('bad', ['irr']))).status === 400 && (await send(good('browser-0007', ['made_up']))).status === 400 && (await send(good('browser-0007', ['irr'], { city: 'atlantis' }))).status === 400 && (await call('/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: SITE }, body: '{' })).status === 400, 'worker: invalid plans, unknown lines and unknown cities get an error');
  const hits = () => env.DB.db.prepare('SELECT day, k, n FROM hits').all();
  ok(hits().every(x => !x.k.includes('10.0.0')) && hits().filter(x => x.k.startsWith('a:')).every(x => x.k.length === 26) && !JSON.stringify(env.DB.db.prepare('SELECT * FROM latest').all()).includes('10.0.0'), 'worker: no network address is stored, only a scrambled code in the table of today\'s counts');
  await send(good('browser-v6-a', ['irr']), '2001:db8:1:2:aaaa::1'); await send(good('browser-v6-b', ['irr']), '2001:db8:1:2:bbbb::2'); ok(hits().some(x => x.k.startsWith('a:') && x.n === 2), 'worker: two addresses of one IPv6 home network share one daily count');
  env.DB.db.prepare("UPDATE hits SET day = '2020-01-01'").run(); await worker.scheduled({}, env); ok(hits().length === 0, 'worker: the daily job deletes the address codes of earlier days');
  // many requests at the same moment
  const burst = await Promise.all(Array.from({ length: 100 }, (_, i) => send(good('browser-burst-' + String(i).padStart(3, '0'), ['irr']), '10.9.9.9'))); const taken = burst.filter(x => x.status === 200).length;
  ok(taken === PER_ADDRESS_DAY && burst.filter(x => x.status === 429).length === 100 - PER_ADDRESS_DAY, `worker: of 100 plans at the same moment from one address, exactly ${PER_ADDRESS_DAY} are taken (${taken})`);
  // Two plans from one browser at the same moment. The stand-in below holds both requests at the point where they have read the stored plan,
  // so both see the same old plan. Only one may be stored; the other must be told to try again; the count must stay right.
  const held = n => { let wait = []; return { ...env, DB: { ...env.DB, prepare: sql => { const st = env.DB.prepare(sql); if (!sql.startsWith('SELECT ts, lines')) return st;
    const wrap = x => ({ bind: (...a) => wrap(x.bind(...a)), first: async () => { const v = await x.first(); await new Promise(go => { wait.push(go); if (wait.length >= n) { wait.forEach(f => f()); wait = []; } }); return v; } }); return wrap(st); } } }; };
  const sendTo = (e, body, ip) => worker.fetch(new Request('https://plans.example.org/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: SITE, 'cf-connecting-ip': ip }, body: JSON.stringify(body) }), e);
  let e2 = held(2), race = await Promise.all([sendTo(e2, good('browser-0002', ['oar', 'blue2a']), '10.0.1.1'), sendTo(e2, good('browser-0002', ['tumakuru']), '10.0.1.2')]);
  ok(race.map(x => x.status).sort().join() === '200,409' && await agree('bengaluru'), 'worker: two new plans from one browser at the same moment: one is stored, one is asked to try again, the count stays right (' + race.map(x => x.status) + ')');
  e2 = held(2); race = await Promise.all([sendTo(e2, good('browser-race-new', ['irr']), '10.0.1.3'), sendTo(e2, good('browser-race-new', ['oar']), '10.0.1.4')]);
  ok(race.map(x => x.status).sort().join() === '200,409' && await agree('bengaluru') && env.DB.db.prepare("SELECT COUNT(*) c FROM latest WHERE client = 'browser-race-new'").get().c === 1, 'worker: the same for the first plans of a new browser (' + race.map(x => x.status) + ')');
  let last = 0; for (let i = 0; i < PER_CLIENT_DAY + 1; i++) last = (await send(good('browser-flood', ['irr']), '10.3.' + (i % 200) + '.7')).status; ok(last === 429 && await agree('bengaluru'), 'worker: floods from one browser are refused');
  { const store = new Map(), jobs = [], ctx = { waitUntil: p => jobs.push(p) }; globalThis.caches = { default: { match: async r => (store.has(r.url) ? store.get(r.url).clone() : undefined), put: async (r, res) => { store.set(r.url, res); }, delete: async r => store.delete(r.url) } };
    const get = () => worker.fetch(new Request('https://plans.example.org/api/plans/summary?city=bengaluru'), env, ctx), n0 = (await (await get()).json()).n; await Promise.all(jobs);
    env.DB.db.prepare("UPDATE tally SET n = n + 5 WHERE city = 'bengaluru' AND key = 'n'").run(); const n1 = (await (await get()).json()).n;
    const r2 = await worker.fetch(new Request('https://plans.example.org/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: SITE, 'cf-connecting-ip': '172.16.5.5' }, body: JSON.stringify(good('browser-cache-1', ['irr'])) }), env, ctx); await Promise.all(jobs);
    const n2 = (await (await get()).json()).n; env.DB.db.prepare("UPDATE tally SET n = n - 5 WHERE city = 'bengaluru' AND key = 'n'").run(); store.clear(); delete globalThis.caches;
    ok(n1 === n0 && r2.status === 200 && n2 === n0 + 6, `worker: the count is kept for a short time at the edge, and a new plan refreshes it (${n0}, ${n1}, ${n2})`);
    const miss = await worker.fetch(new Request('https://plans.example.org/index.html'), env); ok(miss.status === 404 && (await miss.text()) === 'Not found', 'worker: an address that is not the plan box gets a plain "not found"'); }
  { env.DB.db.prepare("INSERT INTO hits (day, k, n) VALUES ('2020-01-02', 'a:old-code', 3)").run(); const jobs = [], w2 = makeWorker(knownLines());
    await w2.fetch(new Request('https://plans.example.org/api/plans/summary?city=bengaluru'), env, { waitUntil: p => jobs.push(p) }); await Promise.all(jobs);
    ok(!hits().some(x => x.day === '2020-01-02'), 'worker: the first request of a day deletes the address codes of earlier days'); }
  { const rpc = async (method, params) => (await (await call('/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json());
    const tl = await rpc('tools/list'), init = await rpc('initialize', { protocolVersion: '2025-06-18' }), ch = await rpc('tools/call', { name: 'get_people_choice', arguments: {} });
    ok(tl.result.tools.length >= 15 && tl.result.tools.every(t => t.annotations.readOnlyHint) && init.result.protocolVersion === '2025-06-18', 'mcp: all read-only tools, and the old handshake works');
    ok(!ch.result.isError && ch.result.structuredContent.plans === (await sum()).n, 'mcp: the people\'s choice tool reads the live count');
    ok(!tl.result.tools.some(t => /send|submit|post/.test(t.name)), 'mcp: no tool can send a plan'); }
  ok((await call('/api/plans/export?city=bengaluru')).status === 401 && (await call('/api/plans/export?city=bengaluru', { headers: { Authorization: 'Bearer wrong' } })).status === 401 && (await call('/api/plans/recount?city=bengaluru', { method: 'POST' })).status === 401 && (await call('/api/plans/export?city=bengaluru', { headers: { Authorization: 'Bearer key-123' } }, { ...env, ADMIN_KEY: '' })).status === 401, 'worker: the data download and the recount need the key');
  r = await call('/api/plans/export?city=bengaluru', { headers: { Authorization: 'Bearer key-123' } }); const csv = await r.text(); ok(r.status === 200 && csv.includes('irr') && !csv.includes('browser-0001') && !csv.includes('demo'), 'worker: with the key, the owner gets a CSV without browser codes');
  env.DB.db.prepare("UPDATE tally SET n = 999 WHERE key = 'l:irr'").run(); r = await call('/api/plans/recount?city=bengaluru', { method: 'POST', headers: { Authorization: 'Bearer key-123' } }); ok(r.status === 200 && await agree('bengaluru'), 'worker: the owner can rebuild the count from the stored plans');
  const realFetch = globalThis.fetch; let seen = null;
  try { globalThis.fetch = async (u, init) => { seen = String(u); return { json: async () => ({ success: init.body.get('response') === 'good-token' }) }; };
    const e2 = { ...env, TURNSTILE_SECRET: 'ts-secret' }, sendT = token => worker.fetch(new Request('https://plans.example.org/api/plans', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: SITE, 'cf-connecting-ip': '10.4.4.4' }, body: JSON.stringify({ ...good('browser-token-1', ['irr']), token }) }), e2);
    ok((await sendT('bad')).status === 403 && (await sendT(undefined)).status === 403 && (await sendT('good-token')).status === 200 && seen.includes('turnstile'), 'worker: with the person check switched on, a plan needs a valid token'); } finally { globalThis.fetch = realFetch; }
  ok((await call('/api/nothing')).status === 404, 'worker: unknown addresses give 404'); }

// ---- 4. live road speeds (TomTom), with a fake TomTom
{ const P = { bengaluru: { tz: 'Asia/Kolkata', points: [{ id: 'orr_east', lat: 12.93, lng: 77.68 }, { id: 'hosur', lat: 12.88, lng: 77.64 }, { id: 'irr', lat: 12.95, lng: 77.62 }] } };
  const env = { DB: d1(), ADDR_SALT: 'a-long-random-salt-for-tests', SITE_ORIGIN: 'https://metroluru.example', TOMTOM_KEY: 'tt-key', LIVE_TRAFFIC: 'on' }, urls = [];
  const fake = async u => { urls.push(u); if (u.includes('12.95')) return new Response('nope', { status: 403 }); return new Response(JSON.stringify({ flowSegmentData: { currentSpeed: u.includes('12.93') ? 14 : 30.4, freeFlowSpeed: 45, confidence: 0.92, roadClosure: false } })); };
  const peak = Date.parse('2026-12-01T12:37:00Z');   // 6:07 pm in Bengaluru
  const r1 = await sampleTraffic(env, P, peak, fake);
  ok(r1.bengaluru === '2 of 3' && urls.length === 3 && urls.every(u => u.includes('key=tt-key')), 'traffic: one call per road; a failed call is skipped');
  ok(env.DB.db.prepare('SELECT n FROM traffic_calls').get().n === 3, 'traffic: calls are counted for the monthly cap, also failed ones');
  const w = makeWorker(knownLines(), undefined, P), get = p => w.fetch(new Request('https://plans.example.org' + p), env);
  const now = await (await get('/api/traffic/now?city=bengaluru')).json();
  ok(now.at === Date.parse('2026-12-01T12:37:00Z') && now.roads.length === 2 && now.roads.find(r => r.id === 'orr_east').speed === 14 && now.roads.find(r => r.id === 'hosur').speed === 30, 'traffic: /api/traffic/now gives the latest speeds');
  ok(!JSON.stringify(now).includes('tt-key'), 'traffic: the key never reaches the site');
  ok((await get('/api/traffic/now?city=atlantis')).status === 404 && (await get('/api/traffic/now?city=../x')).status === 404, 'traffic: unknown cities give 404');
  const night = await sampleTraffic(env, P, Date.parse('2026-12-01T21:00:00Z'), fake); ok(night.bengaluru === 'quiet hour' && urls.length === 3, 'traffic: no calls at 2:30 am');
  env.DB.db.prepare('UPDATE traffic_calls SET n = ?').run(MONTHLY_CAP - 2); const full = await sampleTraffic(env, P, peak + 3600000, fake); ok(full.bengaluru === 'monthly cap' && urls.length === 3, 'traffic: no calls past the monthly cap');
  ok((await sampleTraffic({ ...env, TOMTOM_KEY: '' }, P, peak, fake)).skipped === 'no key', 'traffic: no key, no calls');
  env.DB.db.prepare('UPDATE traffic_calls SET n = 0').run(); await sampleTraffic(env, P, Date.parse('2026-12-05T04:37:00Z'), fake);   // Saturday 10:07 am
  const prof = await (await get('/api/traffic/profile?city=bengaluru')).json();
  ok(prof.days === 2 && prof.speedShare.weekday[18] > 0.4 && prof.speedShare.weekday[18] < 0.5 && prof.speedShare.weekend[10] > 0.4 && prof.speedShare.weekday[3] === null, `traffic: average speed share by hour, weekday and weekend (${prof.speedShare.weekday[18]})`);
  const post = (k) => w.fetch(new Request('https://plans.example.org/api/traffic/sample', { method: 'POST', headers: k ? { Authorization: 'Bearer ' + k } : {} }), { ...env, ADMIN_KEY: 'key-123' });
  ok((await post()).status === 401 && (await post('wrong')).status === 401, 'traffic: only the owner can start a round');
  ok((await w.fetch(new Request('https://plans.example.org/api/traffic/now?city=bengaluru'), { ...env, LIVE_TRAFFIC: undefined })).status === 404, 'traffic: switched off, no live roads');
  let sampled = 0; const w3 = makeWorker(knownLines(), undefined, {}); await w3.scheduled({ cron: '7 * * * *' }, env); await w3.scheduled({ cron: DAILY_CRON }, env); sampled++;
  ok(sampled === 1, 'traffic: the hourly job and the daily job both run'); }

console.log(`${pass} passed, ${fail} failed (plan box)`);
process.exit(fail ? 1 : 0);
