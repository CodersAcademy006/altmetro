# Bengaluru Suburban Rail (BSRP): sourced research for the simulator

Research date: 2026-12-01. Web research plus the official DPR PDF. Builds on `future-lines.md` section E (not repeated).
Every row has a source link (link list at the end). "derived" = my arithmetic from sourced numbers. "not found" = I searched and found no published figure.
Name note: 2026 K-RIDE papers call the project "Bengaluru Suburban Transport Project (BSTP)" and the agency signs as "K-RIDE / Bi-RIDE". [samparka]

Main primary sources: the RITES DPR ("Feasibility Study for Bengaluru Suburban Rail Corridors, Final Report, July 2019", 460 pages, on kride.in) [dpr], K-RIDE's July 2026 newsletter [samparka], K-RIDE's May 2026 rolling stock note [kride-rs], and the K-RIDE MD interview of Jan 2026 [dh-int].

---

## 0. Numbers I would put in the model

| Parameter | Value | Source |
|---|---|---|
| Lines | C1 Sampige, C2 Mallige, C3 Parijaata, C4 Kanaka | [wiki] |
| Route km | C1 41.4 (+ 8.5 airport branch); C2 25.01; C3 35.52; C4 46.24 (DPR) or 46.88 (2025-26 contracts) | [dpr] [dh-air] [dh-int] |
| Stations | C1 15 (+ 4 on airport branch, 2 of them future); C2 12; C3 14; C4 19 | [dpr] [samparka] [dh-air] |
| Target opening | C2 Dec 2028; C4 Mar or Jun 2029; C1 and C3 Mar 2030 | [dh-int] |
| Peak gap at opening | C1 10 min; C2 15; C3 20; C4 15 | [dpr] Table 8.6 |
| Off-peak gap at opening | C1 12 to 30 min; C2, C3, C4 20 to 60 min | [dpr] Tables 8.7 to 8.10 |
| Peak gap in 2041 | C1 6.7; C2 8.6; C3 12; C4 10 min | [dpr] |
| Service hours | 05:00 to 24:00 | [dpr] |
| Cars per train | 6 at start, 9 later (205 m platforms) | [dpr] [dh-int] |
| Train capacity | 6 cars: 2,256 at 6 standees/m2 (1,603 at 4/m2); 9 cars: 3,384 | [dpr] |
| Speed | top 90 km/h; schedule speed 33 km/h (30 s dwell) | [dpr] |
| Fare | DPR table Rs 13 to Rs 100 (2025 prices; mean about Rs 36 per trip, derived). Sanction rule: fare "comparable to Bengaluru Metro" (metro now Rs 11 to Rs 95) | [dpr] [cm-fare] [dh-mfare] |
| Capital cost | Rs 15,767 cr sanctioned (2020); Rs 16,876 cr revised (Jan 2026); K-RIDE now quotes Rs 23,342 cr; airport link Rs 4,100 cr on top | [swa-15767] [dh-cost] [samparka] [dh-air] |
| DPR ridership | 9.84 lakh trips/day (2025), 13.41 (2031), 17.60 (2041) | [dpr] |
| Reality check | Namma Metro reached only about 30% of its own DPR ridership (CAG 2026, see `model-parameters.md`) | [print-cag] |

---

## 1. Corridors

### 1a. Summary per corridor

| Item | C1 Sampige | C2 Mallige | C3 Parijaata | C4 Kanaka | Source |
|---|---|---|---|---|---|
| Ends (2026) | KSR Bengaluru - Devanahalli, branch to KIA terminal | Benniganahalli - Chikkabanavara (+ 625 m spur to Soladevanahalli depot) | Kengeri - Whitefield | Heelalige - Rajanukunte | [dh-air] [samparka] |
| Ends (DPR 2019) | same; airport link 5.5 km | Baiyappanahalli Terminal - Chikkabanavara | same | same | [dpr] |
| km, DPR 2019 | 41.40 | 25.01 | 35.52 (18.47 new + 17.05 on SWR quadrupled lines) | 46.24 | [dpr] |
| km, EIA Mar 2024 | 41.43 + 5.95 airport | 28.72 | 35.52 | 47.74 | [eia24] |
| km, 2025-26 | 49.9 incl. 8.5 km airport link | 25.01 | 35.52 | 46.88 | [dh-int] [dh-air] |
| Elevated / at-grade km, DPR | 18.98 / 22.42 | 12.905 / 12.105 | 10.40 / 8.07 + 17.05 | 13.29 / 32.95 (DPR ch. 12 says 15.23 / 31.01) | [dpr] |
| Elevated / at-grade km, later | airport link 5.5 at grade + 3.5 underground | 8.02 / 17.55 | not found | 8.96 / 37.92 (L&T contract) | [dh-air] [samparka] [tmrg] |
| Stations, DPR | 15 (8 elevated, 7 at grade) | 14 (6 / 8) | 14 (4 / 10) | 19 (4 / 15) | [dpr] |
| Stations, 2026 | 15 + 4 airport branch | 12 | 14 (alignment approved "as per DPR") | 19 | [dh-air] [samparka] [dh-int] |
| Status, late 2026 | Approved. Railways approved alignment (Jan 2026); land acquisition about 1 year; main civil tender (C1A, Jul 2024) not awarded as of Jan 2026 | Under construction | Approved, no civil work. State finance dept put C1 + C3 on hold (Feb 2026); Bi-RIDE board approved phased work on all DPR works incl. airport link (Jul 2026) | Under construction | [dh-air] [oi-feb26] [samparka] |
| Physical progress | none on main works (some works at Yeshwanthpur, Lottegollahalli, Hebbal) | about 30% (Jan 2026) | none | about 10% (Jan 2026) | [dh-int] [dh-cost] |
| Land | joint survey under way (Sep 2026), acquisition about 1 year | complete | joint survey under way (Sep 2026) | 43 of 57 acres (Jul 2026), "final stages" | [ua] [dh-int] [samparka] [nk-c4] |
| Target opening | Mar 2030 | Dec 2028 (Chikkabanavara - Yeshwanthpur first) | Mar 2030 | Mar or Jun 2029 | [dh-int] [ua] |
| Cost per corridor | not published (airport link Rs 4,100 cr) | not published | not published | not published | [dh-air] [kride-ar25] |

Whole project progress: 19.95% physical, 20.66% financial (Jul 2026). [samparka]

### 1b. Contractors (late 2026)

| Corridor | Package | Contractor | Value | Date | Source |
|---|---|---|---|---|---|
| C2 | C2A: 8 stations, Benniganahalli to Mathikere | NCC | Rs 501.25 cr incl. GST, 24 months | 31 Dec 2024 | [samparka] |
| C2 | C2B: 4 stations, Yeshwanthpur to Chikkabanavara + 500 m viaduct | Cemindia (ex ITD Cementation) | Rs 525.52 cr incl. GST, 24 months | 23 Apr 2025 | [samparka] |
| C2 | Pkg 1: 7.795 km viaduct Benniganahalli - Shettyhalli, 1.1 km rail-over-road double-decker, Mathikere double-decker station | Cemindia | Rs 665.61 cr excl. GST, 24 months | LoA 29 Oct 2026 | [oi-c2] |
| C2 | Pkg 2 (11.57 km at grade, Benniganahalli - Hebbal) and Pkg 3 (5.8 km at grade, Yeshwanthpur - Chikkabanavara) | PJB Engineers and PJB-CVCC JV (split not found) | Pkg 3: Rs 106.29 cr, 18 months | Pkg 3 LoA 13 Apr 2026 | [oi-c2] [samparka] |
| C2 | Track | Rahee Infratech | not found | 2025 | [tmrg] |
| C2 + C4 | Soladevanahalli depot (26 acres) | tender | Rs 200.03 cr excl. GST | bids closed 12 Aug 2026 | [samparka] |
| C4 | C4A: 9 stations, Heelalige - Kaggadasapura | RVNL - Rithwik JV | Rs 554.46 cr, 24 months | Feb 2025 | [bs-rvnl] |
| C4 | C4B: 9 stations, Channasandra - Rajanukunte | NCC | Rs 580.74 cr | 2025 | [mrt-ncc] |
| C4 | Pkg 1: Benniganahalli - Jakkur, 6.2 km at grade + 3.6 km viaduct | RNS Infrastructure - Gayatri Projects JV | Rs 342 cr, 24 months | LoA 29 Oct 2026 | [nk-c4] |
| C4 | Pkg 2: Heelalige - Bellandur, 12.6 to 13 km at grade | RNS Infrastructure | Rs 169 cr, 18 months | late 2026 | [nk-c4] [samparka] |
| C4 | 2 more civil packages; 2 level-crossing packages (Rs 59.6 cr, Rs 49.6 cr) | not awarded / tendered May 2026 | | | [nk-c4] [samparka] |
| C2 + C4 | Original civil contracts | L&T, exited (termination letter 31 Jul 2025, claims Rs 505 cr) | C4 contract was Rs 1,040 cr (2023) | | [dh-lt] [dh-cost] [wiki] |

### 1c. Station lists

Columns: km = DPR chainage. Platform = DPR type. "IR" = existing Indian Railways station. Boardings = DPR 2025 daily boardings, both directions (DPR Tables 2-16 to 2-19). Metro "name match" = a Namma Metro station with the same locality name exists or is planned; no interchange has been announced and the walking distance is not checked.

**C1 Sampige (DPR list; still the 2026 main line)**

| # | Station | km | Platform | Boardings 2025 | Links | Source |
|---|---|---|---|---|---|---|
| 1 | KSR Bengaluru City | 0.00 | elevated, IR | 34,181 | C3; Purple (KSR City metro) and Majestic (Purple + Green) next door | [dpr] |
| 2 | Srirampura (future) | 1.45 | elevated, new | 14,880 | Green (Srirampura) | [dpr] [wiki-s] |
| 3 | Malleswaram | 2.85 | elevated, IR | 34,015 | none listed | [dpr] |
| 4 | Yeshwanthpur | 5.74 | elevated, IR | 34,785 | C2; Green (Yeshwanthpur); planned 5-storey hub | [dpr] [nk-19] [wiki-m] |
| 5 | Muthyalanagar | 8.32 | elevated, new | 32,587 | none listed | [dpr] |
| 6 | Lottegollahalli | 10.02 | elevated (C2 above at level 2), IR | 50,290 | C2 in DPR; not in C2's 2026 list | [dpr] [samparka] |
| 7 | Kodigehalli | 12.78 | at grade, IR | 32,563 | name match: Blue Line 2B Kodigehalli | [dpr] [blue] |
| 8 | Judicial Layout | 14.96 | at grade, new | 48,146 | | [dpr] |
| 9 | Yelahanka | 18.38 | elevated, IR | 43,741 | C4; name match: Blue 2B Yelahanka | [dpr] [blue] |
| 10 | Nitte Meenakshi | 21.33 | at grade, new | 15,193 | | [dpr] |
| 11 | Bettahalasuru | 26.12 | at grade, IR halt | 2,364 | name match: Blue 2B Bettahalasur (station uncertain) | [dpr] [blue] |
| 12 | Doddajala | 30.07 | at grade, IR | 21,609 | name match: Blue 2B Doddajala | [dpr] [blue] |
| 13 | Airport Trumpet | 34.22 | at grade, new | 7,099 | airport branch leaves "ahead of Trumpet Interchange" | [dpr] [dh-air] |
| 14 | Airport KIADB | 36.15 | at grade, new | 18,660 | | [dpr] |
| 15 | Devanahalli | 41.40 | elevated, IR | 17,268 | Akkupete depot nearby | [dpr] [samparka] |
| A1 | BK Halli (future) | branch | at grade | not in DPR | | [dh-air] |
| A2 | KIADB Aerospace Park | branch | at grade | not in DPR | | [dh-air] |
| A3 | Airport City (future) | branch | underground | not in DPR | Blue (Airport City, at grade) | [dh-air] |
| A4 | Airport Terminal (between T1 and T2) | branch end | underground | not in DPR | Blue (KIAL Terminals) | [dh-air] |

C1 DPR boardings total 407,382.

**C2 Mallige (2026 list of 12, with DPR stations that dropped out)**

| # | Station | km | Platform (DPR; 2026) | Boardings 2025 | Links | Source |
|---|---|---|---|---|---|---|
| - | Baiyappanahalli Terminal (DPR start; line now starts at Benniganahalli) | 0.00 | at grade, new | 13,180 | | [dpr] [wiki-m] |
| 1 | Benniganahalli | not in DPR C2 | 2026: elevated interchange | in C4 row | C4; Purple (Benniganahalli); suburban track runs below the Blue Line viaduct | [samparka] [dh-int] [wiki-m] |
| 2 | Kasturi Nagar | 1.14 | at grade, new | 12,903 | Blue (Kasturi Nagar) | [dpr] [wiki-m] |
| 3 | Seva Nagar | 3.16 | elevated, new | 16,212 | | [dpr] |
| 4 | Banaswadi | 4.17 | elevated, IR | 11,109 | | [dpr] |
| - | Kaveri Nagar (future; not in 2026 list) | 5.47 | at grade | 23,381 | | [dpr] |
| 5 | Nagawara | 7.17 | at grade, new | 34,576 | Pink (end station) + Blue (Nagawara) | [dpr] [wiki-m] |
| 6 | Kanaka Nagar | 8.69 | at grade, new | 13,586 | | [dpr] |
| 7 | Hebbal | 11.63 | elevated, IR | 11,142 | Blue; Orange + Red planned; K-RIDE plans "direct integration" | [dpr] [samparka] [wiki-m] |
| - | Lottegollahalli (DPR C1/C2 interchange; not in 2026 list) | 14.35 | elevated level 2 | 14,015 | C1 | [dpr] |
| 8 | Mathikere (new in 2025 plan; double-decker over a road flyover on Mohan Kumar Road) | not in DPR | 2026: elevated | not in DPR | | [samparka] [oi-c2] |
| 9 | Yeshwanthpur | 17.135 | elevated, IR; 2026: elevated interchange | 36,003 | C1; Green | [dpr] [samparka] |
| - | Jalahalli (future; not in 2026 list) | 20.24 | at grade | 20,403 | | [dpr] |
| 10 | Shettyhalli | 21.46 | at grade, new | 34,511 | | [dpr] [samparka] |
| 11 | Myadarahalli | 23.75 | at grade, new | 14,572 | | [dpr] [samparka] |
| 12 | Chikkabanavara | 25.01 | elevated, IR | 16,579 | spur to Soladevanahalli depot | [dpr] [samparka] |

C2 DPR boardings total 272,174 (includes the dropped stations). K-RIDE names Benniganahalli, Hebbal and Yeshwanthpur as the metro / IR / bus integration points. [samparka]

**C3 Parijaata (DPR list; Railways approved the alignment "as per the DPR")**

| # | Station | km | Platform | Boardings 2025 | Links | Source |
|---|---|---|---|---|---|---|
| 1 | Kengeri | 0.00 | elevated, IR | 32,154 | Purple (Kengeri, about 500 m away) | [dpr] [dh-2020] |
| 2 | RV College (future) | 1.95 | at grade, new | 18,602 | | [dpr] |
| 3 | Jnanabharathi | 3.65 | at grade, IR | 18,674 | Purple (Jnanabharathi) | [dpr] [dh-2020] |
| 4 | Nayandahalli | 4.75 | at grade, IR | 13,434 | Purple (Nayandahalli) | [dpr] [dh-2020] |
| 5 | Krishnadevaraya | 7.55 | at grade, IR halt | 7,929 | | [dpr] |
| 6 | Jagajeevanram Nagar | 9.15 (derived; DPR text has a typo) | at grade, new | 10,526 | | [dpr] |
| 7 | KSR Bengaluru City | 12.11 | elevated, IR | 27,851 | C1; Purple; Majestic | [dpr] |
| 8 | Kumara Park | 13.95 | elevated, new | 19,356 | | [dpr] |
| 9 | Bengaluru Cantonment | 16.90 | elevated, IR | 20,513 | Pink (Cantonment). Railways built a suburban terminal here (5 platforms, 5 stabling lines) | [dpr] [dh-int] [dh-2020] |
| 10 | Bengaluru East | 19.17 | at grade on SWR quadrupled line | 17,893 | | [dpr] |
| 11 | Baiyappanahalli | 23.28 | at grade, SWR line | 7,723 | Purple (Baiyappanahalli) | [dpr] [dh-2020] |
| 12 | Krishnarajapuram | 25.87 | at grade, SWR line | 12,740 | Purple + Blue (KR Puram) | [dpr] [dh-2020] |
| 13 | Hoodi | 30.65 | at grade, SWR line | 8,680 | name match: Purple Hoodi | [dpr] |
| 14 | Whitefield | 35.52 | at grade, SWR line | 1,124 | Purple (Whitefield / Kadugodi) | [dpr] [dh-2020] |

C3 DPR boardings total 217,198.

**C4 Kanaka (2026 list of 19)**

| # | Station | km | Platform DPR; 2026 | Boardings 2025 | Links | Source |
|---|---|---|---|---|---|---|
| 1 | Heelalige | 0.00 | elevated; at grade | 4,617 | | [dpr] [samparka] |
| - | Bommasandra (future; not in 2025-26 packages) | 1.48 | at grade | 4,415 | | [dpr] |
| 2 | Singena Agrahara | 3.00 | at grade; at grade | 3,636 | | [dpr] [samparka] |
| 3 | Huskur | 5.00 | at grade; at grade | 14,066 | | [dpr] [samparka] |
| 4 | Ambedkar Nagar | 9.00 | at grade; at grade | 9,666 | | [dpr] [samparka] |
| 5 | Carmelaram | 10.40 | at grade (IR); at grade | 33,561 | Wikipedia marks Red Line (planned) | [dpr] [wiki-k] |
| 6 | Bellandur Road | 13.69 | at grade (IR halt); at grade | 15,395 | name match: Blue 2A Bellandur | [dpr] [blue] |
| 7 | Marathahalli | 15.85 | at grade; elevated | 19,856 | name match: Blue 2A Marathahalli | [dpr] [samparka] [blue] |
| 8 | Doddanekundi | not in DPR | 2026: at grade | not in DPR | Blue 2A Doddanekundi (Wikipedia marks interchange) | [samparka] [wiki-k] |
| 9 | Kaggadasapura | 20.70 | at grade; at grade | 23,254 | | [dpr] [samparka] |
| 10 | Benniganahalli | 22.65 | at grade; elevated interchange (built under C2A) | 12,703 | C2; Purple (Benniganahalli) | [dpr] [samparka] |
| 11 | Channasandra | 24.45 | elevated (IR); at grade | 22,392 | Wikipedia marks Blue, but no Blue station has this name (unverified) | [dpr] [wiki-k] |
| 12 | Horamavu | 26.10 | at grade; at grade | 31,196 | name match: Blue 2B Horamavu | [dpr] [blue] |
| 13 | Hennur | 27.66 | at grade; elevated | 46,517 | | [dpr] [samparka] |
| 14 | Thanisandra | 30.96 | at grade; at grade | 50,820 | | [dpr] [samparka] |
| 15 | R.K. Hegde Nagar | 32.64 | at grade; elevated | 31,020 | | [dpr] [samparka] |
| 16 | Jakkur | 33.91 | at grade; at grade | 8,885 | name match: Blue 2B Jakkur Cross | [dpr] [blue] |
| 17 | Yelahanka | 37.825 | elevated (IR); elevated | 16,212 | C1; name match: Blue 2B Yelahanka | [dpr] [samparka] |
| 18 | Muddanahalli | 42.73 | at grade; at grade | 8,317 | | [dpr] [samparka] |
| 19 | Rajanukunte | 46.24 | elevated (IR); at grade | 6,585 | | [dpr] [samparka] |

C4 DPR boardings total 363,113. BMRCL and K-RIDE held joint inspections (2026) on linking C4 with the "proposed Metro Airport Alignment". [samparka]
K-RIDE says the network will connect with 17 metro stations and 22 railway stations [nk-19]; the 2020 sanction story said "at least 10 metro stations" [dh-2020].

---

## 2. Planned service

### 2a. DPR train plan (6-car trains, 6 standees/m2)

| Corridor | Year | Peak gap (min) | Off-peak gap (min) | Trains per direction per day | Capacity (pphpd) | Peak demand (PHPDT) | Source |
|---|---|---|---|---|---|---|---|
| C1 | 2025 | 10 | 12 to 30 | 75 | 13,548 | 11,775 | [dpr] |
| C1 | 2031 | 8.6 | 10 to 30 | 88 | 15,806 | 13,750 | [dpr] |
| C1 | 2041 | 6.7 | 8.6 to 20 | 111 | 20,322 | 19,135 | [dpr] |
| C2 | 2025 | 15 | 20 to 60 | 47 | 9,032 | 9,009 | [dpr] |
| C2 | 2031 | 12 | 15 to 30 | 65 | 11,290 | 10,923 | [dpr] |
| C2 | 2041 | 8.6 | 10 to 30 | 88 | 15,806 | 13,858 | [dpr] |
| C3 | 2025 | 20 | 30 to 60 | 38 | 6,774 | 6,442 | [dpr] |
| C3 | 2031 | 15 | 20 to 60 | 47 | 9,032 | 7,951 | [dpr] |
| C3 | 2041 | 12 | 15 to 30 | 65 | 11,290 | 10,289 | [dpr] |
| C4 | 2025 | 15 | 20 to 60 | 47 | 9,032 | 7,646 | [dpr] |
| C4 | 2031 | 10 | 12 to 30 | 75 | 13,548 | 11,919 | [dpr] |
| C4 | 2041 | 10 | 12 to 30 | 75 | 13,548 | 13,527 | [dpr] |

- Peak hours in the hourly plan: 08:00 to 10:00 and 17:00 to 19:00. Each corridor runs on its own (no through running). [dpr]
- DPR summary: "initial operations will be with 6 car rake with a headway varying from 12 minutes to 20 minutes". [dpr]
- No 2025-26 official timetable or frequency plan found.

### 2b. Trains, speed, hours

| Item | Value | Source |
|---|---|---|
| Train type | broad-gauge "metro type" EMU, 3.66 m wide, AC, 25 kV AC; DPR suggested BEML RS-13 type | [dpr] [kride-rs] |
| Basic unit | 3 cars: motor + trailer + motor; 3, 6, 9-car trains | [dpr] |
| Seats | motor car 50 + 2 wheelchair; driving trailer 43 + 2 wheelchair | [dpr] |
| Capacity, 3 / 6 / 9 cars | 4 per m2: 802 / 1,603 / 2,405; 6 per m2: 1,128 / 2,256 / 3,384; 7 per m2: 1,291 / 2,582 / 3,874 | [dpr] |
| Cars at opening | 6 on all corridors (earlier plan was 3), 9 later; platforms 205 m (some shorter) | [dh-int] |
| Top speed | 90 km/h design (track and train); acceleration 0.82 m/s2; braking 1.0 m/s2 | [dpr] |
| Average speed | 33 km/h schedule speed with stops; 30 s dwell; 6 min turnaround | [dpr] |
| Average speed (other) | "operational speed 35 km/h" | [tmrg] |
| End-to-end time (derived, 33 km/h) | C1 75 min (91 min on the 49.9 km airport route); C2 45; C3 65; C4 84 | derived from [dpr] |
| Hours | 05:00 to 24:00 (19 h); 00:00 to 05:00 for maintenance | [dpr] |
| Signalling | ETCS Level 2 on all corridors, replacing the earlier CBTC plan | [samparka] |
| Fleet need (DPR) | 51 trains / 306 cars (2025); 65 / 390 (2031); 78 / 468 (2041), incl. 5% + 10% spares | [dpr] |
| Rolling stock, 2020 plan | lease 306 AC coaches via PPP for 30 years (Rs 2,854 cr) | [swa-15767] |
| Rolling stock, lease tender | 264-coach lease tender cancelled | [tmrg] |
| Rolling stock, now | buy, not lease. Estimate Rs 4,270.3 cr, state and Railways pay half each | [dh-int] |
| ICF order | work order 6 May 2026: 153 AC coaches, Rs 1,513.75 cr; supply to start within 18 months (about Nov 2027, derived) | [kride-rs] |
| ICF MoU | signed 1 Sep 2026 for 51 three-car rakes; reported value Rs 1,565 cr | [mrn-icf] |
| Fleet gap (derived) | 153 cars = 25 six-car trains, half the DPR need for 2025 demand | derived from [kride-rs] [dpr] |
| Depots | Soladevanahalli (C2 + C4); Akkupete near Devanahalli; DPR's Jnanabharathi depot dropped | [samparka] [wiki] |
| Level crossings | about 24 to be removed; on C4, 11 removed by raising the railway | [nk-19] [samparka] |

---

## 3. Fares

### 3a. DPR fare table (year 2025 prices, +10% every 2 years) and trip length mix

| km | <3 | 3-6 | 6-9 | 9-12 | 12-15 | 15-18 | 18-21 | 21-24 | 24-27 | 27-30 | 30-33 | 33-36 | 36-39 | 39-42 | 42-45 | 45-48 | 48-51 | 51-54 | 54-57 | 57-60 | 60-63 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Fare Rs ([dpr] Table 11.25) | 13 | 20 | 27 | 29 | 33 | 37 | 43 | 47 | 51 | 53 | 60 | 63 | 67 | 71 | 73 | 80 | 83 | 87 | 91 | 93 | 100 |
| Trips % 2025 ([dpr] Table 11.24) | 3.48 | 12.85 | 18.36 | 18.11 | 14.14 | 8.81 | 6.96 | 2.31 | 1.38 | 2.94 | 0.99 | 1.30 | 0.74 | 1.10 | 1.19 | 1.79 | 1.04 | 0.76 | 0.74 | 0.62 | 0.38 |

- Mean trip about 15.1 km (2025) and 16.4 km (2041); mean fare about Rs 35.7 per trip (all derived from the two rows above). This reproduces the DPR fare-box of Rs 1,281 cr for 2025 (9.84 lakh x 365 x Rs 35.7, derived check). [dpr]
- The DPR demand model priced suburban rail at "modified" BMTC bus fare levels, not metro fares. [dpr] section 2.4.1
- Sanction letter, 21 Oct 2020: "KRIDE shall have the autonomy in fare fixation, and the fare will be kept comparable to Bengaluru Metro." BMRCL had asked for this in a 3 Jun 2020 letter. (RTI papers quoted by Citizen Matters.) [cm-fare]
- Budget 2020 speech: fares "based on the Metro model". [swa-15767]
- K-RIDE MD, Jan 2026: fares and revenue sharing "will be decided at the government level when the entire infrastructure is ready". [dh-int]
- Published BSRP fare table for opening: not found.
- Namma Metro from 9 Feb 2026: Rs 11 minimum, Rs 95 maximum, 5% automatic yearly rise. [dh-mfare]

### 3b. Indian Railways fares today (Railway Board fare table from 1 Jul 2025)

| Distance | 2nd class ordinary, non-suburban (MEMU / DEMU around Bengaluru) | 2nd class suburban (Mumbai, Chennai, Kolkata EMU) | AC EMU suburban, basic fare | Source |
|---|---|---|---|---|
| 10 km | Rs 10 | Rs 5 | Rs 29 | [ir-fare] |
| 25 km | Rs 10 | Rs 10 | Rs 56 | [ir-fare] |
| 50 km | Rs 15 | Rs 15 | Rs 90 | [ir-fare] |

- July 2025 revision: no change to suburban fares; 2nd class ordinary unchanged up to 500 km. 2nd class monthly season ticket base fare Rs 100 at 10 km. [ir-fare]
- Rs 10 minimum fare on non-suburban trains since 20 Nov 2015. [bs-min10]
- Mail/express 2nd class has a 50 km minimum charge (Rs 30 base). [ir-fare] After COVID, passenger trains were renamed "express specials" and charged more; Railways restored pre-COVID ordinary fares on 27 Feb 2024. [wire-fare]
- Commuter reports, Sep 2025: Malleswaram - Chikkabanavara by MEMU Rs 10 (15 min); Bellandur - Yeshwanthpur Rs 10. [asianet-memu]

---

## 4. Ridership forecast (DPR, 2019)

| Corridor | Trips/day 2025 | 2031 | 2041 | Boardings/day 2025 | PHPDT 2025 / 2031 / 2041 | Source |
|---|---|---|---|---|---|---|
| C1 KSR - Devanahalli | 282,154 | 378,901 | 536,046 | 407,382 | 11,775 / 13,750 / 19,135 | [dpr] |
| C2 Baiyappanahalli - Chikkabanavara | 203,317 | 266,316 | 341,561 | 272,174 | 9,009 / 10,923 / 13,858 | [dpr] |
| C3 Kengeri - Whitefield | 164,180 | 219,644 | 271,906 | 217,198 | 6,442 / 7,951 / 10,289 | [dpr] |
| C4 Heelalige - Rajanukunte | 334,724 | 476,304 | 611,005 | 363,113 | 7,646 / 11,919 / 13,527 | [dpr] |
| Total | 984,374 | 1,341,165 | 1,760,518 | 1,259,867 (derived sum) | | [dpr] |

- 2051: 23.11 lakh/day. Horizon year 2041. Four-step model, 198 urban + 17 airport-area + 10 external zones; study area population about 120 lakh (2018). [dpr]
- Boardings are about 1.28 per trip (derived): transfers between corridors.
- Where riders come from, 2025 ("with" minus "without" project): bus 350,951 (35.7%), two-wheeler 345,917 (35.1%), car 143,790 (14.6%), auto 143,717 (14.6%) (shares derived). Metro trips were held fixed in this model. [dpr] Table 11.8
- Trips per route km per day, 2025 (derived): C1 6,815; C2 8,129; C3 4,622; C4 7,239.
- Other figures: "close to 10 lakh passengers daily" [dh-cost]; K-RIDE MD cites an IISc projection of up to 19 lakh/day "by 2027" if all corridors open [nk-19]. These do not match the DPR years.

---

## 5. Phase 2 and the circular railway

### 5a. Phase 2 (146 km)

| Line | From - To | km | Source |
|---|---|---|---|
| Sampige | Devanahalli - Chikkaballapur | 18 | [dh-ph2] |
| Mallige | Chikkabanavara - Kunigal | 50 | [dh-ph2] |
| Mallige | Chikkabanavara - Dobbaspet | 36 | [dh-ph2] |
| Parijaata | Kengeri - Hejjala | 11 | [dh-ph2] |
| Kanaka | Heelalige - Anekal Road | 11 | [dh-ph2] |
| Kanaka | Rajanukunte - Oddarahalli | 20 | [dh-ph2] |

- Status: K-RIDE asked SWR in Sep 2024 for leave to do a pre-feasibility study; no reply by Jan 2025. [dh-ph2]
- Status 2026: K-RIDE MD: "Fresh origin-destination surveys are needed to assess demand"; "different options are being looked into". No newer status found. [dh-int]
- SWR earlier rejected a 452 km Phase 2 (Kolar, Tumakuru/Magadi, Mysuru, Bangarpet, Hosur, Gauribidanur), citing its own circular railway and doubling plans. [dh-ph2]

### 5b. Circular railway (SWR, not K-RIDE)

| Date | What happened | Source |
|---|---|---|
| 27 Nov 2023 | Railway Minister announces 287 km ring: Nidavanda - Doddaballapur - Devanahalli - Malur - Heelalige - Hejjala - Solur - Nidavanda; Rs 7 cr for a feasibility study; at least 2 tracks, electrified | [dh-287] |
| 1 Jul 2024 | Rs 23,000 cr; final location survey near done; DPR in preparation; MEMU/DEMU services planned | [swa-23k] |
| 8 Jan 2025 | BSRP's 6 end stations to link to it; DPR "expected this year" | [dh-ph2] |
| 7 Jun 2025 | About 271 km in 3 stretches: Nidavanda - Doddaballapur - Devanahalli - Malur; Malur - Anekal - Hejjala; Hejjala - Solur - Nidavanda. About 2,500 acres. Centre to pay all. Survey done, "challenges" found | [dh-271] |
| 31 Oct 2025 | MoS Railways V Somanna: "currently not feasible"; first estimate Rs 65,000 cr, could near Rs 1 lakh cr with land | [oi-oct25] |
| 2026 | no update found | |

---

## 6. Commuter rail around Bengaluru today

| Item | Value | Source |
|---|---|---|
| Services, 2020 | about 100 services incl. 30 MEMU and 44 DEMU | [iih] |
| Riders, 2020 | about 2 lakh short-distance commuters/day | [iih] |
| Gaps | "in some cases there is a gap of almost 3 hours between two trains" (2020) | [iih] |
| Routes | from Bengaluru to Hosur, Dharmapuri, Jolarpettai, Tumakuru, Marikuppam (KGF), Bangarpet, Hindupur, Mysuru, Kolar, Kuppam, Hassan | [wiki] |
| New MEMUs, Sep 2024 | Yeshwanthpur - Tumakuru 100 min (return 85 min); Yeshwanthpur - Hosur 105 min (return 115 min); 8 cars; 6 days a week; Banaswadi - Tumakuru weekly | [dh-memu3] |
| Average speed (derived) | Yeshwanthpur - Tumakuru 64.0 km: 38 to 45 km/h; Yeshwanthpur - Hosur 64.7 km: 34 to 37 km/h (distances from the RITES 2012 table) | [dh-memu3] [wiki] |
| Train length | MEMUs in Bengaluru division at least 12 cars from Jan 2025 | [dh-memu12] |
| Track works by K-RIDE | Baiyappanahalli - Hosur doubling (48 km): 14 km open (Feb 2023, Nov 2025), rest targeted Nov 2026 to Mar 2027. Yeshwanthpur - Channasandra doubling (21.7 km): Dec 2026 to Mar 2027 | [samparka] |
| 2025-26 official count of services and riders | not found | |

---

## 7. Benchmarks

| System | Route km | Riders/day | Trains/day | Riders per route km (derived) | Note | Source |
|---|---|---|---|---|---|---|
| Hyderabad MMTS | 90 (lead) or 123.52 (infobox) | 2.2 lakh (Oct 2019); 70,000 (Apr 2022); under 50,000 (Apr 2024); about 60,000 (Dec 2025) | about 80 run (Dec 2025) of 133 | about 500 to 670 | uncertain timings, cancellations; fare under Rs 10 for 20 km | [wiki-mmts] [tt-mmts] |
| Chennai suburban | 509.71 (true suburban) | 11.8 lakh (2017); 25 lakh (2020); "around 12 lakh" (2025 quote) | 700 (2019 CMP); Beach - Tambaram 244 | about 2,300 to 4,900 | peak 24,000 pphpd on Beach - Tambaram | [wiki-chn] [dte-chn] |
| Chennai MRTS | 24.245, 21 stations | 1 lakh to 2 lakh (sources differ) | 140 | about 4,100 to 8,200 | elevated line | [wiki-mrts] [dte-chn] |
| Mumbai suburban | about 450 | 75 lakh (lead); 61.95 lakh (2022-23) | 2,342 | about 13,800 to 16,700 | average 35 km/h, top 110 km/h | [wiki-mum] |
| Kolkata suburban | 1,501 | 35 lakh (2017-18) | 1,511 (2014-15) | about 2,300 | average 45 km/h, top 100 km/h | [wiki-kol] |
| BSRP DPR 2025 (for scale) | 148.17 | 9.84 lakh | 414 (both directions) | about 6,600 | DPR forecast, not actual | derived from [dpr] |

---

## 8. Energy

| Item | Value | Source |
|---|---|---|
| BSRP DPR energy bill (traction + non-traction) | Rs 157.48 cr (2025), Rs 239.79 cr (2031), Rs 442.83 cr (2041); tariff Rs 5.25 per kVAh in 2019, +5% a year | [dpr] |
| BSRP energy per car-km (derived) | about 6.5 kVAh per car-km in 2025 (about 8.8 if the tariff did not rise before 2025); about 5.2 in 2041. Includes station power. Uncertain | derived from [dpr] |
| BSRP DPR O&M | Rs 1,124 cr in 2025 (staff 173, maintenance 168, energy 157, train lease 403 + upkeep 127 + GST); about Rs 330 per car-km (derived). Staff 12 per km | [dpr] |
| Indian EMU / MEMU spec | max service speed 110 km/h; regenerated energy at least 23% of powering energy | [rdso] |
| Indian EMU regen, measured | three-phase EMUs regenerate about 30% and met that norm in 7 zones incl. SWR; locomotives only 12% to 13% | [cag6] |
| Metro, per train-km | Mumbai Metro Line 1: 29.73 down to 23.99 kWh per train-km (4-car trains) | [fpj-m1] (from `traffic-pollution.md`, not re-checked) |
| Metro, per passenger-km | Delhi Metro traction about 0.041 kWh/pkm (derived) | [teri] (from `model-parameters.md`) |
| kWh per train-km or car-km for Indian EMU/MEMU, Delhi Metro or Namma Metro (official) | not found | |

---

## 9. Public debate

For suburban rail (or against metro instead):
- Tejasvi Surya, BJP MP, 17 Nov 2025: a Tumakuru metro is "an urban planning nightmare... this is what we have suburban trains for"; metro averages about 34 km/h, so 60 km takes as long as a bus. [dh-tejasvi]
- Satya Arikutharam, mobility analyst, Nov 2025: a metro with stops every 2 km is too slow for Tumakuru; RRTS or suburban rail fits better. [oi-tum]
- Rajkumar Dugar, Citizens for Citizens, Nov 2024: scrapping C3 is "flawed"; C3 links C1 at Majestic, C2 at Benniganahalli and SWR stations; BSRP platforms take 9 cars against the metro's 6. [ie-c3]
- Dattatraya Devare, Citizen Matters, Mar 2025: the 2020 sanction tied fares to metro fares, so the cheaper DPR fares were "scuttled". [cm-fare]
- Prakash Mandoth, Bengaluru Metro and Suburban Passengers' Association, Nov 2023: the circular railway is of little use unless it connects to BSRP. [dh-287]

Against, or problems:
- V Somanna, MoS Railways, Nov 2024: C3 has an "almost similar alignment" to the Purple Line; C1 and C3 "on the back burner"; K-RIDE lacks the capacity for them. [ie-c3]
- L&T, 2025: after 22 months only 12.83 km (49.44%) of the work front was given, in "unworkable fragmented stretches"; claims Rs 505 cr. K-RIDE reply: termination is illegal; L&T wanted price revisions and a switch from EPC to item rates; 84% of the C2 front was given. [dh-cost] [dh-lt]
- Union Government (Lok Sabha, 2026): delay is mainly because Karnataka has not acquired private land or transferred state land. [mrn-icf]
- Indian Railways issues: a Sep 2023 Railways decision to keep space for quadrupling pushed the alignment out 4.6 m (7.5 more acres); slow SWR approval of alignment drawings; defence land missed in the feasibility study. [oi-feb26]
- Karnataka finance dept, Feb 2026: put C1 and C3 on hold because land cost rose from Rs 1,470 cr (DPR) to about Rs 5,000 cr. [oi-feb26]
- BMRCL, 3 Jun 2020 letter: suburban fares should match metro fares, and K-RIDE should not borrow from the metro's lenders (ADB, JICA). [cm-fare]
- Rajkumar Dugar, Sep 2026: trains may take over 2 years to arrive, so finished stations could sit idle. [ua]

---

## 10. Conflicts and gaps

Conflicts:
- Network length: 148.17 km sanctioned [mrn-icf] [samparka]; 149 km [dh-int]; 149.348 km [tmrg]; 159.36 km [eia24]; 160.457 km [wiki].
- Station count: 62 incl. 5 repeated (DPR) [dpr]; 57 [dh-2020] [nk-19]; 64 [tmrg]; 69 [wiki].
- Cost: Rs 18,600 cr (Budget 2020) [swa-15767]; "around Rs 19,000 cr" at approval [dh-2020]; Rs 15,767 cr sanctioned [swa-15767]; Rs 16,876 cr (Jan 2026) [dh-cost]; Rs 23,342 cr, said to be the Oct 2020 Railways approval, in K-RIDE's 2026 papers [samparka] [nk-19]. What the Rs 23,342 cr includes: not found.
- DPR cost detail: Rs 14,615.26 cr incl. GST excl. land; land + R&R Rs 1,470 cr; completion cost Rs 15,415 cr without rolling stock + Rs 2,785 cr rolling stock (June 2019 base, 5% escalation). [dpr]
- C4 elevated split: 13.29 / 32.95 vs 15.23 / 31.01 inside the DPR; 9.48 / 38.27 [eia24]; 8.96 / 37.92 [tmrg].
- Airport link: 8.5 km, but its parts (5.5 at grade + 3.5 underground) add to 9.0 km. [dh-air]
- L&T exit: termination letter received 31 Jul 2025 [dh-lt]; "August 2025" [oi-oct25].
- C4 land: 43 of 57 acres acquired (Jul 2026) [nk-c4]; another report says a corridor had 7.8 of 57 acres [mrn-icf].
- ICF order value: Rs 1,513.75 cr [kride-rs] vs Rs 1,565 cr [mrn-icf].

Not found:
- 2025-26 official frequency or timetable plan (only the 2019 DPR).
- Final fare table (only the DPR table and the "comparable to metro" rule).
- Cost per corridor (only the airport link).
- Progress per corridor after Jan 2026.
- Station coordinates.
- Who will run the trains (K-RIDE or SWR) and how revenue is shared.
- Status of SWR's Cantonment - Whitefield quadrupling, which C3's eastern 17 km depends on (not checked).
- Updated C1 and C3 station lists beyond the airport branch.
- 2025-26 count of MEMU/DEMU services and riders around Bengaluru.
- Official kWh per train-km or car-km for Indian EMUs or Namma Metro.
- Circular railway status in 2026; Phase 2 status beyond "needs fresh surveys".

---

## Sources

[dpr]: https://kride.in/wp-content/uploads/2021/09/Detailed-Project-Report-BSRP.pdf
[eia24]: https://kride.in/wp-content/uploads/2024/06/Executive-Summary-of-EIA.pdf
[samparka]: https://kride.in/wp-content/uploads/2026/08/SAMPARKA-JULY-2026-ISSUE-VOL-11-ENGLISH-1.pdf
[kride-rs]: https://kride.in/wp-content/uploads/2026/05/MEDIA-COVERAGE-REPORT-ROLLING-STOCK.pdf
[dh-int]: https://www.deccanherald.com/india/karnataka/bengaluru-suburban-rail-revival-new-k-ride-chief-lays-out-timelines-3873802
[dh-air]: https://www.deccanherald.com/india/karnataka/bengaluru/railways-okays-rs-4100-crore-suburban-rail-link-to-bengaluru-airport-deadline-set-to-2030-3871701
[dh-cost]: https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-suburban-rail-work-crawls-but-cost-zooms-by-rs-1k-cr-3849906
[oi-c2]: https://www.oneindia.com/bengaluru/bengaluru-suburban-rail-project-4-stations-on-25-km-mallige-line-see-construction-progress-8248629.html
[nk-c4]: https://newskarnataka.com/bengaluru/bengaluru-suburban-rail-corridor-4-gets-%e2%82%b9511-crore/01112026/
[mrn-icf]: https://metrorailnews.in/51-trains-for-bengaluru-suburban-rail/
[ua]: https://urbanacres.in/bengaluru-suburban-rail-gains-speed-but-trains-remain-a-risk/
[tmrg]: https://themetrorailguy.com/kride-bengaluru-suburban-rail-project-route-map-fares-tenders-status-updates/
[oi-feb26]: https://www.oneindia.com/bengaluru/bsrp-delay-bengaluru-suburban-rail-project-picks-up-pace-126-km-citywide-network-completion-delayed-7991699.html
[nk-19]: https://newskarnataka.com/bengaluru/bengaluru-suburban-rail-to-serve-19-lakh-daily/28022026
[bs-rvnl]: https://www.business-standard.com/markets/capital-market-news/rvnl-spurts-as-jv-bags-loa-worth-rs-554-cr-125021900234_1.html
[mrt-ncc]: https://metrorailtoday.com/news/ncc-bags-58074-cr-civil-contract-for-nine-stations-on-bengaluru-suburban-rail-project
[dh-lt]: https://www.deccanherald.com/india/karnataka/k-ride-calls-out-lt-for-violating-agreement-3663119
[ie-c3]: https://indianexpress.com/article/cities/bangalore/bengaluru-suburban-railway-project-9692659/
[dh-2020]: https://www.deccanherald.com/india/karnataka/bengaluru/centre-approves-bengaluru-suburban-rail-project-898773.html
[swa-15767]: https://swarajyamag.com/news-brief/finance-ministry-clears-revised-rs-15767-cr-bengaluru-suburban-rail-project-306-ac-coaches-to-be-leased-via-ppp-mode
[cm-fare]: https://citizenmatters.in/opinion-namma-metro-fare-hike-is-by-design-rather-than-compulsion/
[dh-mfare]: https://www.deccanherald.com/india/karnataka/bengaluru/pay-rs-1-5-more-for-bengaluru-metro-rides-from-february-9-3886552
[ir-fare]: https://www.staffnews.in/wp-content/uploads/2025/07/Basic-Rail-Fare-Chart-CC-11-of-2025.pdf
[bs-min10]: https://www.business-standard.com/article/pti-stories/minimum-train-fare-increased-from-rs-5-to-rs-10-115111701151_1.html
[wire-fare]: https://thewire.in/government/passenger-trains-express-railway-fares
[asianet-memu]: https://newsable.asianetnews.com/karnataka-news/bengaluru-memu-train-malleswaram-chikkabanavara-suburban-rail-articleshow-mo6t0kd
[dh-ph2]: https://www.deccanherald.com/india/karnataka/bengaluru/146-km-phase-2-planned-for-bengaluru-suburban-railway-project-3345612
[dh-287]: https://www.deccanherald.com/india/karnataka/bengaluru/at-287-km-bengaluru-to-get-indias-largest-circular-railway-2786968
[swa-23k]: https://swarajyamag.com/infrastructure/bengaluru-to-get-287-km-long-circular-rail-network-worth-rs-23000-crore-dpr-in-works
[dh-271]: https://www.deccanherald.com/india/karnataka/bengaluru/bengalurus-circular-railway-project-will-span-nearly-271-km-v-somanna-3576069
[oi-oct25]: https://www.oneindia.com/bengaluru/fresh-assessment-finds-287-kilometre-bengaluru-circular-rail-project-too-expensive-to-build-7903473.html
[iih]: http://indiainfrahub.com/featured/explained-union-budget-approves-bengaluru-suburban-rail-network-heres-all-about-the-critical-project/
[dh-memu3]: https://www.deccanherald.com/india/karnataka/bengaluru/three-memu-trains-to-boost-connectivity-to-tumakuru-hosur-3207059
[dh-memu12]: https://www.deccanherald.com/india/karnataka/bengaluru/memu-trains-in-bengaluru-division-to-have-at-least-12-coaches-3381341
[wiki]: https://en.wikipedia.org/wiki/Bengaluru_Suburban_Railway
[wiki-s]: https://en.wikipedia.org/wiki/Sampige_line
[wiki-m]: https://en.wikipedia.org/wiki/Mallige_line
[wiki-k]: https://en.wikipedia.org/wiki/Kanaka_line
[blue]: https://en.wikipedia.org/wiki/Blue_Line_(Namma_Metro)
[wiki-mmts]: https://en.wikipedia.org/wiki/Hyderabad_Multi-Modal_Transport_System
[tt-mmts]: https://telanganatoday.com/hyderabad-mmts-losing-ridership
[wiki-chn]: https://en.wikipedia.org/wiki/Chennai_Suburban_Railway
[dte-chn]: https://www.downtoearth.org.in/air/how-india-moves-chennais-suburban-trains-affordable-save-time-but-havent-eased-congestion
[wiki-mrts]: https://en.wikipedia.org/wiki/Chennai_Mass_Rapid_Transit_System
[wiki-mum]: https://en.wikipedia.org/wiki/Mumbai_Suburban_Railway
[wiki-kol]: https://en.wikipedia.org/wiki/Kolkata_Suburban_Railway
[rdso]: https://rdso.indianrailways.gov.in/uploads/2025-05-09-Draft%20Addendum%20corrigendum%205_%20with%20Specification%20RDSO_PE_SPEC_EMU_0163(Rev%203)%20(1).pdf
[cag6]: https://cag.gov.in/uploads/download_audit_report/2024/Report-No.-6-of-2024-English,-Union-Government-(Railways)Digitally-signed-066b4b9529c0039.73417482.pdf
[fpj-m1]: https://www.freepressjournal.in/amp/mumbai/maha-mumbai-metro-achieves-13-reduction-in-power-consumption-saves-1279-crore
[teri]: https://teriin.org/sites/default/transport/Per_passenger_emission_in_Delhi_Different_Modes.pdf
[print-cag]: https://theprint.in/india/cag-flags-planning-land-acquisition-and-low-ridership-issues-in-bangalore-metro-phases-1-2/3011012/
[dh-tejasvi]: https://www.deccanherald.com/india/karnataka/bengaluru/is-it-the-right-option-building-metro-from-bengaluru-to-tumakuru-is-urban-planning-nightmare-tejasvi-surya-3800648
[oi-tum]: https://www.oneindia.com/bengaluru/bengaluru-tumakuru-metro-project-advances-56-6-km-green-line-to-serve-nelamangala-dobbspet-7920071.html

Source dates: dpr Jul 2019; eia24 Mar 2024; samparka Jul 2026 (published Aug 2026); kride-rs May 2026; dh-int 25 Jan 2026; dh-air 23 Jan 2026; dh-cost 3 Jan 2026; oi-c2 2 Nov 2026; nk-c4 1 Nov 2026; mrn-icf 2 Sep 2026; ua 7 Sep 2026; tmrg page updated 30 Jun 2025; oi-feb26 7 Feb 2026; nk-19 28 Feb 2026; bs-rvnl 19 Feb 2025; dh-lt 3 Aug 2025; ie-c3 27 Nov 2024; dh-2020 7 Oct 2020; swa-15767 29 Jun 2020; cm-fare 14 Mar 2025; dh-mfare 4 Feb 2026; ir-fare 30 Jun 2025; bs-min10 17 Nov 2015; wire-fare 27 Feb 2024; asianet-memu 2 Sep 2025; dh-ph2 8 Jan 2025; dh-287 27 Nov 2023; swa-23k 1 Jul 2024; dh-271 7 Jun 2025; oi-oct25 31 Oct 2025; iih 1 Feb 2020; dh-memu3 26 Sep 2024; dh-memu12 31 Jan 2025; tt-mmts 7 Apr 2024; dte-chn 21 May 2025; dh-tejasvi 17 Nov 2025; oi-tum 18 Nov 2025. Wikipedia pages read 1 Dec 2026.

## Official K-RIDE papers on cost (checked 2026-12-02)

Read: K-RIDE 24th Annual Report 2024-25 [kride-ar25], Bi-RIDE 4th Annual Report 2024-25 [biride-ar25], the DPR cost chapter (Tables 0.16, 0.17, 11.2, 11.3) [dpr], and the K-RIDE newsletter Samparka, July 2026 [samparka].

- **No cost for each corridor is published.** The annual report, the newsletter and the DPR give only the whole project. The DPR gives unit rates (for example Rs 39.60 crore per route km of viaduct and Rs 10 crore per route km at ground level for alignment and formation; per station, track, power and signal rates) but no corridor table.
- **K-RIDE annual report 2024-25:** "Original Cost: 15,767 Cr + additional cost for Rolling stock (on PPP)"; "The total cost of the BSRP project is Rs.15767 Crore". The leasing tender for trains failed; on 04.12.2024 GoK gave in-principle approval to buy them on equity: Rs 4,270 crore, GoK share Rs 2,135 crore. Sanctioned by GoI through the Ministry of Railways on 21.10.2020. Physical progress 16.5% (30.04.2025), financial 10.85%, spent Rs 1,711.31 crore. Loans: KfW EUR 500 million (15.12.2023), EIB EUR 300 million (14.06.2024).
- **K-RIDE newsletter, July 2026:** "Approved by the Ministry of Railways on 21st October, 2020 at an estimated cost of Rs. 23,342 crore". This does not match the annual report (Rs 15,767 crore plus trains, about Rs 20,037 crore with the Rs 4,270 crore trains). Neither paper says what its figure covers. The app still splits Rs 23,342 crore across the four lines; the line note says the two totals do not match.
- **DPR (June 2019 prices):** Rs 13,572 crore without trains (land and R&R Rs 1,470 crore, infrastructure Rs 10,759 crore, GST Rs 1,343 crore); trains Rs 2,418 crore; completion cost Rs 15,415 crore plus Rs 2,785 crore for trains, at 5% a year escalation.
- **Bi-RIDE** (Bengaluru Integrated Rail Infrastructure Development Enterprise Ltd) is the SPV formed by K-RIDE for the project. Its accounts are small (share capital Rs 1,000 lakh) and give no project cost.
- **Contracts awarded per the annual report** (Rs crore): general consultant EGIS-AECOM-LBCPL JV 196.98 (03.03.2022); C2 civil L&T 859.97 (26.08.2022, later ended); C4 civil 1,040.51 (LoA 30.12.2023, L&T, later ended); C2A stations NCC 501.25 (31.12.2024); C4A stations RVNL-Rithwik JV 554.51 (18.02.2025); C2B stations ITD Cem 525.7 (26.03.2025); C4B stations NCC 580.75 (24.04.2025). Total awarded per the report: Rs 4,617.85 crore. Later awards (Oct 2026) are in section 1b. The C1A tender (2024) was dropped: no bidder qualified.
- The app now shows these contracts in the Mallige and Kanaka line panels (folded), as a check on the cost. Line costs did not change.

[kride-ar25]: https://kride.in/wp-content/uploads/2026/04/24th-ANNUAL-REPORT-KRIDE-ENGLISH.pdf
[biride-ar25]: https://kride.in/wp-content/uploads/2026/04/4th-ANNUAL-REPORT-Bi-RIDEENGLISH.pdf

