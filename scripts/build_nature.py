"""Cost to nature of building each line: trees and water bodies. Output: cities/bengaluru/nature.json
Water: OpenStreetMap (ODbL). Lakes, ponds, reservoirs and wetlands (areas) and streams, canals and storm water drains (lines)
within 600 m of a line. File research/osm/water.json, from the query research/osm/water.overpass that this script writes.
Trees: the official counts in research/nature.md where they exist, else a count for each km by how the line is built.
Run from scripts/:
  python3 build_nature.py query                                   # writes research/osm/water.overpass
  sh overpass.sh ../research/osm/water.overpass ../research/osm/water.json
  python3 build_nature.py                                         # writes cities/bengaluru/nature.json
"""
import json, math, os, sys
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research')
PACK = os.path.join(B, '..', 'cities', 'bengaluru')
D = json.load(open(os.path.join(PACK, 'data.json')))
LINES = [l for l in D['lines'] if l['cat'] != 'open']   # open lines are built: their cost to nature is in the past

def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 6371000*2*math.asin(math.sqrt(h))

def thin(p, tol):
    """keep a point only when it is more than tol metres from the last kept point (for the query only)"""
    out = [p[0]]
    for q in p[1:-1]:
        if hav(out[-1], q) > tol: out.append(q)
    return out + [p[-1]]

if len(sys.argv) > 1 and sys.argv[1] == 'query':
    coords = []
    for l in LINES: coords.append(','.join(f'{a:.5f},{b:.5f}' for a, b in thin(l['path'], 120)))
    K = '[~"^(natural|landuse|water|waterway)$"~"^(water|lake|pond|reservoir|tank|wetland|basin|river|stream|canal|drain)$"]'
    body = ''.join(f'way{K}(around:600,{c});relation{K}(around:600,{c});' for c in coords)
    open(os.path.join(B, 'osm', 'water.overpass'), 'w').write(f'[out:json][timeout:170];({body});out geom;\n')
    print('wrote research/osm/water.overpass for', len(LINES), 'lines'); sys.exit()

# ---------------------------------------------------------------- water
LAT0 = 13.0; KX = math.cos(math.radians(LAT0)) * 111320; KY = 110574
xy = lambda p: ((p[1] - 77.6) * KX, (p[0] - LAT0) * KY)
E = json.load(open(os.path.join(B, 'osm', 'water.json')))['elements']
SKIP_WATER = {'wastewater', 'catchment_area', 'swimming_pool', 'fountain', 'reflecting_pool'}
FLOWING = {'drain', 'river', 'stream', 'canal'}

FLOW_NAMES = {e['tags']['name'] for e in E if e.get('tags', {}).get('waterway') and e['tags'].get('name')}   # the water area of a named river or drain
FLOW_WORDS = ('thorai', 'kaluve', 'kaluva', 'drain', 'nala', 'valley', 'river', 'canal')
lakeish = lambda nm: bool(nm) and any(w in nm.lower() for w in ('lake', 'kere', 'tank', 'katte', 'pond'))
def kind(t):
    """lake (lakes, ponds, tanks, reservoirs), wetland, flow (a river or drain mapped as an area) or None"""
    nm = t.get('name') or ''
    if t.get('natural') == 'wetland': return 'wetland'
    if t.get('natural') == 'water':
        w = t.get('water')
        if w in SKIP_WATER: return None
        if w in FLOWING or (not lakeish(nm) and (nm in FLOW_NAMES or any(x in nm.lower() for x in FLOW_WORDS))): return 'flow'
        if w == 'basin' and not lakeish(nm): return None   # a storm water or rain water basin, not a lake
        return 'lake'
    if t.get('landuse') == 'reservoir' or (t.get('landuse') == 'basin' and lakeish(nm)): return 'lake'
    return None

def rings_of(e):
    if e['type'] == 'way':
        g = e.get('geometry') or []
        return [[xy((q['lat'], q['lon'])) for q in g]] if len(g) > 3 and g[0] == g[-1] else []
    return [[xy((q['lat'], q['lon'])) for q in m['geometry']] for m in e.get('members', []) if m['type'] == 'way' and m.get('geometry') and m.get('role') in ('outer', 'inner', '')]

def area(rings):   # outer minus inner is not known for split members: the shoelace sum of closed rings is good enough for a size class
    s = 0
    for r in rings:
        if r[0] == r[-1]: s += abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:]))) / 2
    return s

def inside(p, segs):
    x, y = p; c = False
    for (x1, y1), (x2, y2) in segs:
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1): c = not c
    return c

def dseg(p, a, b):
    (x, y), (x1, y1), (x2, y2) = p, a, b; dx, dy = x2 - x1, y2 - y1; L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / L))
    return math.hypot(x - x1 - t * dx, y - y1 - t * dy)

def cross(a, b, c, d):
    o = lambda p, q, r: (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return o(a, b, c) * o(a, b, d) < 0 and o(c, d, a) * o(c, d, b) < 0

AREAS = []
for e in E:
    k = kind(e.get('tags', {}))
    if not k: continue
    R = [r for r in rings_of(e) if len(r) > 1]
    if not R: continue
    segs = [(a, b) for r in R for a, b in zip(r, r[1:])]
    xs = [p[0] for r in R for p in r]; ys = [p[1] for r in R for p in r]
    AREAS.append({'id': f"{e['type'][0]}{e['id']}", 'kind': k, 'name': e['tags'].get('name') or e['tags'].get('name:en'), 'area': area(R), 'segs': segs, 'box': (min(xs), min(ys), max(xs), max(ys))})
FLOWS = []
for e in E:
    t = e.get('tags', {})
    if e['type'] == 'way' and t.get('waterway') in FLOWING and e.get('geometry'):
        FLOWS.append({'kind': t['waterway'], 'name': t.get('name'), 'pts': [xy((q['lat'], q['lon'])) for q in e['geometry']]})

# ---------------------------------------------------------------- the shape of a line, piece by piece
# Each piece of a line's path gets a kind: 'tunnel', 'track' (OpenStreetMap railway or metro track), 'road' (follows a road route),
# 'snap' (was a straight guess, now laid on the main road that runs along it) or 'guess' (a straight line: the true route may differ).
RD = json.load(open(os.path.join(B, 'osm', 'roads.json')))['elements']
CELL = 250; GRID = {}; RSEG = []
for e in RD:
    if (e.get('tags', {}).get('highway') or '').endswith('_link') or not e.get('geometry'): continue
    g = [xy((q['lat'], q['lon'])) for q in e['geometry']]
    for u, v in zip(g, g[1:]):
        i = len(RSEG); RSEG.append((u, v))
        for cx in range(int(min(u[0], v[0]) // CELL), int(max(u[0], v[0]) // CELL) + 1):
            for cy in range(int(min(u[1], v[1]) // CELL), int(max(u[1], v[1]) // CELL) + 1): GRID.setdefault((cx, cy), []).append(i)

def nearest_road(p, maxd=200):
    best = None; cx, cy = int(p[0] // CELL), int(p[1] // CELL)
    for i in {i for dx in (-1, 0, 1) for dy in (-1, 0, 1) for i in GRID.get((cx + dx, cy + dy), ())}:
        (x1, y1), (x2, y2) = RSEG[i]; dx, dy = x2 - x1, y2 - y1; L = dx * dx + dy * dy
        t = 0 if L == 0 else max(0, min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / L)); q = (x1 + t * dx, y1 + t * dy)
        d = math.hypot(p[0] - q[0], p[1] - q[1])
        if d <= maxd and (best is None or d < best[0]): best = (d, q)
    return best

def snap(a, b):
    """a straight piece a-b laid on the main road that runs along it, or None when no road follows it all the way"""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(2, int(L // 50)); pts = [a]; miss = 0
    for i in range(1, n):
        p = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); r = nearest_road(p)
        if r is None: miss += 1
        else: pts.append(r[1])
    pts.append(b)
    if miss > 0.1 * n: return None
    jumps = [math.hypot(v[0] - u[0], v[1] - u[1]) for u, v in zip(pts[1:-2], pts[2:-1])]
    if any(j > 300 for j in jumps) or sum(j > 150 for j in jumps) > max(1, n // 20): return None   # it jumps from one road to another (a short hop at a junction is fine)
    if sum(math.hypot(v[0] - u[0], v[1] - u[1]) for u, v in zip(pts, pts[1:])) > 1.35 * L: return None
    return pts

def pieces(l):
    """[(points (x, y), km-along start in m, length in m on the original path, kind)] for the path of line l"""
    P = l['path']; out = []; d = 0; trk = osm_track(l['id']); rail = l['cat'] in ('sub', 'subx') and len(P) > 10
    st = [(x['lat'], x['lng']) for x in l['stations']]
    for a, b in zip(P, P[1:]):
        L = hav(a, b); xa, xb = xy(a), xy(b); mid_d = d + L / 2
        gap = max(0, sum(1 for x in l['stations'] if x['d'] * 1000 <= mid_d) - 1)
        if under(l, [mid_d]): k = 'tunnel'
        elif rail or (trk and gap < len(trk) and trk[gap]): k = 'track'
        else:
            ends = min(hav(a, q) for q in st) < 15 and min(hav(b, q) for q in st) < 15
            k = 'guess' if (L > 600 and ends) or L > 1500 else 'road'
        if k == 'guess':
            sp = snap(xa, xb)
            if sp: out.append((sp, d, L, 'snap')); d += L; continue
        out.append(([xa, xb], d, L, k)); d += L
    return out

STEP = 10   # metres between the points that sample a line
def samples(PC):
    """points every STEP metres: (point, metres along the original path, kind of piece)"""
    out = []
    for pts, d0, L0, k in PC:
        seg = [math.hypot(v[0] - u[0], v[1] - u[1]) for u, v in zip(pts, pts[1:])]; tot = sum(seg) or 1; acc = 0
        for (u, v), sl in zip(zip(pts, pts[1:]), seg):
            n = max(1, int(sl // STEP))
            for i in range(n): out.append(((u[0] + (v[0] - u[0]) * i / n, u[1] + (v[1] - u[1]) * i / n), d0 + L0 * (acc + sl * i / n) / tot, k))
            acc += sl
    if PC: out.append((PC[-1][0][-1], PC[-1][1] + PC[-1][2], PC[-1][3]))
    return out

def water_of(line, reach=30):
    """for each water area near the line: the samples over the water ('in') and the samples within reach metres of it ('near': (sample, metres))"""
    PC = pieces(line); S = samples(PC); res = {}
    for A in AREAS:
        x0, y0, x1, y1 = A['box']; m = reach + 5
        cand = [q for q in S if x0 - m <= q[0][0] <= x1 + m and y0 - m <= q[0][1] <= y1 + m]
        if not cand: continue
        r = {'in': [], 'near': []}
        for q in cand:
            if inside(q[0], A['segs']): r['in'].append(q); continue
            e = min(dseg(q[0], a, b) for a, b in A['segs'])
            if e <= reach: r['near'].append((q, e))
        if r['in'] or r['near']: res[A['id']] = (A, r)
    crossings = []
    for pts, d0, L0, k in PC:
        for c, dd in zip(pts, pts[1:]):
            for F in FLOWS:
                for a, b in zip(F['pts'], F['pts'][1:]):
                    if cross(a, b, c, dd): crossings.append((F['kind'], F['name'], c, d0, k))
    return res, crossings, PC


# ---------------------------------------------------------------- how each line is built (km), for the tree estimate
# elev: on a viaduct; ug: underground; ground: at ground level (suburban rail next to the railway). Sources: the "build" text of each line
# in data.json (project reports, research/future-lines.md, research/suburban-rail.md) and research/nature.md.
LBY = {l['id']: l for l in D['lines']}
def sd(lid, name):   # km along a line at a station
    return next(x['d'] for x in LBY[lid]['stations'] if x['name'].startswith(name))
def mid(lid, a, b): return (sd(lid, a) + sd(lid, b)) / 2
UG_ALL = {'pinkug', 'irr', 'hskmth'}
# Tunnels on lines that are partly underground (km along the line's shape, for the lakes a tunnel passes under).
# Red Line (research/nature.md, section 4): underground from a point between Koramangala 2nd and 3rd Block north to Mekhri Circle;
# Ganga Nagar and Hebbal are elevated. Airport rail link: the last 3.5 km to the terminal are underground (K-RIDE).
UG_SPANS = {'red': [(mid('red', 'Ganga Nagar', 'Mekhri Circle'), mid('red', 'Koramangala 2nd Block', 'Koramangala 3rd Block'))],
            **{l['id']: [tuple(r) for r in l['tunnelKm']] for l in LINES if l.get('tunnelKm')},   # a line's own tunnel (data.json tunnelKm; the Old Airport Road line)
            'sampige_air': [(max(0, LBY['sampige_air']['stations'][-1]['d'] - 3.5), 99)]}
# km by kind of track, where a line is not all one kind
BUILD = {'red': {'ug': 14.28, 'elev': round(LBY['red']['km'] - 14.28, 2)},       # 14.44 km underground in the 2024 report, less 160 m in the revised one
         'mallige': {'elev': 8, 'ground': round(LBY['mallige']['km'] - 8, 2)},   # 8 km on viaduct, the rest at ground level
         'kanaka': {'elev': 9, 'ground': round(LBY['kanaka']['km'] - 9, 2)},     # 9 km on viaduct
         'sampige': {'elev': 19, 'ground': round(LBY['sampige']['km'] - 19, 2)}, # 19 km on viaduct
         'sampige_air': {'ground': 5, 'ug': 3.5},                                # 5.5 km at ground level, 3.5 km underground (of 8.5)
         'parijaata': {'ground': LBY['parijaata']['km']},
         'oar': {'ug': 12, 'elev': round(LBY['oar']['km'] - 12, 2)}}                 # our assumption: 12 km underground to Marathahalli, the rest elevated (research/oar/README.md)
def build_km(l):
    km, t = l['km'], (l.get('build') or '').lower()
    if l['id'] in UG_ALL: return {'ug': km}
    if l['id'] in BUILD: return BUILD[l['id']]
    if l['cat'] == 'subx' or 'ground level' in t: return {'ground': km}
    return {'elev': km}
# Lines whose shape comes from OpenStreetMap track (build_data.py: from_osm). A straight piece between two stations is real where OSM had track there.
OSM_LINES = json.load(open(os.path.join(B, 'osm_lines.json')))
OSM_SRC = {'pinkug': ('pink', 5, 18), 'blue2a': ('blue', 0, 13), 'blue2b': ('blue', 12, 29), 'orange': ('orange1', None, None), 'grey': ('orange2', None, None), 'red': ('red', None, None)}
def osm_track(lid):
    """for each gap between two stations: True when OpenStreetMap had track there"""
    if lid not in OSM_SRC: return None
    k, a, b = OSM_SRC[lid]; L = OSM_LINES[k]; st = L['stations'][a:b]; out = []
    for s0, s1 in zip(st, st[1:]):
        seg = L['path'][s0['segStart']:s1['segStart']] if 'segStart' in s1 else L['path'][s0['segStart']:]
        out.append(len(seg) > 2)
    return out

# ---------------------------------------------------------------- trees: official counts (research/nature.md, section 1). "Cut or moved" = felled + transplanted.
DH = 'https://www.deccanherald.com/india/karnataka/bengaluru/'
P3 = 6868 * 0.80                     # Phase 3 EIA: 6,868 trees affected, 65% felled + 15% transplanted (20% only pruned)
P3_ORANGE = 3590 / (3590 + 845)      # the Orange Line's share, from the compensatory planting budget of each corridor
OFFICIAL = {
  'pinkug': {'n': 315 + 120, 'basis': 'count', 'note': 'Project report (2017): 315 trees on the underground part and 120 at the Kothanur depot. Another copy of the 2020 update gives fewer.',
             'sources': ['https://www.eib.org/attachments/registers/143756287.pdf', 'https://www.jica.go.jp/english/our_work/social_environmental/id/asia/south/india/c8h0vm0000fajvrv-att/c8h0vm0000fc3q14.pdf']},
  'blue2a': {'n': 1257 + 780, 'basis': 'count', 'note': 'Approved in 2021 and 2022: 1,257 to cut and 780 to move. The project report (2020) had counted 1,248. A 2024 report says about 2,300 were removed.',
             'sources': [DH + 'karnataka-hc-permits-felling-of-577-trees-for-nagawara-gottigere-metro-1064138.html', 'https://www.deccanherald.com/city/bmrcl-can-axe-move-trees-on-nagavara-gottigere-line-hc-1079962.html',
                         DH + 'greening-bengaluru-a-project-lost-in-plantation-drives-1103391.html', 'https://www.adb.org/sites/default/files/project-documents/53326/53326-001-eia-en_3.pdf']},
  'blue2b': {'n': 3541, 'basis': 'count', 'note': 'Project report (2020): 3,541 trees, 1,853 of them to be moved, with 170 at the depot. Felling notices in 2021 asked for 2,659.',
             'sources': ['https://www.jica.go.jp/english/our_work/social_environmental/id/asia/south/india/c8h0vm0000fajvrv-att/c8h0vm0000fc3q01.pdf', DH + 'airport-metro-line-to-affect-4k-trees-1055003.html']},
  'orange': {'n': int(round(P3 * P3_ORANGE, -1)), 'basis': 'share', 'note': "Phase 3 environment report (2026): 6,868 trees on the Orange and Grey lines; 80% cut or moved, the rest pruned. This line's share follows the planting budget of each line. 2,184 were proposed on the first 10.9 km alone.",
             'sources': [DH + 'heritage-banyan-among-6868-trees-in-bengaluru-metro-phase-3-path-3853684', 'https://www.thehansindia.com/news/cities/bengaluru/1092-trees-to-be-axed-from-jp-nagar-to-hebbal-kempapura-1014299']},
  'grey':   {'n': int(round(P3 * (1 - P3_ORANGE), -1)), 'basis': 'share', 'note': "Phase 3 environment report (2026): 6,868 trees on the Orange and Grey lines; 80% cut or moved. This line's share follows the planting budget of each line. A 2026 felling notice reportedly lists 3,627, 1,201 of them areca palms (not confirmed).",
             'sources': [DH + 'heritage-banyan-among-6868-trees-in-bengaluru-metro-phase-3-path-3853684']},
  'sampige': {'n': 7198 + 17505, 'basis': 'count', 'note': 'K-RIDE environment report (2024): 7,198 along the line and 17,505 at the Akkupete depot on forest land, which serves the suburban network.',
              'sources': ['https://kride.in/wp-content/uploads/2024/04/Environmental-Impact-Assessment-EIA-Report.pdf', 'https://www.deccanherald.com/india/karnataka/bengaluru/centre-s-nod-to-divert-forest-for-b-luru-suburban-rail-depot-3785405']},
  'mallige': {'n': 3469, 'basis': 'count', 'note': 'K-RIDE environment report (2024). Felling permits came in many small steps since 2021.',
              'sources': ['https://kride.in/wp-content/uploads/2024/04/Environmental-Impact-Assessment-EIA-Report.pdf', 'https://www.deccanherald.com/india/karnataka/bengaluru/15000-trees-to-be-axed-for-bengaluru-suburban-railway-project-1214532']},
  'parijaata': {'n': 2072, 'basis': 'count', 'note': 'K-RIDE environment report (2024).', 'sources': ['https://kride.in/wp-content/uploads/2024/04/Environmental-Impact-Assessment-EIA-Report.pdf']},
  'kanaka': {'n': 2306, 'basis': 'count', 'note': 'K-RIDE environment report (2024).', 'sources': ['https://kride.in/wp-content/uploads/2024/04/Environmental-Impact-Assessment-EIA-Report.pdf']},
}
# Trees cut or moved for each km where no count exists, from the counts above: viaduct 92 to 125 a km (Blue 2B, Blue 2A, Phase 3, Pink elevated);
# underground 18 to 23 (Pink, mostly at stations and shafts); ground level next to a railway 50 to 58 (suburban corridors 3 and 4). Depots are not in these.
RATES = {'elev': 100, 'ug': 20, 'ground': 55}
NOTE = {'red': 'No tree count has been published for this line.'}

# ---------------------------------------------------------------- lakes as reported in the project reports (research/nature.md, section 2)
EIA2A = 'https://www.adb.org/sites/default/files/project-documents/53326/53326-001-eia-en_3.pdf'
EIA2B = 'https://www.jica.go.jp/english/our_work/social_environmental/id/asia/south/india/c8h0vm0000fajvrv-att/c8h0vm0000fc3q01.pdf'
KRIDE = 'https://kride.in/wp-content/uploads/2024/04/Environmental-Impact-Assessment-EIA-Report.pdf'
REPORTED = {
  'blue2a': ('Project report (2020): Agara, Ibbalur and Benniganahalli lakes 30 m from the line, B Narayanapura 40 m, Mahadevapura 44 m, Bellandur 300 m. Six stations sit next to a lake. Short stretches are inside lake buffer zones.', [EIA2A]),
  'blue2b': ('BMRCL asked for 3,340 sq m of Nagawara Lake land for piers and a station; the lake authority allowed 1,714 sq m (2021). Project report (2020): Nagawara Lake 50 m, Hebbal Lake 140 m.', ['https://www.deccanherald.com/city/bengaluru-infrastructure/bmrcl-wants-3340-sq-mt-of-nagawara-lake-to-build-airport-metro-1026817.html', EIA2B]),
  'pinkug': ('Project report (2017): no lake near the line.', ['https://www.eib.org/attachments/registers/143756287.pdf']),
  'orange': ('No lake finding published for Phase 3 (2026).', ['https://www2.jica.go.jp/en/evaluation/pdf/2025_ID-P333_1_s.pdf']),
  'grey': ('No lake finding published for Phase 3 (2026).', ['https://www2.jica.go.jp/en/evaluation/pdf/2025_ID-P333_1_s.pdf']),
  'kanaka': ('K-RIDE report (2024): Panathur Lake 20 m from the new track (the old railway already splits it), Jakkur 25 m, Huskur 35 m, Yelahanka 40 m, Doddanekundi 50 m. The lake authority must give permission.', [KRIDE]),
  'sampige': ('K-RIDE report (2024): Gantiganahalli Lake 30 m from the track, Nellukunte and Yelahanka lakes 40 m. The Akkupete depot takes 46 acres of forest land.', [KRIDE, 'https://www.deccanherald.com/india/karnataka/bengaluru/centre-s-nod-to-divert-forest-for-b-luru-suburban-rail-depot-3785405']),
  'mallige': ('K-RIDE report (2024) lists Benniganahalli Lake beside the line.', [KRIDE]),
}

# ---------------------------------------------------------------- the lake buffer zone (research/nature.md, section 3)
# Karnataka Tank Conservation and Development Authority (Amendment) Act, notified 18 Feb 2026: buffer by lake size.
ACRE = 0.4047   # ha
TIERS = [(1 * ACRE, 3), (10 * ACRE, 6), (25 * ACRE, 12), (100 * ACRE, 24), (1e12, 30)]
NEAR = 30       # metres: the buffer for every lake before Feb 2026, still the distance the project reports use
def buffer_of(ha): return next(m for top, m in TIERS if ha <= top)
ASOF = '2026-12-02'
BUFFER_NOTE = ('Lake buffer zone: Karnataka law of Feb 2026, by lake size, from 3 m (under 1 acre) to 30 m (over 100 acres). Before that it was 30 m for every lake. '
               'The water edge on the map is often inside the legal lake boundary, so these numbers are low. Metro and rail need the lake authority\'s permission to build in a buffer zone.')
GLOBAL_NOTE = 'Trees: official counts where they exist (most are from the project reports), else about 100 for each km on a viaduct, 55 at ground level and 20 underground. Depots are only in the official counts.'
SOURCES = [['Lakes, wetlands, streams and drains: OpenStreetMap contributors (ODbL)', 'https://www.openstreetmap.org/copyright'],
           ['Lake buffer zones: Karnataka Tank Conservation and Development Authority (Amendment) Act, Feb 2026', 'https://teamleaseregtech.com/updates/article/52853/karnataka-tank-conservation-and-development-authority-amendment-act-20/'],
           ['Tree counts, metro: BMRCL project reports (ADB, JICA, EIB copies) and Deccan Herald', EIA2B],
           ['Tree counts, suburban rail: K-RIDE environment report (2024)', KRIDE]]
LAKEWORD = ('lake', 'kere', 'tank', 'katte', 'pond')
ll = lambda p: [round(p[1] / KY + LAT0, 5), round(p[0] / KX + 77.6, 5)]

def under(l, ds):
    spans = UG_SPANS.get(l['id'], [(0, 1e9)] if l['id'] in UG_ALL else [])
    return bool(ds) and all(any(a * 1000 <= d <= b * 1000 for a, b in spans) for d in ds)

def nature_of(l):
    res, cr, PC = water_of(l, reach=NEAR)
    lakes, drains = [], []
    for A, r in res.values():
        nm = A['name']
        if nm and any(w in nm.lower() for w in ('fountain', 'pool', 'swimming')): continue
        if A['kind'] == 'flow':
            if r['in']: drains.append((r['in'][0][0], r['in'][0][1]))
            continue
        if A['area'] < 3000 and not (nm and any(w in nm.lower() for w in LAKEWORD)): continue   # a garden pond or a puddle on the map
        ha = A['area'] / 1e4; bm = buffer_of(ha) if A['kind'] == 'lake' else 0   # the buffer law is for lakes (tanks), not for marshes
        inb = [q for q, e in r['near'] if e <= bm]; hits = r['in'] + [q for q, e in r['near']]
        if len(hits) < 2: continue
        lakes.append({'id': A['id'], 'name': nm, 'kind': A['kind'], 'ha': round(ha, 1), 'bufM': bm, 'over': len(r['in']) * STEP, 'buffer': len(inb) * STEP, 'near': len(r['near']) * STEP,
                      'under': under(l, [q[1] for q in hits]), 'rough': any(q[2] == 'guess' for q in hits), 'at': ll(hits[len(hits) // 2][0])})
    for k, nm, c, d, pk in cr: drains.append((c, d))
    kept = []   # one crossing per place: a drain is often mapped twice (its water area and its centre line)
    for c, d in drains:
        if under(l, [d]): continue
        if all(math.hypot(c[0] - k[0], c[1] - k[1]) > 40 for k in kept): kept.append(c)
    lakes.sort(key=lambda w: -(w['over'] * 4 + w['buffer'] * 2 + w['near']))
    b = build_km(l); est = sum(RATES[k] * v for k, v in b.items())
    o = OFFICIAL.get(l['id'])
    out = {'trees': o['n'] if o else int(round(est, -1)), 'basis': o['basis'] if o else 'estimate', 'build': b, 'drains': len(kept), 'lakes': lakes}
    seg = [hav(a, c) for a, c in zip(l['path'], l['path'][1:])]
    gl = sum(L0 for pts, d0, L0, k in PC if k == 'guess'); out['guessShare'] = round(gl / max(1, sum(p[2] for p in PC)), 2)
    out['rough'] = sorted(seg)[len(seg) // 2] > 1000 or out['guessShare'] > 0.3   # mostly long straight pieces: a sketch, not a route
    srcs = list(o['sources']) if o else []
    if o: out['treesNote'] = o['note']
    elif l['id'] in NOTE: out['treesNote'] = NOTE[l['id']]
    notes = []
    if l['id'] in REPORTED: notes.append(REPORTED[l['id']][0]); srcs += [u for u in REPORTED[l['id']][1] if u not in srcs]
    if l['cat'] in ('sub', 'subx') and l['id'] != 'sampige_air' and lakes: notes.append('The new tracks run beside the existing railway. Where the old line already crosses or skirts a lake, the new tracks widen that crossing.')
    if notes: out['lakeNote'] = ' '.join(notes)
    out['sources'] = srcs
    return out

# ---------------------------------------------------------------- check: the distance from a line to the lakes its project report names
# (research/nature.md, section 2). Run:  python3 build_nature.py check
CHECK = [('blue2a', 'Agara', 30), ('blue2a', 'Iblur', 30), ('blue2a', 'Narayanapura', 40), ('blue2a', 'Mahadevapura', 44), ('blue2a', 'Bellandur', 300),
         ('blue2b', 'Nagawara', 50), ('blue2b', 'Hebbal', 140), ('blue2b', 'Hunasemaranahalli', 65), ('blue2b', 'Challakere', 170), ('blue2b', 'Benniganahalli', 30),
         ('kanaka', 'Panathur', 20), ('kanaka', 'Jakkur', 25), ('kanaka', 'Huskur', 35), ('kanaka', 'Yelahanka', 40), ('kanaka', 'Doddanekundi', 50), ('kanaka', 'Benniganahalli', 100),
         ('sampige', 'Gantiganahalli', 30), ('sampige', 'Nellukunte', 40), ('sampige', 'Yelahanka', 40), ('mallige', 'Benniganahalli', None)]
def check():
    rows = []
    for lid, name, rep in CHECK:
        l = LBY[lid]; S = samples(pieces(l)); best = None
        for A in AREAS:
            if A['kind'] == 'flow' or not A['name'] or name.lower() not in A['name'].lower(): continue
            x0, y0, x1, y1 = A['box']
            near = [q for q in S if x0 - 600 <= q[0][0] <= x1 + 600 and y0 - 600 <= q[0][1] <= y1 + 600]
            for q in near[::3]:
                e = 0 if inside(q[0], A['segs']) else min(dseg(q[0], a, b) for a, b in A['segs'])
                if best is None or e < best[0]: best = (e, A['name'])
        rows.append((lid, name, rep, None if best is None else round(best[0]), best[1] if best else 'not on the map near the line'))
    return rows

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'check':
        for r in check(): print(f"{r[0]:8} {r[1]:18} report {str(r[2]) + ' m' if r[2] is not None else 'beside':>7}   map {str(r[3]) + ' m' if r[3] is not None else '-':>7}   {r[4]}")
        sys.exit()
    out = {'asOf': ASOF, 'bufferNote': BUFFER_NOTE, 'nearM': NEAR, 'tiers': [[round(t, 3) if t < 1e9 else None, m] for t, m in TIERS], 'rates': RATES, 'note': GLOBAL_NOTE, 'sources': SOURCES, 'lines': {}}
    for l in LINES:
        n = out['lines'][l['id']] = nature_of(l)
        hit = [w for w in n['lakes'] if not w['under']]
        print(f"{l['id']:18} trees {n['trees']:>6} {n['basis']:8} drains {n['drains']:>3}  lakes {len(hit)}: " + '; '.join(f"{w['name'] or w['kind']} {w['over']}/{w['buffer']}({w['bufM']})/{w['near']}{' R' if w['rough'] else ''}" for w in hit[:5]) + ('  [sketch]' if n['rough'] else '') + (f"  under: {[w['name'] for w in n['lakes'] if w['under']]}" if any(w['under'] for w in n['lakes']) else ''))
    json.dump(out, open(os.path.join(PACK, 'nature.json'), 'w'), separators=(',', ':'))
    print('wrote cities/bengaluru/nature.json', os.path.getsize(os.path.join(PACK, 'nature.json')) // 1024, 'KB')
