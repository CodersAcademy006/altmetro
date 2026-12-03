# Old Airport Road line: how it is drawn (Dec 2026)

## What is official

- BMRCL tender of 2 Dec 2026 (RFP BMRCL/DPR/Two Corridors/Consultancy/2026/162): "Vellara Junction to Varthur Kodi, 17 km". It gives the two ends and the length only. No stations, no alignment. See `../future-lines.md` (C14, D2).
- The corridor name is "Vellara Junction - Old Airport Road - Varthur Kodi" (DH, Dec 2026).
- The two new lines "are most likely to meet at a T-junction in Varthur" (DH, Dec 2026, a senior BMRCL official). [DH](https://www.deccanherald.com/india/karnataka/bengaluru/connectivity-boost-two-new-namma-metro-lines-may-meet-at-t-junction-in-varthur-4239833)

## How the simulator draws it [our choice]

- From the Pink Line station at Vellara Junction (National Military School) straight to the west end of HAL Old Airport Road (about 1.5 km; no road is named for this part, and a line underground can pass under buildings).
- Then along the centre line of HAL Old Airport Road and Varthur Road to the Varthur Kodi junction. The centre line is made from OpenStreetMap by `scripts/road_line.py` (both carriageways joined, 60 m steps) and kept in `road-line.json`. The raw download is `research/osm/oar-road.json` (query `research/osm/oar-road.overpass`, not in the repository).
- Varthur Kodi is the OpenStreetMap place (12.9564, 77.7456), the same point as the Dommasandra to Kattamanallur Gate line, so the two lines meet there.
- Drawn length about 16.2 km against 17 km in the tender. The cost uses the tender's 17 km.

## Grade separators on the road (OpenStreetMap, downloaded 3 Dec 2026)

| Place | What | Built? | Stop of the line here |
|---|---|---|---|
| Domlur (Inner Ring Road) | Domlur flyover with ramps | yes | Domlur (shared with the Inner Ring Line) |
| Wind Tunnel Road junction | underpass on Old Airport Road | being built (75% in Jul 2026, `../flyovers/README.md`) | Murugeshpalya |
| Suranjan Das Road junction | Suranjandas Road underpass on Old Airport Road | yes | HAL |
| Marathahalli | Outer Ring Road under Old Airport Road (Marathahalli underpass); Varthur Road bridge over the railway | yes | Marathahalli (Blue Line 2A, Kanaka suburban line) |
| Kundalahalli Gate | Kundalahalli underpass on Varthur Road | yes | Kundalahalli Gate |
| Varthur Kodi | KRDCL elevated corridor | planned | Varthur Kodi |

## How they are used in the numbers

- **Stops at the junctions.** The named stops sit at these junctions, where people change to buses and other lines.
- **Road times today.** The road counts and speeds the model is fitted to were taken with these flyovers and underpasses in use, so they are already in today's road times. Adding them again would count them twice.
- **Walking grade.** The walking score counts wide, fast roads (trunk and primary roads and their ramps) within 300 m of a station (`scripts/build_stations.py`), so flyover ramps and underpass approaches already lower it.
- **Works on the road while it is built.** Not changed. An underground station box beside an underpass still takes lanes of the road at street level. The simulator keeps its rule of about 250 m of one carriageway per station.
- **Cost.** Not changed. Tunnels under underpass foundations may need to go deeper. The likely cost of a line at study stage already adds 60% (city.json costRisk).
