# BMTC metro feeder buses: now and planned

Compiled 2026-12-02 for the MetroLuru app (mark stations that have feeders, suggest where new feeders would help). Read with [bmtc.md](bmtc.md), which covers the BMTC fleet, ridership and fares.

Every number has a source link and the source's date. **Not confirmed** means I saw it only in a search-result summary or a secondary site and did not read the original. **ESTIMATE** means my own arithmetic.

Files saved in [feeders/](feeders/):

| File | What it is |
|---|---|
| `bmtc_metro_feeder_service.pdf` | BMTC's own "Metro Feeder Routes Details and Timings" table, 8 pages. Downloaded from the BMTC site on 2026-12-02. The upload's file name carries a Unix time of 12 Dec 2025, so the table is about Dec 2025. |
| `bmtc_feeder_routes_dec2025.csv` | That PDF typed into a table: 68 route rows, from, to, metro stations listed, via, schedules (buses), trips a day. Totals match the PDF (229 schedules, 2,922 trips). |
| `gtfs_mf_routes.csv` | Every MF / V-MF route in the community BMTC GTFS (feed of 9 Nov 2026): 136 route variants, 77 route numbers, endpoints, service type, weekday trips, stop count, open metro stations within 400 m. |
| `gtfs_station_feeders.csv` | Every open metro station (Purple, Green, Yellow, Pink; 91 rows, interchanges twice): feeder routes with a stop within 400 m, weekday feeder trips, BMTC stops within 400 m, all-bus weekday trips, and metro weekday boardings (Sep 2025, from the app's data.json). |
| `feeders_gtfs.py` | The script that made the two GTFS files. Run: `python3 -I feeders_gtfs.py <unzipped gtfs dir> ../../cities/bengaluru/data.json .` The boardings column was joined afterwards from `data.json` by station name. |

Sources that blocked automated reading: deccanherald.com (read through the Helm browser instead), iimb.ac.in for WebFetch (downloaded with curl instead), cstep.in (PDFs now return 404), civil.iisc.ac.in (bad certificate), webjosh.com (down), inkl.com for WebFetch. mybmtc.karnataka.gov.in has a broken certificate chain for WebFetch; its PDF downloads with plain curl and its pages open in the Helm browser. data.opencity.in shows a Cloudflare check, but the Helm browser passed it on 2026-12-02 and the CKAN API (`/api/3/action/package_search?q=bmtc`) answered.

---

## 1. Summary

- **Network today (Oct 2026):** 71 feeder services connecting 54 metro stations (19 Green, 25 Purple, 10 Yellow), 253 buses, 3,100 trips and 42,000 km a day ([Deccan Herald, 2026-10-12](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-to-launch-5-dedicated-feeder-buses-for-pink-line-metro-stations-4179157)). Then Pink Line feeders: 5 routes, 28 buses, 401 trips from 16 Nov 2026 ([The Bengaluru Live, 2026-11-16](https://thebengalurulive.com/bmrcl-bmtc-introduce-28-metro-feeder-buses-on-five-routes-for-pink-line-stations/)). **ESTIMATE for Dec 2026: about 76 routes, about 280 buses, about 3,500 trips a day, about 60 stations by BMTC's count (54 + the 6 Pink Line stations), 57 by my 400 m GTFS test.**
- **Riders:** 1 lakh a day (Dec 2024, [DH fact sheet, 2024-12-14](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-likely-to-run-full-length-e-buses-on-metro-feeder-routes-3317269)); "more than 1.2 lakh" a day (Aug 2025, [DH, 2025-08-13](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-launches-12-feeder-buses-for-last-mile-links-on-yellow-line-3678164)). No 2026 figure found. That is about 2.5-3% of BMTC's 40-45 lakh daily boardings.
- **Fares:** feeders charge normal BMTC fares. After the 5 Nov 2026 fare rise the GTFS shows ordinary MF fares from **Rs 10** (shortest) to Rs 42; Vajra (AC) V-MF fares from **Rs 20** to Rs 55. Women ride ordinary (non-AC) feeders free under Shakti.
- **Plans:** 200 mini-buses (100 of 7 m + 100 of 11 m, conductor-less) out to tender on 30 Nov 2026 for metro feeders; DULT is choosing the stations. Real-time bus arrival screens at Pink Line stations. No source found for a "500 mini-bus, Rs 125 crore" plan (see section 6).
- **Machine-readable data exists:** a community GTFS for all of BMTC (ODbL, updated 9 Nov 2026), BMTC's own feeder PDF, and OpenCity stop/route files (CC BY-SA). Details in section 8.
- **Gaps (GTFS, Nov 2026):** 32 of 88 open stations had no feeder route stop within 400 m (31 after the Pink Line feeders of 16 Nov 2026). Outside the city centre, the clearest gaps are Garudacharpalya, Singayyanapalya, Hoodi and Seetharampalya (thin), Nagasandra, Yelachenahalli, Konanakunte Cross, Sandal Soap Factory, Yeshwantpur, Goraguntepalya, Kengeri, Challaghatta, BTM Layout, Hongasandra and Biocon Hebbagodi (section 9).

---

## 2. Totals over time

| Date of source | Routes | Buses / schedules | Trips a day | Stations | Riders a day | Source |
|---|---|---|---|---|---|---|
| Oct 2016 to Mar 2017 | | 85 buses, Rs 2.5 crore loss in 6 months | | | | [DH, 2017-06-23](https://www.deccanherald.com/india/karnataka/bengaluru/metro-feeder-buses-bleed-bmtc-2011143) |
| Jun 2017 (Phase 1 opens) | | 200 buses (85 + 120 added); projected loss Rs 16 crore | | | | same |
| Aug 2023 | | 103 services | 1,852 | "over two dozen" | | [DH, 2023-08-28](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-steps-up-to-fill-gaps-in-metro-last-mile-2662937) |
| Oct 2023 | 30 | 121 schedules | 1,874 | | | [DH, 2023-10-29](https://www.deccanherald.com/india/karnataka/bengaluru/btm-layout-to-banashankari-bmtc-launches-new-metro-feeder-buses-2746622) |
| Dec 2023 (Assembly answer) | | 134 services | | | 76,468 | search summary of webjosh.com (site down), **not confirmed** |
| Dec 2024 | | 151 services | | 43 | 1 lakh | [DH, 2024-12-14](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-likely-to-run-full-length-e-buses-on-metro-feeder-routes-3317269) |
| Aug 2025 | 45 | 214 services | 2,750 | | >1.2 lakh | [DH, 2025-08-13](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-launches-12-feeder-buses-for-last-mile-links-on-yellow-line-3678164) |
| about Dec 2025 | 68 rows (67 numbered) | 229 schedules | 2,922 | about 50 named | | [BMTC feeder PDF](https://mybmtc.karnataka.gov.in/uploads/media_to_upload1765527688.pdf) (file time 12 Dec 2025) |
| Oct 2026 | 71 services | 253 buses | 3,100 (42,000 km) | 54 (19 Green, 25 Purple, 10 Yellow) | | [DH, 2026-10-12](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-to-launch-5-dedicated-feeder-buses-for-pink-line-metro-stations-4179157) |
| 9 Nov 2026 (GTFS) | 77 route numbers, 136 variants | | 3,330 weekday (3,039 on main variants) | 56 of 88 open stations have a feeder stop within 400 m | | [Vonter bmtc-gtfs](https://github.com/Vonter/bmtc-gtfs), my count |
| 16 Nov 2026 | +5 Pink Line routes | +28 buses | +401 | +Pink stations | | [The Bengaluru Live, 2026-11-16](https://thebengalurulive.com/bmrcl-bmtc-introduce-28-metro-feeder-buses-on-five-routes-for-pink-line-stations/) |

Notes:
- "Services" in DH means buses (schedules), not routes. The Oct 2026 DH line "71 feeder bus services ... 253 bus services" reads as 71 routes and 253 buses.
- Feeder economics (Aug 2023): earnings Rs 42.03 per km against cost Rs 70 per km; BMTC asked DULT for Rs 33 crore a year as viability gap funding (VGF) ([DH, 2023-08-28](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-steps-up-to-fill-gaps-in-metro-last-mile-2662937)).
- **ESTIMATE, riders per trip:** 1.2 lakh riders / 2,750 trips (Aug 2025) is about 44 boardings per trip. That is a whole-route figure, many of them not metro users.

---

## 3. Feeder routes by metro station (GTFS, 9 Nov 2026)

How this was made: a feeder route "serves" a station if any of its stops is within 400 m of the station point in `cities/bengaluru/data.json` and the route variant runs at least 10 trips on a Wednesday. "MF trips" counts distinct weekday feeder trips that stop within 400 m. "All bus trips" counts distinct weekday trips of any BMTC route stopping within 400 m. Caveats: the GTFS comes from the Namma BMTC app, includes only routes with live tracking, and its timetables are known to be rough ([README](https://github.com/Vonter/bmtc-gtfs)). Routes that pass near a station but do not turn in to it still count. Pink Line routes from 16 Nov 2026 are not in this feed; they are added in section 5.

#### Purple Line

| Station | Feeder routes (GTFS, stop within 400 m) | MF trips/weekday | All bus trips/weekday | Metro boardings/weekday (Sep 2025) |
|---|---|---|---|---|
| Whitefield (Kadugodi) | MF-10, MF-10A, MF-11, MF-1K, MF-1KA, MF-3, MF-3A, MF-4, MF-4A, MF-4B | 371 | 3042 | 9517 |
| Hopefarm Channasandra | MF-3A, MF-4, MF-4B | 81 | 1047 | 2980 |
| Kadugodi Tree Park | MF-1G, MF-1GA, MF-3, MF-3A, MF-4A | 194 | 2608 | 13525 |
| Pattandur Agrahara | MF-1G, MF-1GA, MF-3, MF-3A, MF-4A | 194 | 3125 | 14726 |
| Sri Sathya Sai Hospital | MF-3, MF-3A, MF-4A | 153 | 2000 | 12284 |
| Nallurahalli | MF-3, MF-3A, MF-4A | 153 | 2043 | 9989 |
| Kundalahalli | MF-3, MF-3A, MF-4A | 153 | 1966 | 9881 |
| Seetharampalya | MF-9 | 18 | 35 | 10591 |
| Hoodi | MF-9 | 18 | 553 | 7542 |
| Garudacharpalya | **none** | 0 | 1068 | 9016 |
| Singayyanapalya | **none** | 0 | 1068 | 8468 |
| Krishnarajapura | MF-22ET, MF-3, MF-9, V-MF1C, V-MF1D | 257 | 4644 | 21120 |
| Benniganahalli | MF-10, MF-10B, MF-11, MF-22ET, MF-3 | 148 | 6042 | 28206 |
| Baiyappanahalli | MF-2, MF-7 | 30 | 1905 | 15310 |
| Swami Vivekananda Road | MF-1F, MF-5, MF-6, V-MF6 | 326 | 2406 | 10434 |
| Indiranagar | MF-1F, MF-5, MF-6, V-MF6 | 326 | 1219 | 24480 |
| Halasuru | **none** | 0 | 1467 | 10093 |
| Trinity | **none** | 0 | 1319 | 15146 |
| Mahatma Gandhi Road | **none** | 0 | 1296 | 21286 |
| Cubbon Park | MF-8, MF-8A | 34 | 6736 | 15959 |
| Dr. B. R. Ambedkar Station, Vidhana Soudha | **none** | 0 | 2372 | 13653 |
| Sir M. Visvesvaraya Stn., Central College | **none** | 0 | 11378 | 14500 |
| Nadaprabhu Kempegowda Station, Majestic | **none** | 0 | 19588 | 33068 |
| Krantivira Sangolli Rayanna Railway Station | **none** | 0 | 2427 | 12576 |
| Magadi Road | **none** | 0 | 2929 | 8129 |
| Sri Balagangadharanatha Swamiji Station, Hosahalli | **none** | 0 | 4025 | 11514 |
| Vijayanagar | MF-12, MF-12A, MF-19, MF-47A | 245 | 3647 | 13162 |
| Attiguppe | MF-12, MF-12A, MF-16, MF-19 | 149 | 1944 | 9578 |
| Deepanjali Nagar | MF-12, MF-12A, MF-16, MF-16A, MF-19, MF-47A | 324 | 5626 | 4822 |
| Mysore Road | MF-12, MF-12A, MF-16, MF-16A, MF-19, MF-47A | 318 | 5183 | 7873 |
| Pantharapalya - Nayandahalli | MF-14A | 117 | 3682 | 2367 |
| Rajarajeshwari Nagar | MF-14A, MF-14VJ | 161 | 3713 | 6534 |
| Jnanabharathi | MF-39, MF-40, MF-40B | 269 | 3054 | 4939 |
| Pattanagere | MF-40B | 10 | 2148 | 7657 |
| Kengeri Bus Terminal | MF-34, MF-40B, MF-42 | 175 | 6018 | 7613 |
| Kengeri | **none** | 0 | 1937 | 6405 |
| Challaghatta | **none** | 0 | 2020 | 6616 |

#### Green Line

| Station | Feeder routes (GTFS, stop within 400 m) | MF trips/weekday | All bus trips/weekday | Metro boardings/weekday (Sep 2025) |
|---|---|---|---|---|
| Madavara | MF-51 | 24 | 1864 | 8242 |
| Chikkabidarakallu | MF-49 | 26 | 1629 | 4338 |
| Manjunathanagara | **none** | 0 | 1879 | 1239 |
| Nagasandra | **none** (MF-25 is listed for Nagasandra in the BMTC PDF; its stops in the GTFS are over 400 m away) | 0 | 1885 | 10900 |
| Dasarahalli | MF-23A, MF-23B, MF-23C, MF-23D, MF-23E, MF-27, MF-29, MF-30, MF-31 | 313 | 3759 | 11930 |
| Jalahalli | MF-23A, MF-23B, MF-23C, MF-23D, MF-23E, MF-24, MF-26, MF-27, MF-29, MF-30, MF-31, MF-32 | 460 | 6271 | 8224 |
| Peenya Industry | **none** | 0 | 2863 | 2652 |
| Peenya | **none** (MF-28 listed in the BMTC PDF) | 0 | 2996 | 4648 |
| Goraguntepalya | **none** | 0 | 4840 | 8195 |
| Yeshwantpur | **none** | 0 | 3586 | 13989 |
| Sandal Soap Factory | **none** | 0 | 1828 | 11232 |
| Mahalakshmi | MF-48 | 54 | 2809 | 9257 |
| Rajajinagar | MF-48 | 54 | 3791 | 11994 |
| Mahakavi Kuvempu Road | **none** | 0 | 1400 | 5966 |
| Srirampura | **none** | 0 | 1428 | 6417 |
| Mantri Square Sampige Road | MF-8A | 11 | 4812 | 16532 |
| Nadaprabhu Kempegowda Station, Majestic | **none** | 0 | 19588 | 33068 |
| Chickpete | MF-16 | 6 | 479 | 12416 |
| Krishna Rajendra Market | **none** (MF-16A listed in the BMTC PDF) | 0 | 6894 | 10379 |
| National College | **none** | 0 | 2023 | 14505 |
| Lalbagh | MF-16, MF-16A | 46 | 1139 | 6688 |
| South End Circle | **none** | 0 | 2425 | 9265 |
| Jayanagar | MF-17, MF-18 | 90 | 1329 | 13791 |
| Rashtreeya Vidyalaya Road | MF-12A, MF-17, MF-18, MF-19 | 108 | 1369 | 9084 |
| Banashankari | MF-12, MF-12A, MF-18, MF-19 | 294 | 7981 | 12226 |
| Jaya Prakash Nagar | MF-15 | 79 | 2164 | 10700 |
| Yelachenahalli | **none** | 0 | 2014 | 10472 |
| Konanakunte Cross | **none** (MF-20, MF-43, MF-43A listed in the BMTC PDF) | 0 | 2757 | 11886 |
| Doddakallasandra | **none** (MF-20 listed in the BMTC PDF, 4 trips in GTFS) | 0 | 1351 | 5600 |
| Vajarahalli | MF-14VJ | 44 | 1382 | 5887 |
| Thalaghattapura | MF-14A, MF-34 | 209 | 1737 | 3113 |
| Silk Institute | MF-36 | 11 | 1431 | 7848 |

#### Yellow Line

| Station | Feeder routes (GTFS, stop within 400 m) | MF trips/weekday | All bus trips/weekday | Metro boardings/weekday (Sep 2025) |
|---|---|---|---|---|
| Rashtreeya Vidyalaya Road | MF-12A, MF-17, MF-18, MF-19 | 108 | 1369 | 9084 |
| Ragigudda | MF-17 | 44 | 3160 | 2414 |
| Jayadeva Hospital | MF-18 (plus Pink Line routes MF-18J, MF-18JT, MF-18T from Nov 2026) | 46 | 4864 | 5212 |
| BTM Layout | **none** | 0 | 2926 | 3722 |
| Central Silk Board | MF-22HC, MF-5, MF-6, V-MF1C, V-MF6 | 499 | 5385 | 5282 |
| Bommanahalli | MF-22HC | 64 | 3930 | 4261 |
| Hongasandra | **none** | 0 | 2807 | 3165 |
| Kudlu Gate | MF-22E, MF-22EA | 50 | 3365 | 3647 |
| Singasandra | MF-22E, MF-22EA (plus MF-22HS from Nov 2026) | 50 | 3034 | 1486 |
| Hosa Road | MF-22E, MF-22EA, MF-22ET, MF-22K | 131 | 3489 | 3314 |
| Beratena Agrahara | MF-22ET, MF-22K | 81 | 2742 | 808 |
| Electronic City | MF-22ET, MF-22K | 81 | 3470 | 3639 |
| Infosys Foundation Konappana Agrahara | MF-22ET, MF-22K | 81 | 4081 | 6482 |
| Huskur Road | MF-22ET (one 6-trip variant) | 6 | 2361 | 2200 |
| Biocon Hebbagodi | **none** | 0 | 2186 | 1569 |
| Delta Electronics Bommasandra | MF-22D, MF-22G | 98 | 2661 | 6277 |

#### Pink Line (elevated section, open since 14 Nov 2026)

| Station | Feeder routes (GTFS, 9 Nov 2026) | Added 16 Nov 2026 (news) | MF trips/weekday (GTFS only) | All bus trips/weekday |
|---|---|---|---|---|
| Kalena Agrahara | MF-18, MF-22HC | | 58 | 1653 |
| Hulimavu | MF-18, MF-22HC | MF-22HS | 84 | 1875 |
| IIM Bangalore (Bilekahalli) | MF-18 | MF-18JP | 46 | 1996 |
| JP Nagar 4th Phase | MF-18 (MF-45 per Asianet) | MF-18JP | 46 | 2032 |
| Jayadeva Hospital | MF-18 | MF-18J, MF-18JT, MF-18T | 46 | 4864 |
| Tavarekere (S.G. Palya) | **none** | MF-18JT, MF-18T | 0 | 1676 |

Station markers for the app (ESTIMATE, Dec 2026): **feeder** at the 56 GTFS stations plus Tavarekere (S.G. Palya), 57 in all; **thin feeder** (under 20 feeder trips a day) at Seetharampalya, Hoodi, Pattanagere, Mantri Square Sampige Road, Chickpete, Silk Institute, Huskur Road; **no feeder** at the rest.

---

## 4. Current route list (BMTC table, about Dec 2025)

Full table: `feeders/bmtc_feeder_routes_dec2025.csv`. Source: [BMTC, Metro Feeder Service PDF](https://mybmtc.karnataka.gov.in/uploads/media_to_upload1765527688.pdf), linked from the BMTC "Metro Feeder Stationwise Route details" page. 68 rows, 229 schedules, 2,922 trips a day. "Schedules" = buses. Frequency is not printed; ESTIMATE from trips over about 16 service hours, both directions.

| Area (stations) | Routes (schedules / trips a day) |
|---|---|
| ORR east, KR Puram (Purple) | V-MF1C KR Puram-Central Silk Board via Marathahalli Bridge, Agara (22 / 146, Vajra AC); V-MF1D KR Puram-Sarjapura (3 / 10, Vajra); MF-1S KR Puram-Sarjapura via Dommasandra, Kodathi Gate (4 / 26) |
| Whitefield (Kadugodi, ITPL, Hope Farm, Sathya Sai, Nallurahalli, Kundalahalli) | MF-1G, MF-1GA ITPL loops (2 / 33 each); MF-1K Kadugodi-Kannamangala (3 / 60); MF-1KA Kadugodi-Khaji Sonnenahalli (8 trips); MF-3 Kadugodi-Marathahalli (7 / 88); MF-3A loop (2 / 54); MF-4 Kadugodi-Marathahalli via Varthur Kodi (4 / 18); MF-4A loop (2 / 17); MF-4B Kadugodi-Belikere (2 / 19); MF-10 Kadugodi-Tin Factory (1 / 16); MF-10A Kadugodi-Kittaganur (2 / 19); MF-11 Kadugodi-Tin Factory (4 / 49) |
| Hoodi, Baiyappanahalli, SV Road, Indiranagar, Cubbon Park, Mantri Square | MF-9 Hoodi-KR Puram (2 / 28); MF-2 Baiyappanahalli back gate-TC Palya (1 / 18); MF-7 Baiyappanahalli-Kanakagiri, Horamavu (1 / 18); MF-1F SV Road-Rameshnagara (3 / 53); MF-5 SMVT-SV Road-Indiranagar-Koramangala-Silk Board (25 / 233, the biggest ordinary feeder); V-MF6 SV Road-Silk Board (5 / 56, Vajra); MF-8 Cubbon Park loop (2 / 38); MF-8A Mantri Mall-Shivajinagar (1 / 6) |
| West Purple (Vijayanagar to Kengeri) | MF-12 Banashankari-Vijayanagar via Attiguppe, Deepanjali Nagar, Mysore Road (13 / 144); MF-45 Banashankari-Vijayanagar via Nagarabhavi (2 / 22); MF-47, MF-47A Mysore Road loops (3 / 12, 3 / 33); MF-14A RR Nagar-Thalaghattapura (8 / 136); MF-38 RR Nagar loop (1 / 12); MF-39 Jnanabharathi-Ramasandra (3 / 50); MF-40 Jnanabharathi-Ullal (4 / 116); MF-40B Jnanabharathi-Bharathnagar (1 / 20); MF-34 Kengeri-Thalaghattapura (5 / 82); MF-42 Kengeri-Tavarekere (Magadi Road) (5 / 64); MF-46 Kengeri loop (2 / 20); MF-36 Silk Institute-Kumbalagodu (1 / 18) |
| South Green (Lalbagh to Silk Institute) | MF-16A Shanthinagar loop via KR Market, Lalbagh (4 / 40); MF-17 Jayanagar-JP Nagar 8th Phase (2 / 33); MF-18 Banashankari-Koli Farm Gate (4 / 46); MF-19 RV Road-Vijayanagar (2 / 32); MF-15 JP Nagar-Jambusavari Dinne (4 / 76); MF-21 Banashankari-BTM Layout (2 / 15); MF-21BB Begur-Banashankari (1 / 16); MF-20 Konanakunte-Brigade Meadows (1 / 16); MF-43, MF-43A Konanakunte loops (1 / 10 each) |
| North Green (Jalahalli, Dasarahalli, Nagasandra, Peenya, Madavara, Chikkabidarakallu) | MF-23, 23A loops (1 / 14, 1 / 12); MF-23B Jalahalli-BEL Circle (8 / 76); MF-23C, 23D loops (3 / 24 each); MF-23E Jalahalli-MS Palya (3 / 48); MF-24 Jalahalli-Laggere (3 / 21); MF-26 Jalahalli-Chowdeshwarinagar (4 / 86); MF-27 Jalahalli-Makali (4 / 42); MF-28 Vidyaranyapura-Laggere (2 / 48); MF-29 Jalahalli-Madanayakanahalli (3 / 48); MF-30, MF-31 loops (2 / 20, 2 / 24); MF-32 Chikkabanavara-Laggere (1 / 12); MF-25 8th Mile-Thippenahalli via Nagasandra (3 / 102); MF-25A 8th Mile-Suvarna Nagar (1 / 16); MF-48 Nandini Layout-Navarang via Rajajinagar, Mahalakshmi (2 / 80); MF-49 Chikkabidarakallu-Acharya (1 / 26); MF-51 Madavara-Kadabagere Cross (2 / 26) |
| South-east, Yellow Line | MF-22 Electronic City Wipro Gate-Kodathi Wipro via Konappana Agrahara, Hosa Road, Kasavanahalli (2 / 16); MF-22D Anekal-Bommasandra (1 / 8); MF-22HC Hulimavu Gate-Silk Board via Bommanahalli (4 / 80) |

**ESTIMATE, frequency:** MF-5 233 trips over 16 h both ways is about one bus every 8 min each way; MF-12 about every 13 min; V-MF1C about every 13 min (TNM said every 5 min peak, 8 min off-peak at launch, [TNM, 2023-10-11](https://www.thenewsminute.com/karnataka/bmtc-launches-feeder-bus-services-from-kr-pura-metro-station-full-details)); most loops with 1-2 buses run every 30-60 min.

The BMTC HTML pages ([station-wise](https://mybmtc.karnataka.gov.in/new-page/Metro%20Feeder%20Stationwise%20Route%20details/en), [route-wise](https://mybmtc.karnataka.gov.in/new-page/Metro%20Feeder%20Route%20details/en)) carry a "Last Updated On: 23-11-2026" footer but list an older set (40 stations, 45 routes, no Yellow or Pink routes, and old numbers such as MF-1E KR Puram-Silk Board, MF-13, MF-14, MF-18A). Use the PDF and the GTFS instead.

---

## 5. Feeders by launch

### ORR / IT corridor, 11 Oct 2023

From KR Pura metro station, launched by the Transport Minister with B.PAC and WRI India's Personal2Public campaign. 38 buses (AC and non-AC) on four routes ([DH, 2023-10-12](https://www.deccanherald.com/india/karnataka/bengaluru/minister-flags-off-bmtcs-metro-feeder-services-to-it-corridor-2722797)):

| Route | Path | Buses |
|---|---|---|
| V-MF-1C | KR Pura metro-Central Silk Board via Mahadevapura, Marathahalli bridge, Kadubeesanahalli, Agara | 22 |
| MF-2 | KR Pura metro loop via Mahadevapura, Marathahalli bridge, Kundalahalli Gate, Graphite India, Garudacharapalya | 8 |
| MF-3 | Kadugodi-Marathahalli via Hope Farm, ITPL, Graphite India, AECS Layout | 4 |
| MF-4 | Kadugodi-Marathahalli via Hope Farm, Varthur Kodi, Siddapura | 4 |

Frequency at launch: every 5 min peak, 8-10 min off-peak ([TNM, 2023-10-11](https://www.thenewsminute.com/karnataka/bmtc-launches-feeder-bus-services-from-kr-pura-metro-station-full-details)). Traffic police reported about 20% less traffic at NGEF, Benniganahalli, Tin Factory and Lowry junctions in the first two days (DH, same). By Dec 2025 V-MF1C still had 22 buses and 146 trips; MF-2 had been renumbered to a Baiyappanahalli-TC Palya route and the KR Pura loop was gone.

Also Oct 2023: MF-21 Kuvempu Nagar (BTM Layout)-Banashankari via Madiwala Lake, JP Nagar 3rd Phase, Delmia Circle, 2 routes, 44 trips, for JP Nagar metro ([DH, 2023-10-29](https://www.deccanherald.com/india/karnataka/bengaluru/btm-layout-to-banashankari-bmtc-launches-new-metro-feeder-buses-2746622)).

### HSR Layout

- **HSR intra-layout loop (not an MF route, no metro stop):** 8 km loop through all HSR sectors from Agara, plus a 1.1 km extension to HSR-KEB junction (July 2025). Planned under DULT's Sustainable Mobility Accords (SuMA) with HSR Citizen Forum; DULT paid viability gap funding for 18 months. Started 1 Aug 2023 (earlier tries in 2015 and 2020 stopped). 8 buses (10 asked), 10 min peak target, fare from Rs 10, women free. About 300 riders a day at launch, "over 6,000 a day" and 1.8 lakh a month by Mar 2026 ([Citizen Matters, 2026-03-28](https://citizenmatters.in/hsr-feeder-bus-service-in-bengaluru-last-mile-connectivity/)). This is the best local evidence that a frequent, local, cheap loop fills up.
- **Yellow Line feeders into HSR / Haralur, 9 Mar 2026:** 8 buses on three routes from Hosa Road: a ring each way (Hosa Road, Central Prison, National Public School, Haralur, Haralur Cross, Agara, Parangipalya, Somasundarapalya, Kudlu Gate, Singasandra, Hosa Road), 6:00 am to 9:40 pm; and Hosa Road-Carmelaram via Doddakannelli, 6:00 am to 9:00 pm ([Nativeplanet, 2026-03-10](https://www.nativeplanet.com/news/bengaluru-bmtc-unveils-two-ring-feeder-routes-from-hosa-road-metro-to-nearby-localities-for-easier-f-019805.html); [Nativeplanet, 2026-03-11](https://www.nativeplanet.com/news/bengaluru-bmtc-launches-eight-feeder-buses-to-connect-hosa-road-singasandra-and-kudlu-gate-with-na-019827.html), which says 15-30 min at peak). The rings are **MF-22E and MF-22EA**: 3 buses at peak, 35-40 min gap, fare Rs 6 to Rs 25 before the Nov 2026 rise ([Nativeplanet, 2026-04-13](https://www.nativeplanet.com/news/bengaluru-metro-bengaluru-metros-feeder-buses-to-provide-accessibility-for-residents-of-haralur-020421.html)). GTFS (Nov 2026): MF-22E 31 weekday trips, MF-22EA 25.
- Residents asked for more feeders from Bellandur, HSR Layout, BTM Layout and Begur; Haralur, Kasavanahalli and Doddakannelli had no BMTC service at all (resident quoted in [DH, 2025-08-16](https://www.deccanherald.com/india/karnataka/bengaluru/yellow-line-commuters-unaware-of-feeder-buses-3683314)). A citizen rally for feeder use in HSR and Haralur ([DH, about Apr 2026](https://www.deccanherald.com/india/karnataka/bengaluru/citizens-rally-for-bmtc-feeder-bus-use-in-hsr-haralur-areas-3951559), not read).

### Yellow Line (opened 11 Aug 2025)

| Date | Routes | Detail | Source |
|---|---|---|---|
| 12 Aug 2025 | MF-22, MF-22A, MF-22B, MF-22C | 12 buses, 96 trips, for Hosa Road, Beratena Agrahara, Electronic City, Konappana Agrahara, Hebbagodi, Bommasandra. MF-22: Electronic City-Wipro Gate via Konappana Agrahara, Hosa Road, Kasavanahalli, Kaikondrahalli, Doddakannalli, 4 buses, 32 trips. MF-22A: Electronic City-Wipro Gate (Kodathi) via Huskur Gate, Chandapura Cross, 4 buses, 24 trips. MF-22B: Bommasandra loop via Thirupalya Cross, Wipro Gate, Konappana Agrahara, Hebbagodi, 2 buses, 20 trips. MF-22C: Konappana Agrahara loop, 2 buses, 20 trips. Office hours only (first 7:10-8:40 am, last 3:55-6:05 pm). | [DH, 2025-08-13](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-launches-12-feeder-buses-for-last-mile-links-on-yellow-line-3678164) |
| Aug 2025 | (use) | "On average, each 12-metre feeder bus saw fewer than 10 passengers"; many commuters did not know the buses existed; traffic makes it hard to stop at stations. | [DH, 2025-08-16](https://www.deccanherald.com/india/karnataka/bengaluru/yellow-line-commuters-unaware-of-feeder-buses-3683314) |
| 5 Jan 2026 | MF-22D and three others | MF-22D Anekal bus station-Bommasandra metro via Chikka Hegde Cross, Iggaluru, Chandapura; 34 departures listed, 5:35 am to 9:20 pm. | [DH, 2026-01-06](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-introduces-metro-feeder-buses-from-bommasandra-to-anekal-3852598); four services from Bommasandra per [Rail Analysis, 2026-01-08](https://railanalysis.in/metro/bmrcl-expands-yellow-line-capacity-with-new-train-and-dedicated-feeder-bus-services-to-ease-rush/). The other three (Jnanabharathi-Bharathnagar, KR Pura-Sarjapura, Tin Factory-Bidarahalli) are from a search summary only, **not confirmed**. |
| 9 Mar 2026 | MF-22E, MF-22EA, Hosa Road-Carmelaram | See HSR above. | Nativeplanet, 2026-03-10/11, 2026-04-13 |
| 6-7 Jul 2026 | 6 routes | Electronic City, Hosa Road, KR Pura, Benniganahalli. One named route: Electronic City Wipro Gate-Tin Factory (Benniganahalli metro) via Konappana Agrahara, Hosa Road, Haralur, Sarjapur Road Junction, Kadubeesanahalli, Marathahalli Bridge, Mahadevapura, KR Puram railway station; 5:30 am to 9:10 pm. In the GTFS this is **MF-22ET** (53 weekday trips). Others in GTFS that are not in the Dec 2025 PDF and fit this group: MF-22K (Electronic City-Kodathi Wipro via Hosa Road), MF-22G (Bommasandra-Dommasandra), MF-10B (Bidarahalli-Tin Factory). That match is my inference, **not confirmed**. Interval 30-40 min ([IBC World News, 2026-07-07](https://ibcworldnews.com/2026/07/07/metro-feeder-bus-services-launched-for-electronic-city-kr-pura/)). | [DH, 2026-07-09](https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-6-new-feeder-buses-to-link-e-city-wipro-gate-tin-factory-4067183); [Construction World, 2026-07-15](https://www.constructionworld.in/policy-updates-and-economic-news/six-metro-feeder-bus-services-launched-to-improve-connectivity/94339) |

Also: ELCITA (Electronic City Industrial Township Authority) runs a free weekday shuttle with BMTC from Electronic City and Konappana Agrahara stations to office campuses, 8 am to 8 pm (search summary of Republic World / Curly Tales, date not seen, **not confirmed**).

MF-22A, MF-22B and MF-22C are not in the Dec 2025 PDF or the Nov 2026 GTFS. They seem to have been replaced (MF-22G, MF-22K). Not confirmed.

### Pink Line (Kalena Agrahara-Tavarekere elevated, opened 14 Nov 2026)

Plan (12 Oct 2026): 5 routes, 30 buses, 415 trips, every 10 min; real-time BMTC arrival screens at Pink Line stations via an API link; 545 trips by 114 buses already run on routes beyond Kalena Agrahara on Bannerghatta Road ([DH, 2026-10-12](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-to-launch-5-dedicated-feeder-buses-for-pink-line-metro-stations-4179157)). Launched 16 Nov 2026 with 28 buses, 401 trips ([The Bengaluru Live, 2026-11-16](https://thebengalurulive.com/bmrcl-bmtc-introduce-28-metro-feeder-buses-on-five-routes-for-pink-line-stations/); [Asianet, 2026-11-17](https://newsable.asianetnews.com/karnataka-news/bengaluru-metro-pink-line-28-new-bmtc-feeder-buses-launched-check-routes-here-articleshow-uugz60g)):

| Route | Path (launch) | Buses | Trips a day (launch) | Plan in Oct (length, buses, trips) |
|---|---|---|---|---|
| MF-18J | Jayadeva Hospital metro-Uttarahalli via Delmia Circle, JP Nagar 6th Phase, Kadirenahalli Cross, Chikkallasandra | 7 | 126 | 9.5 km, 7, 85 |
| MF-18JT | Jayadeva Hospital metro loop via Dairy Circle, S.G. Palya, Tavarekere, BTM 16th Main | 3 | 53 | 6 km, 5, 75 |
| MF-18T | S.G. Palya (Tavarekere) metro ring via Carmel Convent, Jayanagar bus station, Banashankari, JP Nagar 6th Phase, Delmia, Jayadeva Hospital, Dairy Circle | 6 | 54 | 11 km, 6, 75 |
| MF-18JP | NS Palya (JP Nagar 4th Phase) metro ring via RV Dental College, Puttenahalli, Arekere Gate, Bilekahalli (IIMB) | 6 | 72 | 7.5 km, 6, 90 |
| MF-22HS | Hulimavu metro-Singasandra metro (Yellow Line) via Nyanappanahalli Cross, Begur Cross, Chikka Begur | 6 | 96 | 7 km, 6, 90 |

Existing routes that continue (Asianet, 2026-11-17): MF-22HC Hulimavu Gate-Silk Board; MF-18 Banashankari-Koli Farm Gate (serves Jayadeva Hospital, Hulimavu, Kalena Agrahara); MF-45 Anugraha Layout-Vijayanagar (serves the NS Palya area). A search summary gives these as 9 buses, 132 trips (**not confirmed**). No Pink Line feeder ridership found yet.

---

## 6. Plans

| Plan | Detail | Source (date) |
|---|---|---|
| **200 mini-buses for metro feeders** | 100 of 7 m + 100 of 11 m, non-AC, "capable of operating on CNG and diesel", conductor-less, digital tickets, NCMC tap-to-pay. For routes with no regular BMTC service, narrow roads, crowded areas linking homes to metro stations. Tender out. | [Construction World, 2026-11-30](https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/bmtc-invites-tenders-for-200-mini-buses-for-metro-feeder-services/101117); [MENAFN / Asianet, 2026-11-27](https://menafn.com/1112030737/Bengaluru-To-Get-200-New-BMTC-Mini-Buses-For-Last-Mile-Connectivity) (BS-VI diesel) |
| | Bids close 22 Dec 2026, open 2 Jan 2027 | search summary, **not confirmed** |
| | State approved 200 minibuses; likely 7 m and 9 m (since changed to 7 m and 11 m); routes not set, **DULT is studying which metro stations suit the service**; flat fares of Rs 5 or Rs 10 under consideration; at first with driver and conductor. Cabinet sanctioned 800 BS-VI diesel buses for Rs 304 crore, 200 of them for BMTC. | [TNM, 2026-10-16](https://www.thenewsminute.com/karnataka/tap-to-pay-flat-fares-and-mini-buses-bmtcs-plan-to-reach-bengalurus-narrow-lanes) |
| | "The state cabinet last week approved the procurement of 200 diesel buses" for compact 7 m feeders | [DH, 2026-10-12](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-to-launch-5-dedicated-feeder-buses-for-pink-line-metro-stations-4179157) |
| **"500 mini-buses, Rs 125 crore"** | **Not found.** Three searches found no source with 500 mini-buses or Rs 125 crore for feeders. Closest: an old DH piece on a budget giving BMTC Rs 125 crore (purpose not stated), and a Dec 2021 plan for 1,000 mini-buses of 20 seats at Rs 15-20 lakh each, Rs 150-200 crore ([TOI via inkl, 2021-12-27](https://www.inkl.com/news/bengaluru-bmtc-to-deploy-1-000-mini-buses-without-conductors-from-next-year)), which was never carried out. Treat the 500 / Rs 125 crore figure as unverified. | |
| Real-time bus arrivals at metro stations | BMTC-BMRCL API link; screens at Pink Line stations | [DH, 2026-10-12](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-to-launch-5-dedicated-feeder-buses-for-pink-line-metro-stations-4179157) |
| E-bus feeders (failed, then changed) | 120 midi e-buses (8-10 m) for feeder routes, funded by NCAP and the State Urban Transport Fund: tenders Dec 2023 and twice in Mar 2024; lowest bid Rs 86/km against Rs 40.01/km for 12 m Tata e-buses; scrapped. BMTC then looked at 148 more 12 m e-buses for feeders. Plan then: grow from 151 to 300 feeder services. | [DH, 2024-12-14](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-likely-to-run-full-length-e-buses-on-metro-feeder-routes-3317269) |
| Earlier mini-bus promises | 20 minibuses "soon" and 100 more under NCAP (Aug 2023), not seen in service | [DH, 2023-08-28](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-steps-up-to-fill-gaps-in-metro-last-mile-2662937) |
| 2023 joint survey (BMTC, BMRCL, DULT), DULT to pay VGF | New feeders planned for National College, Lalbagh, Hosahalli, Deepanjali Nagar, MG Road, Halasuru, Konanakunte Cross, Nagasandra. Routes: National College bus stop-metro via Basavanagudi; Lalbagh metro-Shanthinagar via RV Road; Shanthinagar-Lalbagh via Wilson Garden; Hosahalli loop via Chord Road, Magadi Road; Vijayanagar metro-Panchsheel Nagar/Sumanahalli; Deepanjali Nagar-Srinivasa Nagar; MG Road loop via Lavelle Road, St Mark's Road; Halasuru-Jayamahal via Cantonment, Coles Park; Konanakunte Cross-Jambusavari Dinne. By Nov 2026, only the Lalbagh / Shanthinagar (MF-16A) and Konanakunte (MF-43) ones appear; **MG Road, Halasuru, Hosahalli and National College still have no feeder in the GTFS.** | [DH, 2023-08-28](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-steps-up-to-fill-gaps-in-metro-last-mile-2662937) |
| ADB-funded metro Phase 2A/2B (ORR-Airport line) | Multimodal integration at stations: bus bays, two-wheeler and taxi stands, walkways, foot bridges; BMRCL began multimodal integration at Central Silk Board, Iblur, Marathahalli, KR Puram, Hebbal, Yelahanka and Veeranapalya (2021 report). Draft TOD policy: feeder bus catchment of 2 km. | [ADB results page](https://www.adb.org/results/improving-bengalurus-livability-through-transit-oriented-development) (not read); IISc 2021 report via search summary, **not confirmed**; WRI 2023 (section 7) citing ADB 2022 |
| BMRCL | "Depending on demand, additional feeder buses may be deployed and more routes introduced" (July 2026) | search summary of BMRCL release, **not confirmed** |
| GBA | No Greater Bengaluru Authority feeder plan found. | |

---

## 7. Studies of feeder use and last-mile gaps

| Study | Key numbers |
|---|---|
| **WRI India and Toyota Mobility Foundation, "Improving metro access in India: Evidence from three cities"**, working paper, July 2023 ([PDF](https://wri-india.org/sites/default/files/Improving%20metro%20access%20in%20India_%20Working%20Paper.pdf), [DOI](https://doi.org/10.46830/wriwp.23.00009)) | Bengaluru survey March 2023, 1,800 metro users at 6 stations (Banashankari, Baiyappanahalli, Cubbon Park, Indiranagar, Nayandahalli, Yeshwanthpur). Last-mile mode share, Bengaluru: walk/cycle 66%, shared low-capacity (informal shared autos) 9%, shared high-capacity (bus) 7%, regular auto 10%, own two-wheeler 6%, taxi 1% (Figure 7). Mean last-mile trip 2 km (median 1 km), mean cost Rs 13 (median Rs 0). Median access time 10 min, 75% within 19 min; few people use the metro if access takes over 20 min. Bengaluru has no shared-auto network, and "buses do not provide frequent or reliable last-mile connectivity from several metro stations". 61% of Bengaluru respondents had access to a vehicle. Women are more averse to waiting. |
| **WRI India, STAMP pilot, "Leveraging innovation for last-mile connectivity to mass transit"**, Transportation Research Procedia 41 (2019) 655-669 ([PDF](https://www.wricitiesindia.org/STAMP/sites/default/files/1-s2.0-S2352146519305319-main.pdf)) | Baiyappanahalli (then the Purple terminal), about 60,000 weekday footfalls, over 7,000 in the peak hour. Intercept survey of 1,000 metro users: **73% used buses for the last mile**, 16% walked, 7% auto/taxi, 5% own vehicle. 12-week pilot of new-mobility feeders (two feeder services, one parking). This was a terminal station with a big bus hub, so 73% is an upper bound. |
| **IIMB Working Paper 723, "A spatial decomposition-based framework for building last-mile connectivity ... Defining feeder networks for the metro rail in Bengaluru"**, Aug 2025 ([PDF](https://www.iimb.ac.in/sites/default/files/2025-08/WP%20No.%20723.pdf)) | The full planned metro network puts about 43% of 8.4 million people (Census 2011) within 1 km of a station, on 32% of the area. Ward centres are on average 1.39 km from the nearest station (range 0-5.5 km). The method finds **245 last-mile stops** and a feeder network for **92 stations** (63 stations with a network of at least two stops, 29 with one). With feeders, walkable coverage of metro plus feeder rises to **93% of people and 89% of the area**. Sub-zone centroids are about 359 m from the nearest BMTC stop. Example sub-zones for Nagasandra: Dodda Bidarakallu (3.9 km, 32,467 people), Bagalakunte (0.9 km, 30,820), Chokkasandra (0.8 km, 23,065). |
| **IISc Sustainable Transportation Lab, Yellow Line report**, June 2026 ([PDF](https://civil.iisc.ac.in/~ashishv/beta/banner/6143661cfe154857ef7956c86b159b6a26.pdf), not read, bad certificate) | Phone survey of 150 people about 6 months after opening; 83% willing to switch from private vehicles; poor last-mile links and weak footpaths are main barriers. Search summary only, **not confirmed**. |
| **CSTEP**, route integration and metro impact studies, about 2020 ([PDF 1](https://cstep.in/drupal/sites/default/files/2020-06/1_Route_Integration_KEA_Addressed.pdf), [PDF 2](https://cstep.in/drupal/sites/default/files/2020-06/1_Impact%20of%20Metro%20on%20Bus%20Ridership_KEA_Addressed.pdf); both now 404) | Survey at 12 metro stations, 2,431 respondents, willingness to use feeders, feeder routes proposed for four stations. Search summary only, **not confirmed**. |
| WRI 2016 survey | 70% of potential metro users named poor first- and last-mile links as a reason for not using it (quoted in the WRI 2023 paper, original not read). |
| Yellow Line feeder use, Aug 2025 | Under 10 passengers per 12 m bus on average in the first week ([DH, 2025-08-16](https://www.deccanherald.com/india/karnataka/bengaluru/yellow-line-commuters-unaware-of-feeder-buses-3683314)). |
| HSR loop (SuMA) | 300 a day at launch (Aug 2023) to over 6,000 a day (Mar 2026), with 8 buses ([Citizen Matters, 2026-03-28](https://citizenmatters.in/hsr-feeder-bus-service-in-bengaluru-last-mile-connectivity/)). |
| History | Feeders lost Rs 2.5 crore in 6 months with 85 buses (2016-17) and a projected Rs 16 crore a year with 200 buses ([DH, 2017-06-23](https://www.deccanherald.com/india/karnataka/bengaluru/metro-feeder-buses-bleed-bmtc-2011143)). In 2017-18 BMTC cut feeders for low demand (Bangalore Mirror 2017, Deccan Chronicle 2018, cited in the WRI 2023 references, not read). |

---

## 8. Machine-readable data

| Dataset | URL | Licence | Contents | Notes |
|---|---|---|---|---|
| **BMTC GTFS (community, Vonter)** | Repo: https://github.com/Vonter/bmtc-gtfs ; GTFS: https://raw.githubusercontent.com/Vonter/bmtc-gtfs/main/gtfs/bmtc.zip (93 MB zip, 477 MB unzipped); CSVs of routes, stops, aggregated stops; GeoJSON of routes and stops | **ODbL 1.0** (attribution + share-alike for a public adapted database); "some individual contents ... under copyright by BMTC" | Feed version 2026-11-09, valid to 2027-11-09. 5,063 routes, 10,128 stops, 69,642 trips, shapes, calendar, fares (refetched after the Nov 2026 fare rise). Scraped from the Namma BMTC 2.0 app. | Only routes with live tracking; app timetables are known to be inaccurate; arrival times interpolated where missing. Also listed in the Mobility Database as a community feed ([mdb-2595](https://mobilitydatabase.org/feeds/gtfs/mdb-2595)). If the public altmetro site ships a derived feeder table, ODbL share-alike and attribution apply. |
| **BMTC Metro Feeder PDF** | https://mybmtc.karnataka.gov.in/uploads/media_to_upload1765527688.pdf | Government site, no licence stated | 67 numbered routes: from, to, metro stations, via, schedules, trips, all departure times | Saved and typed up in `feeders/`. Live tracking of feeders: http://mfs.mybmtc.com/indexmfs.php (not opened). |
| **OpenCity "BMTC Bus Stops and Routes Map by Ward"** | https://data.opencity.in/dataset/bus-stops-and-routes-map-by-ward | **CC BY-SA** (as listed in CKAN) | Per assembly constituency: KML of stops and routes, CSV of stops with number of trips. Updated 2026-03-03. | Opened through the Helm browser and the CKAN API on 2026-12-02; files not downloaded. |
| OpenCity "Bengaluru Bus Stops and Routes" | https://data.opencity.in/dataset/bengaluru-bus-stops-and-routes | none stated | BMTC stops 2012 (CSV), stop locations KML and route lines KML (updated 2026-02-27) | |
| OpenCity "Bengaluru Public Transport Infrastructure" | https://data.opencity.in/dataset/bengaluru-public-transport-infrastructure | none stated | Depots, Majestic platforms, old 2010-2016 stop and route tables | Old. |
| OpenCity "BMTC Operation and Performance Data" | https://data.opencity.in/dataset/bmtc-operation-performance-data | "Other (Public Domain)" | CSV 2012-2026 (updated 2026-07-06) and BMTC performance indicator PDFs to 2025-26 | bmtc.md said this was blocked; it opened through the Helm browser on 2026-12-02. |
| TUMI data hub, GTFS Bengaluru | https://hub.tumidata.org/dataset/gtfs-bengaluru | "not specified" (search summary) | 2013 BMTC GTFS | Too old. |

No official BMTC GTFS was found.

---

## 9. Where new feeders would help (for the app)

Method (ESTIMATE): stations with high metro boardings and no or thin feeder service in the Nov 2026 GTFS. Central stations (Majestic, MG Road, Trinity, Vidhana Soudha, City Railway Station, KR Market, Chickpete, National College, South End Circle) have dense ordinary bus service and short walks, so a missing "MF" label there matters less. Use the all-bus trips column to tell them apart.

| Station | Line | Weekday boardings (Sep 2025) | Feeder (Nov 2026) | All bus trips within 400 m | Why a feeder could help |
|---|---|---|---|---|---|
| Garudacharpalya | Purple | 9,016 | none | 1,068 | Whitefield Road; ORR tech parks and Doddanekundi to the south have no metro feeder. The Oct 2023 MF-2 KR Pura loop that served it was dropped. |
| Singayyanapalya | Purple | 8,468 | none | 1,068 | Same corridor; Mahadevapura and Doddanekundi. |
| Seetharampalya, Hoodi | Purple | 10,591, 7,542 | MF-9 only, 18 trips | 35, 553 | Very few buses of any kind near Seetharampalya in the GTFS. Brookefield, ITPL Main Road. |
| Konanakunte Cross | Green | 11,886 | none in GTFS within 400 m (MF-20 has 4 trips; MF-43, MF-43A are in the PDF only, 10 trips each) | 2,757 | Big station, thin loops. Planned in 2023 to Jambusavari Dinne. |
| Yelachenahalli | Green | 10,472 | none | 2,014 | Kanakapura Road; Uttarahalli and Kumaraswamy Layout. |
| Nagasandra | Green | 10,900 | none within 400 m (MF-25 near) | 1,885 | Terminal for years; IIMB paper shows large sub-zones (Dodda Bidarakallu 32,467 people at 3.9 km, Bagalakunte 30,820). |
| Sandal Soap Factory, Yeshwantpur, Goraguntepalya | Green | 11,232, 13,989, 8,195 | none | 1,828-4,840 | Yeshwantpur and Goraguntepalya have railway and Tumakuru Road buses; Sandal Soap Factory links to Malleswaram west and Subramanyanagar. |
| Kengeri, Challaghatta | Purple | 6,405, 6,616 | none | 1,937, 2,020 | West end; Challaghatta is the terminal. Kengeri satellite town and Kumbalgodu industrial area. |
| BTM Layout, Hongasandra | Yellow | 3,722, 3,165 | none | 2,926, 2,807 | Residents asked for BTM and Begur feeders (DH 2025-08-16). MF-22HS (Nov 2026) now runs Hulimavu-Begur-Singasandra, close to Hongasandra's east side. |
| Biocon Hebbagodi, Huskur Road | Yellow | 1,569, 2,200 | none / thin | 2,186, 2,361 | Low boardings; office shuttles (ELCITA) partly cover this. |
| Mantri Square Sampige Road, Chickpete | Green | 16,532, 12,416 | MF-8A 11 trips, MF-16 6 trips | 4,812, 479 | High boardings, almost no feeder. |
| Pattanagere, Silk Institute | Purple, Green | 7,657, 7,848 | 10-11 trips | 2,148, 1,431 | Thin service at busy outer stations. |
| Haralur, Kasavanahalli, Doddakannelli, Bellandur (areas) | to Yellow (Hosa Road, Kudlu Gate) | | MF-22E/EA every 35-40 min | | Residents say these areas had no BMTC service at all (DH 2025-08-16); IIMB-style sub-zones would sit here. |

Useful facts for scoring a candidate feeder:
- People rarely use the metro if access takes over 20 min; median access is 10 min (WRI 2023).
- A typical ordinary feeder fare is now Rs 10-15 for 1-4 km (GTFS fares, Nov 2026); women ride free on non-AC buses.
- A feeder bus in BMTC terms is one 12 m bus making 12-18 trips a day (Dec 2025 PDF: 2,922 trips / 229 schedules = 12.8 trips per bus; Pink Line: 401 / 28 = 14.3).
- Cost Rs 70/km and earnings Rs 42/km (2023): every feeder needs about Rs 28/km support unless riders rise.

---

## 10. Suggested model inputs

| Input | Value | Basis |
|---|---|---|
| Feeder routes / buses / trips (Dec 2026) | about 76 / about 280 / about 3,500 a day | DH 2026-10-12 + Pink Line 2026-11-16 (ESTIMATE) |
| Stations with a feeder (open network) | 57 of 88 open stations (56 in the GTFS within 400 m, plus Tavarekere) | this file, section 3 |
| Feeder riders | about 1.2-1.5 lakh boardings a day | DH 2025-08-13 (>1.2 lakh) plus growth (ESTIMATE) |
| Share of metro users who arrive by bus | 7% (WRI 2023, 6 stations) to 73% (Baiyappanahalli terminal, 2019). **Use about 10-15% at ordinary stations, 30-50% at bus-hub terminals** | WRI 2023, WRI 2019 (ESTIMATE for the split) |
| Walk share of metro access | about 65% | WRI 2023 |
| Access time limit | median 10 min, 75th percentile 19 min; drop-off above 20 min | WRI 2023 |
| Feeder headway | 10 min (Pink Line plan) to 30-40 min (Yellow Line, July 2026) | DH 2026-10-12; IBC 2026-07-07 |
| Trips per feeder bus per day | 13-14 | BMTC PDF Dec 2025; Pink Line Nov 2026 |
| Ordinary feeder fare | min Rs 10; Rs 10-15 for 1-4 km; Vajra feeder min Rs 20 | Vonter GTFS fares, Nov 2026 |
| Mini-bus feeders | 200 (100 × 7 m, 100 × 11 m), tender Nov-Dec 2026, earliest service mid-2027 (ESTIMATE) | Construction World 2026-11-30 |
