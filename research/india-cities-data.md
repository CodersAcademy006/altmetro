# City-pack data survey: Indian operating metros (excluding Bengaluru and Pune)

Checked 2026-12-04. Web search and page reading only. No logins, forms, CAPTCHAs or contact.

## How to read the marks

- **[V]** page or file opened and read.
- **[L]** link answered HTTP 200 to a header request; contents not read.
- **[U]** search snippet, news aggregator or third-party claim; not opened.
- **not found** means my searches did not turn it up. It does not mean it does not exist.

Limits of this pass:

- No GTFS zip was opened or validated. Feed counts come from the publisher's README.
- data.opencity.in disallows `ClaudeBot` in robots.txt and returns 403 to the page fetcher. Everything on it is [U]; open it in a browser. (I did try its catalogue API with curl before reading robots.txt; it returned no data.)
- A read of the Delhi Transport Stack catalogue API was blocked by the tool permission check and not retried.
- RTI portal listings were not checked for any authority.

## Shared source: India_GTFS (use first)

https://github.com/reclaimchennai/India_GTFS [V]

- Metro GTFS for every city below, plus bus feeds for most. Feeds sit at `<state>/<city>/<feed>.zip`; mirrors at `https://maps.reclaim.city/gtfs/<id>.zip`. Per-state READMEs list source, licence, counts and sha256 [V].
- **Metro feeds** (`*-india-metro`) are **unofficial**, ODbL (OpenStreetMap stations and track), service 2026-12-04 to 2027-12-04, built from operator timetables, headways and fares (metro.reclaim.city) [V]. Where no departures are published, trips are headway-based.
- **Bus feeds marked "Chalo"** are built by sweeping Chalo's public scheduler for one Monday (Nov 2026). **No licence stated.** Get a rights decision before shipping them in a pack.
- Other bus feeds carry their own terms, often "none stated".
- Also has Indian Railways and suburban rail feeds.

## Summary, ranked by how buildable a pack is

Ranking weighs open ridership granularity first, then schedule data, then plan documents. It is a judgement, not a score.

| Rank | City | Metro GTFS | Finest open ridership | Bus GTFS | Plan with mode share / trip length |
|---|---|---|---|---|---|
| 1 | Chennai | ODbL, community | **Station x day, network x hour**, 2026-01-24 to 2026-12-04 [V] | MTC 3,831 stops, no licence | CMP 2023-48, 29 MB [L] |
| 2 | Delhi NCR | Official DMRC (calendar expired) + ODbL | Open: annual totals, few station figures [U]. Hourly station and OD: gated [U] | Official, 6,812 stops | DDA baseline 2021, trip lengths [V] |
| 3 | Kochi | **Official KMRL**, attribution licence [V] | Quarterly network totals FY25, FY26 [V] | Chalo | Draft CMP, 55 MB [L] |
| 4 | Mumbai MMR | ODbL | Station-wise **cumulative** totals, MMRDA lines only [V] | BEST+TMT+KDMT+VVMT, MIT-0 | Greater Mumbai CMP 2016 summary [V] |
| 5 | Hyderabad | **Official HMRL** (form) [V] | Monthly network totals [U] | Official TGSRTC | CTS (about 2011-13) not found; JICA 2014 counts [V] |
| 6 | Ahmedabad-Gandhinagar | ODbL | Monthly network totals FY26 [V] | AMTS+BRTS+GTSL 6,638 stops, no licence | IMP 2031 [U] |
| 7 | Nagpur | ODbL | Approximate daily average only [V, news] | Chalo, 3,896 stops | CMP 2013 and draft regional CMP [L] |
| 8 | Kolkata | ODbL + second community feed | Annual line totals FY25 [V, news] | All-mode unofficial, no licence | CMP 2008, PDF not found |
| 9 | Jaipur | ODbL | Annual total FY26 [U] | Chalo, 903 stops | CMP 2010 (portal 403s bots) |
| 10 | Lucknow | ODbL | Cumulative figure only | Chalo, 707 stops | CMP 2012 [U] |
| 11 | Kanpur | ODbL | Rough daily figures [U] | Chalo, 752 stops | UPMRC DPR [U] |
| 12 | Indore | ODbL | News averages, Sep-Oct 2026 [V, news] | Chalo, 919 stops | Draft CMP 2012 [U] |
| 13 | Bhopal | ODbL | News averages [V, secondary] | Chalo, 492 stops | Draft CMP 2012 [U] |
| 14 | Agra | ODbL | Cumulative figure only | Chalo, 384 stops | UPMRC DPR [U] |
| 15 | Patna | ODbL | 18-day total, Oct 2025 [V, news] | Chalo, 356 stops | CMP 2009 slides [U] |

Not separate packs: **Navi Mumbai** (inside MMR), **Meerut Metro** and **Namo Bharat** (inside the NCR corridor), **Noida** and **Gurugram** (inside NCR). Surat and Thane Line 4 were not open in the reports found [U].

## National sources

- MoSPI National Household Travel Survey press note (survey July 2025 to June 2026): https://www.mospi.gov.in/uploads/latestReleases/latest_release_1791197961812_aef550fd-c694-4955-9e26-296148e3714d_Press_Note_-_NHTS.pdf [V]. National and state figures (commute minutes, rail-transit share: Maharashtra 20.7%, West Bengal 16.5%, Delhi 14.4%). No city tables seen in the note.
- A city-wise official ridership table from Parliament or PIB: **not found**. Starting points: https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU845_ss9ty3.pdf and .../AU1943_vmUqd2.pdf [U, snippets show no ridership annexure].

## Per-city notes

### 1. Chennai

- **Metro GTFS:** India_GTFS `tamil-nadu/chennai/metro-cmrl.zip` (from reclaimchennai/ChennaiGTFS, ODbL, 2026-01-01 to 2027-12-31) and `metro-india-metro.zip` (with MRTS) [V]. https://github.com/reclaimchennai/ChennaiGTFS [U]. An official CMRL GTFS download was not found.
- **Ridership:** https://github.com/PratyushBalaji/chennai-metro-ridership-tracker [V], CSVs under `data/ridership/` [V]:
  - Daily by ticket type: 2026-01-24 to 2026-12-04, 314 distinct dates.
  - Hourly, **network-wide**: same span.
  - **Station x day** (line + station code): same span. Not station x hour.
  - No OD. Parking and peak-direction section loads also listed.
  - 2026-12-04 was a partial day when read.
  - Code is MIT; the README grants **no rights to the CMRL data**.
  - Origin: CMRL dashboard https://commuters-data.chennaimetrorail.org/passengerflow ; its public API answered one unauthenticated test request [V].
- **Bus:** `chennai/mtc-bus.zip`, 1,120 routes, 3,831 stops, 52,605 trips, from Chennai One, no licence stated, has GTFS-RT [V]. Suburban rail and MRTS feed, ODbL, stations from CUMTA under GODL-India [V].
- **Plans:** CMP 2023-2048 copy https://itdp.in/wp-content/uploads/2026/01/CMP-Final_English-5.pdf (28.9 MB) [L]. 2019 version on OpenCity, 27.7 MiB [U]. Mode-share figures in the press conflict (two-wheeler 47.2% vs 49.1%) [U]; read the PDF. Trip length and counts: not read.

### 2. Delhi NCR (with Noida, Gurugram, Ghaziabad, Meerut)

- **Metro GTFS:**
  - Official DMRC static: https://otd.delhi.gov.in/data/staticDMRC/ [V]. 262 stops, 36 routes, last updated 2023-08-10. Download needs a usage-type and purpose form. No login.
  - Copy in India_GTFS `delhi/metro-dmrc.zip`; its calendar **ended 2025-12-31** [V].
  - `delhi/metro-india-metro.zip` (DMRC, Noida, Rapid Metro, Namo Bharat), ODbL, current [V]. Meerut Metro separately.
  - NCRTC official static (2024-01-01 to 2029-01-01) via OTD [V].
- **Licence:** OTD terms https://otd.delhi.gov.in/terms [V]. Clause 22 allows free reproduction, accurate and with source acknowledged. Clause 7 says modification or other use violates copyright, and clause 6 ties use to a stated intent. These pull against each other; not a standard open licence.
- **Ridership:**
  - Calendar 2025: 235.8 crore journeys, 64.6 lakh a day (counted per line used) [U].
  - Busiest stations March-June 2026 (Botanical Garden about 2.7 lakh in June), top three only [U] https://www.businesstoday.in/latest/trends/photo/delhi-metros-new-busiest-station-is-not-rajiv-chowk-and-its-not-kashmere-gate-either-544297-2026-07-21
  - Annual 2013-2022: OpenCity copy of Delhi Economic Survey [U].
  - **Hourly station entry/exit and monthly/yearly OD:** listed on https://delhi.transportstack.in/data-services [U]. Date range and terms unknown. The portal's code shows register, sign-in and dataset-request flows [V].
  - Namo Bharat + Meerut: over 1 lakh on 2026-02-23; about 27 lakh in March 2026 [U].
  - Noida Aqua Line: monthly daily averages 60,705 (June), 61,811 (July), 73,298 (August), apparently 2025 [U]. NMRC station-wise: not found.
  - Rapid Metro Gurugram: figures not read (source returned 403).
- **Bus:** official https://otd.delhi.gov.in/data/static [V], 3,464 stops, 543 routes, updated 2024-06-20, same purpose form. India_GTFS `delhi/bus.zip` 6,812 stops [V]. Realtime needs an OTD account (terms clause 5) [V]. Gurugram bus 1,117 stops (Chalo) with GTFS-RT; Noida and Ghaziabad feeds are very thin [V].
- **Plans:**
  - DDA MPD-2041 transport baseline https://online.dda.org.in/mpd2041dda/_layouts/MPD2041FINALSUGGESTION/Baseline_Transport_%20160721.pdf (9.4 MB) [V]. DIMTS 2018: trip rate 1.55; mean trip length excluding walk 10.9 km; walk 1.6, cycle 3.6, 2W 8.7, car 11.4, bus 14.2, metro 16.7 km; walk 35% and cycle/rickshaw 7% of trips; mode-split charts 2007 vs 2018.
  - Delhi Economic Survey transport chapter https://delhiplanning.delhi.gov.in/sites/default/files/Planning/chapter_12.pdf (file dated 2024) [L].
  - RITES base-year model report https://www.toi.no/getfile.php/1348327-1530707770/Publikasjoner/DELHI_%20Base%20Year%20Travel%20Demand%20Model.pdf [U].
  - Traffic count tables: not read.

### 3. Kochi

- **Metro GTFS:** official https://kochimetro.org/open-data/ [V]. Download via https://tinyurl.com/kmrlopendata (not followed). Free commercial and non-commercial use; credit "Contains data provided by Kochi Metro Rail Limited"; no form mentioned. Data date not stated. Unofficial ODbL copy `kerala/kochi/metro.zip` [V].
- **Ridership:** FY2024-25 35.5 million, FY2025-26 36.8 million, with quarterly split [V, news] https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/kochi-metro-records-1.375-mn-rise-in-passengers-in-fy26/91019 . The official https://kochimetro.org/ridership-details/ is only an image from January 2022 [V]. Station-wise: not found.
- **Bus:** Chalo feed, 548 stops; 370 routes have no timetable and are left out [V]. Weak for private buses.
- **Plans:** draft CMP https://kochimetro.org/wp-content/uploads/2024/07/Draft_CMP_Kochi.pdf (55 MB) [L]; index https://kochimetro.org/cmp-kochi/ [V]. 2000-era traffic study https://www.kochimetro.org/wp-content/uploads/2014/11/Traffic-Transportation-study-report-for-kochi.pdf [U].

### 4. Mumbai MMR (with Navi Mumbai)

- **Metro GTFS:** `maharashtra/mumbai/metro.zip` (Lines 1, 2A, 2B, 3, 7 + Navi Mumbai), ODbL, unofficial [V]. Line 9 is not in that feed's title; check. Official GTFS: not found. Monorail: not checked.
- **Ridership:**
  - Station-wise cumulative since opening, Lines 2A, 7, 9, 2B (network 33,28,22,661), article dated 2026-11-22, **no start date, not all stations** [V] https://www.freepressjournal.in/mumbai/mumbai-metro-ridership-crosses-3328-crore-across-4-lines-line-2a-busiest-with-1990-crore-andheri-west-tops-stations
  - Line 3 about 8 crore cumulative; system daily 10.57 lakh in 2025-26 [U].
  - Navi Mumbai: over 1.15 crore trips from November 2023 to about November 2025 [U].
  - Line 1 and any daily or hourly series: not found.
- **Bus:** `maharashtra/mumbai/bus.zip`, 10,279 stops, 99,080 trips, MIT-0 (croyla/mumbai-gtfs), 2026-08-19 to 2027-02-15, GTFS-RT [V]. NMMT is not in the agency list.
- **Suburban rail:** MIT feed from working timetables [V]. Essential for any MMR pack.
- **Plans:** MCGM CMP 2016 executive summary https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Roads%20and%20Traffic/Docs/CMP%20for%20Greater%20Mumbai/Executive%20Summary/Executive%20Summary.pdf (6.8 MB) [V]: household survey about 6,000; train 43%, bus over 26% of main-mode use (walk excluded); mean bus trip about 8 km; 5.65 lakh vehicles a day across the outer cordon; 37 screen-line count sites. MMR CMP 2021: PDF not found. Navi Mumbai: NMMC draft development plan on OpenCity [U]; CIDCO mobility plan only announced [U].

### 5. Hyderabad

- **Metro GTFS:** official https://hmrl.co.in/open-data/ [V]. Google Form leads to the files; attribution "Contains data provided by Hyderabad Metro Rail Ltd."; commercial use allowed. AIKosh lists it as Open Government Licence India, form then emailed link, "updated 26 Nov 2026" [V]. OpenCity mirror with July 2026 zip https://data.opencity.in/dataset/hyderabad-metro-rail-gtfs [U]. Unofficial ODbL feed `telangana/hyderabad/metro.zip` [V].
- **Ridership:** monthly totals September 2024 to March 2025 on https://ltmetro.com/ridership [U; certificate error when fetched]. Station-wise: not found.
- **Bus:** official TGSRTC city GTFS via Open Data Telangana / OpenCity, 5,028 stops, 2026-02-01 to 2031-02-01, no licence stated; India_GTFS `telangana/hyderabad/bus.zip` [V]. Statewide TGSRTC feed also. MMTS: official feed seen only for 2019-20 [U].
- **Plans:** HMDA CTS final report not found; https://www.hmda.gov.in/cts/ has no document links [V]. JICA 2014 ITS report https://openjicareport.jica.go.jp/pdf/12150363_01.pdf (6.9 MB) [V]: 15-minute classified counts and OD interviews at about 17 sites, screen-line tables from the CTS. City mode share and trip length: not extracted.

### 6. Ahmedabad-Gandhinagar

- **Metro GTFS:** `gujarat/ahmedabad/metro.zip`, 53 stops, ODbL, unofficial [V].
- **Ridership:** FY2025-26 about 5.10 crore; monthly April 2025 to March 2026 except September and November [V, news] https://deshgujarat.com/2026/04/11/ahmedabad-gandhinagar-metro-records-5-10-crore-ridership-in-fy-2025-26/ . Station-wise: not found.
- **Bus:** `gujarat/ahmedabad/bus.zip`, AMTS + Janmarg BRTS + Gandhinagar, 6,638 stops, from operators' tracker, no licence, GTFS-RT [V].
- **Plans:** Integrated Mobility Plan 2031 https://drive.google.com/file/d/0BzRNDIdsC1g_eFpORHU5dnA2SEU/view [U]; 2016 presentation https://www.urbanmobilityindia.in/Upload/Conference/eb91c55e-1023-4bd3-b870-deb15868b440.pdf [U]; old DPR demand chapter https://gidb.org/pdf/5_Ch2_Traffic_Demand.pdf [U].

### 7. Nagpur

- **Metro GTFS:** `maharashtra/nagpur/metro.zip`, 37 stops, ODbL [V].
- **Ridership:** about 1 lakh a day, range 70,000 to 1.2 lakh; article 2026-01-21, no exact period [V] https://www.thehitavada.com/Encyc/2026/1/21/nagpur-metro-ridership-misses-dpr-target-by.html . Station-wise: not found.
- **Bus:** Chalo feed, 3,896 stops, 8,619 trips [V].
- **Plans:** draft regional CMP https://www.metrorailnagpur.com/assets/Draft%20CMP%20Report%20Nagpur_Modified_250727_171134-0wiXQRq5.pdf (29 MB) [L]; 2013 final CMP https://www.metrorailnagpur.com/assets/Nagpur-CMP-Final-Report-Dec-23-2013-BXS3eQDS.pdf (18 MB) [L]. Best-documented plan set among the smaller cities.

### 8. Kolkata

- **Metro GTFS:** `west-bengal/kolkata/metro-india-metro.zip` (ODbL) and `kolkata/metro.zip` (no licence; later-station times estimated from distance) [V]. No Kolkata operator publishes GTFS, per the repo [V].
- **Ridership:** FY2024-25 21.81 crore (FY2023-24 19.25), by line [V, news] https://theprint.in/india/21-81-crore-passengers-travelled-in-kolkata-metro-railway-in-2024-25/2574535 . Station figures only for Durga Puja 2025 [U].
- **Bus:** `kolkata/all-modes.zip`, bus, metro, rail, ferry, 9,208 stops, no licence [V]. Official-source WBTC feed is long-distance only [V].
- **Plans:** 2008 CMP cited by CSE; PDF not found. MoHUA report https://mohua.gov.in/upload/uploadfiles/files/final_Report.pdf [U, may not cover Kolkata].

### 9. Jaipur

- **Metro GTFS:** `rajasthan/jaipur/metro.zip`, 11 stops, ODbL [V].
- **Ridership:** April 2025 to March 2026 19,212,765 (wiki infobox) [U]. Station-wise: not found.
- **Bus:** Chalo, 903 stops [V].
- **Plans:** CMP 2010 (Wilbur Smith) https://transport.rajasthan.gov.in/content/dam/transport/metro/Project/Comprehensive%20Mobility%20Plan%20(CMP)%20for%20Jaipur%20by%20Wilbur%20Smith%20Associates-January%202010/CMP.pdf and Phase II summary https://transport.rajasthan.gov.in/content/dam/transport/metro/Project/DPR%20Phase%20II/CMP%20Executive%20Summary%20Final.pdf . Both returned **403** to me; fetch in a browser. Alternate https://cdn.cseindia.org/userfiles/comprehensive_mobility.pdf [U].

### 10. Lucknow

- **Metro GTFS:** `uttar-pradesh/lucknow/metro.zip`, ODbL; 22 trips in the feed, so it is headway-based [V].
- **Ridership:** reliable current figure not found; the UPMRC annual report 2024-25 gives only "more than 12 crore" cumulative since opening [V]. CAG audit with projected vs actual daily ridership https://saiindia.gov.in/uploads/download_audit_report/2025/Ch-V_PA_Lucknow-Metro-Report-No.-12-of-2025_English_30-01-2026-signed-06989a8744f3403.55779345.pdf [U; connection timed out]. This is the first thing to fetch by hand.
- **Bus:** Chalo, 707 stops [V].
- **Plans:** CMP April 2012 https://www.scribd.com/document/419455103/Lucknow [U]. UPMRC annual report 2024-25 https://portal.upmetrorail.com/documents/374/UPMRC_Annual_Report_2024-25_English.pdf (9.3 MB) [V]: no daily or station ridership found by text search. UPMRC downloads page https://upmetrorail.com/pages/downloads (403 to me) [U].

### 11. Kanpur

- **Metro GTFS:** `uttar-pradesh/kanpur/metro.zip`, 14 stops, ODbL [V].
- **Ridership:** 8,000-10,000 a day (undated); about 40,000 on 2026-01-01 [U].
- **Bus:** Chalo, 752 stops [V].
- **Plans:** DPR on the UPMRC downloads page [U]. CMP PDF not found.

### 12. Indore

- **Metro GTFS:** `madhya-pradesh/indore/metro.zip`, 16 stops, ODbL [V].
- **Ridership:** extended corridor from 2026-09-06: about 75,000 in the first month (about 2,500 a day) [V, news] https://metrorailnews.in/indore-metro-ridership-on-extended-corridor/ .
- **Bus:** Chalo, 919 stops [V].
- **Plans:** draft CMP July 2012 https://www.scribd.com/document/722595245/CMP-Indore [U]. DPR PDF not found.

### 13. Bhopal

- **Metro GTFS:** `madhya-pradesh/bhopal/metro.zip`, 8 stops, ODbL [V].
- **Ridership:** from 2025-12-21; about 3,000 a day in month one, about 200 in February 2026 [V, secondary] https://mpinfocus.substack.com/p/infographic-of-the-week-bhopal-metro .
- **Bus:** Chalo, 492 stops [V].
- **Plans:** 2012 draft CMP (DIMTS); PDF not found. Mode share (walk 43%, 2W 25%) quoted in a secondary document [U].

### 14. Agra

- **Metro GTFS:** `uttar-pradesh/agra/metro.zip`, 6 stops, ODbL [V].
- **Ridership:** about 22 lakh in the first year, 2024-03-06 to 2025-03-06, per the UPMRC annual report 2024-25 [V]. Nothing finer.
- **Bus:** Chalo, 384 stops [V].
- **Plans:** DPR on UPMRC downloads page [U].

### 15. Patna

- **Metro GTFS:** `bihar/patna/metro.zip`, 4 stops, ODbL [V].
- **Ridership:** 68,554 in the first 18 days from October 2025 [V, news] https://patnapress.com/patna-metro-68000-passengers-18-days/ . Later 500-1,000 a day [U].
- **Bus:** Chalo, 356 stops [V].
- **Plans:** July 2009 CMP slides https://www.slideshare.net/FaizanDanish2/comprehensive-mobility-plan-patna-112238875 [U]. Metro DPR (RITES) PDF not found.

### Meerut (part of NCR)

- Metro GTFS `uttar-pradesh/meerut/metro.zip`; bus Chalo, 260 stops [V]. CMP copy https://www.scribd.com/document/654873421/Comprehensive-Mobility-Plan-for-Meerut-City [U]; MDA presentation https://rgplan.com/meerut/Transportation.pdf [U].

## Gated or manual-fetch list

| What | URL | Gate |
|---|---|---|
| DMRC static GTFS | https://otd.delhi.gov.in/data/staticDMRC/ | Purpose form [V] |
| Delhi bus static GTFS | https://otd.delhi.gov.in/data/static | Purpose form [V] |
| Delhi realtime | https://otd.delhi.gov.in/documentation | Account [V from terms] |
| DMRC hourly station and OD | https://delhi.transportstack.in/data-services | Register/request; per-dataset terms unknown [U] |
| HMRL GTFS | https://hmrl.co.in/open-data/ | Google Form [V] |
| HMRL GTFS (AIKosh) | https://aikosh.indiaai.gov.in/home/datasets/details/hyderabad_metro_rail_hmrl_general_transit_feed_specification_gtfs_data.html | Form on HMRL site, link by email [V] |
| OpenCity (HMRL GTFS, Chennai and Mumbai CMPs, Delhi ridership CSV) | https://data.opencity.in/ | Blocks Claude; browser only |
| Hyderabad monthly ridership | https://ltmetro.com/ridership | TLS certificate error here |
| Jaipur CMPs | transport.rajasthan.gov.in links above | 403 to me |
| UPMRC DPRs | https://upmetrorail.com/pages/downloads | 403 to me |
| Lucknow CAG audit | saiindia.gov.in link above | Timed out |
| Rapid Metro Gurugram figures | https://www.thestatesman.com/india/haryana-metro-sees-strong-growth-rapid-metro-records-operating-surplus-as-ridership-rises-13-55-pc-1503571991.html | 403 to me |
| Delhi Metro smart-card paper | https://pmc.ncbi.nlm.nih.gov/articles/PMC12695899 | reCAPTCHA |
| Scribd copies (Lucknow, Indore, Meerut CMPs) | links above | Scribd account or paywall likely [U] |
| Kochi GTFS | https://tinyurl.com/kmrlopendata | No gate stated; short link not followed |

**RTI only (as far as found):** station-wise, hourly or OD ridership for Delhi (if Transport Stack fails), Mumbai, Kolkata, Hyderabad, Kochi, Ahmedabad, Nagpur, Jaipur, Lucknow, Kanpur, Agra, Indore, Bhopal, Patna, Navi Mumbai, Noida. "RTI only" means no open source was found. No RTI filing for these was found, and which portal lists each operator was **not checked**; verify the authority appears in the portal before filing.

**Paid sources:** none identified.

**Over the 10 MB limit, not downloaded:** Kochi draft CMP (55 MB), Chennai CMP (28.9 MB), Nagpur CMPs (29 and 18 MB), and the larger India_GTFS bus zips.
