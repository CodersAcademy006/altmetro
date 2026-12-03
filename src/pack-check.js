// Checks a city pack before the engine uses it. A pack may be written by other people, so nothing in it is trusted:
// ids must match a strict pattern, colours must be hex colours, links must be http or https, numbers must be numbers,
// texts are cut to a sane length (and the page escapes them when it shows them).
// inspect() lists what is wrong and repairs what is safe to repair. cleanPack() refuses a pack with errors.
// Used by the site (src/city.js) and by the checker for pack authors (scripts/check-city.mjs).

// a link between two stations of one change station: what it is, and whether it is built
export const LINK_KINDS = ['concourse', 'subway', 'skywalk', 'travelator', 'walk'], LINK_STATES = ['built', 'building', 'planned', 'unknown'];

export const FORMAT = 1;
const ID = /^[a-z][a-z0-9_]{1,23}$/, HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const LIMIT = { lines: 200, stations: 6000, pathPoints: 200000, corridors: 200, cells: 600000, zones: 1500, text: 4000, name: 160 };
const isNum = v => typeof v === 'number' && Number.isFinite(v);
export const safeUrl = u => { try { const x = new URL(String(u)); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : null; } catch (e) { return null; } };
export const safeColor = (c, fallback = '#8892a0') => typeof c === 'string' && HEX.test(c) ? c : fallback;
const text = (v, max = LIMIT.text) => v == null ? v : String(v).slice(0, max);
// dated news items on a line or a road work: { d: '2026-12', t: 'what happened', src: 'https://...' }, newest first, at most 6
export const cleanNews = v => (Array.isArray(v) ? v : []).filter(n => n && typeof n === 'object' && n.d && n.t).slice(0, 6).map(n => ({ d: String(n.d).slice(0, 24), t: String(n.t).slice(0, 600), src: safeUrl(n.src) || null }));

export function inspect(pack) {
  const errors = [], warnings = [], err = m => { if (errors.length < 60) errors.push(m); }, warn = m => { if (warnings.length < 60) warnings.push(m); };
  const { city, D, skim, CAL } = pack;
  if (!city || typeof city !== 'object') { err('city.json is missing or is not an object'); return { errors, warnings }; }
  if (!D || typeof D !== 'object') { err('data.json is missing or is not an object'); return { errors, warnings }; }
  if (city.format !== FORMAT) err(`city.json: "format" must be ${FORMAT}`);
  for (const k of ['name']) if (typeof city[k] !== 'string' || !city[k]) err(`city.json: "${k}" is missing`);
  // ---- city.json
  const m = city.map || {}; if (!Array.isArray(m.center) || m.center.length !== 2 || !m.center.every(isNum) || Math.abs(m.center[0]) > 180 || Math.abs(m.center[1]) > 90) err('city.json: map.center must be [longitude, latitude]');
  if (!Array.isArray(city.centre) || city.centre.length !== 2 || !city.centre.every(isNum) || Math.abs(city.centre[0]) > 90) err('city.json: centre must be [latitude, longitude] of the city centre');
  if (city.par != null && typeof city.par !== 'object') err('city.json: par must be an object');
  for (const [k, v] of Object.entries(city.par || {})) {
    if (k === 'vehicles') { if (!Array.isArray(v) || !v.length || !v.every(x => x && ID.test(x.key) && isNum(x.share) && x.share >= 0 && isNum(x.occ) && x.occ > 0)) err('city.json: par.vehicles needs key, share and occ (people per vehicle) for each kind'); else { const s = v.reduce((a, x) => a + x.share, 0); if (Math.abs(s - 1) > 0.01) err(`city.json: par.vehicles shares add up to ${s.toFixed(2)}, not 1`); for (const x of v) { x.label = text(x.label || x.key, 40); for (const f of ['co2', 'pm', 'nox']) if (!isNum(x[f])) x[f] = 0; } } }
    else if (!isNum(v)) err(`city.json: par.${k} must be a number`);
  }
  const fm = city.fares && city.fares.metro;
  if (!fm || !Array.isArray(fm.slabs) || !fm.slabs.length || !fm.slabs.every(s => Array.isArray(s) && (s[0] === null || isNum(s[0])) && isNum(s[1]) && s[1] >= 0)) err('city.json: fares.metro.slabs must be a list of [up to km, fare]; the last km may be null');
  const fs = city.fares && city.fares.sub; if (fs && (!isNum(fs.stepKm) || fs.stepKm <= 0 || !Array.isArray(fs.steps) || !fs.steps.every(isNum))) err('city.json: fares.sub needs stepKm and a list of fares in steps');
  const u = city.units || {}; if (u.numbers && !['indian', 'intl'].includes(u.numbers)) err('city.json: units.numbers must be "indian" or "intl"'); if (u.costUnitValue != null && !(isNum(u.costUnitValue) && u.costUnitValue > 0)) err('city.json: units.costUnitValue must be a positive number');
  // ---- likely cost (costRisk) and the money of the running network (money): both are optional
  if (city.costRisk != null) { const R = city.costRisk, st = R && R.stages;
    if (!st || typeof st !== 'object' || !Object.keys(st).length) { err('city.json: costRisk.stages must be a list of stages, each with "up": [likely rise, high rise]'); city.costRisk = null; }
    else { for (const [k, v] of Object.entries(st)) { if (!ID.test(k) || !v || !Array.isArray(v.up) || v.up.length !== 2 || !v.up.every(x => isNum(x) && x >= 0 && x <= 5) || v.up[1] < v.up[0]) { err(`city.json: costRisk.stages.${k} needs "up": [likely rise, high rise], each 0 to 5, the second not smaller`); delete st[k]; continue; } v.name = text(v.name || k, 120); v.why = text(v.why || '', 400); }
      if (R.default != null && !['likely', 'official'].includes(R.default)) { warn('city.json: costRisk.default must be "likely" or "official"; "likely" is used'); R.default = 'likely'; } R.note = text(R.note || '', 600); } }
  if (city.money != null) { const m = city.money; if (!m || typeof m !== 'object') { err('city.json: money must be an object'); city.money = null; }
    else { for (const k of ['fare', 'nonFare', 'running', 'interest', 'fx', 'depreciation', 'loss', 'runPerKm', 'borrow', 'rate', 'years']) if (m[k] != null && !isNum(m[k])) { err(`city.json: money.${k} must be a number`); m[k] = null; }
      for (const k of ['year', 'fareRise', 'runPerKmNote', 'loanNote', 'source']) if (m[k] != null) m[k] = text(m[k], 600); } }
  if (city.brand) { const b = city.brand; for (const k of Object.keys(b)) if (typeof b[k] === 'string') b[k] = text(b[k], 300); if (Array.isArray(b.logo)) b.logo = b.logo.slice(0, 4).map(c => safeColor(c));
    b.shareTags = Array.isArray(b.shareTags) ? b.shareTags.filter(t => typeof t === 'string').slice(0, 5).map(t => text(t, 40)) : []; }
  // ---- lines
  const lines = Array.isArray(D.lines) ? D.lines : []; if (!lines.length) err('data.json: no lines'); if (lines.length > LIMIT.lines) err(`data.json: more than ${LIMIT.lines} lines`);
  const ids = new Set(), groups = new Set((city.groups || []).map(g => g[0])); let nSt = 0, nPts = 0;
  const G = D.pop || {}, inMap = (la, lo) => !isNum(G.north) || (la <= G.north + 0.05 && la >= G.north - G.rows * G.dy - 0.05 && lo >= G.west - 0.05 && lo <= G.west + G.cols * G.dx + 0.05);
  for (const L of lines) {
    const tag = `line "${L && L.id}"`;
    if (!L || typeof L !== 'object' || !ID.test(L.id)) { err(`data.json: a line id is missing or not valid (small letters, digits and _): ${JSON.stringify(L && L.id)}`); continue; }
    if (ids.has(L.id)) err(`${tag}: the id is used twice`); ids.add(L.id);
    L.name = text(L.name || L.id, LIMIT.name); if (!HEX.test(L.color || '')) warn(`${tag}: colour "${L.color}" is not a hex colour; grey is used`); L.color = safeColor(L.color);
    if (L.cat !== 'open' && !ID.test(L.cat || '')) err(`${tag}: "cat" must be "open" or the key of a group`); else if (L.cat !== 'open' && groups.size && !groups.has(L.cat)) warn(`${tag}: group "${L.cat}" is not in city.json groups, so the line has no card`);
    if (L.mode != null && L.mode !== 'metro' && L.mode !== 'sub') err(`${tag}: "mode" must be "metro" or "sub"`);
    if (!(isNum(L.km) && L.km > 0)) err(`${tag}: "km" must be a positive number`);
    for (const k of ['kmh', 'headway', 'trainCap', 'cost', 'official']) if (L[k] != null && !(isNum(L[k]) && L[k] >= 0)) err(`${tag}: "${k}" must be a number`);
    for (const k of ['kmh', 'headway']) if (L[k] != null && !(L[k] > 0)) err(`${tag}: "${k}" must be more than 0`);
    if (L.tunnelKm != null && !(Array.isArray(L.tunnelKm) && L.tunnelKm.every(r => Array.isArray(r) && isNum(r[0]) && isNum(r[1]) && r[1] > r[0]))) err(`${tag}: "tunnelKm" must be a list of [from, to] km along the path`);
    if (L.cat !== 'open' && !isNum(L.cost)) warn(`${tag}: no cost; it counts as 0`);
    if (L.cat !== 'open' && city.costRisk && city.costRisk.stages && !(L.costStage && city.costRisk.stages[L.costStage])) warn(`${tag}: costStage "${L.costStage}" is not in city.json costRisk.stages; its likely cost is its official cost`);
    if (L.origin != null && !['open', 'official', 'gov', 'citizen'].includes(L.origin)) { warn(`${tag}: unknown "origin"; "gov" is used`); L.origin = 'gov'; }
    for (const k of ['status', 'target', 'opened', 'route', 'build', 'note', 'costNote', 'stationsNote', 'forText', 'againstText', 'proposedBy', 'officialNote', 'contractsNote']) if (L[k] != null) L[k] = text(L[k]);
    if (L.news != null) { const n = cleanNews(L.news); if (n.length !== (Array.isArray(L.news) ? L.news.length : -1)) warn(`${tag}: a news item is not valid (it needs "d" and "t"); it was dropped`); L.news = n; }
    if (L.contracts != null) { const ok = (Array.isArray(L.contracts) ? L.contracts : []).filter(c => c && typeof c === 'object' && c.w && (c.cr == null || (isNum(c.cr) && c.cr >= 0)));
      if (ok.length !== (Array.isArray(L.contracts) ? L.contracts.length : -1)) warn(`${tag}: a contract is not valid (it needs "w", and "cr" must be a number or null); it was dropped`);
      L.contracts = ok.slice(0, 20).map(c => ({ w: text(c.w, 200), by: text(c.by || '', 120), cr: c.cr ?? null, when: text(c.when || '', 40), src: safeUrl(c.src) || null, gst: c.gst === 'excl' || c.gst === 'incl' ? c.gst : null, ended: !!c.ended })); }
    if (L.sources != null) { const ok = (Array.isArray(L.sources) ? L.sources : []).map(safeUrl).filter(Boolean); if (ok.length !== (L.sources.length || 0)) warn(`${tag}: a source link is not http or https and was dropped`); L.sources = ok.slice(0, 12); }
    const st = Array.isArray(L.stations) ? L.stations : [], path = Array.isArray(L.path) ? L.path : [];
    if (st.length < 2) err(`${tag}: needs 2 stations or more`); if (path.length < 2) err(`${tag}: needs a path of 2 points or more`);
    nSt += st.length; nPts += path.length; let last = -1e-9;
    for (const p of path) if (!Array.isArray(p) || !isNum(p[0]) || !isNum(p[1])) { err(`${tag}: a path point is not [latitude, longitude]`); break; }
    for (const s of st) {
      if (!s || !isNum(s.lat) || !isNum(s.lng) || !isNum(s.d)) { err(`${tag}: a station needs name, lat, lng and d (km along the path)`); break; }
      if (s.xferMin != null && !(isNum(s.xferMin) && s.xferMin >= 0 && s.xferMin <= 15)) err(`${tag}: station "${s.name}": xferMin must be 0 to 15 minutes`);
      if (s.link != null) {   // how this station joins the other lines of the same change station (drawn on the map)
        const k = s.link; if (typeof k !== 'object' || Array.isArray(k)) { warn(`${tag}: station "${s.name}": link must be an object; left out`); delete s.link; }
        else { if (!LINK_KINDS.includes(k.kind)) { warn(`${tag}: station "${s.name}": link kind "${k.kind}" unknown; "walk" is used`); k.kind = 'walk'; }
          if (!LINK_STATES.includes(k.state)) { warn(`${tag}: station "${s.name}": link state "${k.state}" unknown; "unknown" is used`); k.state = 'unknown'; }
          k.note = k.note == null ? '' : text(k.note, 300); k.src = (Array.isArray(k.src) ? k.src : []).map(safeUrl).filter(Boolean).slice(0, 4); if (k.to != null && !(typeof k.to === 'string' && ID.test(k.to))) { warn(`${tag}: station "${s.name}": link "to" must be a line id; left out`); delete k.to; } }
      }
      s.name = text(s.name || 'Station', LIMIT.name); if (s.d < last) { err(`${tag}: station "${s.name}" is out of order along the path (d must rise)`); break; } last = s.d;
      if (!inMap(s.lat, s.lng)) warn(`${tag}: station "${s.name}" is outside the people grid`);
    }
  }
  for (const L of lines) { if (!L || !ids.has(L.id)) continue;
    for (const k of ['through', 'requires']) if (L[k] != null && (!ids.has(L[k]) || L[k] === L.id)) err(`line "${L.id}": "${k}" names a line that does not exist: ${JSON.stringify(L[k])}`);
    let r = L.requires, hops = 0; while (r && hops++ < lines.length) r = (lines.find(x => x.id === r) || {}).requires; if (hops > lines.length) err(`line "${L.id}": "requires" goes in a circle`); }
  if (nSt > LIMIT.stations) err(`data.json: more than ${LIMIT.stations} stations`); if (nPts > LIMIT.pathPoints) err('data.json: the line paths have too many points');
  if (!lines.some(L => L && L.cat === 'open')) warn('data.json: no line has cat "open"; the base network is empty');
  // ---- road corridors
  const cor = Array.isArray(D.corridors) ? D.corridors : []; if (cor.length > LIMIT.corridors) err('data.json: too many corridors'); const cids = new Set();
  for (const c of cor) { if (!c || !ID.test(c.id) || cids.has(c.id)) { err(`data.json: corridor id missing, not valid or used twice: ${JSON.stringify(c && c.id)}`); continue; } cids.add(c.id); c.name = text(c.name || c.id, LIMIT.name); c.note = text(c.note || '');
    if (!isNum(c.volIn) || !isNum(c.volOut) || !(isNum(c.km) && c.km > 0)) err(`corridor "${c.id}": needs volIn, volOut (vehicles a day) and km`); if (!Array.isArray(c.path) || c.path.length < 2) err(`corridor "${c.id}": needs a path`); }
  // ---- people, jobs and zones
  const nc = G.rows * G.cols;
  if (![G.north, G.west, G.dy, G.dx, G.rows, G.cols].every(isNum) || !(nc > 0)) err('data.json: pop needs north, west, dy, dx, rows, cols');
  else { if (nc > LIMIT.cells) err(`data.json: the grid has more than ${LIMIT.cells} cells`); if (!Array.isArray(G.cells) || G.cells.length !== nc) err(`data.json: pop.cells must hold rows x cols = ${nc} numbers`);
    if (G.g != null && (!Array.isArray(G.g) || G.g.length !== nc)) err('data.json: pop.g (growth shares) must be as long as pop.cells');
    const pr = G.proj; if (pr != null) { if (!pr.central) err('data.json: pop.proj needs a "central" path'); for (const [k, t] of Object.entries(pr)) if (!Array.isArray(t) || t.length < 2 || !t.every(x => Array.isArray(x) && isNum(x[0]) && isNum(x[1])) || t[0][1] !== 0 || t.some((x, i) => i && (x[0] <= t[i - 1][0] || x[1] < t[i - 1][1]))) err(`data.json: pop.proj.${k} must be [[base year, 0], [year, growth], ...] with rising years and growth`); } }
  const Zs = D.zones || {};
  if (!isNum(Zs.n) || Zs.n < 2 || Zs.n > LIMIT.zones) err(`data.json: zones.n must be between 2 and ${LIMIT.zones}`);
  else { if (!Array.isArray(Zs.zones) || Zs.zones.length !== Zs.n) err('data.json: zones.zones must hold one [lat, lng, people, jobs] entry for each zone'); if (!Array.isArray(Zs.cellZone) || Zs.cellZone.length !== nc) err('data.json: zones.cellZone must hold one zone number (or -1) for each cell'); else if (Zs.cellZone.some(z => !Number.isInteger(z) || z < -1 || z >= Zs.n)) err('data.json: zones.cellZone holds a zone number that does not exist'); if (!Array.isArray(Zs.jobs) || Zs.jobs.length !== nc) err('data.json: zones.jobs must hold one number for each cell'); }
  if (skim) { const dv = new DataView(skim); if (skim.byteLength < 8 || dv.getUint32(0, true) !== 0x4b534c4d) err('skim.bin: not a skim file (it must start with MLSK)'); else if (isNum(Zs.n) && (dv.getUint32(4, true) !== Zs.n || skim.byteLength !== 8 + 8 * Zs.n * Zs.n)) err(`skim.bin: made for ${dv.getUint32(4, true)} zones, but data.json has ${Zs.n}`); } else err('skim.bin is missing');
  // ---- real counts (a city may have none)
  const R = D.ridership;
  if (R) { if (!R.stations || typeof R.stations !== 'object') err('data.json: ridership.stations is missing'); else { const names = new Set(lines.filter(L => L && L.counted).flatMap(L => (L.stations || []).map(s => s.name))); let miss = 0; for (const [nm, o] of Object.entries(R.stations)) { if (!o || !isNum(o.board) || !isNum(o.exit)) { err(`ridership: station "${nm}" needs board and exit`); break; } if (!names.has(nm)) miss++; } if (miss) warn(`ridership: ${miss} counted stations are not on a line marked "counted"`); if (!names.size) warn('ridership is given, but no line is marked "counted": true'); } }
  else warn('no ridership data: station constants cannot be fitted, all stations use 1');
  // ---- things in city.json that point at lines and roads
  for (const p of city.presets || []) if (!Array.isArray(p) || typeof p[0] !== 'string' || !(p[1] === '*' || (Array.isArray(p[1]) && p[1].every(x => typeof x === 'string')))) err('city.json: a preset must be [name, [line ids]] or [name, "*"]'); else if (p[1] !== '*') { const bad = p[1].filter(x => !ids.has(x)); if (bad.length) warn(`city.json: preset "${p[0]}" names unknown lines: ${bad.join(', ')}`); }
  const METRICS = ['added', 'cost', 'costPerRider', 'count', 'pm', 'co2', 'share', 'suburban', 'year', 'maxLoad', 'weak', 'trees', 'lakes'];
  for (const ms of city.missions || []) { if (!ms || typeof ms.t !== 'string' || !ms.need || typeof ms.need !== 'object') { err('city.json: a mission needs a title "t" and a "need" object'); continue; } ms.t = text(ms.t, 80); ms.d = text(ms.d || '', 300);
    for (const [k, c] of Object.entries(ms.need)) { if (k === 'lines') { if (!Array.isArray(c) || c.some(x => !ids.has(x))) err(`mission "${ms.t}": "lines" names a line that does not exist`); } else if (k.startsWith('relief:')) { if (!cids.has(k.slice(7))) err(`mission "${ms.t}": road "${k.slice(7)}" does not exist`); } else if (!METRICS.includes(k)) err(`mission "${ms.t}": unknown measure "${k}"`); else if ((k === 'trees' || k === 'lakes') && !pack.nature) err(`mission "${ms.t}": "${k}" needs the file nature.json`);
      if (k !== 'lines' && (!c || typeof c !== 'object' || !Object.keys(c).every(o => ['min', 'max', 'below', 'above'].includes(o) && isNum(c[o])))) err(`mission "${ms.t}": "${k}" needs min, max, below or above with a number`); } }
  const cl = city.calibration; if (cl) { for (const id of cl.lines || []) if (!ids.has(id)) err(`city.json: calibration.lines names an unknown line: ${id}`); }
  const ab = city.about; if (ab && Array.isArray(ab.sources)) ab.sources = ab.sources.filter(s => Array.isArray(s) && s.length >= 3).map(s => [text(s[0], 200), text(s[1], 300), safeUrl(s[2])]).filter(s => s[2]);
  const egg = city.easterEgg; if (egg != null) { if (typeof egg !== 'object' || !Array.isArray(egg.portals)) { warn('city.json: easterEgg needs a list of portals; it is left out'); delete city.easterEgg; }
    else { egg.portals = egg.portals.filter(q => q && isNum(q.lat) && isNum(q.lng)).slice(0, 12).map(q => ({ name: text(q.name || '', 120), lat: q.lat, lng: q.lng })); egg.title = text(egg.title || '', 120); egg.hint = text(egg.hint || '', 80); egg.note = text(egg.note || '', 300);
      egg.facts = (Array.isArray(egg.facts) ? egg.facts : []).slice(0, 8).map(f => text(f, 400)); egg.sources = (Array.isArray(egg.sources) ? egg.sources : []).filter(x => Array.isArray(x) && x.length >= 2).map(x => [text(x[0], 200), safeUrl(x[1])]).filter(x => x[1]).slice(0, 6); if (!isNum(egg.cost)) egg.cost = 0; } }
  const dy = city.day; if (dy != null) { const h24 = a => Array.isArray(a) && a.length === 24 && a.every(v => isNum(v) && v >= 0) && a.some(v => v > 0), tzOk = typeof dy.tz === 'string' && (() => { try { new Intl.DateTimeFormat('en', { timeZone: dy.tz }); return true; } catch (e) { return false; } })();
    if (typeof dy !== 'object' || !h24(dy.metro) || !h24(dy.road) || !tzOk) { warn('city.json: day needs tz (a time zone) and metro and road lists of 24 numbers; the clock is left out'); delete city.day; }
    else { const w = dy.weekend && typeof dy.weekend === 'object' ? dy.weekend : {}; dy.weekend = { metro: isNum(w.metro) && w.metro > 0 && w.metro <= 2 ? w.metro : 1, road: isNum(w.road) && w.road > 0 && w.road <= 2 ? w.road : 1 }; dy.notes = text(dy.notes || '', 600); } }
  if (ab && ab.links != null) ab.links = (Array.isArray(ab.links) ? ab.links : []).filter(l => Array.isArray(l) && l.length >= 2).map(l => [text(l[0], 200), safeUrl(l[1])]).filter(l => l[1]).slice(0, 8);
  if (ab && ab.fitRows != null && !Array.isArray(ab.fitRows)) { warn('city.json: about.fitRows must be a list'); ab.fitRows = []; }
  // train gaps by line (service) and train facts (trains): numbers checked, texts cut, links made safe; a line the pack does not know is dropped
  if (city.service != null) { const v = city.service, out = {}; if (typeof v !== 'object') { warn('city.json: service must be an object; it is left out'); delete city.service; }
    else { for (const [id, x] of Object.entries(v.lines || {})) { if (!ids.has(id) || !x || typeof x !== 'object') { warn(`city.json: service names an unknown line: ${id}`); continue; }
        const g = k => (isNum(x[k]) && x[k] > 0 && x[k] <= 120 ? x[k] : null), hrs = Array.isArray(x.peakHours) ? x.peakHours.filter(h => Number.isInteger(h) && h >= 0 && h < 24) : [];
        if (!g('peak') || !g('off')) { warn(`city.json: service.${id} needs peak and off (minutes between trains)`); continue; }
        out[id] = { peak: g('peak'), off: g('off'), peakHours: hrs, first: Number.isInteger(x.first) ? x.first : 5, last: Number.isInteger(x.last) ? x.last : 23, minGap: g('minGap'), weak: !!x.weak,
          hours: Array.isArray(x.hours) && x.hours.length === 24 && x.hours.every(h => h == null || (isNum(h) && h >= 0)) ? x.hours : undefined }; }
      const r = v.rules || {}; v.rules = Object.fromEntries(['full', 'low', 'target', 'maxGap'].filter(k => isNum(r[k]) && r[k] > 0).map(k => [k, r[k]]));
      v.lines = out; v.note = text(v.note || '', 600); v.trainCost = isNum(v.trainCost) && v.trainCost > 0 ? v.trainCost : null; v.trainCostNote = text(v.trainCostNote || '', 400);
      v.sources = (Array.isArray(v.sources) ? v.sources : []).filter(x => Array.isArray(x) && x.length >= 2).map(x => [text(x[0], 200), safeUrl(x[1])]).filter(x => x[1]).slice(0, 12); } }
  if (city.trains != null) { const v = city.trains, out = {}; if (typeof v !== 'object') { warn('city.json: trains must be an object; it is left out'); delete city.trains; }
    else { for (const [id, x] of Object.entries(v.lines || {})) { if (!ids.has(id) || !x || typeof x !== 'object') continue;
        out[id] = Object.fromEntries(['maker', 'built', 'cars', 'speed', 'fleet', 'signal', 'auto', 'notes'].filter(k => typeof x[k] === 'string').map(k => [k, text(x[k], 400)]));
        out[id].cap = isNum(x.cap) && x.cap > 0 ? x.cap : null; out[id].sources = (Array.isArray(x.sources) ? x.sources : []).map(safeUrl).filter(Boolean).slice(0, 8); }
      v.lines = out; v.note = text(v.note || '', 600); } }
  if (city.access != null) { const r = cleanAccess(city.access, lines); r.problems.forEach(m => warn('city.json: access: ' + m)); if (!r.access) warn('city.json: access is left out'); }
  // ---- fitted constants
  if (CAL) { if (!isNum(CAL.beta) || !CAL.par || typeof CAL.par !== 'object' || !Object.values(CAL.par).every(isNum)) err('calibration.json: beta and par must be numbers'); if (CAL.k && !Object.values(CAL.k).every(v => isNum(v) && v > 0)) err('calibration.json: station constants must be positive numbers'); }
  else warn('no calibration.json: run node scripts/calibrate.mjs <city>');
  return { errors, warnings };
}

// For the site: stop with a clear message when a pack is broken. Repairs (colours, links, text length) are done in place.
export function cleanPack(pack) {
  const { errors } = inspect(pack);
  if (errors.length) throw new Error(`The city pack "${pack.id}" has ${errors.length} problem${errors.length > 1 ? 's' : ''}: ${errors.slice(0, 3).join('; ')}`);
  pack.D.city = pack.city; pack.D.access = cleanAccess(pack.city.access, pack.D.lines).access; pack.D.hourly = cleanHourly(pack.hourly, pack.D.lines); pack.D.stations = cleanStations(pack.stations); pack.D.roadworks = cleanWorks(pack.works); pack.D.nature = cleanNature(pack.nature, new Set(pack.D.lines.map(l => l.id))); return pack;
}
// Road works (optional file roadworks.json): flyovers and underpasses being built. Data only; texts cut, links made safe, numbers checked.
const PHASES = ['building', 'stalled', 'planned', 'night', 'unknown', 'future'];
export function cleanWorks(R) {
  if (!R || typeof R !== 'object' || !Array.isArray(R.works)) return null;
  const pt = q => Array.isArray(q) && q.length === 2 && q.every(isNum) && Math.abs(q[0]) <= 90 && Math.abs(q[1]) <= 180;
  const paths = ps => (Array.isArray(ps) ? ps : []).filter(Array.isArray).slice(0, 60).map(l => l.filter(pt).slice(0, 400)).filter(l => l.length > 1);
  const num = v => (isNum(v) ? v : 0), links = s => (Array.isArray(s) ? s : []).map(safeUrl).filter(Boolean).slice(0, 8);
  const works = R.works.filter(w => w && ID.test(String(w.id || '')) && pt(w.at)).slice(0, 80).map(w => ({ id: w.id, name: text(w.name || w.id, 120), kind: ['underpass', 'metro'].includes(w.kind) ? w.kind : 'flyover', line: w.line ? String(w.line).slice(0, 24) : null,
    road: text(w.road || '', 120), status: text(w.status || '', 160), phase: PHASES.includes(w.phase) ? w.phase : 'unknown', start: text(w.start || '', 10) || null, target: text(w.target || '', 10) || null,
    cost: w.cost ? text(w.cost, 80) : null, note: w.note ? text(w.note, 400) : null, news: cleanNews(w.news), sources: links(w.sources), corridor: String(w.corridor || ''), at: w.at, approxPosition: !!w.approxPosition, path: paths(w.path),
    impact: w.impact && typeof w.impact === 'object' ? Object.fromEntries(Object.entries(w.impact).map(([k, v]) => [k, num(v)])) : null }));
  const past = (Array.isArray(R.past) ? R.past : []).filter(p => p && ID.test(String(p.id || ''))).slice(0, 40).map(p => ({ id: p.id, name: text(p.name || p.id, 120), opened: text(p.opened || '', 80), cost: p.cost ? text(p.cost, 80) : null,
    evidence: (Array.isArray(p.evidence) ? p.evidence : []).slice(0, 6).map(e => text(e, 400)), sources: links(p.sources), at: pt(p.at) ? p.at : null, path: paths(p.path) }));
  return { asOf: text(R.asOf || '', 10), works, past };
}

// Cost to nature of building each line (optional file nature.json): trees cut or moved, and the lakes, wetlands and drains it touches.
// Data only; texts cut, links made safe, numbers checked. Lines that the pack does not know are dropped.
const BASES = ['count', 'share', 'estimate'];
export function cleanNature(N, ids) {
  if (!N || typeof N !== 'object' || !N.lines || typeof N.lines !== 'object') return null;
  const num = (v, max = 1e7) => (isNum(v) && v >= 0 ? Math.min(v, max) : 0), links = s => (Array.isArray(s) ? s : []).map(safeUrl).filter(Boolean).slice(0, 8);
  const pt = q => Array.isArray(q) && q.length === 2 && q.every(isNum) && Math.abs(q[0]) <= 90 && Math.abs(q[1]) <= 180 ? q : null;
  const lines = {};
  for (const [id, v] of Object.entries(N.lines)) {
    if (!ids.has(id) || !v || typeof v !== 'object') continue;
    lines[id] = { trees: Math.round(num(v.trees)), basis: BASES.includes(v.basis) ? v.basis : 'estimate', treesNote: v.treesNote ? text(v.treesNote, 600) : null, lakeNote: v.lakeNote ? text(v.lakeNote, 600) : null,
      sources: links(v.sources), drains: Math.round(num(v.drains, 1000)), rough: !!v.rough,
      build: v.build && typeof v.build === 'object' ? Object.fromEntries(['elev', 'ug', 'ground'].filter(k => isNum(v.build[k])).map(k => [k, num(v.build[k], 1000)])) : {},
      lakes: (Array.isArray(v.lakes) ? v.lakes : []).filter(w => w && typeof w === 'object').slice(0, 40).map(w => ({ id: String(w.id || '').slice(0, 24), name: w.name ? text(w.name, LIMIT.name) : null, kind: w.kind === 'wetland' ? 'wetland' : 'lake',
        ha: num(w.ha, 1e5), bufM: num(w.bufM, 500), over: Math.round(num(w.over, 1e5)), buffer: Math.round(num(w.buffer, 1e5)), near: Math.round(num(w.near, 1e5)), under: !!w.under, rough: !!w.rough, at: pt(w.at) })) };
  }
  return { asOf: text(N.asOf || '', 10), nearM: num(N.nearM, 500) || 30, rates: N.rates && typeof N.rates === 'object' ? Object.fromEntries(['elev', 'ug', 'ground'].map(k => [k, num(N.rates[k], 1e4)])) : {},
    note: N.note ? text(N.note, 1200) : '', bufferNote: N.bufferNote ? text(N.bufferNote, 1200) : '', sources: (Array.isArray(N.sources) ? N.sources : []).filter(l => Array.isArray(l) && l.length >= 2).map(l => [text(l[0], 200), safeUrl(l[1])]).filter(l => l[1]).slice(0, 20), lines };
}

// Ways to reach the stations on one stretch of a line (optional city.json "access"): measures such as walkways, links into campuses and
// shuttles that a plan can hold next to its lines. Data only; numbers checked, texts cut, links made safe. A block with a fault is left out.
// Returns { access, problems }.
export function cleanAccess(A, lines) {
  const problems = [], bad = m => { problems.push(m); return { access: null, problems }; };
  if (!A || typeof A !== 'object') return { access: null, problems };
  const L = (lines || []).find(l => l && l.id === A.line); if (!L) return bad(`"line" names a line that does not exist: ${JSON.stringify(A.line)}`);
  const names = new Set((L.stations || []).map(x => x.name)), lineIds = new Set(lines.map(l => l && l.id)), stn = n => typeof n === 'string' && names.has(n);
  const num = (v, lo, hi) => isNum(v) && v >= lo && v <= hi, tri = v => Array.isArray(v) && v.length === 3 && v.every(x => num(x, 0, 1e7)) && v[0] <= v[1] && v[1] <= v[2];
  const pt = q => Array.isArray(q) && q.length === 2 && q.every(isNum) && Math.abs(q[0]) <= 90 && Math.abs(q[1]) <= 180;
  const h = A.hard && typeof A.hard === 'object' ? A.hard : {}, hard = { stations: (Array.isArray(h.stations) ? h.stations : []).filter(stn), walkFactor: num(h.walkFactor, 1, 3) ? h.walkFactor : 1, note: text(h.note || '', 800) };
  const w = A.walk || {}, k = A.link || {}, sh = A.shuttle || {};
  if (!(num(w.weight, 0.5, 4) && num(w.lateralKm, 0, 2) && num(w.maxAlongKm, 0, 10) && num(w.fixMin ?? 0, 0, 30) && tri(w.crKm))) return bad('walk needs weight, lateralKm, maxAlongKm, fixMin and crKm [low, middle, high]');
  if (!(num(k.weight, 0.5, 4) && num(k.detour, 1, 3))) return bad('link needs weight and detour');
  if (!(num(sh.kmh, 3, 60) && num(sh.fixMin, 0, 60) && num(sh.reachKm, 0, 10) && tri(sh.crStation))) return bad('shuttle needs kmh, fixMin, reachKm and crStation [low, middle, high]');
  const links = [], seen = new Set();
  for (const x of Array.isArray(A.links) ? A.links : []) { if (!x || !stn(x.station) || seen.has(x.station) || !pt(x.end) || !pt(x.centre) || !num(x.r, 0, 5) || !num(x.km, 0, 5) || !tri(x.cost)) { problems.push(`a link is not valid: ${JSON.stringify(x && x.station)}`); continue; }
    seen.add(x.station); links.push({ station: x.station, place: text(x.place || '', LIMIT.name), ha: num(x.ha, 0, 1e5) ? x.ha : 0, r: x.r, km: x.km, end: x.end, centre: x.centre, cost: x.cost }); }
  const measures = [], ids = new Set();
  for (const m of Array.isArray(A.measures) ? A.measures.slice(0, 12) : []) {
    const tag = `measure ${JSON.stringify(m && m.id)}`;
    if (!m || !ID.test(m.id || '') || ids.has(m.id) || lineIds.has(m.id)) { problems.push(`${tag}: the id is missing, not valid, used twice or the id of a line`); continue; }
    const p = m.parts || {}, parts = {};
    if (p.walk != null) { if (!Array.isArray(p.walk) || p.walk.length !== 2 || !p.walk.every(stn) || p.walk[0] === p.walk[1]) { problems.push(`${tag}: parts.walk must be two stations of the line`); continue; } parts.walk = p.walk.slice(); }
    if (p.links != null) { if (!Array.isArray(p.links) || !p.links.every(n => seen.has(n))) { problems.push(`${tag}: parts.links names a station without a link`); continue; } parts.links = [...new Set(p.links)]; }
    if (p.shuttle != null) { if (!Array.isArray(p.shuttle) || !p.shuttle.every(stn)) { problems.push(`${tag}: parts.shuttle names a station that the line does not have`); continue; } parts.shuttle = [...new Set(p.shuttle)]; }
    if (!Object.keys(parts).length) { problems.push(`${tag}: no parts`); continue; }
    ids.add(m.id); measures.push({ id: m.id, name: text(m.name || m.id, LIMIT.name), sub: text(m.sub || '', 400), group: m.group && ID.test(m.group) ? m.group : null, color: safeColor(m.color), parts });
  }
  if (!measures.length) return bad('no valid measures');
  return { problems, access: { line: L.id, title: text(A.title || 'Getting to the stations', 120), intro: text(A.intro || '', 400), hard,
    walk: { weight: w.weight, lateralKm: w.lateralKm, maxAlongKm: w.maxAlongKm, fixMin: w.fixMin || 0, crKm: w.crKm },
    link: { weight: k.weight, detour: k.detour, crFixed: num(k.crFixed, 0, 1e6) ? k.crFixed : 0 },
    shuttle: { kmh: sh.kmh, fixMin: sh.fixMin, reachKm: sh.reachKm, crStation: sh.crStation, rsKm: tri(sh.rsKm) ? sh.rsKm : null, years: num(sh.years, 0, 60) ? sh.years : null, kmADay: num(sh.kmADay, 0, 1e7) ? sh.kmADay : null, days: num(sh.days, 0, 366) ? sh.days : null },
    links, measures, notes: (Array.isArray(A.notes) ? A.notes : []).slice(0, 8).map(t => text(t, 600)),
    sources: (Array.isArray(A.sources) ? A.sources : []).filter(x => Array.isArray(x) && x.length >= 2).map(x => [text(x[0], 200), safeUrl(x[1])]).filter(x => x[1]).slice(0, 16) } };
}

// Real loads by hour (optional file hourly.json, scripts/build_hourly.py): for each line, 24 hours of the busiest section in each direction.
// Data only; numbers checked, texts cut. Lines that the pack does not know, or with a wrong shape, are dropped.
export function cleanHourly(Hh, lines) {
  if (!Hh || typeof Hh !== 'object' || !Hh.lines || typeof Hh.lines !== 'object') return null;
  const ids = new Map((lines || []).map(L => [L.id, L])), num = v => (isNum(v) && v >= 0 ? Math.min(v, 1e7) : 0), out = {};
  for (const [id, v] of Object.entries(Hh.lines)) { const L = ids.get(id); if (!L || !v || !Array.isArray(v.hours) || v.hours.length !== 24) continue; const nSec = (L.stations || []).length - 1;
    const hours = v.hours.map(x => ({ board: num(x && x.board), dirs: [0, 1].map(k => { const d = (x && Array.isArray(x.dirs) && x.dirs[k]) || {}; return { max: num(d.max), from: text(d.from || '', LIMIT.name), to: text(d.to || '', LIMIT.name), sec: Array.isArray(d.sec) && d.sec.length === nSec ? d.sec.map(num) : [] }; }) }));
    out[id] = { towards: (Array.isArray(v.towards) ? v.towards : []).slice(0, 2).map(t => text(t, LIMIT.name)), hours }; }
  return Object.keys(out).length ? { asOf: text(Hh.asOf || '', 120), days: num(Hh.days), source: text(Hh.source || '', 300), note: text(Hh.note || '', 600), lines: out } : null;
}
// Walking, parking and feeder buses at each station (optional file stations.json, scripts/build_stations.py). Data only.
export function cleanStations(St) {
  if (!St || typeof St !== 'object' || !St.stations || typeof St.stations !== 'object') return null;
  const num = (v, max = 1e7) => (isNum(v) && v >= 0 ? Math.min(v, max) : null), out = Object.create(null);
  for (const [name, v] of Object.entries(St.stations).slice(0, 6000)) { if (!v || typeof v !== 'object' || name.startsWith('__')) continue; const o = Object.create(null);
    for (const [k, x] of Object.entries(v)) { if (typeof x === 'number') { const n = num(x); if (n != null) o[k] = n; } else if (typeof x === 'boolean') o[k] = x; else if (typeof x === 'string') o[k] = text(x, 300);
      else if (Array.isArray(x)) {   // a list of texts or numbers, or of [lat, lng] points (an outline)
        const pt = y => Array.isArray(y) && y.length === 2 && y.every(isNum) && Math.abs(y[0]) <= 90 && Math.abs(y[1]) <= 180;
        o[k] = x.length && x.every(pt) ? x.slice(0, 400).map(y => [y[0], y[1]]) : x.slice(0, 40).map(y => typeof y === 'string' ? text(y, 160) : isNum(y) ? y : null).filter(y => y != null); } }
    // the walking part needs all its numbers; without them the station keeps only its other facts
    if (!(isNum(o.walk) && isNum(o.reach) && isNum(o.bigKm) && isNum(o.crossings) && Array.isArray(o.pts) && o.pts.length === 3 && 'ABCDE'.includes(o.grade || '-') && o.grade)) for (const k of ['walk', 'grade', 'pts', 'reach', 'bigKm', 'crossings', 'ring', 'p90']) delete o[k];
    out[text(name, LIMIT.name)] = o; }
  const links = s => (Array.isArray(s) ? s : []).filter(x => Array.isArray(x) && x.length >= 2).map(x => [text(x[0], 200), safeUrl(x[1])]).filter(x => x[1]).slice(0, 20);
  return { asOf: text(St.asOf || '', 40), method: text(St.method || '', 2000), grades: Array.isArray(St.grades) ? St.grades.slice(0, 6).map(g => [text(String(g[0]), 4), isNum(g[1]) ? g[1] : 0, text(g[2] || '', 120)]) : [], notes: (Array.isArray(St.notes) ? St.notes : []).slice(0, 10).map(t => text(t, 600)), sources: links(St.sources), stations: out };
}
