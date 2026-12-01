# BMTC bus research for the MetroLuru model

Compiled 2026-12-01. Every number has a source link and the source's publication date. Items marked **UNCONFIRMED** came only from a search-result summary or a secondary site and were not read in the original. Items marked **ESTIMATE** are mine.

Sources that blocked automated reading: data.opencity.in (BMTC Operational Performance Data 2012-2026 dataset, Cloudflare), opencity.in, the DULT CMP 2020 PDF on data.opencity.in, eprints.iisc.ac.in. The OpenCity dataset is likely the best single year-by-year table (fleet, schedules, km, passengers). It is worth opening by hand: https://data.opencity.in/dataset/bmtc-operation-performance-data

---

## 1. Ridership

### Daily boardings (BMTC counts tickets, so these are boardings, not people)

| Period | Boardings/day | Source (date) |
|---|---|---|
| 2014 peak | 52 lakh | [Deccan Herald, 2025-06-27](https://www.deccanherald.com/india/karnataka/bengaluru/shakti-scheme-powers-bmtc-s-passenger-numbers-3604734) |
| 2014-15 | 51.30 lakh | CAG metro audit as quoted in search results, 2026 (**UNCONFIRMED**, original not read) |
| 2017-18 | 44.37 lakh | [CAG Performance Audit of BMTC, Report 2024 (covers 2017-22)](https://cag.gov.in/uploads/download_audit_report/2024/BMTC-CAG-Report-English-0675eb03cefc943.49495445.pdf), p. 22 |
| 2019-20 | 33.10 lakh | same CAG report |
| FY 2022-23 average (pre-Shakti) | 27.34 lakh | [Deccan Herald, 2023-06-13](https://www.deccanherald.com/india/karnataka/rtcs-ridership-sees-28-jump-a-day-after-shakti-scheme-1227589.html) |
| 12 June 2023 (day after Shakti launch, 11 June 2023) | almost 35 lakh (+25%) | same DH, 2023-06-13 |
| Early/mid 2025 typical | 38 lakh | [DH, 2025-06-27](https://www.deccanherald.com/india/karnataka/bengaluru/shakti-scheme-powers-bmtc-s-passenger-numbers-3604734) (MD Ramachandran R) |
| 18 June 2025 (record since 2015) | 45.5 lakh (23 lakh women, 22 lakh men) | same DH, 2025-06-27 |
| After the Feb 2025 metro fare hike | +2 lakh/day; daily revenue Rs 6.90 cr to Rs 7.25 cr | [The Hans India, 2025-07-02](https://www.thehansindia.com/bengaluru/bmtc-sees-surge-in-passengers-after-namma-metro-fare-hike-984450) |
| March 2026 | 4.5 million (45 lakh) per day | [Deccan Herald, 2026-03-14](https://www.deccanherald.com/india/karnataka/bengaluru/why-bmtcs-big-e-bus-push-is-not-without-risks-3931367) |
| May 2026 | "30 to 35 lakh" per day | [Siasat, last modified 2026-05-21](https://www.siasat.com/bmtc-plans-direct-airport-bus-services-to-nearby-districts-3474601/amp/) (conflicts with DH; probably a loose figure) |
| Post Nov 2026 fare hike | no data found yet | |

Revenue anchors: daily traffic revenue Rs 7.19 crore; traffic revenue Rs 2,039 cr (2024-25) to Rs 2,677.51 cr (2025-26) ([DH, 2026-08-04](https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-coming-soon-audio-advertisements-on-300-bmtc-buses-4098158)). Traffic revenue appears to include the state's Shakti reimbursements, but the article does not say so (**UNCONFIRMED**).

### Women / Shakti riders

- Shakti began 11 June 2023: free travel for Karnataka-domiciled women on city, ordinary and express buses. Premium buses are excluded ([DH, 2023-06-13](https://www.deccanherald.com/india/karnataka/rtcs-ridership-sees-28-jump-a-day-after-shakti-scheme-1227589.html)).
- Azim Premji University study (Halder and Jayadev, "Gender, Welfare, and Mobility", Nov 2025). It used about 2.7 crore BMTC trip records from 1 Jan 2023 to 31 Jan 2025. Average female passengers per day went from 5,06,278 to 12,72,199 (+151%), and the women's share went from 40% to 62% ([The News Minute, 2025-11-07](https://www.thenewsminute.com/karnataka/karnataka-shakti-scheme-led-to-sustained-rise-in-women-taking-bus-rides-study)). Caution: the dataset covers only part of BMTC. 12.7 lakh women at 62% implies about 20 lakh boardings a day, about half the official total. Use the shares, not the levels.
- 18 June 2025: 23 of 45.5 lakh boardings were women (51%) ([DH, 2025-06-27](https://www.deccanherald.com/india/karnataka/bengaluru/shakti-scheme-powers-bmtc-s-passenger-numbers-3604734)).
- Statewide, women's share of passengers rose from about 39% in May 2023 to 57% in June 2023 (Swarajya, via a search summary, **UNCONFIRMED**).
- About 74.40 lakh women ride free each day across all four Karnataka RTCs ([NewsKarnataka, 2026-11-05](https://newskarnataka.com/bengaluru/bmtc-fares-rise-by-35-ksrtc-by-23-in-karnataka/05112026/)). This is the state total, not BMTC alone.
- **Model share: about 50-60% of boardings are women on Shakti (free).** Paying share is about 40-50%.

### Transfers (boardings per linked trip)

- **No published figure found.** BMTC counts boardings, so someone who takes 2 buses counts as 2 passengers. OpenCity says this, per a search summary (**UNCONFIRMED**; page blocked).
- Qualitative evidence: the CAG notes that on low-frequency routes "passengers would switch buses to finish their journeys instead of waiting" ([CAG 2024](https://cag.gov.in/uploads/download_audit_report/2024/BMTC-CAG-Report-English-0675eb03cefc943.49495445.pdf), p. 25). BMTC's trunk-feeder experiment (3A/3B/3C from Majestic) failed partly because a transfer meant a second ticket ([DH, 2018-11-27](https://www.deccanherald.com/city/bmtc-s-daily-trip-length-it-s-705149.html)). That penalty is now smaller because Shakti riders pay nothing and pass holders pay a flat price.
- Greenpeace (2022) says buses provide "more than 3.6 million trips per day" and elsewhere "approximately 4 million trips per day" ([Greenpeace India, Oct 2022](https://www.greenpeace.org/static/planet4-india-stateless/2022/10/e2cb9b42-bengaluru-report-final-1.pdf)). These are loose and do not separate trips from boardings.
- **ESTIMATE: 1.2 boardings per linked trip (range 1.1-1.3).**

### Trip length and passenger-km

- **No official BMTC passenger-km or average trip length found.**
- Greenpeace survey (558 bus users, Jan-Feb 2022): 60% of bus users travel less than 5 km per bus journey. 46% of women and 35% of men travel more than 5 km. 64% ride less than 30 minutes ([Greenpeace India, Oct 2022](https://www.greenpeace.org/static/planet4-india-stateless/2022/10/e2cb9b42-bengaluru-report-final-1.pdf)).
- Average route length was 18-21 km in 2020 ([CAG 2024](https://cag.gov.in/uploads/download_audit_report/2024/BMTC-CAG-Report-English-0675eb03cefc943.49495445.pdf), Table 3.2).
- BMTC says the load factor is about 80% ([DH, 2026-03-14](https://www.deccanherald.com/india/karnataka/bengaluru/why-bmtcs-big-e-bus-push-is-not-without-risks-3931367)). The CAG gives 68-76.5% for ordinary buses and 44-55% for premium (2017-20), on a revenue basis.
- **ESTIMATE: about 7 km per boarding (range 5-9 km), so about 3.0-3.3 crore passenger-km/day.** Cross-check: 12.28 lakh bus-km × about 25-28 people on board on average ≈ 3.1-3.4 crore pkm.

---

## 2. Fleet and service

| Item | Value | Source (date) |
|---|---|---|
| Fleet (latest) | **6,955 buses** | [DH, 2026-08-04](https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-coming-soon-audio-advertisements-on-300-bmtc-buses-4098158) |
| Daily services (schedules) | **6,272** | same |
| Daily bus-km | **12.28 lakh km** | same |
| Daily trips | **67,841** | same |
| Fleet, March 2026 | 7,152, of which 1,730 e-buses (24%) | [DH, 2026-03-14](https://www.deccanherald.com/india/karnataka/bengaluru/why-bmtcs-big-e-bus-push-is-not-without-risks-3931367) |
| Fleet, Jan 2026 | 6,740, of which 1,700 e-buses | [DH, 2026-01-29](https://www.deccanherald.com/india/karnataka/bengaluru/eka-mobility-chartered-speed-win-first-contract-to-deploy-1750-e-buses-in-bengaluru-3878071) |
| Fleet, Oct 2025 | 7,067, of which 1,799 e-buses | [DH, 2025-10-26](https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-to-get-4500-electric-buses-as-mega-tender-opens-on-november-6-3776012) |
| Fleet, Sep 2025 | >7,000; 1,568 GCC e-buses; about 61,000 trips and about 11.9 lakh km/day | [Sustainable Bus, 2025-09-08](https://www.sustainable-bus.com/news/bangalore-buses-one-fifth-fleet-7000/) |
| Fleet, May 2025 | 6,851 (5,482 diesel + 1,369 e-buses), with only 5,950 in service daily | [DH, 2025-05-12](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-to-expand-bus-services-on-high-density-routes-3535822) |
| Fleet, Mar 2022 | 6,799 buses, 5,547 schedules; 11.31 lakh km/day before Covid | [CAG 2024](https://cag.gov.in/uploads/download_audit_report/2024/BMTC-CAG-Report-English-0675eb03cefc943.49495445.pdf) |
| Km per bus per day | 203 km (2023-24), up from 186 | [Construction World](https://constructionworld.in/policy-updates-and-economic-news/bmtc-bus-logs-203-km-daily-up-9-in-1-year/56241) (undated in the results, **date UNCONFIRMED**) |
| Spare fleet | 500-600 buses kept for maintenance | [DH, 2025-05-12](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-to-expand-bus-services-on-high-density-routes-3535822) |
| Buses on ORR | >300 BMTC buses (for example 500D Silk Board-Hebbal) | [DH, 2025-07-11](https://www.deccanherald.com/india/karnataka/bengaluru/bus-priority-lanes-to-return-to-orr-tech-corridor-3625047) |

Fleet counts swing by ±300 between articles. Some count only buses on road, and retirements (400-500 a year) offset new buses.

### Frequency / headway

- In 2020, 1,414 of 2,196 routes (64%) had only one schedule, and 343 routes (16%) had more than 3. Each schedule makes about 11-12 trips a day ([CAG 2024](https://cag.gov.in/uploads/download_audit_report/2024/BMTC-CAG-Report-English-0675eb03cefc943.49495445.pdf), Table 3.2).
- In the CAG online survey (2,079 respondents), about 40% wait more than 15 min and 17% more than 30 min. 63% want higher frequency. Poor frequency and long travel time were the main reasons people gave for not using BMTC (same report).
- The busiest routes in 2018: KBS-3A with 274 trips/day, and 401M and 252F with 217 each ([DH, 2018-11-27](https://www.deccanherald.com/city/bmtc-s-daily-trip-length-it-s-705149.html)). Over about 18 service hours, that is a headway of about 4-8 min per direction.
- A Yelahanka commuter reports a bus every 5-10 min to Majestic/KR Market before Covid, against about 20 min in 2025, even at rush hour ([DH, 2025-05-12](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-to-expand-bus-services-on-high-density-routes-3535822); anecdote).
- **No official average headway was found.**

### Speed

- **No official 2024-2026 BMTC average speed found.**
- 12 km/h, with km/bus/day down from 221 to 202 ([Swarajya citing The Hindu, 2018-10-17](https://swarajyamag.com/amp/story/insta/bangalore-busses-crawl-at-12-kmph-traffic-congestion-brings-down-average-speed-of-bmtc-dip-in-revenues-reported)).
- Down to 15 km/h from 20 km/h in 2013 ([Deccan Chronicle, 2018-11-05](https://www.deccanchronicle.com/nation/current-affairs/051118/sluggish-traffic-bmtc-buses-make-fewer-trips.html), per a search summary, **UNCONFIRMED**).
- Before the ORR lane, buses averaged about 10 km/h on the ORR (UITP news item. The page now returns 404, so this is **UNCONFIRMED**).
- All traffic, rush hour: 13.9 km/h in 2025 (morning 14.6, evening 13.2), 1 km/h slower than 2024 ([TomTom Traffic Index, Bengaluru](https://www.tomtom.com/traffic-index/city/bengaluru); via a search summary).
- E-buses run only 130-140 of 190 assured km a day because of breakdowns ([DH, 2026-03-14](https://www.deccanherald.com/india/karnataka/bengaluru/why-bmtcs-big-e-bus-push-is-not-without-risks-3931367)).

### Electric share and fleet plan

- E-bus share is **about 24-25%** (1,730 of 7,152 in March 2026; ">1,700" of 6,955 by mid-2026).
- **PM E-DRIVE:** 4,500 e-buses allotted to Bengaluru (May 2025). They are leased on Gross Cost Contracts through CESL, and the scheme runs until **March 2027**. Karnataka had asked for 5,000 and says the city needs 10,000-12,000 buses. 400-500 old buses retire each year ([DH, 2025-05-24](https://www.deccanherald.com/india/karnataka/bengaluru/bmtc-fleet-to-touch-10-000-as-centre-okays-4-500-e-buses-3555307)).
- CESL opened a tender on 6 Nov 2025 for 10,900 buses across 5 cities ([DH, 2025-10-26](https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-to-get-4500-electric-buses-as-mega-tender-opens-on-november-6-3776012)). The first award was 1,750 buses to EKA Mobility + Chartered Speed (39% of the 4,500), with a stated target of **10,000 buses "over the next two years"** ([DH, 2026-01-29](https://www.deccanherald.com/india/karnataka/bengaluru/eka-mobility-chartered-speed-win-first-contract-to-deploy-1750-e-buses-in-bengaluru-3878071)). Awards for the other 2,750 were not found.
- "Over 10,000 city buses in the next few years, over 6,500 of them electric" ([DH, 2026-03-14](https://www.deccanherald.com/india/karnataka/bengaluru/why-bmtcs-big-e-bus-push-is-not-without-risks-3931367)).
- The draft CMP (Dec 2019) proposed **15,000 buses** and 11 bus corridors (202 km) ([DH, 2019-12-11](https://www.deccanherald.com/city/bengaluru-infrastructure/cmp-seeks-to-shift-people-to-public-transport-784428.html)).
- PM e-Bus Sewa (a separate scheme) was not found to give Bengaluru buses. It targets smaller cities (**UNCONFIRMED**).

---

## 3. Fares

### Current fares (from 5 Nov 2026)

[South First, 2026-11-05](https://thesouthfirst.com/karnataka/karnataka-a-day-after-fare-hike-bmtc-bus-pass-rates-raised-by-up-to-25-bjp-stages-protest-at-majestic/); [NewsKarnataka, 2026-11-05](https://newskarnataka.com/bengaluru/bmtc-fares-rise-by-35-ksrtc-by-23-in-karnataka/05112026/); [The Week, 2026-11-04](https://www.theweek.in/news/biz-tech/2026/11/04/karnataka-bus-fare-hike-check-revised-rates-for-state-run-ksrtc-bmtc-buses-from-tonight.amp.html)

| Item | Old | New |
|---|---|---|
| Ordinary, minimum | Rs 6 | **Rs 10** |
| Ordinary, maximum | Rs 35 | **Rs 45** |
| Ordinary, by distance | | up to 2 km +Rs 4; 2-4 km +Rs 6; longer trips up to +Rs 12 |
| Average BMTC increase | | **32-35%** |
| Vajra AC, minimum | Rs 15 | Rs 20 |
| Vajra AC, maximum (60 km) | Rs 75 | Rs 90 (+Rs 5 up to 6 km, +Rs 10 for 6-18 km, up to +Rs 15) |
| Vayu Vajra (airport), maximum | Rs 405 | Rs 425 |
| Non-AC daily pass | Rs 80 | **Rs 100** |
| Volvo daily pass | Rs 140 | Rs 175 |
| Weekly pass | Rs 350 | Rs 420 |
| Non-AC monthly pass | Rs 1,200 | **Rs 1,500** |
| Diamond Volvo monthly | Rs 2,000 | Rs 2,500 |

- A full stage-by-stage table was **not found**. BMTC stages are about 2 km each.
- Earlier changes:
  - **5 Jan 2025:** +15%, minimum fare Rs 5 to Rs 6 ([DH, 2025-01-02](https://www.deccanherald.com/india/karnataka/karnataka-announces-15-hike-in-bus-faresfrom-january-5-3339339)).
  - Daily pass Rs 70 to Rs 80 in Jan 2025 ([Coachbuilders India](https://coachbuildersindia.com/bmtc-bus-pass-new-prices-revised-rate), **UNCONFIRMED**).
  - Before that, +17% in April 2014, then -2% a year later.
  - BMTC asked for +40% in June 2026 ([DH, 2026-08-04](https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-coming-soon-audio-advertisements-on-300-bmtc-buses-4098158)). The fare regulatory committee recommended 45% ([NewsKarnataka](https://newskarnataka.com/bengaluru/bmtc-fares-rise-by-35-ksrtc-by-23-in-karnataka/05112026/)).
  - A regulator is planned to revise fares about every two years ([DH](https://www.deccanherald.com/india/karnataka/bus-fares-to-rise-every-two-years-karnataka-government-to-set-up-regulatory-panel-3738221), not read).
- Vistar passes for extended areas (from 2 June 2026): daily Rs 120, weekly Rs 550, monthly Rs 1,200, extended monthly Rs 1,500 (Asianet, via a search summary, **UNCONFIRMED**; probably before the November hike).

### Average fare

- **No official average fare per paying passenger was found.**
- **ESTIMATE:** Rs 7.19 cr a day ÷ about 44 lakh boardings ≈ Rs 16 per boarding, if traffic revenue includes Shakti reimbursement. Pre-hike ordinary fares for a typical 5-8 km trip were Rs 12-20, which fits. After the Nov 2026 hike, use **about Rs 20 for a typical paid ordinary trip** (ESTIMATE). Women on Shakti pay Rs 0 on ordinary buses.

---

## 4. Bus priority and elasticities

### ORR bus priority lane (Silk Board to KR Puram, 17 km)

- **Opened in Nov 2019**, not 2020.
  - BMTC buses and emergency vehicles only. Rs 500 fine, then Rs 1,000 for repeat offences. Enforcement began 30 Nov 2019 ([DH, 2019-12-27](https://www.deccanherald.com/specials/point-blank/priority-one-public-transport-789310.html)).
  - Protected by about 25,000 fibre bollards ([DH, 2026-05-15](https://www.deccanherald.com/india/karnataka/bengaluru/orr-bus-priority-lane-revival-can-bengaluru-succeed-where-most-indian-cities-have-failed-4003873)).
- **Measured or claimed effects:**
  - BMTC says bus travel time fell by 15 min, fuel use dropped, and passengers rose 4-5% ([DH, 2025-07-11](https://www.deccanherald.com/india/karnataka/bengaluru/bus-priority-lanes-to-return-to-orr-tech-corridor-3625047), BMTC Chief Traffic Manager). This is an operator claim; no method was published.
  - The DH 2026 article repeats it: -15 min, +4% commuters ([DH, 2026-05-15](https://www.deccanherald.com/india/karnataka/bengaluru/orr-bus-priority-lane-revival-can-bengaluru-succeed-where-most-indian-cities-have-failed-4003873)).
  - Citizens for Bengaluru commuter survey (19-23 Nov 2019): average bus commute **58.6 to 51.9 min (-11%)**. Trips over 1 h saved 11.3 min, and trips over 2 h saved 14.7 min. Commuters spending more than 2 h fell 62%. 53% of evening commuters saw no difference ([DH, 2019-11-26](https://www.deccanherald.com/india/karnataka/bengaluru/bus-commute-time-dips-but-issues-remain-says-survey-779847.html)).
  - BMTC daily revenue on the stretch rose by about Rs 3 lakh (same DH 2019-12-27 piece).
  - Greenpeace on-board survey (979 users, May-July 2022) ([report, Sept 2023](https://www.greenpeace.org/static/planet4-india-stateless/2023/09/6e1b68ff-buslane-survey-report_final-1.pdf)):
    - 28-31% saw shorter travel time, and 57.5% saw no change.
    - 50% said speed went up and waiting time went down.
    - 3% were new bus users, and 8% became daily users after the lane.
    - 10% said they would stop using the bus without the lane.
- **Status:**
  - Lane halted in mid-2022 because of Blue Line metro construction, and the bollards were removed. Encroachment by private vehicles was a recurring problem.
  - In July 2025 BMTC announced a revival between Nov 2025 and Jan 2026 and projected at least 20 min saved ([DH, 2025-07-11](https://www.deccanherald.com/india/karnataka/bengaluru/bus-priority-lanes-to-return-to-orr-tech-corridor-3625047)).
  - In May 2026 the revival was folded into a Rs 400 cr ORR redevelopment, now as a **bus + high-occupancy-vehicle (3+ people) lane** ([DH, 2026-05-15](https://www.deccanherald.com/india/karnataka/bengaluru/orr-bus-priority-lane-revival-can-bengaluru-succeed-where-most-indian-cities-have-failed-4003873)).
  - **Whether it is running as of Dec 2026 is not confirmed.**
- Other proposed lanes: Goraguntepalya-Nayandahalli (Tumakuru Rd to Mysuru Rd), Old Airport Rd, Hosur Rd and 9 more corridors (BBMP proposal, [DH, 2019-12-27](https://www.deccanherald.com/specials/point-blank/priority-one-public-transport-789310.html)). No evidence that they were built.
- **ESTIMATE of the speed gain:** At about 10 km/h, 17 km takes about 100 min. Saving 15 min gives about 11.7 km/h, so **+15-18% bus speed with enforcement**. Survey trip times fell by 11% (-6.7 min average), so use +10-15% for partial enforcement.

### Elasticities

- **Frequency / service:**
  - Headway elasticity "averages 0.5, with greater effects where service is infrequent". Service elasticity overall is 0.5-0.7 in the short run and 0.7-1.1 in the long run. Urban routes at 30-min or better headways show about 0.3 ([Litman, VTPI "Transit Price Elasticities and Cross-Elasticities", updated 2025-06-17](https://www.vtpi.org/tranelas.pdf), pp. 11, 20).
  - Fearnley and Bekken (2005), local public transport: service level 0.43 short run, 0.75 long run (same PDF, Table 12).
  - **India:** Deepa, Pinjari et al. (2022), a direct demand model of BMTC morning-peak stop ridership. More frequency raises ridership on low-frequency routes, with diminishing returns as frequency rises. Metro and route competition matter. The abstract gives no number ([Transportation Research Part A 163:126-147, 2022](https://ideas.repec.org/a/eee/transa/v163y2022icp126-147.html)).
  - Deb and Filippini (2013), 22 Indian states, 1990-2001: service coverage was the most important lever (search summary, **UNCONFIRMED** numbers).
- **Fare:**
  - Litman's recommended overall values are -0.2 to -0.5 short run and -0.6 to -0.9 long run. Fearnley and Bekken give -0.44 short run and -0.76 long run. Off-peak is about twice peak ([VTPI 2025](https://www.vtpi.org/tranelas.pdf)).
  - **India:** Deb and Filippini (2013), state bus panel: **-0.38 short run, -1.03 long run** ([J. Transport Economics and Policy 47(3):419-436](https://econpapers.repec.org/RePEc:tpe:jtecpo:v:47:y:2013:i:3:p:419-436); values from a search summary, **UNCONFIRMED** in the original).
  - Local natural experiment (metro, not bus): the Feb 2025 Namma Metro fare rise (+46-51% average) cut average daily ridership from 8.03 lakh (Jan) to 7.24 lakh (Mar), -10%. That implies **about -0.2 short run**, and ridership recovered within about 5 months ([DH, 2025-07-24](https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-ridership-rebounding-to-pre-fare-hike-levels-3645244)). BMTC gained about 2 lakh/day at the same time (cross effect) ([Hans India, 2025-07-02](https://www.thehansindia.com/bengaluru/bmtc-sees-surge-in-passengers-after-namma-metro-fare-hike-984450)).
- **Free fares (Shakti):** female boardings went up 2.5 times. Total BMTC boardings went from 27.3 lakh to about 38-45 lakh (+40-65%) over two years, with fleet roughly flat.

---

## 5. Mode share and BMTC compared with metro

- **Draft CMP (DULT/BMRCL, Oct-Dec 2019):**
  - Public transport (bus + metro) is **30%** of trips today ([DH, 2019-12-11](https://www.deccanherald.com/city/bengaluru-infrastructure/cmp-seeks-to-shift-people-to-public-transport-784428.html)) or **32%** (Greenpeace citing the draft CMP, [Oct 2022](https://www.greenpeace.org/static/planet4-india-stateless/2022/10/e2cb9b42-bengaluru-report-final-1.pdf)).
  - Business as usual 2035, peak hour: car/taxi 30%, two-wheeler 29%, public transport 36%.
  - CMP target for 2035: public transport 73%, car/taxi 17%, two-wheeler 8%.
  - The base-year bus-only share and the motorised-only share were **not confirmed**, because the CMP 2020 PDF was blocked: [DULT CMP 2020 on OpenCity](https://data.opencity.in/dataset/7c5d56b4-3cc7-407a-842a-5cacd28a46f3/resource/538f7e60-4546-4573-aafb-0a1da8787293/download/dult-comprehensive-mobility-plan-2020.pdf).
- **Census 2011, work trips:** bus 28% (men 27%, women 30%). Personal two- and four-wheelers together about 25% ([Greenpeace, 2022](https://www.greenpeace.org/static/planet4-india-stateless/2022/10/e2cb9b42-bengaluru-report-final-1.pdf)).
- Older splits of all trips incl. walk, public transport share (from a search summary of a comparison table; original source **UNCONFIRMED**): Wilbur Smith 2008 35%; Bangalore Mobility Indicators 2011 27%; WRI household survey 2013 35%.
- **ESTIMATE for bus share of motorised trips:** about 35-40% in 2026. This assumes public transport is about 30-32% of all trips with metro a small part, and walking/cycling about 25-30% of all trips. Rough derivation only.
- **BMTC compared with Namma Metro:**
  - Metro carries "just over a million" a day, against BMTC's 4.5 million ([DH, 2026-03-14](https://www.deccanherald.com/india/karnataka/bengaluru/why-bmtcs-big-e-bus-push-is-not-without-risks-3931367)). Metro averaged 7.90 lakh in June 2025 ([DH, 2025-07-24](https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-ridership-rebounding-to-pre-fare-hike-levels-3645244)), and a CAG-linked report puts it at about 10.5 lakh ([Hans India](https://www.thehansindia.com/news/cities/bengaluru/namma-metro-ridership-falls-short-of-dpr-targets-cag-1136216), not read; **UNCONFIRMED**).
  - **BMTC carries about 4 to 4.5 times as many boardings as the metro.** The metro counts station entries, so after transfers the ratio of linked trips is about 3.5-4 to 1 (ESTIMATE).
  - CAG observed that BMTC + metro together carry fewer riders than BMTC alone did in 2014-15 (search summary, **UNCONFIRMED**).

---

## Suggested model inputs

| Input | Value | Basis |
|---|---|---|
| Bus boardings per day (2026) | **44 lakh** (range 38-46) | DH 2026-03-14 (45 lakh), DH 2025-06-27 (38 typical, 45.5 peak). Hold the Nov 2026 fare hike out until data appears. |
| Pre-Shakti baseline (FY 2022-23) | 27.3 lakh | DH 2023-06-13 |
| Share of boardings that are free Shakti women | 0.55 (range 0.50-0.62) | DH 2025-06-27 (51%), APU study (62%) |
| Boardings per linked trip | **1.2** (range 1.1-1.3) | ESTIMATE, no published figure |
| Linked bus trips per day | **about 37 lakh** (44 / 1.2) | ESTIMATE |
| Average trip length per boarding | about 7 km (range 5-9) | ESTIMATE from the Greenpeace 2022 survey + bus-km × occupancy |
| Passenger-km per day | about 3.1 crore | ESTIMATE |
| Fleet today | **6,955** (Aug 2026); 7,152 in Mar 2026 | DH 2026-08-04, DH 2026-03-14 |
| Daily services / bus-km / trips | 6,272 / 12.28 lakh km / 67,841 | DH 2026-08-04 |
| E-bus share | 0.25 | DH 2026-03-14 |
| Planned fleet | **10,000 by about 2028** (4,500 PM E-DRIVE e-buses, 1,750 awarded Jan 2026; 400-500 retire each year). Stretch: 15,000 (draft CMP 2019) | DH 2025-05-24, 2026-01-29; DH 2019-12-11 |
| Average wait at today's frequency | about 10 min all-day network average; 3-5 min on top trunk corridors at peak; 15-30 min on the 64% of routes with one schedule | ESTIMATE from CAG 2024 (40% wait >15 min, 17% >30 min) and route trip counts (DH 2018) |
| Bus speed, all-day / peak | about 15 km/h all-day / about 11-12 km/h peak (ORR peak about 10 km/h) | ESTIMATE from 2018 BMTC figures (12-15 km/h) and TomTom 2025 rush hour 13.9 km/h for all traffic |
| Bus-lane speed gain | **+15%** (range +10 to +18%); ridership on the corridor +4-5% | BMTC claim of -15 min on 17 km (DH 2025-07-11); CfB survey -11% trip time (DH 2019-11-26) |
| Frequency (headway) elasticity | **0.5** short run (0.3 where headway is already ≤30 min, higher where service is sparse); 0.75 long run | Litman/VTPI 2025; Fearnley and Bekken 2005; diminishing returns per Deepa et al. 2022 (Bengaluru) |
| Fare elasticity | **-0.35** short run (range -0.2 to -0.45); about -0.8 to -1.0 long run | Deb and Filippini 2013 India -0.38 (UNCONFIRMED), VTPI 2025 -0.2 to -0.5, Namma Metro 2025 about -0.2 |
| Typical paid fare (after Nov 2026) | min Rs 10, max Rs 45, typical about Rs 20; daily pass Rs 100; monthly Rs 1,500 | South First 2026-11-05; typical fare is an ESTIMATE |
