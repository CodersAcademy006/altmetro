# The public site and the plan box (Cloudflare)

One Cloudflare Worker holds both parts:

- **The site files** (`dist/`, made by `scripts/build-site.mjs`). A request for a file does not run any code.
- **The plan box** (`worker.js`, addresses that start with `/api/`), with a D1 database.

The rules of the plan box are in `src/plan-rules.js`. The local server (`scripts/serve.mjs`) uses the same rules.

## What the plan box stores

| Table | Content |
|---|---|
| `latest` | One row for each browser in each city: its latest plan (lines, World settings, the model's numbers, two optional answers). The browser is known by a random code that it made itself |
| `tally` | The public count: how many plans hold each line |
| `hits` | For the daily limits: how many plans came today from one browser code and from one network address. The address is stored as a scrambled code (SHA-256 with a secret key and the date), never as the address |

Not stored: names, emails, locations, network addresses. Rows of `hits` from earlier days are deleted on the first request of each day.
Cloudflare keeps database backups for up to 30 days ("Time Travel").

What the public can read: the counts (`GET /api/plans/summary?city=bengaluru`). No single plan.

## Limits against flooding

- 20 plans a day for one browser code, 60 a day for one network address (one IPv6 home network counts as one address).
- A plan must name a known city and known lines (`server/known-lines.js`, made by `scripts/known-lines.mjs`).
- A plan must come from a page of the site (`SITE_ORIGIN`) and as JSON.
- Optional: a Cloudflare Turnstile check. Set the secret `TURNSTILE_SECRET`; each plan must then carry a `token`. The page does not send a token yet, so do not set this secret before the page part is built.

Someone with many network addresses can still send many plans. Read the count as the voice of the players, not as a vote.

## Set up (one time)

You need a Cloudflare account, the domain in that account, and Wrangler.
The API token needs: Account > Workers Scripts > Edit, Account > D1 > Edit, and Zone > DNS > Edit for the domain.

```sh
export CLOUDFLARE_API_TOKEN=...      # or let your secret store put it in the environment
export CLOUDFLARE_ACCOUNT_ID=...
wrangler d1 create altmetro-plans --location apac          # put the id it prints into server/wrangler.toml
wrangler d1 execute altmetro-plans --remote --file server/schema.sql --config server/wrangler.toml
sh scripts/deploy.sh                                       # tests, build, upload in two steps (below)
openssl rand -hex 32 | wrangler secret put ADDR_SALT --config server/wrangler.toml     # REQUIRED: the plan box is closed without it
openssl rand -hex 24 | wrangler secret put ADMIN_KEY --config server/wrangler.toml     # only needed to download the plans; keep a copy
```

In `server/wrangler.toml`, set your domain in `routes` and in `SITE_ORIGIN`.
If the domain still has other DNS records (for example from a parking page), delete them first. Cloudflare then makes its own records.

**The daily clean-up job** (`[triggers]` in `wrangler.toml`) needs a "workers.dev" name on the account. Cloudflare makes one when you open "Workers & Pages" in the dashboard the first time.

## Publish a change

```sh
sh scripts/deploy.sh
```

**Two-step upload** (`scripts/publish.mjs`, run by `deploy.sh`). Cloudflare can take a minute to make new files reachable everywhere.
So the new build folder (`dist/a/<build>/`) goes up first while the old page stays live; the script waits until every new file
answers, then uploads the new page. The old build folder stays online, so pages that are already open keep working. Build folders
that were live are kept in `.deploy-cache/` (not in git; the last 3). If the live one is missing there (a new computer), the upload
is one step, as before. In the page, `boot.js` (a fixed address, not in a build folder) loads the page again if a file is still missing.

The script runs the plan box tests, writes the list of known lines, builds `dist/` and uploads.
The build puts all files in a folder named after their content (`dist/a/<id>/`). Browsers keep those files for a year. `index.html` is always fresh.
A made-up test city (`"test": true` in its `city.json`) is not built and its plans are refused.

## Read the plans

```sh
ALTMETRO_ADMIN_KEY=... node scripts/plans.mjs --live        # prints what people chose, writes submissions/plans-live-bengaluru.csv
```

Or by hand: `curl -H "Authorization: Bearer <ADMIN_KEY>" "https://altmetro.com/api/plans/export?city=bengaluru"`.
If the count ever looks wrong, rebuild it from the stored plans: `curl -X POST -H "Authorization: Bearer <ADMIN_KEY>" "https://altmetro.com/api/plans/recount?city=bengaluru"`.

## Test on this computer

```sh
node scripts/build-site.mjs
printf 'ADDR_SALT=local-test-salt-not-for-the-public-site\nADMIN_KEY=local-test-key\n' > server/.dev.vars
cd server && wrangler d1 execute altmetro-plans --local --file schema.sql && wrangler dev --port 8792
```

The site is then at `http://127.0.0.1:8792/`. The plan box takes plans only from the addresses in `SITE_ORIGIN`, so a plan from this local page is refused.
To test a plan, send it with the public address as the sender:

```sh
curl -X POST -H 'Content-Type: application/json' -H 'Origin: https://altmetro.com' \
  -d '{"v":1,"city":"bengaluru","client":"test-0001","lines":["pinkug"]}' http://127.0.0.1:8792/api/plans
```

For work on the page itself, use `node scripts/serve.mjs`: it has the same plan box and takes plans from its own page.

## Free plan limits (Cloudflare, 2026)

- Site files: no limit on requests.
- Plan box: 100,000 requests a day. The count is kept for 30 seconds at the edge, so views cost little.
- Database: 100,000 row writes a day. One plan costs 30 to 60 writes, so about 2,000 plans a day. More than that needs the paid plan (about $5 a month).

## Remove everything

```sh
wrangler delete --config server/wrangler.toml          # the Worker, with the site files
wrangler d1 delete altmetro-plans                      # the database with all plans
```

## Live road speeds (TomTom): OFF since 2026-12-01

TomTom's portal terms forbid storing results and serving one result to many users (clause 11.4), and derived databases (11.6.1). See research/tomtom.md. The code stays, switched off: the Worker answers 404 on /api/traffic/* and the hourly job does nothing unless `LIVE_TRAFFIC = "on"`. The site has `LIVE_ROADS = false` in src/app.js. Switch on only with a written licence from TomTom.


- Once an hour (cron `7 * * * *`) the Worker asks the TomTom Traffic API (Flow Segment Data) for the speed at one point of each main road and stores it in D1 (`traffic`). Code: `server/traffic.js`. Points: `server/traffic-points.js` (made by `node scripts/known-lines.mjs`).
- Key: secret `TOMTOM_KEY` (from Infisical `ALT_METRO_TOM_TOM_API_KEY`). Without it there are no calls.
- Cap: at most 19,000 calls a month (free allowance 20,000), counted in `traffic_calls`. No calls from 1 to 5 am city time.
- Site: `GET /api/traffic/now?city=ID` (edge cache 5 min), `GET /api/traffic/profile?city=ID` (average speed share by hour, weekday and weekend; edge cache 1 h).
- Start one round by hand: `curl -X POST -H "Authorization: Bearer $ALTMETRO_ADMIN_KEY" https://altmetro.com/api/traffic/sample`
- New tables: run `wrangler d1 execute altmetro-plans --remote --file server/schema.sql --config server/wrangler.toml` (safe to run again).
