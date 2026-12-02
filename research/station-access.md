# Station access: walking and parking

Research for MetroLuru, 2 Dec 2026. Question: how should the app rate walking access to each metro station, and how should it show parking? What does accepted practice say, and what Bengaluru data exists?

Rules used here: every number has a source and the source's date. "Not confirmed" means the number was only seen in a search snippet, not on a page I read. "Not read" means the site blocked automated fetching (HTTP 403) or was down. OSM counts in section 5 are my own, from the extract `research/osm/walk.json` (OSM data as of 2026-12-02 07:54 UTC).

---

## 1. Accepted methods to rate walking around a station

### 1.1 ITDP TOD Standard

ITDP scores places out of 100 points across 8 principles. Walk and Connect are 15 points each. Shift (less space for cars) is 20. There is a "station area evaluation" mode with its own, graded thresholds.

Versions read:
- v2.1 (2014), English: [ITDP India copy](https://indiastaging.itdp.org/wp-content/uploads/2023/04/01.TOD-Standard_Final.pdf) (PDF dated March 2014). Bands: Gold 85 to 100, Silver 70 to 84, Bronze 55 to 69.
- v3.0 (2017), Indonesian edition: [ITDP Indonesia](https://itdp-indonesia.org/wp-content/uploads/2019/10/TOD-Standard-3.0.pdf) (PDF dated Sept 2017). Bands: Gold 86 to 100, Silver 71 to 85, Bronze 56 to 70. Same metric names, now numbered 1.A.1 and so on.

Station area definition (v2.1, p. 10): "the area within reasonable walkable distance of a transit station". ITDP recommends a 1 km walk (about 20 minutes at 3 km/h including waits), "at the discretion of the users".

Walk and Connect metrics, station area scoring:

| Metric | What it measures | Station area thresholds and points | From OSM? |
|---|---|---|---|
| 1.1 / 1.A.1 Walkways (3 pts) | Share of walkway network that is complete, safe, wheelchair accessible, lit | v2.1: 100% = 3, 95% = 2, 90% = 1, below 90% = 0. v3.0: 100% = 3, 90% = 2, 80% = 1, below 80% = 0 | Only if sidewalks are mapped. In Bengaluru they are not (section 5) |
| 1.2 / 1.A.2 Crosswalks (3 pts) | Share of intersections with safe, wheelchair accessible crossings in all directions. Qualifying crossing: 2 m or wider, marked, refuge island if more than 2 lanes. Where qualifying crossings are 150 m or less apart, not every intersection needs one | v2.1: 100% = 3, 95% = 2, 90% = 1. v3.0: 100% = 3, 90% = 2, 80% = 1 | Partly: `highway=crossing` nodes exist but are incomplete |
| 1.3 / 1.B.1 Visually active frontage (6 pts) | Share of walkway segments with windows or openings to building activity | 90% = 6, 80% = 5, 70% = 4, 60% = 3, 50% = 2 (v2.1) | No |
| 1.4 / 1.B.2 Physically permeable frontage (2 pts) | Shop and building entrances per 100 m of block frontage | 5 or more = 2, 3 or more = 1 | No (shop points give a rough idea only) |
| 1.5 / 1.C.1 Shade and shelter (1 pt) | Share of walkway segments with adequate shade | 75% or more = 1 | No (tree mapping is patchy) |
| 3.1 / 3.A.1 Small blocks (10 pts) | Length of block faces between intersections of the public pedestrian network. Skip blocks along railways and motorways | Station area: 90% of blocks under 110 m = 10, under 130 m = 8, under 150 m = 6, under 170 m = 4, under 190 m = 2, else 0 (same in v2.1 and v3.0) | Yes. Street network is the most complete part of OSM |
| 3.2 / 3.B.1 Prioritized connectivity (5 pts) | Ratio of pedestrian intersections to motor vehicle intersections (4-way = 1, T = 0.75, 5-way = 1.25) | 2 or more = 5, 1 or more = 3, 0.5 or more = 1 | Partly. Needs footpaths and crossings mapped |
| 8.1 Off-street parking (10 pts) | Non-essential parking area as share of site area | 10% or less = 10 ... over 35% = 0 | Partly (parking polygons) |
| 8.2 Driveway density (2 pts) | Driveways per 100 m of block frontage | 2 or fewer = 2 | Partly |

Read: v2.1 scoring pages 31, 32, 34, 36, 37, 45, 46, 48, 60 to 64; v3.0 scorecard pages 38 to 55.

### 1.2 MoUD (now MoHUA) National TOD Policy, 2017

Read: [policy PDF, NCRTC copy](https://ncrtc.in/wp-content/uploads/2022/09/NATIONAL-TOD-POLICY.pdf) (PDF created 4 May 2017).

| Clause | What it says |
|---|---|
| 2.2, 5 | Influence zone is "within the walking distance of (500-800 m)" of stations |
| 7.1.2 | Influence zone "generally up to a radius of nearly 500-800m". Where stations are under 1 km apart, a band of about 500 m each side of the corridor, "within 10 - 12 minutes walking distance" |
| 7.5.3 | Facility hierarchy at stations: "pedestrians followed by bicycle, feeder buses, drop-off facilities and park and ride facility in the given order" |
| 7.5.4 | "Ample bicycle parking" at stations |
| 7.5.6 | Park and ride "may be provided, if needed", with "pricing that deters private vehicle use", "primarily at the end stations", fewer at intermediate stations. On-street parking prohibited in the influence area or priced above off-street |
| 7.6.2 | "Smaller blocks with a finer street network". No block size number |
| 7.6.4 | "Continuous and unobstructed footpaths of suitable width" on both sides of streets |
| 7.6.6 | 20 km/h design speed on streets of 12 m or less; 40 km/h on other streets in the zone |
| 7.8.1 | Parking supply "reduced and made expensive within the influence zone" |
| 7.8.2 | "On-street parking should be prohibited within 100 m of the transit station" except freight and disabled drop-off |
| 7.8.6 | Parking prices to vary by time of day and duration |

The policy gives distances and principles but no scoring method and no block size or footpath coverage threshold.

### 1.3 WRI India

- WRI India's Station Access and Mobility Program (STAMP) started in Bengaluru in 2017 ([WRI page](https://www.wri.org/initiatives/station-access-and-mobility-program-stamp), read 2 Dec 2026). Its method is passenger surveys (over 6,000), workshops and pilots. The page describes no station audit index and publishes no station scores.
- WRI India working paper "Improving metro access in India: Evidence from three cities", Mukherjee et al., July 2023 ([PDF](https://wri-india.org/sites/default/files/Improving%20metro%20access%20in%20India_%20Working%20Paper.pdf)). 7,200 commuters in Nagpur, Delhi and Bengaluru. Bengaluru: 1,800 respondents at 6 stations (Banashankari, Baiyappanahalli, Cubbon Park, Indiranagar, Nayandahalli, Yeshwanthpur), March 2023.
  - Bengaluru last-mile mode share: walk and cycle 66% (Figure 7). The other Bengaluru shares in the figure are 9, 7, 10, 6 and 1%; the text extract does not show which label each belongs to, so I do not assign them.
  - Median access time 10 min, third quartile 19 min, in Bengaluru (Table 7).
  - Walking and cycling dominate up to about 1 km; paratransit up to 3 km; self-drive two-wheelers just beyond (p. 18).
  - Recommends better pedestrian infrastructure in the walking influence zone. No station scores.
- WRI India (then EMBARQ India) "Safe Access Manual", 2015 ([WRI blog, 30 Jan 2015](https://wri-india.org/perspectives/how-enable-safer-access-mass-transit-indian-cities)). The manual PDF ([GPSC copy](https://www.thegpsc.org/sites/gpsc/files/safe-access-manual-embarq-india.pdf)): not read (403). The blog gives no metrics.

Finding: I found no published WRI India station walkability score for Bengaluru or Delhi.

### 1.4 Pedestrian catchment ratio ("ped-shed")

Definition: area reachable within 800 m along the street and path network, divided by the 800 m circle (2.01 km²).

- Threshold: "> 0.60" desirable for an 800 m catchment, in the Healthy Liveable Communities Urban Liveability Checklist, Badland, Higgs and Giles-Corti, RMIT University, 2019 ([PDF](https://www.rmit.edu.au/content/dam/rmit/au/en/research/networks-centres-groups/cur/urban_livability_checklist4pp-a3-aw-002.pdf)). Read.
- Same checklist: street connectivity "> 150 intersections" (3-way or more) in the 800 m street network; train stop within 800 m street distance for 80% of dwellings.
- A 0.5 threshold is often quoted with it (for example in the header of `scripts/build_walk.py`, which cites Calthorpe). I did not find a primary source for 0.5 in this search: not confirmed.
- How it is measured in research: Palermo station study and the UPPER project use the ped-shed ratio with ArcGIS Network Analyst (search snippets, [UPPER](https://www.upperprojecteu.eu/news/giving-catchment-areas-a-reality-check-incorporating-walkability-into-transport-planning/), not read).
- Computable from OSM: yes. Needs only the street and path network.

### 1.5 Intersection density

LEED for Neighborhood Development 2009, SLL credit 1 option 2, intersections within 800 m of the project ([LEEDuser](https://leeduser.buildinggreen.com/credit/ND-v2009/SLLc1), read 2 Dec 2026):

| Intersections per km² | Points |
|---|---|
| 78 to 96 | 1 |
| 97 to 115 | 2 |
| 116 to 134 | 3 |
| 135 to 153 | 4 |
| 154 or more | 5 |

Not confirmed (snippets only): LEED ND 2009 prerequisite NPD p3 asks 54 per km² inside a project and 35 per km² within 400 m.

Walk Score (walkscore.com) also uses block length and intersection density as a pedestrian friendliness input, without public weights ([methodology](https://www.walkscore.com/methodology.shtml), read 2 Dec 2026).

Computable from OSM: yes. But see section 5: in Bengaluru the count depends heavily on whether mapped sidewalks are included.

### 1.6 Other measures

| Measure | Source | OSM? |
|---|---|---|
| Block size (blocks per km²) | ITDP Pedestrians First, Feb 2018. City indicator built from OSM ([methods](https://pedestriansfirst.itdp.org/methods), read). Block size definition not on that page | Yes |
| Footpath coverage | ITDP 1.A.1; MoHUA 7.6.4 | Only where mapped |
| Crossings | ITDP 1.A.2 (every intersection; 150 m spacing rule) | Partly |
| Wide fast roads as barriers | ITDP: no more than 2 lanes before a refuge. MoHUA 7.6.6: 20 / 40 km/h | Yes (road class, lanes where tagged) |
| Field walkability rating 0 to 100 (9 parameters: modal conflict, paths, crossings, crossing safety, motorist behaviour, amenities, disability access, obstructions, security) | Clean Air Initiative for Asian Cities, "Walkability in Indian Cities", March 2011 ([PDF](https://shaktifoundation.in/wp-content/uploads/2014/02/cai%20walkability%20final.pdf)). Read | No. Needs a field survey |

---

## 2. Is grading stations for walking common and defensible?

Yes, numeric and banded scores are standard practice, and Indian work uses 0 to 100 scales. A station-level walking grade for Bengaluru stations has not been published by WRI, DULT or BMRCL as far as I could find.

| Example | Scale | Date | Status |
|---|---|---|---|
| ITDP TOD Standard | 100 points, Gold / Silver / Bronze bands, station area mode | 2014, 2017 | Read |
| Walk Score | 0 to 100. 90+ Walker's Paradise, 70 to 89 Very Walkable, 50 to 69 Somewhat Walkable, 25 to 49 and 0 to 24 Car-Dependent | Current page | Read |
| LEED ND connectivity | 1 to 5 points on intersection density | 2009 | Read |
| CAI-Asia, 6 Indian cities (Bhubaneswar, Chennai, Indore, Pune, Rajkot, Surat) | 0 to 100. Median city 47. Areas around public transport terminals averaged 39, the lowest of all area types | March 2011 | Read |
| Safetipin, Delhi metro stations | About 500 m around each station rated on a scale of 3 ([PDF](https://safetipin.com/wp-content/uploads/2020/01/Enhancing-Last-Mile-Connectivity_Safetipin_2015.pdf)) | 2015 | Not confirmed (snippet) |
| ITDP India / JDMC / Safetipin, Delhi bus terminals safety and walking audits | Audit, scores not seen | Nov 2018 | Not confirmed (snippet) |
| Sensing Local "Walkable Bengaluru" ward audits (walkablecities.in) | Ward audits, not station scores | Mar to May 2023 | Not confirmed (see 4.3) |

Why it is defensible: the thresholds can come straight from ITDP (block length) and the ped-shed literature (0.60), and every point can be shown with its inputs. Why to be careful: the published methods score footpaths, crossings and frontage too, which OSM cannot supply for Bengaluru. A grade built only from OSM network form should be labelled as a network grade, not a full walkability audit.

---

## 3. Parking at stations

### 3.1 Is a "parking grade" good practice?

I found no transit agency or standard that gives stations a parking grade where more parking scores better. The standards point the other way:

- ITDP TOD Standard gives 20 of 100 points to Shift, and metric 8.1 scores less off-street parking higher (10% or less of site area = 10 points) (v2.1, p. 60).
- MoHUA TOD Policy 7.5.3 puts park-and-ride last in the station access hierarchy; 7.5.6 places it "primarily at the end stations"; 7.8.1 says parking in the influence zone should be "reduced and made expensive".
- Agencies classify stations by access role instead. BART's 2016 Station Access Policy uses station types: Urban, Urban with Parking, Balanced Intermodal, Intermodal Auto-Reliant, Auto-Dependent ([BART access page](https://www.bart.gov/planning/access); typology map Jan 2021). Not confirmed: bart.gov returned 403, seen in snippets only.

Conclusion: show parking as facts, plus the station's role (park-and-ride or city station). Do not grade "how much parking".

### 3.2 Bengaluru policy on station parking

| Source | Date | What it says | Status |
|---|---|---|---|
| DULT Parking Policy 2.0 ([OpenCity PDF](https://data.opencity.in/dataset/26ed4f9e-725d-4aac-b3de-b47a1808ac0a/resource/f2e7ecda-fcb3-4e04-ab25-a55509f7def5/download/dult-parking_policy_2.0.pdf)) | Final Dec 2020; approved by the state Feb 2021 | Recommends off-street park-and-ride "near peripheral Mass Transport stations", with a subsidised long-duration fee for park-and-ride users so they are kept apart from general parkers. Area Parking Plans by DULT, implemented by BBMP | Not read (403). Wording seen quoted in BMRCL's draft policy via search snippet: not confirmed |
| BMRCL draft Metro Parking Policy 2024 ([OpenCity PDF](https://data.opencity.in/dataset/ad3b482e-4c9f-4cf9-acac-98c703cd44a1/resource/9c6d5e95-7b53-4097-af20-2b6c10600306/download/bmrcl_metroparkingpolicy.pdf)) | Draft Oct 2024, comments to 18 Oct 2024 | Park-and-ride at peripheral, terminal and interchange stations; parking for metro riders only; link parking to travel cards, penalty for parking without riding; share mall and hotel parking where stations have no space; multi-level parking at interchanges | PDF not read (403). Read via [Swarajya, 14 Oct 2024](https://swarajyamag.com/infrastructure/bengaluru-metro-proposes-new-parking-to-curb-private-vehicle-use-boost-public-transport-in-bengaluru) and [Constro Facilitator, 10 Oct 2024](https://constrofacilitator.com/?p=104710) |
| Same policy, as introduced | [Hans India, 3 Feb 2025](https://www.thehansindia.com/bengaluru/bengaluru-metro-launches-new-parking-policy-to-boost-convenience-and-eco-friendly-travel-941854) | Covers 53 stations on the 77 km network; free cycle parking; spaces for disabled riders; NCMC payment; PPP model; parking reserved for metro riders | Read |
| Draft Greater Bengaluru Area (Parking) Rules, 2026 | [OneIndia, 20 Aug 2026](https://www.oneindia.com/bengaluru/bengaluru-parking-rules-2026-parking-outside-your-home-may-cost-up-to-25-000-a-year-8182709.html); objections to 11 Sep 2026 | Ban on-street parking within 150 m of metro and suburban station boundaries, later up to 500 m; autos and taxis may not wait within 25 m of metro and bus entrances except 5-minute pickup at marked points; station parking rates on a common GBA parking portal. Still a draft; I found nothing on notification | Read |

So Bengaluru policy matches MoHUA: park-and-ride at the ends and interchanges, parking for riders only, and less on-street parking near stations.

### 3.3 BMRCL station parking: capacity and fees

I did not find an official BMRCL station-by-station parking table that I could read. The BMRCL draft policy PDF on OpenCity probably has one, but it returned 403. Best available:

**Network totals, Deccan Herald graphic, 9 Nov 2024** ([PDF](https://images.deccanherald.com/deccanherald%2F2024-11-09%2Fg3jkeasa%2Ffile7xzd8fny7e114qm86gy3.pdf?w=1200), read). Source line: draft Metro Parking Policy 2024.

| Item | Value |
|---|---|
| Stations (Purple + Green, 2024) | 69 |
| Stations with parking | 52 |
| Parking area | 1,00,736 m² |
| Two-wheeler spaces | 12,765 |
| Car spaces | 2,344 |
| Light commercial vehicle spaces | 10 |
| "Parking near metro stations" (separate line in the graphic) | 11,389 m²; 1,766 two-wheelers; 297 four-wheelers |
| Fees | Two-wheeler Rs 15 first 4 h, Rs 30 a day. Car Rs 30 first 4 h, Rs 60 a day |
| Hours | 5 am to half an hour after the last train; no overnight parking |

Largest lots (same graphic):

| Station | Area | Two-wheelers | Cars |
|---|---|---|---|
| Mysuru Road | 14,200 m² | 790 | 462 (+10 LCV) |
| Baiyappanahalli | 13,400 m² | 715 | 342 |
| Kengeri Bus Terminal | 9,515 m² | 224 | 280 |
| SV Road | 7,260 m² | 230 | 185 |
| KSR (City Railway Station) | 6,500 m² | 960 | 159 |
| Indiranagar | not given | 150 | not given |

Stations without parking in Nov 2024 (same graphic): Chikkabidarakallu, Cubbon Park, Goraguntepalya, KR Market, Lalbagh, Madavara, Mahakavi Kuvempu Road, MG Road, "Manjunathapura" (as printed; probably Manjunathanagara), RR Nagar, Sampige Road, Central College, Srirampura, Trinity, Vidhana Soudha.

**Stations without parking, 24 Feb 2025** ([NewsKarnataka](https://newskarnataka.com/karnataka/bengaluru/bengaluru-metros-parking-woes-14-stations-still-lack-facilities/24022025/), read): 14 of 68 operational stations. MG Road, Cubbon Park, Vidhana Soudha, Sir M Visvesvaraya, Goraguntepalya, Yeswanthpur, Srirampura, KR Market, Lalbagh, South End Circle, RV Road, Benniganahalli (closed for escalator work), Garudacharpalya and Sri Sathya Sai Hospital (contractors withdrew; space now commercial). BMRCL said limited space and land cost rule out parking at Yeswanthpur and Goraguntepalya, and only about 3 of the 14 may get parking. The two lists differ because they are 3 months apart and use different station names.

**Tender for 12 stations, OneIndia, 5 Oct 2026** ([article](https://www.oneindia.com/bengaluru/parking-at-12-namma-metro-stations-soon-bmrcl-invites-tenders-check-details-8225229.html), read). Proposed capacity, not yet operating:

| Station | Line | Two-wheelers | Cars |
|---|---|---|---|
| Nallurahalli | Purple | 82 | 0 |
| Balagangadharanatha Swamiji (Hosahalli) | Purple | 186 | 0 |
| Pattandur Agrahara | Purple | 156 | 0 |
| Madavara | Green | 328 | 0 |
| Chikkabidarakallu | Green | 355 | 0 |
| Mantri Square (Sampige Road) | Green | 450 | 87 |
| Ragigudda | Yellow | 230 | 0 |
| BTM Layout | Yellow | 216 | 0 |
| Tavarekere | Pink | 155 | 0 |
| IIM-B | Pink | 55 | 0 |
| Hulimavu | Pink | 155 | 0 |
| Kalena Agrahara | Pink | 110 | 0 |

Fees in that tender: two-wheeler Rs 15 for 4 h, then Rs 5 an hour, Rs 30 a day maximum; car Rs 30 for 4 h, then Rs 10 an hour, Rs 60 a day maximum; bicycles free.

**Cycle parking, Asianet Newsable, 27 Jan 2026** ([article](https://newsable.asianetnews.com/karnataka-news/bmrcl-introduces-free-cycle-parking-9-namma-metro-stations-in-bengaluru-articleshow-4zki3pm), read): free cycle parking at 9 stations (Mysore Road, Baiyappanahalli, Madavara, Peenya Industry, JP Nagar, BTM Layout, Electronic City, Ragigudda, Jayadeva Hospital). Elsewhere Rs 1 an hour, Rs 10 a day maximum.

**Yellow Line (opened 10 Aug 2025)**: Electronic City lot "over 950 two-wheelers"; most others about 150; Huskur Road the only station with no parking; another report says 13 of 16 stations with 2,690 two-wheeler spaces in total. All from Deccan Herald (Aug 2025) search snippets: not confirmed (DH returns 403). Rs 500 fines for parking outside the lot at Infosys Foundation Konappana Agrahara ([Business Today, 24 Sep 2025](https://www.businesstoday.in/india/story/whats-the-point-commuter-slams-bengalurus-infosys-metro-station-for-rs500-parking-fine-495545-2025-09-24)): not confirmed (snippet).

**OSM as a parking source**: in `research/osm/walkpoi.json` (2 Dec 2026), 594 `amenity=parking` features near stations; 21 (3.5%) have a `capacity` tag and 93 a `fee` tag. OSM can show where lots are, not how big they are.

---

## 4. Bengaluru station access facts

### 4.1 DULT station access plans

| Fact | Source, date | Status |
|---|---|---|
| DULT station selection study covered 10 stations; footpath project for 26 stations, target 500 to 700 m radius (BMRCL wanted up to 1 km); BBMP to implement; announced in the 2017-18 budget | [Swarajya, 16 Oct 2018](https://swarajyamag.com/insta/bmrcl-talks-the-walk-plans-wider-footpaths-near-26-metro-stations) (from New Indian Express, 15 Oct 2018) | Read. Stations not named, no cost |
| DULT Station Accessibility Plan, first 10 Green Line stations: Jalahalli, Peenya Industry, Peenya, Yeshwantpur Industry, Yeshwantpur, Sandal Soap Factory, Mahalakshmi, Rajajinagar, Kuvempu Road, Srirampura. Goals: link modes, improve non-motorised access, TOD rules. Consultant RFP | [Explocity, 11 Oct 2019](https://bangalore.explocity.com/article/pedestrians-to-be-pivot-of-metro-accessibility-plan/) | Read. No cost |
| BBMP tender, Rs 81.2 crore, footpaths near metro stations (criticised for including MG Road and Trinity, already good) | [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/bids-invited-improving-707692.html), date not shown (article id suggests about 2018-19) | Not confirmed (snippet; 403) |
| DULT recommended multimodal integration at 8 Whitefield stations: Kadugodi, Hopefarm Channasandra, Kadugodi Tree Park, Pattandur Agrahara, Sathya Sai Hospital, Nallurahalli, Kundalahalli, Seetharamapalya | [NBM&CW, 2 Aug 2023](https://www.nbmcw.com/news/metro-railways/multi-modal-connectivity-integration-at-8-metro-stations-in-bangalore.html) | Read. No works list, no cost |

### 4.2 BMRCL multimodal integration

| Fact | Source, date | Status |
|---|---|---|
| Phase 3 (JP Nagar 4th Phase to Kempapura 32 km, Hosahalli to Kadabagere 13 km): 11 stations with multimodal integration (feeder bus bays, rail links); foot overbridges near JP Nagar Jn, Kamakhya Jn, Mysore Road, Sumanahalli Jn, Peenya, BEL Circle, Hebbal railway station, Hosahalli | [Constro Facilitator, 10 Oct 2024](https://constrofacilitator.com/?p=104710) | Read |
| About 150 km of footpaths under Phases 2 and 2A, BBMP to do footpaths outside metro zones | [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/metro-to-build-150-km-of-footpaths-under-phases-2-2a-788746.html), date not shown | Not confirmed (403) |
| MMI at Central Silk Board and Iblur (Phase 2A/2B) with bus bays, footpaths, skywalks; pedestrian flow simulation | IISc PDF via snippet | Not confirmed |
| Yellow Line before opening: Ragigudda, Jayadeva Hospital, BTM Layout, Silk Board, Kudlu Gate, Bommasandra lack skywalks; some footpaths encroached | Deccan Herald, Aug 2025 | Not confirmed (snippet) |
| IISc Yellow Line study (Prof. Ashish Verma, funded by Biocon Foundation): poor pedestrian infrastructure and last-mile gaps around stations, worst for lower-income riders and those over 2 km away | [Republic World, 5 Jun 2026](https://www.republicworld.com/india/study-shows-bengalurus-yellow-line-metro-is-quietly-boosting-commuters-health-2026-06-05-127020) | Not confirmed (snippet) |

### 4.3 Footpath audits

I found no audit that reports the share of metro stations with footpaths or crossings.

| Fact | Source, date | Status |
|---|---|---|
| Sensing Local "Walkable Bengaluru": over 300 volunteers audited 315 km of footpaths and 174 junctions in 19 wards, Mar to May 2023. Rs 93.17 crore needed in 15 wards (Rs 84.02 cr footpaths, Rs 9.15 cr junctions). Other write-ups: 350 km, 185 junctions. Data on walkablecities.in | [Deccan Herald](https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-needs-rs-9317-cr-for-walkable-footpaths-shows-audit-2661714) (2023); [OpenCity datajam, Dec 2023](https://opencity.in/bengaluru-walkability-datajam-december-2023/) | Not confirmed (both 403) |
| Many audited junctions had no pedestrian crossing; encroachment and parking the main footpath obstacles | The Hindu via [inkl](https://inkl.com/news/how-to-fix-walkability-hurdles-in-bengaluru) (2024) | Not confirmed (403) |

---

## 5. OpenStreetMap quality in Bengaluru

### 5.1 Published studies

- No study of OSM sidewalk or crossing completeness for Bengaluru or any Indian city was found.
- US evidence: OSM sidewalk data "generally accurate when available" but not complete enough for walkability research, worst in low-density areas (CDC, Preventing Chronic Disease, 2026, [article](https://www.cdc.gov/pcd/issues/2026/26_0255.htm)). Not confirmed (snippet).
- Sidewalk tagging has two schemes: tags on the road (`sidewalk=both/left/right/no/separate`) or separate ways (`highway=footway` + `footway=sidewalk`) ([OSM wiki: Sidewalks](https://wiki.openstreetmap.org/wiki/Sidewalk); [Bengaluru page](https://wiki.openstreetmap.org/wiki/Bengaluru), read 2 Dec 2026). The Bengaluru page lists no local footpath convention and only Ola as an organised editing group. It says "over 500 km of pedestrian ways have been mapped", undated.

### 5.2 My counts from the OSM extract (2 Dec 2026)

Extract: `research/osm/walk.json`, all highways within 1 km of 489 station points (open and planned). 145,909 ways. Scripts in the session scratchpad, not in the repo.

| Measure | Value |
|---|---|
| Main roads (trunk, primary, secondary, tertiary + links) | 4,536 km |
| ... with any sidewalk tag | 1,045 km (23%) |
| ... tagged as having a footpath (yes, both, left, right, separate) | 10% of main-road km |
| Most common sidewalk value | `sidewalk=no` (2,327 ways), then `separate` (1,371) |
| Residential, service, unclassified, living streets | 13,952 km, of which 1.5% carry any sidewalk tag |
| Separate footpath ways (`footway=sidewalk`) | 617 km |
| Crossing ways (`footway=crossing`) | 2,471 |
| `highway=crossing` nodes near stations (walkpoi.json) | 4,328 |

For the 88 open stations, within 800 m:

| Measure | Value |
|---|---|
| Median share of main-road km with a sidewalk tag | 37% |
| Stations with no sidewalk-tagged main road | 7 |
| Stations with no separate footpath ways | 12 |
| Stations with no `footway=crossing` way | 20 |
| Stations with no `highway=crossing` node within 500 m (from `research/station_walk.json`) | 24 |
| Best tagged | Chikkabidarakallu 92%, Manjunathanagara 85%, Kundalahalli 84%, Nallurahalli 83%, Cubbon Park 79%, MG Road 78% |
| Untagged | Deepanjali Nagar, Doddakallasandra, Thalaghattapura, Kalena Agrahara, Hulimavu (0%) |

What this shows:
- Tagging follows where mappers worked (CBD and Whitefield), not where footpaths are. Chikkabidarakallu scores high because Tumakuru Road is tagged `sidewalk=no`, which is a tag, not a footpath.
- Every station area in Bengaluru has signals or zebra crossings, so 24 of 88 with zero mapped crossings means missing data, not missing crossings.
- Mapped sidewalks also distort intersection counts. Counting all walkable ways, Cubbon Park (538 per km²) and MG Road (584) are among the highest. Leaving out `footway=sidewalk`, `footway=crossing` and driveways, the top five become Chickpete (566), Mahakavi Kuvempu Road (396), Magadi Road (384), Majestic (377) and Rajajinagar (371). The median falls from 224 to 205 per km².
- With the street-only count, 59 of 88 open stations are at or above the LEED ND top band (154 per km²). Bengaluru's old grids are dense, so US thresholds separate only the weakest stations (Pattandur Agrahara 25, Nallurahalli 46, Sri Sathya Sai Hospital 60, Kundalahalli 71, Silk Institute 72).

Verdict: footpath length and crossing counts from OSM cannot be trusted to compare stations in Bengaluru. The street network (roads, lanes, paths) is complete enough to use.

---

## 6. What could not be read

| Source | Problem |
|---|---|
| BMRCL draft parking policy PDF and DULT Parking Policy 2.0 PDF (data.opencity.in) | 403 |
| Deccan Herald articles (Yellow Line parking, 150 km footpaths, Rs 81.2 cr tender, Sensing Local audit) | 403 |
| WRI/EMBARQ Safe Access Manual (thegpsc.org) | 403 |
| BART station access typology (bart.gov) | 403 |
| Parking Policy and Parking Management Plan for Bengaluru, 8 Jul 2022 (smartnet.niua.org) | Connection refused |
| The Hindu via webjosh.com | Site down for maintenance |

Worth opening by hand: the BMRCL draft parking policy on OpenCity (likely the only station-by-station capacity table) and DULT Parking Policy 2.0.

---

## 7. Recommendation

### 7.1 Walking: what to compute from OSM

Score only what OSM in Bengaluru gets right, the street and path network. Use published thresholds.

| Component | Measure | Thresholds (source) | Weight |
|---|---|---|---|
| Reach | Ped-shed ratio: area reachable within 800 m on foot / 800 m circle | 0.60 or more = full marks (RMIT Urban Liveability Checklist 2019). Linear down to 0 at 0.20 | 40 |
| Blocks | Share of block faces (between street intersections, sidewalks and crossings excluded, blocks along rail and expressways excluded) under each length, within 800 m | ITDP TOD Standard station area: 90% under 110 m = 10, 130 m = 8, 150 m = 6, 170 m = 4, 190 m = 2, else 0. Scale 0 to 10 to 0 to 40 | 40 |
| Barrier | Wide fast road at the station: km of trunk and primary road within 300 m, or whether the station sits on one without a mapped foot overbridge, subway or signal | No published threshold. ITDP (2 lanes before a refuge) and MoHUA 7.6.6 (40 km/h) support a penalty. Use 0 km = 20, 1.5 km or more = 0, linear | 20 |

Notes:
- If polygonising blocks is too much work, use street intersection density (sidewalks, crossings and driveways excluded) as the block proxy, with LEED ND bands 78 / 97 / 116 / 135 / 154 per km². Expect most Bengaluru stations to max it out.
- The weights mirror ITDP's Connect principle (small blocks 10 of 15 points, connectivity 5 of 15) with a barrier term added, since stations on trunk roads are a known Bengaluru problem. Say in the app that the barrier weight is MetroLuru's own choice.
- Show, do not score: mapped footpath share, mapped crossings within 500 m, and the walk area outline. Label them "as mapped in OpenStreetMap; many footpaths and crossings are missing".

### 7.2 Walking: grade

Turn the 0 to 100 score into letters, using the ITDP band cut points for the top three:

| Grade | Score | Basis |
|---|---|---|
| A | 85 to 100 | ITDP Gold (2014: 85) |
| B | 70 to 84 | ITDP Silver |
| C | 55 to 69 | ITDP Bronze |
| D | 40 to 54 | MetroLuru's own |
| E | under 40 | MetroLuru's own |

Call it "Street layout for walking" (or "Walk network"), not "Walkability". It rates how the streets connect, not footpath quality. Put a one-line method note and the three component values next to the grade.

### 7.3 Parking: facts, not a grade

No accepted practice grades stations on parking supply. ITDP and the MoHUA TOD Policy reward less parking near stations; BMRCL, DULT and the draft GBA rules all say park-and-ride at the edges and interchanges, riders only, and no on-street parking near stations. So show for each station:

1. Parking: yes or no, with two-wheeler and car spaces where known, and the date and source of the number.
2. Fees: Rs 15 for 4 h / Rs 30 a day (two-wheeler), Rs 30 for 4 h / Rs 60 a day (car), bicycles free at 9 stations (2024 to 2026 sources above).
3. Role label, from policy rather than a score: "Park-and-ride station" for terminals, peripheral stations and interchanges (MoHUA 7.5.6, BMRCL draft 2024), "City station: walk, bus or drop-off" for the rest.
4. For planned lines: "Parking not announced" unless a source says otherwise.

Data to load now: the Nov 2024 Deccan Herald totals and top-5 lots, the Feb 2025 list of 14 stations without parking, and the Oct 2026 tender list of 12 stations. Mark tender numbers as "proposed".
