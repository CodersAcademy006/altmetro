// The MCP server of the public site: POST /mcp (JSON-RPC 2.0 over Streamable HTTP, stateless, read-only, no login).
// The tools read the city data that the build makes (agent-data.js) and the live count of plans (D1).
// No tool can send a plan: the count is for people.
// Protocol: answers both the stateless 2026-07-28 form (server/discover, no handshake) and the older
// initialize handshake (2025-03-26 to 2025-11-25), so today's clients work too.
import { findPlace, placeFacts } from './places.js';
const VERSIONS = ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26'];
const INFO = { name: 'altmetro', title: 'Bengaluru metro simulator (altmetro.com)', version: '1.0.0' };
const INSTRUCTIONS = 'Start with get_how_to to learn the site. For a question about one area, call get_place first. Facts and model results for Bengaluru\'s metro and suburban rail (altmetro.com). Open stations use real BMRCL counts; future lines use a transport model: rough sizes, not forecasts. To simulate a plan, make a link with make_plan_link and open it: the model runs in the page. Do not send plans on a person\'s behalf.';
const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const str = (d, extra = {}) => ({ type: 'string', description: d, ...extra });
const TOOLS = [
  { name: 'get_overview', description: 'What the site is, today\'s numbers (rail journeys a day, network km, rail share), how well the model fits, the ready-made plans and where to find more.', inputSchema: { type: 'object', properties: {} } },
  { name: 'list_lines', description: 'List lines. Each future line shows what it adds when built on its own in today\'s city: new journeys a day, cost, cost per new journey, a rating (Strong, Fair, Weak).', inputSchema: { type: 'object', properties: { kind: str('open, future or all (default all)', { enum: ['open', 'future', 'all'] }), system: str('metro, suburban or all (default all)', { enum: ['metro', 'suburban', 'all'] }), sort: str('name, value (new journeys per money, best first) or riders (default: the site order)', { enum: ['name', 'value', 'riders'] }) } } },
  { name: 'get_line', description: 'Full facts of one line: route, stations, cost, status, target year, who asks for it, the debate for and against, sources, and model results. Use the id or the name.', inputSchema: { type: 'object', properties: { line: str('line id (for example "irr") or name (for example "Inner Ring Line")') }, required: ['line'] } },
  { name: 'get_station', description: 'Real ridership of an open station from BMRCL counts: boardings and exits a day, weekday and weekend boardings, and where its riders go.', inputSchema: { type: 'object', properties: { name: str('station name or part of it, for example "Majestic"') }, required: ['name'] } },
  { name: 'list_plans', description: 'Ready-made plans (Today, Under construction, Official plan, Citizen plan and more) with the model\'s results in today\'s city: journeys, cost, cost per new journey, vehicle trips off the road, air, CO2.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_people_choice', description: 'Live count of the plans that people sent on the site: how many plans include each line, and how the official lines compare with the lines that citizens ask for.', inputSchema: { type: 'object', properties: {} } },
  { name: 'make_plan_link', description: 'Make a link that opens a plan on the map. The model simulates it in the page. World settings are optional.', inputSchema: { type: 'object', properties: {
    lines: { type: 'array', items: { type: 'string' }, description: 'ids of future lines (see list_lines)' }, year: { type: 'integer', description: 'year of the city, 2026 to 2051' }, path: str('growth path', { enum: ['low', 'central', 'high'] }),
    fare: { type: 'number', description: 'metro fares as a factor of today (0.5 to 2)' }, freq: { type: 'number', description: 'metro trains per hour as a factor (0.5 to 2)' }, longRun: { type: 'boolean', description: 'long run: people move homes and jobs; freed roads fill again' } }, required: ['lines'] } },
  { name: 'get_roadworks', description: 'Flyovers and underpasses being built or stalled in Bengaluru: status, start, target, cost, and modelled delay per vehicle (morning peak) before work, while built, at opening, and 5 years on with and without the flyover. Also what past flyovers did (Silk Board, Hebbal and others).', inputSchema: { type: 'object', properties: { id: str('optional: one project id, for example "ejipura"') } } },
  { name: 'get_place', description: 'Everything near one area in one answer (start here for a question about a place, for example "Varthur" or "Marathahalli"): the rail lines there with model results and cost, the stations within 1.5 km with their walking grade, the road works (flyovers) within 2 km with modelled delays, the lakes near the lines, dated news, and a map link that simulates the future lines together.', inputSchema: { type: 'object', properties: { name: str('area or station name, for example "Varthur"') }, required: ['name'] } },
  { name: 'search', description: 'Search lines and counted stations by name.', inputSchema: { type: 'object', properties: { query: str('words to look for') }, required: ['query'] } },
  { name: 'get_how_to', description: 'How to use the site: every feature (map, lines, world, city, trains through the day, gaps, walking, feeders, train facts, plan box and more), where it is on the screen, how to use it, and which tool gives the same facts. Start here to explain the site to a person.', inputSchema: { type: 'object', properties: { feature: str('a feature id or words from its name (optional), for example "gaps" or "walking"') } } },
  { name: 'get_trains', description: 'The trains of a line (or all lines): maker, where built, signalling, timetable, and how full the busiest part is hour by hour, with advice on hours that need more trains (and the gap that would do it) or could run fewer. Open lines use real hourly counts where the city has them.', inputSchema: { type: 'object', properties: { line: str('line id or name (optional; without it, a summary of every line)') } } },
  { name: 'get_gaps', description: 'Where should the next line go: the busiest road corridors (trips of 5 km or more) with no metro line along them, and the future lines that run along the most of that travel. Today, and with the official plan built.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_station_access', description: 'Getting to any station, open or future: street layout for walking grade (A to E) with its parts, mapped crossings and footpaths, feeder bus routes, bus trips nearby, people living beyond a walk, parking facts and the station\'s role. Give a name to look a station up, or sort: "best_walking" (or "worst_walking") to rank stations, with open: true for open stations only, a line, and a limit.', inputSchema: { type: 'object', properties: { name: str('station name or part of it'), sort: str('rank by the walking score', { enum: ['best_walking', 'worst_walking'] }), open: { type: 'boolean', description: 'true: open stations only; false: future stations only' }, line: str('line id or name: only its stations'), limit: { type: 'integer', minimum: 1, maximum: 100, description: 'how many stations (default 5 for a name, 10 for a ranking)' } } } },
  { name: 'get_feeder_gaps', description: 'Open stations where a feeder bus would help most: no feeder route within 400 m, many people living 1 to 3.5 km away.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_access_options', description: 'Measures that help people reach the stations of one stretch of a line (for example a skywalk, links into campuses, station shuttles): new journeys a day, cost, cost per new daily journey, and a link that opens each on the map.', inputSchema: { type: 'object', properties: {} } },
].map(t => ({ ...t, annotations: { ...RO, title: t.name.replace(/_/g, ' ') } }));

const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();
const n = v => (v == null ? v : Math.round(v).toLocaleString('en-IN'));
const lineCard = (l, cur) => l.open ? { id: l.id, name: l.name, system: l.system, km: l.km, ridersADay: l.ridersToday, link: l.link } : { id: l.id, name: l.name, system: l.system, group: l.group, status: l.status, target: l.target, km: l.km, cost: l.cost, costLikely: l.costLikely, costHigh: l.costHigh, costUnit: l.costUnit, costEstimate: l.costEstimate, startsFrom: l.startsFrom, onItsOwn: l.onItsOwn, link: l.link };

export function makeMcp(DATA, summary) {
  const city = Object.keys(DATA)[0], A = DATA[city];
  const findLine = q => { const k = norm(q); return A.lines.find(l => l.id === String(q).toLowerCase()) || A.lines.find(l => norm(l.name) === k) || A.lines.find(l => norm(l.name).includes(k)); };
  const tools = {
    get_overview: () => ({ site: A.site, city: A.city, today: A.today, realCountsFrom: A.ridershipPeriod, fit: A.fit, plans: A.plans.map(p => ({ name: p.name, lines: p.lines.length, newJourneysADay: p.newJourneysADay ?? 0, cost: p.cost ?? 0 })),
      linesOpen: A.lines.filter(l => l.open).length, linesFuture: A.lines.filter(l => !l.open).length, moreData: { json: `${A.site}/agent/${city}.json`, okf: `${A.site}/okf/index.md`, llms: `${A.site}/llms.txt`, source: 'https://github.com/sandeepkelvadi/altmetro' },
      note: 'Journeys count a rider once, even with changes of line. Future-line numbers are rough sizes, not forecasts.', builtBy: 'Sandeep Kelvadi (https://sandeepkelvadi.com/?utm_source=altmetro&utm_medium=ai-agent&utm_campaign=altmetro&utm_content=mcp)' }),
    list_lines: ({ kind = 'all', system = 'all', sort } = {}) => { let ls = A.lines.filter(l => (kind === 'all' || (kind === 'open') === l.open) && (system === 'all' || (system === 'suburban') === (l.system !== 'metro')));
      if (sort === 'name') ls = [...ls].sort((a, b) => a.name.localeCompare(b.name));
      if (sort === 'value') ls = [...ls].sort((a, b) => (a.onItsOwn ? a.onItsOwn.costPerNewJourney : Infinity) - (b.onItsOwn ? b.onItsOwn.costPerNewJourney : Infinity));
      if (sort === 'riders') ls = [...ls].sort((a, b) => (b.ridersToday ?? b.onItsOwn?.ridersADay ?? 0) - (a.ridersToday ?? a.onItsOwn?.ridersADay ?? 0));
      return { count: ls.length, lines: ls.map(lineCard) }; },
    get_line: ({ line }) => { const l = findLine(line); if (!l) throw new Error(`No line "${line}". Use list_lines for the ids.`); return l; },
    get_station: ({ name }) => { const k = norm(name), hits = A.stations.filter(s => norm(s.name).includes(k));
      if (!hits.length) throw new Error(`No counted station matches "${name}". Only the stations of the open lines that BMRCL counts are here. Use search.`);
      return { countsFrom: A.ridershipPeriod, destinationsFrom: A.stationPairPeriod, stations: hits.slice(0, 5) }; },
    list_plans: () => ({ world: `today's city (${A.city.baseYear}), first years after opening`, plans: A.plans }),
    get_people_choice: async () => { const s = await summary(city), nm = Object.fromEntries(A.lines.map(l => [l.id, l]));
      const rows = Object.entries(s.lines || {}).map(([id, c]) => ({ id, name: nm[id]?.name || id, plans: c, share: s.n ? +(c / s.n).toFixed(3) : 0, origin: nm[id]?.origin || null })).sort((a, b) => b.plans - a.plans);
      return { plans: s.n, averageLinesInAPlan: s.avgLines, lastPlanAt: s.updated ? new Date(s.updated).toISOString() : null, lines: rows, howPeopleTravel: s.mode, whereTheyLive: s.area,
        note: s.n < 30 ? 'Few plans so far: do not read much into the shares.' : 'People who send plans are not a fair sample of the city.', page: A.site }; },
    make_plan_link: ({ lines = [], ...w }) => { const ok = [], bad = []; for (const q of lines) { const l = findLine(q); if (l && !l.open) ok.push(l.id); else bad.push(q); }
      const ws = Object.entries(w).filter(([k, v]) => A.worldSettings[k] !== undefined && v != null).map(([k, v]) => `${k}:${v === true ? 1 : v}`);
      const url = `${A.site}/#p=${[...new Set(ok)].sort().join('.')}${ws.length ? '&w=' + ws.join(',') : ''}`;
      return { url, lines: ok, unknown: bad, note: 'Open the link in a browser. The model runs in the page and shows journeys, cost, traffic and air for this plan.' }; },
    get_roadworks: ({ id } = {}) => { const R = A.roadworks || { works: [], past: [] }; if (id) { const w = R.works.find(x => x.id === id) || R.past.find(x => x.id === id); if (!w) throw new Error(`No road work "${id}".`); return w; } return { asOf: '2026-12-01', method: R.method, works: R.works.map(({ sources, note, ...w }) => w), past: R.past.map(p => ({ id: p.id, name: p.name, opened: p.opened, evidence: p.evidence })) }; },
    get_how_to: ({ feature } = {}) => { const F = A.features || [];
      if (feature) { const k = norm(feature), f = F.find(x => x.id === feature) || F.find(x => norm(x.name).includes(k) || norm(x.id).includes(k)); if (!f) throw new Error(`No feature "${feature}". Ids: ${F.map(x => x.id).join(', ')}.`); return f; }
      return { site: A.site, whatItIs: 'An interactive map and transport model of the city\'s metro and suburban rail: real station ridership for open lines; switch future lines on, set the world, and see journeys, cost, traffic, air, trains, gaps and station access.', readTheNumbers: A.reading, features: F.map(({ ui, ...f }) => f), guide: `${A.site}/okf/guide.md` }; },
    get_trains: ({ line } = {}) => { if (line) { const l = findLine(line); if (!l) throw new Error(`No line "${line}". Use list_lines for the ids.`); return { id: l.id, name: l.name, open: l.open, trains: l.trains || null, timetable: l.timetable || null, throughTheDay: l.throughTheDay || null, trainCost: A.trainCost }; }
      return { hourlyCounts: A.hourlySource, trainCost: A.trainCost, lines: A.lines.filter(l => l.throughTheDay?.busiest).map(l => { const d = l.throughTheDay; return { id: l.id, name: l.name, open: l.open, maker: l.trains?.maker || null, signalling: l.trains?.signal || null, busiestHour: d.busiest.hour, shareOfFull: d.busiest.shareOfFull, verdict: d.verdict, moreTrains: d.moreTrains, fewerTrains: d.fewerTrains, source: d.source }; }),
        note: 'Future lines: as if built on their own in today\'s city. Ask with a line for the hour-by-hour table.' }; },
    get_gaps: () => { if (!A.gaps) throw new Error('No gaps for this city.'); return A.gaps; },
    get_station_access: ({ name, sort, open, line, limit } = {}) => {
      if (!name && !sort && !line && open == null) throw new Error('Give a station name, or sort: "best_walking" to rank stations.');
      if (sort && !['best_walking', 'worst_walking'].includes(sort)) throw new Error('sort must be "best_walking" or "worst_walking".');
      let hits = A.stationAccess || [];
      if (name) { const k = norm(name); hits = hits.filter(s => norm(s.name).includes(k)); }
      if (open === true || open === false) hits = hits.filter(s => s.open === open);
      if (line) { const l = findLine(line); if (!l) throw new Error(`No line "${line}". Use list_lines for the ids.`); hits = hits.filter(s => s.lines.includes(l.name)); }
      if (sort) { const d = sort === 'worst_walking' ? 1 : -1; hits = hits.filter(s => s.walking).sort((a, b) => d * (a.walking.score - b.walking.score) || a.name.localeCompare(b.name)); }
      if (!hits.length) throw new Error(name ? `No station matches "${name}". Use search.` : 'No station matches.');
      const n = Math.max(1, Math.min(100, Math.floor(+limit) || (sort ? 10 : 5)));
      return { method: A.walkingMethod, grades: A.walkingGrades, notes: A.stationNotes, matched: hits.length,
        ...(sort ? { ranking: `${sort === 'worst_walking' ? 'lowest' : 'highest'} walking score first; equal scores in name order` } : {}),
        stations: hits.slice(0, n).map((s, i) => (sort ? { rank: i + 1, ...s } : s)), page: `${A.site}/okf/stations/access.md` }; },
    get_place: ({ name } = {}) => { if (!String(name || '').trim()) throw new Error(`Give a place name, for example "Varthur". All places: ${A.site}/okf/places/index.md`); const { place, all } = findPlace(A, name); if (place) return placeFacts(A, place);
      const k = norm(name).split(' ')[0] || '', near = all.filter(p => norm(p.name).includes(k.slice(0, 4))).slice(0, 8).map(p => p.name);
      throw new Error(`No place "${name}".${near.length ? ` Close names: ${near.join(', ')}.` : ''} All places: ${A.site}/okf/places/index.md`); },
    get_feeder_gaps: () => ({ note: (A.stationNotes || [])[2] || null, stations: A.feederGaps || [] }),
    get_access_options: () => { if (!A.accessOptions) throw new Error('This city has no access options.'); return A.accessOptions; },
    search: ({ query }) => { const k = norm(query), words = k.split(' ').filter(Boolean), hit = s => words.every(w => norm(s).includes(w));
      return { lines: A.lines.filter(l => hit(l.name) || hit(l.route) || l.stations.some(hit)).slice(0, 12).map(l => ({ id: l.id, name: l.name, open: l.open, matchStations: l.stations.filter(hit).slice(0, 5) })),
        countedStations: A.stations.filter(s => hit(s.name)).slice(0, 12).map(s => ({ name: s.name, boardingsADay: s.boardingsADay, lines: s.lines })) }; },
  };

  async function one(msg) {
    const { id, method, params = {} } = msg || {}, isNote = id === undefined || id === null;
    const ok = result => (isNote ? null : { jsonrpc: '2.0', id, result }), fail = (code, message) => (isNote ? null : { jsonrpc: '2.0', id, error: { code, message } });
    if (!msg || msg.jsonrpc !== '2.0' || typeof method !== 'string') return { jsonrpc: '2.0', id: id ?? null, error: { code: -32600, message: 'Invalid request' } };
    if (method.startsWith('notifications/')) return null;
    if (method === 'initialize') { const want = params.protocolVersion; return ok({ protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[1], capabilities: { tools: { listChanged: false } }, serverInfo: INFO, instructions: INSTRUCTIONS }); }
    if (method === 'server/discover') return ok({ supportedVersions: VERSIONS, capabilities: { tools: { listChanged: false } }, serverInfo: INFO, instructions: INSTRUCTIONS });
    if (method === 'ping') return ok({});
    if (method === 'tools/list') return ok({ tools: TOOLS });
    if (method === 'resources/list') return ok({ resources: [] }); if (method === 'prompts/list') return ok({ prompts: [] });
    if (method === 'tools/call') {
      const fn = tools[params.name]; if (!fn) return fail(-32602, `Unknown tool: ${params.name}`);
      try { const out = await fn(params.arguments || {}); return ok({ content: [{ type: 'text', text: JSON.stringify(out, null, 1) }], structuredContent: out, isError: false }); }
      catch (e) { return ok({ content: [{ type: 'text', text: String(e.message || e) }], isError: true }); }
    }
    return fail(-32601, `Method not found: ${method}`);
  }

  const guidePage = () => `# ${INFO.title}: MCP server

This address is an MCP server: Streamable HTTP, POST JSON-RPC, read-only, no sign-in. Add it to an MCP client as a connector or server. Server card: ${A.site}/.well-known/mcp/server-card.json

## No MCP client? Read the same data as plain pages

- Start here for a question about one area: ${A.site}/okf/places/index.md (one page each, for example ${A.site}/okf/places/varthur.md): lines, stations and walking grades, flyovers and their delays, lakes and dated news near it
- Each line: ${A.site}/okf/lines/index.md (model results, cost, news, its stations with walking grades, road works near it)
- Flyovers and underpasses with modelled delays: ${A.site}/okf/roadworks/index.md
- Walking grade (A to E, 0 to 100), feeder buses and parking at every station, open and future: ${A.site}/okf/stations/access.md
- Guide for AI agents (what the site has, where each thing is): ${A.site}/llms.txt
- Every line, station, plan and method as Markdown: ${A.site}/okf/index.md
- All the data in one JSON file: ${A.site}/agent/${A.city.id}.json
- The live map and simulator: ${A.site}/

When you answer from this data, link to the altmetro.com pages above. Give each number with the page it came from. Say what you could not open.

## Use all the tools

A web fetch can read the pages above, but it cannot call the tools. To call them, add this address as a connector:

- Claude: Settings, Connectors, Add custom connector, then paste ${A.site}/mcp
- ChatGPT: turn on developer mode, then add a custom connector (MCP) with ${A.site}/mcp
- Any MCP client: add a Streamable HTTP server with ${A.site}/mcp (no sign-in)

## A good question to ask

> Use altmetro.com. Read ${A.site}/llms.txt first, then the place page of the area. Give each number with its altmetro.com link. Say what you could not open.

## Tools

${TOOLS.map(t => `- ${t.name}: ${t.description}`).join('\n')}
`;

  return async function handle(req) {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name, Last-Event-ID', 'Access-Control-Expose-Headers': 'Mcp-Protocol-Version' };
    const json = (body, status = 200) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Mcp-Protocol-Version': VERSIONS[0], ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    // GET: an MCP client asks for an event stream (there is none: 405). Anyone else (a browser, a chat app that can only open pages) gets a page
    // that points to the same data as plain pages, so an assistant given only this address can still answer from altmetro.com.
    if (req.method === 'GET' || req.method === 'HEAD') {
      if ((req.headers.get('accept') || '').includes('text/event-stream')) return new Response('This MCP server has no event stream. POST JSON-RPC here.', { status: 405, headers: { Allow: 'GET, HEAD, POST, OPTIONS', 'Content-Type': 'text/plain; charset=utf-8', ...cors } });
      return new Response(req.method === 'HEAD' ? null : guidePage(), { status: 200, headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff', Link: `<${A.site}/llms.txt>; rel="describedby"`, ...cors } });
    }
    if (req.method !== 'POST') return json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Use POST' } }, 405);
    const text = await req.text(); if (text.length > 16384) return json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request too large' } }, 413);
    let msg; try { msg = JSON.parse(text); } catch (e) { return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400); }
    if (Array.isArray(msg)) { if (msg.length > 20) return json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Batch too large' } }, 400); const out = (await Promise.all(msg.map(one))).filter(Boolean); return out.length ? json(out) : new Response(null, { status: 202, headers: cors }); }
    const out = await one(msg); return out ? json(out) : new Response(null, { status: 202, headers: cors });
  };
}
