# Namma Metro trains, signalling and frequency

Research for the MetroLuru "Trains" panel. Written 2 Dec 2026.

How to read this file:
- Every number has a source link and the source's date.
- **[not confirmed]** = seen only in a search-engine snippet or a headline, page not read.
- **[not read]** = page blocked automated fetching (Deccan Herald returns HTTP 403 to fetches; Business Standard too).
- "My sum" = my own arithmetic from the sourced numbers.
- All trains on all lines are 6 cars. Track is standard gauge, 750 V DC third rail.

---

## 1. Summary table

| Line | Train maker (cars built where) | Trains | Signalling (supplier, type, GoA) | Peak gap now | Off-peak / weekend |
|---|---|---|---|---|---|
| Purple | BEML (Bengaluru), Phase 1 design with Hyundai Rotem. New trains from CRRC Nanjing Puzhen + Titagarh (Uttarpara, West Bengal) | 33 BEML trains (Jul 2026). Plan: about 50 after Green Line BEML trains move over | Alstom Urbalis 200 (U200), fixed block, distance-to-go (DTG). Driver on board | About 5 min on the core, about 7-10 min on outer parts **[weak, no official 2026 timetable found]** | not found |
| Green | Same as Purple. First new CRRC-Titagarh train entered service Sep 2026 | 24 trains (Jul 2026, mostly BEML). 21 new CRRC-Titagarh trains coming, all for Green | Alstom U200 DTG. Driver on board | About 5-6 min **[weak]** | not found |
| Yellow | CRRC Nanjing Puzhen (2 built in China) + Titagarh Rail Systems (rest built at Uttarpara, West Bengal). 6 more from BEML ordered Dec 2025 | 15 delivered by end Jul 2026; 10 in service then, 13 planned for service | Siemens CBTC, GoA4 capable (unattended) | 7 min (from 3 Jun 2026, still 7 min late Jul 2026). Target 4-5 min with 13 in service | 10 min off-peak (Jul 2026) |
| Pink (elevated, open 14 Nov 2026) | BEML (Bengaluru, CV Raman Nagar), BEML's own design | 5 allocated at opening (4 running + 1 standby). 23 on order for whole line | Alstom Urbalis CBTC. Runs GoA2 (ATO with a driver) at opening. System bought as GoA4 | 8 min (weekday peak) | 10 min off-peak and Sat-Sun |
| Blue 2A / 2B (under construction) | BEML (Bengaluru) | 37 on order (16 for 2A, 21 for 2B). First Blue train delivered Jun 2026 | Alstom Urbalis CBTC, GoA4 | not open. Mainline trials from Nov 2026 | - |
| Orange (Phase 3) | not chosen. 252 coaches planned | - | not found | - | - |
| Red (Phase 3A) | not chosen | 35 trains planned | not found | 4.5 min planned | - |

Peak gaps are for weekdays. Sources and caveats for each cell are in the sections below.

---

## 2. Rolling stock by line

### 2.1 Purple and Green: the Phase 1 BEML fleet

| Item | Value | Source (date) |
|---|---|---|
| Maker | BEML-led "BRMM" consortium. Hyundai Rotem was technology partner; Mitsubishi also named | TMRG, 28 Mar 2017: https://themetrorailguy.com/2017/03/28/beml-wins-contract-to-convert-bangalore-metro-trains-into-6-coaches/ (BRMM, BEML-led). Rotem + Mitsubishi in consortium: Business Standard, 10 Feb 2009 **[not read, snippet]**: https://www.business-standard.com/article/economy-policy/beml-bags-rs-1-672-cr-metro-rail-order-109021000002_1.html |
| Where built | BEML, Bengaluru (BEML Rail complex). Where Rotem built the first cars: not found | BEML press release (factories list), 28 Mar 2025: https://bemlindia.in/wp-content/uploads/2025/03/28032025.pdf |
| First order | 150 cars = 50 three-car trains, Rs 1,672.50 crore, 2009 | Wikipedia Namma Metro (read 2 Dec 2026): https://en.wikipedia.org/wiki/Namma_Metro ; same figure in search snippets of Business Standard 10 Feb 2009 **[not read]** |
| Delivered | Oct 2010 to May 2014 | TMRG, 28 Mar 2017 (link above) |
| 6-car conversion | 150 middle cars, Rs 1,421 crore, awarded Mar 2017, supply Jul 2018 to Dec 2019. BEML was the only bidder (must match old cars) | TMRG, 28 Mar 2017 (link above) |
| First 6-car train | 23 Jun 2018 (Purple). All trains 6 cars by Jan 2020 | Wikipedia Namma Metro; Times of India 29 Jan 2020 cited there: https://timesofindia.indiatimes.com/city/bengaluru/all-42-trains-now-have-6-coaches-says-bmrcl-passengers-want-better-frequency/articleshow/73744048.cms |
| Formation | DMC-TC-MC + MC-TC-DMC | TMRG, 28 Mar 2017 |
| Car size | 20.8 m long, 2.88 m wide, 3.8 m high | Wikipedia Namma Metro and Purple Line pages (read 2 Dec 2026): https://en.wikipedia.org/wiki/Purple_Line_(Namma_Metro) |
| Capacity | About 50 seated + 306 standing per car; about 1,000 per 3-car train | Wikipedia Namma Metro |
| Capacity, 6 cars | 2,004 at crush load | DH, 31 Jul 2026 **[not read, cited in research/ridership.md]**: https://deccanherald.com/india/karnataka/bengaluru/metro-overcrowding-to-ease-in-bengaluru-bmrcl-gets-isa-nod-for-new-dtg-trains-4093859 |
| Top speed | 80 km/h design. Commercial limits about 67.5 km/h straight, 35 km/h curves, 45 km/h in stations | Wikipedia Purple Line page |
| Motors | Four 180 kW motors per motor car | Wikipedia Namma Metro |
| Fleet today | Purple 33, Green 24 (57 trains) | DH, 31 Jul 2026 **[not read, cited in research/ridership.md]**; 57 total also in Asianet, 18 Sep 2026: https://newsable.asianetnews.com/karnataka-news/bmrcl-green-line-plan-21-new-namma-metro-trains-to-arrive-by-2027-articleshow-7z45gm2 |

### 2.2 Purple and Green: the new CRRC-Titagarh DTG trains (contract 4RS-DM, part)

| Item | Value | Source (date) |
|---|---|---|
| Contract | 4RS-DM: 36 trains / 216 cars, awarded Dec 2019 to CRRC Nanjing Puzhen. 21 trains (126 cars) for Purple/Green with DTG; 15 trains (90 cars) for Yellow with CBTC | TMRG, 20 Feb 2020: https://themetrorailguy.com/2020/02/20/crrc-awarded-bangalore-metro-phase-2s-216-rolling-stock-contract/ |
| Value | Rs 15.8 bn (Rs 1,578 crore) | Railway Gazette, 16 Feb 2024: https://www.railwaygazette.com/metro/bengaluru-receives-first-automated-metro-trainset/65944.article |
| Value, other figure | Rs 8.55 bn (Rs 855 crore). Conflicts with the above; Rs 1,578 crore is the more common figure | Railway Technology, 21 Feb 2020: https://www.railway-technology.com/news/bmrcl-contract-crrc-subsidiary-coaches/ |
| Where built | 2 prototypes in China (Nanjing); 34 assembled by Titagarh at Uttarpara, West Bengal (subcontract signed 2021). 75% local content clause | TMRG, 6 Jan 2025: https://themetrorailguy.com/2025/01/06/bangalore-metro-yellow-lines-1st-titagarh-built-train-rolls-out/ ; Railway Gazette 16 Feb 2024 |
| Purple/Green prototype | Arrived at Peenya depot 12 Jan 2025 from China via Chennai. It did not carry passengers on Purple; moved to Green | Search snippets of DH and Oneindia **[not confirmed]**: https://www.oneindia.com/bengaluru/namma-metro-purple-line-to-get-more-trains-as-green-line-adds-new-crrc-prototype-train-7952492.html |
| Delivered | 4 of 21 received by Sep 2026 | Asianet, 18 Sep 2026 (link above); NativePlanet, 4 Sep 2026: https://www.nativeplanet.com/news/bengaluru-metro-green-line-bengaluru-metro-will-add-two-new-trains-to-its-green-line-after-receivi-024073.html |
| Approvals | ISA nod reported Jul 2026; CMRS authorisation for Green Line reported by 4 Sep 2026 | DH 31 Jul 2026 **[not read]**; NativePlanet, 4 Sep 2026 |
| First in service | Train TS16 entered service on the Green Line on "Monday" (so about 14 Sep 2026, my inference from the article date) | NativePlanet, 18 Sep 2026: https://www.nativeplanet.com/news/bengaluru-metros-green-line-addition-of-new-trains-to-help-the-metro-withdraw-older-trains-for-re-024393.html |
| Effect | BMRCL says the new trains will not cut waiting times at first. They let old trains go for maintenance (about 15 days each) | NativePlanet, 18 Sep 2026 |
| Plan | All 21 new trains to the Green Line. The 17 Phase 1 BEML trains on Green move to Purple. All 21 by Q2 2027 | Asianet, 18 Sep 2026 |
| Planned fleets after this | Purple 50, Green 28 | Search snippet **[not confirmed]** of DH Aug 2026: https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-gets-4th-new-trainfor-green-line-4122936 |
| Car width, speed, capacity | not found | |
| Notable issues | CRRC could not set up an Indian plant (Butibori and Sri City plans fell through) and had visa problems until Dec 2023. Titagarh was brought in to assemble. First Titagarh train rolled out 6 Jan 2025, five years after award | TMRG 20 Feb 2020 and 6 Jan 2025; Wikipedia Namma Metro |

### 2.3 Yellow Line

| Item | Value | Source (date) |
|---|---|---|
| Maker | CRRC Nanjing Puzhen with Titagarh Rail Systems (15 trains, part of 4RS-DM) | Railway Gazette, 12 Aug 2025: https://www.railwaygazette.com/metro/modi-inaugurates-bengalurus-yellow-line-driverless-metro/69371.article |
| Where built | First train in Nanjing, China (rolled out Nov 2023, arrived Hebbagodi depot 14 Feb 2024). Rest by Titagarh at Uttarpara near Kolkata; first one rolled out 6 Jan 2025 | Railway Gazette 16 Feb 2024 (link above); TMRG 6 Jan 2025 (link above) |
| Body | Stainless steel | TMRG 20 Feb 2020 |
| Trains at opening | 3 trains, 25 min gap, opened 11 Aug 2025 | Railway Gazette, 12 Aug 2025 |
| Build-up | 10 in service by 3 Jun 2026. 13 delivered by 28 Jun 2026. 14th arrived 9 Jul 2026. 15th (last) due end Jul 2026. Plan: 13 in daily use + 2 spare | Goodreturns 3 Jun 2026: https://www.goodreturns.in/news/bengaluru-metro-commuters-get-big-relief-namma-metro-yellow-line-wait-time-cut-to-just-7-minutes-1512853.html ; News Karnataka 28 Jun 2026: https://newskarnataka.com/bengaluru/more-yellow-line-trains-set-to-improve-namma-metro-frequency/28062026/ ; NativePlanet 17 Jul 2026: https://nativeplanet.com/news/bengaluru-metros-14th-train-bengaluru-metros-new-train-will-undergo-testing-after-its-arrival-an-022939.html ; Oneindia 26 Jul 2026: https://www.oneindia.com/bengaluru/bmrcl-to-induct-13th-trainset-on-namma-metro-yellow-line-peak-hour-wait-times-to-reduce-8157849.html |
| 15th train | "Yellow Line gets 15th train, 13 commissioned" (headline, late Jul 2026) **[not read]** | DH: https://deccanherald.com/india/karnataka/bengaluru/bengaluru-namma-metros-yellow-line-gets-15th-train-13-commissioned-4089583 |
| Extra BEML trains | 6 driverless trains, Rs 414 crore, second variation of BEML contract 5RS-DM, ordered Dec 2025, built to work with the Siemens signalling. Delivery after Pink/Blue trains, likely from 2027 **[2027 timing not confirmed]** | PSU Watch, 3 Dec 2025: https://psuwatch.com/newsupdates/beml-secures-additional-rs-414-crore-order-from-bmrcl-for-driverless-metro-trainsets ; timing from DH snippet **[not read]** |
| Capacity, width, top speed | not found in any source read | |
| Notable issues | Line opening slipped from 2021 (plan in 2020) to Aug 2025 because of CRRC/Titagarh train delays. Gap went 25 min (Aug 2025) to 7 min (Jun 2026) one train at a time | Railway Technology 21 Feb 2020 (Nov 2021 plan); Wikipedia Namma Metro; headway history in research/ridership.md |

### 2.4 Pink and Blue lines (BEML contract 5RS-DM)

| Item | Value | Source (date) |
|---|---|---|
| Contract | 5RS-DM, awarded Aug 2023 to BEML, about Rs 3,177 crore (bid Rs 3,176.43 crore) for 53 trains / 318 cars, with 15 years of maintenance. Bidders: BEML, Alstom, Titagarh, CAF | TMRG, 8 Aug 2023: https://themetrorailguy.com/2023/08/08/beml-awarded-bangalore-metros-318-coach-rolling-stock-contract-5rs-dm/ |
| Split | Pink 16, Blue 2A 16, Blue 2B 21 trains (original) | TMRG 8 Aug 2023 |
| Variation 1 | +7 Pink trains (42 cars), "over Rs 405 crore", 28 Mar 2025. Total 60 trains / 360 cars. Pink now 23 trains | BEML press release, 28 Mar 2025: https://bemlindia.in/wp-content/uploads/2025/03/28032025.pdf ; split from TMRG 29 Mar 2025: https://themetrorailguy.com/2025/03/29/bangalore-metro-beml-to-supply-42-additional-coaches-for-pink-line/ |
| Variation 2 | +6 Yellow trains, Rs 414 crore, Dec 2025. Total 66 trains / 396 cars | PSU Watch, 3 Dec 2025 (link above) |
| Where built | BEML Rail complex, CV Raman Nagar, Bengaluru. Designed in-house by BEML | BEML press release, 28 Mar 2025; TMRG 8 Aug 2023 |
| Body | Stainless steel, 2 roof AC units per car, doors synced with platform screen doors | BEML press release, 28 Mar 2025 |
| Car size | 2,762 mm wide, 3,800 mm high | Asianet, 12 Dec 2025: https://newsable.asianetnews.com/karnataka-news/beml-rolls-out-prototype-driverless-train-bengaluru-namma-metro-pink-line-articleshow-3ti5f8y |
| Capacity | 2,008 per 6-car train (crush or comfortable not stated) | Asianet, 12 Dec 2025 |
| Top speed | 90 km/h (Asianet, 12 Dec 2025). TMRG gives 95 km/h design, 85 km/h operating (29 Mar 2025). Sources differ | links above |
| Pink prototype | Rolled out 11 Dec 2025 | Asianet, 12 Dec 2025 |
| Pink deliveries | 4th Pink train arrived Mar 2026 | DH 16 Mar 2026 **[not read]**: https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-pink-line-gets-fourth-train-from-beml-3933041 |
| Pink at opening | 5 trains allocated: 4 running, 1 standby | Goodreturns, 13 Nov 2026: https://www.goodreturns.in/news/bengaluru-metro-pink-line-inaugurated-by-pm-modi-route-6-stations-timings-fare-and-launch-date-1546839.html |
| Trains fitted with CBTC | 6 trainsets equipped for the priority section | Global Railway Review, 16 Nov 2026: https://www.globalrailwayreview.com/alstom-cbtc-signalling-enters-revenue-service-on-bengaluru-metro-pink-line-reach-6-priority-section/2136996.article |
| First Blue train | Delivered to Baiyappanahalli depot about 4 Jun 2026 | Curly Tales, 5 Jun 2026: https://curlytales.com/india/travel/bengaluru-metro-gets-st-blue-line-train-with-driverless-tech-lcd-route-maps-more/ |
| Notable issues | BEML promised 20 Pink trains by Mar 2026 (DH headline, 2025) but had sent 4 by Mar 2026. Equipment shortage reported | DH headlines **[not read]**: https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Fhopes-soar-for-namma-metro-pink-line-beml-promises-20-trains-by-march-2026-3595999 ; https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Fis-pink-the-new-yellow-for-bengalurus-namma-metro-equipment-shortagehits-train-supply-3789417 |

### 2.5 Tender that went nowhere: 6RS-DM

- 72 cars (12 trains) for the Yellow Line, tendered Apr 2022 as a backup to CRRC. BEML lowest at about Rs 734 crore (about Rs 10.2 crore per car); Alstom about Rs 1,029 crore. No award found. TMRG, 2 Jun 2023: https://themetrorailguy.com/2023/06/02/beml-wins-bangalore-metros-72-coach-rolling-stock-contract-6rs-dm/

---

## 3. Signalling and train control

| Stretch | Supplier | Type | GoA | Year | Source (date) |
|---|---|---|---|---|---|
| Phase 1 Purple + Green (42 km) | Alstom-led consortium (Alstom Transport SA, Thales Portugal for telecom, Sumitomo) | Alstom Urbalis 200 (U200) ATC. Fixed block, distance-to-go (DTG). Not CBTC | Driver on board (GoA2-style ATO **[GoA level not stated by any source]**) | Awarded Sep 2009 (Rs 563.4 crore), work done 2009-2017 | Alstom press release, 12 Jun 2024: https://www.alstom.com/press-releases-news/2024/6/alstoms-automated-cbtc-technology-bringing-connected-and-efficient-green-mobility-bengaluru ; Wikipedia Namma Metro (value) |
| Phase 2 extensions of Purple + Green (Kengeri, Challaghatta, Whitefield, Madavara, Silk Institute) | not found | DTG, same as Phase 1 (new trains for these lines were bought "DTG") | Driver on board | Extensions opened 2019-2025 | TMRG 20 Feb 2020 (trains for these lines are DTG). **Supplier for the extension signalling: not found** |
| Yellow (Reach 5, 18.8 km, 16 stations) | Siemens Mobility + Siemens Ltd India | CBTC, with interlocking, ATP and supervision. First CBTC in India equipped for GoA4. Design minimum headway 90 s | GoA4 capable. BMRCL said in 2024 it would run with operators at first. Railway Gazette (Aug 2025) says no driver on board. **Current mode not confirmed** | Awarded Dec 2020, Rs 248 crore (Rs 2.48 bn) | Railway Gazette, 10 Dec 2020: https://www.railwaygazette.com/metro/bengaluru-metro-orders-cbtc-for-goa4-driverless-operation/57995.article ; Railway Gazette, 12 Aug 2025 (link above); operators-first plan: Asianet headline **[not read]** https://newsable.asianetnews.com/amp/karnataka-news/namma-metro-s-driverless-trains-will-have-drivers-in-initial-phase-bmrcl-vkp-s9z1bm |
| Pink (Reach 6) + Blue 2A + 2B (80.39 km, 50 stations) | Alstom | Urbalis CBTC, Urbalis Vision control centre at Baiyappanahalli, backup at Peenya. Includes platform screen doors (full height underground and at the airport) | GoA4 contract | Awarded Jun 2024, EUR 96.2 million (about Rs 857 crore bid; Siemens bid Rs 912 crore, Nippon Signal Rs 944 crore) | Alstom press release, 12 Jun 2024 (link above); bids: TMRG, 12 Jan 2024: https://themetrorailguy.com/2024/01/12/alstom-wins-bangalore-metros-cbtc-signaling-psd-contract-10-st-dm/ |
| Pink elevated section in service (7.5 km, 6 stations) | Alstom | CBTC with ATO from day one | **GoA2** at opening (driver keeps key functions). GoA4 upgrade date not stated | Revenue service Nov 2026 | Global Railway Review, 16 Nov 2026 (link above); Construction World, 18 Nov 2026: https://www.constructionworld.in/latest-construction-technology/alstom-signalling-enters-service-on-bengaluru-metros-pink-line/100479 |
| Railway Board approval | In-principle approval for CBTC on Blue and Pink lines, Aug 2026 | | | | Search snippet **[not confirmed]** |

Capacity limits stated by BMRCL:
- The DTG system on Purple/Green "can support trains at three-minute intervals". Going to 2 minutes would need a signalling upgrade. NativePlanet, 4 Sep 2026 (link above).
- CBTC is expected to allow about 90 s gaps. NativePlanet, 17 Jul 2026 (Yellow, link above); Railway Gazette 10 Dec 2020.

Note on a wrong report: Construction World (15 Jul 2024) says a Siemens-led Rs 7.66 bn order covered "CBTC and AFC" for Phase 2A/2B. Every other report says it is Siemens + RVNL **electrification** (traction power + SCADA) for the Blue Line, Rs 766 crore. Treat it as electrification. https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/siemens-led-consortium-bags-rs.7.66-bn-order-from-bangalore-metro/59008 ; https://www.nbmcw.com/news/siemens-rvnl-secure-rs766-cr-order-for-bengaluru-metro-electrification.html

---

## 4. Train frequency (late 2026)

### 4.1 Purple Line

No official BMRCL timetable could be read (the BMRCL timings page loads by script and showed nothing; the news page was empty). Best available:

| Figure | Date | Source |
|---|---|---|
| 3-5 min typical at peak | Jun 2025 | DH 17 Jun 2025, as cited in research/ridership.md **[not read by me]** |
| 5 min Mysuru Road to Garudacharpalya; 10 min on outer parts "due to insufficient trains" | undated | Wikipedia Namma Metro (read 2 Dec 2026) |
| Commuters say 7 min between Kempegowda (Majestic) and Whitefield at peak | 7 Jan 2026 | Oneindia: https://www.oneindia.com/bengaluru/purple-line-commuters-demand-more-namma-metro-trains-between-kempegowda-and-whitefield-7960658.html |
| Short loops at peak: Majestic to Whitefield, Baiyappanahalli to Mysuru Road (5 min, 16:19-20:19), Pattandur Agrahara to Mysuru Road | undated table | Wikipedia Purple Line page |
| 5-min service ITPL to Mysuru Road moved earlier, 15:56-20:00 | about 2025 | DH headline **[not read]**: https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-metro-5-min-frequency-for-itpl-mysuru-road-from-356-pm-to-8-pm-3447381 |
| Short loops Majestic to Garudacharpalya at 3 min in morning peak "from Feb 26" (year unclear) | unclear | The Hindu via inkl, headline only **[not read]** |

Sunday: most trains start at 7:00 (Wikipedia). Sunday gap: not found from a reliable source.

### 4.2 Green Line

| Figure | Date | Source |
|---|---|---|
| 5 min Nagasandra to Yelachenahalli; 10 min elsewhere | undated | Wikipedia Namma Metro |
| Plan: 5 min peak, 10 min other times once whole line open | Nov 2024 | DH, search snippet **[not confirmed]** |
| 5-6 min intervals | 3 Aug 2026 | bengalurumetro.in (aggregator, weak): https://bengalurumetro.in/news/namma-metro-green-line-new-trains-2026.html |
| New trains do not cut waiting times at first | 18 Sep 2026 | NativePlanet (link above) |

### 4.3 Yellow Line

| From | Peak | Off-peak | Weekend | Trains | Source |
|---|---|---|---|---|---|
| 11 Aug 2025 | 25 min | | | 3 | Railway Gazette, 12 Aug 2025 |
| Dec 2025 - Mar 2026 | 13 min, then 9 min | 14 min (Mar 2026) | 15 min Sunday (Dec 2025) | 6 to 8 | research/ridership.md (DH, not read) |
| 3 Jun 2026 | 7 min | 10 min | 10 min **[weekend figure from snippet, not confirmed]** | 10 | Goodreturns, 3 Jun 2026 (peak); off-peak from NativePlanet 17 Jul 2026 and Oneindia 26 Jul 2026 |
| Late Jul 2026 | 7 min | 10 min | | 10 running, 13th about to enter | Oneindia, 26 Jul 2026 |

- BMRCL target: 4-5 min at peak with all 15 trains (13 running). Oneindia, 26 Jul 2026; NativePlanet, 17 Jul 2026.
- Peak windows: 8:00-12:00 and 16:00-21:00 weekdays. Search snippet of NativePlanet, Jun 2026 **[not confirmed]**.
- **Gap Aug-Nov 2026:** no report found saying 13 trains entered service or the 4-5 min target was reached.

### 4.4 Pink Line (Kalena Agrahara to S.G. Palya / Tavarekere, from 14 Nov 2026)

| Item | Value | Source |
|---|---|---|
| Weekday peak | 8 min | Oneindia, 13 Nov 2026: https://www.oneindia.com/bengaluru/namma-metro-pink-line-timetable-check-first-train-last-train-and-weekend-service-timings-8258983.html |
| Weekday off-peak | about 10 min | same |
| Saturday-Sunday | 10 min | same |
| Why 8 not 5 min | BMRCL cited turnaround time at the two end stations | Goodreturns, 13 Nov 2026 (link above) |
| First train | 4:55 am Monday, 6:00 Tue-Sat, 7:00 Sunday | Oneindia, 13 Nov 2026 |
| Last train | 22:50 from Kalena Agrahara, 22:54 from S.G. Palya | same |
| Future | Frequency "may be changed" with demand and more trains | same |

Date note: Global Railway Review (16 Nov 2026) and one Construction World item say revenue service began 16 Nov 2026. Oneindia and research/ridership.md say 14 Nov 2026. Use 14 Nov 2026 for the public opening.

### 4.5 Blue Line (not open)

- Trial runs Baiyappanahalli to KR Puram to Doddanekundi started Nov 2026. Telangana Today, 11 Nov 2026: https://telanganatoday.com/bengaluru-metro-blue-line-begins-trial-runs-airport-connectivity-a-step-closer
- Opening of 2A (Silk Board to KR Puram) reported variously as Mar 2027, May 2027 and mid-2027. See research/future-lines.md.
- Design frequency for Blue: not found in this search.

### 4.6 Phase 3 and 3A

- **Orange (Phase 3, 44.65 km, two corridors):** 252 standard-gauge coaches to be bought, funded partly by the JICA loan. 3-car trains on Hosahalli to Kadabagere, 6-car on the main corridor. Search snippets of DH **[not confirmed]**. No rolling stock or signalling tender found as of Dec 2026. Civil tenders floated 13 Jan 2026: TMRG, 14 Jan 2026: https://themetrorailguy.com/2026/01/14/bids-invited-for-bangalore-metro-phase-3s-construction-work/
- **Red (Phase 3A, Sarjapur to Hebbal):** 35 trains (up from 30), peak 4.5 min (from 5 min). DH Jul 2026 **[not read, snippet; also in research/future-lines.md]**: https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-metro-phase-3a-station-alignment-and-cost-tweaks-push-deadline-back-by-two-years-4074038
- **Grey line:** nothing found on trains or signalling.

---

## 5. Cost of one train (for "buy more trains" estimates)

| Contract | Year | Value | Per car | Per 6-car train (my sum) | Notes | Source |
|---|---|---|---|---|---|---|
| BEML Phase 1, 150 cars (50 x 3-car) | 2009 | Rs 1,672.50 crore | Rs 11.15 crore (my sum) | about Rs 67 crore (2 x 3-car) | Includes spares and training. 2009 prices | Wikipedia Namma Metro |
| BEML middle cars, 150 cars | 2017 | Rs 1,421 crore | Rs 9.47 crore (my sum) | about Rs 57 crore | Cars only, to lengthen trains | TMRG, 28 Mar 2017 |
| CRRC/Titagarh 4RS-DM, 216 cars | 2019 | Rs 1,578 crore | Rs 7.31 crore (my sum) | about Rs 44 crore | Lowest ever; supplier then ran 5 years late. Rs 855 crore figure also reported | Railway Gazette, 16 Feb 2024 |
| BEML 5RS-DM, 318 cars | 2023 | Rs 3,177 crore | Rs 9.99 crore with 15-yr maintenance (my sum). Supply only about Rs 7.74 crore + Rs 0.13 crore/car/yr maintenance **[DH snippet, not confirmed]** | about Rs 60 crore with maintenance; about Rs 46 crore supply only | Driverless, CBTC-ready | TMRG, 8 Aug 2023 |
| BEML variation 1, 42 cars (Pink) | Mar 2025 | Rs 405 crore | Rs 9.64 crore (my sum) | about Rs 58 crore | | BEML press release, 28 Mar 2025 |
| BEML variation 2, 36 cars (Yellow) | Dec 2025 | Rs 414 crore | Rs 11.5 crore (my sum) | **Rs 69 crore** | Most recent price. Must fit Siemens CBTC | PSU Watch, 3 Dec 2025 |

**Suggested app default:** Rs 69 crore per 6-car train (Dec 2025 BEML price, latest real contract). Use Rs 58-60 crore as a low case. Signalling, depot space and staff are extra.

---

## 6. Main gaps

1. **Purple and Green peak gaps in late 2026.** No BMRCL timetable or dated 2026 news article with numbers was readable. Figures above are older or weak.
2. **Yellow Line after July 2026.** Not found whether 13 trains are now running or whether the 4-5 min target has been reached.
3. **Yellow Line operation mode.** Whether trains now run without a driver (true GoA4) is not confirmed.
4. **Pink Line GoA4 date.** Runs GoA2 now; no date for driverless.
5. **Who signals the Phase 2 Purple/Green extensions.** DTG, but the supplier was not found.
6. **Yellow (CRRC-Titagarh) train specs.** Car width, capacity and top speed not found in any source read.
7. **Crush vs comfortable capacity.** Only one crush figure per train type found (2,004 Phase 1 six-car, from DH not read; 2,008 BEML 5RS-DM). No "comfortable" (4 per m2) figure found.
8. Deccan Herald pages could not be read (HTTP 403). Several DH facts above are from headlines or snippets and are marked.
