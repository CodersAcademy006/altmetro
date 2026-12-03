"""Build the data file of the Bengaluru city pack: cities/bengaluru/data.json.
Inputs (all in research/): osm_lines.json (OpenStreetMap), ridership_agg.json (BMRCL RTI data via Vonter, ODbL),
popgrid.json (Census 2011 wards + HRSL). Road-following shapes come from the public OSRM server (cached).
Run from scripts/:  python3 build_data.py
"""
import json, os, math
import geo
from geo import hav, plen, osrm, along, project, simplify, revname

B = geo.B
OUT = os.path.join(B, '..', 'cities', 'bengaluru', 'data.json')
osm = json.load(open(f'{B}/osm_lines.json'))
rid = json.load(open(f'{B}/ridership_agg.json'))
pop = json.load(open(f'{B}/popgrid.json'))

RENAME = {'Bilekahalli IIM-B': 'IIM Bangalore (Bilekahalli)', 'N S Palya': 'JP Nagar 4th Phase', 'Suddaguntepalya': 'Tavarekere (S.G. Palya)',
          'Krishnarajapuram': 'Krishnarajapura', 'Rashtriya Military School': 'National Military School', 'InMobi Ibbaluru': 'Ibbaluru',
          'Prestige Bellandur': 'Bellandur', 'Embassy Tech Village Kadubeesanahalli': 'Devarabeesanahalli (Embassy TechVillage)', 'Kodibisanahalli': 'Kadubeesanahalli (Kodibeesanahalli)',   # BMRCL names, 2026
          'Bagmane DRDO Sports Complex': 'DRDO Sports Complex', 'Mysuru Road': 'Mysore Road', 'JP Nagar': 'Jaya Prakash Nagar',
          'Hosahalli': 'Sri Balagangadharanatha Swamiji Station, Hosahalli', 'Ibbalur': 'Ibbaluru', 'Agara': 'Agara Lake',
          'Mahatma Gandhi Road': 'Mahatma Gandhi Road', 'KR Circle': 'KR Circle (Central College)', 'Peenya': 'Peenya'}

def follow(pa, pb, mode, ratio=1.35):
    """shape between two stations: 'road' tries OSRM, else straight"""
    if mode == 'road':
        r = osrm([pa, pb]); d = hav(pa, pb)
        if r and plen(r) < d*ratio+150: return [pa]+r+[pb]
    return [pa, pb]

def despike(path):
    """Cut out-and-back spikes: the route leaves a road, runs to a point (often a station placed off the main road) and comes
    back the same way. A piece counts as a spike when it starts and ends within 30 m, is 150 m or longer, reaches out 80 m or more,
    and is not much longer than twice its reach (a real loop is about three times). Returns the path and the cut points."""
    cut = []
    while True:
        acc = [0]
        for a, b in zip(path, path[1:]): acc.append(acc[-1]+hav(a, b))
        hit = None
        for i in range(len(path)):
            for j in range(len(path)-1, i+1, -1):
                L = acc[j]-acc[i]
                if L < 150: break
                if L > 0.3*acc[-1] or hav(path[i], path[j]) > 30: continue
                reach = max(hav(path[i], path[k]) for k in range(i, j+1))
                if reach >= 80 and L < 2.6*reach: hit = (i, j); break
            if hit: break
        if not hit: return path, cut
        i, j = hit; cut.append((round(acc[j]-acc[i]), path[i+1:j])); path = path[:i+1]+path[j:]

def finish(stations, segs, clean=False):
    """segs: list of point lists between consecutive stations -> simplified path + station distance (km).
    clean: cut out-and-back spikes (lines not open yet), and put a station that the cut leaves off the line onto it (marked approx)"""
    path = []
    for s in segs: path += s if not path else s[1:]
    path = simplify(path, 8)
    if clean:
        path, cut = despike(path)
        for m, _ in cut: print(f'    cut a {m} m out-and-back spike')
        gone = [q for _, pts in cut for q in pts]
        for s in stations:   # only a station that stood on a cut spike moves
            d, off = project(path, (s['lat'], s['lng']))
            if off > 60 and any(hav(q, (s['lat'], s['lng'])) < 60 for q in gone):
                p = along(path, d); print(f'    moved {s["name"]} {off:.0f} m onto the line'); s['lat'], s['lng'], s['approx'] = round(p[0], 5), round(p[1], 5), True
    acc = [0]
    for a, b in zip(path, path[1:]): acc.append(acc[-1]+hav(a, b))
    last = 0
    for s in stations:
        best, bi = 1e18, last
        for i in range(last, len(path)):
            d = hav(path[i], (s['lat'], s['lng']))
            if d < best: best, bi = d, i
        s['d'] = round(acc[bi]/1000, 3); last = bi
    return [[round(p[0], 5), round(p[1], 5)] for p in path], round(acc[-1]/1000, 2)

def from_osm(lid, a=None, b=None, road_from=None, road_to=None, ug=()):
    L = osm[lid]; sts = L['stations'][a:b]; pts = L['path']
    out = []; segs = []
    for i, s in enumerate(sts):
        out.append({'name': RENAME.get(s['name'], s['name']), 'lat': round(s['lat'], 5), 'lng': round(s['lng'], 5)})
    for i in range(len(sts)-1):
        s0, s1 = sts[i], sts[i+1]
        seg = [tuple(p) for p in pts[s0['segStart']:s1['segStart']]] if 'segStart' in s1 else [tuple(p) for p in pts[s0['segStart']:]]
        pa, pb = (s0['lat'], s0['lng']), (s1['lat'], s1['lng'])
        if len(seg) <= 2:  # OSM had no track here
            under = s0['name'] in ug and s1['name'] in ug
            seg = follow(pa, pb, 'straight' if under else 'road')
        segs.append(seg)
    return out, segs

def spec(anchors, n=None, names=None, mode='road', auto_prefix='', pins=None):
    """anchors [(name|None, lat, lng)...]. Route through anchors; then place stations.
    names: full ordered list -> spread evenly along the route (positions indicative).
    n: total station count -> named anchors kept, the rest spread in the gaps and named from the map."""
    pts = [(a[1], a[2]) for a in anchors]
    if mode == 'road':
        route = []
        for a, b in zip(anchors, anchors[1:]):   # a step to or from a point of a road's centre line (along_road: no name) is straight
            p, q = (a[1], a[2]), (b[1], b[2]); seg = follow(p, q, 'road', 1.5) if a[0] and b[0] else [p, q]; route += seg if not route else seg[1:]
    else:
        route = pts
    total = plen(route)
    sts = []
    if names:
        for i, nm in enumerate(names):
            p = along(route, total*i/(len(names)-1)); sts.append({'name': nm, 'lat': p[0], 'lng': p[1], 'approx': True})
        for st_ in sts:   # pins: stations whose real place is known go there (on the route), the rest stay evenly spread
            if pins and st_['name'] in pins:
                p = along(route, project(route, pins[st_['name']])[0]); st_['lat'], st_['lng'] = p[0], p[1]; st_.pop('approx', None)
    else:
        named = [(a[0], project(route, (a[1], a[2]))[0]) for a in anchors if a[0]]
        named[0] = (named[0][0], 0); named[-1] = (named[-1][0], total)
        extra = max(0, (n or len(named))-len(named)); gaps = [b[1]-a[1] for a, b in zip(named, named[1:])]
        alloc = [0]*len(gaps)
        for _ in range(extra):  # give each extra station to the gap with the longest spacing
            i = max(range(len(gaps)), key=lambda k: gaps[k]/(alloc[k]+1)); alloc[i] += 1
        used = set()
        for gi, (a, b) in enumerate(zip(named, named[1:])):
            p = along(route, a[1]); sts.append({'name': a[0], 'lat': p[0], 'lng': p[1]})
            for k in range(alloc[gi]):
                d = a[1]+(b[1]-a[1])*(k+1)/(alloc[gi]+1); p = along(route, d)
                nm = revname(p[0], p[1]) or f'{auto_prefix} stop'
                if nm in used or any(nm == x[0] for x in named): nm = f'{nm} {len(sts)}'
                used.add(nm); sts.append({'name': nm, 'lat': p[0], 'lng': p[1], 'approx': True})
        p = along(route, total); sts.append({'name': named[-1][0], 'lat': p[0], 'lng': p[1]})
    for s in sts: s['lat'] = round(s['lat'], 5); s['lng'] = round(s['lng'], 5)
    extra = {a[0]: a[3] for a in anchors if a[0] and len(a) > 3 and isinstance(a[3], dict)}   # facts of a named stop, for example xferMin (extra minutes to change lines there)
    for s in sts: s.update(extra.get(s['name'], {}))
    # cut the route into station-to-station segments
    ds = [project(route, (s['lat'], s['lng']))[0] for s in sts]
    acc = [0]
    for a, b in zip(route, route[1:]): acc.append(acc[-1]+hav(a, b))
    segs = []
    for i in range(len(sts)-1):
        seg = [(sts[i]['lat'], sts[i]['lng'])]+[p for p, d in zip(route, acc) if ds[i] < d < ds[i+1]]+[(sts[i+1]['lat'], sts[i+1]['lng'])]
        segs.append(seg)
    return sts, segs

def along_road(start, line_file, stops):
    """anchors for a line drawn along one road: a start station, then the road's centre line (research/<line_file>, made by
    scripts/road_line.py) with the named stops put on it in order. From the start to the road's first point the line is straight
    (no road is named for it; a line underground can pass under buildings)."""
    pts = json.load(open(os.path.join(B, line_file)))['points']
    stops = sorted(stops, key=lambda s: project(pts, (s[1], s[2]))[0])
    out, k = [start], 0
    for p in pts:
        d = project(pts, tuple(p))[0]
        while k < len(stops) and project(pts, (stops[k][1], stops[k][2]))[0] <= d: out.append(stops[k]); k += 1
        out.append((None, p[0], p[1]))
    out += stops[k:]
    last = max(i for i, a in enumerate(out) if a[0])   # the line ends at its last stop, not at the end of the road's data
    return out[:last + 1]

LINES = []
def add(id, name, color, cat, stations_segs, **kw):
    sts, segs = stations_segs
    print(f'{id}:'); path, km = finish(sts, segs, clean=cat != 'open')   # open lines keep their OpenStreetMap shape (the fit uses it)
    L = dict(id=id, name=name, color=color, cat=cat, kmShape=km, stations=sts, path=path); L.update(kw)
    # who stands behind the line: 'official' = sanctioned or under construction; 'gov' = studied or proposed by a government body or a politician in office;
    # 'citizen' = asked for by citizens and experts, not in a government plan now. Used when plans from players are compared with the official plan.
    L.setdefault('origin', {'open': 'open', 'uc': 'official', 'approved': 'official', 'sub': 'official', 'outward': 'gov', 'citizen': 'citizen', 'subx': 'gov', 'old': 'gov'}[cat])
    # how far the cost estimate has got (city.json costRisk.stages): it sets the "likely cost". building = under construction;
    # sanctioned = approved by the Union government; dpr = detailed project report done, not sanctioned; study = feasibility study or less
    if cat != 'open': L.setdefault('costStage', {'uc': 'building', 'approved': 'sanctioned', 'sub': 'sanctioned'}.get(cat, 'study'))
    LINES.append(L); print(f'{id:12} {len(sts):3} stations  shape {km:6.1f} km  official {kw.get("km")}')

S = 'https://'
# dated news (newest first) shown on the agent pages of a line or a road work: d = date, t = what happened, src = the report
DH_VARTHUR = S+'www.deccanherald.com/india/karnataka/bengaluru/connectivity-boost-two-new-namma-metro-lines-may-meet-at-t-junction-in-varthur-4239833'
DH_ALIGN = S+'www.deccanherald.com/india/karnataka/bengaluru/krishna-byre-gowda-orders-bmrcl-and-krdcl-to-align-elevated-road-with-future-metro-corridor-4166150'
HANS_DD = S+'www.thehansindia.com/news/cities/bengaluru/bengaluru-double-decker-metro-plan-shelved-1136602'
NEWS_VARTHUR = [
    dict(d='Dec 2026', t='The Dommasandra to Kattamanallur Gate line and the Vellara Junction to Varthur Kodi line may meet at a T-junction in Varthur. A KRDCL flyover is planned on the same road. Two options are discussed: move the metro around the flyover (the land would cost a lot), or build one double-decker for the metro and the road. With the double-decker, BMRCL builds the road deck and KRDCL drops its flyover. No decision yet.', src=DH_VARTHUR),
    dict(d='Oct 2026 (about)', t='Minister Krishna Byre Gowda told BMRCL and KRDCL to align the Varthur elevated road with the future metro corridor.', src=DH_ALIGN)]
# the terms of the 2 Dec 2026 tenders (The Hindu read them, 3 Dec 2026): the same for the four corridors, with a line on each pair
TENDER_TERMS = ('The tender asks consultants to compare elevated, underground and at-grade lines, to check a flyover-cum-metro (double-decker) where traffic needs it, '
    'and to test PPP, BOT, DBFOT and developer finance over 30 years. Help from the Centre (Metro Rail Policy 2017) can be a 10% grant or up to 20% as equity and loans. ')
NEWS_DPR = [dict(d='3 Dec 2026', t=TENDER_TERMS + 'Stations proposed for now: 17 on Dommasandra to Kattamanallur Gate, 12 on Vellara Junction to Varthur Kodi. The project reports are due 6 months after the award.', src='https://www.thehindu.com/news/cities/bangalore/bmrcl-to-explore-double-decker-option-for-bengaluru-metro-ppp-funding-for-four-proposed-corridors-spanning-88-km/article71772139.ece')]
NEWS_FSR = [dict(d='3 Dec 2026', t=TENDER_TERMS + 'The route and stations of the two airport lines are not chosen yet. The feasibility studies are due 4 months after the award.', src='https://www.thehindu.com/news/cities/bangalore/bmrcl-to-explore-double-decker-option-for-bengaluru-metro-ppp-funding-for-four-proposed-corridors-spanning-88-km/article71772139.ece')]
NEWS_PHASE3_DD = [dict(d='28 Oct 2026', t='BMRCL dropped the Phase 3 double-decker (a road deck above the metro, about Rs 9,700 crore). The Union housing ministry did not approve it. Smaller works replace it: flyovers at the Sarakki signal (1.36 km), Kamakya to Hosakerehalli (1.56 km), Sumanahalli (about 600 m) and Kadabagere to Herohalli (4 km), and a tunnel road of about 2 km at Goraguntepalya.', src=HANS_DD)]
# ------------------------------------------------------------------ open today
add('purple', 'Purple Line', '#b04ad8', 'open', from_osm('purple'), km=43.49, headway=6, counted=True, opened='2011 to 2023', status='Open',
    route='Whitefield (Kadugodi) to Challaghatta', note='East-west spine. 37 stations.', sources=[S+'en.wikipedia.org/wiki/Purple_Line_(Namma_Metro)'])
add('green', 'Green Line', '#2fa84f', 'open', from_osm('green'), km=33.46, headway=6.5, counted=True, opened='2014 to 2024', status='Open',
    route='Madavara to Silk Institute', note='North-south spine. 32 stations.', sources=[S+'en.wikipedia.org/wiki/Green_Line_(Namma_Metro)'])
add('yellow', 'Yellow Line', '#f2c029', 'open', from_osm('yellow'), km=19.15, headway=11, counted=True, opened='11 Aug 2025', status='Open',
    route='RV Road to Delta Electronics Bommasandra', note='Electronic City line. 16 stations. Opened with only 3 trains.', sources=[S+'en.wikipedia.org/wiki/Yellow_Line_(Namma_Metro)'])
add('pink', 'Pink Line (elevated part)', '#ff5fb0', 'open', from_osm('pink', 0, 6), km=7.5, headway=9, opened='14 Nov 2026', status='Open',
    route='Kalena Agrahara to Tavarekere', note='6 elevated stations on Bannerghatta Road. Opened after the ridership data was collected, so its numbers here come from the model.',
    sources=[S+'www.outlookindia.com/national/pm-modi-inaugurates-metro-s-pink-line-in-bengaluru-travels-along-with-cm-shivakumar'])

# ------------------------------------------------------------------ under construction
PINK_UG = ('Suddaguntepalya', 'Dairy Circle', 'Lakkasandra', 'Langford Town', 'Rashtriya Military School', 'Mahatma Gandhi Road', 'Shivajinagar', 'Cantonment', 'Pottery Town', 'Tannery Road', 'Venkateshapura', 'Kadugundanahalli', 'Nagawara')
add('pinkug', 'Pink Line underground', '#ff5fb0', 'uc', from_osm('pink', 5, 18, ug=PINK_UG), km=13.76, cost=13876, costEst=False, through='pink',
    status='Under construction', target='2027', route='Tavarekere to Nagawara via MG Road and Shivajinagar', build='Underground, 12 stations',
    forText='First north-south line through the centre east of Majestic. Links Shivajinagar, Cantonment railway station and MG Road.',
    againstText='Cost rose to about Rs 1,008 crore per km. Opening date slipped many times.',
    sources=[S+'en.wikipedia.org/wiki/Pink_Line_(Namma_Metro)', S+'www.constructionworld.in/policy-updates-and-economic-news/bengaluru-pink-line-underground-cost-reaches-rs.-10-bn-per-km/99167'])
add('blue2a', 'Blue Line 2A (ORR East)', '#2f7fe8', 'uc', from_osm('blue', 0, 13), km=19.75, cost=6133, costEst=False, costNote='Share of Rs 15,131 crore, the approved cost of Phase 2A and 2B together after the land cost rise (BMRCL Annual Report 2025-26).',
    status='Under construction', target='2027', route='Central Silk Board to KR Pura along Outer Ring Road', build='Elevated, 13 stations',
    forText='Runs along the tech corridor: Bellandur, Embassy TechVillage, Marathahalli. This road has the worst traffic in the city.',
    againstText='Years late. First tender collapsed.',
    sources=[S+'en.wikipedia.org/wiki/Blue_Line_(Namma_Metro)', S+'swarajyamag.com/news-brief/blue-line-metro-trial-operations-move-closer-to-mainline-testing-with-runs-from-byappanahalli-to-kr-puram'])
add('blue2b', 'Blue Line 2B (Airport)', '#2f7fe8', 'uc', from_osm('blue', 12, 29), km=38.44, cost=8998, costEst=False, through='blue2a', costNote='Share of Rs 15,131 crore, the approved cost of Phase 2A and 2B together after the land cost rise (BMRCL Annual Report 2025-26).',
    status='Under construction', target='2028', route='KR Pura to Airport via Nagawara, Hebbal and Yelahanka', build='Mostly elevated, 17 stations',
    forText='First rail link to the airport. Serves Manyata Tech Park and Hebbal.',
    againstText='A 2016 public poll preferred a shorter route via Thanisandra. Long ride to the airport from the south.',
    sources=[S+'en.wikipedia.org/wiki/Blue_Line_(Namma_Metro)'])

# ------------------------------------------------------------------ approved
add('orange', 'Orange Line (ORR West)', '#f08a24', 'approved', from_osm('orange1'), km=32.15, cost=11240, costEst=True,
    costNote='Share of the Rs 15,611 crore Phase 3 cost, split by length.', official=463000, officialNote='DPR 2022',
    status='Approved, not started', target='2032', route='JP Nagar 4th Phase to Kempapura along the west Outer Ring Road', build='Elevated, 22 stations',
    forText='With the Blue Line it closes the first full metro ring. Crosses Purple and Green lines and the Pink Line.',
    againstText='Approved in 2024, but no civil work by late 2026. The double-decker flyover plan was shelved in Oct 2026 after IISc said it would cut the benefit by half.',
    news=NEWS_PHASE3_DD, sources=[S+'en.wikipedia.org/wiki/Orange_Line_(Namma_Metro)', S+'www.thehansindia.com/news/cities/bengaluru/bengaluru-double-decker-metro-plan-shelved-1136602'])
add('grey', 'Grey Line (Magadi Road)', '#9aa4b2', 'approved', from_osm('orange2'), km=12.5, cost=4371, costEst=True,
    costNote='Share of the Rs 15,611 crore Phase 3 cost, split by length.', official=175000, officialNote='DPR 2022',
    status='Approved, not started', target='2032', route='Hosahalli to Kadabagere along Magadi Road', build='Elevated, 9 stations',
    forText='Serves dense west Bengaluru. Meets the Purple and Orange lines.', againstText='Short line. Depends on the Orange Line for much of its value.',
    news=NEWS_PHASE3_DD, sources=[S+'en.wikipedia.org/wiki/Grey_Line_(Namma_Metro)'])
RED_UG = ('Mekhri Circle', 'Palace Guttahalli', 'Bengaluru Golf Course', 'Basaveshwara Circle', 'KR Circle', 'Town Hall', 'Shanthi Nagar', 'NIMHANS', 'Dairy Circle', 'Koramangala 2nd Block', 'Koramangala 3rd Block')
add('red', 'Red Line (Hebbal to Sarjapur)', '#e23d3d', 'approved', from_osm('red', ug=RED_UG), km=37.8, cost=26271, costEst=False, costStage='dpr', costNote='Revised project report sent to the Union government on 29 Apr 2026 (BMRCL Annual Report 2025-26).',
    official=640000, officialNote='revised DPR 2026 (reported, not confirmed)',
    status='Waiting for Union approval', target='2033', route='Hebbal to Sarjapur via the city centre and Koramangala', build='10 underground + 17 elevated stations (revised plan, 2026)',
    forText='The only new line through the city centre. Serves Koramangala and the Sarjapur Road tech belt.',
    againstText='The costliest line in Namma Metro history, about Rs 695 crore per km. The Centre sent the first DPR back over cost.',
    sources=[S+'en.wikipedia.org/wiki/Red_Line_(Namma_Metro)', S+'www.deccanherald.com/india/karnataka/bengaluru/bengaluru-metro-phase-3a-station-alignment-and-cost-tweaks-push-deadline-back-by-two-years-4074038'])

# ------------------------------------------------------------------ outward extensions
def last(lid):
    s = next(L for L in LINES if L['id'] == lid)['stations'][-1]; return (s['name'], s['lat'], s['lng'])
def first(lid):
    s = next(L for L in LINES if L['id'] == lid)['stations'][0]; return (s['name'], s['lat'], s['lng'])
def st(lid, name):
    s = next(x for x in next(L for L in LINES if L['id'] == lid)['stations'] if x['name'].startswith(name)); return (s['name'], s['lat'], s['lng'])
EST = 'Cost not published. Estimate at Rs 350 crore per km, the approved Phase 3 rate for elevated track.'
CRIT = S+'www.deccanherald.com/india/karnataka/bengaluru/do-outlying-towns-really-need-metro-connectivity-2777137'
PH4 = S+'www.oneindia.com/bengaluru/bengaluru-metro-phase-4-215-km-network-plan-areas-to-get-connectivity-inner-ring-metro-left-out-8243403.html'

add('tumakuru', 'Tumakuru extension', '#2fa84f', 'outward', spec([first('green'), ('Makali', 13.073, 77.447), ('Dasanapura', 13.085, 77.425), ('Nelamangala', 13.098, 77.3946),
    ('T. Begur', 13.1462, 77.3346), ('Dobbaspet', 13.2274, 77.2425), ('Hirehalli', 13.2807, 77.1888), ('Kyathasandra', 13.3139, 77.1453), ('Tumakuru Bus Stand', 13.3427, 77.1012), ('Shira Gate', 13.356, 77.095)], n=27, auto_prefix='NH48'),
    km=59.6, cost=20649, costEst=False, costStage='dpr', through='green', status='DPR sent to state (May 2026)', target='Not set', route='Madavara to Tumakuru along NH48', build='Elevated, 27 stations',
    proposedBy='Home Minister G Parameshwara', stationsNote='Station list not published. Positions are indicative.',
    forText='Tumakuru district minister says thousands commute daily and a 70,000-acre industrial hub is coming.',
    againstText='At metro speed, 60 km takes about 2 hours, the same as a bus. MP Tejasvi Surya and transport experts say suburban rail is the right tool. MP PC Mohan warns of land speculation.',
    sources=[S+'www.thenewsminute.com/karnataka/karnataka-govt-receives-dpr-for-madavara-tumakuru-metro-project', S+'www.deccanherald.com/india/karnataka/bengaluru/despite-feasibility-debate-bmrcl-to-prepare-dpr-for-bengaluru-tumakuru-metro-3800301'])
# The first part of the Tumakuru line only, as an idea to test: the metro where most of its riders are, and suburban rail
# (sub_tumakuru) for the long run. The same stops as the Tumakuru line on this stretch; cost at the Tumakuru DPR rate per km.
TEJ_EARLY = S+'www.deccanherald.com/india/karnataka/bengaluru/is-it-the-right-option-building-metro-from-bengaluru-to-tumakuru-is-urban-planning-nightmare-tejasvi-surya-3800648'
NELA_COST = 'Cost is my estimate: Rs 346 crore per km, the rate of the Tumakuru project report (Rs 20,649 crore for 59.6 km). No official estimate exists.'
add('nelamangala', 'Nelamangala extension (first part of the Tumakuru line)', '#2fa84f', 'outward', spec([first('green'), ('Makali', 13.073, 77.447), ('Dasanapura', 13.085, 77.425), ('Nelamangala', 13.098, 77.3946)], n=6, auto_prefix='NH48'),
    km=10.6, cost=3670, costEst=True, costNote=NELA_COST, through='green', origin='citizen', status='Idea to test. Not in any plan', target='Not set',
    route='Madavara to Nelamangala along NH48', build='Elevated, about 6 stations', stationsNote='The stops of the Tumakuru line on this stretch. Positions are indicative.',
    forText='Most riders of the Tumakuru metro would board between Madavara and Nelamangala (model). Suburban rail is faster and cheaper for the long run to Tumakuru.',
    againstText='Not studied by BMRCL. Pick it or the Tumakuru extension: both run on the same stretch.',
    sources=[S+'www.thenewsminute.com/karnataka/karnataka-govt-receives-dpr-for-madavara-tumakuru-metro-project', TEJ_EARLY])
add('bidadi', 'Bidadi extension', '#b04ad8', 'outward', spec([last('purple'), ('Bidadi', 12.7989, 77.387)], n=13, auto_prefix='Mysuru Rd'),
    km=15.6, cost=5460, costEst=True, costNote=EST, through='purple', status='Feasibility study done', target='Not set', route='Challaghatta to Bidadi along Mysuru Road', build='Elevated, 13 stations',
    proposedBy='D K Shivakumar (2023)', stationsNote='Station list not published. Positions are indicative.',
    forText='Bidadi has a large industrial area and a planned township.', againstText='Former DULT adviser Satya Arikutharam: no demand study, "the political economy of real estate is behind this". Suburban rail already runs this way.',
    sources=[CRIT, PH4])
add('harohalli', 'Harohalli extension', '#2fa84f', 'outward', spec([last('green'), ('Kaggalipura', 12.795, 77.507), ('Harohalli', 12.682, 77.473)], n=18, auto_prefix='Kanakapura Rd'),
    km=24, cost=8400, costEst=True, costNote=EST, through='green', status='Feasibility study done', target='Not set', route='Silk Institute to Harohalli along Kanakapura Road', build='Elevated, 18 stations',
    proposedBy='BMRCL study (2024)', stationsNote='Station list not published. Positions are indicative.',
    forText='Harohalli industrial area. Homes are spreading along Kanakapura Road.', againstText='Villages are scattered and far apart. The state itself asked for a faster RRTS train on the same route.',
    sources=[PH4, CRIT])
add('attibele', 'Attibele extension', '#f2c029', 'outward', spec([last('yellow'), ('Attibele', 12.7751, 77.7709), ('Attibele Terminal', 12.7705, 77.778)],
    names=['Delta Electronics Bommasandra', 'Narayana Health City', 'Chandapura Circle', 'Old Chandapura', 'Thirumagondanahalli', 'Balagaranahalli', 'Attibele Industrial Area', 'Yadavanahalli', 'Attibele', 'Attibele Terminal']),
    km=10.5, cost=3675, costEst=True, costNote=EST, through='yellow', status='DPR work approved (Aug 2026)', target='Not set', route='Bommasandra to Attibele along Hosur Road', build='Elevated, 9 stations',
    proposedBy='BMRCL', stationsNote='Station names are published. Positions are indicative.',
    forText='Hosur Road has the highest traffic of any road entering the city. Dense industrial belt.', againstText='Low-density stretch. Adds length to a line that still runs few trains.',
    sources=[S+'www.oneindia.com/bengaluru/bengaluru-metro-yellow-line-to-attibele-dpr-preparation-gets-nod-9-stations-proposed-along-hosur-r-8174959.html'])
add('hosur', 'Hosur link (Tamil Nadu)', '#c9a51a', 'outward', spec([('Attibele Terminal', 12.7705, 77.778), ('Zuzuvadi', 12.757, 77.795), ('Hosur Bus Stand', 12.7351, 77.8274)], n=7, auto_prefix='Hosur Rd'),
    km=11, cost=3850, costEst=True, costNote=EST+' Length is the reported Tamil Nadu part, about 11 km.', requires='attibele', status='Study by Chennai Metro. BMRCL says a through line is not feasible', target='Not set',
    route='Attibele to Hosur town', build='Elevated, about 7 stations', proposedBy='Government of Tamil Nadu',
    stationsNote='Station list not published. Positions are indicative.',
    forText='Hosur is a big factory town. Many workers cross the border each day.', againstText='Tamil Nadu plans a different power system and 3-coach trains, so riders must change trains at Attibele. Karnataka critics say it helps Hosur more than Bengaluru.',
    sources=[S+'www.deccanherald.com/india/karnataka/bengaluru/bengaluru-hosur-metro-plan-hits-roadblock-bmrcl-says-direct-link-technically-not-feasible-3770551'])
add('hoskote', 'Hoskote extension', '#b04ad8', 'outward', spec([st('purple', 'Krishnarajapura'), ('Budigere Cross', 13.0462, 77.7504), ('Government Hospital Hoskote', 13.073, 77.7921)],
    names=['Krishnarajapura', 'ITI Bhavan', 'TC Palya Gate', 'Battarahalli Junction', 'Medahalli Junction', 'Avalahalli', 'Budigere Cross', 'Kattamanallur Gate', 'Hoskote Toll Plaza', 'KEB Circle', 'Government Hospital Hoskote'],
    pins={'Budigere Cross': (13.0462, 77.7504), 'Kattamanallur Gate': (13.0518, 77.7641)}),   # the two places that other lines meet: at their real junctions
    km=16.3, cost=5705, costEst=True, costNote=EST, status='Feasibility study done', target='Not set', route='KR Pura to Hoskote along Old Madras Road', build='Elevated, 11 stations',
    proposedBy='Hoskote MLA Sharath Bachegowda', stationsNote='Station names are tentative. Positions are indicative.',
    forText='Old Madras Road is a heavy commuter road. Hoskote has factories and new housing.', againstText='A BMRCL official linked the demand to a real-estate spike near the new expressway. An RRTS on the same route is also proposed.',
    sources=[S+'swarajyamag.com/news-brief/bengaluru-bmrcl-studies-16-km-double-decker-metro-extension-from-kr-pura-to-hoskote-report', PH4])
add('devanahalli', 'Devanahalli extension', '#2f7fe8', 'outward', spec([st('blue2b', 'Doddajala'), ('Devanahalli', 13.2484, 77.7134)], n=7, auto_prefix='NH44'),
    km=13.6, cost=4760, costEst=True, costNote=EST, requires='blue2b', status='Feasibility study done', target='Not set', route='Doddajala to Devanahalli town', build='Elevated, about 7 stations',
    proposedBy='State budget 2024-25', stationsNote='Station list not published. Positions are indicative.',
    forText='Aerospace park and new townships north of the airport.', againstText='Low population today. Suburban rail to Devanahalli is already planned.', sources=[PH4])
add('tavarekere', 'Tavarekere extension', '#9aa4b2', 'outward', spec([last('grey'), ('Tavarekere (Magadi Road)', 12.965, 77.3971)], n=6, auto_prefix='Magadi Rd'),
    km=6.6, cost=2310, costEst=True, costNote=EST, requires='grey', through='grey', status='DPR stage', target='Not set', route='Kadabagere to Tavarekere village on Magadi Road', build='Elevated, 5 stations',
    proposedBy='State government', stationsNote='Station list not published. Positions are indicative.',
    forText='Extends the Grey Line to a growing edge of the city.', againstText='Deccan Herald: it "could invite criticism that the metro is expanding outward rather than focusing on core areas".',
    sources=[S+'www.deccanherald.com/india/karnataka/bengaluru/kadabagere-tavarekere-line-in-bengaluru-added-to-namma-metros-phase-3a-3980334'])
add('southarc', 'South-east arc (Kalena Agrahara to Kadugodi)', '#16b8a6', 'outward', spec([first('pink'), ('Bannerghatta', 12.812, 77.577), ('Jigani', 12.7808, 77.641), ('Anekal Road', 12.745, 77.70),
    ('Attibele', 12.7751, 77.7709), ('Sarjapur', 12.8601, 77.7861), ('Dommasandra Circle', 12.88355, 77.7521), ('Varthur Kodi', 12.9564, 77.7456), st('purple', 'Kadugodi Tree Park')], n=50, auto_prefix='Arc'),   # Dommasandra Circle: the junction on Sarjapur Road where the road to Varthur starts, next to the Red Line station (not the village south of the road)
    km=68, cost=23800, costEst=True, costNote=EST, status='Feasibility study', target='Build from 2029 at the earliest', route='Kalena Agrahara, Bannerghatta, Jigani, Attibele, Sarjapur, Varthur, Kadugodi', build='About 50 stations',
    proposedBy='BMRCL (Phase 4 list)', stationsNote='Station list not published. Positions are indicative.',
    forText='Links the industrial areas of Jigani and Attibele with Sarjapur and Whitefield without going through the centre.', againstText='The longest line ever proposed here, through thin suburbs. Planned before the city core has full coverage.',
    news=NEWS_VARTHUR[:1], sources=[S+'www.deccanherald.com/india/karnataka/bengaluru/namma-metro-bmrcl-plans-bengalurus-longest-route-72-km-50-stations-sports-complex-link-3771501'])
add('doddaballapur', 'Doddaballapur extension', '#2f7fe8', 'outward', spec([st('blue2b', 'Yelahanka'), ('Rajanukunte', 13.1691, 77.56), ('Doddaballapur', 13.293, 77.5431)], n=12, auto_prefix='SH9'),
    km=32, cost=11200, costEst=True, costNote=EST+' Length is measured along the road. No official length exists.', requires='blue2b', status='Asked for in the Assembly. No study', target='Not set', route='Yelahanka to Doddaballapur via Rajanukunte', build='About 12 stations',
    proposedBy='Doddaballapur MLA Dheeraj Muniraju (2026)', stationsNote='No station list exists. Positions are indicative.',
    note='The first part, Kogilu Cross (Yelahanka station) to Rajanukunte, 10.6 km, was in the 2018 Phase 3 list. In Oct 2026 BMRCL listed it as "awaiting priority".',
    forText='Foxconn plant and KWIN City are planned here.', againstText='No demand study. A suburban rail line to Rajanukunte is already under construction.',
    sources=[S+'www.deccanherald.com/india/karnataka/bengaluru/bengaluru-mobility-plan-being-revised-govt-to-consider-linking-doddaballapur-with-metro-line-3876031', S+'www.oneindia.com/bengaluru/bengaluru-metro-phase-4-215-km-network-plan-areas-to-get-connectivity-inner-ring-metro-left-out-8243403.html'])

# ------------------------------------------------------------------ in-city lines people ask for
UGEST = 'Cost not published at current prices. Estimate at Rs 1,008 crore per km, the revised Pink Line underground rate.'
irr = [st('green', 'Yeshwantpur'), ('IISc', 13.0165, 77.5665), ('Mekhri Circle', 13.0131, 77.5844), ('Jayachamarajendra Nagar', 13.0075, 77.594), ('Jayamahal', 12.998, 77.5995),
       ('Cantonment', 12.9918, 77.6062), ('Halasuru Lake', 12.981, 77.6185), ('Trinity', 12.973, 77.617), ('Command Hospital', 12.9639, 77.6277), ('Domlur', 12.9625, 77.6382),
       ('Embassy Golf Links', 12.9509, 77.6396), ('Sreenivagilu', 12.9415, 77.63), ("St John's Hospital", 12.9297, 77.6184), ('Tavarekere (S.G. Palya)', 12.9295, 77.6005), ('Dairy Circle', 12.9412, 77.6024),
       ('Wilson Garden', 12.9489, 77.5968), ('Lalbagh', 12.9465, 77.58), ('Basavanagudi', 12.9417, 77.5735), ('Gavipuram', 12.9479, 77.5624), ('Azad Nagar (Sirsi Circle)', 12.9605, 77.557),
       ('Sri Balagangadharanatha Swamiji Station, Hosahalli', 12.9743, 77.5456), ('Dhobi Ghat', 12.9905, 77.5465), ('Mahalakshmi', 13.008, 77.5488), st('green', 'Yeshwantpur')]
def manual(anchors):
    sts = [{'name': a[0], 'lat': round(a[1], 5), 'lng': round(a[2], 5)} for a in anchors]
    return sts, [[(a[1], a[2]), (b[1], b[2])] for a, b in zip(anchors, anchors[1:])]
add('irr', 'Inner Ring Line', '#19c3d6', 'citizen', manual(irr), km=34, cost=34270, costEst=True, costNote=UGEST+' Wikipedia quotes about Rs 10,000 crore, which looks far too low today.', loop=True,
    status='Citizen and expert demand. On hold', target='Not set', route='A loop: Yeshwanthpur, Mekhri Circle, Cantonment, Domlur, Koramangala, Lalbagh, Hosahalli, Mahalakshmi', build='Underground loop, 23 stations',
    proposedBy='IISc Sustainable Transportation Lab (Prof. Ashish Verma), 2019. In the Comprehensive Mobility Plan 2020',
    forText='Crosses every radial line, so most trips need one change at most. IISc says it would lift total metro ridership by 77% and cut vehicles 5.3%.',
    againstText='BMRCL says a fully underground line is very costly. Left out of the Phase 4 list in 2026.',
    sources=[S+'en.wikipedia.org/wiki/Inner_Ring_Line', S+'www.moneycontrol.com/news/business/bengaluru-traffic-iisc-bats-for-inner-ring-underground-metro-over-dks-tunnel-road-plan-11612841.html'])
add('oar', 'Old Airport Road line', '#8e6bd9', 'citizen', spec(along_road(st('pinkug', 'National Military School'), 'oar/road-line.json', [('Domlur', 12.96109, 77.63797), ('Murugeshpalya', 12.95928, 77.65565), ('HAL', 12.95848, 77.6663),
    ('Marathahalli', 12.95682, 77.70262, {'xferMin': 2, 'link': {'to': 'blue2a', 'kind': 'subway', 'state': 'planned', 'note': 'Not designed yet. The Blue Line station was built with no room for this line, so the two need a late link inside the paid area, as at MG Road: a walkway under the junction or a skywalk to the Blue Line concourse, with lifts and escalators at both ends. Its cost is not in the line cost.'}}), ('Kundalahalli Gate', 12.95579, 77.71481), ('Varthur Kodi', 12.9564, 77.7456)]), n=12, auto_prefix='Old Airport Rd', mode='straight'),
    # along the road (research/oar/README.md): from Vellara Junction to the west end of HAL Old Airport Road, then Old Airport Road and Varthur Road.
    # Stops on the road at the main junctions (OpenStreetMap): Domlur, Murugeshpalya (Wind Tunnel Road), HAL (Suranjan Das Road), Marathahalli (Outer Ring Road),
    # Kundalahalli Gate, and Varthur Kodi, the T-junction with the Dommasandra line (DH, Dec 2026). 12 stations: the BMRCL tender (The Hindu, 3 Dec 2026).
    # Marathahalli: an underground station just east of the Outer Ring Road junction, 188 m from the Blue Line station (elevated, nearly built, no provision
    # for this line). Changing lines takes a paid-area link and deep stairs: xferMin adds 2 minutes to the walk (research/oar/README.md).
    km=17, cost=13846, costEst=True, costNote='Cost not published for this route. Estimate: about 12 km underground at Rs 1,008 crore per km (the revised Pink Line underground rate) and about 5 km elevated at Rs 350 crore per km (the approved Phase 3 rate). The 2023 action plan gave Rs 600 crore per km for an all-underground line (MG Road to Hope Farm, 16 km, Rs 9,600 crore, at 2023 prices). The Marathahalli interchange link is not in the cost.', origin='gov',
    status='Project report tendered for Vellara Junction to Varthur Kodi, 17 km (Dec 2026)', target='Not set',
    route='Vellara Junction (Pink Line), Domlur, HAL, Marathahalli, Varthur Kodi', build='Underground from Vellara Junction to Marathahalli (about 12 km), elevated from Marathahalli to Varthur Kodi (about 5 km): our assumption, like the Pink Line. The project report will choose elevated, underground or at grade. 12 stations proposed for now', proposedBy='Karnataka planning department and FICCI (2023); BMRCL project report tender (2026)',
    stationsNote='12 stations proposed for now (BMRCL tender, Dec 2026); their names and places are not published. The line is drawn along Old Airport Road and Varthur Road (OpenStreetMap), with stops at the main junctions; positions are indicative. Vellara Junction is the Pink Line station at National Military School.',
    note='BMRCL sought bids on 2 Dec 2026 for a detailed project report on Vellara Junction to Varthur Kodi (17 km), along Old Airport Road. The 2023 idea ran from MG Road to Hope Farm. A BMRCL wall map of about 2018-19 joined this route with Hosakerehalli to Marathahalli as one line, Varthur to Hosakerehalli (26 km). The road already has grade separators (OpenStreetMap, Dec 2026): Domlur flyover, Wind Tunnel Road underpass (being built), Suranjan Das Road underpass, the Outer Ring Road underpass and the railway bridge at Marathahalli, and the Kundalahalli underpass; a KRDCL flyover is planned at Varthur Kodi. An underground line passes under them, so its stations must sit beside them, not on top. HAL airport is next to the road, where tall structures have height limits: one reason to go underground there. Marathahalli: the Blue Line station (elevated, on the Outer Ring Road) is nearly built and has no provision for this line, so an integrated station like Jayadeva is no longer possible. An underground station just east of the junction, about 190 m away, needs a link inside the paid area (a walkway under the junction or a skywalk) with lifts and escalators, as at MG Road (Pink and Purple lines). The model counts about 9 minutes to change lines here, plus the wait. The K-RIDE Kanaka line station is about 430 m away.',
    forText='Old Airport Road has no metro and cannot be widened. A direct line from the centre to Marathahalli and Varthur.', againstText='Mostly underground and costly. Left out of the 2026 priority list before the project report was tendered. The change to the Blue Line at Marathahalli needs a long link.',
    news=NEWS_DPR + NEWS_VARTHUR, sources=[S+'www.saptashwatv.com/bengaluru/bengaluru-metro-expansion-4-new-lines-88-km-airport-connectivity-36434.html', S+'www.moneycontrol.com/news/business/bengaluru-metro-plans-two-more-airport-links-seeks-bids-for-studies-on-four-88-km-corridors-14093584.html', S+'www.thenewsminute.com/article/bengaluru-could-get-4-new-metro-lines-2032-174370', 'https://www.thehindu.com/news/cities/bangalore/bmrcl-to-explore-double-decker-option-for-bengaluru-metro-ppp-funding-for-four-proposed-corridors-spanning-88-km/article71772139.ece'])
# underground from Vellara Junction to just past Marathahalli, then elevated to Varthur Kodi (our assumption, research/oar/README.md): the tunnel ends
# 600 m past Marathahalli station, before Kundalahalli Gate (km along the line's shape; build_nature.py and build-roadworks.mjs read it)
_o = LINES[-1]; assert _o['id'] == 'oar'
_o['tunnelKm'] = [[0, round(next(x['d'] for x in _o['stations'] if x['name'] == 'Marathahalli') + 0.6, 2)]]
add('hskmth', 'Hosakerehalli to Marathahalli', '#d96bb0', 'citizen', spec([('Hosakerehalli', 12.9295, 77.5445), ('Girinagar', 12.9401, 77.5445), ('Chamarajpet', 12.9578, 77.5665), ('Town Hall', 12.9642, 77.5884),
    ('Richmond Circle', 12.9635, 77.597), ('Austin Town', 12.9613, 77.6153), ('Domlur', 12.9625, 77.6382), ('HAL', 12.9585, 77.668), ('Marathahalli', 12.958, 77.7013)], n=18, auto_prefix='Central', mode='straight'),
    km=21, cost=14700, costEst=True, costNote='Cost not published. Estimate at Rs 700 crore per km for a mostly underground line.', status='Shelved in 2018. Listed as "awaiting priority" in 2026', target='Not set',
    route='Hosakerehalli, Town Hall, Domlur, HAL, Marathahalli', build='Mostly underground, about 18 stations', proposedBy='RITES study for BMRCL (2016)',
    stationsNote='Station list not published. Positions are indicative.',
    forText='An east-west line south of the Purple Line. Activist Sanjeev Dyamannavar says East Bengaluru lacks public transport without it.', againstText='The state replaced it with a pod-taxi idea in 2018. The pod taxi was never built.',
    sources=[S+'www.deccanherald.com/india/karnataka/bengaluru/karnataka-govt-excludes-marathahalli-from-namma-metro-plans-1148496.html'])
add('thanisandra', 'Pink Line to the airport (via Thanisandra)', '#f78fc6', 'outward', spec([st('pinkug', 'Nagawara'), ('Thanisandra', 13.0522, 77.6316), ('RK Hegde Nagar', 13.0697, 77.628), ('Bellahalli', 13.094, 77.640), ('Bagalur', 13.133, 77.668),
    ('Aerospace Park', 13.165, 77.69), ('KIAL Terminals', 13.1982, 77.7129)], n=14, auto_prefix='Thanisandra Rd'),
    km=25, cost=10000, costEst=False, costNote='2023 action plan figure.', requires='pinkug', through='pinkug', origin='gov', status='Feasibility study tendered (Dec 2026). Dropped in 2023, now studied again', target='Not set',
    route='Nagawara, Thanisandra, RK Hegde Nagar, Bagalur, Airport', build='About 14 stations', proposedBy='Top choice in the 2016 public poll on airport routes',
    stationsNote='Station list not published. Positions are indicative.',
    note='BMRCL sought bids on 2 Dec 2026 for a feasibility study of a 25 km Pink Line extension from Nagawara to the airport. The MD says it is not an approved project yet.',
    forText='A second way to the airport, straight from the centre on the Pink Line. Dense new housing on Thanisandra Road.', againstText='Dropped in 2023 for the Hebbal route; a petroleum pipeline was given as the reason. The new study will test whether it is viable.',
    sources=[S+'www.moneycontrol.com/news/business/bengaluru-metro-plans-two-more-airport-links-seeks-bids-for-studies-on-four-88-km-corridors-14093584.html', S+'swarajyamag.com/amp/story/insta/bengaluru-airport-metro-line-will-now-pass-through-hebbal', S+'www.thenewsminute.com/article/bengaluru-could-get-4-new-metro-lines-2032-174370', 'https://www.thehindu.com/news/cities/bangalore/bmrcl-to-explore-double-decker-option-for-bengaluru-metro-ppp-funding-for-four-proposed-corridors-spanning-88-km/article71772139.ece'],
    news=NEWS_FSR)

# ------------------------------------------------------------------ suburban rail (K-RIDE). Shapes and stations: build_suburban.py. Facts: research/suburban-rail.md
SUB = json.load(open(f'{B}/suburban_lines.json'))
def rail(lid, drop_future=True):
    v = SUB[lid]; sts = [{k: x[k] for k in ('name', 'lat', 'lng', 'approx') if k in x and (k != 'approx' or lid == 'sampige_air')} for x in v['stations'] if not (drop_future and x.get('future'))]
    return sts, [[tuple(q) for q in seg] for seg in v['segs']]
KR = S+'en.wikipedia.org/wiki/Bengaluru_Suburban_Railway'; DPR = S+'kride.in/wp-content/uploads/2021/09/Detailed-Project-Report-BSRP.pdf'
KR26 = S+'www.deccanherald.com/india/karnataka/bengaluru-suburban-rail-revival-new-k-ride-chief-lays-out-timelines-3873802'
KRNEWS = S+'kride.in/wp-content/uploads/2026/08/SAMPARKA-JULY-2026-ISSUE-VOL-11-ENGLISH-1.pdf'
KRAR = S+'kride.in/wp-content/uploads/2026/04/24th-ANNUAL-REPORT-KRIDE-ENGLISH.pdf'   # K-RIDE 24th annual report, 2024-25
OIC2 = S+'www.oneindia.com/bengaluru/bengaluru-suburban-rail-project-4-stations-on-25-km-mallige-line-see-construction-progress-8248629.html'
NKC4 = S+'newskarnataka.com/bengaluru/bengaluru-suburban-rail-corridor-4-gets-%e2%82%b9511-crore/01112026/'
# contracts awarded so far (a check on the cost; they cover building work only, not land, track, power, signals or trains).
# w = what, by = contractor, cr = crore as published (gst: 'excl' when the source says so), ended = the contractor left
def ct(w, by, cr, when, src, gst=None, ended=False): return dict(w=w, by=by, cr=cr, when=when, src=src, **({'gst': gst} if gst else {}), **({'ended': True} if ended else {}))
CONTRACTS_C2 = [ct('Building work, whole line (first contract)', 'L&T', 859.97, 'Aug 2022', KRAR, ended=True),
    ct('8 stations, Benniganahalli to Mathikere (C2A)', 'NCC', 501.25, 'Dec 2024', KRAR),
    ct('4 stations, Yeshwanthpur to Chikkabanavara (C2B)', 'ITD Cementation (Cemindia)', 525.7, 'Mar 2025', KRAR),
    ct('7.8 km viaduct, Benniganahalli to Shettyhalli, and the rail-over-road double-decker', 'Cemindia', 665.61, 'Oct 2026', OIC2, gst='excl'),
    ct('5.8 km at ground level, Yeshwanthpur to Chikkabanavara', 'PJB-CVCC JV', 106.29, 'Apr 2026', OIC2),
    ct('11.6 km at ground level, Benniganahalli to Hebbal', 'PJB Engineers', None, '2026', OIC2)]
CONTRACTS_C4 = [ct('Building work, whole line (first contract)', 'L&T', 1040.51, 'Dec 2023', KRAR, ended=True),
    ct('9 stations, Heelalige to Kaggadasapura (C4A)', 'RVNL-Rithwik JV', 554.51, 'Feb 2025', KRAR),
    ct('9 stations, Channasandra to Rajanukunte (C4B)', 'NCC', 580.75, 'Apr 2025', KRAR),
    ct('Benniganahalli to Jakkur: 6.2 km at ground level and 3.6 km viaduct', 'RNS Infrastructure-Gayatri Projects JV', 342, 'Oct 2026', NKC4),
    ct('Heelalige to Bellandur: about 12.6 km at ground level', 'RNS Infrastructure', 169, 'late 2026', NKC4)]
CONTRACTS_NOTE = 'Building work only: stations, viaduct and track bed. Track, power, signals, depots and trains are bought separately. The whole project also has a general consultant (EGIS-AECOM-LBCPL JV, Rs 196.98 crore, 2022).'
C3DEB = S+'indianexpress.com/article/cities/bangalore/bengaluru-suburban-railway-project-9692659/'
PH2 = S+'www.deccanherald.com/india/karnataka/bengaluru/146-km-phase-2-planned-for-bengaluru-suburban-railway-project-3345612'
TEJ = S+'www.deccanherald.com/india/karnataka/bengaluru/is-it-the-right-option-building-metro-from-bengaluru-to-tumakuru-is-urban-planning-nightmare-tejasvi-surya-3800648'
# Cost per corridor is not published. The K-RIDE figure of Rs 23,342 crore (2026) is split by length, with 1 km of viaduct counted as 3 km at ground level
# and 1 km on Railway-built tracks as 0.3 km (lengths from the project report). That gives Rs 94 crore per ground-level km.
SUBCOST = 'Cost per line is not published. K-RIDE\'s annual report for 2024-25 gives only the whole project: Rs 15,767 crore sanctioned in October 2020, plus trains (now Rs 4,270 crore). This is a share of the Rs 23,342 crore that K-RIDE\'s July 2026 newsletter gives for the whole project, split by length and by how much is on viaduct. The two K-RIDE totals do not match, and neither says what it covers.'
SUBNOTE = 'Suburban rail. Trains as fast as the metro (33 km/h with stops, project report), but fewer of them. The gap shown is the all-day average of the opening-year plan. Change it in the World tab.'
OFFN = 'project report 2019, boardings in the opening year'
SUBP = dict(mode='sub', kmh=33, trainCap=2256, costEst=True, costNote=SUBCOST, note=SUBNOTE, officialNote=OFFN)
add('mallige', 'Mallige Line (suburban)', '#e8e4d8', 'sub', rail('mallige'), km=25.01, cost=4795, costStage='building', contracts=CONTRACTS_C2, contractsNote=CONTRACTS_NOTE, headway=24, official=272174, **SUBP,
    status='Under construction, about 30% done (Jan 2026)', target='Dec 2028', route='Benniganahalli to Chikkabanavara via Hebbal and Yeshwanthpur', build='Corridor 2. 12 stations. 8 km on viaduct, 17.5 km at ground level',
    forText='A cross-town rail link in the north. K-RIDE plans changes to the metro at Benniganahalli (Purple), Hebbal (Blue) and Yeshwanthpur (Green). Land is all in hand.',
    againstText='L&T left the job in July 2025 and claims Rs 505 crore. It said it got only half the land to work on. Trains are ordered late, so finished stations may sit idle (Rajkumar Dugar, Citizens for Citizens).',
    sources=[KR, KRNEWS, KRAR, KR26, S+'www.deccanherald.com/india/karnataka/k-ride-calls-out-lt-for-violating-agreement-3663119', OIC2])
add('kanaka', 'Kanaka Line (suburban)', '#c9a36b', 'sub', rail('kanaka'), km=46.24, cost=6870, costStage='building', contracts=CONTRACTS_C4, contractsNote=CONTRACTS_NOTE + ' Two more building packages and two level-crossing packages were not awarded yet (late 2026).', headway=24, official=363113, **SUBP,
    status='Under construction, about 10% done (Jan 2026)', target='2029', route='Heelalige to Rajanukunte via Marathahalli, Benniganahalli and Yelahanka', build='Corridor 4. 19 stations. 9 km on viaduct, 38 km at ground level',
    forText='The longest line, down the east side of the city: Electronic City side, Bellandur, Marathahalli, Hennur, Thanisandra, Yelahanka. The project report gives it the most riders.',
    againstText='Stations sit on the railway, not on Outer Ring Road where the offices are. Work restarted with new contractors only in late 2026.',
    sources=[KR, KRNEWS, KRAR, NKC4])
add('sampige', 'Sampige Line (suburban)', '#ffd166', 'sub', rail('sampige'), km=41.4, cost=7490, headway=15, official=407382, **SUBP,
    status='Approved. On hold by the state finance department (Feb 2026), then cleared for phased work (Jul 2026). No main contract yet: the first building tender (C1A, 2024) was dropped because no bidder qualified', target='Mar 2030',
    route='KSR Bengaluru City to Devanahalli via Yeshwanthpur and Yelahanka', build='Corridor 1. 15 stations (Srirampura later). 19 km on viaduct',
    forText='From the city centre to Yelahanka and Devanahalli. It meets the other three suburban lines.', againstText='Land cost for this line and the Parijaata Line rose from Rs 1,470 crore to about Rs 5,000 crore. A minister said in 2024 that both were "on the back burner".',
    sources=[KR, DPR, S+'www.oneindia.com/bengaluru/bsrp-delay-bengaluru-suburban-rail-project-picks-up-pace-126-km-citywide-network-completion-delayed-7991699.html'])
add('sampige_air', 'Airport rail link (suburban)', '#ffd166', 'sub', rail('sampige_air'), km=8.5, cost=4100, costEst=False, headway=15, mode='sub', kmh=33, trainCap=2256, requires='sampige', through='sampige',
    note=SUBNOTE+' Station places are indicative.', status='Approved by Railways (Jan 2026)', target='2030', route='From the Sampige Line near the Trumpet interchange to the airport terminals',
    build='5.5 km at ground level, 3.5 km underground. 2 stations now, 2 later', stationsNote='No map of this link is published. The shape is indicative.',
    forText='A train from KSR Bengaluru City into the airport terminal.', againstText='Rs 4,100 crore for 8.5 km. The Blue Line metro reaches the same terminal first.',
    sources=[S+'www.deccanherald.com/india/karnataka/bengaluru/railways-okays-rs-4100-crore-suburban-rail-link-to-bengaluru-airport-deadline-set-to-2030-3871701'])
add('parijaata', 'Parijaata Line (suburban)', '#ff8a65', 'sub', rail('parijaata'), km=35.52, cost=4190, headway=30, official=217198, **SUBP,
    status='Approved. No civil work. Alignment approved by Railways', target='Mar 2030', route='Kengeri to Whitefield via KSR Bengaluru City and Cantonment', build='Corridor 3. 14 stations (RV College later). 17 km of it on tracks that the Railways build',
    forText='Links the other suburban lines at KSR Bengaluru City and Benniganahalli. Rajkumar Dugar (Citizens for Citizens): to scrap it is "flawed"; its platforms take 9-coach trains, the metro takes 6.',
    againstText='V Somanna, Minister of State for Railways (2024): it has an "almost similar alignment" to the Purple Line.', sources=[KR, DPR, C3DEB])
SUBX = 'Cost is my estimate: Rs 94 crore per km, the ground-level rate inside the K-RIDE project cost. No official estimate exists.'
XP = dict(mode='sub', kmh=45, trainCap=2256, headway=30, costEst=True, costNote=SUBX,
    note='Suburban rail on new tracks next to the existing railway. Speed 45 km/h with stops: stations are far apart (MEMU trains do 38 to 45 km/h today). A train every 30 minutes is my assumption.')
add('sub_tumakuru', 'Suburban rail to Tumakuru', '#e8e4d8', 'subx', rail('sub_tumakuru'), km=60.5, cost=5690, requires='mallige', through='mallige', origin='citizen', **XP,
    status='Phase 2 asks for the first 36 km, to Dobbaspet. Railways have not replied', target='Not set', route='Chikkabanavara to Tumakuru via Dobbaspet', build='Ground level, 10 stations',
    forText='MP Tejasvi Surya: a Tumakuru metro is "an urban planning nightmare... this is what we have suburban trains for". Analyst Satya Arikutharam says the same.',
    againstText='South Western Railway rejected an earlier, larger Phase 2 that went to Tumakuru. It points to its own track-doubling and circular railway plans.', sources=[PH2, TEJ, KR])
add('sub_kunigal', 'Suburban rail to Nelamangala and Kunigal', '#e8e4d8', 'subx', rail('sub_kunigal'), km=50, cost=4700, requires='mallige', through='mallige', **XP,
    status='In the Phase 2 request (50 km). Railways have not replied', target='Not set', route='Chikkabanavara to Kunigal via Nelamangala and Solur', build='Ground level, 4 stations',
    forText='Nelamangala is a fast-growing town with no rail service to speak of.', againstText='Beyond Nelamangala few people live along the line.', sources=[PH2, KR])
add('sub_ramanagara', 'Suburban rail to Bidadi and Ramanagara', '#ff8a65', 'subx', rail('sub_ramanagara'), km=33.7, cost=3170, requires='parijaata', through='parijaata', origin='citizen', **XP,
    status='Phase 2 asks for the first 11 km, to Hejjala', target='Not set', route='Kengeri to Ramanagara via Hejjala and Bidadi', build='Ground level, 4 stations',
    forText='Bidadi by rail, as critics of the Bidadi metro propose (Prof. Rajeev Gowda: suburban rail with fewer stops suits far-off places).', againstText='The Mysuru line is busy with long-distance trains. Not approved.', sources=[PH2, CRIT])
add('sub_hosur', 'Suburban rail to Hosur', '#c9a36b', 'subx', rail('sub_hosur'), km=24.4, cost=2290, requires='kanaka', through='kanaka', origin='citizen', **XP,
    status='Phase 2 asks for the first 11 km, to Anekal Road', target='Not set', route='Heelalige to Hosur via Anekal Road', build='Ground level, 3 stations',
    forText='Reaches the Hosur factory belt without the two-system problem of a Hosur metro. The track is being doubled now.', againstText='Needs two states and the Railways to agree.', sources=[PH2, KRNEWS])
add('sub_malur', 'Suburban rail to Malur', '#ff8a65', 'subx', rail('sub_malur'), km=19.9, cost=1870, requires='parijaata', through='parijaata', origin='citizen', **XP,
    status='Not in the Phase 2 request. Part of the plan that the Railways rejected', target='Not set', route='Whitefield to Malur via Devangonthi', build='Ground level, 2 stations',
    forText='Malur and the Narasapura industrial area by rail.', againstText='Few people live between the stations today.', sources=[PH2])
add('sub_doddaballapur', 'Suburban rail to Doddaballapur', '#c9a36b', 'subx', rail('sub_doddaballapur'), km=20, cost=1880, requires='kanaka', through='kanaka', **XP,
    status='In the Phase 2 request (20 km, to Oddarahalli)', target='Not set', route='Rajanukunte to Oddarahalli via Doddaballapur', build='Ground level, 2 stations',
    forText='Serves the Doddaballapur industrial area, where a metro is also asked for.', againstText='Two stations only on this section.', sources=[PH2])
add('sub_chikkaballapur', 'Suburban rail to Chikkaballapur', '#ffd166', 'subx', rail('sub_chikkaballapur'), km=18, cost=1690, requires='sampige', through='sampige', **XP,
    status='In the Phase 2 request (18 km)', target='Not set', route='Devanahalli to Chikkaballapur via Nandi', build='Ground level, 4 stations',
    forText='Brings Chikkaballapur within reach of the city and the airport.', againstText='Low population along the way.', sources=[PH2])

# Lines added later go last: a shared station stays where the older line put it (model.js, hubs).
# Two corridors from BMRCL's tenders of 2 Dec 2026 (research/future-lines.md, C14 and C15). Routes: the roads named in reports of the tender.
TEND = 'Station list not published. Shape and stations are indicative: the route follows the roads named in reports of the tender.'
TSRC = [S+'kppp.karnataka.gov.in/', S+'english.bmrc.co.in/']
add('airport_east', 'Kattamanallur Gate to Airport', '#8ccf3f', 'outward', spec([('Kattamanallur Gate', 13.0518, 77.7641), ('Budigere Cross', 13.0462, 77.7504), ('Mandur', 13.0817, 77.737),
    ('Budigere', 13.1352, 77.7472), ('Arebinnamangala', 13.1528, 77.7143), ('Aerospace Park', 13.181, 77.7241), st('blue2b', 'KIAL Terminals')], n=10, auto_prefix='Budigere Rd'),
    km=25, cost=8750, costEst=True, costNote=EST, status='Feasibility study tendered (Dec 2026)', target='Not set', route='Kattamanallur Gate (Old Madras Road) to the airport via Budigere Cross, Budigere and the Aerospace Park',
    build='About 10 stations (indicative)', proposedBy='BMRCL (tender of 2 Dec 2026)', stationsNote=TEND,
    note='BMRCL request for proposal BMRCL/FSR/Two Corridors/Consultancy/2026/163 of 2 Dec 2026; bids open 5 Jan 2027. The same study covers a Pink Line extension from Nagawara to the airport, close to the Thanisandra airport route here.',
    forText='A second airport line, from the east. Serves Budigere Cross, Budigere and the Aerospace Park, and meets the Hoskote line at Kattamanallur Gate.',
    againstText='Only a feasibility study has been tendered. Much of the route runs through villages and new layouts with few people today. The Blue Line already reaches the airport.',
    news=NEWS_FSR, sources=TSRC + ['https://www.thehindu.com/news/cities/bangalore/bmrcl-to-explore-double-decker-option-for-bengaluru-metro-ppp-funding-for-four-proposed-corridors-spanning-88-km/article71772139.ece'])
add('whitefield_link', 'Dommasandra to Kattamanallur Gate', '#b5651d', 'outward', spec([st('red', 'Dommasandra'), ('Gunjur', 12.91168, 77.74104), ('Varthur', 12.9407, 77.747)]
    # Varthur Kodi to Kadugodi along Whitefield Main Road and Whitefield - Hoskote Road (OpenStreetMap centre line), with a stop where Hagadur Road meets it
    + along_road(('Varthur Kodi', 12.9564, 77.7456), 'wf/road-line.json', [('Hagadur Road', 12.96136, 77.74763), st('purple', 'Whitefield (Kadugodi)')])
    + [('Kannamangala', 13.0245, 77.7674), ('Kattamanallur Gate', 13.0518, 77.7641)], n=17, auto_prefix='Whitefield Rd'),   # 17 stations proposed for now (BMRCL tender, The Hindu, 3 Dec 2026); the tender names Gunjur, Varthur, Whitefield and Kannamangala
    km=21, cost=7350, costEst=True, costNote=EST, status='Detailed project report tendered (Dec 2026)', target='Not set', route='Dommasandra (Sarjapur Road) to Kattamanallur Gate (Old Madras Road) via Varthur and Whitefield',
    build='17 stations proposed for now; elevated, underground or at grade not chosen yet', proposedBy='BMRCL (tender of 2 Dec 2026)', stationsNote='17 stations proposed for now (BMRCL tender, Dec 2026); their names and places are not published. Shape and stations are indicative: the route follows the roads named in the tender (Gunjur, Varthur, Whitefield, Kannamangala).',
    note='BMRCL request for proposal BMRCL/DPR/Two Corridors/Consultancy/2026/162 of 2 Dec 2026; bids open 5 Jan 2027. The same tender covers Vellara Junction to Varthur Kodi, close to the Old Airport Road line here.',
    forText='A north-south link on the east side: Sarjapur Road (Red Line at Dommasandra), Varthur, Whitefield (Purple Line) and Old Madras Road, without going through the centre.',
    againstText='Only the detailed project report has been tendered. No approval or money yet. Between Dommasandra and Kadugodi it runs close to the planned South-east arc.',
    news=NEWS_DPR + NEWS_VARTHUR, sources=TSRC + ['https://www.thehindu.com/news/cities/bangalore/bmrcl-to-explore-double-decker-option-for-bengaluru-metro-ppp-funding-for-four-proposed-corridors-spanning-88-km/article71772139.ece'])

# ------------------------------------------------------------------ old plans: on a BMRCL wall map of about 2018-19 ("Metro Corridor Phase 1 to Phase 5"), not in any later plan
POSTER = 'BMRCL wall map "Metro Corridor Phase 1 to Phase 5" (about 2018-19)'
add('basavanapura', 'Pink Line to Basavanapura', '#ff5fb0', 'old', spec([first('pink'), ('Basavanapura Gate', 12.8462, 77.5881)], names=['Kalena Agrahara', 'Bannerghatta Road (south)', 'Basavanapura']),
    km=3.07, cost=1075, costEst=True, costNote=EST, through='pink', status='In the 2018 Phase 3 list. Dropped in 2020', target='Not set', route='Kalena Agrahara (Gottigere) south on Bannerghatta Road to Basavanapura',
    build='Elevated, 2 stations', proposedBy='Karnataka budget, Phase 3 list (Feb and Jul 2018)', stationsNote='No station list exists. Positions are indicative.',
    note='The planned south-east arc (Kalena Agrahara, Bannerghatta, Jigani to Kadugodi) starts at the same station and runs down the same road.',
    forText='A short, cheap extension of an open line.', againstText='Not in any plan since 2020. The south-east arc would cover this stretch.',
    sources=['http://web.archive.org/web/20240817144711/https://www.deccanherald.com/archives/phase-3-metro-hosakerehalli-679249.html', S+'themetrorailguy.com/2018/02/17/ka-govt-approves-preparation-of-dpr-for-bangalore-metros-phase-3/'])
add('bellahalli', 'Yeshwanthpur to Bellahalli', '#7fa83a', 'old', spec([st('green', 'Yeshwantpur'), st('orange', 'BEL Circle'), ('Vidyaranyapura', 13.074, 77.560), ('Yelahanka Satellite Town', 13.099, 77.581),
    st('blue2b', 'Yelahanka'), st('thanisandra', 'Bellahalli')], n=14, auto_prefix='North'),
    km=19.22, cost=6727, costEst=True, costNote=EST, status='Only on a BMRCL map of about 2018-19. Not in any later plan', target='Not set',
    route='Yeshwanthpur, BEL Circle, Vidyaranyapura, Yelahanka, Bellahalli', build='Elevated, about 14 stations', proposedBy=POSTER,
    stationsNote='No station list exists. Positions are indicative. The route follows the points named on the map.',
    forText='Links Vidyaranyapura and Yelahanka New Town to the Green Line without going through Hebbal.', againstText='No study or news about it was found. The Sampige suburban line runs close to it, from Yeshwanthpur to Yelahanka.',
    sources=[])
add('kengunte', 'Kengeri to Kengunte', '#3fb6a8', 'old', spec([st('purple', 'Kengeri'), ('Kengeri Satellite Town', 12.917, 77.484), ('Ullal Upanagara', 12.945, 77.497), ('Kengunte Circle', 12.9605, 77.5044)], n=6, auto_prefix='Ullal'),
    km=7.51, cost=2629, costEst=True, costNote=EST, status='Only on a BMRCL map of about 2018-19. Not in any later plan', target='Not set',
    route='Kengeri, Kengeri Satellite Town, Ullal, Kengunte Circle', build='Elevated, about 6 stations', proposedBy=POSTER,
    stationsNote='No station list exists. Positions are indicative. The middle points follow the main road.',
    forText='Would join the Purple Line at Kengeri to the Orange Line near Nagarbhavi (Vinayaka Layout station is 0.5 km from Kengunte).', againstText='No study or news about it was found.',
    sources=[])



# how the stations of one change station are joined (the map draws the link; src/xlinks.js). Only links with a source; the rest show "no link known".
OI_SB = S+'www.oneindia.com/bengaluru/silk-board-travelator-58-99-crore-plan-to-cut-250m-walk-for-namma-metro-yellow-blue-line-switch-8048947.html'
NK_SB = S+'newskarnataka.com/bengaluru/silk-board-to-get-elevated-walkway-with-first-metro-travelator/09042026/'
OI_KR = S+'www.oneindia.com/bengaluru/kr-puram-skywalk-foot-over-bridge-link-metro-railway-station-completed-public-access-begins-early-3915489.html'
SW_HEB = S+'swarajyamag.com/infrastructure/bengaluru-hebbal-flyover-to-transform-into-multi-modal-transit-hub-with-suburban-rail-and-metro-stations'
HEB_NOTE = 'Plan for a transport hub at the Hebbal flyover (BMRCL and K-RIDE, 2023): all its stations joined by foot over-bridges. No design or date is published.'
LINKS = [
    ('blue2a', 'Central Silk Board', dict(to='yellow', kind='travelator', state='planned', src=[OI_SB, NK_SB],
        note='BMRCL tender of April 2026: an elevated walkway with a travelator (the first in Namma Metro), about Rs 59 crore, 9 months after the contract award. Without it, riders cross the junction on foot (about 250 m).')),
    ('parijaata', 'Krishnarajapuram', dict(to='purple', kind='skywalk', state='built', src=[OI_KR],
        note='A skywalk over the Outer Ring Road joins the Purple Line station and KR Puram railway station. Open since August 2024.')),
    ('blue2b', 'Hebbal', dict(to='red', kind='skywalk', state='planned', src=[SW_HEB], note=HEB_NOTE)),
    ('mallige', 'Hebbal', dict(to='red', kind='skywalk', state='planned', src=[SW_HEB], note=HEB_NOTE)),
]
for lid, name, k in LINKS:
    st_ = next(x for x in next(L for L in LINES if L['id'] == lid)['stations'] if x['name'] == name)
    st_['link'] = k

for L in LINES:
    if L['id'] in ('tumakuru', 'nelamangala', 'bidadi', 'harohalli', 'hosur', 'devanahalli', 'doddaballapur', 'southarc'): L['headway'] = 10   # far outward metro lines: a train every 10 minutes (assumption)

# ------------------------------------------------------------------ road corridors
CMP = 'Comprehensive Mobility Plan draft 2019 (counts from 2015-16)'
CORR = [
 ('orr_east', 'Outer Ring Road East', [(12.9174, 77.6235), (12.9207, 77.6437), (12.9278, 77.6804), (12.958, 77.7013), (12.9859, 77.6908), (13.0001, 77.6774)], 330000, 330000, 'C', 'About 3.3 lakh vehicles a day (ORRCA, about 2023). Police study 2025: 2,800 PCU per lane per hour against a capacity of about 1,250.'),
 ('orr_north', 'Outer Ring Road North', [(13.0001, 77.6774), (13.008, 77.6626), (13.0262, 77.6381), (13.0396, 77.6248), (13.044, 77.5932)], 168000, 168000, 'B', 'Nagawara junction 1.68 lakh vehicles a day; Hebbal junction 2.74 lakh. '+CMP),
 ('orr_west', 'Outer Ring Road West and South', [(13.044, 77.5932), (13.0437, 77.5597), (13.0283, 77.5409), (12.988, 77.518), (12.9562, 77.5195), (12.9459, 77.5272), (12.9237, 77.5541), (12.9065, 77.5742), (12.9167, 77.6), (12.9174, 77.6235)], 154000, 154000, 'B', 'Sumanahalli junction 1.54 lakh vehicles a day; Kathriguppe 1.67 lakh. '+CMP),
 ('hosur', 'Hosur Road', [(12.9412, 77.6024), (12.9226, 77.6174), (12.9174, 77.6235), (12.8565, 77.6635), (12.8194, 77.6883), (12.7751, 77.7709), (12.7351, 77.8274)], 181000, 71000, 'B', 'Electronic City peak hour 12,696 vehicles (2015), scaled to a day. City edge 71,374 a day, the highest of any entry road. '+CMP),
 ('tumkur', 'Tumakuru Road (NH48)', [(13.0233, 77.5499), (13.0283, 77.5409), (13.0394, 77.5197), (13.0574, 77.4728), (13.098, 77.3946), (13.2274, 77.2425), (13.3427, 77.1012)], 145000, 37700, 'B', 'Peak hour 10,158 vehicles near Chikkabanavara, scaled to a day. City edge 37,680 a day, 29% goods vehicles. '+CMP),
 ('mysore', 'Mysuru Road', [(12.9613, 77.5592), (12.9467, 77.5302), (12.9366, 77.5197), (12.9079, 77.4766), (12.878, 77.443), (12.7989, 77.387)], 171000, 33900, 'B', 'Peak hour 11,989 vehicles on Old Mysore Road, the highest in the city, scaled to a day. City edge 33,937 a day. '+CMP),
 ('oldmadras', 'Old Madras Road', [(12.9765, 77.6267), (12.9859, 77.6449), (12.9999, 77.6777), (13.0462, 77.7504), (13.073, 77.7921)], 121000, 58600, 'C', 'Tin Factory junction 2.43 lakh vehicles a day on all arms; half is used here. City edge 58,611 a day. '+CMP),
 ('bellary', 'Ballari Road (Airport Road)', [(12.9834, 77.5876), (13.0131, 77.5844), (13.044, 77.5932), (13.1018, 77.6002), (13.1884, 77.6446), (13.1982, 77.7129)], 124000, 53600, 'B', 'Peak hour 8,654 vehicles Hebbal to Airport, scaled to a day. City edge 53,609 a day. '+CMP),
 ('bannerghatta', 'Bannerghatta Road', [(12.9412, 77.6024), (12.8957, 77.5996), (12.8716, 77.5937), (12.812, 77.577)], 81000, 17300, 'C', 'Peak hour 11,397 vehicles at one junction, all arms (2015); half is used, scaled to a day. City edge 17,304 a day. '+CMP),
 ('sarjapur', 'Sarjapur Road', [(12.9297, 77.6184), (12.9247, 77.6482), (12.9121, 77.6817), (12.9043, 77.7025), (12.88159, 77.75743), (12.8601, 77.7861)], 60000, 19100, 'C', 'Old count: peak hour 2,131 vehicles near ORR (2015), about 30,000 a day. Doubled here, because the 2025 police study found demand at 2 to 3 times capacity. City edge 19,094 a day.'),
 ('oldairport', 'Old Airport Road and Varthur Road', [(12.973, 77.617), 'oar/road-line.json', (12.96123, 77.7476), (12.9698, 77.75)], 93000, 60000, 'C', 'Peak hour 13,037 vehicles at Victoria Road junction, all arms (2015); half is used, scaled to a day. Outer value is my estimate.'),
 ('whitefield', 'Whitefield Main Road (ITPL)', [(12.9999, 77.6777), (12.9888, 77.7113), (12.9876, 77.7378), (12.9873, 77.7539)], 90000, 50000, 'C', 'Kundalahalli junction 89,599 vehicles a day; Hoodi Main Road peak hour 3,468, about 50,000 a day. '+CMP),
 ('magadi', 'Magadi Road', [(12.9743, 77.5456), (12.988, 77.518), (12.989, 77.4495), (12.965, 77.3971)], 70000, 41200, 'C', 'City edge 41,221 a day ('+CMP+'). Inner value is my estimate.'),
 ('kanakapura', 'Kanakapura Road', [(12.9152, 77.5736), (12.896, 77.5701), (12.8617, 77.53), (12.795, 77.507), (12.682, 77.473)], 70000, 22700, 'C', 'City edge 22,695 a day ('+CMP+'). Inner value is my estimate.'),
 ('thanisandra', 'Thanisandra Main Road', [(13.0412, 77.625), (13.0522, 77.6316), (13.094, 77.640), (13.133, 77.668)], 51000, 15200, 'B', 'Peak hour 3,593 vehicles, scaled to a day. City edge 15,182 a day. '+CMP),
 ('irr', 'Inner Ring Road (Koramangala to Indiranagar)', [(12.9368, 77.6266), (12.9509, 77.6396), (12.9625, 77.6382), (12.9783, 77.6387)], 90000, 90000, 'D', 'No public count found. Value is my estimate.'),
 ('chord', 'West of Chord Road', [(13.0233, 77.5499), (13.008, 77.5488), (13.0005, 77.5497), (12.971, 77.5374), (12.9467, 77.5302)], 110000, 110000, 'D', 'No corridor count found. Value is my estimate. Chord Road and Mysore Road junction peak hour 15,926 vehicles (2015).'),
 ('doddaballapur', 'Doddaballapur Road', [(13.1018, 77.6002), (13.1691, 77.56), (13.293, 77.5431)], 40000, 17900, 'C', 'City edge 17,926 a day ('+CMP+'). Inner value is my estimate.'),
 ('centre', 'City centre (Sankey Road to Hosur Road)', [(13.0131, 77.5844), (12.9927, 77.585), (12.9834, 77.5876), (12.9733, 77.5869), (12.9642, 77.5884), (12.9547, 77.5918), (12.9412, 77.6024)], 149000, 149000, 'B', 'Sankey Road peak hour 10,459 vehicles, scaled to a day. '+CMP),
]
# long radial roads are cut in two at the point where the metro ends today: a city part and an outer part
SPLIT = {'hosur': 4, 'tumkur': 3, 'mysore': 3, 'oldmadras': 2, 'bellary': 3, 'bannerghatta': 2, 'sarjapur': 3, 'magadi': 2, 'kanakapura': 2}
corridors = []
def road(cid, name, pts, vol, q, note):
    # a point list may hold the file of a road's centre line (scripts/road_line.py): it is used as it is, without the router,
    # because the router's turns and one-way rules can make loops at junctions. After it, the corridor goes on in straight steps.
    exp, after = [], set()
    for p in pts:
        if isinstance(p, str): f = json.load(open(os.path.join(B, p)))['points']; exp += [tuple(x) for x in f]; after.update(range(len(exp) - len(f), len(exp)))
        else: exp.append(p)
    route = []
    for n, (p, r) in enumerate(zip(exp, exp[1:])):
        seg = [p, r] if n in after else follow(p, r, 'road', 1.5); route += seg if not route else seg[1:]
    route = simplify(route, 15)
    corridors.append(dict(id=cid, name=name, volIn=vol, volOut=vol, q=q, note=note, km=round(plen(route)/1000, 1), path=[[round(a, 5), round(b, 5)] for a, b in route],
                          outer=cid.endswith('_out') or cid == 'doddaballapur'))   # outer = open highway outside the city: faster base speed
    print(f'corridor {cid:16} {corridors[-1]["km"]:6.1f} km  {vol}')
for cid, name, pts, vin, vout, q, note in CORR:
    if cid in SPLIT:
        k = SPLIT[cid]
        road(cid, name+' (city part)', pts[:k+1], vin, q, note)
        road(cid+'_out', name+' (outer part)', pts[k:], vout, q, note)
    else:
        road(cid, name, pts, round((vin+vout)/2), q, note)

# ------------------------------------------------------------------ jobs hubs (author estimates, thousands of jobs, radius km)
JOBS = [('City centre (MG Road, Cubbon Park, Vidhana Soudha)', 12.975, 77.605, 350, 1.8), ('Majestic, Chickpet, KR Market', 12.972, 77.576, 300, 1.5), ('Shivajinagar, Cantonment', 12.986, 77.603, 100, 1.0),
 ('Koramangala', 12.934, 77.622, 200, 1.5), ('Indiranagar, Domlur, Embassy Golf Links', 12.962, 77.640, 180, 1.6), ('Bellandur (Ecospace)', 12.927, 77.681, 180, 1.2), ('Devarabeesanahalli (Embassy TechVillage)', 12.934, 77.692, 180, 1.2),
 ('Marathahalli', 12.950, 77.699, 120, 1.2), ('Doddanekundi (Bagmane WTC)', 12.980, 77.694, 150, 1.2), ('Whitefield (ITPL, EPIP)', 12.985, 77.735, 250, 1.8), ('Electronic City', 12.845, 77.665, 250, 1.8),
 ('Manyata Tech Park', 13.045, 77.620, 150, 1.0), ('Hebbal', 13.040, 77.592, 50, 1.0), ('Peenya Industrial Area', 13.030, 77.515, 250, 2.0), ('Yeshwanthpur, Malleshwaram', 13.012, 77.556, 120, 1.3),
 ('Rajajinagar', 12.990, 77.553, 60, 1.0), ('Jayanagar, JP Nagar', 12.928, 77.583, 100, 1.3), ('Bannerghatta Road offices', 12.895, 77.600, 80, 1.2), ('BTM, Silk Board, HSR', 12.916, 77.625, 100, 1.3),
 ('Bagmane Tech Park (CV Raman Nagar)', 12.978, 77.663, 80, 0.8), ('KR Pura, Mahadevapura', 12.995, 77.690, 60, 1.0), ('Bommasandra industrial area', 12.810, 77.690, 120, 2.0), ('Jigani industrial area', 12.785, 77.640, 80, 2.0),
 ('Airport', 13.199, 77.708, 100, 1.5), ('Yelahanka', 13.100, 77.596, 50, 1.2), ('RR Nagar, Global Village', 12.915, 77.500, 50, 1.2), ('Nayandahalli', 12.943, 77.527, 40, 1.0), ('Banashankari', 12.925, 77.547, 50, 1.0),
 ('Hosur (SIPCOT)', 12.740, 77.820, 150, 2.5), ('Attibele industrial area', 12.780, 77.765, 40, 1.5), ('Tumakuru town', 13.340, 77.100, 100, 2.0), ('Dobbaspet industrial area', 13.230, 77.240, 40, 2.0),
 ('Nelamangala', 13.098, 77.392, 30, 1.5), ('Bidadi industrial area', 12.800, 77.400, 60, 2.5), ('Harohalli industrial area', 12.680, 77.470, 30, 2.0), ('Hoskote industrial area', 13.070, 77.800, 50, 2.5),
 ('Aerospace Park', 13.170, 77.690, 40, 2.0), ('Devanahalli', 13.247, 77.712, 20, 1.5), ('Doddaballapur industrial area', 13.250, 77.550, 60, 3.0), ('Sarjapur Road (Wipro, RGA)', 12.911, 77.681, 80, 1.2),
 ('Sarjapur town', 12.860, 77.786, 15, 1.5), ('Vasanth Nagar, Palace Road', 12.990, 77.590, 60, 1.0), ('Old Airport Road, HAL', 12.958, 77.665, 60, 1.2), ('Brookefield', 12.966, 77.717, 60, 1.0),
 ('IISc, Sadashivanagar', 13.015, 77.570, 40, 1.0), ('Kalyan Nagar, Banaswadi', 13.022, 77.640, 50, 1.2), ('Thanisandra, Hennur', 13.060, 77.640, 30, 1.5)]
jobs = [dict(name=n, lat=a, lng=b, jobs=j*1000, r=r) for n, a, b, j, r in JOBS]

# ------------------------------------------------------------------ ridership join
obs = rid['stations']; names_open = {s['name'] for L in LINES if L['cat'] == 'open' for s in L['stations']}
missing = [n for n in obs if n not in names_open]; print('ridership stations without a map match:', missing)
odn = rid['odNames']; top = {}
for i, a in enumerate(odn):
    row = sorted(((rid['od'][i][j]+rid['od'][j][i], b) for j, b in enumerate(odn) if j != i), reverse=True)[:6]
    top[a] = [[b, round(v)] for v, b in row]
ridership = dict(period=rid['period'], days=rid['days'], weekdays=rid['weekdays'], odPeriod='11 to 18 Aug 2025', odNames=odn,
                 od=[[round(v) for v in row] for row in rid['od']], stations=obs, top=top, daily=rid['daily'], augDaily=rid['augDaily'])

data = dict(built='2026-12-01', lines=LINES, corridors=corridors, jobs=jobs, pop=pop, ridership=ridership)
zf = f'{B}/zones.json'
if os.path.exists(zf):   # made by build_zones.py (which needs the corridors above: run build_data, build_zones, build_data)
    zz = json.load(open(zf)); data['zones'] = dict(n=zz['n'], zones=zz['zones'], cellZone=zz['cell_zone'], jobs=zz['jobs'], attraction=zz['attraction'], speedScale=zz['speed_scale'])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w').write(json.dumps(data, separators=(',', ':')))   # generated: do not edit by hand
print('wrote', OUT, round(os.path.getsize(OUT)/1024), 'KB;', sum(len(L['stations']) for L in LINES), 'stations in', len(LINES), 'lines')
