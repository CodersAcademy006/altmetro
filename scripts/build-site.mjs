// Build the public site into dist/.   Run:  node scripts/build-site.mjs
// Only the files of the site go in: index.html, style.css, favicon.svg, src/, vendor/ and the public city packs.
// (Not the scripts, the research notes, the stored plans, or made-up test cities.)
// All files but index.html go into a folder named after their content (dist/a/<id>/). A browser can then keep them for a year,
// and a new build gets new addresses, so nobody runs a mix of old and new files.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CSP } from './serve.mjs';
import { buildAgent } from './build-agent.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DIST = path.join(ROOT, 'dist');
const read = f => fs.readFileSync(path.join(ROOT, f)), list = dir => fs.readdirSync(path.join(ROOT, dir)).filter(f => !f.startsWith('.')).sort();
const DEFAULT_CITY = 'bengaluru', SOCIAL = fs.existsSync(path.join(ROOT, 'social.jpg'));
// the address of the public site, for the page's own links: the first address in server/wrangler.toml
const site = ((fs.readFileSync(path.join(ROOT, 'server', 'wrangler.toml'), 'utf8').match(/^SITE_ORIGIN\s*=\s*"([^",]+)/m) || [])[1] || '').replace(/\/+$/, '');

// ---- what goes in
const files = new Map();   // path inside the versioned folder -> content
files.set('style.css', read('style.css')); files.set('favicon.svg', read('favicon.svg'));
for (const f of list('src')) if (f.endsWith('.js') && !f.startsWith('zz-')) files.set('src/' + f, read('src/' + f));   // zz-*.js are test helpers
for (const f of list('vendor')) files.set('vendor/' + f, read('vendor/' + f));
const cities = [];
for (const id of list('cities')) {
  let city; try { city = JSON.parse(read(`cities/${id}/city.json`)); } catch (e) { continue; }
  if (city.test) continue;   // a made-up test city
  cities.push(id);
  for (const f of ['city.json', 'data.json', 'calibration.json', 'roadworks.json', 'nature.json', 'hourly.json', 'stations.json', 'skim.bin']) { const p = `cities/${id}/${f}`; if (fs.existsSync(path.join(ROOT, p))) files.set(p, f.endsWith('.json') ? Buffer.from(JSON.stringify(JSON.parse(read(p)))) : read(p)); }
  files.set(`cities/${id}/skim.bin.gz`, zlib.gzipSync(read(`cities/${id}/skim.bin`), { level: 9 }));
}
if (!cities.includes(DEFAULT_CITY)) throw new Error(`The default city pack is missing: cities/${DEFAULT_CITY}`);

// ---- a name for this build, from the content
const hash = crypto.createHash('sha256'); for (const [p, buf] of [...files].sort((a, b) => (a[0] < b[0] ? -1 : 1))) { hash.update(p + '\0'); hash.update(buf); hash.update('\0'); }
const id = hash.digest('hex').slice(0, 12), A = `a/${id}/`;

// ---- index.html: point at the versioned files, and tell the browser early what it will need
let html = read('index.html').toString();
const swap = (from, to) => { if (!html.includes(from)) throw new Error('index.html changed: cannot find ' + from); html = html.replace(from, to); };
swap('href="favicon.svg"', `href="${A}favicon.svg"`); swap('href="vendor/maplibre-gl.css"', `href="${A}vendor/maplibre-gl.css"`); swap('href="style.css"', `href="${A}style.css"`);
swap('src="vendor/maplibre-gl.js"', `src="${A}vendor/maplibre-gl.js"`); swap('src="src/app.js"', `src="${A}src/app.js"`);
swap('<html lang="en">', '<html lang="en" data-gz="1">');
const mods = [...files.keys()].filter(p => p.startsWith('src/') && p !== 'src/sim-worker.js'), pack = f => `${A}cities/${DEFAULT_CITY}/${f}`;
const hints = [...mods.map(p => `<link rel="modulepreload" href="${A}${p}">`),
  ...['city.json', 'data.json', 'calibration.json'].map(f => `<link rel="preload" as="fetch" crossorigin href="${pack(f)}">`),
  ...(site ? [`<link rel="canonical" href="${site}/">`, `<meta property="og:url" content="${site}/">`] : []),
  ...(site && SOCIAL ? (() => {   // ?v= changes when the picture changes: chat apps keep a picture per address, so a new picture needs a new address
    const img = `${site}/social.jpg?v=${crypto.createHash('sha256').update(read('social.jpg')).digest('hex').slice(0, 8)}`, alt = 'MetroLuru: build Bengaluru\'s next metro. A map of the metro and rail lines, and the address altmetro.com.';
    return [`<meta property="og:image" content="${img}">`, '<meta property="og:image:type" content="image/jpeg">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
      `<meta property="og:image:alt" content="${alt}">`, `<meta name="twitter:image" content="${img}">`, `<meta name="twitter:image:alt" content="${alt}">`, '<meta property="og:site_name" content="MetroLuru (altmetro.com)">'];
  })() : [])];
swap('</head>', hints.join('\n') + '\n</head>');

// ---- write
// keep the build folders of earlier builds (dist/a/<id>/) in .deploy-cache/: scripts/publish.mjs uploads the live one again,
// so pages that are open keep working while a new build goes out
const CACHE = path.join(ROOT, '.deploy-cache', 'a');
if (fs.existsSync(path.join(DIST, 'a'))) for (const b of fs.readdirSync(path.join(DIST, 'a'))) { const to = path.join(CACHE, b); if (!fs.existsSync(to)) fs.cpSync(path.join(DIST, 'a', b), to, { recursive: true }); }
fs.rmSync(DIST, { recursive: true, force: true });
const put = (p, buf) => { const f = path.join(DIST, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); };
for (const [p, buf] of files) put(A + p, buf);
put('index.html', html); put('favicon.svg', files.get('favicon.svg'));
put('boot.js', read('boot.js'));   // the page's first script, at a fixed address: it loads even while a new build reaches the servers (it is not in a build folder)
const agent = site ? buildAgent({ ROOT, put, site, cityId: DEFAULT_CITY }) : null;   // llms.txt, robots.txt, OKF bundle, AI catalog, MCP card, agent skill, OpenAPI
if (!agent) put('robots.txt', 'User-agent: *\nAllow: /\n');
if (SOCIAL) put('social.jpg', read('social.jpg'));   // the picture that chat apps show with a link to the site
// headers for the site files (Cloudflare reads this file; it is not served)
put('_headers', `/*
  Content-Security-Policy: ${CSP}; frame-ancestors 'self'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: geolocation=(), camera=(), microphone=(), payment=(), usb=()
  Strict-Transport-Security: max-age=15552000

/a/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable

/
  Link: </llms.txt>; rel="describedby"; type="text/markdown"; title="Site index for LLMs"
  Link: </.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"
  Link: </.well-known/mcp/server-card.json>; rel="mcp"; type="application/json"; title="MCP server card"
  Link: </.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/json"
  Link: </okf/index.md>; rel="alternate"; type="text/markdown"; title="OKF bundle"

/*.md
  ! Content-Type
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/llms.txt
  ! Content-Type
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/llms-full.txt
  ! Content-Type
  Content-Type: text/markdown; charset=utf-8
  Access-Control-Allow-Origin: *

/.well-known/api-catalog
  ! Content-Type
  Content-Type: application/linkset+json

/.well-known/*
  ! Access-Control-Allow-Origin
  Access-Control-Allow-Origin: *

/agent/*
  Access-Control-Allow-Origin: *

/openapi.json
  Access-Control-Allow-Origin: *

/okf.tar.gz
  ! Content-Type
  Content-Type: application/gzip
  Access-Control-Allow-Origin: *
`);
const size = [...files.values()].reduce((s, b) => s + b.length, 0);
console.log(`built dist/ (${id}): ${files.size} files${agent ? `, agent files (${agent.lines} lines, ${agent.stations} stations, ${agent.files} OKF concepts)` : ''}, ${(size / 1048576).toFixed(1)} MB, cities: ${cities.join(', ')}${site ? ', site ' + site : ''}`);
