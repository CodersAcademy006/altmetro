# Pune data: what we have and from when (checked 4 Dec 2026)

## In the pack
| Data | Source | Date of data | Licence |
|---|---|---|---|
| Open lines, stations, shapes, train gaps, fares | github.com/TracksideTransport/Pune-Metro-GTFS v2026.11.27.2 | released 27 Nov 2026 | ODbL |
| People, ~540 m cells | Meta/CIESIN HRSL general population v1.5, "latest" file | model estimate, not a census count; base imagery and census are years older | CC BY 4.0 |
| Roads, land use, workplaces, extension stations | OpenStreetMap, Geofabrik western-zone extract 261203 | 3 Dec 2026 | ODbL |
| Purple + Aqua riders a day (fit target 2,56,871) | punemetrorail.org/Daily-Ridership-Bits | 1 to 3 Dec 2026 | official page |
| Extension status | Wikipedia, "Pune Metro" | read 4 Dec 2026, not checked with Maha Metro | |

## Found, not yet used
| Data | Source | Date of data |
|---|---|---|
| Buses: 689 routes, 7,011 stops, 9,738 trips | github.com/croyla/pmpml-gtfs (MIT-0) | feed valid 14 Nov 2026 to 13 May 2027 |
| Monthly riders, lines 1+2, Jan to Dec 2025 (lakh): 49.64 43.07 44.81 46.59 47.62 52.41 59.58 69.48 75.92 59.31 61.48 61.05 | freepressjournal.in, published 2 Jan 2026 | calendar 2025 |
| Daily riders and revenue by line, years 2024 to 2026 selectable | official page, behind a CAPTCHA: download by hand | |
| Trip length and mode share | 2008 city CMP, 2018 PMRDA CMP (only third-party copies seen) | 2008, 2018 |

## Line opening dates (Wikipedia summary, not verified)
Purple and Aqua first sections 6 Mar 2022; more sections 1 Aug 2023, 6 Mar 2024, 29 Sep 2024; Pink first section 2026.

## Not available publicly (as far as searched)
Station-wise boardings and exits (monthly or hourly), station-to-station trips, loads by section, road traffic counts.
These need the RTI replies.

## Assumed, not data
Jobs per resident (0.4) and job weight of each workplace; peak road speeds; value of time; vehicle mix; bus share target;
train size; one station constant for all stations; extension shapes (straight lines) and costs (none).

## Rebuild
    python3 scripts/pune_osm.py <osm.pbf>            # writes roads/landuse/pois .json in the current folder (needs osmium)
    python3 scripts/pune_zones.py <that folder>      # research/pune/zones.json, skim.bin (needs numpy, scipy)
    mv research/pune/skim.bin cities/pune/skim.bin
    node scripts/make-pune-city.mjs <Pune-Metro-GTFS/gtfs>
    node scripts/calibrate.mjs pune && node scripts/fit-pune.mjs
