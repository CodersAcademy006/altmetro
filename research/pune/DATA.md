# Pune data: what we have and from when (checked 4 Dec 2026)

## In the pack
| Data | Source | Date of data | Licence |
|---|---|---|---|
| Open lines, stations, shapes, train gaps, fares | github.com/TracksideTransport/Pune-Metro-GTFS v2026.11.27.2 | released 27 Nov 2026 | ODbL |
| People, ~540 m cells | Meta/CIESIN HRSL general population v1.5, "latest" file | model estimate, not a census count; base imagery and census are years older | CC BY 4.0 |
| Roads, land use, workplaces, extension stations | OpenStreetMap, Geofabrik western-zone extract 261203 | 3 Dec 2026 | ODbL |
| Purple + Aqua riders a day (first fit target, replaced, see below) | punemetrorail.org/Daily-Ridership-Bits | 1 to 3 Dec 2026 | official page |
| Extension status | Wikipedia, "Pune Metro" | read 4 Dec 2026, not checked with Maha Metro | |

## Added later on 4 Dec 2026
| Data | Source | Date of data | Where |
|---|---|---|---|
| Jobs per resident, trip length, mode split, value of time, train capacity | Pune CMP, October 2024 | base year 2024 | mobility-plan.md, used |
| Extension costs | project reports on punemetrorail.org | July 2022 prices and later | costs.md, used |
| Purple and Aqua fare slabs | Pune-Metro-GTFS (official fare chart) | feed of 27 Nov 2026 | used |
| Buses near each station | github.com/croyla/pmpml-gtfs (MIT-0) | valid 14 Nov 2026 to 13 May 2027 | cities/pune/stations.json, shown in each station panel |

## Found, not yet used
| Data | Source | Date of data |
|---|---|---|
| Monthly riders, lines 1+2, Jan to Dec 2025 (lakh): 49.64 43.07 44.81 46.59 47.62 52.41 59.58 69.48 75.92 59.31 61.48 61.05 | freepressjournal.in, published 2 Jan 2026 | calendar 2025 |
| Daily riders and revenue by line (ridership-daily.csv): 1 May 2025 to 3 Dec 2026 (three values for 21 Oct 2025 blank); 2024 to 2026 selectable | official page, CAPTCHA per request, ticked by hand | read 4 Dec 2026 |
| Inner and outer cordon traffic counts (traffic-cordon-counts.csv), timetable of 15 Aug 2025 (traffic.md) | Pune CMP, October 2024; official poster | 2018 counts grown to 2024; 2025 |

| Station footfall (top five), network totals, Line 3 daily riders, TomTom speed | press reports and tomtom.com | 2025 to Nov 2026 (ridership.md); used only as a check |
| Railway stations (20 mapped, some duplicates and metro entries), 5 flyover ways under construction, 41 named water bodies (osm_extra.json); future plans (future-lines.md) | OpenStreetMap 3 Dec 2026; CMP | |

## Line opening dates (Wikipedia summary, not verified)
Purple and Aqua first sections 6 Mar 2022; more sections 1 Aug 2023, 6 Mar 2024, 29 Sep 2024; Pink first section 2026.

## Not available publicly (as far as searched)
Complete station-wise boardings and exits (only a top-five survey and festival figures), station-to-station trips, loads by section, road traffic counts by corridor segment (cordon points only).
These need the RTI replies.

## Assumed, not data
Job weight of each workplace; peak road speeds by road class; bus share target;
one station constant for all stations; extension shapes (straight lines).

## Rebuild
    python3 scripts/pune_osm.py <osm.pbf>            # writes roads/landuse/pois .json in the current folder (needs osmium)
    python3 scripts/pune_zones.py <that folder>      # research/pune/zones.json, skim.bin (needs numpy, scipy)
    mv research/pune/skim.bin cities/pune/skim.bin
    node scripts/make-pune-city.mjs <Pune-Metro-GTFS/gtfs>
    node scripts/calibrate.mjs pune && node scripts/fit-pune.mjs

## Added to the pack after the first pass (4 Dec 2026)
| Data | Source | Date of data | Where |
|---|---|---|---|
| Six counted roads (daily vehicles, both ways split equally) | Pune CMP table 2-43; road shapes OpenStreetMap | counts as given in the October 2024 plan | corridors.json, data.json. Road to count match set by hand; quality C |
| Station walking grades, 72 station names | OpenStreetMap extract | 3 Dec 2026 | stations.json, scripts/build_walk.py + pune_stations.py |
| Trees: PCMC to Nigdi 258 (PDF p.120; draft and one annex 154), Swargate to Katraj 175 (PDF p.124; draft 69) | Maha Metro environment reports | read 4 Dec 2026 | nature.json |
| Trees on the two Aqua extensions | estimate, 100 per km (rate from Bengaluru) | not a Pune count | nature.json |
| Lakes, drains | OpenStreetMap, against straight lines | 3 Dec 2026 | nature.json, rough |

## Bengaluru pack parts that Pune does not have yet
Suburban rail line (no ridership figure found for Pune-Lonavala), road works layer, hourly loads (not public),
access measures, money accounts (annual report is company-wide, includes Nagpur).

## Do not quote yet
Per-line, per-station and crowding results. Purple + Aqua are fitted only as one network total; with Pink on, the model puts
Pink at about 2.25 lakh a day against 40,000 to 50,000 in press reports.

## Line split check (found 4 Dec 2026, from ridership-daily.csv, median weekday)
| | Purple | Aqua | Both |
|---|---|---|---|
| Counted, 1 Oct to 3 Nov 2026 (before Pink) | 106,399 | 138,334 | 246,719 |
| Counted, 4 Nov to 3 Dec 2026 (Pink open in part) | 116,610 | 135,613 | 253,194 |
| Model boardings, Pink off | 233,288 | 77,699 | 248,474 journeys |
| Model boardings, Pink on | 241,962 | 128,757 | 442,654 journeys (Pink 225,486) |

Medians are taken column by column, so lines need not add up to the total. Model boardings count a change twice, so they are not the same unit as the counted rides.
The model has the busier line the wrong way round. The pack also has all 23 Pink stations open; press reports say fewer (17 from 4 Nov, 19 from 25 Nov 2026, not checked with the operator).

## Changes and demand trace, 4 Dec 2026
- city.json `unvalidated`: ratings, grade, cost per new rider, train advice and loads hidden; crowding legend says simulated.
- Pink Line: 19 stations in the pack. Left out: Baner Gaon, Baner Pashan Link Road, Bhosalenagar - RBI, Shivajinagar
  (Wikipedia "Pink Line (Pune Metro)" station table, read 4 Dec 2026; not checked with the operator).
- Trace (`node scripts/pune_trace.mjs`): the Purple excess sits at the northern stations. PCMC to Khadki stations get
  14,000 to 22,000 boardings each with 6,000 to 37,000 people at the station, and the largest flows are short hops among them.
  Purple to Purple journeys are 152,000 of 248,000 with Pink off. Only 3 of the 190 zones lie within 1.5 km of the 8 northern
  stations, so coarse zones are a suspect; not yet tested.
- Road speeds near the lines are alike (15.6 to 16.4 km/h), so they do not explain the split.
- All six counted roads get 0 to 1,000 vehicles in the model against 21,000 to 108,000 counted.

## Zone size test and road-table fix, 4 Dec 2026
- Finer zones (503 instead of 190, `ZS=3 python3 scripts/pune_zones.py`) left the split as it was (Purple 231,000, Aqua 79,000): coarse zones are not the cause.
- Bug fixed: skim.bin held only the road number for counted roads, without the km on it. Both sides of divided roads now count.
- After the fix the model still has far less traffic than counted: Hinjawadi 0, Nagar Road 5,000, Sinhagad Road 1,000, Saswad Road 2,000,
  Mulshi Road 5,000, Sus Road 0, against 108,000, 101,000, 45,000, 25,000, 30,000 and 21,000. Cause not found.

## City tables from the mobility plan (cmp-tables.txt, 103 tables, extracted by script, unchecked)
People, jobs, income, vehicle ownership, trips, land use, PMPML and state bus riders, rail commuters, vehicle registrations,
accidents, road length by width/lanes/footpath, traffic counts, speeds, parking, pedestrians, bus terminals, air quality.
PMPML carried 11,20,054 passengers a day in 2022-23 (table 2-11); the pack's model has 8.04 lakh bus trips a day.

Used since 4 Dec 2026: CMP population forecast (growth paths; low and high are 0.7 and 1.3 times it, assumed),
the official timetable (service block), and ridership-daily.csv (fit target: median weekday 1 Oct to 3 Dec 2026, 2,48,474).
