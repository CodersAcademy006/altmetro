// The loaded city, the model and the state of the page. The screen code (app.js, panels.js, submit.js) reads all of it from here.
// This file waits for the city pack. The files that import it start after the city is ready.
import { createModel } from './model.js';
import { loadCity, cityId, makeFmt } from './city.js';

// where the site files are (the public build puts them in a folder with a version name), and if a gzip copy of the large file exists
export const ROOT = new URL('../', import.meta.url).href, GZ = document.documentElement.dataset.gz === '1';
let pack;
try { pack = await loadCity(cityId(), ROOT, { gzip: GZ }); window.__bootOk?.(); }   // boot.js: the files of this build are here
catch (e) { const m = document.querySelector('#loading-msg'); if (m) m.textContent = 'This city did not load. ' + (e && e.message || ''); if (/: 404$/.test(e && e.message || '')) window.__bootFail?.(); throw e; }
// the city pack: all facts of one city (cities/<id>/). It is data, read as JSON.
export const PACK = pack, CITY_ID = PACK.id, D = PACK.D, CITY = PACK.city, CAL = PACK.CAL || {};
export const fmt = makeFmt(CITY.units);
export const M = createModel(D, PACK.skim, PACK.CAL), PAR = M.PAR, WORLD0 = M.WORLD0;
export const OPEN = M.lines.filter(l => l.cat === 'open').map(l => l.id), CAND = M.lines.filter(l => l.cat !== 'open');
// measures that help people reach the stations of one line (city pack: access). A plan holds them next to its lines.
export const ACCESS = M.access, ACC = D.access, MEASURES = ACCESS ? ACCESS.measures : [], isMeasure = id => !!ACCESS && ACCESS.isMeasure(id);
export const isLine = id => !!M.lineById[id];
// how this city names its rail systems, and its own short texts
export const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const B = CITY.brand || {};
export const NAMES = { rail: B.railName || 'metro', sub: B.subName || 'regional rail', subTrain: B.subTrain || 'regional train' };
NAMES.Rail = cap(NAMES.rail); NAMES.Sub = cap(NAMES.sub); NAMES.SubTrain = cap(NAMES.subTrain);
export const TEXT = CITY.text || {}, HAS_SUB = M.lines.some(l => l.mode === 'sub');
export const S = { chosen: new Set(), sel: null, layers: { riders: true, traffic: true, trains: true, people: false, jobs: false, crowd: false, works: false, gaps: false, walk: false }, budget: (CITY.budget && CITY.budget.start) || 0, playing: false, marg: {}, ref: null, sc: null, imp: null, world: { ...WORLD0 }, today: null };
S.ref = M.scenario(OPEN, S.world); S.refRpk = S.ref.journeys / S.ref.km; S.today = S.ref;
// The city by year. D.pop.proj holds three growth paths (low, central, high): [year, growth against the base year] (scripts/build_pop.py).
const PROJ = D.pop.proj && D.pop.proj.central ? D.pop.proj : { central: [[WORLD0.year, 0]] };
export const PATHS = Object.keys(PROJ), YEARS = PROJ.central.map(p => p[0]), YEAR0 = YEARS[0], YEAR1 = YEARS[YEARS.length - 1];
export function growthOf(year, path = 'central') { const T = PROJ[path] || PROJ.central, y = Math.max(YEAR0, Math.min(YEAR1, year));
  for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [y0, g0] = T[i - 1], [y1, g1] = T[i]; return +(g0 + (g1 - g0) * (y - y0) / (y1 - y0)).toFixed(4); } return T[T.length - 1][1]; }
export const peopleIn = g => M.landUse(g).popTot;
const SHORT = CITY.shortNames || {};
export const short = n => (Object.prototype.hasOwnProperty.call(SHORT, n) ? SHORT[n] : n);   // a short name of a station, for the map and the charts
