# Road traffic and air pollution: sourced numbers for Bengaluru

Researched 2026-11-30. Web research only. Every number has a source and the year it refers to.
"not found" means I searched and did not find a public number. Do not fill those gaps with guesses.

Confidence tags:
- **[A]** read in the primary document (PDF text checked).
- **[B]** from a news report or a secondary summary of a primary document.
- **[C]** one source only, old, or the source is unclear. Use with care.

Key primary documents used (downloaded and read):
- CMP draft: *Comprehensive Mobility Plan for Bengaluru, Draft, October 2019* (DULT). https://data-opencity.sgp1.cdn.digitaloceanspaces.com/Documents/Recent/Bengaluru-Comprehensive-Mobility-Plan-October-2019-Draft.pdf. Its survey tables come from RITES 2016, the Revised Master Plan 2031 (draft) and CTTS 2015. The final CMP 2020 (https://data.opencity.in/dataset/f905b8fa-1ee5-4b7d-929b-c9a41f18c2f0/resource/6c25f042-62e3-400a-bab6-f3daa9728991/download/58f2bd6c-2b93-4300-8a14-2929430dcc34.pdf) is behind a Cloudflare check. I could not download it. Search summaries say it uses the same RITES figures (26% walk).
- CPCB joint committee reply to NGT, OA 15 of 2025 (station-wise NO2 for 2023). https://www.greentribunal.gov.in/sites/default/files/news_updates/OA%2015%20of%202025%20Reply%20by%20R2%20(CPCB).pdf
- CSE, *Megacities winter pollution note*, March 2025 (station-wise PM2.5, winter 2024-25). https://cseindia.org/MEGACITIES-WINTER-POLLUTION-NOTE-March2025.pdf
- Guttikunda et al., *Air quality, emissions, and source contributions analysis for the Greater Bengaluru region*, Atmospheric Pollution Research, 2019 (emissions inventory, base year 2015). https://urbanemissions.info/wp-content/uploads/docs/2019-01-APR-AQ-Bengaluru.pdf
- India GHG Program, *India Specific Road Transport Emission Factors*, v1.0, 2015. https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf
- TERI, *Development of spatially resolved air pollution emission inventory of India*, Chapter 6, Table 18 (ARAI 2010 factors). https://www.teriin.org/sites/default/files/files/ap-Chapter6.pdf
- ARAI, *Emission norms booklet* (BS-VI limits). https://www.transportpolicy.net/wp-content/uploads/2021/08/ARAI-booklet.pdf

---

## 1. Corridor traffic

### 1a. City-wide speed and travel time

| Metric | Value | Year | Source | Tag |
|---|---|---|---|---|
| TomTom time per 10 km (city centre) | 28 min 10 s | 2023 | https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Fbengaluru-remains-most-congested-in-india-drops-to-sixth-globally-dutch-index-2878811 | B |
| TomTom time per 10 km | 29 min 10 s | 2022 | same | B |
| TomTom rush-hour average speed | 18 km/h | 2023 | same | B |
| TomTom time per 10 km | 34 min 10 s | 2024 | https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-worlds-2nd-most-congested-city-commuters-lose-seven-days-a-year-on-roads-traffic-tom-tom-traffic-index-2025-3870635 | B |
| TomTom time per 10 km | 36 min 9 s | 2025 | same | B |
| TomTom congestion level | 74.4% | 2025 | https://www.downtoearth.org.in/urbanisation/bengaluru-kolkata-among-worlds-slowest-cities-as-india-ranks-high-on-congestion-index | B |
| TomTom rush-hour speed | 13.9 km/h (outlets also quote 15.8 and 16.6; definitions differ) | 2025 | https://www.tomtom.com/traffic-index/bengaluru-traffic | C (live page, figures vary by outlet) |
| TomTom morning rush 10 km | 41 min 6 s, 14.6 km/h | 2025 | https://www.tomtom.com/traffic-index/city/bengaluru | C |
| TomTom evening rush 10 km | 45 min 27 s, 13.2 km/h | 2025 | same | C |
| Bengaluru Traffic Police (ASTraM) peak 10 km | 34.5 min | 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/slow-traffic-bengaluru-cops-counter-tomtom-traffic-index-survey-numbers-3902490 | B |
| ASTraM rush-hour average speed | 18.2 km/h (vs 15.8 TomTom, per BTP) | 2025 | same; also https://newskarnataka.com/bengaluru/bengaluru-traffic-data-shows-faster-travel-than-tomtom-index/18022026/ | B |
| Google API all-vehicle rush-hour speed | 17.1 km/h | ~2017-18 (3 weeks of data) | Guttikunda et al. 2019 (link above) | A |
| CMP: average journey speed, major corridors, private vehicles | 11 km/h | survey ~2015-16 | CMP draft p.2-58 area ("LoS 4") | A |
| CMP: average journey speed, major corridors, public transport | 8 km/h | ~2015-16 | CMP draft | A |
| CMP: core-area peak speed | under 11 km/h; most network under 20 km/h | ~2015-16 | CMP draft s.2.6.4 | A |

Note: TomTom and ASTraM disagree by about 10%. The simulator should state which one it uses.

### 1b. Corridor and junction counts

No single public table gives vehicles/day for each corridor in the list. Below is what exists. The CMP tables are the most complete, but they are about 10 years old (surveys 2015-16).

**Outer Ring Road (ORR)**

| Item | Value | Year | Source | Tag |
|---|---|---|---|---|
| ORR East (KR Puram to Silk Board): vehicles/day | about 3.3 lakh vehicles carrying 6.4 lakh people | ~2023-24 (ORRCA, an industry body) | https://www.deccanherald.com/india/karnataka/bengaluru/study-by-bengaluru-traffic-police-reveals-vehicle-movement-exceeds-road-capacity-on-orr-sarjapur-road-3774552 (and other reports quoting ORRCA) | C |
| ORR East peak flow per lane | about 2,800 PCU/hour/lane vs 1,200-1,300 ideal capacity | 2025 (BTP study) | same | B |
| ORR East + Sarjapur Road: demand vs capacity | 2 to 3 times capacity over 17 km | 2025 (BTP study) | same | B |
| ORR at Doddanekundi (screen line NSE10): peak hour | 9,316 vehicles, 7,823 PCU (both directions) | ~2015-16 | CMP draft Table 2-12 | A |
| Silk Board junction | 3,23,099 vehicles/day (2,81,521 PCU); peak hour 22,634 vehicles | ~2015-16 | CMP draft Table 2-13 | A |
| Silk Board junction, one hour | 17,816 vehicles, 9:30 to 10:30 am | ~2024 | https://www.deccanherald.com/india/karnataka/bengaluru/traffic-troubles-how-bengalurus-silk-board-junction-sinks-under-enormous-vehicle-movement-3109964 | B |
| Doddanekundi junction | 1,01,324 vehicles/day | ~2015-16 | CMP draft Table 2-13 | A |
| Kundalahalli junction | 89,599 vehicles/day | ~2015-16 | CMP draft Table 2-13 | A |
| ORR North: Hebbal junction | 2,73,755 vehicles/day (CMP, ~2015-16) [A]; about 3.5 lakh/day (IISc + police study, ~2023) [B]; about 5 lakh/day (police estimate, ~2024) [C] | various | CMP Table 2-13; https://www.deccanherald.com/india/karnataka/bengaluru/hebbal-junction-daily-commute-worsens-as-flyover-metro-work-drag-on-3126079 | A/B/C |
| ORR North: Nagawara junction | 1,67,711 vehicles/day | ~2015-16 | CMP Table 2-13 | A |
| ORR North: Hennur Cross | 2,00,921 vehicles/day (PCU column in source looks wrong: 4,26,855) | ~2015-16 | CMP Table 2-13 | A (data quality doubtful) |
| ORR North: Tin Factory (KR Puram) | 2,42,638 vehicles/day | ~2015-16 | CMP Table 2-13 | A |
| ORR West: BEL Circle | 1,26,475 vehicles/day | ~2015-16 | CMP Table 2-13 | A |
| ORR West: Sumanahalli junction | 1,53,735 vehicles/day | ~2015-16 | CMP Table 2-13 | A |
| ORR West: Gorguntepalya | 1,04,271 vehicles/day | ~2015-16 | CMP Table 2-13 | A |
| ORR West (Chandra Layout, NSW4): peak hour | 10,129 vehicles, 7,720 PCU | ~2015-16 | CMP Table 2-12 | A |
| ORR West: Devegowda Petrol Bunk (Kathriguppe) | 1,67,096 vehicles/day | ~2015-16 | CMP Table 2-13 | A |
| ORR West: Sarakki | 1,03,590 vehicles/day | ~2015-16 | CMP Table 2-13 | A |
| ORR (all): peak-hour speeds | not found per segment | | | |

**Radial corridors**

Outer cordon counts (city edge, 24 hours, both directions) come from CMP draft Table 2-15 (source: RMP 2031 draft, ~2015-16) [A]:

| Corridor (at city edge) | Vehicles/day | PCU/day | Peak-hour vehicles |
|---|---|---|---|
| Hosur Road (old NH-7, highest entry flow) | 71,374 | 97,339 | 3,733 |
| Old Madras Road (NH-4) | 58,611 | 76,626 | 1,774 |
| Bellary Road / Airport Road (NH-7 Hyderabad) | 53,609 | 58,618 | 3,036 |
| Magadi Road | 41,221 | 41,276 | 2,150 |
| Tumakuru Road (NH-4, now NH-48) | 37,680 | 61,325 | 1,750 (29% goods vehicles) |
| Mysuru Road | 33,937 | 45,525 | 1,917 |
| Kanakapura Road | 22,695 | 24,676 | 1,370 |
| Sarjapur Road (SH-35) | 19,094 | 21,538 | 1,252 |
| Doddaballapur Road (SH-9) | 17,926 | 24,420 | 1,046 |
| Bannerghatta Road | 17,304 | 17,845 | 685 |
| Thanisandra Main Road | 15,182 | 21,969 | 834 |
| Channasandra Main Road | 9,022 | 11,281 | 710 |
| Hesaraghatta Road | 3,839 | 3,589 | 219 |

Note: the outer cordon is at the city edge. Inner sections carry much more. Uncertainty: the road numbering in the CMP is the pre-2010 NH numbering.

Inner screen-line counts (peak hour, both directions, CMP draft Table 2-12, ~2015-16) [A]:

| Location | Peak-hour vehicles | Peak-hour PCU |
|---|---|---|
| Old Mysore Road (highest in city) | 11,989 | 10,699 |
| Sankey Road (towards Bellary Road) | 10,459 | 8,473 |
| Tumakuru Road (near Chikkabanavara) | 10,158 | 8,019 |
| Jayamahal Road (Cantonment) | 9,905 | 6,824 |
| NH-7 Bellary Road (Hebbal to Airport Road) | 8,654 | 8,023 |
| Tannery Road | 7,715 | 4,958 |
| Hennur-Bagalur Road | 4,001 | 2,972 |
| Thanisandra Main Road | 3,593 | 2,818 |
| Kadugodi flyover (Whitefield) | 2,740 | 2,445 |
| Hoodi Main Road | 3,468 | 2,276 |
| Sarjapur Road (near ORR) | 2,131 | 1,740 |

Other corridor items:

| Corridor | Item | Value | Year | Source | Tag |
|---|---|---|---|---|---|
| Hosur Road | Electronic City elevated tollway users | about 60,000 vehicles/day (undated) | unclear | https://www.oneindia.com/bengaluru/electronics-city-flyover-toll-change-after-16-years-bengaluru-two-wheeler-riders-may-finally-stop-8215379.html | C |
| Hosur Road | Electronic City intersection peak hour | 12,696 vehicles, 18,662 PCU | CTTS 2015 | CMP Table 2-14 | A |
| Airport Road | Hebbal to Airport segment | 2,29,674 vehicles (total, date not visible) | pre-2024 | R5 feasibility report 19-12-2024: https://data.opencity.in/dataset/6f4436f5-e3c2-4db8-a6a0-12cf0d539898/resource/305c1726-cae5-43dc-81c1-c0ae0db22c92/download/r5_final_feasibility_report_19_12_2024-compressed.pdf (Cloudflare blocked; figure from search snippet) | C |
| Tumakuru Road | Jalahalli intersection peak hour | 16,432 vehicles, 20,957 PCU | CTTS 2015 | CMP Table 2-14 | A |
| Mysuru Road | Chord Road to Mysore Road intersection peak hour | 15,926 vehicles, 18,941 PCU | CTTS 2015 | CMP Table 2-14 | A |
| Whitefield / ITPL | see section 3 for metro effect | | | | |
| Old Airport Road | Victoria Road to Airport Road intersection peak hour | 13,037 vehicles | CTTS 2015 | CMP Table 2-14 | A |
| Bannerghatta Road | Bannerghatta to Tilak Nagar Road intersection peak hour | 11,397 vehicles | CTTS 2015 | CMP Table 2-14 | A |
| Bannerghatta Road | Dairy Circle peak hour | 18,304 vehicles | CTTS 2015 | CMP Table 2-14 | A |
| NICE Road | daily vehicles | "around 8,00,000 a day" (May 2017, wiki mirror; looks implausibly high for a toll road) | 2017 | https://mdwiki.org/wiki/NICE_Road | C (likely wrong; do not use) |
| NH-48 Nelamangala toll | daily vehicles | not found (only a 2012 feasibility table title, no values) | | https://www.scribd.com/document/505251443/Feasibility-report-converted | |
| Inner Ring Road (Koramangala-Domlur-Indiranagar) | vehicles/day | not found | | | |
| Inner Ring Road metro corridor (Yeshwanthpur-Mekhri-Cantonment-Indiranagar-Koramangala) | vehicles/day | not found as a corridor. Nearby junction peaks (CTTS 2015, CMP Table 2-14): Mekhri side Sankey-Cunningham 14,412 veh/h; Hudson Circle 19,318; Minsk Square 19,079; South End Circle 23,955; Basaveshwara Circle 21,669 | 2015 | CMP | A |
| All corridors | average peak speed per corridor | not found (CMP Figure 2-13 is an image I could not read) | | | |

---

## 2. City-level numbers

| Metric | Value | Year | Source | Tag |
|---|---|---|---|---|
| Registered vehicles (total) | 1.23 crore | 31 Mar 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-adds-722l-new-vehicles-total-hits-123-cr-3484861 | B |
| Registered vehicles (total) | about 1.28 crore | mid-2026 | https://deccanherald.com/india/karnataka/bengaluru/at-25-lakh-bengaluru-has-maximum-number-of-private-cars-4079754 | B |
| Two-wheelers | about 86-87 lakh (about 70% of total) | 2026 | same; https://newskarnataka.com/bengaluru/bengaluru-sees-20-surge-in-private-vehicles-experts-warn-of-gridlock-future/13092025/ | B |
| Cars | about 25 lakh (24.8 lakh in March 2026) | 2026 | same | B |
| New registrations | 7.22 lakh (2024-25); about 7.9 lakh incl. 5.2 lakh 2W and 1.5 lakh cars (2025-26) | FY | https://www.outlookbusiness.com/economy-and-policy/128-mn-vehicles-1-metro-network-inside-bengalurus-mobility-challenge | B |
| Note | Registrations are cumulative. Many old vehicles are no longer on the road. On-road fleet is not published. | | | |
| Per-capita trip rate | 1.24 (incl. walk); 0.92 (excl. walk); 0.91 motorised | survey 2015-16 (RITES 2016) | CMP draft s.2.5.7 | A |
| Daily trips (total) | not stated directly in CMP. Derived: 1.24 trips x population. With 1.3-1.4 crore people this is about 1.6-1.7 crore trips/day (my arithmetic, not a source number) | | | C |
| Peak-hour motorised trips | 12.60 lakh | ~2015-16 | CMP draft Table 2-33 | A |
| Mode share, all trips incl. walk | Walk 26%; 2W 27%; public transport (bus, minibus, school bus, chartered bus, metro) 32%; auto 7%; car/taxi 7% (rest: cycle, other) | 2015 (RITES 2016) | CMP draft s.2.5.7, Fig 2-16 | A |
| Mode share, peak-hour motorised trips | Car/taxi 21.0%; 2W 23.5%; auto 7.7%; public transport 47.8% | ~2015-16 | CMP draft Table 2-33 | A |
| CMP 2035 target | PT 73%, car/taxi 17%, 2W 8% (of motorised trips) | target | https://www.deccanherald.com/city/bengaluru-infrastructure/cmp-seeks-to-shift-people-to-public-transport-784428.html | B |
| Average trip length (RITES 2016) | Walk 1.0 km; cycle 2.6; auto 3.7; 2W 8.0; car 12.8; taxi 13.1; shared taxi 15.4; bus 10.7; school bus 5.1; chartered bus 15.1 | 2015-16 | CMP draft Table 2-27 | A |
| Average trip length (CMP summary, different figures) | 2W 9.8 km; car 10.2; taxi 13.1; bus 12 | ~2015-16 | CMP draft s.2.6.3 | A (two tables disagree) |
| Vehicle occupancy | Car 2.3; 2W 1.5; auto 1.8; minibus 15; bus 37.5 (71.5% of capacity) | ~2015-16 | CMP draft "Mode-wise occupancy" | A |
| Occupancy, newer | not found. Reports say single-occupancy cars rose after return to office (no number) | 2025 | https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Ftraffic-woes-return-to-office-triggers-surge-in-single-occupancy-vehicles-in-bengaluru-3756355 | C |
| BMTC daily ridership | 40-45 lakh; record 45.5 lakh on 18 June 2025 (23 lakh women) | 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/shakti-scheme-powers-bmtc-s-passenger-numbers-3604734 | B |
| BMTC women riders (Shakti, free travel) | about 22 lakh/day | 2025 | same | B |
| Households with no vehicle | about 16%; 60% own at least one 2W; 20% own one car | ~2015-16 | CMP draft | A |

---

## 3. Modal shift evidence

| Item | Value | Year | Source | Tag |
|---|---|---|---|---|
| Metro riders who came from BMTC buses | 38% (survey at 12 stations; most live within 2 km of a station) | ~2018-19 (Phase 1 only) | CSTEP, *Impact of Metro on Bus Ridership*: https://cstep.in/drupal/sites/default/files/2020-06/1_Impact%20of%20Metro%20on%20Bus%20Ridership_KEA_Addressed.pdf (could not download; figure from search summary) | B |
| Full previous-mode split for metro riders (2W, car, bus, auto) | not found | | | |
| Yellow Line rider follow-up (IISc Sustainable Transportation Lab) | "meaningful modal shift" from 2W and cabs. No percentage found. | 2025 | https://civil.iisc.ac.in/~ashishv/beta/banner/6143661cfe154857ef7956c86b159b6a26.pdf (could not download) | C |
| Personal2Public survey (B.PAC + WRI India), 3,855 respondents | about 60% use personal vehicles daily (1,172 car, 1,046 2W users); 95% say they would shift to metro if door-to-door time is less. This is stated intent, not measured shift. | 2023 | https://bpac.in/wp-content/uploads/2023/09/Final-English-press-note-Bengaluru-commuter-P2P-campaign.pdf ; https://citizenmatters.in/metro-commuters-cars-two-wheelers-public-transport-wri-india-bpac-personal-2-public-campaign-126709 | B |
| Purple Line Whitefield (KR Puram-Whitefield opened Mar 2023) | Congestion on Whitefield Main Road down about 10% two weeks after opening; Whitefield to ITPL trip 15-18 min fell to 12 min (police estimate) | 2023 | https://www.deccanherald.com/india/karnataka/bengaluru/metro-effect-traffic-congestion-on-whitefield-main-rd-down-by-10-1207921.html | B |
| Purple Line fully joined (Oct 2023) | Signal queue on Whitefield road fell from 150 m to about 100 m (one morning) | 2023 | https://www.deccanherald.com/india/karnataka/bengaluru/cheers-as-fully-opened-purple-line-eases-traffic-snarls-on-bengaluru-roads-2719462 | B/C |
| Yellow Line (RV Road-Bommasandra, opened Aug 2025) | Hosur Road traffic down about 10% (traffic police) | 2025 | https://oneindia.com/bengaluru/bengaluru-traffic-eases-as-namma-metro-yellow-line-opens-10-drop-on-hosur-road-011-7835111.html ; https://newskarnataka.com/bengaluru/metro-yellow-line-brings-early-relief-on-hosur-road/19082025/ | B |
| Yellow Line, one morning | traffic density down 22%, 7-11 am, 12 Aug 2025 (one day only) | 2025 | https://newsable.asianetnews.com/gallery/karnataka-news/bengaluru-hosur-road-traffic-reduces-yellow-line-metro-sbggeqm | C |
| Hebbal flyover loop (not metro, for contrast) | police say congestion down 25-30% | 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/hebbal-flyover-loop-opened-cops-say-congestion-down-by-25-30-3686513 | B |
| Reverse shift after Feb 2025 metro fare hike | riders who left metro moved to buses, 2W and some cars (official statement, no number) | 2025 | https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Fpollution-levels-spike-in-bengaluru-as-metro-use-dips-after-fare-hike-3432005 | C |

Uncertainty: none of the "traffic down X%" claims has a published method. They are police estimates or congestion measures, not vehicle counts.

---

## 4. Air pollution

### 4a. City-level concentrations

| Pollutant | Value | Period | Source | Tag |
|---|---|---|---|---|
| PM10, NCAP city average | 92 µg/m³ | 2017-18 (NCAP base) | Karnataka affidavit to NGT, OA 245 of 2024: https://www.greentribunal.gov.in/sites/default/files/news_updates/OA%20245%20of%202024%20Affidavit%20of%20R-3.pdf | A |
| PM10 | 70 µg/m³ | 2023-24 | Parliament reply: https://eparlib.sansad.in/bitstream/123456789/2983945/1/AU1077_JYBcr8.pdf | B |
| PM10 | 68 µg/m³ (26.1% below 2017-18) | 2024-25 | NGT affidavit above | A |
| PM10 standard (India, annual) | 60 µg/m³ | | | |
| PM2.5, city average | 37 µg/m³ | winter Oct 2024-Jan 2025 (not annual) | CSE note March 2025 | A |
| PM2.5, full-year city average | not found for 2024 or 2025 from an official source | | | |
| PM2.5 annual (model + monitors) | modelled 24-h average 36.5 ± 9.0 µg/m³ | 2015 | Guttikunda et al. 2019 | A |
| NO2 | all 13 stations under 40 µg/m³ annual standard; max 29 µg/m³ | 2023 | CPCB reply to NGT, OA 15 of 2025 | A |
| NO2, 2024 and 2025 annual | not found | | | |
| PM2.5 annual standard (India) | 40 µg/m³ (WHO guideline 5) | | | |

### 4b. Station-wise

| Station | PM2.5 winter 2024-25 (µg/m³) [A, CSE] | NO2 annual 2023 (µg/m³) [A, CPCB] |
|---|---|---|
| RVCE Mailasandra (Mysuru Rd side) | 56 (highest) | 12 |
| Jigani | 46 | 13 |
| Jayanagar 5th Block | 43 | 14 |
| Hebbal (Veterinary College) | 42 | 23 |
| Bapuji Nagar (Kavika, Mysuru Rd, roadside) | 40 | 24 (17 days over 24-h limit) |
| Peenya (NTTF / KSPCB) | 40 | 15 |
| Shivapura Peenya (CPCB) | 32 | 25 |
| Silk Board | 37 | 22 |
| Hombegowda Nagar (NIMHANS) | 35 | 23 |
| Kasturi Nagar | 32 | 10 |
| BTM Layout | 29 | 24 |
| Saneguravahalli (Nisarga Bhavan) | no PM2.5 data in CSE table | 21 |
| City Railway Station (roadside) | no PM2.5 monitor | 29 (highest) |
| Citywide | 37 | |

Notes: CSE marks RVCE, Jigani, Kasturi Nagar and Shivapura Peenya as stations without full data for earlier winters. Winter values are higher than annual values. CSE quotes annual averages of 50 for RVCE and 37 and 39 for two other stations, but I could not match those to stations with confidence.
Monthly station data (KSPCB, via OpenCity) exists for 2024 and 2025, for example Nisarga Bhavan April 2025: PM10 37.0, NO2 18.0 µg/m³ (https://data.opencity.in/dataset/a0e8c0eb-4784-4560-8a61-0c177c063e54/resource/379b8028-5c91-452d-bb9b-4b4f949ff6d3/download/bengaluru-april-2025-aqi.pdf). An annual roll-up from these monthly PDFs is possible but I did not do it (Cloudflare blocks direct download).

### 4c. Source share of transport

| Item | Value | Year | Source | Tag |
|---|---|---|---|---|
| Emissions inventory, Greater Bengaluru (4,300 km²) | PM2.5 31,300 t/yr; PM10 67,100; NOx 56,900; SO2 5,300; CO 3,35,550; VOC 83,500 | 2015 | Guttikunda et al. 2019, Table 4 | A |
| Vehicle exhaust share of emissions | PM2.5 40.1% (12,550 t); PM10 19.7%; NOx 42.4% (24,100 t); CO 70.7%; VOC 84.6% | 2015 | same | A |
| Road and construction dust share | PM2.5 20.4%; PM10 61.4% | 2015 | same | A |
| Exhaust + on-road dust | 56% of PM2.5 emissions, 70% of PM10 emissions | 2015 | same | A |
| Diesel share inside transport PM2.5 | more than 70% of transport PM2.5 from a small diesel fleet (some cars incl. taxis, buses, trucks) | 2015 | same | A |
| Generator sets share of NOx | 21.0% | 2015 | same | A |
| Modelled contribution to PM2.5 concentration | vehicle exhaust 28%; dust 23% | 2015 | same | A |
| CSTEP receptor source apportionment | transport is the largest PM2.5 source, about 40% (one passage also says about 19%; not resolved) ; soil dust about 25% | 2020-21 sampling, published Feb 2022 | https://cstep.in/drupal/sites/default/files/2022-02/CSTEP_Source_Apportionment_Study_for_Bengaluru_21Feb2022.pdf ; press release https://cstep.in/drupal/sites/default/files/2023-04/Bengaluru%20Air%20Pollution%20Studies%20Press%20Release%204Feb2022.pdf | B (could not download) |
| Vehicle CO2 (CSTEP projection) | 11.1 Mt to 13.8 Mt CO2 (2020 to 2030 with EV uptake) | 2020 base, 2030 projection | https://cstep.in/drupal/sites/default/files/2023-05/Bengaluru%202030_Impact%20of%20EVs%20on%20Vehicular%20Emissions_1.pdf | B (years not confirmed in text I saw) |
| Transport share of city GHG | 44% (C40); 55% of Scope 1 (WRI, GPC method) | various | https://www.c40.org/wp-content/uploads/2022/02/Bangalore-%E2%80%93-Electrification-of-the-Bus-Fleet.pdf | B |
| Official BBMP city GHG inventory | not found | | | |

---

## 5. Emission factors

### 5a. CO2 (g/km), India GHG Program 2015 [A]

Values are tank-to-wheel. Source also gives a "+10% uplift" column for real-world driving.

| Vehicle | g CO2/km | with uplift |
|---|---|---|
| Scooter < 110 cc | 33.4 | 36.8 |
| Motorcycle < 125 cc | 29.0 | 31.9 |
| Motorcycle < 135 cc | 32.4 | 35.6 |
| Motorcycle < 200 cc | 41.7 | 45.8 |
| Auto (3W) petrol | 113.5 | |
| Auto (3W) diesel | 132.2 | |
| Auto (3W) CNG | 107.7 | |
| Car, hatchback petrol < 1000 cc | 117 | 127 |
| Car, hatchback petrol < 1400 cc | 130 | 140 |
| Car, sedan petrol < 1600 cc | 142 | 153 |
| Car, compact SUV petrol < 1600 cc | 153 | 166 |
| Car, hatchback diesel < 1400 cc | 117 | 126 |
| Car, sedan diesel < 1600 cc | 131 | 141 |
| Car, SUV diesel < 2500 cc | 195 | 210 |
| City bus | 15.2 g CO2 per passenger-km (not per bus-km) | |
| LPG autos | not given for 3W; LPG small car 138 g/km | |

Diesel bus per bus-km: not found in this source. A rough check: 15.2 g/pkm x 37.5 average occupancy (CMP) = about 570 g/bus-km (my arithmetic, tag C).

### 5b. PM and NOx (g/km), ARAI 2010 via TERI Table 18 [A, but see notes]

| Vehicle | Vintage | PM | NOx |
|---|---|---|---|
| Petrol 2W 4-stroke | post 2005 (BS-II/III) | 0.01 | 0.15 |
| Petrol 2W 4-stroke | post 2010 (BS-III/IV) | 0.003 | 0.25 |
| Petrol 2W 2-stroke | post 2005 | 0.06 | 0.04 |
| Petrol 3W 4-stroke | post 2005 | 0.015 | 0.53 |
| CNG 3W (listed as "CNG 2W-4s" in table, likely autos) | post 2010 | 0.02 | 1.07 |
| LPG 3W (listed as "LPG 2W-4s") | post 2000 | 0.13 | 0.04 |
| Petrol car (LDV 4-stroke) | post 2010 | 0.00 | 0.04 |
| Diesel 3W | post 2010 | 0.090 | 0.72 |
| Diesel car (row labelled LDT-4s, first diesel block, probably cars) | post 2010 | 0.06 | 0.52 |
| Heavy diesel (row labelled HDT, first block, possibly buses) | post 2010 | 0.39 | 8.35 |
| Heavy diesel (second HDT block) | post 2010 | 0.48 | 5.17 |
| CNG bus (HDB) | post 2010 | 0.02 | 15.15 (looks high; post 2000 value is 6.21) |

Notes: the PDF table has row-label problems. I mark the diesel car and diesel bus rows as uncertain. Another source (IISc 2009 citing CPCB 2007) gives bus PM 0.56 g/km and CNG bus NOx 2.81, PM 0.032 g/km: https://wgbis.ces.iisc.ac.in/energy/paper/IISc_Emissions_from_Indias_Transport_sector/index.htm [B].
Primary source to get for clean values: ARAI 2007, *Emission Factor Development for Indian Vehicles* (CPCB/MoEF). Only a Scribd copy found: https://www.scribd.com/document/372625519/Emission-Factors-Vehicles-pdf

### 5c. BS-VI type-approval limits (not real-world) [A]

Cars and light vehicles (M1/M2, BS-VI from 1 April 2020, GSR 889(E)): NOx 60 mg/km petrol, 80 mg/km diesel; PM 4.5 mg/km (petrol direct injection and diesel). Source: ARAI booklet p.29.
2W BS-VI limits: the booklet table is an image; not extracted. Not verified here.
Real-world: ICCT remote sensing in Delhi (2024) found BS-VI real-world NOx often above limits, but car NOx about 81% lower and bus NOx about 95% lower than BS-IV: https://theicct.org/publication/rw-motor-vehicle-exhause-emissions-delhi-gurugram-remote-sensing-aug24/ [B].
BS-VI 2W, car and bus g/km real-world factors for Bengaluru: not found.

### 5d. Grid and metro energy

| Item | Value | Year | Source | Tag |
|---|---|---|---|---|
| India grid weighted-average emission factor | 0.727 t CO2/MWh (renewables included) | FY 2023-24 (CEA CO2 Baseline Database v20.0, Dec 2024) | https://www.saurenergy.com/solar-energy-news/ceas-co2-baseline-database-impact-of-re-on-indian-grid-emissions-intensity ; https://www.climatiq.io/data/source/government-of-india-_-central-electricity-authority | B |
| CEA v21 (FY 2024-25) | not found | | | |
| Delhi Metro traction energy per passenger-km | about 0.041 kWh/pkm (derived: 6,99,000 MWh traction / 16.998 billion pkm) | year not stated in source | TERI: https://teriin.org/sites/default/transport/Per_passenger_emission_in_Delhi_Different_Modes.pdf (snippet; download blocked) | C |
| Delhi Metro total energy (trains + auxiliary) | 1,117 million kWh | 2018-19 | search snippet citing DMRC | C |
| Delhi Metro split | 65% traction, 35% auxiliary (stations, AC, lights) | ~2017 | https://www.business-standard.com/article/companies/delhi-metro-first-in-the-world-to-go-completely-green-117080100455_1.html | B |
| Mumbai Metro Line 1 energy per km | fell from 29.73 to 23.99 units (kWh) per train-km | ~2024 | https://www.freepressjournal.in/amp/mumbai/maha-mumbai-metro-achieves-13-reduction-in-power-consumption-saves-1279-crore | B |
| BMRCL energy per train-km or per pkm | not found | | | |

Rough metro CO2 (my arithmetic, tag C): 0.041 kWh/pkm traction / 0.65 traction share = about 0.063 kWh/pkm total; x 0.727 kg/kWh = about 46 g CO2/pkm. Compare car 117-153 g/km / 2.3 occupancy = 51-67 g/pkm; 2W about 33 g/km / 1.5 = 22 g/pkm. This depends heavily on metro load factor.

---

## 6. Metro cost references

| Project | Cost | Per km | Year | Source | Tag |
|---|---|---|---|---|---|
| Phase 1 (42.3 km) | Rs 14,133 cr | Rs 334 cr/km | completed | https://www.deccanherald.com/india/karnataka/bengaluru/metro-ph-3a-to-cost-rs-28-405-cr-35-funded-by-loans-3080860 | B |
| Phase 2 (75.06 km) | Rs 30,695 cr (original) | Rs 409 cr/km | DPR | same | B |
| Phase 2 revised | about Rs 40,425 cr | | 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/karnataka-cabinet-okays-rs-972990-crore-cost-hike-for-namma-metros-phase-2-3553615 | B |
| Phase 2A/2B (58.19 km, mostly elevated, ORR + airport) | Rs 14,788 cr | Rs 254 cr/km | DPR | DH Phase 3A article above | B |
| Pink Line underground (13.76 km) | Rs 13,876 cr | about Rs 1,008 cr/km | revised 2026 | https://www.constructionworld.in/policy-updates-and-economic-news/bengaluru-pink-line-underground-cost-reaches-rs.-10-bn-per-km/99167 | B |
| Pink Line elevated (Kalena Agrahara-Tavarekere, ~7.5 km) | about Rs 3,470 cr | about Rs 460 cr/km (my arithmetic) | 2026 | https://dailypioneer.com/amp/story/india/pm-modi-inaugurates-rs-3470-cr-bengaluru-metro-pink-line | C |
| Phase 3 (44.65 km, 31 stations, all elevated, double-decker sections) | Rs 15,611 cr | Rs 349.6 cr/km | approved Aug 2024 | https://pmindia.gov.in/en/news_updates/cabinet-approves-two-corridors-of-bangalore-metro-rail-project-phase-3-project-for-44-65-km-with-31stations | A/B |
| Phase 3A Red Line (Sarjapur-Hebbal, 36.59 km, 14.44 km underground) | Rs 28,405 cr (first DPR) | Rs 776 cr/km (highest in Namma Metro) | 2024 | https://www.deccanherald.com/india/karnataka/bengaluru/metro-ph-3a-to-cost-rs-28-405-cr-35-funded-by-loans-3080860 | B |
| Phase 3A revised | Rs 25,485 cr (Rs 688 cr/km) and later Rs 25,999 cr (Rs 706 cr/km); opening pushed to ~2033 | 2025-26 | https://deccanherald.com/india/karnataka/bengaluru/bengaluru-metro-phase-3a-station-alignment-and-cost-tweaks-push-deadline-back-by-two-years-4074038 | B |
| Phase 3A underground section | Rs 2,622 cr/km (was Rs 3,683 cr/km) per one report; about Rs 1,000 cr/km per another. Not reconciled. | 2025-26 | same + DH station-length article | C |
| Madavara-Tumakuru extension (59.6 km, about 25-27 elevated stations) | Rs 20,649 cr (feasibility, range Rs 18,670-20,650 cr); DPR options about Rs 18,000 cr (BMRCL) or Rs 20,000 cr (PPP) | about Rs 340 cr/km (my arithmetic) | 2025-26 | https://www.deccanherald.com/india/karnataka/bengaluru-metro-extension-to-tumakuru-likely-to-cost-rs-20649-cr-parameshwara-3747490 ; https://thefederal.com/category/states/south/karnataka/bengaluru-tumakuru-metro-project-moves-ahead-all-you-need-to-know-244266 | B |

Criticism:
- MoHUA found the Phase 3A cost "significantly higher" than benchmarks and asked for a revision. An expert agency (Systra) reassessed it. https://www.deccanherald.com/india/karnataka/bengaluru/centre-asks-for-tweaking-metro-phase-3a-s-high-cost-3571880 [B]
- MP PC Mohan asked for the Red Line to be reassessed. https://www.thehansindia.com/bengaluru/pc-mohan-flags-28405-cr-metro-cost-calls-for-red-line-reassessment-978795 [B]
- Older commentary: average elevated metro elsewhere costs Rs 150-200 cr/km; Bengaluru is higher. https://www.deccanherald.com/india/karnataka/bengaluru/centre-to-review-namma-metro-phase-2-costs-after-proposal-submission-3555310 [C]
- Experts call the 56-60 km Tumakuru metro inefficient for long-distance travel (suburban rail would suit better). https://www.oneindia.com/bengaluru/bengaluru-tumakuru-metro-project-advances-56-6-km-green-line-to-serve-nelamangala-dobbspet-7920071.html [B]
- International benchmarks (Transit Costs Project) for comparison: https://transitcosts.com/ [not extracted]

Simple model inputs (rounded from above, tag C): elevated about Rs 300-460 cr/km; underground about Rs 1,000 cr/km (Pink Line) to Rs 2,600 cr/km (Phase 3A estimate).

---

## Gaps

1. **Corridor vehicles/day and peak speeds for 2023-2026.** No public per-corridor table. Best public set is CMP 2019 draft (surveys 2015-16), ~10 years old. ASTraM corridor speeds are not published. Next step: RTI to BTP for ASTraM corridor speeds; read traffic chapters of Phase 2A DPR (https://data.opencity.in/dataset/e2bb661f-0593-4045-bd90-e0b905c4a96d/resource/51692a71-fbb9-4007-a3d0-df37af365304/download/phase-2a-dpr.pdf), Phase 2B RDPR, Phase 3 and 3A DPRs, and the R5 feasibility report. OpenCity is behind Cloudflare; download in a browser.
2. **NH-48 Nelamangala toll counts and NICE Road counts.** Not found. NHAI does not publish plaza-level traffic openly. The 8 lakh/day NICE figure is not credible.
3. **Inner Ring Road and the IRR metro corridor.** No corridor counts; only 2015 junction peaks.
4. **Final CMP 2020 tables.** Could not download (Cloudflare). Draft figures used. A newer CMP rework is under way (https://theprint.in/india/bengaluru-reworks-mobility-plan-6-years-on-but-big-ticket-projects-may-limit-its-options/3077432/).
5. **Total daily trips.** Not stated; only trip rate (1.24) and peak-hour trips (12.6 lakh).
6. **Previous-mode split of metro riders.** Only "38% from BMTC" (CSTEP, Phase 1 era). No 2W/car/auto split. IISc Yellow Line study not readable.
7. **Measured traffic change after metro openings.** Only police estimates (about 10% on Whitefield Main Rd 2023 and Hosur Rd 2025). No before/after counts.
8. **Annual PM2.5 and NO2 for 2024 and 2025.** Only winter 2024-25 PM2.5 (37) and 2023 NO2. Can be computed from CPCB CCR data or KSPCB monthly PDFs.
9. **CSTEP 2022 transport share.** Headline about 40% vs an unexplained 19% inside the report. PDF download blocked; read in a browser.
10. **Clean PM/NOx g/km factors.** TERI table has label problems for diesel car and diesel bus rows. BS-VI real-world g/km for 2W, cars and BMTC buses not found. Get ARAI 2007 report or CPCB copy.
11. **Diesel bus CO2 per bus-km.** Not found; only 15.2 g/pkm.
12. **BMRCL energy per train-km or per pkm.** Not found. Delhi proxy has an unstated year. CAG Report No. 7 of 2026 covers BMRCL and may have it (https://saiindia.gov.in/webroot/uploads/download_audit_report/2026/CAG-Report-No.-7-of-2026-(English)-06a79ba08602d89.76651635.pdf; download failed).
13. **CEA grid factor for FY 2024-25 (v21).** Not found; v20 (0.727) used.
14. **City transport CO2.** Only CSTEP projection (11.1 to 13.8 Mt) with years not confirmed; no official BBMP inventory.
15. **Phase 3A underground per-km cost.** Reports conflict (Rs 1,000 vs Rs 2,622 cr/km).
