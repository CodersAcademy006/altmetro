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

## city.json

Only `format`, `map.center` and the keys of `par` that differ from the defaults are needed. The rest has a default.

| Key | Meaning |
|---|---|
| `format` | `1` |
| `id`, `name` | The id of the pack (same as the folder) and the name of the city |
| `test` | `true` for a made-up city: it is not put on the public site |
| `brand` | `title`, `tagline`, `pageTitle`, `description`, `logo` (4 colours), `railName` ("metro"), `subName` and `subTrain` (the second rail system and one of its trains), `disclaimer`, `attribution` (shown on the map) |
| `map` | `center` [longitude, latitude], `zoom`, `minZoom`, `maxZoom` |
| `view` | Sizes on the map: `stationMax` (boardings of the largest circle), `peopleCellMax`, `jobsCellMax`, `cellLabel` ("540 m") |
| `centre` | [latitude, longitude] of the city centre. Distances "from the centre" use it |
| `units` | `numbers`: `"indian"` (lakh, crore) or `"intl"` (k, million). `currency`: "₹". `costUnit` and `costUnitValue`: the unit of line costs ("cr", 10000000) |
| `baseYear` | The year of "today" |
| `par` | Model settings that differ from `DEFAULTS` in `src/model.js`: trip rate, speeds, train size, costs for each km, value of time (`vot`, money for each hour), `vehicles` (kinds of private vehicle with `share`, `occ`, `co2`, `pm`, `nox`), grid CO₂, and more. Read the comments in `DEFAULTS` |
| `fares` | `metro.slabs`: [[up to km, fare], …, [null, top fare]], `metro.index` (later rises, 1 = none), `metro.label`. `sub`: `stepKm` and `steps` (own fare table of the second system, used when the player switches it on) |
| `calibration` | When and how the counts were taken: `lines` (counted lines), `headway` (train gaps then), `world` (for example `{ "fare": 0.95 }` if fares were lower then), `tripKmRadius`, `privateShare`, `fareHike` (`factor`, `response`, `label`, `real`), `periodLabel`, `tripSource` |
| `groups` | Groups of line cards: [[key, title], …]. A line's `cat` names its group |
| `presets` | Ready-made plans: [[name, [line ids]], …]. `"*"` means all lines |
| `budget` | `options` [[amount, label], …] and `start`. 0 = no limit. Optional `basis`: the name of a preset; the site says the start budget is about the cost of that plan |
| `rating`, `grade` | Money limits for "Strong / Weak" lines and for the plan grade: `strongCost`, `weakCost`, `valueCost` (cost for each new rider) |
| `world` | `parking`: `max` and `step` of the parking charge slider, in the city's money |
| `missions` | See below |
| `shortNames`, `roadShort` | Short names for long station names; pairs to shorten road names |
| `traffic` | `mix`: shares of the vehicle models on the roads (`scooter`, `car`, `auto`, `bus`). `busiest`: vehicles a day of the widest road |
| `day` | Optional. The clock: `tz` (time zone, for example `Asia/Kolkata`), `metro` (24 numbers: share of a weekday's metro riders in each hour, 0 = no trains), `road` (24 numbers: road traffic in each hour, the peak hour = 1), `weekend` (`metro`, `road`: weekend day against a weekday), `notes`. It changes only the map: trains, vehicles and people. Without it there is no clock and the map shows the peak hour |
| `areas` | Words for the answer "Where do you live?" (keys: `central`, `north`, `south`, `east`, `west`, `outside`, `not-here`) |
| `text` | Short texts of the city: notes under World sliders (`year`, `fare`, `subFreq`, `subDprFare`, `path`), `cityFooter`, `forecastNote`, `countNote`, `gridNote`, `gridToday`, `climateNote`, `modes` |
| `about` | The city part of "Data and model": `real` and `estimated` ([[title, text], …]), `limits`, `fitRows`, `settingSources`, `references`, `sources` ([[data, source, link], …]), `footer`, `links` |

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
`relief:<road id>` (share of vehicles taken off that road). `show` names the measures of the status line.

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
| `km`, `path`, `stations` | Length, the track as [[lat, lng], …], and stations as `{ "name", "lat", "lng", "d" }` (d = km along the path, rising) |
| `headway`, `kmh`, `trainCap` | Minutes between trains (all-day average), speed with stops, people in a train. The defaults come from `par` |
| `counted` | `true` if `ridership` has real counts for its stations |
| `cost`, `costEst` | Cost in the pack's cost unit; `true` if it is an estimate |
| `requires`, `through`, `loop` | A line that must be built first; a line whose trains run through; `true` for a ring |
| `origin` | Who stands behind it: `official`, `gov`, `citizen` (used by "What people chose") |
| texts | `status`, `target`, `opened`, `route`, `note`, `forText`, `againstText`, `proposedBy`, `official` (forecast), `officialNote`, `sources` (links) |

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
