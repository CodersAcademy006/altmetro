// One constant for all stations, so Purple + Aqua match the published daily total.   Run after calibrate.mjs:  node scripts/fit-pune.mjs
// ponytail: no station counts exist, so every station gets the same constant. Replace with calibrate.mjs once they do.
import fs from 'node:fs';
import { readCity, cityUrl } from './load.mjs';
import { createModel } from '../src/model.js';
const TARGET = (253400 + 259888 + 257326) / 3;   // punemetrorail.org/Daily-Ridership-Bits, 1 to 3 Dec 2026
const { D, skim } = readCity('pune', { calibrated: false }), CAL = JSON.parse(fs.readFileSync(cityUrl('pune', 'calibration.json'), 'utf8'));
const M = createModel(D, skim, CAL);
let lo = 1e-6, hi = 10, got;
for (let i = 0; i < 40; i++) { CAL.kMean = Math.sqrt(lo * hi); M.setCal(CAL); got = M.scenario(['purple', 'aqua']).journeys; if (got > TARGET) hi = CAL.kMean; else lo = CAL.kMean; }
const today = M.scenario(['purple', 'aqua', 'pink']);
Object.assign(CAL.checks, { obsTotal: Math.round(TARGET), calTotal: Math.round(got), todayJourneys: Math.round(today.journeys), share: Object.fromEntries(['metro', 'bus', 'priv'].map(k => [k, +today.share[k].toFixed(3)])) });
fs.writeFileSync(cityUrl('pune', 'calibration.json'), JSON.stringify(CAL) + '\n');
console.log({ kMean: CAL.kMean, target: Math.round(TARGET), model: Math.round(got), withPink: Math.round(today.journeys), share: CAL.checks.share });
