"""Population grid (about 540 m cells) for the model: the city in 2026, where it grew since 2011, and the projection to 2051.
All numbers and sources: research/population.md.

Base year 2026
  Inside the old city boundary (BBMP, now the Greater Bengaluru Authority area): Census 2011 by ward (198 wards, table on Wikipedia;
  ward shapes by DataMeet, CC BY-SA 2.5 IN), moved to 2026 in three steps:
    1. each assembly constituency grows as fast as its voter list grew from 2013 to 2023 (Election Commission reports),
       less 1.2 points a year, because voter lists grow faster than people (Karnataka: voters +2.0% a year, people +0.8%);
    2. inside a constituency, a ward keeps part of its own 2001-11 trend, within limits;
    3. all wards are scaled to the city total of 12.2 million (state statistics office 11.6 million for 2025, water board series
       11.9 million, UN 2025 city cluster 13.2 million on a larger area; central value 12.0 million for 2025, +1.6% a year).
  Inside a ward, people are placed by the Meta/CIESIN settlement grid (HRSL v1.5, CC BY 4.0).
  Outside the city boundary: the settlement grid, fitted district by district (see the code below).
Growth shares
  Each cell's share of the region's growth = its growth from 2011 to 2026 (the "share of growth" method for small areas,
  Smith, Tayman and Swanson 2001). Shares outside the city boundary are raised so that half of future growth falls there,
  as in the central projection (city +3.9 million, rest of the region +4.1 million by 2051).
Output: research/popgrid.json    Run from scripts/:  python3 build_pop.py"""
import json, re, os, math, csv, difflib
from shapely.geometry import shape, Point
from shapely.strtree import STRtree
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research')

CITY_2026 = 12_200_000     # old BBMP area
DRIFT = 0.012              # voter lists grow this much faster a year than people
YEARS = 15                 # 2011 to 2026
OUT_SHARE = 0.5            # share of future growth outside the city boundary
# growth of the whole region against 2026, from the three paths in research/population.md section 7 (Bengaluru Metropolitan Region)
PROJ = {'low': [[2026, 0], [2031, 0.060], [2041, 0.173], [2051, 0.258]], 'central': [[2026, 0], [2031, 0.104], [2041, 0.307], [2051, 0.486]], 'high': [[2026, 0], [2031, 0.126], [2041, 0.429], [2051, 0.755]]}

# ---- wards: Census 2001 and 2011, area, assembly constituency
w = json.load(open(R+'/wp_List_of_wards_in_Bangalore_(2010-2020).json'))['parse']['wikitext']['*']
tbl = w[w.find('{|'):]; tbl = tbl[:tbl.find('\n|}')]
def clean(c):
    c = re.sub(r'<ref[^>]*?/>|<ref.*?</ref>', '', c, flags=re.S); c = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', c)
    c = re.sub(r'\{\{[^}]*\}\}', '', c); c = re.sub(r"^[^|]*\|(?!\|)", '', c) if re.match(r'^\s*(style|align|data-sort)[^|]*\|', c) else c
    return c.strip()
num = lambda s: float(re.sub(r'[^\d.\-]', '', s) or 0)
wards = {}
for row in tbl.split('\n|-')[1:]:
    cells = [clean(c) for c in re.split(r'\n\||\|\|', row)[1:]]
    if len(cells) < 12 or not re.match(r'^\d+$', cells[0]): continue
    wards[int(cells[0])] = dict(name=cells[1], ac=cells[4], area=max(num(cells[6]), 0.05), p01=num(cells[8]), p11=num(cells[9]), g=num(cells[12]))
print('wards', len(wards), ' Census 2011', round(sum(v['p11'] for v in wards.values())), ' Census 2001', round(sum(v['p01'] for v in wards.values())))

# ---- voters by assembly constituency, 2013 and 2023 -> growth of people a year
norm = lambda s: re.sub(r'[^a-z]', '', s.lower().replace('(sc)', ''))
el = {norm(r['ac_name']): (r['ac_name'], int(r['electors_2013']), int(r['electors_2023'])) for r in csv.DictReader(open(R+'/ac_electors.csv'))}
ALIAS = {'krishnarajapuram': 'krpura'}
def rate(ac):
    k = ALIAS.get(norm(ac), norm(ac)); m = k if k in el else (difflib.get_close_matches(k, list(el), 1, 0.75) or [None])[0]
    if not m: raise SystemExit('no voter data for constituency '+ac)
    return max(0.0, (el[m][2]/el[m][1])**0.1 - 1 - DRIFT)
acs = {}
for v in wards.values(): acs.setdefault(v['ac'], []).append(v)
def place(scale):
    """ward populations for 2026 when every constituency's growth factor is multiplied by "scale"; returns the city total"""
    for ac, ws in acs.items():
        a = rate(ac); F = (1+a)**YEARS*scale; tot = sum(x['p11'] for x in ws)
        # inside the constituency a ward keeps part of its own 2001-11 trend, but stays within 0.75 to 1.6 times the constituency's growth
        for x in ws: g = max(-0.3, min(x['g'], 400)/100); x['rel'] = min(1.7, (1+g)**0.6)
        m = sum(x['p11']*x['rel'] for x in ws)/tot
        for x in ws: x['rel'] = max(0.75, min(1.6, x['rel']/m))
        m = sum(x['p11']*x['rel'] for x in ws)/tot
        # very dense wards have little room: the growth of a ward fades out between 30,000 and 100,000 people per km2 (2011 density);
        # what they cannot take goes to the less dense wards of the same constituency
        for x in ws:
            d = x['p11']/x['area']; damp = max(0.0, min(1.0, (100000-d)/70000)); f = F*x['rel']/m
            x['p26'] = x['p11']*(1+(f-1)*damp if f > 1 else f); x['rate'] = a
        short = tot*F-sum(x['p26'] for x in ws); roomy = [x for x in ws if x['p11']/x['area'] < 30000]
        if short > 0 and roomy:
            rt = sum(x['p26'] for x in roomy)
            for x in roomy: x['p26'] += short*x['p26']/rt
    return sum(v['p26'] for v in wards.values())
# the voter lists give the pattern; the city total comes from the population estimates: find the common factor that meets it
lo, hi = 0.8, 1.5
for _ in range(40):
    k_ = (lo+hi)/2
    if place(k_) < CITY_2026: lo = k_
    else: hi = k_
place(k_)
print('city 2026', round(sum(v['p26'] for v in wards.values())), ' scale after the voter-list step', round(k_, 3))
ring_of = lambda v: 'grew' if v['p26'] > v['p11']*1.6 else 'slow' if v['p26'] < v['p11']*1.15 else 'mid'
for nm in ('grew', 'mid', 'slow'):
    ws = [v for v in wards.values() if ring_of(v) == nm]; print(f'  wards {nm:5} {len(ws):3}  2011 {sum(x["p11"] for x in ws)/1e6:.2f} M -> 2026 {sum(x["p26"] for x in ws)/1e6:.2f} M')
top = sorted(wards.values(), key=lambda v: -v['p26']/v['area'])[:4]; print('  densest wards 2026:', [(v['name'], round(v['p26']/v['area'])) for v in top])
fast = sorted(acs.items(), key=lambda kv: -sum(x['p26'] for x in kv[1])/sum(x['p11'] for x in kv[1]))
print('  fastest constituencies 2011-26:', [(a, round(sum(x['p26'] for x in ws)/sum(x['p11'] for x in ws), 2)) for a, ws in fast[:5]], ' slowest:', [(a, round(sum(x['p26'] for x in ws)/sum(x['p11'] for x in ws), 2)) for a, ws in fast[-4:]])

# ---- ward shapes -> grid cells
geo = json.load(open(R+'/bbmp_old.geojson'))['features']
polys = []; meta = []
for f in geo:
    n = int(f['properties']['WARD_NO'])
    if n in wards: polys.append(shape(f['geometry']).buffer(0)); meta.append(n)
tree = STRtree(polys)
h = json.load(open(R+'/popgrid_hrsl.json')); rows, cols, dy, dx, N, W = h['rows'], h['cols'], h['dy'], h['dx'], h['north'], h['west']
nc = rows*cols; cells = [0.0]*nc; base11 = [0.0]*nc; owner = [None]*nc; count = {}
for r in range(rows):
    for c in range(cols):
        p = Point(W+(c+.5)*dx, N-(r+.5)*dy)
        for i in tree.query(p):
            if polys[i].contains(p): owner[r*cols+c] = meta[i]; count[meta[i]] = count.get(meta[i], 0)+1; break
miss = [n for n in meta if n not in count]
wsum = {}
for k in range(nc):
    n = owner[k]
    if n: wsum[n] = wsum.get(n, 0)+h['cells'][k]
for k in range(nc):
    n = owner[k]
    if n:
        eps = 0.25*wsum[n]/count[n]+1  # keeps some people in cells the satellite grid missed
        share = (h['cells'][k]+eps)/(wsum[n]+eps*count[n]); cells[k] = wards[n]['p26']*share; base11[k] = wards[n]['p11']*share
for n in miss:   # wards too small to own a cell centre: add to the nearest cell
    cpt = polys[meta.index(n)].centroid; k = int((N-cpt.y)/dy)*cols+int((cpt.x-W)/dx); cells[k] += wards[n]['p26']; base11[k] += wards[n]['p11']; owner[k] = owner[k] or n

# ---- outside the city boundary: the settlement grid, fitted district by district (district shapes: OpenStreetMap, research/osm/districts.json).
# The grid's total for Bengaluru Urban district (13.1 million) agrees with the state estimate, but inside the district it puts too many people
# outside the city. So the part outside the city is scaled to the state figure. Other districts keep the grid's pattern, moved to 2026.
from shapely.geometry import LineString
from shapely.ops import polygonize, unary_union
dist = {}
for e in json.load(open(R+'/osm/districts.json'))['elements']:
    lines = [LineString([(q['lon'], q['lat']) for q in m['geometry']]) for m in e['members'] if m['type'] == 'way' and m.get('geometry')]
    dist[e['tags']['name']] = unary_union(list(polygonize(unary_union(lines))))
dnames = list(dist); dtree = STRtree([dist[n] for n in dnames])
# Bengaluru Urban district outside the city: 1.18 million in 2011. The state estimate for 2025 is 1.55 million, which assumes that the outskirts
# grew slower than the city. The voter lists of the edge constituencies show the opposite (+50% to +65% in ten years). The same voter-list method
# as inside the city gives about 2.0 million for 2026. 1.9 million is used.
BUD_OUT_2026 = 1_900_000
NORTH_2026 = 1_150_000     # Bengaluru North (was Bengaluru Rural) district: 0.99 million in 2011, about +18% by 2026; 98% of it is on the map
MOVE = {'Bengaluru South': 1.03, 'Krishnagiri': 1.12}   # the grid is from about 2019; other districts x 1.05
# growth a year since 2011 from the voter list of the nearest constituency of the same district (no constituency boundary file is used)
SEATS = {'Bengaluru Urban': [('Yelahanka', 13.16, 77.56), ('Byatarayanapura', 13.13, 77.66), ('K.R. Pura', 13.03, 77.74), ('Mahadevapura (SC)', 12.93, 77.77), ('Anekal (SC)', 12.76, 77.70), ('Bangalore South', 12.83, 77.55), ('Yeshvanthapura', 12.94, 77.43), ('Dasarahalli', 13.07, 77.47)],
         'Bengaluru North': [('Hosakote', 13.07, 77.80), ('Devanahalli (SC)', 13.25, 77.71), ('Doddaballapur', 13.29, 77.54), ('Nelamangala (SC)', 13.10, 77.39)],
         'Bengaluru South': [('Magadi', 12.96, 77.22), ('Ramanagaram', 12.72, 77.28), ('Kanakapura', 12.55, 77.42), ('Channapatna', 12.65, 77.21)]}
OTHER_RATE = {'Krishnagiri': 0.015}   # Hosur side; other districts 0.8% a year (the state average). No voter data was collected for them
cell_km2 = dy*110.574*dx*111.32*math.cos(math.radians(12.97)); cap = 20000*cell_km2; outside = {}; dcell = {}
for k in range(nc):
    if owner[k]: continue
    r, c = divmod(k, cols); p = Point(W+(c+.5)*dx, N-(r+.5)*dy); d = None
    for i in dtree.query(p):
        if dist[dnames[i]].contains(p): d = dnames[i]; break
    d = d or 'Bengaluru Urban'; dcell[k] = d; outside.setdefault(d, []).append(k); cells[k] = min(h['cells'][k], cap)   # a cell outside the city holds at most 20,000 people per km2
for d, ks in outside.items():
    tot = sum(cells[k] for k in ks); f = BUD_OUT_2026/tot if d == 'Bengaluru Urban' else NORTH_2026/tot if d == 'Bengaluru North' else MOVE.get(d, 1.05)
    for k in ks:
        cells[k] *= f; r, c = divmod(k, cols); la, lo = N-(r+.5)*dy, W+(c+.5)*dx
        a = max(0.003, rate(min(SEATS[d], key=lambda t: (t[1]-la)**2+((t[2]-lo)*0.974)**2)[0])) if d in SEATS else OTHER_RATE.get(d, 0.008)
        base11[k] = cells[k]/(1+a)**YEARS
    print(f'  outside the city, {d:16} grid {tot/1e6:5.2f} M  x {f:.2f} -> {sum(cells[k] for k in ks)/1e6:5.2f} M in 2026 ({sum(base11[k] for k in ks)/1e6:.2f} M in 2011)')

# ---- growth shares: where the growth of 2011-26 went
g = [max(0.0, cells[k]-base11[k]) for k in range(nc)]
gin = sum(g[k] for k in range(nc) if owner[k]); gout = sum(g)-gin; boost = OUT_SHARE/(1-OUT_SHARE)*gin/gout
print(f'growth 2011-26: city {gin/1e6:.2f} M, outside {gout/1e6:.2f} M (outside share {gout/(gin+gout):.0%}); outside shares x {boost:.2f} for a {OUT_SHARE:.0%} share of future growth')
g = [g[k]*(1 if owner[k] else boost) for k in range(nc)]; gs = sum(g)
json.dump([1 if owner[k] else 0 for k in range(nc)], open(R+'/city_cells.json', 'w'))   # which cells are inside the city boundary (used by build_zones.py)
out = dict(north=N, west=W, dy=dy, dx=dx, rows=rows, cols=cols, cells=[round(v) for v in cells], g=[round(v/gs*1e7) for v in g], proj=PROJ,
           base=dict(year=2026, city=round(sum(cells[k] for k in range(nc) if owner[k])), districts={d: round(sum(cells[k] for k in ks)) for d, ks in outside.items()}, city2011=round(sum(v['p11'] for v in wards.values()))))
json.dump(out, open(R+'/popgrid.json', 'w'))
print('grid total', round(sum(out['cells'])), out['base'])
def at(lat, lon, arr):
    r = int((N-lat)/dy); c = int((lon-W)/dx); return sum(arr[(r+a)*cols+c+b] for a in (-1, 0, 1) for b in (-1, 0, 1))
print('people within about 800 m, 2011 -> 2026, and share of future growth (per 1000):')
for n, la, lo in [('Majestic', 12.9757, 77.5729), ('Shivajinagar', 12.9838, 77.602), ('Jayanagar', 12.9295, 77.5801), ('Koramangala', 12.9352, 77.6245), ('HSR', 12.9165, 77.6331), ('Marathahalli', 12.9565, 77.701),
                  ('Bellandur', 12.9278, 77.6804), ('Whitefield', 12.9957, 77.7579), ('Ecity', 12.8464, 77.6712), ('Yelahanka', 13.1018, 77.6002), ('Kengeri', 12.9146, 77.4876), ('Hoskote', 13.0707, 77.798),
                  ('Nelamangala', 13.098, 77.392), ('Tumakuru', 13.3409, 77.101), ('Devanahalli', 13.2484, 77.7134), ('Sarjapur', 12.8601, 77.7861)]:
    print(f'  {n:13} {round(at(la, lo, base11)):7} -> {round(at(la, lo, cells)):7}   {at(la, lo, g)/gs*1000:5.2f}')
