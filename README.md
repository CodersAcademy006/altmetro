# MetroLuru: Namma Metro and suburban rail simulator

**Live: https://altmetro.com** · Built by [Sandeep Kelvadi](https://sandeepkelvadi.com)

An interactive map of Bengaluru's metro. It shows real ridership for every open station.
You switch future metro and suburban rail lines on and off, set the world they are tested in (year, fares, trains, roads),
and see what happens to ridership, road traffic, air and cost. You can send your plan, and see what other people chose.

![MetroLuru with the official plan switched on](social.jpg)

The simulator is a transport model that runs in the browser. The model holds no facts of one city: Bengaluru is a "city pack" of data files.
Another city needs its own pack, not new code. See [docs/CITY-PACK.md](docs/CITY-PACK.md).

Not an official BMRCL or K-RIDE product. Numbers for new lines are rough sizes, not forecasts. Read "Limits" below before you quote one.

## Run

You need Node.js 22.5 or later. There is nothing to install.

```sh
git clone https://github.com/sandeepkelvadi/altmetro.git
cd altmetro
node scripts/serve.mjs          # the site with the plan box
# open http://127.0.0.1:8791/            (the made-up test city: http://127.0.0.1:8791/?city=demo)
```

`python3 -m http.server 8791` also shows the site, but then "Send my plan" is closed. The site needs the internet for the base map tiles only.

## What you can do

- **Lines**: 32 future lines in 6 groups. Metro: under construction, approved, citizen demand, outward to towns. Suburban rail: the 4 K-RIDE lines with the airport link, and 7 runs onward to the towns. Each card shows what the line adds on its own, and a Strong / Fair / Weak tag.
- **World**: the city the lines are tested in. Year (2026 to 2051, with a low, central or high growth path), work from home, homes and jobs near stations, metro fares, metro trains per hour, suburban trains per hour, cheaper suburban fares, last mile, cost of driving, parking charge, new road space, power grid, first years or long run.
- **Moving models**: small trains (one for each train in service, with stops at stations), scooters, cars, autos and buses on the main roads, people who walk to stations, and buildings for people and jobs. All of them follow the model: more trains per hour gives more train models, a slower road shows a denser jam, a later year adds buildings.
- **Run the years**: opens your lines one by one with a year counter.
- **Click** a station (real counts, hour chart, where riders go), a line (facts, debate, sources) or a road (traffic count and its source).
- **Layers**: riders, road traffic, trains, people, jobs, crowding, 3D tilt.
- **Missions**: 10 goals that each need a different network or world.
- **Send my plan / What people chose**: the plan box. See `server/README.md`.
- **Share**: the page address always holds the plan (`#p=irr.oar&w=year:2041`). A copied link opens the same plan.
- **Data and model**: what is real, what is estimated, how well the model fits, limits, settings and references.
- **Road works**: 15 flyovers and underpasses being built or stalled, and 5 past ones, on the map (key `8`). A click shows the facts and the modelled delay before, during works, at opening and 5 years on. The World year moves them through their phases. Research: `research/flyovers/`.
- **Metro building works**: lines being built (Blue Line 2A and 2B) take road lanes today; put one in your plan and its roads get their lanes back. A future line's panel shows what its building years cost in road delay. Research: `research/metro-works.md`.
- **Buses**: fitted to BMTC's real count (about 37 lakh trips a day from 44 lakh boardings). World levers: BMTC fleet, bus lanes, bus fares. Research: `research/bmtc.md`.
- **First visit**: a 9-step guided tour (once per browser). "Take the tour" in the `?` shortcuts list starts it again.
- **Hide panels**: each panel folds away (‹ › buttons), the numbers at the top fold away (▴), and "Hide panels" shows the map only. The choice is kept in the browser.
- **Keyboard**: `?` lists the shortcuts. `H` map only, `T` numbers, `[` `]` side panels, `L` `W` `C` `S` `M` panes, `1` to `7` layers, `P` run the years, `R` whole city, `D` data and model.
- **Phone**: one sheet at the bottom with five panes (Lines, World, City, Selected, Missions). Tap the open pane's button to fold the sheet away.

## The model (src/model.js)

A small four-step transport model, run in the browser (about 0.3 s for a scenario):

1. **Trips**: people x 0.91 motorised trips a day (mobility plan). 486 zones, about 2.7 km in the city. Villages make fewer trips; the rate rises with density.
2. **Where to**: doubly-constrained gravity model on the combined cost of all modes (logsum).
3. **Mode**: logit choice between rail, bus and private vehicle on door-to-door generalised time. Rail includes access, wait, transfers, fare and a long-ride penalty. Road times are shortest paths on the OpenStreetMap main-road network at peak speed.
4. **Routes**: rail riders take the quickest path over metro and suburban lines. Private trips are counted on 28 road corridors; fewer vehicles raise speed (BPR), with one feedback step.
5. **Crowding**: riding time counts more as a train fills up (1.5 times at full load), so riders and train loads are solved together (up to 4 rounds).

**Suburban rail** is in the same network with its own values from the 2019 project report: 33 km/h with stops, a train every 15 to 30 minutes (all-day average of the opening-year plan), 2,256 people a train. Fares: metro fares, because the 2020 sanction says suburban fares will be "comparable to the metro"; the cheaper fare table of the report is a switch in the World tab. A change between metro and suburban rail costs more time and a second fare.

**The city by year**: people in 2026 come from Census 2011 by ward, moved forward with voter-list growth by assembly constituency (2013 to 2023), and scaled to 1.22 crore for the city. Later years follow three published growth paths. New people go where the city grew since 2011, until a cell is full (share-of-growth method). Half of the new jobs follow the new people.

Each open station has a fitted constant so the model matches its real count. New stations borrow from neighbours.
`scripts/calibrate.mjs` fits the model and writes `cities/bengaluru/calibration.json`, including a table of checks:

| Check | Model | Real | Fitted? |
|---|---|---|---|
| Journeys a day, Sep 2025 | 7.25 lakh | 7.23 lakh | yes |
| Average metro trip | 12.2 km | 12.8 km | yes |
| Fare hike 2025 (+46%) | -9.3% | -9.8% | yes |
| Station-to-station pattern (R2) | 0.67 | | no |
| New riders who came from buses | 42% | 38% (CSTEP) | no |
| Hosur Road after Yellow Line | vehicles -3.7%, delay -14% | about -10% (police) | no |
| Yellow Line, 19 to 11 min gaps | +38% | +53% incl. growth | no |
| Suburban rail, 4 lines, opening plan | 2.32 lakh boardings | 12.6 lakh forecast (2019 report) | no |
| Suburban rail, a train every 40 to 75 min | 832 riders per km | 500 to 670 (Hyderabad MMTS) | no |
| Suburban rail, a train every 7 to 15 min | 2,145 riders per km | 2,300 to 4,900 (Chennai) | no |

Tests: `node scripts/test.mjs` (284 logic checks: accounting, every line alone, every world lever, the city by year, suburban rail, extreme worlds, the clock, the cost to nature, new lines change no older result),
`node scripts/test.mjs demo` (the same checks on the made-up city) and `node scripts/test-plans.mjs` (81 checks of the plan box and both servers).

## Files

| Path | What |
|---|---|
| `index.html`, `style.css` | Page and styles |
| `src/model.js` | The simulation engine. No city facts. Default settings are in `DEFAULTS` at the top |
| `src/city.js`, `src/pack-check.js` | Load a city pack and check it (data only, links and colours made safe) |
| `src/core.js` | The loaded city, the model and the state of the page |
| `src/app.js` | Map (MapLibre GL), cards, top numbers, scene for the moving models |
| `src/marginal.js`, `src/sim-worker.js` | "Each line on its own" for the cards, worked out in a background worker |
| `src/fx.js`, `src/sprites.js` | The moving models: timetable, drawing layer, the small drawings |
| `src/panels.js` | Panels, missions, World controls, data page |
| `src/submit.js`, `src/plan-rules.js` | The plan box in the page; rules shared with the servers |
| `src/dom.js` | Safe templating (all outside text is escaped) |
| `cities/bengaluru/` | The Bengaluru city pack: `city.json` (written by hand), `data.json`, `skim.bin`, `calibration.json` (generated) |
| `cities/demo/` | A small made-up city, made by `scripts/make-demo-city.mjs`. A template, and a test that the engine holds no city facts |
| `vendor/` | MapLibre GL 5.24.1 (BSD 3-Clause, see `vendor/LICENSE-maplibre-gl.txt`) |
| `scripts/` | Data pipeline (Python), `calibrate.mjs`, tests, `check-city.mjs`, local server (`serve.mjs`), public build (`build-site.mjs`, `deploy.sh`), owner's report (`plans.mjs`) |
| `server/` | The public site and plan box on Cloudflare: Worker, database layout, guide (`server/README.md`) |
| `docs/CITY-PACK.md` | How to add another city |
| `research/` | Research notes with sources, pipeline inputs, `calibration.log` |

## Other cities

A city is a folder in `cities/` with four files. `node scripts/check-city.mjs <city>` checks a pack, `node scripts/calibrate.mjs <city>` fits it,
`node scripts/test.mjs <city>` tests it, and `?city=<city>` shows it. The guide is [docs/CITY-PACK.md](docs/CITY-PACK.md).

## For AI agents

The public build makes these from the city pack (`scripts/build-agent.mjs`). Nothing is written by hand.

| Address | What |
|---|---|
| `/mcp` | MCP server (Streamable HTTP, no login, read-only): `get_overview`, `list_lines`, `get_line`, `get_station`, `list_plans`, `get_people_choice`, `make_plan_link`, `search`. Code: `server/mcp.js` |
| WebMCP in the page | `list_lines`, `simulate_plan` (runs the model in the browser), `show_plan`, `get_current_plan`. Code: `src/webmcp.js` |
| `/llms.txt`, `/llms-full.txt` | What the site is and where everything is, in Markdown |
| `/agent/bengaluru.json` | Lines, counted stations, ready-made plans with model results |
| `/okf/index.md`, `/okf.tar.gz` | Open Knowledge Format bundle: lines, stations, places, road works, plans, method, research notes |
| `/okf/places/<name>.md` | One page per area with a station (`server/places.js`): lines, stations with walking grades, flyovers with delays, lakes and dated news near it. MCP: `get_place`. Start here for a question about one area |
| `/.well-known/ai-catalog.json` | Agentic Resource Discovery catalog |
| `/.well-known/mcp/server-card.json`, `/.well-known/agent-skills/`, `/.well-known/api-catalog`, `/openapi.json` | Discovery files |

Agents cannot send plans to the public count. Server-side simulation is not offered: one model run takes about 150 ms, more than the free Cloudflare plan allows.

## Publish

`sh scripts/deploy.sh` builds the public site and uploads it to Cloudflare (one Worker: site files and plan box). See [server/README.md](server/README.md).

## Rebuild

```sh
cd scripts
./overpass.sh ../research/q2.overpass ../research/routes.json    # OpenStreetMap metro routes
./overpass.sh ../research/q3.overpass ../research/ways.json      # tracks and stations
for q in roads landuse office shop edu health industry terminals rail districts; do ./overpass.sh ../research/osm/$q.overpass ../research/osm/$q.json; sleep 5; done
python3 build_osm_lines.py      # ordered metro lines from OpenStreetMap
python3 build_suburban.py       # suburban rail routes along the railway tracks -> research/suburban_lines.json
python3 -I agg_ridership.py     # real ridership from the RTI files in research/bmrcl/
python3 build_pop.py            # people in 2026, growth shares, growth paths (needs research/popgrid_hrsl.json, ac_electors.csv, osm/districts.json)
python3 build_data.py           # lines, corridors, ridership -> cities/bengaluru/data.json
python3 build_zones.py          # jobs surface, zones, road skim -> research/zones.json, cities/bengaluru/skim.bin
python3 build_data.py           # again, to add the zones to the data file
python3 build_nature.py query && ./overpass.sh ../research/osm/water.overpass ../research/osm/water.json   # lakes, wetlands, drains near the lines
python3 build_nature.py         # cost to nature: trees and lakes per line -> cities/bengaluru/nature.json (check: python3 build_nature.py check)
python3 -I build_hourly.py      # real loads by hour on Purple and Green (needs research/bmrcl/stationpair-hourly.csv.zip) -> cities/bengaluru/hourly.json
python3 -I build_walk.py query && ./overpass.sh ../research/osm/walk.overpass ../research/osm/walk.json && ./overpass.sh ../research/osm/walkpoi.overpass ../research/osm/walkpoi.json   # streets, crossings, parking near stations
python3 -I build_walk.py        # walking measures around each station -> research/station_walk.json
python3 -I build_stations.py    # walking grade, feeder buses, parking, people beyond a walk -> cities/bengaluru/stations.json
cd .. && node scripts/build_access.mjs   # ways to reach the Blue Line 2A ORR stations (skywalk, links, shuttles) -> city.json access
node scripts/calibrate.mjs && node scripts/test.mjs && node scripts/test-plans.mjs
```

Run the Overpass downloads one at a time. Two at once overwrite each other's files.
To add or change a future line, edit the `add(...)` calls in `scripts/build_data.py` (and `build_suburban.py` for a railway route), then run the last steps from `build_data.py` on, including `build_nature.py`. Official tree counts and lake reports live in `scripts/build_nature.py` (sources: `research/nature.md`). Add a new line at the end of the list (after the suburban lines): a station it shares with an older line then stays where the older line put it, so today's city, the fit and every older line keep their numbers (`node scripts/test.mjs` checks this). Then run `node scripts/build-roadworks.mjs`, `node scripts/known-lines.mjs` and the tests.
**New features and the screen.** Before adding anything to the screen, follow `docs/UX-RULES.md`: what it replaces or folds into, how it shows on a phone, and the screen check at 5 sizes in light and dark mode before publishing.
**Links to sandeepkelvadi.com.** Every link people or agents can follow carries UTM tags: `utm_source=altmetro&utm_campaign=altmetro`, `utm_medium=referral` (on the page) or `ai-agent` (llms.txt, OKF, Skill, MCP), and `utm_content` for the place (header, map-credit, data-tab, llms, okf, skill, mcp). Identity links stay plain: the head `rel="author"` link, the JSON-LD `@id` and `url`, the AI catalog vendor and the OpenAPI contact.
**New features and AI agents.** Every map layer, tab, top button and panel section must be described in `src/features.js` (where it is, what it shows, how to use it, how an agent gets the same facts). The agent files (llms.txt, the OKF bundle with its guide, the city JSON, the MCP tools and the Agent Skill) are made from it and from the city pack on every build. `node scripts/test-agent.mjs` checks it, and `scripts/deploy.sh` will not publish until it passes. If a feature brings new data, add it to `agentData` in `scripts/build-agent.mjs` and, if agents should ask for it, a tool in `server/mcp.js` and `MCP_TOOLS`.

After any change to `src/model.js`, run `node scripts/calibrate.mjs` and `node scripts/test.mjs`.
The large raw downloads are not in the repository (OpenStreetMap extracts in `research/osm/`, `routes.json`, `ways.json`, and the BMRCL files in `research/bmrcl/`, see `research/bmrcl/DATA.md`). The first lines above fetch the OpenStreetMap files again.

## Data

- **Ridership**: BMRCL hourly station and station-pair data from an RTI, published by Vonter (ODbL). Sep 2025 and 11 to 18 Aug 2025.
- **Lines, stations, railway tracks, roads, land use, district borders**: OpenStreetMap (ODbL) through the Overpass API. Road-following shapes from OSRM.
- **Future line facts**: `research/future-lines.md` and `research/suburban-rail.md`, every fact with a source link.
- **People**: `research/population.md`. Census 2011 wards; voters by assembly constituency 2013 and 2023 (Election Commission, `research/ac_electors.csv`); Meta/CIESIN settlement grid, fitted district by district.
- **Traffic and air**: `research/traffic-pollution.md`. Road counts are mostly from 2015-16.
- **Model settings**: `research/model-parameters.md`.
- **Jobs**: built from OpenStreetMap features, weights fitted to real morning exits (R2 0.71), blended 35% with a hand list of known work areas. Jobs per resident by region from the mobility plan.

## Licences

- **Code** (everything in `src/`, `scripts/`, `server/`, the page and the styles): MIT License, see [LICENSE](LICENSE). You may use the engine for your own city.
- **The data is not under the MIT License.** Each data set keeps its own licence:
  - **Data from OpenStreetMap** (lines, stations, roads, land use) and the **BMRCL ridership data** (published by Vonter): Open Database License (ODbL). The built files in `cities/bengaluru/` hold data from both, so they are under the ODbL too. © OpenStreetMap contributors.
  - **Settlement grid**: Meta and CIESIN High Resolution Settlement Layer, CC BY 4.0.
  - **Ward shapes**: DataMeet. **Ward population 2011**: Census of India (table from Wikipedia, CC BY-SA).
- **MapLibre GL JS**: BSD 3-Clause.
- Every source with its link is in the site under "Data and model", and in the notes in `research/`.

## Limits (read before you quote a number)

- Open stations match real counts. New lines come from the model. Treat them as big, medium or small.
- Station constants differ a lot, which shows how much the land-use data misses.
- Suburban rail has no real counts to fit. Its result depends most on the gap between trains.
- Commuter trains that Indian Railways runs today (about 2 lakh riders a day) are not in the model.
- The city's population is an estimate (1.13 to 1.44 crore are published for 2025). The next census is in 2027.
- Growth after 2026 follows the trend since 2011. Planned new towns are not added.
- Model road traffic is about a third of the counts on inner roads (no goods vehicles, taxis or through traffic). The site applies percentage changes to the real counts.
- One fitted term (extra weight on today's traffic delay) is larger than studies suggest. It is needed to match real metro trip lengths.
- The model reacts less to train frequency than studies suggest (about 0.2 against 0.5).
- The model shows the settled level. New lines take two to three years to get there.
- A full train puts riders off, but does not turn them away. A line above 100% has full trains for more than one hour in each peak.
- Stations of most outward metro lines are indicative. No official list is published.
- People who send plans are not a fair sample of the city.
- Not an official BMRCL or K-RIDE product.
