// Publish dist/ to Cloudflare in two steps, so no visitor gets a page whose files are not there yet.
// Run by scripts/deploy.sh after the build. Needs Wrangler and the Cloudflare variables of deploy.sh.
//
// Why: Cloudflare can take a minute to make new files reachable everywhere. If the new page goes out at the same time,
// a visitor in that minute gets a page that points at files that answer "not found", and sees nothing.
//
//  1. Upload the new build folder (dist/a/<new>/) while the live page stays the old one (its build folder is uploaded again).
//  2. Wait until the site answers every file of the new folder.
//  3. Upload the new page. The old build folder stays, so a page that a visitor opened before step 3 keeps working.
// Build folders that were live are kept in .deploy-cache/a/ (scripts/build-site.mjs saves them). The last 3 are kept.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DIST = path.join(ROOT, 'dist'), CACHE = path.join(ROOT, '.deploy-cache', 'a');
const site = ((fs.readFileSync(path.join(ROOT, 'server', 'wrangler.toml'), 'utf8').match(/^SITE_ORIGIN\s*=\s*"([^",]+)/m) || [])[1] || '').replace(/\/+$/, '');
const extra = process.argv.slice(2), sleep = ms => new Promise(r => setTimeout(r, ms));
const buildOf = html => (html.match(/\ba\/([0-9a-f]{12})\//) || [])[1] || null;
const deploy = step => { console.log(`\n== ${step}`); const r = spawnSync('wrangler', ['deploy', '--config', 'server/wrangler.toml', ...extra], { cwd: ROOT, stdio: 'inherit' }); if (r.status !== 0) { console.error(`wrangler deploy failed (${step})`); process.exit(r.status || 1); } };
const filesOf = dir => fs.readdirSync(dir, { recursive: true }).filter(f => fs.statSync(path.join(dir, f)).isFile()).map(f => f.split(path.sep).join('/'));
async function answers(url) { try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); return r.status; } catch (e) { return 0; } }

const newHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8'), NEW = buildOf(newHtml);
if (!NEW) { console.error('dist/index.html names no build folder: run scripts/build-site.mjs first'); process.exit(1); }
let liveHtml = null, LIVE = null;
if (site) { try { const r = await fetch(`${site}/?v=${Date.now()}`, { cache: 'no-store' }); if (r.ok) { liveHtml = await r.text(); LIVE = buildOf(liveHtml); } } catch (e) { /* site not reachable: one step */ } }
console.log(`build ${NEW}; live ${LIVE || 'unknown'}`);

const liveDir = LIVE && path.join(CACHE, LIVE);
if (LIVE && LIVE !== NEW && fs.existsSync(liveDir)) {
  // step 1: the new files go up, the old page stays
  fs.cpSync(liveDir, path.join(DIST, 'a', LIVE), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'index.html'), liveHtml);
  deploy(`step 1 of 2: upload build ${NEW}, keep the live page (${LIVE})`);
  // step 2: wait until every new file answers
  const want = filesOf(path.join(DIST, 'a', NEW)).map(f => `${site}/a/${NEW}/${f}`), t0 = Date.now();
  let missing = want;
  while (missing.length && Date.now() - t0 < 240000) {
    const codes = await Promise.all(missing.map(answers)); missing = missing.filter((u, i) => codes[i] !== 200);
    console.log(`  ${want.length - missing.length} of ${want.length} new files answer${missing.length ? '; waiting' : ''}`);
    if (missing.length) await sleep(5000);
  }
  if (missing.length) { console.error(`  ${missing.length} files still do not answer after 4 minutes, for example ${missing[0]}. The live page was not changed.`); process.exit(1); }
  await sleep(15000);   // a margin for Cloudflare servers in other places
  fs.writeFileSync(path.join(DIST, 'index.html'), newHtml);
  deploy(`step 2 of 2: the new page (${NEW}); build ${LIVE} stays for pages already open`);
} else {
  if (LIVE && LIVE !== NEW) console.log(`  the live build folder ${LIVE} is not in .deploy-cache/: one step only`);
  deploy(LIVE === NEW ? 'the same build: upload again' : 'upload');
}

// check: the page and its files answer
const files = ['src/app.js', 'src/core.js', `cities/bengaluru/city.json`].map(f => `${site}/a/${NEW}/${f}`);
for (let i = 0; i < 12; i++) {
  const html = await (await fetch(`${site}/?v=${Date.now()}`, { cache: 'no-store' })).text(), codes = await Promise.all(files.map(answers)), boot = await answers(`${site}/boot.js`);
  if (buildOf(html) === NEW && codes.every(c => c === 200) && boot === 200) { console.log(`\nlive: ${site}/ is build ${NEW}; its files answer`); break; }
  if (i === 11) { console.error(`\nthe live page is not build ${NEW} yet, or a file does not answer (${codes.join(', ')}, boot.js ${boot})`); process.exit(1); }
  await sleep(5000);
}
// keep this build for the next publish, and only the last 3
fs.mkdirSync(CACHE, { recursive: true });
if (!fs.existsSync(path.join(CACHE, NEW))) fs.cpSync(path.join(DIST, 'a', NEW), path.join(CACHE, NEW), { recursive: true });
const kept = fs.readdirSync(CACHE).map(b => [b, fs.statSync(path.join(CACHE, b)).mtimeMs]).sort((a, b) => b[1] - a[1]);
for (const [b] of kept.slice(3)) fs.rmSync(path.join(CACHE, b), { recursive: true, force: true });
