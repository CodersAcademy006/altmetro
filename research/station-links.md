# Links between the stations of a change station

Checked 3 Dec 2026. The model joins stations of different lines into one change station (hub) when they are less than 0.6 km apart, or have the same name and are less than 1.5 km apart (`src/model.js`). Where the stations stand more than 80 m apart, the map draws each one and the link between them (`src/xlinks.js`). The link facts are in `scripts/build_data.py` (`LINKS`, and the Marathahalli stop of the Old Airport Road line). Only links with a source get facts; the rest show "no link known".

## Links with a source

| Change station | Lines | Link | State | Source |
|---|---|---|---|---|
| Central Silk Board | Yellow and Blue (2A) | Elevated walkway with a travelator, the first in Namma Metro. About Rs 59 crore (Rs 58.99 crore). 9 months after the contract award. Stations about 250 m apart | Tendered April 2026, not built | [Oneindia, 6 Apr 2026](https://www.oneindia.com/bengaluru/silk-board-travelator-58-99-crore-plan-to-cut-250m-walk-for-namma-metro-yellow-blue-line-switch-8048947.html), [News Karnataka, 9 Apr 2026](https://newskarnataka.com/bengaluru/silk-board-to-get-elevated-walkway-with-first-metro-travelator/09042026/) |
| Krishnarajapura (KR Puram) | Purple and the railway station (Parijaata suburban line) | Skywalk over the Outer Ring Road | Open (Aug 2024; lift work was still pending then) | [Oneindia, 23 Aug 2024](https://www.oneindia.com/bengaluru/kr-puram-skywalk-foot-over-bridge-link-metro-railway-station-completed-public-access-begins-early-3915489.html) |
| Hebbal | Blue (2B), Orange and Red (Phase 3), Mallige suburban | "All the stations will be connected by foot over-bridges" (hub plan) | Planned (2023), no design or date | [Swarajya, 16 Aug 2023](https://swarajyamag.com/infrastructure/bengaluru-hebbal-flyover-to-transform-into-multi-modal-transit-hub-with-suburban-rail-and-metro-stations) |
| Marathahalli | Blue (2A) and Old Airport Road line | Late link inside the paid area: a walkway under the junction or a skywalk | Not designed (our assumption, `oar/README.md`) | [Wikipedia](https://en.wikipedia.org/wiki/Marathahalli_metro_station) for the Blue Line station |

KR Puram, Blue Line: a 2023 plan had a foot over-bridge in three parts, one to the Blue Line station ([Swarajya, 5 May 2023](https://swarajyamag.com/infrastructure/bengaluru-kr-puram-metro-station-to-get-foot-over-bridge-connecting-purple-blue-lines-and-kr-puram-railway-station-for-seamless-commute)). The same report says the Blue Line station was first planned without a link. Its state now is not known, so it is not in the data.

## Checked, no source found

- MG Road (Purple and Pink underground): Wikipedia does not describe how riders change. A search summary said riders "will not need to come out", but I could not read that report, so it is not in the data.
- Nagawara (Pink underground and Blue elevated): called an interchange; the link is not described.
- Baiyappanahalli and the SMVT railway terminal: no link found; reports complain that it is missing.

## Joins that may not be real change stations

These come from the model's rule, not from a plan. The map shows them with a dotted line (a walk on the street):

- Cubbon Park (Purple) and Shivajinagar (Pink underground), 580 m.
- Hoodi metro and Hoodi suburban station, 1.2 km; Kengeri metro and Kengeri railway station, 1.3 km (same name rule).
- Doddajala, Devanahalli, Rajanukunte, Horamavu: about 0.85 to 0.95 km.

A change at these places costs the walk (12 min per km) on top of the 5-minute change, so the model already makes it rare. Not changed.
