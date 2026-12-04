// Model against the only station figures seen: Maha Metro survey as reported by Punekar News, 20 April 2025.
// "Average footfall" is not defined there (entries, or entries and exits), so this checks ranking and shares only. Not used to fit.
import fs from 'node:fs';
import { readCity, cityUrl } from './load.mjs';
import { createModel } from '../src/model.js';
const SURVEY = { PCMC: 18000, Swargate: 15000, Ramwadi: 13000, 'Mahatma Phule Mandai': 13000, 'Pune Railway Station': 13000 };
const { D, skim } = readCity('pune'), M = createModel(D, skim, JSON.parse(fs.readFileSync(cityUrl('pune', 'calibration.json'), 'utf8')));
const hubs = M.scenario(['purple', 'aqua']).hubs.filter(h => h.board > 0).sort((a, b) => b.board - a.board);
const total = hubs.reduce((s, h) => s + h.board, 0);
for (const [name, seen] of Object.entries(SURVEY)) { const i = hubs.findIndex(h => h.name === name); console.log(name.padEnd(22), 'survey', seen, 'model', i < 0 ? 'missing' : Math.round(hubs[i].board), 'rank', i + 1, 'of', hubs.length); }
console.log('model total boardings', Math.round(total));
