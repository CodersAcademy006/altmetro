"""Pune zones, jobs surface and road table from real data. Run:  python3 scripts/pune_zones.py <folder with roads/landuse/pois .json from pune_osm.py>
REAL: people (Meta/CIESIN HRSL, research/pune/popgrid.json), roads and workplaces (OpenStreetMap).
SOURCED: jobs per resident (CMP, October 2024).
ASSUMED: how many jobs each workplace feature stands for, peak speeds by road class. No counts exist to fit them."""
import json, math, os, sys
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra, connected_components
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research', 'pune'); SRC = sys.argv[1]
G = json.load(open(f'{R}/popgrid.json')); rows, cols, dy, dx, N, W = (G[k] for k in ['rows', 'cols', 'dy', 'dx', 'north', 'west'])
pop = np.array(G['cells'], float).reshape(rows, cols); KY, KX = 110.574, 111.320*math.cos(math.radians(18.53))
def km(a, b, c, d): return math.hypot((a-c)*KY, (b-d)*KX)
def rc(la, lo): return int((N-la)/dy), int((lo-W)/dx)
def osm(n): d = json.load(open(f'{SRC}/{n}.json')); return d['elements'], d['timestamp']
attr = np.zeros((rows, cols))
def add(la, lo, v):
    r, c = rc(la, lo)
    if 0 <= r < rows and 0 <= c < cols: attr[r, c] += v
pois, stamp = osm('pois')
for e in pois:
    t = e['tags']; add(e['lat'], e['lon'], 30 if 'office' in t else 40 if ('industrial' in t or t.get('man_made') == 'works') else 20 if t.get('amenity') in ('college', 'university', 'hospital') else 8 if t.get('amenity') in ('school', 'clinic') else 5)
for e in osm('landuse')[0]:   # each corner of a land use outline adds a share, so large estates weigh more
    g = e['geometry']; la = [p['lat'] for p in g]; lo = [p['lon'] for p in g]
    area = (max(la)-min(la))*KY*(max(lo)-min(lo))*KX*0.6; total = area*(5000 if e['tags']['landuse'] == 'industrial' else 8000)
    for p in g: add(p['lat'], p['lon'], total/len(g))
JOBS_PER_PERSON, LOCAL_SHARE = 0.44, 0.5   # 45.69 lakh jobs / 103.78 lakh people, CMP 2024 tables 2-66 and 2-69
tj = JOBS_PER_PERSON*pop.sum(); jobs = LOCAL_SHARE*tj*pop/pop.sum() + (1-LOCAL_SHARE)*tj*attr/attr.sum()
# ZS: zone size in population cells of about 540 m
ZS = int(os.environ.get('ZS', 5)); zones = []; cell_zone = np.full((rows, cols), -1, int); rr, cc = np.mgrid[0:rows, 0:cols]
for r0 in range(0, rows, ZS):
    for c0 in range(0, cols, ZS):
        s = (slice(r0, r0+ZS), slice(c0, c0+ZS)); w = pop[s]+jobs[s]
        if pop[s].sum() < 100*ZS*ZS and jobs[s].sum() < 60*ZS*ZS: continue
        cell_zone[s] = len(zones); zones.append([round(float(N-((rr[s]+.5)*w).sum()/w.sum()*dy), 5), round(float(W+((cc[s]+.5)*w).sum()/w.sum()*dx), 5), round(float(pop[s].sum())), round(float(jobs[s].sum()))])
Z = len(zones)
SPEED = {'motorway': 45, 'trunk': 24, 'primary': 20, 'secondary': 17}   # assumed peak km/h
nodes = {}; coords = []; E = {}
def nid(p):
    if p not in nodes: nodes[p] = len(coords); coords.append(p)
    return nodes[p]
for e in osm('roads')[0]:
    v = SPEED[e['tags']['highway'].replace('_link', '')]; g = [(round(p['lat'], 5), round(p['lon'], 5)) for p in e['geometry']]
    for a, b in zip(g, g[1:]):
        u, w, d = nid(a), nid(b), km(*a, *b)
        if u != w: E[(min(u, w), max(u, w))] = (d/v*60, d)
n = len(coords); i = [k[0] for k in E]; j = [k[1] for k in E]
mat = lambda x: csr_matrix(([v[x] for v in E.values()]*2, (i+j, j+i)), shape=(n, n))
Gt = mat(0); _, lab = connected_components(Gt, directed=False); big = np.flatnonzero(lab == np.bincount(lab).argmax())
xy = np.array(coords)[big]; near = []; acc = []
for la, lo, _, _ in zones:
    d = np.hypot((xy[:, 0]-la)*KY, (xy[:, 1]-lo)*KX); k = int(d.argmin()); near.append(int(big[k])); acc.append(float(d[k])*1.3/14*60+2)
# ---- counted roads: about 1.5 km each way of the mapped road nearest each count point (research/pune/corridors.json)
ways = [([(round(p['lat'], 5), round(p['lon'], 5)) for p in e['geometry']], e['tags']) for e in osm('roads')[0]]
corridors, on_edge = [], {}
for c in json.load(open(f'{R}/corridors.json')):
    at = c['at']; gap = lambda w: min(km(*at, *p) for p in w[0])
    best = min(ways, key=gap); assert gap(best) < 0.8, c['id']
    key = best[1].get('ref') or best[1].get('name'); same = [w for w in ways if w is best or (key and (w[1].get('ref') or w[1].get('name')) == key)]
    sub_e = {}
    for g, _ in same:
        for a, b in zip(g, g[1:]):
            if a != b and km(*at, *a) < 1.5 and km(*at, *b) < 1.5: sub_e[(nodes[a], nodes[b])] = km(*a, *b)
    ids = sorted({x for e in sub_e for x in e}); ix = {x: k for k, x in enumerate(ids)}
    G = csr_matrix(([*sub_e.values()]*2, ([ix[a] for a, b in sub_e]+[ix[b] for a, b in sub_e], [ix[b] for a, b in sub_e]+[ix[a] for a, b in sub_e])), shape=(len(ids), len(ids)))
    _, part = connected_components(G, directed=False); start = int(np.argmin([km(*at, *coords[x]) for x in ids]))
    far = lambda s: int(np.argmax(np.where(part == part[start], np.nan_to_num(dijkstra(G, indices=s), posinf=-1), -1)))
    a = far(start); d, pred = dijkstra(G, indices=a, return_predecessors=True); z = far(a); path = [z]
    while path[-1] != a: path.append(int(pred[path[-1]]))
    for u, v in sub_e: on_edge[(min(u, v), max(u, v))] = len(corridors)   # every piece, so both sides of a divided road count
    corridors.append(dict(id=c['id'], name=c['name'], volIn=c['volIn'], volOut=c['volOut'], q='C', note=c['note'], km=round(float(d[z]), 2), path=[list(coords[ids[k]]) for k in path], outer=False))
    print('corridor', c['id'], key, round(float(d[z]), 2), 'km')
json.dump(corridors, open(f'{R}/corridors_built.json', 'w'), separators=(',', ':'))
C1 = np.full((Z, Z), 0xFFFF, int); C2 = C1.copy()
T = np.zeros((Z, Z)); Dk = np.zeros((Z, Z))
for o in range(Z):
    t, pred = dijkstra(Gt, directed=False, indices=near[o], return_predecessors=True)
    dist = {near[o]: 0.0}
    def along(u):
        path = []
        while u not in dist: path.append(u); u = int(pred[u])
        for v in reversed(path): p = int(pred[v]); dist[v] = dist[p]+E[(min(p, v), max(p, v))][1]
        return dist[path[0]] if path else dist[u]
    for z in range(Z):
        if z == o: T[o, z] = acc[o]; Dk[o, z] = 0.9; continue
        u, hit = near[z], {}
        along(u)
        while u != near[o]:
            p = int(pred[u]); e = (min(p, u), max(p, u))
            if e in on_edge: hit[on_edge[e]] = hit.get(on_edge[e], 0)+E[e][1]
            u = p
        main = sorted(hit, key=hit.get, reverse=True)[:2]
        pack = lambda i: (i << 11) | min(2047, round(hit[i]*20))   # road number and km on it, as src/model.js reads them
        if main: C1[o, z] = pack(main[0])
        if len(main) > 1: C2[o, z] = pack(main[1])
        T[o, z] = t[near[z]]+acc[o]+acc[z]; Dk[o, z] = max(km(*zones[o][:2], *zones[z][:2]), along(near[z])+(acc[o]+acc[z]-4)*14/60)
T = (T+T.T)/2; Dk = (Dk+Dk.T)/2
assert np.isfinite(T).all()
with open(f'{R}/skim.bin', 'wb') as f:
    f.write(b'MLSK'+np.uint32(Z).tobytes()); f.write(np.minimum(65535, np.round(T*20)).astype('<u2').tobytes()); f.write(np.minimum(65535, np.round(Dk*50)).astype('<u2').tobytes()); f.write(C1.astype('<u2').tobytes()); f.write(C2.astype('<u2').tobytes())
json.dump(dict(osm_as_of=stamp, n=Z, zones=zones, cellZone=cell_zone.flatten().tolist(), jobs=[int(round(v)) for v in jobs.flatten()]), open(f'{R}/zones.json', 'w'), separators=(',', ':'))
print('zone pairs on a counted road', int((C1 != 0xFFFF).sum()), 'of', Z*Z)
print('people', round(pop.sum()), 'jobs', round(jobs.sum()), 'zones', Z, 'road nodes', n, 'in main network', len(big), 'mean peak min', round(float(T.mean()), 1))
