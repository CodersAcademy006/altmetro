// Writes server/known-lines.js: the cities and lines of the public site. The public plan box refuses a plan for anything else.
// Made-up test cities ("test": true in city.json) are left out.
// Run after a city pack changes:  node scripts/known-lines.mjs
import fs from 'node:fs';
import { knownLines } from './serve.mjs';
const known = knownLines(undefined, { tests: false }), out = new URL('../server/known-lines.js', import.meta.url);
fs.writeFileSync(out, '// Made by scripts/known-lines.mjs. Do not edit by hand.\nexport default ' + JSON.stringify(known) + ';\n');
console.log('wrote server/known-lines.js:', Object.entries(known).map(([c, l]) => `${c} ${l.length} lines`).join(', ') || 'no city packs found');

// server/traffic-points.js: one point (the middle, by km) of each main road, for the live speeds (server/traffic.js).
// Only for packs with a clock time zone (city.json day.tz).
import { readCity } from './load.mjs';
const points = {};
for (const city of Object.keys(known)) { const { D, city: C } = readCity(city); if (!C.day || !C.day.tz || !D.corridors) continue;
  points[city] = { tz: C.day.tz, points: D.corridors.map(c => { const p = c.path, cum = [0]; for (let i = 1; i < p.length; i++) { const dy = (p[i][0] - p[i - 1][0]) * 110.57, dx = (p[i][1] - p[i - 1][1]) * 111.32 * Math.cos(p[i][0] * Math.PI / 180); cum.push(cum[i - 1] + Math.hypot(dx, dy)); }
    const half = cum[cum.length - 1] / 2; let i = 1; while (i < p.length - 1 && cum[i] < half) i++; const t = (half - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
    return { id: c.id, lat: +(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t).toFixed(5), lng: +(p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t).toFixed(5) }; }) }; }
fs.writeFileSync(new URL('../server/traffic-points.js', import.meta.url), '// Made by scripts/known-lines.mjs. Do not edit by hand.\nexport default ' + JSON.stringify(points) + ';\n');
console.log('wrote server/traffic-points.js:', Object.entries(points).map(([c, p]) => `${c} ${p.points.length} roads`).join(', ') || 'none');
