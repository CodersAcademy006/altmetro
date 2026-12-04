# Public ridership figures (collected 4 Dec 2026)

Press reports of Maha Metro / PITCMRL statements. Not checked against an original release.

## By station
| Station | Average daily footfall | Source |
|---|---|---|
| PCMC | over 18,000 | punekarnews.in/?p=203982, 20 Apr 2025, "Maha Metro survey" |
| Swargate | 15,000 | same |
| Ramwadi, Mandai, Pune Railway Station | about 13,000 each | same |

"Footfall" is not defined (entries, or entries and exits).
Ganeshotsav 14 to 25 Sep 2026 (festival, not a normal day): Mandai 6,82,473 journeys; total 48,32,915; District Court interchanges 10,39,452 (punekarnews.in/?p=245712).

## Check of the model against the survey (`node scripts/check-pune-stations.mjs`, not used to fit)
| Station | Survey | Model boardings | Model rank of 28 |
|---|---|---|---|
| PCMC | 18,000 | 20,859 | 4 |
| Swargate | 15,000 | 9,572 | 12 |
| Ramwadi | 13,000 | 1,740 | 26 |
| Mandai | 13,000 | 9,715 | 11 |
| Pune Railway Station | 13,000 | 4,646 | 16 |

**The model is wrong by station.** Ramwadi is about 7 times too low. Likely cause (not tested): line ends and
rail/bus hubs draw riders from far away by road and train, which the model does not hold.

## Network
| Figure | Value | Source |
|---|---|---|
| FY 2025-26 journeys, lines 1+2 | 7,08,63,799 (revenue Rs 110.97 crore) | punekarnews.in/?p=232590 |
| Average a day, March 2026 | 1,87,299 | same |
| August 2026 month | over 74.24 lakh | punekarnews.in/?p=243727 |
| Line 3, since 11 Nov 2026 | nearly 50,000 a day (another report says about 40,700) | punekarnews.in/?p=249650 |
| Line 3 headway | 5 min peak, 8 min off-peak | same |

The pack has Line 3 at 2.29 lakh a day in the model, several times the reported 40,000 to 50,000. It had been open for weeks.

## Extension facts from the same reports (differ from the project reports, see costs.md)
PCMC to Nigdi: Rs 960.18 crore, 4 stations (4th approved 10 Mar 2026), 40.04% built. Swargate to Katraj: Rs 2,954.53 crore, 5 stations, 5.09% (as of 11 Apr 2026).

## Road speed
TomTom Traffic Index, Pune 2025 (tomtom.com/traffic-index/city/pune): rush hour 15.1 km/h average; 33 min 20 s for 10 km on average.
The CMP's surveyed journey speed is 23.03 kmph (mobility-plan.md); the pack uses road-class speeds near the CMP level.

## Before analysing ridership-daily.csv
Ganeshotsav, 14 to 25 September 2026, inflates September: 5,80,280 rides on 25 Sep against about 2.5 lakh on an ordinary day.
The file does not mark festival days. Leave out or flag those dates, and check other months for holiday peaks and dips, before any average, trend or forecast.
