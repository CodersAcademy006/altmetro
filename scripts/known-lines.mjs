// Writes server/known-lines.js: the cities and lines of the public site. The public plan box refuses a plan for anything else.
// Made-up test cities ("test": true in city.json) are left out.
// Run after a city pack changes:  node scripts/known-lines.mjs
import fs from 'node:fs';
import { knownLines } from './serve.mjs';
const known = knownLines(undefined, { tests: false }), out = new URL('../server/known-lines.js', import.meta.url);
fs.writeFileSync(out, '// Made by scripts/known-lines.mjs. Do not edit by hand.\nexport default ' + JSON.stringify(known) + ';\n');
console.log('wrote server/known-lines.js:', Object.entries(known).map(([c, l]) => `${c} ${l.length} lines`).join(', ') || 'no city packs found');
