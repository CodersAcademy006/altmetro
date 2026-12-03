# Namma Metro money: costs, financing, income, fares

Research date: 2 Dec 2026. Scope: BMRCL (Namma Metro) capital cost history, financing, annual accounts, fares, the CAG audit, and comparators. K-RIDE suburban rail in a short section.

Labels used:
- **[derived]** = my arithmetic from the cited numbers.
- **[inference]** = my reading, not stated by the source.
- **[weak]** = press or blog only, or from a search-engine summary I did not open.
- Rs figures are crore (1 crore = 10 million rupees) and nominal unless stated.

Not financial or engineering advice. Sketch-level inputs for a simulator.

Companion files: `future-lines.md` (per-line status), `metro-works.md` (construction), `ridership.md` (ridership and fare revenue), `model-parameters.md` (elasticities, CAG demand findings). I reuse their sources and do not repeat their ridership tables.

One correction for `future-lines.md`: its network context line says "Phase 2 (incl. 2A/2B) revised cost ... Rs 40,425.02 crore". The source (DH 23 May 2025, S9) says Phase 2 is "four extensions and two new lines", 75.06 km. Phase 2A/2B (Blue Line) is a separate sanction of Rs 14,788 crore. So Rs 40,425 crore **excludes** 2A/2B.

---

## Sources (keys used in the tables)

| Key | Source | Date | URL |
|---|---|---|---|
| S1 | CAG Performance Audit Report No. 7 of 2026, "Implementation of Phase 1 and Phase 2 of Bangalore Metro Rail Project" (full PDF read; period to Mar 2021, financials to Mar 2023) | tabled 10 Aug 2026 | https://cag.gov.in/uploads/download_audit_report/2026/CAG-Report-No.-7-of-2026-(English)-06a79ba08602d89.76651635.pdf (the saiindia.gov.in link in the brief timed out from here; the cag.gov.in copy is the same file name) |
| S2 | CAG press release on Report 7 of 2026 | 10 Aug 2026 | https://cag.gov.in/uploads/PressRelease/PR-Press-release-on-Bangalore-Metro-Rail-Report-No-7-of-2026-English-06a79adf2455299-47846503.pdf |
| S3 | DH, "Bengaluru Metro Phase 2 delays push up cost by Rs 10,000 cr" | 6 Dec 2024 | https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-metro-phase-2-delays-push-up-cost-by-rs-10000-cr-3307265 (read via web.archive.org) |
| S4 | DH, "Namma Metro secures all foreign funding for Phase 2" | 14 Dec 2024 | https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-secures-all-foreign-funding-for-phase-2-3317255 (archive copy) |
| S5 | DH, "Metro Ph 3A to cost Rs 28,405 cr, 35% funded by loans" | 26 Jun 2024 | https://www.deccanherald.com/india/karnataka/bengaluru/metro-ph-3a-to-cost-rs-28-405-cr-35-funded-by-loans-3080860 (archive copy) |
| S6 | DH, "Centre clears Bengaluru metro's Phase 3, JICA likely to fund it, deadline 2029" | 16 Aug 2024 | https://www.deccanherald.com/india/karnataka/bengaluru/centre-clears-bengaluru-metros-phase-3-jica-likely-to-fund-it-deadline-2029-3153634 (archive copy) |
| S7 | PIB, "Cabinet approves two corridors of Bangalore Metro Rail Project Phase-3" | 16 Aug 2024 | https://pib.gov.in/PressReleasePage.aspx?PRID=2046081 (403 direct; read via archive copy) |
| S8 | DH, "Japan to lend Rs 6,100 crore for Namma Metro's Phase 3; deadline pushed to April 2032" | 24 Mar 2026 | https://www.deccanherald.com/india/karnataka/bengaluru/japan-to-lend-rs-6100-crore-for-namma-metros-phase-3-project-deadline-pushed-to-april-2032-3943140 (archive copy) |
| S9 | DH, "Karnataka cabinet okays Rs 9,729.90 crore cost hike for Namma Metro's Phase 2" | 23 May 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/karnataka-cabinet-okays-rs-972990-crore-cost-hike-for-namma-metros-phase-2-3553615 (archive copy) |
| S10 | DH, "Centre set to approve Bengaluru Namma Metro Phase 3 with double-decker" | 11 Jun 2026 | https://www.deccanherald.com/india/karnataka/bengaluru/centre-set-to-approve-bengaluru-namma-metro-phase-3-with-double-decker-4034977 (archive copy) |
| S11 | DH, "Bengaluru metro Phase 3A: station, alignment and cost tweaks push deadline back by two years" | 15 Jul 2026 | https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-metro-phase-3a-station-alignment-and-cost-tweaks-push-deadline-back-by-two-years-4074038 (archive copy) |
| S12 | DH, "Namma Metro Phase 3 deadline pushed to May 2031, cost up 5%" | 22 Aug 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-phase-3-deadline-pushed-to-may-2031-cost-up-5-3691780 (archive copy) |
| S13 | DH, "Rupee slide pushes Namma Metro's finance costs above revenue" | 23 Nov 2026 | https://www.deccanherald.com/india/karnataka/bengaluru/rupee-slide-pushes-namma-metros-finance-costs-above-revenue-4227807 (archive copy) |
| S14 | Asianet Newsable via MENAFN, "Ridership rises 12%, BMRCL loss widens to Rs 1,717 crore" (from BMRCL 20th annual report, FY 2025-26) | 24 Nov 2026 | https://menafn.com/1112014428/Bengaluru-Namma-Metro-Ridership-Rises-12-BMRCL-Loss-Widens-To-%E2%82%B91717-Crore |
| S15 | PropNewsTime, same annual report, also cites Moneycontrol and Times of India | 27 Nov 2026 | https://propnewstime.com/latestnewsstories/NDEwNDM=/bengaluru-metro-ridership-grows-12-29-per-cent-as-loss-before-tax-widens-to-inr-1-717-crore |
| S16 | DH, "Namma Metro revenue crosses Rs 1,000 cr but losses widen" (from FY 2024-25 annual report) | 17 Dec 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/namma-metro-revenue-crosses-rs-1-000-cr-but-losses-widen-3833477 (archive copy) |
| S17 | DH, "Metro clocks 3-fold rise in profit after interest as patronage soars" (FY 2023-24) | 4 Jul 2024 | https://www.deccanherald.com/india/karnataka/bengaluru/metro-clocks-3-fold-rise-in-profit-after-interest-as-patronage-soars-3091926 (archive copy) |
| S18 | DH, "Bengaluru metro fare to rise by 40-45%; BMRCL board approves panel's report" | 18 Jan 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-metro-fare-to-rise-by-40-45-bmrcl-board-approves-panels-report-3361298 (archive copy) |
| S19 | DH, "From February 2026, Bengaluru metro fares to rise by up to 5% every year" (FFC report made public) | 11 Sep 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/from-february-2026-bengaluru-metro-fares-to-rise-by-up-to-5-every-year-3723973 (archive copy) |
| S20 | DH, "Public backlash forces Namma Metro to revise fares; hike capped at 71.43%" | 13 Feb 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/public-backlash-forces-namma-metro-to-revise-fares-hike-capped-at-7143-3404005 (archive copy) |
| S21 | DH, "Metro fare panel submits final report with fare hike proposal" | 4 Jan 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/metro-fare-panel-submits-final-report-with-fare-hike-proposal-3341116 (archive copy) |
| S22 | DH, "Rs 2,110 cr for metro; CM says state bore 88% of overall cost so far" | 7 Mar 2026 | https://www.deccanherald.com/india/karnataka/bengaluru/rs-2-110-cr-for-metro-cm-says-state-bore-88-of-overall-cost-so-far-3922669 (archive copy) |
| S23 | The Metro Rail Guy, "JICA evaluating $318 mn loan for Bangalore Metro's Phase 2A & 2B" (funding table from India Investment Grid) **[weak]** | 13 Dec 2020 | https://themetrorailguy.com/2020/12/13/jica-evaluating-318-mn-loan-for-bangalore-metros-phase-2a-2b/ |
| S24 | The Metro Rail Guy, Bangalore Metro Phase 3 page (funding plan) **[weak]** | page undated, read Dec 2026 | https://themetrorailguy.com/?p=9297 |
| S25 | AIIB Project Document, Bangalore Metro Rail Project Line R6 | 2017 | https://www.aiib.org/en/projects/approved/2017/_download/india/document/bangalore-metro-document.pdf |
| S26 | Construction World, "Bengaluru Pink Line underground cost reaches Rs 10 bn per km" **[weak]** | 23 Oct 2026 | https://www.constructionworld.in/policy-updates-and-economic-news/bengaluru-pink-line-underground-cost-reaches-rs.-10-bn-per-km/99167 |
| S27 | Outlook, PM inaugurates Pink Line (elevated section cost Rs 3,470 crore) | Nov 2026 | https://www.outlookindia.com/national/pm-modi-inaugurates-metro-s-pink-line-in-bengaluru-travels-along-with-cm-shivakumar |
| S28 | Wikipedia, Namma Metro (Revenues table, Phase 2A estimate, loan notes) **[weak]** | read 2 Dec 2026 | https://en.wikipedia.org/wiki/Namma_Metro |
| S29 | The Week / DH via search summary: Yellow Line cost Rs 7,160 cr or Rs 7,610 cr **[weak, search summary only]** | Aug 2025 | https://www.theweek.in/news/india/2025/08/06/namma-metro-yellow-line-a-lifeline-for-traffic-woes-on-bengaluru-s-it-corridor-not-yet.amp.html |
| S30 | DH, "Bengaluru suburban railway project secures external funding of €800 mn" | 22 Jun 2024 | https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-suburban-railway-project-secures-external-funding-of-eu800mn-3076426 (archive copy) |
| S31 | DH, "Karnataka cabinet clears borrowing of Rs 7,438 crore for Bengaluru suburban rail" | 12 Nov 2020 | https://www.deccanherald.com/city/bengaluru-infrastructure/karnataka-cabinet-clears-borrowing-of-rs-7438-crore-for-bengaluru-suburban-rail-914708.html (archive copy) |
| S32 | DH, "Bengaluru suburban rail work crawls but cost zooms by Rs 1k cr" | 3 Jan 2026 | https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-suburban-rail-work-crawls-but-cost-zooms-by-rs-1k-cr-3849906 (archive copy) |
| S33 | PIB, Cabinet approves Chennai Metro Phase II | 3 Oct 2024 | https://pib.gov.in/PressReleasePage.aspx?PRID=2061654 (archive copy) |
| S34 | MMRCL sanction order, revised cost of Mumbai Metro Line 3 (via search; PDF not opened) **[weak]** | 29 Feb 2024 | https://corporate.mmrcl.com/sites/default/files/Sanction%20order%20dated%2029.02.2024%20reg%20Approval%20of%20Revised%20Cost%20Estimates%20of%20Mumbai%20Metro%20Line%20-3.pdf |
| S35 | PIB, Cabinet approves three priority corridors of Delhi Metro Phase IV (via search summaries of PIB and Business Standard) **[weak]** | 7 Mar 2019 | https://pib.gov.in/PressReleasePage.aspx?PRID=1567788 ; https://www.business-standard.com/article/news-cm/cabinet-approves-delhi-metro-s-phase-4-project-119030700851_1.html |
| S36 | ORF, Mookherjee and Desai, "Assessing Co-Benefits from Metro Rail in India: Industrialisation and Land Value Capture Financing" (PDF read) | Jan 2023 | https://orfonline.org/public/uploads/posts/pdf/20240725103426.pdf |
| S37 | Oxford Global Projects for UK DfT, "Updating the evidence behind the optimism bias uplifts for transport appraisals" (PDF read) | 2020 data update, published 2021 | https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/983759/updating-the-evidence-behind-the-optimism-bias-uplifts-for-transport-appraisals.pdf |
| S38 | Flyvbjerg, "From Nobel Prize to Project Management: Getting Risks Right", Project Management Journal 37(3) (PDF read) | Aug 2006 | https://arxiv.org/pdf/1302.3642 |
| S39 | Flyvbjerg, Holm, Buhl, "Underestimating costs in public works projects: error or lie?", JAPA (rail mean overrun 44.7%, n=58, quoted in S40) | 2002 | https://arxiv.org/pdf/1303.6571 |
| S40 | WRI India practice note, "Synergizing Land Value Capture and Transit-Oriented Development: A Study of Bengaluru Metro" (PDF read) | Jun 2021 | https://india.wri.org/sites/default/files/LVC_Practise%20note.pdf |
| S41 | Transit Costs Project database entries (Mumbai Line 3, Ahmedabad, Noida) **[weak, search summary only]** | read Dec 2026 | https://transitcosts.com/mumbai-line-3/ |
| S42 | DH, "Centre to review Namma Metro Phase 2 costs after proposal submission" | 24 May 2025 | https://www.deccanherald.com/india/karnataka/bengaluru/centre-to-review-namma-metro-phase-2-costs-after-proposal-submission-3555310 (archive copy) |

Older sources reused from the sibling files are named inline.

---

## 1. Cost history per phase and line (table a)

Definitions: "First cost" = earliest DPR or sanction found. "Overrun" = latest or final cost over the named base, in nominal rupees. Nominal overruns include general inflation, so they are larger than the constant-price overruns in Flyvbjerg's studies (section 6).

| Phase / line | km (E / UG) | Stations (E / UG) | First cost (year) | Revisions (year) | Final or latest | Rs cr per km [derived] | Overrun [derived] | Planned vs actual opening | Land | Sources |
|---|---|---|---|---|---|---|---|---|---|---|
| **Phase 1** (Purple + Green core and extensions) | 42.30 (33.51 / 8.79) | 40 (33 / 7) | DMRC DPR 4,495 for 33 km (May 2003); 3 DPRs total 6,258 (2003-08). GoI approval 6,395 for 33 km (May 2006) | 8,158 (tripartite MoU, Dec 2010); 11,609 (GoI, Oct 2011); 13,845.01 (GoI, Jul 2015) | **14,133.17** completion cost (approved by GoI 19 Jun 2023) | 334.1 | +126% vs 6,258 DPR (CAG states this); +73% vs 8,158 MoU | Scheduled June 2011 (2 corridors) and June 2012 (extensions); opened in stages Oct 2011 to **18 Jun 2017**. Delay about 5 to 6 years [derived] | Land acquired 62.67 ha vs 45.24 ha in DPR. Land cost increase Rs 835.81 cr. BMRCL: land +1,563 cr and civil works +3,950 cr drove the rise. Wikipedia: land about Rs 2,500 cr [weak] | S1 (Tables 1.1, 1.3, para 3.2.1), S2, S28 |
| **Phase 2** (4 extensions + Yellow + Pink) | 72.09 (58.30 / 13.79) per CAG; 75.06 after Challaghatta extension | 61 (49 / 12) per CAG | DMRC DPRs 20,070; BMRCL DPR estimate 24,121 (May to Sep 2011) | GoI approval **26,405.14** (21 Feb 2014, with 5%/yr escalation, central taxes, no state taxes); GoK **30,695.12** (12 Sep 2017, land 2,003.18 to 6,293.16); BMRCL 40,614.27 (Dec 2024); state cabinet **40,425.02** (22 May 2025, PSDs trimmed). Union approval of revised cost still pending (Jun 2026) | Still under construction (Pink UG) | 425.8 at 30,695 / 72.09; 538.6 at 40,425 / 75.06 (DH gives 538.56) | +53% vs 26,405 GoI sanction; +101% vs DMRC DPR (length also grew 4%) | DPR: March 2017; revised (Feb 2017) to **Dec 2019**. Reach 4B Jan 2021, Kengeri Aug 2021, Whitefield Mar 2023, Challaghatta Oct 2023, Madavara 2024-25, Yellow Aug 2025, Pink elevated 14 Nov 2026, Pink UG 2027 (target). Delay at least 7 years [derived] | Land sanctioned 6,293.16 cr; actual compensation paid **7,455.09 cr** by Mar 2023 (24% of 30,695 [derived]). Land cost increase 5,767.58 cr. 55 ha for property development never acquired | S1 (Tables 1.1, 1.2, 1.4, para 3.2.2, 7.2), S3, S9, S10, S16 |
| Phase 2: Four extensions of Phase 1 | 32.03 (DPR) | n/a | DMRC 7,657; BMRCL 9,647 (Jul 2011) | inside Phase 2 | not reported separately | n/a | n/a | Dec 2019 vs Jan 2021 to Nov 2024 | inside Phase 2 | S1 |
| Phase 2: **Yellow Line** (Reach 5, RV Road to Bommasandra) | 18.82 (DPR); 19.15 built; all elevated | 16 | DMRC 4,225; BMRCL 5,744 (May 2011) | n/a | about 7,160 or 7,610 (press, conflicting) **[weak]** | 374 to 397 | +25% to +32% vs BMRCL DPR | Dec 2019 (Phase 2 target) vs **10/11 Aug 2025**. Delay about 5.6 years [derived] | not found | S1, S29 |
| Phase 2: **Pink Line** (Reach 6, Kalena Agrahara to Nagawara) | 21.25 to 21.26 (about 6.98 E + 0.48 at-grade / 13.76 to 13.92 UG) | 18 (6 / 12) | DMRC 8,188; BMRCL 8,730 (Sep 2011). AIIB 2017 project cost US$1,785 m at 2017 prices | about 12,000 (earlier revision, press) | **17,346** revised (Oct 2026): UG 13,876 (1,008 per km), elevated section about 3,470 (official at opening) | 816 whole line; UG 1,008 (press); elevated about 463 [derived from 3,470 / 7.5 km] | +99% vs BMRCL DPR | Dec 2019 vs elevated **14 Nov 2026**; UG targeted Mar to May 2027 | not found | S1, S25, S26 **[weak]**, S27, `future-lines.md` |
| **Phase 2A + 2B** (Blue Line, Silk Board to KR Puram to airport) | 58.19 (mostly elevated; KIAL campus section 4.95 km) | 30 (13 + 17) | 2A alone 4,202 (2016) **[weak]**. 2A 5,227.35 + 2B 9,616.51 (Dec 2020, unofficial table) | Union Cabinet **14,788.10** (20 Apr 2021) | Not yet revised officially. DH (Dec 2024): "may also see a cost escalation" | 254.1 | not measurable yet | Approved Apr 2021; first section now targeted mid to Dec 2027 (`future-lines.md`). Original target date: not found in an official source | not found (Wikipedia says GoK pays 2,762 cr for land **[weak]**) | S3, S5, S23, S28 |
| **Phase 3** (Orange 32.15 to 32.30 km + Grey/Silver 12.15 to 12.50 km) | 44.65; all elevated | 31 | State approval about 16,328 (Nov 2022, DH headline) | Union Cabinet **15,611** (16 Aug 2024; DH later gives 13 Sep 2024 as approval date). +5% escalation reported (Aug 2025), about 16,392 [derived]. Double-decker road deck extra about 9,612 to 9,700, fully state funded, outside the 15,611 | not started (tenders for 18.58 km in Jan 2026) | 349.6 (DH gives 349.63) | +5% so far | 2029 at approval; May 2031 (Aug 2025); **April 2032** (JICA, Mar 2026) | Land about 6,72,117 sq m needed; cost not stated | S6, S7, S8, S10, S12, `future-lines.md` (DH Nov 2022) |
| **Phase 3A** (Red Line, Sarjapur to Hebbal) | 36.59 (22.15 E / 14.44 UG) in Jun 2024 DPR; 37.8 in Feb 2026 DPR (UG trimmed 160 m) | 29 (11 UG) | about 15,000 (2022 estimate) **[weak]** | 28,405 (DPR Jun 2024; state cabinet Dec 2024); **25,999** (Systra-reviewed DPR, Feb 2026; sent to Centre 29 Apr 2026) | not approved by Centre (as of Nov 2026) | 776 (2024); 687.8 (2026) [derived] | n/a | 2030 to 2031 hoped (2024); **April 2033** (2026 DPR) | Land about 5,000 cr (2024 statement) vs "another Rs 950 crore" (Jun 2026). The two figures conflict | S5, S10, S11 |

Notes on table (a):
- Phase 3A UG unit cost. DH (S11) prints "underground alignment cost Rs 2,621.92 crore per km" and "each underground station Rs 2,422.5 crore". With about 14.3 km UG, the first figure alone would exceed the whole Rs 25,999 cr. These are probably unit or label errors in the press report **[inference]**. Do not use them as unit costs. The 2024 DPR figure of "about Rs 1,000 crore per km" UG (S5) is the usable one.
- CAG on Phase 1 drivers: land, civil works, interest during construction (S1 para 1.2.1). BMRCL's own split: land +1,563 cr, civil +3,950 cr (S1 para 3.2.1).
- CAG on Phase 2: taxes of Rs 1,098.28 cr were put inside the estimates of nine civil contracts, raising project cost by Rs 1,222.40 cr (S2).
- Phase 2 revision drivers (BMRCL, Dec 2024): civil delays, extra Challaghatta station and depot, 258 more coaches, the Ragigudda to Silk Board double-deck flyover, more land, forex variation. Civil work alone +4,400 to +4,408.73 cr (S3, S9).

### Unit costs by structure type (from table a)

| Type | Rs cr per km | Basis, year | Source |
|---|---|---|---|
| Elevated, whole sanctioned phase | 254 | Blue Line 2A/2B, Apr 2021 sanction | S3, S5 |
| Elevated, whole sanctioned phase | 350 | Phase 3, Aug 2024 sanction, before escalation and without double-decker | S7, S5 |
| Elevated, built | 374 to 397 | Yellow Line as built (press figures conflict), 2025 | S29 **[weak]** |
| Elevated, built | about 463 [derived] | Pink elevated section, 2026 | S27 |
| Mixed (21% UG) | 334 | Phase 1 final, built 2006-2017 | S1 |
| Mixed (about 18% UG) | 539 | Phase 2 revised, 2025 | S9 |
| Underground, built | about 1,008 | Pink UG, 2026 revised | S26 **[weak]** |
| Underground, DPR | about 1,000 | Phase 3A UG, Jun 2024 DPR | S5 |
| Mixed (38% UG), DPR | 688 to 776 | Phase 3A whole line | S5, S11 |

---

## 2. Financing per phase (table b)

How the money flows (S1 ch. 6, S13):
- BMRCL is a 50:50 joint venture of GoI and GoK (S2).
- Foreign loans (JICA, AFD, EIB, AIIB, ADB, KfW) are signed by GoI and passed to BMRCL as "pass-through assistance". BMRCL bears no exchange-rate protection from GoI in practice: DH (S13) reports BMRCL books the exchange-rate variation itself. (CAG's line that loans came "without any risk of foreign currency exchange rate fluctuations" (S1 ch. 6) conflicts with this. I could not resolve it; DH's FY 2025-26 numbers show a Rs 1,444 cr exchange-rate charge in BMRCL's own accounts.)
- BMRCL repays senior debt. Under the tripartite MoUs (Dec 2010, Jul 2013, Feb 2017), **GoK services the debt if BMRCL cannot**, and GoK reimburses BMRCL's cash losses (S1 para 6.1, 6.2).
- GoK also reimburses state taxes and duties: Rs 1,825.29 cr claimed, Rs 1,609.59 cr received to Mar 2023 (S1 para 6.6).

| Item | Phase 1 (Rs cr, % of 14,133.17) | Phase 2 (sanctioned, Rs cr, % of 30,695.12) | Phase 2A/2B (Rs cr, % of 15,253.55 table total) **[weak]** | Phase 3 (Rs cr) | Phase 3A (2024 DPR) |
|---|---|---|---|---|---|
| GoI equity | 1,983.26 (14.0%) | 3,868.35 (12.6%) | "Central govt" 1,994.76 (13.1%), not split | 2,037 **[weak]** | not split |
| GoI subordinate debt | 1,089.94 (7.7%) | 1,412.65 (4.6%) | in the line above | 489 for central taxes **[weak]** | |
| GoK equity | 1,983.26 (14.0%) | 3,868.35 (12.6%) | "State govt" 5,764.80 (37.8%), not split | 2,037 **[weak]** | state and Centre "equity, land acquisition and GST reimbursement"; land about 5,000 by state |
| GoK subordinate debt | 1,634.91 (11.6%) | 7,714.73 (25.1%) (includes 3,424.75 sub debt + 4,289.98 enhanced land cost) | in the line above | 2,019 for land and R&R + 489 for central taxes **[weak]** | |
| GoK additional interest-free sub debt or grant | 1,751.84 (12.4%) (received 1,312.64) | 1,689.90 (5.5%) (received 0 by Mar 2023) | | | |
| Senior debt (foreign + domestic) | 5,046.16 (35.7%) + GoK senior term debt 130.01 (0.9%) | 12,141.14 (39.6%) (received 7,726.41 by Mar 2023) | ADB 3,890.25 (25.5%) + JICA 2,203.74 (14.4%) | 6,775 approved by Centre (S8). Earlier reports: 7,577 (S6, S24) | 10,485 (over 35%) external loans (S5) |
| PPP / private / other | Property development and internal accruals 513.79 (3.6%) | 0 | PPP 1,400 (9.2%); KIAL funds airport section (about 800 cr MoU, `future-lines.md`) | double-decker 9,612 to 9,700 extra, state (S12, S10) | |
| Sources | S1 Table 1.5 | S1 Table 1.5, S4 | S23 (India Investment Grid table; parts sum to 15,253.55, above the 14,788.10 sanction, so treat as indicative) | S6, S8, S12, S24 (TMRG items sum to 14,648, not 15,611) | S5 |

Percentages are [derived] from the cited amounts.

### Loans: lender, amount, terms

| Phase / reach | Lender | Amount | Terms | Source |
|---|---|---|---|---|
| Phase 1 | JICA (two loans) | Rs 2,221.13 cr + Rs 986.99 cr | 30 years incl. moratorium; rate not stated in CAG | S1 Table 6.1 |
| Phase 1 | AFD | Rs 873.29 cr | 20 years | S1 Table 6.1 |
| Phase 1 | Domestic: HUDCO agreement Rs 700 cr (Dec 2011); Bank of Maharashtra 150, Bank of India 205, Vijaya Bank 150; Namma Metro Bonds Rs 300 cr (proposed Jun 2013) | as stated | Banks at base rate 10.20% to 10.25%; bonds 8.79% a year | S1 para 6.4 |
| Phase 1 | ADB facility US$250 m (signed 27 Mar 2012) | never drawn; terminated Oct 2015 | LIBOR + 1.90%; BMRCL paid Rs 8.74 cr in fees and costs for nothing | S1 para 6.4 |
| Phase 2 | AFD | Rs 1,440 cr | 20 years. Wikipedia: Euribor + 130 bp **[weak]** | S1 Table 6.1, S28 |
| Phase 2 Reach 6 (Pink) | EIB | Rs 3,973.40 cr (€300 m Tranche A + €200 m Tranche B) | Tranche A: 20-year maturity incl. 4-year grace | S1 Table 6.1, S25 |
| Phase 2 Reach 6 (Pink) | AIIB | Rs 2,330.26 cr (US$335 m) | 15-year maturity incl. 5-year grace, AIIB standard sovereign rate | S1 Table 6.1, S25 |
| Phase 2 | JICA | Rs 1,352.94 cr | 30 years | S1 Table 6.1 |
| Phase 2 | KfW | €340 m = Rs 3,044.54 cr (signed 13 Dec 2024) | not stated | S4 |
| Phase 2 total senior debt | all | Rs 12,141.14 cr approved; Rs 9,096.60 cr from JICA, AFD, AIIB, EIB before KfW | | S4 |
| Phase 2 Reach 6 project financing plan (2017 prices) | AIIB 335, EIB A 350, EIB B 233, GoI 255, GoK 612 (US$ m) | US$1,785 m | Shares 19% / 20% / 13% / 14% / 34% | S25 |
| Phase 2A/2B | ADB | US$500 m (approved Dec 2020) | not found | S23, ADB project 53326-001 via https://ewsdata.rightsindevelopment.org/projects/ADB-53326-001/ |
| Phase 2A/2B | JICA | about US$318 m (reported); JICA's Mar 2021 press release gives about Rs 3,717 cr covering Reach 6, 2A and 2B together **[weak, search summary]** | not found | S23, S28 |
| Phase 3 | JICA | ¥102,480 m = Rs 6,100 cr first tranche (signed 24 Mar 2026) of Rs 6,775 cr senior debt | 30 years incl. 10-year grace; TORF + 80 bp for project, 0.80% for consulting; untied | S8 |

Union Budget 2026-27 gave BMRCL Rs 3,124.62 cr as loans from five agencies (ADB, AIIB, EIB, JICA, KfW) (S22).

### Who has paid: the state vs Centre argument

| Claim | Numbers | Source |
|---|---|---|
| CM, state budget speech, Mar 2026 | Total metro spend since inception Rs 67,460 cr: state Rs 59,376 cr (88%), Centre Rs 8,084 cr (12%) | S22 |
| State government, Nov 2026 | Of approved cost Rs 77,891 cr up to Phase 3, state Rs 65,291 cr (83.8%), Centre Rs 12,600 cr (16.2%) | S13 |
| BJP MP Tejasvi Surya, Nov 2026 | Centre Rs 41,558 cr (53.35%), state Rs 36,333 cr (46.65%); Centre figure includes Rs 28,958 cr of sovereign-backed foreign loans that BMRCL must repay in full | S13 |
| Government source, Jan 2025 | Karnataka's final contribution 65%, Centre 35% | S18 |

The gap is mostly about who "owns" the foreign loans [inference]: GoI signs them, BMRCL repays them, and GoK backstops them.

State budget 2025-26 for Namma Metro: Rs 2,110 cr = Rs 1,000 cr interest-free sub debt for loan repayment + Rs 500 cr equity for Phase 3 + Rs 500 cr loans + Rs 100 cr tax reimbursement + Rs 10 cr cash loss (S22).

### How the four corridors of Dec 2026 may be paid for (tender terms)

From the terms of the 2 Dec 2026 tenders, as read by [The Hindu, 3 Dec 2026](https://www.thehindu.com/news/cities/bangalore/bmrcl-to-explore-double-decker-option-for-bengaluru-metro-ppp-funding-for-four-proposed-corridors-spanning-88-km/article71772139.ece):

- Consultants must test PPP, BOT (build, operate, transfer), DBFOT (design, build, finance, operate, transfer) and developer finance, and the government-funded company model used for Phases 1, 2, 2A and 2B.
- Under the Metro Rail Policy 2017, a city must look at PPP before it can ask the Centre for money. Central help can be: viability gap funding for a PPP project; a grant of 10% of the eligible project cost; or equity and subordinate debt of up to 20% of the eligible cost, shared with the State.
- The studies check money over 30 years: building cost, land, running and upkeep, fare income and other income.
- The same tenders ask for a flyover-cum-metro (double-decker) check where traffic needs it. The Phase 3 double-decker failed the Union 14% economic return test (MoHUA, RITES and IISc) and was cut back to about 11 km of flyovers at bottlenecks (The Hindu); see `future-lines.md` (Orange Line).

None of this changes the simulator's numbers: it counts the cost of a line, not who pays it.

### Value capture and non-loan funding

| Instrument | What happened | Source |
|---|---|---|
| Property development, Phase 1 | 8 parcels, 42.60 acres approved 2016; only Nagasandra (14 acres) let, for a development premium of Rs 251.01 cr (May 2017) plus Rs 2.51 cr a year from Dec 2023 (+5%/yr). CAG says premium was set too low by Rs 103.77 cr | S1 para 6.8.1, 6.9 |
| Property development, Phase 2 | Phase 2 viability assumed Rs 21,282 cr of property income (2016-17 to 2041-42) on 55 extra hectares that were never acquired | S1 para 6.8.2 |
| Station retail space | 2.46 lakh sq ft built, 2.23 lakh sq ft vacant for years; lease income lost Rs 38.53 cr (2019-22) | S2 |
| Premium FAR, betterment levy, cess on additional FAR, naming rights (proposals for Phase 2A) | Premium FAR est. Rs 802 cr (range 573 to 1,143); betterment levy Rs 500 cr; naming and advertising Rs 360 cr; ramp access Rs 200 cr. Most "not yet operationalised" in 2021. Cess on additional FAR: proceeds 60% BMRCL, 20% BBMP, 10% BWSSB, 10% BDA. WRI: about 50% of cost recoverable by LVC "with the caveat" that TOD rules change | S40 |
| Phase 3A plan | Rs 600 cr from selling extra FAR/FSI to developers + Rs 100 cr station naming rights | S11 |
| Corporate station funding | Infosys, Biocon, Delta: naming deals on Yellow Line (amounts conflict between sources) **[weak]** | S29 |
| Metro cess on stamp duty | Not found. I found no confirmation of a running metro cess on property registration | n/a |

---

## 3. BMRCL finances by year (table c)

Rs crore. "Opex" = operating expenses + employee benefits + other expenses (excludes depreciation and finance cost). Farebox ratio = fare revenue / opex [derived].

| Year | Fare revenue (FBR) | Non-fare revenue | Other income | Total income | Employee cost | Opex total | Depreciation | Finance cost | Profit/loss before tax | Avg riders/day | Farebox ratio [derived] | Source |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 2016-17 | 110.10 | 20.18 | 14.84 | 145.12 | 60.13 | 172.32 | 364.21 | 66.15 | -457.56 | | 0.64 | S1 Tables 1.6, 7.1 |
| 2017-18 | 281.00 | 44.00 | 12.21 (+202.27 GoK cash-loss reimbursement) | 539.48 | 79.66 | 262.94 | 515.79 | 111.85 | -351.10 | | 1.07 | S1 |
| 2018-19 | 355.02 | 47.33 | 17.12 (+116.39 GoK) | 535.86 | 100.08 | 335.97 | 583.94 | 112.50 | -496.55 | | 1.06 | S1 |
| 2019-20 | 376.88 | 43.03 | 13.32 | 433.23 | 134.54 | 379.13 | 583.80 | 108.97 | -638.67 | | 0.99 | S1 |
| 2020-21 (COVID) | 49.19 | 24.37 | 8.41 | 81.97 | 115.92 | 295.01 | 583.38 | 106.13 | -902.54 | | 0.17 | S1 |
| 2021-22 | 163.33 | 28.01 | 37.42 | 228.76 | 126.03 | 345.60 | 380.26 | 96.08 | -593.18 | | 0.47 | S1 |
| 2022-23 | 422.61 | 37.40 | 134.00 | 594.01 | 159.62 | 486.62 | 410.99 | 98.13 | -401.72 | about 4.86 lakh (`ridership.md`) | 0.87 | S1 |
| 2023-24 | 573.91 | 181.85 ("non-fare", likely incl. other income [inference]) | | 990.02 | not found | not found | not found | not found | -578.09 before forex adjustment; -222.45 after; net loss -349.07 (or -350.7) | 6.36 lakh | not computable | S17, S18, S16 |
| 2024-25 | 753.59 | 54.97 | 303.04 [derived] | 1,111.6 (FY26 report comparatives) or 1,190.99 (DH Dec 2025 / Wikipedia) | not found | 665.29 [derived: 1,803 total exp - 576.8 - 560.91] | 576.8 | 560.91 (of which exchange-rate variation 263.75) | -691.6 (FY26 comparatives); net loss -623.93 (DH Dec 2025); Moneycontrol figure -1,406 does not reconcile **[weak]** | 7.57 to 7.58 lakh | 1.13 | S13, S14, S15, S16 |
| 2025-26 | 1,125.58 | 88.51 | 410.53 [derived] | 1,624.62 | not found | 823.67 [derived: 3,342 - 725.3 - 1,793.03] | 725.3 | **1,793.03** (exchange-rate variation about 1,444) | **-1,717.4** | 8.51 lakh (310.49 million trips) | 1.37 | S13, S14, S15 |

Other reported lines:
- "Operational profit" Rs 229 cr in 2024-25 (S16) and Rs 417.42 cr in 2025-26 with "cash profit" Rs 209.66 cr (S15). These do not match my derived opex exactly. BMRCL's "operational profit" likely uses revenue from operations only (fare + non-fare): 1,125.58 + 88.51 - 417.42 = 796.67 cr opex in 2025-26 [inference].
- CAG operating ratio (operating revenue / operating expenses): 84% to 128% from 2016-17 to 2019-20; 122% in 2022-23 (S1 Table 7.1).
- Cash losses 2013-14 to 2021-22 totalled Rs 970.62 cr. GoK reimbursed Rs 845.46 cr, up to five years late. Cash surplus of Rs 9.27 cr in 2022-23 came from an accounting change (S1 Tables 6.2, 6.3).
- Non-fare revenue vs DPR: DPRs assumed non-fare of at least 10% of fare revenue (5% property, 5% advertising). Actual non-fare was 1.39% to 8.62% of **projected** fare revenue (2.81% over 2016-23), and 8.85% to 49.54% of **actual** fare revenue (S1 Table 6.4). In 2025-26 non-fare was 7.9% of fare revenue [derived]. An advertising ban (BBMP bylaw struck down by the High Court; no new policy) is BMRCL's stated reason (S1 para 6.3).
- Fare revenue vs DPR: Rs 1,758.13 cr earned vs Rs 7,736.70 cr projected, 2016-17 to 2022-23 (22.72%) (S1 Table 7.2).
- Per trip, 2025-26 [derived]: fare revenue Rs 36.3 per trip; opex Rs 26.5 per trip. 2024-25: Rs 27.3 and Rs 24.1.
- Ridership check: S15 gives FY 2025-26 = 310.49 million trips. `ridership.md` lists "Calendar 2023 310.49 million" from a Wikipedia infobox. The same number for two different periods is suspicious; one of them is probably mislabelled [inference]. 8.51 lakh x 365 = 310.6 million, so the FY 2025-26 figure is at least internally consistent [derived].

### Debt and repayment

| Item | Value | Date | Source |
|---|---|---|---|
| Senior term debt received, Phases 1 and 2 | Rs 11,807.82 cr of Rs 13,178.01 cr sanctioned; principal repaid Rs 1,612.21 cr | 31 Mar 2023 | S1 Table 6.1 |
| Total borrowings for projects | Rs 17,071 cr (plus government grants) | FY 2024-25 annual report | S16 |
| Outstanding loans, projected | Rs 56,087.49 cr | 31 Mar 2028 | S13 |
| Loan + interest payments | about Rs 800 cr a year, rising to Rs 1,300 to 1,500 cr in two years | Jan 2025 | S18 |
| Debt repayment obligations to 2029-30 | Rs 10,422.2 cr; depreciation in same period Rs 7,316.21 cr | Feb 2025 (MD) | S20 |
| BMRCL submission to FFC | Loan repayments Rs 911, 1,338, 1,440, 1,457 cr vs cash available Rs 601, 917, 853, 1,018 cr (DH prints the period as "FY 2025-56 to 2029-30"; four values, so the exact years are unclear) | report Dec 2024, public Sep 2025 | S19 |

---

## 4. Fares (table d)

| Date | Change | Fare range | Reasoning or note | Source |
|---|---|---|---|---|
| 20 Oct 2011 | First fares (Reach 1), set by a BMRCL Board sub-committee (Dec 2010), not a statutory FFC | Rs 10 to Rs 34 "for a distance of 25 km" | DPR (May 2003) said fares should be 1.5 times bus fares; CAG says BMRCL fares were always below BMTC bus fares | S1 para 7.7 |
| June 2017 | Revision after full Phase 1, Board sub-committee | Rs 10 to Rs 60 for 25 km | DH: a 10% to 15% revision | S1 para 7.7, S21 |
| Jan 2021 to 2024 | New Phase 2 stations opened with no fare fixation; Rs 60 cap kept | Rs 10 to Rs 60 | CAG: no justification recorded for keeping Rs 60 although trips got 5 km longer. Whitefield to Challaghatta (43.49 km) and Silk Institute to Madavara (30.46 km) both cost Rs 60 | S1, S21 |
| Sep 2024 | GoI constitutes first Fare Fixation Committee (Justice (retd) R Tharani, MoHUA Addl. Secy Satinder Pal Singh, retd IAS E V Ramana Reddy) under Sections 33 and 34 of the Metro Railways (O&M) Act 2002 | | BMRCL first asked for an FFC in Feb 2020 | S1, S21 |
| 16 Dec 2024 | FFC report. BMRCL had asked for +105.15% (14.02% a year), min Rs 21, max Rs 123. FFC recommended **+51.5% (6.87% a year since June 2017)** before discounts | Rs 10 to Rs 90 | Official: "rising expenses and the need to service debt"; CPI rose from 132 (Jun 2017) to 196.5 (Nov 2024). BMRCL: without automatic revision its net loss would be Rs 577 cr in 2029-30, and loan repayments exceed cash available (see section 3). Even with 5% yearly revision, cash for depreciation appears only in 2029-30 (Rs 198 cr) | S19, S21 |
| 17 Jan 2025 | BMRCL Board (chaired by MoHUA Secretary) accepts FFC report in full; recommendations are binding (DH cites Section 33 in one report, Section 37 in another) | | Board expected extra Rs 80 to 90 lakh a day on top of over Rs 2 cr a day | S18, S19 |
| 9 Feb 2025 | Fare hike in force. Average **+51.55% before discounts**; after discounts +41.7% weekdays, +39.87% Sundays and holidays, +46.39% overall | Rs 10 to Rs 90 | First hike since June 2017. Ridership fell 8% to 10% in first weekdays | S20 |
| 14 Feb 2025 | Recalibration after backlash: maximum route hike capped at 71.43% (from 100%); distance counted as stations travelled, 1 station = 1 km | Rs 10 to Rs 90 | 600-odd of 4,624 fare pairs had 70% to 100% hikes. MD: debt repayment Rs 10,422.2 cr to 2029-30 | S20 |
| Feb 2026 onwards | FFC allows automatic yearly revision of **up to 5% a year** (or a transparent formula, whichever is lower, per slab) until the next FFC. BMRCL had asked for a 6% cap | Feb 2026 notice: min Rs 11, max Rs 95 | BMRCL wanted it to "improve its operating ratio on a continuous basis" and meet O&M cost changes. The Feb 2026 revision was announced and then **put on hold** ("kept in abeyance until further orders") per `ridership.md` (GoodReturns 9 Feb 2026; Siasat 24 Jul 2026). DH (Nov 2026) refers to "the 5% fare hike due in February 2027" and warns of an operating loss if it is not applied | S19, S13, `ridership.md` |

Discounts and passes:
- 5% discount for smart card and QR tickets, kept after 2025. Extra 5% off-peak, on Sundays and on 26 Jan, 15 Aug, 2 Oct (S18).
- Day passes (1, 3, 5 days): Rs 300 / 600 / 800 after Feb 2025 (smart card); from 15 Jan 2026 QR passes Rs 250 / 550 / 850 and smart card Rs 300 / 600 / 900 including Rs 50 deposit **[weak, search summaries only; DH 3861464 not opened]**: https://www.deccanherald.com/india/karnataka/bengaluru/bengaluru-metro-to-introduce-qr-code-passes-for-unlimited-travel-from-january-15-3861104
- No monthly pass found.

---

## 5. CAG Report No. 7 of 2026: main money findings

I read the full PDF (cag.gov.in copy). Scope: Phases 1 and 2, excluding 2A and 2B; audit to Mar 2021, financial figures to Mar 2023 (S1 preface).

Cost and delay:
- Phase 1: Rs 6,258 cr initial DPR to Rs 14,133.17 cr final, +Rs 7,875.17 cr (126%); delayed "more than three years" (CAG's words; June 2012 schedule vs June 2017 completion, which is 5 years [derived]) (S1 para 3.2.1).
- Phase 2: GoI approved Rs 26,405.14 cr (Feb 2014) with land at Rs 2,003.18 cr; land revised to Rs 6,293.16 cr, project to Rs 30,695.12 cr (Sep 2017). Schedule Dec 2019; expected Dec 2026 at the time of audit (S1 para 1.2.2, 3.2.2).
- Land cost increase Rs 6,603.39 cr (Phase 1: 835.81; Phase 2: 5,767.58) by Mar 2023. Excess land compensation Rs 294.72 cr; extra interest Rs 186.86 cr at 12% for late final notification; Rs 31.35 cr excess on Phase 2 frontage rules (S2).
- Taxes in contract estimates: Rs 1,098.28 cr, raising project cost by Rs 1,222.40 cr (S2).
- Land handover delays in 13 contracts: 12 to 1,305 days beyond the allowed 90 (S2).
- 538 project contracts worth Rs 30,982.35 cr and 2,279 O&M work orders worth Rs 476.83 cr were awarded to Mar 2021 (S1 ch. 2).

Viability:
- Phase 1 projected FIRR 3.16%; JICA ex-post evaluation (Jul 2020) found **-4.81%** (S1 para 3.2.1).
- Phase 2 FIRR was negative without extra property development (four extensions -3.10%; Reach 5 and Reach 6 negative cash flows of Rs 7,106 cr and Rs 8,053 cr). With property development: +2.23%, +0.83%, -0.20% (S1 Table 3.2).
- Projected EIRR: Phase 1 22.30% to 30.85%; Phase 2 13.20% to 18.10%. CAG puts lost socio-economic savings from delay and low ridership at Rs 62,191.71 cr (Phase 1, to Mar 2023) and Rs 18,756.68 cr (Phase 2) (S1 Table 3.3).
- Ridership: projected 19.49 lakh a day (Phase 1); best actual 5.89 lakh (Aug 2022). Phase 1 PHPDT in 2021: 6,429 to 8,852 vs 15,000 heavy-metro threshold (S1, S2).

Revenue and financing:
- Fare revenue 22.72% of DPR projection (2016-17 to 2022-23); non-fare 2.81% of projected fare revenue vs 10% assumed (S1 Tables 6.4, 7.2).
- BMRCL "completely dependent on GoK to service the debt" as of Mar 2023 because of cash losses 2013-14 to 2021-22 (S2).
- BMRCL repaid loans out of Phase 2 funds while waiting for GoK cash-loss reimbursement (S1 para 6.2).
- Loan drawn on GST for EIB/AIIB-funded Reach 6, against loan terms: Rs 75.59 cr (S1 para 6.5).
- GoK/BDA share of Rs 426.47 cr for the Jayadeva double-level flyover not received by Mar 2023 (S1 para 6.7).
- Running 6-car instead of 3-car trains cost an extra Rs 28.52 cr in energy (2019-23) (S1 para 7.8).
- No O&M cost norms and no station-wise profit accounts (S1 para 7.1).

---

## 6. Comparators (table e)

### Indian metros, sanctioned or revised cost per km

| System | km (UG share) | Cost Rs cr | Year | Rs cr per km [derived] | Source |
|---|---|---|---|---|---|
| Delhi Metro Phase IV, 3 priority corridors | 61.679 (22.359 UG = 36%) | 24,948.65 | sanction Mar 2019 | 404 | S35 **[weak]** |
| Chennai Metro Phase II | 118.9 (about 42.8 UG = 36% per Transit Costs Project) | 63,246 (Centre 7,425; TN 22,228; loans 33,593 per IANS **[weak]**) | sanction Oct 2024 | 532 | S33; UG share and split from search summaries **[weak]** |
| Mumbai Metro Line 3 (Aqua) | 33.5 (100% UG), 27 stations | 23,136 to 37,276 (+61% [derived]); JICA loan 21,280 (57.09%) | revised sanction 29 Feb 2024; fully open Oct 2025 | 1,113 | S34 **[weak]** |
| Bengaluru Phase 2 | 75.06 (about 18% UG) | 40,425 | state revision May 2025 | 539 | S9 |
| Bengaluru Pink UG section | 13.76 (100% UG) | 13,876 | revision Oct 2026 | 1,008 | S26 **[weak]** |
| Bengaluru Phase 3 | 44.65 (0% UG) | 15,611 | sanction Aug 2024 | 350 | S7 |
| DPR-based ranges, India (ORF) | | | Jan 2023 | Elevated Rs 225 to 300; UG Rs 550 to 575 | S36 |
| Transit Costs Project (PPP US$ per km) | Mumbai L3 about 449 m; Ahmedabad Ph 1 (16% tunnel) about 149 m; Noida/Delhi-region line (35% tunnel) about 239 m | | | | S41 **[weak]** |
| Hyderabad Phase 2 | Reported Rs 24,269 cr; length reported as 76.4 km or about 63 km (conflict) | | 2024-25 | not computed | Construction World via search **[weak]**; not verified |

Reading: older DPR ranges (ORF) are well below today's built costs. Bengaluru elevated has moved from about Rs 250 to 350 cr per km at sanction (2021 to 2024) to about Rs 400 to 460 as built (2025 to 2026). Underground built cost is now about Rs 1,000 to 1,100 cr per km in Bengaluru and Mumbai [derived from the table].

### Global reference class for overruns

| Measure | Rail value | Source |
|---|---|---|
| Mean cost overrun, constant prices, from build decision | 44.7% (n = 58, SD 38.4); 9 in 10 projects overrun | S39 (as quoted in S40 table and abstract) |
| Mean rail passenger forecast error | -51.4%; 84% of rail projects wrong by more than 20% | S39 / S38 text |
| Required uplift (2004 UK DfT guidance, rail) | P50: 40%; P80: 57%; P90: 68% | S38 |
| 2020 DfT update, rail cost overrun, n = 355, 1964-2011 | Full Business Case: mean 30%, RCF50 19%, **RCF80 60%**. Outline BC: mean 33%, RCF50 19%, RCF80 77%. Strategic Outline BC: mean 56%, RCF50 19%, **RCF80 121%** | S37 Table 5 |
| 2020 DfT update, rail schedule overrun, n = 133 | FBC: mean 28%, RCF50 20%, RCF80 61%. OBC: 33% / 20% / 78%. SOBC: 31% / 20% / 73% | S37 Table 6 |
| 2020 DfT update, rail benefit (ridership) shortfall, n = 132 | mean -25%, RCF50 -30%, RCF80 -64% | S37 Table 2 |

Bengaluru's own record against these [derived from section 1]:

| Project | Base | Nominal cost overrun | Time overrun |
|---|---|---|---|
| Phase 1 | sanction 8,158 (2010) | +73% | about 5 years on a 5.5-year plan (Jan 2007 start, June 2012 finish), so about +90% |
| Phase 1 | DPR 6,258 (2003-08) | +126% | |
| Phase 2 | sanction 26,405 (2014) | +53% (not final) | Dec 2019 plan vs 2027 likely; at least +140% on a 5-year plan (Dec 2014 start) |
| Pink Line | BMRCL DPR 8,730 (2011) | +99% (not final) | |
| Yellow Line | BMRCL DPR 5,744 (2011) | +25% to +32% | about 5.6 years late |
| Mumbai Line 3 | 23,136 | +61% | not checked |

---

## 7. K-RIDE suburban rail (BSRP)

| Item | Value | Date | Source |
|---|---|---|---|
| Length | 148.17 km, 4 corridors (Sampige 41.4, Mallige 25.01 to 25.57, Parijaata 35.52, Kanaka 46.24 to 46.88) | 2020 / 2024 | S31, S30 |
| Cost | Rs 18,621 cr estimate, cut to **Rs 15,767 cr** by leasing coaches through PPP; revised to **Rs 16,876 cr** (+7.0% [derived]) | Oct 2020; state cabinet 2 Jan 2026 | S31, S32 |
| Cost per km | Rs 106 (15,767) to Rs 114 (16,876) [derived] | | |
| Funding | Centre Rs 2,479 cr (20%), state Rs 2,479 cr (20%), loans Rs 7,438 cr (60%, about €800 m): KfW €500 m (MoU Dec 2023), EIB €300 m (MoU 14 Jun 2024). Loan guarantee shared by state and Ministry of Railways | 2020 to 2024 | S30, S31 |
| Gap | 2,479 + 2,479 + 7,438 = 12,396 cr, which is 78.6% of 15,767 [derived]. The rest is probably the leased rolling stock (306 coaches) and other items [inference]; not stated | | |
| Progress | Mallige about 30%, Kanaka about 10%; L&T exited Jul 2025 claiming Rs 505 cr; 40-month deadline from Jun 2023 missed; state hopes for 2028 | Jan 2026 | S32, S30 |

---

## 8. What I could not find or open

- **BMRCL annual report PDFs.** Found and read on 2026-12-02: see research/bmrcl-annual-reports.md (official figures for costs, funding split, every loan and its interest rate, and the 2015-16 to 2025-26 accounts). Those official figures replace the press figures in this file where they differ.
- FY 2024-25 two totals: solved. Rs 1,190.99 cr is the first report with book entries; Rs 1,111.59 cr is the restated total in the 2025-26 report. Loss before tax Rs 744.21 cr (first) and Rs 691.62 cr (restated). Farebox ratio 2024-25 was 1.07 (first) or 1.13 (restated), not 1.37; 1.37 is 2025-26.
- Official funding split (equity, sub debt by government) for Phase 2A/2B and Phase 3. Only blog tables, which do not sum to the sanctioned cost.
- Interest rates on Phase 1 JICA loans, Phase 2 JICA, EIB, AIIB (only "standard rate"), ADB 2A/2B, KfW.
- Revised cost of Phase 2A/2B; final cost of the Yellow Line (press conflicts: 7,160 vs 7,610).
- Original planned opening date of Phase 2A/2B in an official source.
- Collections from any running metro cess or premium FAR scheme.
- Hyderabad metro cost per km (length conflict); Mumbai Line 3 original target date.
- Direct PIB pages and DH pages returned 403; I used web.archive.org copies, which is why most DH URLs carry "archive copy". OpenCity was not needed.

---

## 9. What this means for estimating future lines

**This whole section is a proposal for the simulator, not a sourced fact.**

### 9.1 A likely-cost method (reference-class uplift by structure type)

1. **Base cost at 2026 prices, per km, by structure** (from section 1 and 6):
   - Elevated: Rs 400 cr per km central (range 350 to 460). Low end = Phase 3 sanction (2024), high end = Pink elevated as built (2026).
   - Underground: Rs 1,050 cr per km central (range 1,000 to 1,110). Pink UG (2026) and Mumbai L3 (2024).
   - At-grade suburban rail on railway land: Rs 110 cr per km (BSRP, 2026 revision).
   - Long-distance elevated extension with wide station spacing: Rs 350 cr per km (Tumakuru DPR Rs 346 cr per km, `future-lines.md`).
2. **Add land** separately as a share of base: 5% for lines in road medians (Phase 3A 2026: Rs 950 cr of 25,999 = 3.7% [derived]) up to 25% where stations and depots need private land (Phase 2 actual land 7,455 of 30,695 = 24% [derived]). Default 10%.
3. **Escalate to the mid-point of construction** at 5% a year nominal (the rate built into the 2014 GoI Phase 2 sanction, S1 para 1.2.2).
4. **Apply a reference-class uplift**, chosen by how mature the estimate is:

| Estimate stage in the game | P50 uplift | P80 uplift | Basis |
|---|---|---|---|
| Union-sanctioned DPR (like Phase 3) | +40% | +75% | Flyvbjerg 2006 P50 40% (constant prices) and DfT FBC RCF80 60%, raised for Bengaluru's nominal record (+53% to +73% vs sanction) |
| State-approved DPR, not sanctioned (like Phase 3A) | +50% | +100% | DfT OBC RCF80 77%, plus Bengaluru Pink +99% vs DPR |
| Feasibility or player-drawn line (like Phase 4 corridors) | +60% | +120% | DfT SOBC RCF80 121%; Bengaluru Phase 1 +126% vs first DPR |

   Because Bengaluru's overruns are nominal and include general inflation, using step 3 **and** these uplifts double-counts some inflation. A cleaner version would use the DfT constant-price uplifts (P50 +19% to +40%, P80 +60% to +121%) on top of step 3. Pick one and say which in the UI.

5. **Delay**: plan 5 to 5.5 years of construction (BMRCL's own figure for Phase 3, S12). Apply P50 +40% and P80 +100% on duration. Bengaluru's record (Phase 1 about +90%, Phase 2 at least +140%, Yellow about 5.6 years late) sits above the DfT rail RCF80 of +61%, so the Bengaluru-weighted P80 is set higher.

### 9.2 Financing cost

- Default funding pattern for a new phase (from Phases 2 and 3): about 40% senior foreign debt, about 30% government equity (GoI and GoK equal), about 30% state subordinate debt for land and taxes. The state also carries cash losses and debt service if fare income falls short.
- Foreign loan terms to use: 30 years including 10-year grace, yen rate TORF + 0.80% (JICA Phase 3, S8). Alternative multilateral: 15 to 20 years with 4 to 5 years grace (AIIB, EIB, S25).
- Exchange-rate risk is real and large: Rs 1,444 cr of exchange-rate charge in 2025-26 alone (S13). DH's source says the effective rupee cost of foreign loans was above domestic borrowing that year. Model foreign debt as coupon + an expected rupee depreciation term, and allow a bad-year shock. Domestic reference rates: 8.79% bonds and 10.20% to 10.25% bank loans in 2013 (S1).
- Interest during construction is capitalised until a line opens, then moves to profit and loss (S13). The simulator should switch interest to the operating account on the opening date.

### 9.3 Fare and non-fare income vs running cost

- Opex per trip about Rs 24 to 27 (FY 2024-25 to 2025-26) and fare revenue per trip about Rs 27 to 36 [derived, section 3]. So fares now cover running costs (farebox ratio about 1.1 to 1.4) but not depreciation or finance costs.
- Non-fare: use 7% to 8% of fare revenue (FY 2024-26 actual), not the 10% DPRs assume. Property development income should default to zero unless land is actually acquired (CAG).
- Fares: Rs 10 to Rs 90 in 10 slabs, station-count distance; allow up to +5% a year (FFC), with a political-risk switch because the Feb 2026 step was held back.
- Demand: DPR ridership has run at about 30% of forecast in early years (CAG; `model-parameters.md`), and the DfT rail benefit shortfall RCF50 is -30%. Any "likely revenue" for a future line should apply the same realism factor before comparing with cost.
