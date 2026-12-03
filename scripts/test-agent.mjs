// Checks that AI agents can learn everything the site shows.   Run:  node scripts/test-agent.mjs   (after node scripts/build-site.mjs)
// 1. Every map layer, tab, top button and panel section is described in src/features.js, and every handle there exists.
//    So a new feature cannot be published until it is described for agents (scripts/deploy.sh runs this).
// 2. The built agent files (dist/llms.txt, dist/okf, dist/agent/<city>.json) hold the guide and the analyses.
// 3. Every MCP tool answers, and the tool lists of the server and of the server card match.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FEATURES } from '../src/features.js';
import { MCP_TOOLS } from './build-agent.mjs';
import { makeMcp } from '../server/mcp.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DIST = path.join(ROOT, 'dist'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL:', m); } };

// ---- 1. the screen against the feature list
const html = read('index.html'), panels = read('src/panels.js');
const all = k => [...html.matchAll(new RegExp(`${k}="([a-z-]+)"`, 'g'))].map(m => m[1]);
const layers = [...new Set(all('data-layer'))], tabs = [...new Set([...all('data-tab'), ...all('data-pane'), ...all('data-sheet')])], buttons = [...new Set([...html.matchAll(/id="(btn-[a-z-]+)"/g)].map(m => m[1]))];
const sections = [...new Set([...panels.matchAll(/<h3[^>]*>([A-Z][^<$]*)/g)].map(m => m[1].trim()).filter(Boolean))];
const has = k => FEATURES.flatMap(f => (f.ui && f.ui[k]) || []);
for (const l of layers) ok(has('layers').includes(l), `map layer "${l}" is described in src/features.js`);
for (const t of tabs) ok(has('tabs').includes(t) || ['lines', 'world', 'city', 'detail', 'missions'].includes(t) && has('tabs').includes(t), `tab "${t}" is described in src/features.js`);
for (const b of buttons) ok(has('buttons').includes(b), `button "${b}" is described in src/features.js`);
for (const s of sections) ok(has('sections').some(x => s.startsWith(x) || x.startsWith(s)), `panel section "${s}" is described in src/features.js`);
for (const f of FEATURES) { ok(f.id && f.name && f.where && f.what && Array.isArray(f.how) && f.how.length && f.agent, `feature "${f.id}" has name, where, what, how and agent`);
  for (const l of f.ui?.layers || []) ok(layers.includes(l), `feature "${f.id}": layer "${l}" exists`);
  for (const b of f.ui?.buttons || []) ok(buttons.includes(b), `feature "${f.id}": button "${b}" exists`);
  for (const t of f.ui?.tabs || []) ok(tabs.includes(t), `feature "${f.id}": tab "${t}" exists`);
  for (const s of f.ui?.sections || []) ok(sections.some(x => x.startsWith(s) || s.startsWith(x)), `feature "${f.id}": section "${s}" exists`); }
ok(new Set(FEATURES.map(f => f.id)).size === FEATURES.length, 'feature ids are unique');
{ const body = html.split('<body>')[1] || ''; ok(/href="\/llms\.txt"/.test(body) && /href="\/mcp"/.test(body) && /get_how_to/.test(body), 'the page body points agents to llms.txt, the MCP server and get_how_to (for agents that do not run the page)'); }

// ---- 2. the built agent files
if (!fs.existsSync(path.join(DIST, 'llms.txt'))) { console.log('no dist/: run node scripts/build-site.mjs first'); process.exit(1); }
const llms = fs.readFileSync(path.join(DIST, 'llms.txt'), 'utf8'), guide = fs.readFileSync(path.join(DIST, 'okf', 'guide.md'), 'utf8'), full = fs.readFileSync(path.join(DIST, 'llms-full.txt'), 'utf8');
for (const f of FEATURES) ok(llms.includes(f.name) && guide.includes(f.name) && full.includes(f.name), `feature "${f.name}" is in llms.txt, okf/guide.md and llms-full.txt`);
const cityId = fs.readdirSync(path.join(DIST, 'agent'))[0].replace('.json', ''), A = JSON.parse(fs.readFileSync(path.join(DIST, 'agent', cityId + '.json'), 'utf8'));
ok(A.features?.length === FEATURES.length && A.reading?.length > 0, 'agent data: the feature list and how to read the numbers');
ok(A.lines.filter(l => l.open).every(l => l.throughTheDay?.busiest && l.throughTheDay.hourly.length === 19), 'agent data: every open line has its hours, busiest hour and advice');
ok(A.lines.every(l => !l.trains || (l.trains.maker && l.trains.signal)), 'agent data: train facts have maker and signalling');
ok(!fs.existsSync(path.join(ROOT, 'cities', cityId, 'stations.json')) || (A.stationAccess.length > 100 && A.stationAccess.every(s => s.name && Array.isArray(s.feederRoutes)) && A.feederGaps.length > 0), 'agent data: getting to every station, and where feeders would help');
ok(A.gaps?.today?.corridors?.length > 0 && A.gaps.today.linesThatRunAlongTheMost.length > 0, 'agent data: gaps today, with lines');
for (const f of ['guide.md', 'trains.md', 'gaps.md']) ok(fs.existsSync(path.join(DIST, 'okf', f)) && llms.includes(`okf/${f}`) || f === 'guide.md' && llms.includes('okf/guide.md'), `okf/${f} exists and llms.txt links it`);
ok(fs.readFileSync(path.join(DIST, 'okf', 'lines', 'purple.md'), 'utf8').includes('# The trains'), 'okf: a line page has its trains');

// ---- 3. the MCP server
const card = JSON.parse(fs.readFileSync(path.join(DIST, '.well-known', 'mcp', 'server-card.json'), 'utf8'));
const mod = await import('../server/agent-data.js'), handle = makeMcp(mod.default, async () => ({ n: 0, lines: {} }));
const rpc = async (method, params) => (await (await handle(new Request('https://x.example/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }))).json());
const list = (await rpc('tools/list', {})).result.tools.map(t => t.name);
ok(list.join() === MCP_TOOLS.map(t => t[0]).join() && card.tools.map(t => t.name).join() === list.join(), 'mcp: the server, the build and the server card list the same tools');
const ask = { get_line: { line: 'purple' }, get_station: { name: 'Majestic' }, make_plan_link: { lines: ['red'] }, search: { query: 'hebbal' }, get_trains: { line: 'purple' }, get_station_access: { name: 'Indiranagar' }, get_how_to: { feature: 'gaps' }, get_place: { name: 'Varthur' } };
for (const t of list) { const r = await rpc('tools/call', { name: t, arguments: ask[t] || {} }); ok(r.result && !r.result.isError, `mcp: ${t} answers${r.result?.isError ? ': ' + r.result.content[0].text : ''}`); }
const how = (await rpc('tools/call', { name: 'get_how_to', arguments: {} })).result.structuredContent; ok(how.features.length === FEATURES.length && !how.features.some(f => f.ui), 'mcp: get_how_to lists every feature');
const tr = (await rpc('tools/call', { name: 'get_trains', arguments: { line: 'purple' } })).result.structuredContent; ok(tr.trains?.maker && tr.throughTheDay?.hourly?.length === 19, 'mcp: get_trains gives the maker and the hours of a line');
// a station ranking in one call, and a page for anyone who opens the MCP address without an MCP client
const call = async (args) => (await rpc('tools/call', { name: 'get_station_access', arguments: args })).result;
const best = (await call({ sort: 'best_walking', open: true, limit: 5 })).structuredContent, worst = (await call({ sort: 'worst_walking', open: true, limit: 3 })).structuredContent;
const sorted = a => a.every((s, i) => i === 0 || a[i - 1].walking.score >= s.walking.score);
ok(best.stations.length === 5 && best.stations.every(s => s.open && s.rank) && sorted(best.stations) && best.matched === mod.default[Object.keys(mod.default)[0]].stationAccess.filter(s => s.open && s.walking).length, 'mcp: get_station_access ranks open stations by walking score');
ok(worst.stations[0].walking.score === Math.min(...mod.default[Object.keys(mod.default)[0]].stationAccess.filter(s => s.open && s.walking).map(s => s.walking.score)) && worst.stations.every((s, i) => i === 0 || worst.stations[i - 1].walking.score <= s.walking.score), 'mcp: worst_walking puts the lowest score first');
const onLine = (await call({ sort: 'best_walking', line: 'purple' })).structuredContent; ok(onLine.stations.length === 10 && onLine.stations.every(s => s.lines.includes('Purple Line')), 'mcp: a ranking can be kept to one line');
ok((await call({})).isError && (await call({ sort: 'nope' })).isError, 'mcp: get_station_access without a name or a ranking, or with an unknown sort, is an error');
const page = await handle(new Request('https://x.example/mcp', { method: 'GET', headers: { Accept: 'text/html' } })), body = await page.text();
ok(page.status === 200 && /text\/markdown/.test(page.headers.get('content-type')) && body.includes('/okf/stations/access.md') && body.includes('/llms.txt') && body.includes('get_station_access'), 'mcp: a plain GET gets a page with the plain-page routes and the tools');
ok((await handle(new Request('https://x.example/mcp', { method: 'GET', headers: { Accept: 'text/event-stream' } }))).status === 405, 'mcp: a GET for an event stream still gets 405');
ok(fs.readFileSync(path.join(DIST, 'okf', 'stations', 'access.md'), 'utf8').includes('# Most walkable open stations'), 'okf: the station page starts with the most walkable open stations');
// places: one answer for one area (server/places.js), and links between the pages
const place = async name => (await rpc('tools/call', { name: 'get_place', arguments: { name } })).result;
const vt = (await place('Varthur')).structuredContent, vk = (await place('varthur kodi')).structuredContent;
ok(vt.name === 'Varthur' && vt.lines.some(l => l.id === 'whitefield_link') && vt.stations.every(s => s.km <= 1.5) && vt.stations.some(s => s.walkingGrade), 'mcp: get_place gives the lines and the stations with walking grades near an area');
ok(vt.roadWorks.some(w => w.id === 'varthur' && w.delayMinutesPerVehicleMorningPeak?.longNoBuild > 0) && vt.roadWorks.every(w => w.kind !== 'metro'), 'mcp: get_place gives the flyovers near an area with their delays');
const keys = vt.latestNews.map(n => n.source + '|' + n.date);
ok(vt.latestNews.length >= 2 && vt.latestNews.every(n => n.date && n.text && n.about) && new Set(keys).size === keys.length, 'mcp: get_place gives dated news, each story once');
ok(vt.seeAlso.some(q => q.name === 'Varthur Kodi') && ['oar', 'southarc', 'whitefield_link'].every(id => vk.lines.some(l => l.id === id)) && vk.mapLink.endsWith('#p=oar.southarc.whitefield_link'), 'mcp: get_place points to places with the same name, and Varthur Kodi has its three lines');
const nop = await place('Nowhere at all'); ok(nop.isError && nop.content[0].text.includes('/okf/places/index.md'), 'mcp: get_place with an unknown name is an error that points to the list of places');
ok(body.includes('/okf/places/') && body.includes('custom connector') && body.includes('A good question'), 'mcp: the plain GET page points to the place pages, the connector steps and a good question');
const okf = p => fs.readFileSync(path.join(DIST, 'okf', ...p.split('/')), 'utf8');
const vmd = okf('places/varthur.md'), lmd = okf('lines/whitefield_link.md'), wmd = okf('roadworks/varthur.md');
ok(vmd.includes('type: "Place"') && vmd.includes('(../roadworks/varthur.md)') && vmd.includes('B (82)') && vmd.includes('# Latest news') && vmd.includes('(varthur-kodi.md)'), 'okf: the Varthur place page has the flyover, the walking grades, the news and a link to Varthur Kodi');
ok(okf('places/index.md').includes('(https://altmetro.com/okf/places/varthur.md)') && okf('lines/index.md').includes('(https://altmetro.com/okf/lines/oar.md)') && okf('index.md').includes('(places/index.md)'), 'okf: the place and line lists give full addresses, and the bundle index links the places');
const AJ0 = mod.default[Object.keys(mod.default)[0]], firstKeys = Object.keys(AJ0).slice(0, 4).join();
ok(firstKeys === 'generatedAt,site,startHere,placePages' && AJ0.placePages.Varthur === 'https://altmetro.com/okf/places/varthur.md' && AJ0.lines.every(l => l.page === `https://altmetro.com/okf/lines/${l.id}.md`) && AJ0.roadworks.works.every(w => w.page), 'agent data: the full address of every page is near the top and on each line and road work');
ok(llms.indexOf('## Start here') > 0 && llms.indexOf('## Start here') < 1500 && !/\.md\.(\s|$)/m.test(llms), 'llms.txt starts with the exact addresses, and no address has a full stop glued to it');
ok(lmd.includes('# Latest news') && lmd.includes('# Road works near this line') && lmd.includes('(../roadworks/varthur.md)') && lmd.includes('(../places/varthur.md)'), 'okf: a line page has its news, the road works near it and links to its places');
ok(wmd.includes('# Rail lines near it') && wmd.includes('(../lines/oar.md)') && wmd.includes('# Latest news'), 'okf: a road work page has the rail lines near it and its news');
ok(llms.includes('/okf/places/index.md') && llms.includes('get_place') && !full.includes('<!-- okf/places/'), 'llms.txt points to the places; llms-full.txt leaves the place pages out');
const AJ = mod.default[Object.keys(mod.default)[0]]; ok(AJ.lines.find(l => l.id === 'orange').latestNews?.[0]?.source && AJ.roadworks.works.find(w => w.id === 'varthur').news.length === 3, 'agent data: lines and road works carry dated news with sources');
console.log(`${pass} passed, ${fail} failed (agents)`); process.exit(fail ? 1 : 0);
