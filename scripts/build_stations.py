"""Walking, parking and feeder buses at each station: cities/bengaluru/stations.json.
Inputs:
  research/station_walk.json   walking measures from OpenStreetMap (build_walk.py)
  research/feeders/gtfs_station_feeders.csv   BMTC metro feeder routes within 400 m of each open station (community BMTC GTFS of
                               9 Nov 2026, github.com/Vonter/bmtc-gtfs, ODbL; research/feeders.md). Pink Line feeders of 16 Nov 2026 from the news.
  cities/bengaluru/data.json   people and jobs on the 540 m grid, for the people who live beyond a walk
Walk grade: see WALK below and research/station-access.md. Feeder need: people and jobs 1 to 3.5 km from a station (beyond a walk, a
short bus ride away) that are closer to it than to any other station of the network it opens with.
Run from scripts/:  python3 -I build_stations.py"""
import json, os, csv, math
import numpy as np

B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
R = os.path.join(B, 'research')
D = json.load(open(os.path.join(B, 'cities', 'bengaluru', 'data.json')))
W = json.load(open(os.path.join(R, 'station_walk.json')))['stations']

# ---- "Street layout for walking": 0 to 100 points (research/station-access.md, section 7)
#  reach    40: the area reachable on foot within 800 m along streets and paths / the 800 m circle. Full at 0.60 (RMIT Urban Liveability
#              Checklist 2019), none at 0.20
#  blocks   40: ITDP TOD Standard, station area: 90% of block faces under 110 m = 10 points, 130 m = 8, 150 m = 6, 170 m = 4, 190 m = 2; times 4
#  barrier  20: km of trunk and primary road within 300 m: none = 20, 1.5 km or more = 0 (MetroLuru's own weight; ITDP and the MoHUA TOD
#              policy support a penalty for wide, fast roads)
# Grades: A 85+, B 70+, C 55+ (ITDP Gold, Silver, Bronze cut points), D 40+, E below (MetroLuru's own)
GRADES = [('A', 85, 'very good street layout for walking'), ('B', 70, 'good'), ('C', 55, 'fair'), ('D', 40, 'poor'), ('E', 0, 'very poor')]
def points(m):
    reach = max(0, min(1, (m['reach'] - 0.20) / 0.40)) * 40
    p90 = m.get('p90'); band = 0 if p90 is None else next((pts for lim, pts in ((110, 10), (130, 8), (150, 6), (170, 4), (190, 2)) if p90 <= lim), 0)
    barrier = max(0, min(1, 1 - (m.get('bigKm') or 0) / 1.5)) * 20
    parts = {'reach': round(reach, 1), 'blocks': band * 4, 'barrier': round(barrier, 1)}
    return round(reach + band * 4 + barrier), parts
def grade(score): return next(g for g, lo, _ in GRADES if score >= lo)

# ---- parking: BMRCL facts where a source gives them (research/station-access.md, section 4); "proposed" = in a tender, not open
PARK = {'Mysore Road': (790, 462, 'BMRCL, Nov 2024'), 'Baiyappanahalli': (715, 342, 'BMRCL, Nov 2024'), 'Kengeri Bus Terminal': (224, 280, 'BMRCL, Nov 2024'),
        'Swami Vivekananda Road': (230, 185, 'BMRCL, Nov 2024'), 'Krantivira Sangolli Rayanna Railway Station': (960, 159, 'BMRCL, Nov 2024'), 'Indiranagar': (150, None, 'BMRCL, Nov 2024')}
PROPOSED = {'Nallurahalli': (82, 0), 'Sri Balagangadharanatha Swamiji Station, Hosahalli': (186, 0), 'Pattandur Agrahara': (156, 0), 'Madavara': (328, 0), 'Chikkabidarakallu': (355, 0),
            'Mantri Square Sampige Road': (450, 87), 'Ragigudda': (230, 0), 'BTM Layout': (216, 0), 'Tavarekere (S.G. Palya)': (155, 0), 'IIM Bangalore (Bilekahalli)': (55, 0), 'Hulimavu': (155, 0), 'Kalena Agrahara': (110, 0)}
NOPARK = ['Mahatma Gandhi Road', 'Cubbon Park', 'Dr. B. R. Ambedkar Station, Vidhana Soudha', 'Sir M. Visvesvaraya Stn., Central College', 'Goraguntepalya', 'Yeshwantpur', 'Srirampura',
          'Krishna Rajendra Market', 'Lalbagh', 'South End Circle', 'Rashtreeya Vidyalaya Road', 'Garudacharpalya', 'Sri Sathya Sai Hospital']   # NewsKarnataka, 24 Feb 2025
FREECYCLE = ['Mysore Road', 'Baiyappanahalli', 'Madavara', 'Peenya Industry', 'Jaya Prakash Nagar', 'BTM Layout', 'Electronic City', 'Ragigudda', 'Jayadeva Hospital']   # Asianet, 27 Jan 2026
names_all = {s['name'] for L in D['lines'] for s in L['stations']}
for n in list(PARK) + list(PROPOSED) + NOPARK + FREECYCLE:
    if n not in names_all: print('parking: no station named', n)
# ---- feeders today
feed = {}
with open(os.path.join(R, 'feeders', 'gtfs_station_feeders.csv')) as fh:
    for r in csv.DictReader(fh):
        routes = [x.strip() for x in r['mf_routes_within_400m'].split('|') if x.strip()]
        routes = sorted({x.split(' ')[0] for x in routes})   # route variants (MF-3 D24G-...) count once
        feed[r['station']] = {'routes': routes, 'trips': int(r['mf_trips_weekday'] or 0), 'busTrips': int(r['all_bus_trips_weekday'] or 0), 'busStops': int(r['bus_stops_within_400m'] or 0)}
PINK = {'Jayadeva Hospital': ['MF-18J', 'MF-18JT'], 'Tavarekere (S.G. Palya)': ['MF-18JT', 'MF-18T'], 'JP Nagar 4th Phase': ['MF-18JP'], 'IIM Bangalore (Bilekahalli)': ['MF-18JP'], 'Hulimavu': ['MF-22HS']}   # Pink Line feeders, 16 Nov 2026 (research/feeders.md)
for n, rs in PINK.items():
    f = feed.setdefault(n, {'routes': [], 'trips': 0, 'busTrips': 0, 'busStops': 0}); f['routes'] = sorted(set(f['routes']) | set(rs)); f['pink'] = True

# ---- feeder need: people and jobs 1 to 3.5 km away, nearest to this station, in the network the station opens with
G = D['pop']; rows, cols = G['rows'], G['cols']
pop = np.array(G['cells'], dtype=float).reshape(rows, cols); jobs = np.array(D['zones']['jobs'], dtype=float).reshape(rows, cols)
lat = G['north'] - (np.arange(rows) + 0.5) * G['dy']; lng = G['west'] + (np.arange(cols) + 0.5) * G['dx']
LAT, LNG = np.meshgrid(lat, lng, indexing='ij'); keep = (pop + jobs) > 0; LATk, LNGk, Pk, Jk = LAT[keep], LNG[keep], pop[keep], jobs[keep]
ky, kx = 110.574, 111.32 * math.cos(math.radians(12.97))
def need(stations):
    """stations: list of (name, lat, lng) -> {name: (people, jobs)} beyond a walk and within a bus ride, nearest to that station"""
    S = np.array([[s[1], s[2]] for s in stations]); d = np.sqrt(((LATk[:, None] - S[None, :, 0]) * ky) ** 2 + ((LNGk[:, None] - S[None, :, 1]) * kx) ** 2)
    i = d.argmin(axis=1); dm = d[np.arange(len(i)), i]; ok = (dm >= 1.0) & (dm <= 3.5); out = {}
    for k, s in enumerate(stations):
        m = ok & (i == k); out[s[0]] = (int(Pk[m].sum()), int(Jk[m].sum()))
    return out
lines = {L['id']: L for L in D['lines']}
open_st = [(s['name'], s['lat'], s['lng']) for L in D['lines'] if L['cat'] == 'open' for s in L['stations']]
needs = {n: v + ('open',) for n, v in need(open_st).items()}
approx_need = set()
for L in D['lines']:
    if L['cat'] == 'open': continue
    chain = [L]; r = L.get('requires')
    while r and r in lines: chain.append(lines[r]); r = lines[r].get('requires')
    ctx = open_st + [(s['name'], s['lat'], s['lng']) for C in chain for s in C['stations']]
    got = need(ctx)
    for s in L['stations']:   # a station placed by hand wins over an auto-placed stop of the same name ('approx')
        if s['name'] not in needs or (not s.get('approx') and s['name'] in approx_need): needs[s['name']] = got[s['name']] + (L['id'],); approx_need.discard(s['name'])
        if s['name'] in needs and s.get('approx') and needs[s['name']][-1] == L['id']: approx_need.add(s['name'])

# ---- put it together
out = {}
for name, m in W.items():
    sc, parts = points(m)
    o = {'walk': sc, 'grade': grade(sc), 'reach': m['reach'], 'p90': m.get('p90'), 'faces': m.get('blocks'), 'crossings': m['crossings'], 'bigKm': m['bigKm'], 'pts': [parts['reach'], parts['blocks'], parts['barrier']], 'ring': m['ring']}
    if name in PARK: o['parkTwBm'], o['parkCarBm'], o['parkSrc'] = PARK[name][0], PARK[name][1] if PARK[name][1] is not None else -1, PARK[name][2]
    if name in PROPOSED: o['parkTwProp'], o['parkCarProp'], o['parkPropSrc'] = PROPOSED[name][0], PROPOSED[name][1], 'proposed, BMRCL tender, Oct 2026'
    if name in NOPARK: o['parkNone'] = True; o['parkNoneSrc'] = 'BMRCL, Feb 2025'
    if name in FREECYCLE: o['freeCycle'] = True
    if m.get('sidewalk') is not None: o['sidewalk'] = m['sidewalk']
    pk = m.get('parking') or []
    o['parkCar'] = sum(1 for p in pk if p['kind'] == 'car'); o['parkTw'] = sum(1 for p in pk if p['kind'] == 'two-wheeler'); o['parkBike'] = sum(1 for p in pk if p['kind'] == 'bicycle')
    o['parkMetro'] = any(p['metro'] for p in pk); caps = [p['cap'] for p in pk if p['cap']]
    if caps: o['parkCap'] = sum(caps)
    f = feed.get(name)
    if f: o['feeders'] = f['routes']; o['feederTrips'] = f['trips']; o['busTrips'] = f['busTrips']; o['busStops'] = f['busStops']; o['pinkFeeder'] = bool(f.get('pink'))
    n = needs.get(name)
    if n: o['needPop'], o['needJobs'], o['needCtx'] = n
    out[name] = o
doc = {'asOf': '2026-12-02', 'grades': [[g, lo, t] for g, lo, t in GRADES],
  'method': 'Street layout for walking, 0 to 100 points. Reach (40): the area people can reach on foot within 800 m along streets and paths, as a share of the 800 m circle; full at 0.60 (RMIT Urban Liveability Checklist). Small blocks (40): ITDP TOD Standard bands, 90% of block faces under 110 m is best. Wide fast roads (20): trunk and primary road within 300 m; this weight is MetroLuru\'s own. Grades A, B and C use the ITDP Gold, Silver and Bronze cut points (85, 70, 55). It rates how the streets connect, not footpath quality: OpenStreetMap misses many footpaths and crossings in Bengaluru.',
  'notes': ['Parking: car, two-wheeler and cycle parking mapped in OpenStreetMap within 400 m. Facts, not a grade: national TOD policy asks for less parking near city stations, and park-and-ride at the outer ends.',
            'Feeder buses: BMTC metro feeder routes with a stop within 400 m and 10 trips or more on a weekday (community BMTC GTFS, 9 Nov 2026), and the Pink Line feeders of 16 Nov 2026.',
            'People beyond a walk: people living 1 to 3.5 km from the station, closer to it than to any other station of its network. A feeder bus helps them most.'],
  'sources': [['OpenStreetMap contributors (streets, paths, crossings, parking)', 'https://www.openstreetmap.org/copyright'], ['BMTC GTFS, community feed by Vonter (ODbL), 9 Nov 2026', 'https://github.com/Vonter/bmtc-gtfs'],
              ['Feeder routes, totals and plans', 'https://github.com/sandeepkelvadi/altmetro/blob/main/research/feeders.md'], ['Walking and parking: methods', 'https://github.com/sandeepkelvadi/altmetro/blob/main/research/station-access.md']],
  'stations': out}
json.dump(doc, open(os.path.join(B, 'cities', 'bengaluru', 'stations.json'), 'w'), separators=(',', ':'))
from collections import Counter
print('stations', len(out), 'grades', sorted(Counter(v['grade'] for v in out.values()).items()), 'with feeders', sum(1 for v in out.values() if v.get('feeders')))
op = [(n, v) for n, v in out.items() if v.get('needCtx') == 'open']
print('open stations, most people beyond a walk and no feeder:')
for n, v in sorted([x for x in op if not x[1].get('feeders')], key=lambda x: -x[1]['needPop'])[:10]: print(f"  {n[:36]:36} {v['needPop']:>8} people {v['needJobs']:>8} jobs  walk {v['grade']} ({v['walk']})")
for g in 'ABCDE': ex = [n for n, v in out.items() if v['grade'] == g and v.get('needCtx') == 'open'][:5]; print(g, ex)
