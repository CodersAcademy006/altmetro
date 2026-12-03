// Places: everything near one area in one answer. A place is a named station (open or future, without the
// numbered stops the model adds between real ones); "near" is a circle round it. Used for the OKF place pages
// (scripts/build-agent.mjs) and the MCP tool get_place (server/mcp.js). It only reads the agent data: no city facts here.
export const PLACE_KM = { stations: 1.5, works: 2, lakes: 2 };
export const placeSlug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const numbered = n => /\s\d+$/.test(n);
const wordsOf = n => String(n).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
// words that many station names share; they do not make two places the same area
const GENERIC = new Set(['station', 'stn', 'road', 'rd', 'main', 'ward', 'block', 'phase', 'stage', 'layout', 'nagar', 'nagara', 'circle', 'gate', 'cross', 'central', 'junction', 'colony', 'park', 'city', 'town', 'new', 'old', 'east', 'west', 'north', 'south', 'sector', 'terminal', 'bus', 'railway', 'metro', 'halt', 'market', 'extension', 'industrial', 'area', 'lake', 'temple', 'hospital', 'college', 'school', 'office', 'airport', 'tech', 'satellite']);
export const km = (a, b) => { const dy = (a[0] - b[0]) * 110.574, dx = (a[1] - b[1]) * 111.32 * Math.cos(((a[0] + b[0]) / 2) * Math.PI / 180); return Math.hypot(dx, dy); };
const r1 = v => +v.toFixed(1);

// every place: { name, slug, lat, lng } from the stations of the agent data, one per slug
export function placeList(A) {
  const out = [], seen = new Set();
  for (const s of A.stationAccess || []) { const name = String(s.name).replace(/\.$/, ''); if (numbered(s.name)) continue; const slug = placeSlug(name);
    if (!slug || seen.has(slug)) continue; seen.add(slug); out.push({ name, slug, station: s.name, lat: s.lat, lng: s.lng }); }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

// find a place by words in its name: exact name first, then the shortest name that holds the words
export function findPlace(A, q) {
  const all = placeList(A), w = String(q || '').toLowerCase().trim(); if (!w) return { place: null, all };
  const shortest = list => list.sort((a, b) => a.name.length - b.name.length)[0];
  const hit = all.find(p => p.name.toLowerCase() === w) || shortest(all.filter(p => (' ' + wordsOf(p.name).join(' ') + ' ').includes(' ' + wordsOf(w).join(' ') + ' ')))   // whole words first: "kodi" finds Varthur Kodi, not Kodigehalli
    || shortest(all.filter(p => p.name.toLowerCase().includes(w)))
    || all.filter(p => w.split(/\s+/).every(x => p.name.toLowerCase().includes(x)))[0];
  return { place: hit || null, all };
}

// what is near a place: lines, stations with walking grades, road works with delays, lakes, dated news
export function placeFacts(A, p) {
  const at = [p.lat, p.lng], lineByName = new Map((A.lines || []).map(l => [l.name, l]));
  const stations = (A.stationAccess || []).map(s => ({ s, d: km(at, [s.lat, s.lng]) })).filter(x => x.d <= PLACE_KM.stations).sort((a, b) => a.d - b.d)
    .map(({ s, d }) => ({ name: s.name, km: r1(d), open: s.open, lines: s.lines, walkingGrade: s.walking?.grade ?? null, walkingScore: s.walking?.score ?? null, feederRoutes: (s.feederRoutes || []).length, role: s.role }));
  const lineNames = [...new Set(stations.flatMap(s => s.lines))];
  const lines = lineNames.map(n => lineByName.get(n)).filter(Boolean).map(L => ({ id: L.id, name: L.name, open: L.open, status: L.status, km: L.km, cost: L.cost, costLikely: L.costLikely ?? null, costUnit: L.costUnit,
    newJourneysADay: L.onItsOwn?.newJourneysADay ?? null, costPerNewJourneyText: L.onItsOwn?.costPerNewJourneyText ?? null, rating: L.onItsOwn?.rating ?? null, ridersToday: L.ridersToday ?? null }));
  const works = (A.roadworks?.works || []).filter(w => w.kind !== 'metro').map(w => ({ w, d: km(at, [w.lat, w.lng]) })).filter(x => x.d <= PLACE_KM.works).sort((a, b) => a.d - b.d)
    .map(({ w, d }) => ({ id: w.id, name: w.name, kind: w.kind, km: r1(d), status: w.status, cost: w.cost, delayMinutesPerVehicleMorningPeak: w.delayMinutesPerVehicleMorningPeak, note: w.note }));
  const lakes = [], seenLake = new Set();
  for (const L of A.lines || []) { const c = L.costToNature; if (!c) continue;
    for (const k of [...(c.lakesTouched || []).map(x => ({ ...x, touched: true })), ...(c.lakesWithin30m || [])]) {
      if (k.lat == null || km(at, [k.lat, k.lng]) > PLACE_KM.lakes) continue; const key = k.name + '|' + L.id; if (seenLake.has(key)) continue; seenLake.add(key);
      lakes.push({ name: k.name, hectares: k.hectares, line: L.name, lineId: L.id, inBufferZone: !!k.touched, metresOverWater: k.metresOverWater, metresInBufferZone: k.metresInBufferZone, metresWithin30m: k.metresWithin30m, bufferZoneMetres: k.bufferZoneMetres }); } }
  const news = [], seenNews = new Set();
  const addNews = (list, about) => { for (const n of list || []) { const key = (n.source || n.text) + '|' + n.date; if (seenNews.has(key)) continue; seenNews.add(key); news.push({ ...n, about }); } };   // one story once, even when it is on a line and a road work
  for (const l of lines) addNews(lineByName.get(l.name)?.latestNews, l.name);
  for (const w of works) addNews((A.roadworks.works.find(x => x.id === w.id) || {}).news, w.name);
  const future = lines.filter(l => !l.open).map(l => l.id).sort();
  // other places that share a word of the name (Varthur and Varthur Kodi): an area name can mean more than one station
  // the first word that is not a common one names the area; another place with it, within 5 km, is the same area
  const key = wordsOf(p.name).find(x => x.length > 3 && !GENERIC.has(x) && !/^\d/.test(x));
  const seeAlso = key ? placeList(A).filter(q => q.slug !== p.slug && wordsOf(q.name).includes(key)).map(q => ({ name: q.name, km: r1(km(at, [q.lat, q.lng])), page: `${A.site}/okf/places/${q.slug}.md`, slug: q.slug })).filter(q => q.km <= 5).sort((a, b) => a.km - b.km).slice(0, 6) : [];
  return { name: p.name, lat: p.lat, lng: p.lng, radiusKm: PLACE_KM, lines, stations, roadWorks: works, lakes, latestNews: news, seeAlso,
    mapLink: `${A.site}/#p=${future.join('.')}`, page: `${A.site}/okf/places/${p.slug}.md` };
}

const nIN = v => v == null ? '-' : Number(v).toLocaleString('en-IN');
const money = (A, v) => `${A.city?.currency || ''}${nIN(v)} ${A.city?.costUnit || ''}`.trim();
// the Markdown page of one place (relative links work inside okf/places/)
export function placeMd(A, f, front) {
  let b = front + `# ${f.name}\n\nEverything near ${f.name} in one page: the rail lines, the stations within ${f.radiusKm.stations} km with their walking grade, the road works within ${f.radiusKm.works} km with their delays, the lakes near the lines, and dated news. Model numbers are rough sizes, not forecasts. Each linked page has the sources.\n`;
  if (f.lines.length) b += `\n# Rail lines here\n\n| Line | Status | Built on its own: new journeys a day | Cost per new daily journey | Rating | Cost (official; likely) |\n|---|---|---|---|---|---|\n`
    + f.lines.map(l => `| [${l.name}](../lines/${l.id}.md) | ${l.open ? `Open, ${nIN(l.ridersToday)} boardings a day` : l.status || ''} | ${l.open ? '-' : nIN(l.newJourneysADay)} | ${l.costPerNewJourneyText || '-'} | ${l.rating || '-'} | ${l.cost != null ? `${money(A, l.cost)}${l.costLikely != null && l.costLikely !== l.cost ? `; ${money(A, l.costLikely)}` : ''}` : '-'} |`).join('\n') + '\n';
  if (f.stations.length) b += `\n# Stations within ${f.radiusKm.stations} km\n\nWalking grade: A (easy to reach on foot) to E (hard), score 0 to 100. Method: [getting to the stations](../stations/access.md).\n\n| Station | Distance | Lines | Open | Walking grade (score) | Feeder bus routes |\n|---|---|---|---|---|---|\n`
    + f.stations.map(s => `| ${s.name} | ${s.km} km | ${s.lines.join(', ')} | ${s.open ? 'yes' : 'no'} | ${s.walkingGrade ? `${s.walkingGrade} (${s.walkingScore})` : '-'} | ${s.feederRoutes} |`).join('\n') + '\n';
  if (f.roadWorks.length) b += `\n# Road works within ${f.radiusKm.works} km\n\nDelay for each vehicle in the morning peak, in minutes (model, rough).\n\n| Work | Distance | Status | Before work | While built | At opening | 5 years on | 5 years, not built |\n|---|---|---|---|---|---|---|---|\n`
    + f.roadWorks.map(w => { const I = w.delayMinutesPerVehicleMorningPeak || {}; return `| [${w.name}](../roadworks/${w.id}.md) | ${w.km} km | ${w.status} | ${I.before ?? '-'} | ${I.building ?? '-'} | ${I.opened ?? '-'} | ${I.longRun ?? '-'} | ${I.longNoBuild ?? '-'} |`; }).join('\n') + '\n';
  else b += `\n# Road works within ${f.radiusKm.works} km\n\nNo flyover or underpass in the data.\n`;
  if (f.lakes.length) b += `\n# Lakes near the lines here\n\n` + f.lakes.map(k => `* ${k.name}${k.hectares ? ` (${k.hectares} ha)` : ''}, ${k.line}: ${k.metresOverWater} m over the water, ${k.metresInBufferZone} m in its ${k.bufferZoneMetres} m buffer zone, ${k.metresWithin30m} m within 30 m`).join('\n') + '\n';
  if (f.latestNews.length) b += `\n# Latest news\n\n` + f.latestNews.map(n => `* **${n.date}** (${n.about}): ${n.text}${n.source ? ` [Source](${n.source})` : ''}`).join('\n') + '\n';
  if (f.seeAlso.length) b += `\n# See also\n\n${f.seeAlso.map(q => `* [${q.name}](${q.slug}.md), ${q.km} km away`).join('\n')}\n`;
  if (f.lines.some(l => !l.open)) b += `\n# Try it\n\n[Open the future lines of this place on the map](${f.mapLink}). The page then simulates them together, with the rest of the network.\n`;
  return b;
}
