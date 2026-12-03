# Old Airport Road line: how it is drawn (Dec 2026)

## What is official

- BMRCL tender of 2 Dec 2026 (RFP BMRCL/DPR/Two Corridors/Consultancy/2026/162): "Vellara Junction to Varthur Kodi, 17 km", via Domlur, HAL and Marathahalli, with 12 stations proposed for now. The consultants choose between elevated, underground and at-grade, and check a flyover-cum-metro where traffic needs it. Station names and places are not published. [The Hindu, 3 Dec 2026](https://www.thehindu.com/news/cities/bangalore/bmrcl-to-explore-double-decker-option-for-bengaluru-metro-ppp-funding-for-four-proposed-corridors-spanning-88-km/article71772139.ece) See `../future-lines.md` (C14, D2).
- The corridor name is "Vellara Junction - Old Airport Road - Varthur Kodi" (DH, Dec 2026).
- The two new lines "are most likely to meet at a T-junction in Varthur" (DH, Dec 2026, a senior BMRCL official). [DH](https://www.deccanherald.com/india/karnataka/bengaluru/connectivity-boost-two-new-namma-metro-lines-may-meet-at-t-junction-in-varthur-4239833)

## How the simulator draws it [our choice]

- From the Pink Line station at Vellara Junction (National Military School) straight to the west end of HAL Old Airport Road (about 1.5 km; no road is named for this part, and a line underground can pass under buildings).
- Then along the centre line of HAL Old Airport Road and Varthur Road to the Varthur Kodi junction. The centre line is made from OpenStreetMap by `scripts/road_line.py` (both carriageways joined, 60 m steps) and kept in `road-line.json`. The raw download is `research/osm/oar-road.json` (query `research/osm/oar-road.overpass`, not in the repository).
- Varthur Kodi is the OpenStreetMap place (12.9564, 77.7456), the same point as the Dommasandra to Kattamanallur Gate line, so the two lines meet there.
- Drawn length about 16.2 km against 17 km in the tender. The cost uses the tender's 17 km.
- 12 stations, as in the tender: the 7 named stops at the junctions and 5 spread between them (indicative).

## Underground and elevated parts [our assumption]

The project report will choose. Until then the simulator uses a mix, like the Pink Line:

| Part | Stops | Build | Length (of the tender's 17 km) |
|---|---|---|---|
| Vellara Junction to just past Marathahalli | Vellara Junction, Domlur, Murugeshpalya, HAL, Marathahalli | underground | about 12 km |
| Marathahalli to Varthur Kodi | Kundalahalli Gate, Varthur Kodi | elevated | about 5 km |

Why: the 2023 plan for this road was underground; HAL airport is next to the road, where tall structures have height limits; an elevated line would have to climb over the Domlur flyover and pass the underpasses. East of Marathahalli, Varthur Road has room for pillars, and at Varthur Kodi the line meets the Dommasandra line, which is elevated (the flyover and double-decker talks there assume an elevated line). In the data: `tunnelKm` [[0, 11.39]] km along the drawn line (600 m past Marathahalli station).

Cost: 12 km x Rs 1,008 crore (the revised Pink Line underground rate) + 5 km x Rs 350 crore (the approved Phase 3 elevated rate) = Rs 13,846 crore. The 2023 action plan's Rs 600 crore per km (all underground, 2023 prices) is out of date. Trees: about 20 a km underground and 100 a km elevated (`scripts/build_nature.py`). Road works: station boxes on the underground part, pillars in the median of Varthur Road on the elevated part (`scripts/build-roadworks.mjs`).

## Marathahalli: the change to the Blue Line

- The Blue Line station (Phase 2A, Outer Ring Road) is elevated, about 140 m north of the Old Airport Road junction, and in its last stage (roof work; opening December 2026 to mid-2027). [Wikipedia](https://en.wikipedia.org/wiki/Marathahalli_metro_station). No source mentions any provision for a line on Old Airport Road.
- So a station built as one with the Blue Line, as at Jayadeva (two lines planned together and stacked in one building), is no longer possible.
- A late link is possible, as at MG Road, where the underground Pink Line station joins the older elevated Purple Line station. Needed here: an underground station just east of the junction (beside the Outer Ring Road underpass, so it is deep), a link inside the paid area (a walkway under the junction or a skywalk to the Blue Line concourse), lifts and escalators at both ends, and a walkway to the K-RIDE Kanaka line station (about 430 m).
- In the simulator: the stop is 188 m from the Blue Line station, and the station adds 2 minutes (`xferMin`) for the deep platforms and the link. A change of line here costs about 5 + 2.3 + 2 = 9 minutes, plus the wait for the train. The cost of the link is not in the line's cost (no source gives one).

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
- **Works on the road while it is built.** On the underground part, an underground station box beside an underpass still takes lanes of the road at street level (about 250 m of one carriageway per station). On the elevated part, pillars take the median.
- **Cost.** By part (see above). Tunnels under underpass foundations may need to go deeper. The likely cost of a line at study stage already adds 60% (city.json costRisk).
