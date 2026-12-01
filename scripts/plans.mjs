// The owner's report on the plans that people sent.
//   node scripts/plans.mjs                       plans on this computer (submissions/plans.jsonl)
//   node scripts/plans.mjs --live                plans from the public site (needs the admin key in ALTMETRO_ADMIN_KEY)
//   options:  --city <id> (default bengaluru)   --site <https://…> (default: the first address in server/wrangler.toml)   or a file name
// It prints what people chose against the official plan, and writes a CSV (one row for each browser, its latest plan, no browser code).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCity } from './load.mjs';
import { latest, summarise, toCsv } from '../src/plan-rules.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), opt = name => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const cityId = opt('--city') || 'bengaluru', site = opt('--site'), live = args.includes('--live') ? args.splice(args.indexOf('--live'), 1) : null;
const { D, city } = readCity(cityId), CAND = D.lines.filter(l => l.cat !== 'open');
// one line of CSV -> fields (a field in quotes can hold commas and doubled quotes)
const csvRow = line => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
let rows, file;
if (live) {
  const key = process.env.ALTMETRO_ADMIN_KEY || process.env.PLANS_ADMIN_KEY; if (!key) { console.log('Set the admin key first: ALTMETRO_ADMIN_KEY (it is in the secret store).'); process.exit(1); }
  let base = site; if (!base) { const m = fs.readFileSync(path.join(ROOT, 'server', 'wrangler.toml'), 'utf8').match(/SITE_ORIGIN\s*=\s*"([^",]+)/); base = m && m[1]; }
  if (!base) { console.log('Name the site: --site https://…'); process.exit(1); }
  const r = await fetch(`${base}/api/plans/export?city=${cityId}`, { headers: { Authorization: 'Bearer ' + key } }); if (!r.ok) { console.log(`The site answered ${r.status}. Check the admin key and the address ${base}.`); process.exit(1); }
  const text = await r.text(), lines = text.split('\n').filter(Boolean), head = csvRow(lines[0]), at = name => head.indexOf(name), first = at('world') + 1;
  // the public site gives one row for each browser; make plan rows of them (the browser code is not in the file, so each row gets a number)
  rows = lines.slice(1).map((l, i) => { const f = csvRow(l); let world = {}; try { world = JSON.parse(f[at('world')] || '{}'); } catch (e) { /* keep empty */ }
    const num = name => f[at(name)] === '' ? undefined : +f[at(name)];
    return { ts: Date.parse(f[at('time')]), city: f[at('city')], client: 'row-' + i, lines: head.slice(first).filter((id, k) => f[first + k] === '1'), mode: f[at('mode')] || null, area: f[at('area')] || null, world,
      stats: { added: num('added'), cost: num('cost'), costPerRider: num('costPerRider'), grade: f[at('grade')] || undefined, missions: num('missions') } }; });
  file = path.join(ROOT, 'submissions', `plans-live-${cityId}.jsonl`); fs.mkdirSync(path.dirname(file), { recursive: true });
} else {
  file = path.resolve(args[0] || path.join(ROOT, 'submissions', 'plans.jsonl'));
  if (!fs.existsSync(file)) { console.log('No plans yet. The file does not exist: ' + file); process.exit(0); }
  rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
}
rows = rows.filter(r => (r.city || 'bengaluru') === cityId);
const plans = latest(rows, cityId), sum = summarise(rows, cityId), n = sum.n;
if (!n) { console.log('No plans yet.'); process.exit(0); }
const pc = v => (v * 100).toFixed(0).padStart(3) + '%', name = L => L.name.replace(/ \(.*/, ''), share = id => (sum.lines[id] || 0) / n;
const ORIGIN = { official: 'official plan', gov: 'government idea', citizen: 'citizen ask' }, days = rows.map(r => r.ts).sort((a, b) => a - b);
console.log(`\n${city.brand?.title || city.name} plan box${live ? ' (public site)' : ''}: ${n} plans (latest plan of each browser), from ${rows.length} ${live ? 'rows' : 'submissions'}, ${new Date(days[0]).toISOString().slice(0, 10)} to ${new Date(days[days.length - 1]).toISOString().slice(0, 10)}`);
console.log(`A plan has ${sum.avgLines} lines on average.\n`);
console.log('Share of plans that include each line');
for (const L of [...CAND].sort((a, b) => share(b.id) - share(a.id))) console.log(`  ${pc(share(L.id))}  ${name(L).padEnd(40)} ${ORIGIN[L.origin] || L.origin}`);
console.log('\nAverage share by who stands behind the line');
for (const [k, t] of Object.entries(ORIGIN)) { const ls = CAND.filter(l => l.origin === k); console.log(`  ${pc(ls.reduce((s, l) => s + share(l.id), 0) / ls.length)}  ${t} (${ls.length} lines)`); }
const want = CAND.filter(l => l.origin !== 'official' && share(l.id) >= 0.5), cold = CAND.filter(l => l.origin === 'official' && share(l.id) < 0.3);
console.log('\nPeople against the official plan');
console.log('  In half of the plans or more, but not in the official plan: ' + (want.length ? want.map(l => `${name(l)} (${pc(share(l.id)).trim()})`).join(', ') : 'none'));
console.log('  In the official plan, but in fewer than 3 plans of 10: ' + (cold.length ? cold.map(l => `${name(l)} (${pc(share(l.id)).trim()})`).join(', ') : 'none'));
const official = new Set(CAND.filter(l => l.origin === 'official').map(l => l.id)), same = plans.filter(p => p.lines.every(id => official.has(id))).length;
console.log(`  Plans made only of official lines: ${same} of ${n} (${pc(same / n).trim()})`);
for (const [key, title] of [['mode', 'How they travel'], ['area', 'Where they live']]) {
  const groups = Object.entries(sum[key]).sort((a, b) => b[1] - a[1]); if (!groups.length) continue;
  console.log(`\n${title} (answered by ${groups.reduce((s, g) => s + g[1], 0)} of ${n})`);
  for (const [g, c] of groups) { const ps = plans.filter(p => p[key] === g), top = CAND.map(l => [l, ps.filter(p => p.lines.includes(l.id)).length / c]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    console.log(`  ${String(c).padStart(4)}  ${g.padEnd(14)} ${c >= 10 ? 'top picks: ' + top.map(([l, v]) => `${name(l)} ${pc(v).trim()}`).join(', ') : '(too few plans for a split)'}`); }
}
const out = path.join(path.dirname(file), live ? `plans-live-${cityId}.csv` : 'plans.csv'); fs.writeFileSync(out, toCsv(rows, CAND.map(l => l.id), cityId));
console.log(`\nWrote ${out} (${n} rows; a 1 marks a line in the plan).\n`);
