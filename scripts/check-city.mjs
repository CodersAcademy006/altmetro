// Check a city pack before you use it.   Run:  node scripts/check-city.mjs <city>
// It reads cities/<city>/, lists what is wrong (errors) and what looks odd (warnings), then builds the model and runs one day.
// The site runs the same check when it loads a pack, and refuses a pack with errors.
import fs from 'node:fs';
import { cityUrl } from './load.mjs';
import { inspect } from '../src/pack-check.js';
import { createModel } from '../src/model.js';
import { makeFmt } from '../src/city.js';

const id = process.argv[2];
if (!id) { console.log('Name the city:  node scripts/check-city.mjs <city>'); process.exit(1); }
const json = name => JSON.parse(fs.readFileSync(cityUrl(id, name), 'utf8'));
let pack;
try { const b = fs.readFileSync(cityUrl(id, 'skim.bin'));
  pack = { id, city: json('city.json'), D: json('data.json'), skim: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), CAL: fs.existsSync(cityUrl(id, 'calibration.json')) ? json('calibration.json') : null,
    works: fs.existsSync(cityUrl(id, 'roadworks.json')) ? json('roadworks.json') : null, nature: fs.existsSync(cityUrl(id, 'nature.json')) ? json('nature.json') : null,
    hourly: fs.existsSync(cityUrl(id, 'hourly.json')) ? json('hourly.json') : null, stations: fs.existsSync(cityUrl(id, 'stations.json')) ? json('stations.json') : null }; }
catch (e) { console.log(`Cannot read cities/${id}/: ${e.message}`); process.exit(1); }

const { errors, warnings } = inspect(pack);
for (const w of warnings) console.log('warning: ' + w);
for (const e of errors) console.log('ERROR:   ' + e);
if (errors.length) { console.log(`\n${errors.length} errors. The site will not load this pack.`); process.exit(1); }

pack.D.city = pack.city;
const M = createModel(pack.D, pack.skim, pack.CAL), fmt = makeFmt(pack.city.units), open = M.lines.filter(l => l.cat === 'open').map(l => l.id), t0 = Date.now(), sc = M.scenario(open), ms = Date.now() - t0;
const bad = [sc.journeys, sc.km, sc.share.metro, sc.totals.all].some(v => !Number.isFinite(v));
console.log(`\n${pack.city.name || id}: ${M.lines.length} lines (${open.length} open), ${M.H.length} stations, ${M.Z} zones, ${fmt.big(M.popTot)} people, ${M.C.length} road corridors`);
console.log(`Today in the model: ${fmt.big(sc.journeys)} rail journeys a day, ${(sc.share.metro * 100).toFixed(1)}% of ${fmt.big(sc.totals.all)} motorised trips (worked out in ${ms} ms)`);
console.log(pack.CAL && pack.CAL.k ? `Fitted to ${Object.keys(pack.CAL.k).length} counted stations (${pack.CAL.built || 'no date'}).` : `Not fitted yet. Run:  node scripts/calibrate.mjs ${id}`);
if (bad || !(sc.journeys > 0)) { console.log('ERROR:   the model gives no journeys or a number that is not finite. Check people, jobs, zones and the road table.'); process.exit(1); }
console.log(`${warnings.length} warnings, 0 errors. Next:  node scripts/test.mjs ${id}`);
