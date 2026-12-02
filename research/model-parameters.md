# Model parameters for the Bengaluru metro sketch model

Researched 2026-12-01 (web research only). Every number below comes from the cited source.
"Derived" means my own arithmetic on source numbers, shown so it can be checked.
**WEAK** marks press reports, blogs, secondary summaries, or sources I could not open in full.
"not found" means I searched and found no citable value. No number here is invented.

---

## 1. Mode choice and value of time

| Parameter | Value | Unit | Applies to | Source (org/authors, year) | URL |
|---|---|---|---|---|---|
| Value of in-vehicle time (IVT) | 0.77 to 0.82 (= Rs 46 to 49/h, derived) | Rs/min | Mumbai commuters, all modes, 2019 household survey; 40 to 42% of mean wage | Suri and Cropper, "The Benefits of Public Transit to Households: Evidence from India", NBER WP 34613, Dec 2025 | https://econ.umd.edu/sites/www.econ.umd.edu/files/pubs/NBER%20w34613.pdf |
| Value of out-of-vehicle time (OVT) | 1.41 to 1.45 (= Rs 85 to 87/h, derived) | Rs/min | Same; 73 to 74% of mean wage. OVT/IVT ratio about 1.8 (derived) | Suri and Cropper 2025 (as above) | as above |
| OVT = 2 x IVT | 2.0 | ratio | Jakarta (Kreindler et al. 2023), cited by Suri and Cropper | Suri and Cropper 2025 | as above |
| Value of time by segment | 3.56 (male) to 6.52 (medium income); salaried 3.67, work trips 4.91, low income 3.92 (= Rs 214 to 391/h, derived) | Rs/min | Bengaluru low-income households, MNL (metro, bus, auto, 2W, car, cycle, walk, shared ride), N = 4,394 obs, rho2 = 0.149 | Ghosh and Nagaraj (NIAS), arXiv 2401.13977, 2024, Table 6. **WEAK**: preprint; its worked example (−0.013/−0.012 = 1.364) does not match its table | https://arxiv.org/pdf/2401.13977 |
| MNL time and cost coefficients | beta_time = −0.083 per min; beta_cost = −0.017 per Rs | utility units | Bengaluru, work segment (same paper) | Ghosh and Nagaraj 2024 | as above |
| Willingness to pay to save 1 h | 179.2 (132.2 if the traveller can do something else in transit) | Rs/h | Mumbai, IIT Bombay study reported in press | Hindustan Times, 9 Jun 2018. **WEAK** (press summary) | https://www.pressreader.com/india/hindustan-times-st-mumbai/20180609/281526521753805 |
| Walk / access / egress / transfer time weight | 1.5 to 2.0 | x IVT | UK urban multimodal models | DfT, TAG Unit M3.2 Public Transport Assignment Modelling, May 2024, Table 1 | https://assets.publishing.service.gov.uk/media/664f4a03f34f9b5a56adcd6d/tag-m3-2-public-transport-assignment.pdf |
| Wait time weight (initial and interchange) | 1.5 to 2.5 | x IVT | same | TAG M3.2 2024, Table 1 | as above |
| IVT weight by sub-mode | rail 1; bus 1 to 1.4; tram/LRT 0.7 to 1.1 | x rail IVT | same | TAG M3.2 2024, Table 1 | as above |
| Boarding / transfer penalty | 2 to 10 | min per transfer | same; larger for long-distance rail | TAG M3.2 2024, Table 1 | as above |
| Walk and wait multiplier (meta-analysis) | 1.50 to 1.75 (recommended reduction from the convention of 2) | x IVT | 2,872 multipliers, 606 studies, 52 countries, 1963 to 2023; RP values higher than SP | Wardman, Murphy, Ojeda-Cabral, Mitrani, Neki, Humphreys, 2026 (Elsevier), TRID record | https://trid.trb.org/View/2680681 |
| Wait time valued above IVT | qualitative only | n/a | Delhi NCR RRTS commuters | Springer, Urban Rail Transit, 2022 | https://link.springer.com/article/10.1007/s40864-022-00184-9 |
| Logit scale / nest parameters for Indian metro mode choice | not found | | | | |
| Bengaluru metro DPR value of time | not found | | | | |

## 2. Elasticities

| Parameter | Value | Unit | Applies to | Source | URL |
|---|---|---|---|---|---|
| Metro fare elasticity, short run | −0.30 (UK −0.31, non-UK −0.29) | elasticity | Metro / underground, 1 to 2 yr | Balcombe et al., TRL Report 593 "The Demand for Public Transport", 2004 (via Leeds and UCL copies) | https://discovery-pp.ucl.ac.uk/1349/1/2004_42.pdf |
| Metro fare elasticity, long run | −0.6 | elasticity | Metro, 12 to 15 yr | TRL 593, 2004 | as above |
| Bus fare elasticity | −0.4 SR; about −0.56 medium run; −1.0 LR | elasticity | Bus | TRL 593, 2004 | as above |
| Transit fare elasticity | −0.2 to −0.5 SR; −0.6 to −0.9 LR | elasticity | Transit ridership, general | Litman, VTPI, "Transit Price Elasticities and Cross-Elasticities" / TDM Encyclopedia | https://vtpi.org/tdm/tdm11.htm |
| Service frequency elasticity | 0.5 average (service expansion 0.6 to 1.0) | elasticity | Transit ridership vs vehicle-miles or hours (Pratt 1999) | Litman, VTPI TDM Encyclopedia "Public Transit Improvements" | https://vtpi.org/tdm/tdm47.htm |
| Service frequency elasticity | bus about 0.4 SR, 0.7 LR; rail "slightly higher" | elasticity | Bus frequency | TRL 2004 via Leeds KonSULT summary. **WEAK** (secondary) | https://its.leeds.ac.uk/projects/konsult/private/level2/instruments/instrument033/l2_033c.htm |
| Fuel price cross-elasticity of transit | below 0.05 when gas < $3/gal; 0.12 to 0.14 for rail when > $3/gal | elasticity | Chicago, monthly 1999 to 2010 | Savage, Transport Policy 2013 (Northwestern) | https://faculty.wcas.northwestern.edu/ipsavage/transit-gasoline.html |
| Fuel price cross-elasticity, meta-analysis | about 0.2 short run | elasticity | Countries with low transit share (meta-analysis cited by Savage) | Savage 2013 (as above). **WEAK** (second-hand) | as above |
| Parking price elasticity | −0.52 (RP), −1.07 (SP) | elasticity | Workplace parking volume | Lehner and Peer, "The price elasticity of parking: a meta-analysis", Transp. Res. A 121, 2019 | https://ideas.repec.org/a/eee/transa/v121y2019icp177-191.html |
| Parking price elasticity | −0.39 | elasticity | US, meta-analysis of 25 studies | Concas and Nayak 2012, via FHWA | https://ops.fhwa.dot.gov/publications/fhwahop23023/ch2.htm |
| Vehicle trips vs parking price | −0.1 to −0.3 | elasticity | Vehicle trips | Litman 2022, via FHWA | as above |
| Namma Metro fare hike, Feb 2025 | average fare +51.55% before discounts, +41.7% after; max hike capped at 71.42% | % | BMRCL, from 9 Feb 2025 | Deccan Herald / The News Minute. **WEAK** (press) | https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Faverage-weekday-metro-ridership-falls-by-90000-after-fare-hike-3413294 |
| Namma Metro ridership after hike | weekday 8.62 lakh to 7.72 lakh first week (−10.4%, derived); monthly avg Jan 8.03, Feb 7.49, Mar 7.24 lakh (−9.8% Jan to Mar, derived); June 7.90 lakh (recovery) | lakh/day | Whole network | Deccan Herald. **WEAK** (press, no controls) | https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-average-ridership-dropped-by-80000-in-march-begins-to-recover-3588974 |
| Implied Namma Metro fare elasticity | about −0.24 (−9.8% / +41.7%) | elasticity | Derived, short run, no control for seasonality or network change | Derived from rows above. **WEAK** | n/a |
| Delhi Metro fare hike, Oct 2017 | ridership 27.4 to 24.2 lakh/day (about −11%); fare rises 25% to 117% by distance | lakh/day | DMRC network | PTI / Business Standard (RTI data); CSE. **WEAK** | https://www.business-standard.com/article/pti-stories/fare-hike-costs-delhi-metro-3-lakh-commuters-per-day-117112400511_1.html |
| Published elasticity study of the 2025 Namma Metro hike | not found | | | | |

## 3. Access and egress

| Parameter | Value | Unit | Applies to | Source | URL |
|---|---|---|---|---|---|
| Last-mile mode share, Bengaluru | walk/NMT 66%, shared low-capacity 9%, shared high-capacity (bus) 7%, regular auto 10%, own 2W 6%, taxi 1% | % of riders | 1,800 riders at 6 Namma Metro stations, March 2023, intercept survey (existing riders only) | Mukherjee et al., WRI India + Toyota Mobility Foundation, "Improving metro access in India: evidence from three cities", July 2023, Fig. 7 | https://wri-india.org/sites/default/files/Improving%20metro%20access%20in%20India_%20Working%20Paper.pdf |
| Last-mile mode share, Delhi | NMT 39%, shared low 35%, shared high 7%, auto 10%, 2W 5%, taxi 3% | % | 3,000 riders, 10 stations, Oct 2022 | WRI India 2023 | as above |
| Last-mile trip distance | mean 2 km, median 1 km | km | Bengaluru and Delhi | WRI India 2023, Table 5 | as above |
| Station access time | median 10 min; 3rd quartile 19 min | min | Bengaluru and Delhi (Nagpur 12 / 20) | WRI India 2023, Table 7 | as above |
| Maximum acceptable access time | about 20 (incl. wait) | min | All three cities, all income groups | WRI India 2023 | as above |
| Distance band by access mode | walk/cycle up to 1 km; paratransit 1 to 3 km; own 2W beyond 3 km; bus longest | km | Three cities | WRI India 2023 | as above |
| Max feeder wait accepted | 10 | min | Feeder frequency above 10 min unlikely to be used | WRI India 2023 | as above |
| Walk share, Delhi Blue Line | 38.7% access, 43% egress; e-rickshaw 35.9% / 33.6% | % | On-board survey Feb to Mar 2021, 630 riders | Khursheed and Kidwai, J. Applied Engineering Sciences 12(1), 2022 | https://reference-global.com/download/article/10.2478/jaes-2022-0009.pdf |
| Mean walk access distance and time, Delhi | 0.81 km (SD 0.32); 11.19 min (SD 3.73) | km, min | same | Khursheed and Kidwai 2022 | as above |
| Implied walk speed | 4.3 | km/h | Derived: 0.81 km / 11.19 min | Derived | n/a |
| 85th percentile access distance, Delhi | walk 1,400 m; informal transit 5,600 m; bus/private 11,900 m (abstract). Another indexed version gives 700 / 2,900 / 6,300 m. **Conflict, check paper** | m | 4 Delhi Metro stations, distance-decay fit | Sustainability 11(16) 4295, 2019 | https://dx.doi.org/10.3390/su11164295 |
| Walk speed (design) | 1.15 (50th percentile) | m/s | Mid-block crossing, Indian cities | Safety Science, 2018 | https://doi.org/10.1016/j.ssci.2018.11.006 |
| Walk speed (US HCM) | 1.2 (1.0 if more than 20% elderly) | m/s | Crossing design | HCM 2010, cited in the Safety Science paper | as above |
| Metro walk threshold | 800 (bus 400) | m | People Near Transit, Chennai | ITDP India, PNT Chennai, 2026 | https://india.itdp.org/wp-content/uploads/2026/08/PNT_Chennai_Updated.pdf |
| Feeder / road journey speed, peak | public transport 8; private vehicles 11 | km/h | Major corridors, Bengaluru speed-and-delay survey | DULT, Comprehensive Mobility Plan for Bengaluru, 2020, p. 2-55 | https://data.opencity.in/dataset/7c5d56b4-3cc7-407a-842a-5cacd28a46f3/resource/538f7e60-4546-4573-aafb-0a1da8787293/download/dult-comprehensive-mobility-plan-2020.pdf |
| Distance-decay function, direct ridership model | method only: distance-decay weighted regression beats unweighted; coefficients not retrieved | n/a | Madrid Metro station boardings | Gutierrez, Cardozo, Garcia-Palomares, J. Transport Geography 19(6), 2011 | https://ideas.repec.org/a/eee/jotrge/v19y2011i6p1081-1092.html |
| Kuby station-boarding model | employment, population, % renters within walking distance, bus lines, P&R, centrality significant; catchment radius not retrieved | n/a | 268 US light-rail stations | Kuby, Barranda, Upchurch, Transp. Res. A 38(3), 2004 | https://ideas.repec.org/a/eee/transa/v38y2004i3p223-247.html |
| Namma Metro station-level access survey by BMRCL | not found | | | | |

## 4. Trip generation, trip length, distribution (Bengaluru)

All rows from DULT CMP 2020 (data: RITES household survey 2016, base year 2015) unless noted. URL: https://data.opencity.in/dataset/7c5d56b4-3cc7-407a-842a-5cacd28a46f3/resource/538f7e60-4546-4573-aafb-0a1da8787293/download/dult-comprehensive-mobility-plan-2020.pdf

| Parameter | Value | Unit | Note |
|---|---|---|---|
| Per capita trip rate | 1.24 incl. walk; 0.92 excl. walk; 0.91 motorised | trips/person/day | Sec. 2.5.7 |
| Mode share, all trips (2015) | walk 26%, 2W 27%, public transport (bus, metro, chartered, school) 32%, auto 7%, car/taxi 7% | % | Fig. 2-16 |
| Mode share, motorised peak-hour trips | PT 47.8%, 2W 23.5%, car/taxi 21.0%, auto 7.7%; 12.6 lakh peak-hour trips | % | Table 2-33 |
| Trip purpose | work + business 25%, education 15%, other 10%, return-home 50% | % | Fig. 2-17 |
| Average trip length by mode (Table 2-27) | car 12.8, taxi 13.1, shared taxi 15.4, 2W 8.0, auto 3.7, bus 10.7, chartered bus 15.1, school bus 5.1, cycle 2.6, walk 1.0 | km | The CMP summary page gives different values (2W 9.8, car 10.2, bus 12). **Internal conflict** |
| Vehicle occupancy | car 2.3, 2W 1.5, auto 1.8, bus 37.5 (71.5% of capacity), minibus 15 | persons/vehicle | Sec. "Mode-wise Occupancy" |
| Peak-hour trip-end model, BBMP | P = 0.0977 x Population + 1587.6; A = 0.166 x Employment + 2368.2 | peak-hour trips/zone | Annex 3.1, Table 6 (BMA, BMR rows also given) |
| Gravity deterrence, F = K e^(beta C) C^alpha (C = generalised cost) | car K 0.45, alpha −0.04, beta 0.012; 2W 0.1, 0.42, 0.03; IPT 0.5, −0.29, 0.01; PT 4, −0.24, 0.031 | n/a | Annex 3.1, Table 7, doubly constrained combined mode-distribution model. **Note**: printed signs (positive beta, positive alpha for 2W) look inconsistent with a deterrence function; units of C not stated. Use with care |
| Mode share 2019 | PT 32%, NMT 26%, car 7%, 2W 27%, rest IPT | % | RITES 2019 feasibility study, as cited by Ghosh and Nagaraj 2024. **WEAK** (second-hand) |
| Peak-hour factor (share of daily metro ridership in the peak hour) | not found | | |
| Peak-direction split for Namma Metro | not found | | |
| Trip length frequency distribution | not found (CMP gives only mean by mode) | | |

## 5. Road traffic

| Parameter | Value | Unit | Applies to | Source | URL |
|---|---|---|---|---|---|
| BPR alpha, beta (standard) | 0.15, 4 | n/a | Generic volume-delay function | Bureau of Public Roads, Traffic Assignment Manual, 1964 (standard reference; document not retrieved here) | not retrieved |
| BPR calibrated for Indian urban roads | values not in abstract; BPR fitted best vs Akcelik and conical at 8 Delhi locations | n/a | Delhi urban roads | Shanbhog and Chand, "Calibrating Volume Delay Functions for Urban Roads in Delhi", 2025 | https://trid.trb.org/View/2671565 |
| Capacity of urban arterials | 4,465 (4-lane divided), 6,264 (6-lane divided) | PCU/h | Kolkata arterials, Greenshields model; dynamic PCUs higher than IRC 106 | TRB paper 2017 (Kolkata) | https://trid.trb.org/view/1437178 |
| PCU values (IRC 106-1990) | 2W 0.5 (5% share) / 0.75 (10%); car 1.0; auto-rickshaw 1.2 / 1.0; bus and truck 2.2 / 3.7 | PCU | Urban roads, by share of the vehicle type | IRC 106-1990 via lecture slides. **WEAK** (secondary; the original PDF is a scan I could not read) | https://law.resource.org/pub/in/bis/irc/irc.gov.in.106.1990.pdf |
| IRC 106 lane capacity (PCU/h/lane) | not found (scanned document) | | | | as above |
| Indo-HCM 2017 urban PCU and capacity | not found | | | CSIR-CRRI, Indo-HCM 2017 | https://trid.trb.org/View/1509422 |
| Induced demand, VKT vs lane-km | about 1.0 (VKT rises one for one) | elasticity | US urban interstates, 1983 to 2003 | Duranton and Turner, AER 101(6), 2011 | https://economics.brown.edu/sites/g/files/dprerj726/files/news/Duranton_Turner_AER_2011.pdf |
| Induced demand, long run | centers on 1.0 (3 to 10 yr) | elasticity | Area-wide VMT vs lane-miles | Handy and Volker, UC Davis / CARB policy brief, 2025 | https://ww2.arb.ca.gov/sites/default/files/2025-04/Roadway%20Capacity%20and%20Induced%20Travel%20-%202025%20Policy%20Brief.pdf |
| Induced demand, calculator values | 1.0 interstates; 0.75 other major highways | elasticity | California (NCST calculator) | Caltrans research note, 2025 | https://dot.ca.gov/-/media/dot-media/programs/research-innovation-system-information/documents/research-notes/task4491-rns-10-2025-a11y.pdf |
| Travel demand vs travel time | −0.5 to −0.8 | elasticity | Litman recommendation, cited in NCHRP | National Academies (NAP 24680) | https://nap.nationalacademies.org/read/24680/chapter/22 |
| Cervero 2002 induced demand elasticities | not found (values not retrieved) | | | | |
| Downs-Thomson / Lewis-Mogridge | qualitative: equilibrium car speed set by door-to-door public transport speed | n/a | Congested networks with segregated rapid transit | Wikipedia summary of Thomson 1977, Downs 1962, Mogridge 1990. **WEAK** | https://en.wikipedia.org/wiki/Downs%E2%80%93Thomson_paradox |
| Transit shutdown effect on highway delay | +47% average | % | Los Angeles 2003 transit strike, regression discontinuity | Anderson, AER 104(9), 2014 | https://www.nber.org/papers/w18757 |
| New subway line effect on road delay | −15% per opening, short run (an earlier working paper found no effect) | % | Beijing 2009 to 2015 | Yang, Chen, Qin, Lu, Liu, JEEM 2017 (RFF WP) | https://www.rff.org/publications/working-papers/the-effects-of-subway-expansion-on-traffic-conditions-evidence-from-beijing/ |
| Rail expansion effect on car use | −16% auto usage | % | Beijing | Xie, Environment and Development Economics 2016 | https://www.cambridge.org/core/services/aop-cambridge-core/content/view/8C1CD8821FE0156BC819189B0D4C29D9/S1355770X16000048a.pdf/automobile-usage-and-urban-rail-transit-expansion-evidence-from-a-natural-experiment-in-beijing-china.pdf |
| Metro extension effect on local CO | −34% at a major intersection, short run | % | Delhi Metro 2004 to 2006 | Goel and Gupta, World Bank Economic Review 31(1), 2017 (not J. Public Econ.) | https://openknowledge.worldbank.org/entities/publication/bdd6d1e8-0c47-5ae4-9ef5-bb4ee9a907c8 |
| Bengaluru Yellow Line, road traffic | Hosur Road −10% day 1; −38% weekday AM peak, −37% PM peak (Aug 11 to 31 2025 vs earlier) | % | Traffic police ASTraM data | Press reports. **WEAK** (no controls) | https://oneindia.com/bengaluru/bengaluru-traffic-eases-as-namma-metro-yellow-line-opens-10-drop-on-hosur-road-011-7835111.html |
| Bengaluru Purple Line, Whitefield | congestion about −10% two weeks after opening (school holidays also cited); alerts 226 to 113 | % | Whitefield Main Road | Deccan Herald. **WEAK** | https://www.deccanherald.com/india/karnataka/bengaluru/metro-effect-traffic-congestion-on-whitefield-main-rd-down-by-10-1207921.html |

## 6. Forecast accuracy, ramp-up, riders per km

| Parameter | Value | Unit | Applies to | Source | URL |
|---|---|---|---|---|---|
| Rail ridership forecast error | overestimated by 106% on average (actual about 49% of forecast, derived); 9 of 10 projects overestimated | % | 25 to 27 rail projects, 14 countries | Flyvbjerg, Holm, Buhl, JAPA 71(2), 2005 | https://ppp.worldbank.org/public-private-partnership/sites/default/files/2022-05/wps3781.pdf |
| Rail forecast error, larger sample | overestimated by 69% on average | % | 62 rail projects | Flyvbjerg et al., 2013 | https://arxiv.org/abs/1303.6654 |
| Namma Metro actual vs DPR | best average daily 5.89 lakh vs 19.49 lakh projected (about 30%, derived); fare revenue 22.72% of projection (2016-17 to 2022-23) | % | Phases 1 and 2, data to about 2021 | CAG Performance Audit Report No. 7 of 2026 (via ThePrint / PolicyEdge; I could not download the PDF) | https://theprint.in/india/cag-flags-planning-land-acquisition-and-low-ridership-issues-in-bangalore-metro-phases-1-2/3011012/ |
| Namma Metro Phase 1 PHPDT | actual 6,429 to 8,852 vs 15,000 projected | pax/h/direction | 2021 | CAG Report 7 of 2026 (via press) | as above |
| Indian metros actual vs DPR | most 25 to 30%; Delhi 47.45% | % | All Indian metros | IIT Delhi + Infravision Foundation report (via ThePrint). Older | https://theprint.in/india/not-enough-commuters-metros-have-less-than-50-projected-ridership-says-iit-d-report/1907526 |
| Delhi Metro Phase III | 2019-20 ridership 79.02% below DPR | % | Phase III corridors | CAG 2021 | https://cag.gov.in/uploads/download_audit_report/2021/5_Chapter%201-061a88485deeec5.72765633.pdf |
| Ramp-up | +6% ridership from opening year to the first year after; significant growth in first 2 years | % | US new rail projects | Shinn and Voulgaris, TRR 2673(10), 2019 | https://www.worldtransitresearch.info/research/7716 |
| Year-by-year share of mature ridership | not found | | | | |
| Riders per route-km | Bengaluru 9,456; Delhi 8,543 (14,570 in 2016-17); Chennai 2,553 | daily riders/km | FY 2019-20 | Citizen Matters. **WEAK** (press) | https://citizenmatters.in/india-metro-rail-systems-bengaluru-chennai-delhi/ |
| Riders per route-km, Mumbai | Line 1: 47,237; Lines 2A + 7: 9,573; monorail 612 | daily riders/km | Aug 2025 | Free Press Journal. **WEAK** | https://www.freepressjournal.in/mumbai/mumbai-metro-monorail-near-10-lakh-daily-ridership-milestone |
| Delhi Metro 2025 | 64.6 lakh/day average on about 416 km (about 15,500/km, derived; counts journeys incl. line changes) | | 2025 | NewKerala (DMRC figures). **WEAK** | https://www.newkerala.com/news/a/delhi-metro-handled-record-2358-cr-passenger-journeys-807.htm |
| Namma Metro ridership | FY 2024-25 average 7.58 lakh/day; April 2026 about 9.16 lakh/day on about 96 km (about 9,500/km, derived) | | | Deccan Herald; Wikipedia. **WEAK** | https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-revenue-crosses-rs-1-000-cr-but-losses-widen-3833477 |
| Hyderabad Metro | FY 2024-25 average 4.44 lakh/day on 69 km (about 6,400/km, derived) | | | L&T Metro annual report via Siasat. **WEAK** | https://www.siasat.com/hyderabad-metro-eyes-12-5l-riders-but-laid-no-new-track-in-a-year-3518542/ |
| Kochi Metro | 3.65 crore riders in 2025 (about 1 lakh/day, derived); route length not verified here | | 2025 | Construction World. **WEAK** | https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/kochi-metro-network-ends-2025-with-record-ridership/84046 |

## 7. Transit-oriented development

| Parameter | Value | Unit | Applies to | Source | URL |
|---|---|---|---|---|---|
| Built-environment elasticities | no variable has weighted mean absolute elasticity above 0.39; transit use tied most to distance to transit and street network design | elasticity | Meta-analysis of US studies | Ewing and Cervero, JAPA 76(3), 2010 | https://ideas.repec.org/a/taf/rjpaxx/v76y2010i3p265-294.html |
| Transit-use elasticities for density, distance to stop, intersection density | not found (table paywalled; I did not verify specific values) | | | | |
| Karnataka TOD policy (approved 2022): core zone | within about 500 m (6-minute walk) of station | m | Metro and mass transit | Deccan Herald, 2022 | https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fkarnataka-govt-approves-transit-oriented-development-policy-1163406.html |
| Karnataka TOD: feeder catchment | up to 2 km with designed feeder service | km | same | Deccan Herald 2022 | as above |
| Bengaluru TOD draft (Jan 2019): zones | intense zone 500 m; standard zone 500 to 1,000 m either side of corridor | m | Annex 4.1 of CMP 2020 | DULT CMP 2020 | (CMP URL in section 4) |
| Bengaluru TOD draft: FSI uplift | +50% intense zone; +25% standard zone | % | Draft BMRCL TOD, not confirmed in final policy. **WEAK** | Deccan Herald | https://www.deccanherald.com/city/far-5-to-boost-vertical-growth-732886.html |
| National TOD Policy minimum FAR | 300 to 500% (higher by city size) | % | India | MoHUA National TOD Policy 2017 | https://ncrtc.in/wp-content/uploads/2022/09/NATIONAL-TOD-POLICY.pdf |
| Population share within 500 m target | not found | | | | |
| Population within 1 km of planned network | about 43% of 8.4 million | % | Proposed long-term Bengaluru network (model study) | IIM Bangalore WP 723, 2025 | https://www.iimb.ac.in/sites/default/files/2025-08/WP%20No.%20723.pdf |

## 8. Capacity

| Parameter | Value | Unit | Applies to | Source | URL |
|---|---|---|---|---|---|
| 6-car train capacity | 2,004 (3-car: 975) | passengers | Namma Metro, BMRCL MD statement | The News Minute. **WEAK** (press) | https://www.thenewsminute.com/article/green-line-bengaluru-s-namma-metro-gets-its-first-six-car-train-95801 |
| 6-car capacity and peak headway | 2,000 per trip; 1 train every 4 min at peak | pax, min | Bengaluru Metro Phase 2 | JICA technical document | https://www.jica.go.jp/english/our_work/social_environmental/id/asia/south/india/c8h0vm0000fajvrv-att/c8h0vm0000fc3q14.pdf |
| Implied line capacity at 4 min | 30,000 | PHPDT | Derived: 15 trains/h x 2,000 | Derived | n/a |
| Silk Board to KR Puram line | 37,776 at 4 min headway | PHPDT | DPR figure reported by blog. **WEAK** | The Metro Rail Guy, 2016 | https://themetrorailguy.com/2016/11/11/bmrcl-reveals-silk-board-kr-puram-lines-detailed-project-report/ |
| Standing density, design full load | 8 | persons/m2 | Indian metro rolling stock standard | MoHUA, Rolling Stock and Signalling Standardisation report, 2017 | https://www.mohua.gov.in/upload/uploadfiles/files/Final%20report%20of%20Rolling%20Stock%20Signaling%20Standardization%20-%2021_04_17.pdf |
| Standing density, operational load | 6 | persons/m2 | same | MoHUA 2017 | as above |
| Heavy metro threshold | PHPDT above 15,000 for at least 5 km, else BRT | pax/h/direction | Metro appraisal rule cited by CAG | CAG Report 7 of 2026 (via search snippet) | https://saiindia.gov.in/webroot/uploads/download_audit_report/2026/CAG-Report-No.-7-of-2026-(English)-06a79ba08602d89.76651635.pdf |
| Observed load per trip | 1,760 average | pax/trip | Namma Metro 2019 | Deccan Chronicle. **WEAK** | https://www.deccanchronicle.com/nation/current-affairs/060819/bengaluru-bigger-trains-longer-wait-times-at-metro-stations.html |
| Official minimum design headway (signalling) | not found | | | | |

## 9. Energy and emissions

| Parameter | Value | Unit | Applies to | Source | URL |
|---|---|---|---|---|---|
| BMRCL traction power | about 65 lakh kWh per month (about 78 GWh/yr, derived) | kWh | Third-rail traction, 56 km network (early 2020s) | Swarajya. **WEAK** (press, undated) | https://swarajyamag.com/infrastructure/namma-metro-may-save-rs-65-lakh-a-month-now-is-the-time-to-consolidate-and-make-things-better |
| BMRCL solar generation | about 1.8 lakh kWh per month (about 2.8% of traction, derived) | kWh | BMRCL rooftop solar | Swarajya. **WEAK** | as above |
| Blue Line projected demand | 152 GWh/yr; solar phase could cover 36.5% | GWh | ORR-Airport Blue Line (IISc study, 2026) | Swarajya. **WEAK** | https://swarajyamag.com/amp/story/news-brief/bengaluru-metro-blue-line-could-run-entirely-on-solar-power-iisc-study-finds-annual-savings-may-cross-rs-2600-crore |
| BMRCL official annual energy use, renewable share bought | not found | | | | |
| Delhi Metro traction energy per pkm | about 0.041 (derived: 699,000 MWh / 16.998 bn pkm; year not stated) | kWh/pkm | DMRC | TERI, "Per passenger emission in Delhi, different modes" | https://teriin.org/sites/default/transport/Per_passenger_emission_in_Delhi_Different_Modes.pdf |
| Delhi Metro total energy | 1,117 million kWh (trains + auxiliaries); traction 65% | kWh | 2018-19 | ASHRAE-listed source / Business Standard. **WEAK** | https://www.business-standard.com/article/companies/delhi-metro-first-in-the-world-to-go-completely-green-117080100455_1.html |
| India grid emission factor | weighted average 0.727; build margin 0.552; combined margin 0.757 | tCO2/MWh | FY 2023-24, CEA CO2 Baseline Database v20.0 (Dec 2024) | Saur Energy summary of CEA. **WEAK** (not checked against CEA PDF; v21 has FY 2024-25 and v22 revises 2023-24) | https://www.saurenergy.com/solar-energy-news/ceas-co2-baseline-database-impact-of-re-on-indian-grid-emissions-intensity |
| CEA FY 2024-25 factor (v21/v22) | not found (PDF not downloadable) | | | CEA | https://cea.nic.in/wp-content/uploads/baseline/2026/09/User_Guide__Version_22.0.pdf |
| BMTC fuel efficiency | 3.9 (Volvo AC diesel: 2.3) | km/litre | BMTC fleet (year not given) | The Quint / Sabrang; Deccan Herald. **WEAK** | https://www.thequint.com/news/bengaluru-buses-indias-best-least-money-transportation-transport |
| BMTC diesel use | about 2.5 lakh litres/day; 6,700+ buses | litres/day | BMTC fleet | Citizen Matters. **WEAK** | https://citizenmatters.in/insufficient-budgetary-allocation-bmtc-84672 |
| BMTC CO2 per bus-km | about 0.69 (derived: 2.68 kg CO2/litre diesel / 3.9 km/l; the 2.68 factor is a common default I did not verify) | kg CO2/bus-km | Derived. **WEAK** | n/a |

---

## Recommended defaults for a sketch model

One value per parameter. Where I had to pick inside a range, it says "choice".

| Parameter | Default | Source |
|---|---|---|
| Value of in-vehicle time | Rs 0.8/min (Rs 48/h, 2019 rupees); sensitivity up to Rs 4/min | Suri and Cropper 2025 (Mumbai); upper test from Ghosh and Nagaraj 2024 (Bengaluru) |
| Out-of-vehicle (walk, wait, transfer) weight | 1.8 x IVT | Suri and Cropper 2025 (OVT/IVT about 1.8); inside TAG 1.5 to 2.5 and Wardman 2026 1.5 to 1.75 |
| Transfer penalty | 5 min per transfer (choice) | TAG M3.2 2024 range 2 to 10 min |
| Metro IVT weight vs bus IVT | rail 1.0, bus 1.2 (choice) | TAG M3.2 2024 (bus 1 to 1.4) |
| Fare elasticity, metro | −0.3 short run; −0.6 long run | TRL 593 (2004); Namma Metro 2025 hike implies about −0.24 (derived, weak) |
| Frequency elasticity | 0.5 | Litman VTPI (Pratt 1999) |
| Fuel price cross-elasticity of transit | 0.1 (choice) | Savage 2013 range 0.05 to 0.14 |
| Vehicle trips vs parking price | −0.2 (choice) | Litman via FHWA, −0.1 to −0.3 |
| Walk catchment | 1 km; 85th percentile walk 1.2 to 1.4 km | WRI India 2023; Sustainability 2019 (Delhi) |
| Walk speed | 4.3 km/h | Derived from Khursheed and Kidwai 2022 (Delhi) |
| Max station access time | 20 min (median 10) | WRI India 2023 |
| Access mode shares at Bengaluru stations | walk 66, auto 10, shared auto 9, bus 7, 2W 6, taxi 1 (%) | WRI India 2023 |
| Peak road speed: car/2W, bus/feeder | 11 km/h, 8 km/h | DULT CMP 2020 |
| Trip rate | 0.91 motorised trips/person/day (1.24 incl. walk) | DULT CMP 2020 |
| Mean trip length | car 12.8, 2W 8.0, auto 3.7, bus 10.7 km | DULT CMP 2020, Table 2-27 |
| Gravity deterrence | calibrate to the mean trip lengths above; CMP Tanner parameters exist but signs look odd | DULT CMP 2020 Annex 3.1 |
| Vehicle occupancy | car 2.3, 2W 1.5, auto 1.8, bus 37.5 | DULT CMP 2020 |
| BPR alpha, beta | 0.15, 4 (calibrate locally) | BPR 1964; Delhi 2025 study supports BPR form |
| PCU | 2W 0.5, car 1.0, auto 1.0, bus 3.0 (choice inside IRC 106 ranges) | IRC 106-1990 via secondary (weak) |
| Arterial capacity | about 4,465 PCU/h for a 4-lane divided road | Kolkata TRB 2017 |
| Induced road travel elasticity | 1.0 long run (0.75 for non-freeway roads) | Duranton and Turner 2011; Handy and Volker 2025; Caltrans |
| Road delay drop when a metro line opens | 15% short run (choice of the one causal estimate) | Yang et al. 2017 (Beijing) |
| DPR forecast realism factor | actual = 30% of DPR in early years | CAG Report 7 of 2026 (Bengaluru); IIT-D 25 to 30% |
| Ramp-up | year 1 = about 94% of year 2 (6% growth), mature by year 2 to 3 | Shinn and Voulgaris 2019 (weak for India) |
| Riders per route-km benchmark | about 9,500/day | Bengaluru FY 2019-20 (Citizen Matters) and April 2026 derived |
| 6-car train capacity | 2,000 pax at 6 persons/m2; crush 8 persons/m2 | BMRCL via press; JICA; MoHUA 2017 |
| Peak headway | 4 min, giving 30,000 PHPDT | JICA Phase 2 document (derived capacity) |
| Grid emission factor | 0.727 tCO2/MWh | CEA v20 (FY 2023-24), weak until checked |
| Metro energy | 0.041 kWh/pkm | TERI, Delhi (derived) |
| Bus emissions | 0.69 kg CO2/bus-km | Derived from BMTC 3.9 km/l (weak) |

Not financial or engineering advice for a real DPR. These are sketch-level defaults.

## Gaps

1. No published logit scale or nest parameters for an Indian metro mode choice model.
2. No Bengaluru metro DPR value of time; Bengaluru values come from one preprint.
3. No controlled elasticity study of the Feb 2025 Namma Metro fare hike (only press numbers).
4. No Indian service frequency or fuel cross-elasticity estimate.
5. No BMRCL station-level access survey; Bengaluru 85th percentile walk distance not found.
6. Gutierrez 2011 and Kuby 2004 decay functions and catchment radii not retrieved (paywalled).
7. Peak-hour factor and peak-direction split for Namma Metro not found.
8. CMP 2020 trip lengths conflict between summary and Table 2-27; CMP gravity parameter signs look wrong.
9. IRC 106-1990 lane capacities and Indo-HCM 2017 PCU tables not read (scanned or not online); PCU values are secondary.
10. No calibrated BPR alpha/beta for Indian roads (Delhi 2025 paper exists, values not seen).
11. Cervero 2002 induced demand elasticities and Ewing and Cervero 2010 transit elasticities not verified.
12. CAG Report 7 of 2026: first only press summaries; the full PDF was later read from cag.gov.in (2 Dec 2026). See research/finance.md section 5.
13. No year-by-year ramp-up curve for an Indian metro.
14. Karnataka TOD final FAR table and any population-within-500 m target not found.
15. BMRCL official energy use, renewable purchase share, and design signalling headway not found.
16. CEA FY 2024-25 emission factor (v21/v22) not read.
17. Kochi route length and per-km ridership not verified.
