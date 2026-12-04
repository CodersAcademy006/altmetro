"""Walking measures around every station: research/station_walk.json (the step before stations.json, build_stations.py).
Input: OpenStreetMap streets and paths within 1 km of each station (research/osm/walk.json, query research/osm/walk.overpass) and
crossings and parking (research/osm/walkpoi.json, query research/osm/walkpoi.overpass). Download: ./overpass.sh <query> <out>.
For each station:
  reach      the area that people can reach on foot within 800 m along streets and paths, as a share of the 800 m circle
             (the "pedestrian catchment" or ped-shed ratio). Calthorpe and others: 0.5 to 0.6 and more is a well-connected area.
  nodes      street crossings (3 or more ways meet) in the 800 m walk area, per km2: how fine the street grid is
  blocks     block faces in the 800 m circle: the street and path network (sidewalks, crossings and driveways left out) cut where 3 or
             more ways meet. ITDP TOD Standard: 90% of block faces under 110 m is best (p90 = the length that 90% of faces are under)
  crossings  marked pedestrian crossings (highway=crossing) within 500 m
  big        km of trunk and primary road (wide, fast traffic) within 300 m: the barrier next to the station
  sidewalk   share of main-road km within 500 m with a mapped footpath (sidewalk tag): OSM is far from complete here, so it is shown, not scored
  parking    car and two-wheeler parking areas within 400 m (OSM amenity=parking), with capacity where mapped
Run from scripts/:  python3 -I build_walk.py query  (then the two downloads), then  python3 -I build_walk.py"""
import json, os, math, heapq, collections

import sys
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
R = os.path.join(B, 'research')
CITY, WALK = os.environ.get('CITY', 'bengaluru'), os.environ.get('WALK_DIR', os.path.join(R, 'osm'))   # other cities: set both
D = json.load(open(os.path.join(B, 'cities', CITY, 'data.json')))
if sys.argv[1:] == ['query']:   # write the two Overpass queries for the stations of data.json, then download them with overpass.sh
    pts = list({(round(s['lat'], 4), round(s['lng'], 4)) for L in D['lines'] for s in L['stations']})
    open(os.path.join(R, 'osm', 'walk.overpass'), 'w').write('\n'.join(['[out:json][timeout:900][maxsize:1073741824];', '('] + [f'way["highway"](around:1000,{a},{b});' for a, b in pts] + [');out body geom qt;']))
    open(os.path.join(R, 'osm', 'walkpoi.overpass'), 'w').write('\n'.join(['[out:json][timeout:600];', '('] + [f'node["highway"="crossing"](around:1000,{a},{b});nwr["amenity"="parking"](around:400,{a},{b});nwr["amenity"="bicycle_parking"](around:300,{a},{b});' for a, b in pts] + [');out center tags qt;']))
    print('wrote research/osm/walk.overpass and walkpoi.overpass for', len(pts), 'station points'); sys.exit(0)
osm = json.load(open(os.path.join(WALK, 'walk.json')))['elements']
poi = json.load(open(os.path.join(WALK, 'walkpoi.json')))['elements'] if os.path.exists(os.path.join(WALK, 'walkpoi.json')) else []

WALK_KM, CELL = 0.8, 0.05   # 800 m on foot; 50 m cells for the reachable area
NOFOOT = {'motorway', 'motorway_link', 'construction', 'proposed', 'raceway', 'bus_guideway', 'busway', 'abandoned', 'platform', 'corridor', 'elevator'}
BIG = {'trunk', 'primary', 'trunk_link', 'primary_link'}
MAIN = {'trunk', 'primary', 'secondary', 'tertiary'}
def walkable(t):
    h = t.get('highway')
    if not h or h in NOFOOT: return False
    if t.get('foot') in ('no', 'private') or t.get('access') in ('private', 'no') and t.get('foot') not in ('yes', 'designated', 'permissive'): return False
    if t.get('area') == 'yes' and h not in ('pedestrian', 'footway'): return False
    return True
def km(a, b): return 6371 * 2 * math.asin(math.sqrt(math.sin(math.radians(b[0] - a[0]) / 2) ** 2 + math.cos(math.radians(a[0])) * math.cos(math.radians(b[0])) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2))

# ---- the walking graph
pos, adj, deg = {}, collections.defaultdict(list), collections.Counter()
ways = []
for w in osm:
    if w.get('type') != 'way' or 'geometry' not in w: continue
    t = w.get('tags', {}); ns = w.get('nodes', []); g = w['geometry']
    if len(ns) != len(g) or len(ns) < 2: continue
    ways.append((t, ns, g))
    if not walkable(t): continue
    for n, q in zip(ns, g): pos[n] = (q['lat'], q['lon'])
    for a, b in zip(ns, ns[1:]):
        d = km(pos[a], pos[b]); adj[a].append((b, d)); adj[b].append((a, d))
    deg[ns[0]] += 1; deg[ns[-1]] += 1
    for n in ns[1:-1]: deg[n] += 2
print('walkable nodes', len(pos), 'ways', len(ways))
# ways for blocks: the public street and path network, without sidewalks drawn as separate ways, crossings and driveways (ITDP)
def block_edge(t):
    if not walkable(t): return False
    if t.get('highway') == 'footway' and t.get('footway') in ('sidewalk', 'crossing', 'traffic_island'): return False
    if t.get('highway') == 'service' and t.get('service') in ('driveway', 'parking_aisle', 'drive-through', 'alley'): return False
    return t.get('highway') not in ('steps', 'track', 'bridleway', 'cycleway')
WIX = collections.defaultdict(list)   # ways by 0.01 degree cell of their points
degb = collections.Counter()           # how many block-edge ways meet at each node
for k, (t, ns, g) in enumerate(ways):
    if not block_edge(t): continue
    for c in {(int(q['lat'] / 0.01), int(q['lon'] / 0.01)) for q in g}: WIX[c].append(k)
    degb[ns[0]] += 1; degb[ns[-1]] += 1
    for n in ns[1:-1]: degb[n] += 2
# connected parts of the network: a walk starts on a large part, not on a short loose path (a station footbridge drawn on its own)
comp, size = {}, collections.Counter()
for n0 in pos:
    if n0 in comp: continue
    stack = [n0]; comp[n0] = n0
    while stack:
        u = stack.pop(); size[n0] += 1
        for v, _ in adj[u]:
            if v not in comp: comp[v] = n0; stack.append(v)
BIGPART = 2000
# a grid index of nodes, to find the start node next to a station
G = collections.defaultdict(list)
for n, p in pos.items(): G[(int(p[0] / 0.002), int(p[1] / 0.002))].append(n)
def nearest(p, r=0.3):
    best = None; k = (int(p[0] / 0.002), int(p[1] / 0.002))
    for i in range(-3, 4):
        for j in range(-3, 4):
            for n in G.get((k[0] + i, k[1] + j), []):
                if size[comp[n]] < BIGPART: continue
                d = km(p, pos[n])
                if d <= r and (best is None or d < best[0]): best = (d, n)
    return best

crossings = [(e.get('lat'), e.get('lon')) for e in poi if e.get('type') == 'node' and e.get('tags', {}).get('highway') == 'crossing']
parks = []
for e in poi:
    t = e.get('tags', {})
    if t.get('amenity') not in ('parking', 'bicycle_parking'): continue
    c = (e['lat'], e['lon']) if e.get('type') == 'node' else ((e['center']['lat'], e['center']['lon']) if 'center' in e else None)
    if not c: continue
    cap = t.get('capacity'); cap = int(cap) if cap and cap.isdigit() else None
    parks.append({'at': c, 'kind': 'bicycle' if t['amenity'] == 'bicycle_parking' else ('two-wheeler' if t.get('parking') == 'motorcycle' or t.get('motorcycle') == 'designated' else 'car'), 'cap': cap,
                  'fee': t.get('fee'), 'name': t.get('name', ''), 'operator': t.get('operator', ''), 'pr': t.get('park_ride') in ('yes', 'bus', 'train', 'metro') or 'metro' in (t.get('name', '') + t.get('operator', '')).lower() or 'bmrcl' in (t.get('operator', '')).lower()})
print('crossings', len(crossings), 'parking places', len(parks))

def measure(lat, lng):
    st = nearest((lat, lng))
    if not st: return None
    start_off, s = st
    dist = {s: start_off}; pq = [(start_off, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, 1e9) or d > WALK_KM: continue
        for v, w in adj[u]:
            nd = d + w
            if nd <= WALK_KM and nd < dist.get(v, 1e9): dist[v] = nd; heapq.heappush(pq, (nd, v))
    # reachable area: 50 m cells touched by the reachable network (points every 25 m along reached edges), with one cell around
    ky, kx = 110.574, 111.32 * math.cos(math.radians(lat)); cells = set()
    for u, du in dist.items():
        pu = pos[u]
        for v, w in adj[u]:
            if v not in dist: continue
            pv = pos[v]; steps = max(1, int(w / 0.025))
            for k in range(steps + 1):
                f = k / steps; x = ((pu[1] + (pv[1] - pu[1]) * f) - lng) * kx; y = ((pu[0] + (pv[0] - pu[0]) * f) - lat) * ky
                cells.add((math.floor(x / CELL), math.floor(y / CELL)))
    grown = set()
    for (i, j) in cells:
        for a in (-1, 0, 1):
            for b in (-1, 0, 1): grown.add((i + a, j + b))
    inside = sum(1 for (i, j) in grown if math.hypot((i + 0.5) * CELL, (j + 0.5) * CELL) <= WALK_KM)
    circle = math.pi * WALK_KM ** 2 / CELL ** 2
    nodes3 = sum(1 for u in dist if deg[u] >= 3)
    area = math.pi * WALK_KM ** 2
    # the outline of the walk area for the map: cells on the edge of the reached set, turned into a rough hull per angle
    ring = []
    for a in range(0, 360, 10):
        r = 0
        for (i, j) in cells:
            x, y = (i + 0.5) * CELL, (j + 0.5) * CELL; ang = math.degrees(math.atan2(y, x)) % 360
            if abs((ang - a + 180) % 360 - 180) <= 5: r = max(r, math.hypot(x, y))
        ring.append([round(lat + (r * math.sin(math.radians(a))) / ky, 5), round(lng + (r * math.cos(math.radians(a))) / kx, 5)])
    cr = sum(1 for c in crossings if km((lat, lng), c) <= 0.5)
    big = main = side = 0.0
    for t, ns, g in ways:
        h = t.get('highway')
        if h not in BIG and h not in MAIN: continue
        for a, b in zip(g, g[1:]):
            pa, pb = (a['lat'], a['lon']), (b['lat'], b['lon']); mid = ((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2); dm = km((lat, lng), mid); seg = km(pa, pb)
            if h in BIG and dm <= 0.3: big += seg
            if h in MAIN and dm <= 0.5:
                main += seg
                if t.get('sidewalk') in ('both', 'left', 'right', 'separate') or t.get('sidewalk:both') in ('yes', 'separate') or t.get('sidewalk:left') in ('yes', 'separate') or t.get('sidewalk:right') in ('yes', 'separate'): side += seg
    # block faces: each block-edge way cut at the nodes where 3 or more ways meet (ITDP: block faces between intersections)
    near = set(); c0 = (int(lat / 0.01), int(lng / 0.01))
    for i in range(-1, 2):
        for j in range(-1, 2): near.update(WIX.get((c0[0] + i, c0[1] + j), []))
    lens = []
    for k in near:
        t, ns, g = ways[k]; run = 0.0; mid = None
        for i in range(1, len(ns)):
            pa, pb = (g[i - 1]['lat'], g[i - 1]['lon']), (g[i]['lat'], g[i]['lon']); seg = km(pa, pb) * 1000; run += seg
            if mid is None and run > 0: mid = pb
            if degb[ns[i]] >= 3 or i == len(ns) - 1:
                if run >= 10 and mid is not None and km((lat, lng), mid) <= WALK_KM: lens.append(run)
                run = 0.0; mid = None
    lens.sort()
    p90 = lens[min(len(lens) - 1, int(0.9 * len(lens)))] if lens else None
    pk = [p for p in parks if km((lat, lng), p['at']) <= 0.4]
    return {'reach': round(min(1, inside / circle), 3), 'nodes': round(nodes3 / area), 'crossings': cr, 'blocks': len(lens), 'p90': round(p90) if p90 else None, 'median': round(lens[len(lens) // 2]) if lens else None,
            'under110': round(sum(1 for v in lens if v <= 110) / len(lens), 2) if lens else None, 'bigKm': round(big, 2), 'sidewalk': round(side / main, 2) if main > 0.2 else None,
            'startM': round(start_off * 1000), 'parking': [{'kind': p['kind'], 'cap': p['cap'], 'fee': p['fee'], 'name': p['name'][:60], 'metro': p['pr'], 'm': round(km((lat, lng), p['at']) * 1000)} for p in sorted(pk, key=lambda p: km((lat, lng), p['at']))][:8],
            'ring': ring}

out = {}; done = {}; exact = set()   # one record per name: a station placed by hand wins over an auto-placed stop of the same name ('approx')
for L in D['lines']:
    for s in L['stations']:
        k = (round(s['lat'], 4), round(s['lng'], 4))
        if k not in done: done[k] = measure(s['lat'], s['lng'])
        m = done[k]
        if m is None: continue
        n = s['name']
        if n in out and n not in exact and not s.get('approx'): out[n] = {**m, 'lines': out[n]['lines']}
        out.setdefault(n, {**m, 'lines': []})['lines'].append(L['id'])
        if not s.get('approx'): exact.add(n)
json.dump({'asOf': '2026-12-02', 'walkKm': WALK_KM, 'stations': out}, open(os.path.join(R, '' if CITY == 'bengaluru' else CITY, 'station_walk.json'), 'w'))
vals = sorted(out.items(), key=lambda kv: kv[1]['reach'])
print('stations', len(out), 'no street within 250 m:', sum(1 for v in done.values() if v is None))
for name, v in vals[:6] + vals[-6:]: print(f"{name[:38]:38} reach {v['reach']:.2f} blocks {v['blocks']:4} p90 {v['p90']} median {v['median']} <110 {v['under110']} crossings {v['crossings']:3} big {v['bigKm']:.2f} km parking {len(v['parking'])}")
import statistics
p = [v['p90'] for v in out.values() if v['p90']]; print('p90 block length: quartiles', statistics.quantiles(p, n=4), 'share under 190 m', round(sum(1 for x in p if x <= 190) / len(p), 2))
