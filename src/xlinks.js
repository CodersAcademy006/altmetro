// A change station (hub) whose stations stand apart: one building per line, joined by a skywalk, a walkway under the road, or a walk on the street.
// The model treats a hub as one place with a change time (model.js: changeMin). The map draws each building where it is, and the link between them.
// Used by the map (app.js) and the station panel (panels.js). No city facts here: the link facts come from the city pack (station "link").
import { havKm } from './model.js';

export const SAME_M = 80;   // stations of different lines closer than this are one building: one dot
const KIND = { concourse: 'one hall', subway: 'walkway under the road', skywalk: 'skywalk', travelator: 'travelator', walk: 'walk on the street' };
const STATE = { built: 'built', building: 'being built', planned: 'planned, not built', unknown: 'no link known' };

// the buildings of one hub in a scenario, and the links that join them; null when the hub is one building (or its places are only indicative)
export function hubSpots(M, hb) {
  const P = M.P, plats = M.H[hb.h].plats.filter(x => hb.lines.includes(P[x].line));
  if (plats.length < 2) return null;
  // only stations at a known place make buildings: a guessed position must not look like a real gap between buildings, so it joins the nearest building
  const spots = [], known = plats.filter(x => !P[x].approx), guessed = plats.filter(x => P[x].approx);
  for (const x of known) { const s = spots.find(s => havKm(P[s.plats[0]].lat, P[s.plats[0]].lng, P[x].lat, P[x].lng) * 1000 < SAME_M); if (s) s.plats.push(x); else spots.push({ plats: [x], lat: P[x].lat, lng: P[x].lng }); }
  if (spots.length < 2) return null;
  for (const x of guessed) spots.reduce((a, s) => havKm(s.lat, s.lng, P[x].lat, P[x].lng) < havKm(a.lat, a.lng, P[x].lat, P[x].lng) ? s : a).plats.push(x);
  for (const s of spots) s.lines = [...new Set(s.plats.map(x => P[x].line))];
  // the building at the hub's own place carries the name; the others join it by the shortest links (a tree from it)
  const d = (a, b) => havKm(a.lat, a.lng, b.lat, b.lng);
  spots.sort((a, b) => d(a, hb) - d(b, hb));
  const done = [spots[0]], links = [];
  while (done.length < spots.length) {
    let best = null; for (const s of spots) if (!done.includes(s)) for (const t of done) { const k = d(s, t); if (!best || k < best.k) best = { s, t, k }; }
    done.push(best.s);
    const x = best.t.plats[0], y = best.s.plats[0], fact = factOf(P, best.s, best.t) || factOf(P, best.t, best.s);
    links.push({ from: best.t, to: best.s, m: Math.round(best.k * 1000), min: M.changeMin(x, y), kind: fact?.kind || 'walk', state: fact?.state || 'unknown', note: fact?.note || '', src: fact?.src || [] });
  }
  return { spots, anchor: spots[0], links };
}

// the link facts that a station of the building a gives for the way to the building b (a fact with "to" names the line it leads to)
const factOf = (P, a, b) => a.plats.map(p => P[p].link).find(k => k && (!k.to || b.lines.includes(k.to))) || null;

// "188 m, about 9 min to change. Walkway under the road, planned, not built."
export const linkText = (k, minWord = 'min') => `${k.m} m, about ${Math.round(k.min)} ${minWord} to change, plus the wait. ${k.state === 'unknown' ? 'No link known: a walk on the street' : `${cap1(KIND[k.kind] || k.kind)}, ${STATE[k.state] || k.state}`}.`;
export const linkShort = k => `${k.m} m · ${Math.round(k.min)} min`;
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
