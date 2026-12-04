# City packs: how to add another city

The engine (`src/model.js`) and the screens hold no facts of one city.
All facts are in a **city pack**: one folder in `cities/`. Bengaluru is `cities/bengaluru/`. A small made-up city is `cities/demo/`.

To show a city, add `?city=<id>` to the address: `http://127.0.0.1:8791/?city=demo`.

A pack is **data only**. The site reads it as JSON and never runs it as code. Every text from a pack is escaped on the page.
Links must be `http` or `https`. Colours must be hex (`#rrggbb`). The site checks a pack when it loads it, and refuses a pack with errors.

## The steps

1. Copy `scripts/make-demo-city.mjs`. It writes a full pack from numbers. Use it as the template for your own data pipeline.
   (Bengaluru's pipeline is the Python scripts in `scripts/`; see `README.md`, "Rebuild".)
2. Write the four files below into `cities/<id>/`. The id has small letters, digits and `-` (2 to 32 characters).
3. `node scripts/check-city.mjs <id>` lists errors and warnings, and runs the model one time.
4. `node scripts/calibrate.mjs <id>` fits the model to your real counts and writes `calibration.json`.
5. `node scripts/test.mjs <id>` runs the logic checks.
6. `node scripts/serve.mjs`, then open `http://127.0.0.1:8791/?city=<id>`.
7. For the public site: `node scripts/known-lines.mjs`, then publish (`server/README.md`). A pack with `"test": true` in `city.json` stays out of the public site.

## The four files

| File | What | Who writes it |
|---|---|---|
| `city.json` | Names, texts, money, fares, model settings, groups, presets, missions, the text of "Data and model" | a person |
| `data.json` | Lines, stations, roads, people and jobs grids, zones, real counts | your data pipeline |
| `skim.bin` | Road time, distance and main roads between all pairs of zones | your data pipeline |
| `calibration.json` | Fitted constants and the table of checks | `scripts/calibrate.mjs` |

More files are optional: `roadworks.json` (flyovers and underpasses being built), `nature.json` (the cost to nature of building each line), `hourly.json` (real loads by hour) and `stations.json` (walking, parking and feeder buses at each station). All are described below.

## city.json

Only `format`, `map.center` and the keys of `par` that differ from the defaults are needed. The rest has a default.

| Key | Meaning |
|---|---|
| `format` | `1` |
| `id`, `name` | The id of the pack (same as the folder) and the name of the city |
| `test` | `true` for a made-up city: it is not put on the public site |
| `brand` | `title`, `tagline`, `pageTitle`, `description`, `logo` (4 colours), `railName` ("metro"), `subName` and `subTrain` (the second rail system and one of its trains), `disclaimer`, `attribution` (shown on the map), `shareTags` (up to 5 hashtags added to the text of a shared plan, for example `["#NammaMetro"]`) |
| `map` | `center` [longitude, latitude], `zoom`, `minZoom`, `maxZoom` |
| `view` | Sizes on the map: `stationMax` (boardings of the largest circle), `peopleCellMax`, `jobsCellMax`, `cellLabel` ("540 m") |
| `centre` | [latitude, longitude] of the city centre. Distances "from the centre" use it |
| `units` | `numbers`: `"indian"` (lakh, crore) or `"intl"` (k, million). `currency`: "₹". `costUnit` and `costUnitValue`: the unit of line costs ("cr", 10000000) |
| `baseYear` | The year of "today" |
| `unvalidated` | Optional text. Set it when figures by line, station and hour are not checked against counts: the site then hides line ratings, plan grades, cost per new rider and train advice, and shows this text beside line and station figures |
| `par` | Model settings that differ from `DEFAULTS` in `src/model.js`: trip rate, speeds, train size, costs for each km, value of time (`vot`, money for each hour), `vehicles` (kinds of private vehicle with `share`, `occ`, `co2`, `pm`, `nox`), grid CO₂, and more. Read the comments in `DEFAULTS` |
| `fares` | `metro.slabs`: [[up to km, fare], …, [null, top fare]], `metro.index` (later rises, 1 = none), `metro.label`. `sub`: `stepKm` and `steps` (own fare table of the second system, used when the player switches it on) |
| `calibration` | When and how the counts were taken: `lines` (counted lines), `headway` (train gaps then), `world` (for example `{ "fare": 0.95 }` if fares were lower then), `tripKmRadius`, `privateShare`, `fareHike` (`factor`, `response`, `label`, `real`), `periodLabel`, `tripSource` |
| `groups` | Groups of line cards: [[key, title], …]. A line's `cat` names its group |
| `presets` | Ready-made plans: [[name, [line ids]], …]. `"*"` means all lines |
| `budget` | `options` [[amount, label], …] and `start`. 0 = no limit. Optional `basis`: the name of a preset; the site says the start budget is about the cost of that plan |
| `costRisk` | Optional. `stages`: {key: {`name`, `up`: [likely rise, high rise], `why`}}, for example `up: [0.4, 0.75]` = likely +40%, high +75%. `default`: `likely` or `official` (the basis the site counts at the start). `note`. Without it, the site counts the official cost and shows no switch. Missions and sent plans always count the official cost |
| `money` | Optional. The real accounts of the running network for one year (in the cost unit): `year`, `fare`, `nonFare`, `running`, `interest`, `fx`, `loss`; and for new lines `runPerKm` (running cost a year for each km), `borrow` (share of cost borrowed), `rate`, `years`; texts `fareRise`, `runPerKmNote`, `loanNote`, `source`. Shown in City › Money › Running costs and loans |
| `rating`, `grade` | Money limits for "Strong / Weak" lines and for the plan grade: `strongCost`, `weakCost`, `valueCost` (cost for each new rider) |
| `world` | `parking`: `max` and `step` of the parking charge slider, in the city's money |
| `missions` | See below |
| `shortNames`, `roadShort` | Short names for long station names; pairs to shorten road names |
| `traffic` | `mix`: shares of the vehicle models on the roads (`scooter`, `car`, `auto`, `bus`). `busiest`: vehicles a day of the widest road |
| `day` | Optional. The clock: `tz` (time zone, for example `Asia/Kolkata`), `metro` (24 numbers: share of a weekday's metro riders in each hour, 0 = no trains), `road` (24 numbers: road traffic in each hour, the peak hour = 1), `weekend` (`metro`, `road`: weekend day against a weekday), `notes`. It changes only the map: trains, vehicles and people. Without it there is no clock and the map shows the peak hour |
| `areas` | Words for the answer "Where do you live?" (keys: `central`, `north`, `south`, `east`, `west`, `outside`, `not-here`) |
| `text` | Short texts of the city: notes under World sliders (`year`, `fare`, `subFreq`, `subDprFare`, `path`), `cityFooter`, `forecastNote`, `countNote`, `countWay` (the words after the total that counts each line a rider uses, on the share picture, for example "counted BMRCL's way"), `gridNote`, `gridToday`, `climateNote`, `modes` |
| `about` | The city part of "Data and model": `real` and `estimated` ([[title, text], …]), `limits`, `fitRows`, `settingSources`, `references`, `sources` ([[data, source, link], …]), `footer`, `links` |

| `access` | Optional. Ways to reach the stations on one stretch of a line, as switches in that line's panel. See below |
| `service` | Optional. Train gaps by line: `lines.<id>` with `peak` and `off` (minutes), `peakHours` (list of hours), `first`, `last`, `minGap` (the shortest gap the signals allow), `weak` (true when the figures are uncertain), or `hours` (24 gaps, null = no trains). Also `rules` (`full`, `low`, `target`, `maxGap`: when to ask for more or fewer trains), `trainCost` (one train, in the cost unit), `trainCostNote`, `note`, `sources` |
| `trains` | Optional. Train facts by line, shown in the line's panel: `maker`, `built`, `fleet`, `cars`, `cap` (people in a full train), `speed`, `signal`, `auto`, `notes`, `sources` |

A text in `about` can hold a value from the data: `{pop.base.year}`, `{big:checks.obsTotal}`, `{n:par.maxDensity}`, `{pct:checks.attraction.r2}`.
The part before `:` is the format (`big`, `n`, `pct`, `money`, `cost`). The path reads `data.json`, `checks` (from `calibration.json`), `par` and `model.popTot`.

### Missions

```json
{ "t": "Beat the official plan", "d": "Add 6.2 lakh journeys a day for less than ₹90,000 crore.",
  "need": { "added": { "min": 620000 }, "cost": { "max": 90000 } }, "show": ["added", "cost"] }
```

`need` maps a measure to a limit (`min`, `max`, `below`, `above`). `"lines": ["a", "b"]` means: all these lines are in the plan.
Measures: `added` (new journeys a day), `cost`, `costPerRider`, `count` (lines in the plan), `pm` (kg of exhaust PM2.5 cut), `co2` (net tonnes; below 0 = saved),
`share` (rail share of motorised trips), `suburban` (journeys on the second system), `year`, `maxLoad` (fullest line, 1 = full), `weak` (lines rated "Weak"),
`relief:<road id>` (share of vehicles taken off that road), `trees` (trees cut or moved for the lines in the plan), `lakes` (lakes and wetlands that the plan touches; needs `nature.json`). `show` names the measures of the status line.

### Ways to reach the stations (`access`)

Measures that help people get from a station to work or home: a covered walkway along the line, links from stations into campuses,
and station shuttles. A plan holds them next to its lines (in the page address and in the plan box). They need their line: switching one on
adds the line. Bengaluru's block is made by `scripts/build_access.mjs` (campus shapes from OpenStreetMap, costs from `research/orr-skywalk.md`).

| Key | Meaning |
|---|---|
| `line` | The line whose stations the measures serve |
| `title`, `intro`, `notes`, `sources` | Texts of the panel section. `sources`: [[title, link], …] |
| `hard` | `stations` (names on the line) and `walkFactor`: on these stations a walk feels this many times as long (a wide road, walls, no shade). It counts whenever the line is built. Keep open stations out of it, or the fit changes |
| `walk` | The walkway: `weight` (walking time weight on it), `lateralKm` (how far people walk to it), `maxAlongKm`, `fixMin` (stairs or lifts), `crKm` [low, middle, high] cost for each km |
| `link` | A link into a campus: `weight`, `detour`, `crFixed` |
| `shuttle` | `kmh`, `fixMin` (wait and walk), `reachKm`, `crStation` [low, middle, high] cost for each station; optional `years`, `rsKm`, `kmADay`, `days` for the texts |
| `links` | One per station: `station`, `place`, `end` [lat, lng] where the link meets the campus, `centre`, `r` (km), `km` (length), `cost` [low, middle, high] |
| `measures` | The switches: `id` (not a line id), `name`, `sub`, `color`, `group` (measures of one group replace each other), `parts`: `walk` [from station, to station], `links` [stations], `shuttle` [stations] |

A set of measures acts and costs as the union of its parts: a part that two measures share counts once.
The model: a link or the walkway gives an ordinary walk (no `walkFactor`) plus the walk on it; a shuttle serves the job end of a trip only.
The numbers on a switch: the measure on its own, with its line built, against the line without it.

## data.json

| Key | Content |
|---|---|
| `built` | Date of the data |
| `lines` | One entry for each line (below) |
| `corridors` | Main roads with a traffic count: `id`, `name`, `volIn`, `volOut` (vehicles a day), `km`, `path` [[lat, lng], …], `q` (quality of the count: A, B, C, or D = estimate), `note`, `outer` (true for an open highway outside the city) |
| `pop` | The people grid: `north`, `west` (top left corner), `dy`, `dx` (cell size in degrees), `rows`, `cols`, `cells` (people in each cell, row by row), `g` (share of future growth for each cell), `proj` (growth paths: `{ "central": [[2026, 0], [2031, 0.1], …] }`, also `low` and `high`), `base` (`year`, `city`) |
| `zones` | `n`, `zones` ([[lat, lng, people, jobs], …]), `cellZone` (zone number of each cell, -1 = outside), `jobs` (jobs and other trip ends in each cell) |
| `ridership` | Optional. `period`, `stations`: `{ "Station name": { "board": …, "exit": … } }` for the stations of the lines marked `counted`. Also optional: counts by hour (`hb`, `he`, 24 numbers), weekday and weekend counts, and station-to-station counts (`odNames`, `od`, `top`, `odPeriod`) |

A line:

| Key | Content |
|---|---|
| `id`, `name`, `color` | The id has small letters, digits and `_` |
| `cat` | `"open"` (runs today) or the key of a group in `city.json` |
| `mode` | Leave out for metro. `"sub"` for the second rail system (own speed, train gap, train size, fare) |
| `km`, `path`, `stations` | Length, the track as [[lat, lng], …], and stations as `{ "name", "lat", "lng", "d" }` (d = km along the path, rising). A station may add `xferMin`: extra minutes to change lines there (0 to 15), for deep platforms or a long link to the other line. A station may also add `link`: how it joins the other lines of the same change station, `{ "to", "kind", "state", "note", "src" }` (to: the id of the line it leads to, left out when it leads to all of them; src: up to 4 source links). kind: `concourse` (one hall), `subway` (a walkway under the road), `skywalk`, `travelator` or `walk` (on the street). state: `built`, `building`, `planned` or `unknown`. When the stations of a change station are more than 80 m apart, the map draws each one and a link between them (solid when built, dashed when building or planned, dotted for a street walk or an unknown link) |
| `tunnelKm` | Optional. For a line that is partly underground: [[from, to], …] km along the path. The road works and the cost to nature use it |
| `headway`, `kmh`, `trainCap` | Minutes between trains (all-day average), speed with stops, people in a train. The defaults come from `par` |
| `counted` | `true` if `ridership` has real counts for its stations |
| `cost`, `costEst` | Cost in the pack's cost unit; `true` if it is an estimate |
| `costStage` | Optional. A key of city.json `costRisk.stages` (Bengaluru: `building`, `sanctioned`, `dpr`, `study`). It sets the likely cost |
| `requires`, `through`, `loop` | A line that must be built first; a line whose trains run through; `true` for a ring |
| `origin` | Who stands behind it: `official`, `gov`, `citizen` (used by "What people chose") |
| texts | `status`, `target`, `opened`, `route`, `note`, `forText`, `againstText`, `proposedBy`, `official` (forecast), `officialNote`, `sources` (links) |
| `news` | Optional. Dated news, newest first, at most 6: [{`d`: date text, `t`: what happened, `src`: link}]. Shown on the agent pages of the line and on the place pages near it (not on the map screen). Road works in roadworks.json can have `news` too |

**Shared stations.** Stations of different lines that are less than 600 m apart (or 1.5 km with the same name) are one station, where riders change lines.
It sits where its most advanced line puts it: open today, then being built, then approved or `sub`, then the rest; between lines at the same stage, the one listed first.
So add new lines at the end of `lines`: they join stations without moving them, and today's city, the fit and the numbers of older lines stay the same.

## nature.json (optional)

The cost to nature of building each line that is not open: trees cut or moved, and the lakes, wetlands, streams and drains the track touches.
Bengaluru's comes from `scripts/build_nature.py` (OpenStreetMap water + official tree counts in `research/nature.md`).

```json
{ "asOf": "2026-12-02", "bufferM": 30, "rates": { "elev": 100, "ug": 30, "ground": 100 }, "note": "…", "sources": [["label", "https://…"]],
  "lines": { "red": { "trees": 3780, "official": false, "treesNote": "…", "sources": [], "build": { "elev": 23, "ug": 14 }, "drains": 12, "rough": false,
    "lakes": [{ "id": "w123", "name": "Kaikondrahalli Lake", "kind": "lake", "ha": 16.9, "over": 0, "buffer": 270, "under": false, "rough": false, "at": [12.91, 77.67] }] } } }
```

| Field | Meaning |
|---|---|
| `bufferM` | The lake buffer zone in metres: no building this close to a lake, by city rule |
| `rates` | Trees cut or moved for each km of track on a viaduct (`elev`), underground (`ug`) and at ground level (`ground`). Shown as the method of the estimate |
| `trees`, `official` | Trees cut or moved for the line. `official: true` = a count from the builder or a court, else an estimate from `rates` |
| `build` | km of the line by kind of track |
| `lakes` | Each lake or wetland the track touches: metres `over` the water and in the `buffer` zone. `under: true` = in a tunnel (listed, not counted). `rough: true` = the line shape is a guess there. `at` = a point for the map |
| `drains` | Streams, rivers and storm water drains crossed |
| `rough` | The line shape is only a sketch |

## hourly.json (optional)

Real loads by hour, for lines with station-to-station counts. Bengaluru's comes from `scripts/build_hourly.py` (BMRCL RTI counts, Aug 2025):
every trip is put on its route and counted on each section it passes, in the hour it passes it.
`lines.<id>`: `towards` (the end station of each direction) and `hours` (24 entries of `board` and `dirs`: for each direction, `max` people an hour on
the busiest section, its `from` and `to` stations, and `sec`, the people on every section). The panel compares these with `service` (above).
Lines without real loads use the model's busiest hour spread over the day with `day.metro`.

## stations.json (optional)

Walking, parking and feeder buses at each station, keyed by station name. Bengaluru's comes from `scripts/build_walk.py` (OpenStreetMap streets,
paths, crossings and parking near each station) and `scripts/build_stations.py` (the grade, BMTC feeder routes, BMRCL parking facts, and the people
who live 1 to 3.5 km away). Keys: `asOf`, `method`, `grades` ([letter, lowest score, words]), `notes`, `sources`, and `stations.<name>` with
`walk` (0 to 100), `grade`, `reach`, `p90` (block faces), `bigKm`, `pts` (the points of the three parts), `crossings`, `sidewalk`, `ring` (the walk
area outline as [lat, lng] points), `feeders`, `feederTrips`, `busTrips`, `needPop`, `needJobs`, `needCtx`, and parking facts. Method and sources:
`research/station-access.md` and `research/feeders.md`.

## skim.bin

A binary table for all pairs of zones. Z = number of zones. All numbers are little-endian.

- 4 bytes `MLSK`, then Z as a 32-bit number.
- Then four tables of Z × Z 16-bit numbers (from zone a to zone b at position `a * Z + b`):
  1. peak road time, minutes × 20
  2. road distance, km × 50
  3. first main road on the way: `65535` = none, else `(road number × 2048) + (km on that road × 20)`
  4. second main road, same form

The road number is the position of the road in `corridors`. `scripts/make-demo-city.mjs` writes a simple one from straight lines.
Bengaluru's comes from shortest paths on the OpenStreetMap road network (`scripts/build_zones.py`).

## What you need as real data

| Data | Needed? | Without it |
|---|---|---|
| People by small area, jobs by small area | yes | no model |
| Lines with stations | yes | no model |
| Mean trip length, share of private vehicles | better | the defaults (Bengaluru) are used |
| Boardings by station for open lines | better | all stations get the same constant; results are rougher |
| Station-to-station counts | optional | two constants keep their defaults |
| A known fare change and its effect on riders | optional | the value of time keeps your `par.vot` |
| Road counts | optional | road relief is shown as model numbers only |

Set `par.vot` for your money. About half of the average hourly wage is a common start.
