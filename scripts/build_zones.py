"""Zones, a data-driven attraction ("jobs") surface, and road travel times.
1. OpenStreetMap land use and workplaces -> features per ~540 m cell.
2. Attraction surface: non-negative regression of real weekday-morning station exits on those features
   (a "direct ridership model", e.g. Cervero 2006; Kuby et al. 2004; Gutierrez et al. 2011).
3. Zones of 5x5 cells (~2.7 km). 4. Peak road time, distance and the main road corridors used between
   every pair of zones: shortest paths on the OpenStreetMap major-road network.
Outputs research/zones.json and cities/bengaluru/skim.bin.   Run:  python3 build_zones.py
"""
import json, math, os, heapq, struct, sys
import numpy as np
from scipy.optimize import nnls
from shapely.geometry import Polygon, Point
from shapely.prepared import prep
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research')
G = json.load(open(f'{B}/popgrid.json')); rows, cols, dy, dx, N, W = G['rows'], G['cols'], G['dy'], G['dx'], G['north'], G['west']
pop = np.array(G['cells'], float).reshape(rows, cols)
KY, KX = 110.574, 111.320*math.cos(math.radians(12.97))
def km(a, b, c, d): return math.hypot((a-c)*KY, (b-d)*KX)
cellkm2 = dy*KY*dx*KX
def rc(lat, lon): return int((N-lat)/dy), int((lon-W)/dx)
def osm(n): return json.load(open(f'{B}/osm/{n}.json'))['elements']

# ---------------------------------------------------------------- 1. features per cell
F = {k: np.zeros((rows, cols)) for k in ['commercial', 'industrial', 'office', 'shop', 'edu', 'health', 'industry', 'terminal', 'hub']}
for e in osm('landuse'):
    if e['type'] != 'way' or len(e.get('geometry', [])) < 4: continue
    kind = 'industrial' if e['tags']['landuse'] == 'industrial' else 'commercial'
    try: poly = Polygon([(p['lon'], p['lat']) for p in e['geometry']]).buffer(0)
    except Exception: continue
    if poly.is_empty: continue
    minx, miny, maxx, maxy = poly.bounds; pp = prep(poly); sub = 3
    r0, c0 = rc(maxy, minx); r1, c1 = rc(miny, maxx)
    for r in range(max(0, r0), min(rows-1, r1)+1):
        for c in range(max(0, c0), min(cols-1, c1)+1):
            hit = sum(pp.contains(Point(W+(c+(i+.5)/sub)*dx, N-(r+(j+.5)/sub)*dy)) for i in range(sub) for j in range(sub))
            F[kind][r, c] += hit/sub/sub*cellkm2   # km2 of that land use in the cell
for name in ['office', 'shop', 'edu', 'health', 'industry', 'terminals']:
    key = 'terminal' if name == 'terminals' else name
    for e in osm(name):
        la = e.get('lat') or e.get('center', {}).get('lat'); lo = e.get('lon') or e.get('center', {}).get('lon')
        if la is None: continue
        r, c = rc(la, lo)
        if 0 <= r < rows and 0 <= c < cols: F[key][r, c] += 1
# the author's hand list of work areas stays in as one more feature (a prior); the regression decides its weight
PACK = f'{B}/../cities/bengaluru'; D = json.load(open(f'{PACK}/data.json'))
for hb in D['jobs']:
    r0, c0 = rc(hb['lat'], hb['lng']); rr = int(hb['r']*3/0.55)+1; tmp = []; s = 0
    for r in range(r0-rr, r0+rr+1):
        for c in range(c0-rr, c0+rr+1):
            if 0 <= r < rows and 0 <= c < cols:
                w = math.exp(-(km(hb['lat'], hb['lng'], N-(r+.5)*dy, W+(c+.5)*dx)/hb['r'])**2)
                if w > 0.01: tmp.append((r, c, w)); s += w
    for r, c, w in tmp: F['hub'][r, c] += hb['jobs']*w/s
F['pop'] = pop
# OpenStreetMap tags tech parks and factory estates both as "industrial". They draw very different numbers of metro riders,
# so split them: industrial land with offices mapped inside or next to the cell counts as a tech park.
from scipy.ndimage import maximum_filter
has_office = maximum_filter(F['office'], size=3) >= 2
F['techpark'] = F['industrial']*has_office; F['factory'] = F['industrial']*(~has_office); del F['industrial']
print('feature totals', {k: round(float(v.sum()), 1) for k, v in F.items()})

# ---------------------------------------------------------------- 2. attraction surface from real morning exits
obs = D['ridership']['stations']; st = {}
for L in D['lines']:
    if L['cat'] == 'open':
        for s in L['stations']:
            if s['name'] in obs: st[s['name']] = (s['lat'], s['lng'])
names = sorted(st); feats = ['commercial', 'techpark', 'factory', 'office', 'shop', 'edu', 'health', 'industry', 'terminal', 'hub', 'pop']
def catch(lat, lng, arr, scale=0.8):
    r0, c0 = rc(lat, lng); tot = 0
    for r in range(r0-4, r0+5):
        for c in range(c0-4, c0+5):
            if 0 <= r < rows and 0 <= c < cols: tot += arr[r, c]*math.exp(-(km(lat, lng, N-(r+.5)*dy, W+(c+.5)*dx)/scale)**2)
    return tot
X = np.array([[catch(*st[n], F[f]) for f in feats] for n in names])
am_exit = np.array([sum(obs[n]['he'][7:11]) for n in names], float); am_board = np.array([sum(obs[n]['hb'][7:11]) for n in names], float)
sc = X.max(axis=0); sc[sc == 0] = 1
coef, _ = nnls(X/sc, am_exit); pred = (X/sc) @ coef
r2 = 1-((am_exit-pred)**2).sum()/((am_exit-am_exit.mean())**2).sum()
print('attraction model: R2 on morning exits', round(r2, 3)); wts = dict(zip(feats, coef/sc))
for f in feats: print(f'   {f:11} weight {wts[f]:.4g}   share of fitted total {coef[feats.index(f)]*(X/sc)[:, feats.index(f)].sum()/pred.sum():.2f}')
only_hub = np.polyfit(X[:, feats.index("hub")], am_exit, 1); ph = np.polyval(only_hub, X[:, feats.index("hub")])
print('   for comparison, hand list alone: R2', round(1-((am_exit-ph)**2).sum()/((am_exit-am_exit.mean())**2).sum(), 3))
rp = np.corrcoef(X[:, feats.index('pop')], am_board)[0, 1]**2; print('   people vs morning boardings: R2', round(rp, 3))
attr = sum(wts[f]*F[f] for f in feats)
LOCAL_SHARE = 0.5   # half of all trip ends (shops, schools, services, informal and farm work) follow where people live; half follow the fitted work-area surface
# Control totals by region, as in standard practice: the fitted surface only shapes where jobs are INSIDE each region.
# Without this, large far-out industrial estates would pull in more workers than live anywhere near them.
rr_, cc_ = np.mgrid[0:rows, 0:cols]; dcen = np.hypot((N-(rr_+.5)*dy-12.9716)*KY, (W+(cc_+.5)*dx-77.5946)*KX)
jobs = np.zeros((rows, cols))
# The fitted surface can only learn from places that have stations today. Large campuses that OpenStreetMap maps as one
# polygon with few offices inside (Electronic City, the Outer Ring Road tech parks, factory estates in outer towns) come out too small.
# So 35% of the work-area surface follows the hand list of known work areas ("jobs" in data.json, an estimate).
HUB_SHARE = 0.35
# Jobs per resident by region, from the base year of the city's transport model (Comprehensive Mobility Plan draft 2019, Annex 3.1 Table 5):
# city (BBMP) 0.48; the planning area around it 0.77 (industrial estates and tech parks at the edge); the rest of the region 0.53.
city = np.array(json.load(open(f'{B}/city_cells.json')), bool).reshape(rows, cols)
for m, per in [(city, 0.48), (~city & (dcen < 22), 0.77), (~city & (dcen >= 22), 0.53)]:
    tj = per*pop[m].sum()
    if attr[m].sum() > 0:
        shape = (1-HUB_SHARE)*attr[m]/attr[m].sum() + HUB_SHARE*F['hub'][m]/max(1, F['hub'][m].sum())
        jobs[m] = shape*tj*(1-LOCAL_SHARE) + LOCAL_SHARE*tj*pop[m]/pop[m].sum()
    print(f'   region: people {pop[m].sum()/1e6:.2f} M, jobs {jobs[m].sum()/1e6:.2f} M')
print('jobs total', round(jobs.sum()), 'max cell', round(jobs.max()))

# ---------------------------------------------------------------- 3. zones
ZS = 5; zones = []; cell_zone = np.full((rows, cols), -1, int)
def add_zone(r0, r1, c0, c1):
    p = pop[r0:r1, c0:c1]; q = jobs[r0:r1, c0:c1]
    if p.sum() < 2500 and q.sum() < 1500: return
    w = p+q; rr, cc = np.mgrid[r0:r1, c0:c1]
    lat = N-((rr+.5)*w).sum()/w.sum()*dy; lng = W+((cc+.5)*w).sum()/w.sum()*dx
    cell_zone[r0:r1, c0:c1] = len(zones); zones.append([round(float(lat), 5), round(float(lng), 5), round(float(p.sum())), round(float(q.sum()))])
# about 2.7 km zones in and near the city, about 5.4 km zones in the countryside (more than 24 km from the centre)
for i in range(rows//(2*ZS)):
    for j in range(cols//(2*ZS)):
        r0, c0 = i*2*ZS, j*2*ZS
        if km(N-(r0+ZS)*dy, W+(c0+ZS)*dx, 12.9716, 77.5946) > 24: add_zone(r0, r0+2*ZS, c0, c0+2*ZS)
        else:
            for a in (0, ZS):
                for b_ in (0, ZS): add_zone(r0+a, r0+a+ZS, c0+b_, c0+b_+ZS)
Z = len(zones); print('zones', Z, 'people in zones', sum(z[2] for z in zones), 'of', round(pop.sum()), 'jobs in zones', sum(z[3] for z in zones))

# ---------------------------------------------------------------- 4. road network skim
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra, connected_components
SPEED = {'motorway': 48, 'trunk': 24, 'primary': 19, 'secondary': 16}   # peak km/h in the built-up city; scaled below
def density(lat, lng):
    r, c = rc(lat, lng); return pop[r, c]/cellkm2 if 0 <= r < rows and 0 <= c < cols else 0
# corridors: a fine grid of cells that the corridor lines pass through
corr = D['corridors']; cgrid = {}
for ci, c in enumerate(corr):
    p = c['path']
    for a, b_ in zip(p, p[1:]):
        n = max(1, int(km(a[0], a[1], b_[0], b_[1])/0.04))
        for k in range(n+1):
            la, lo = a[0]+(b_[0]-a[0])*k/n, a[1]+(b_[1]-a[1])*k/n
            for da in (-1, 0, 1):
                for db in (-1, 0, 1): cgrid.setdefault((int(la/0.0006)+da, int(lo/0.0006)+db), ci)
# junctions = points shared by two or more roads, or road ends. Edges run junction to junction.
ways = [(e['tags']['highway'].replace('_link', ''), [(round(p['lat'], 5), round(p['lon'], 5)) for p in e.get('geometry') or []]) for e in osm('roads')]
cnt = {}
for cls, g in ways:
    for i, p in enumerate(g): cnt[p] = cnt.get(p, 0)+(2 if i in (0, len(g)-1) else 1)
nodes = {}; coords = []; E = {}
def nid(p):
    if p not in nodes: nodes[p] = len(coords); coords.append(p)
    return nodes[p]
for cls, g in ways:
    if len(g) < 2: continue
    start = 0; t = d = 0.0; ck = {}
    for i in range(1, len(g)):
        a, b_ = g[i-1], g[i]; dd = km(a[0], a[1], b_[0], b_[1]); mid = ((a[0]+b_[0])/2, (a[1]+b_[1])/2)
        v = SPEED[cls]*(1 if density(*mid) > 3000 else 1.75); t += dd/v*60; d += dd
        c = cgrid.get((int(mid[0]/0.0006), int(mid[1]/0.0006)), -1)
        if c >= 0: ck[c] = ck.get(c, 0)+dd
        if cnt[b_] >= 2 or i == len(g)-1:
            u, w = nid(g[start]), nid(b_)
            if u != w:
                key = (min(u, w), max(u, w))
                if key not in E or t < E[key][0]: E[key] = (t, d, ck)
            start = i; t = d = 0.0; ck = {}
n = len(coords); ii = [k[0] for k in E]+[k[1] for k in E]; jj = [k[1] for k in E]+[k[0] for k in E]; tt = [v[0] for v in E.values()]*2
Gr = csr_matrix((tt, (ii, jj)), shape=(n, n)); ncomp, lab = connected_components(Gr, directed=False); big = np.bincount(lab).argmax()
print('road junctions', n, 'edges', len(E), 'largest connected piece', int((lab == big).sum()))
ckm = [0]*len(corr)
for t_, d_, ck in E.values():
    for c, k in ck.items(): ckm[c] += k
print('corridor km matched on the road network:', ' '.join(f"{c['id']}:{ckm[k]:.0f}/{c['km']:.0f}" for k, c in enumerate(corr)))
bucket = {}
for i, (la, lo) in enumerate(coords):
    if lab[i] == big: bucket.setdefault((int(la/0.02), int(lo/0.02)), []).append(i)
LOCAL = 14.0; zn = []; zacc = []
for la, lo, _, _ in zones:
    best, bd = None, 1e9
    for R in range(1, 9):
        for a in range(-R, R+1):
            for b_ in range(-R, R+1):
                for i in bucket.get((int(la/0.02)+a, int(lo/0.02)+b_), []):
                    dd = km(la, lo, *coords[i])
                    if dd < bd: bd, best = dd, i
        if best is not None and bd < R*2.0: break
    zn.append(best); zacc.append(bd*1.3/LOCAL*60+2)   # minutes to reach the main road at local-street speed, incl. 2 min to start
uniq = sorted(set(zn)); dist, pred = dijkstra(Gr, directed=False, indices=uniq, return_predecessors=True); row = {u: k for k, u in enumerate(uniq)}
T = np.zeros((Z, Z), np.float32); Dk = np.zeros((Z, Z), np.float32); C1 = np.full((Z, Z), 0xFFFF, np.uint16); C2 = np.full((Z, Z), 0xFFFF, np.uint16)
cache = {}
for o in range(Z):
    pr = pred[row[zn[o]]]; dr = dist[row[zn[o]]]
    for z in range(Z):
        if z == o: T[o, z] = zacc[o]; Dk[o, z] = 0.9; continue
        key = (zn[o], zn[z])
        if key not in cache:
            u = zn[z]; dk = 0.0; ck = {}
            while u != zn[o] and pr[u] >= 0:
                p = int(pr[u]); e = E[(min(p, u), max(p, u))]; dk += e[1]
                for c, k in e[2].items(): ck[c] = ck.get(c, 0)+k
                u = p
            top = [(c, k) for c, k in sorted(ck.items(), key=lambda x: -x[1])[:2] if k >= 0.8]
            cache[key] = (dk, top)
        dk, top = cache[key]; crow = km(zones[o][0], zones[o][1], zones[z][0], zones[z][1])
        T[o, z] = dr[zn[z]]+zacc[o]+zacc[z]; Dk[o, z] = max(crow, dk+(zacc[o]+zacc[z]-4)*LOCAL/60)
        if len(top) > 0: C1[o, z] = (top[0][0] << 11) | min(2047, round(top[0][1]*20))
        if len(top) > 1: C2[o, z] = (top[1][0] << 11) | min(2047, round(top[1][1]*20))
    cache.clear()
T = (T+T.T)/2; Dk = (Dk+Dk.T)/2
P = np.array([z[2] for z in zones], float); J = np.array([z[3] for z in zones], float)
core = np.array([km(z[0], z[1], 12.9716, 77.5946) < 14 for z in zones])
m = np.outer(P*core, J*core); np.fill_diagonal(m, 0); m = m*np.exp(-0.08*T)
print('before scaling: trip-weighted road speed inside 14 km of the centre', round(float((m*Dk).sum()/(m*T).sum()*60), 1), 'km/h')
target = 18.2; f = float((m*Dk).sum()/(m*T).sum()*60)/target; T *= f     # Bengaluru Traffic Police ASTraM 2025 peak average
print('speed scale factor', round(1/f, 3), '-> 18.2 km/h. mean time', round(float(T.mean()), 1), 'min; max', round(float(T.max())))
json.dump(dict(n=Z, zs=ZS, zones=zones, cell_zone=cell_zone.flatten().tolist(), jobs=[int(round(v)) for v in jobs.flatten()],
               attraction=dict(r2=round(float(r2), 3), weights={f: float(wts[f]) for f in feats}, r2_people=round(float(rp), 3)), speed_scale=round(1/f, 3)), open(f'{B}/zones.json', 'w'))
with open(f'{PACK}/skim.bin', 'wb') as fh:
    fh.write(struct.pack('<4sI', b'MLSK', Z)); fh.write(np.minimum(65535, np.round(T*20)).astype('<u2').tobytes()); fh.write(np.minimum(65535, np.round(Dk*50)).astype('<u2').tobytes()); fh.write(C1.astype('<u2').tobytes()); fh.write(C2.astype('<u2').tobytes())
print('wrote zones.json and skim.bin', os.path.getsize(f'{PACK}/skim.bin')//1024, 'KB')
