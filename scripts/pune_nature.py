"""cities/pune/nature.json: trees and water for the four extensions.
Run:  "$TMPDIR/geo/bin/python" -I scripts/pune_nature.py <extract.osm.pbf>
Trees: counts from Maha Metro's environment reports for 1a and 1b, else a rate per km. Water: OpenStreetMap.
ponytail: extension shapes are straight lines between stations, so every water result is marked rough; no lake buffer rule applied."""
import json, math, os, sys, datetime, osmium

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LINES = [l for l in json.load(open(os.path.join(ROOT, 'cities', 'pune', 'data.json')))['lines'] if l['cat'] != 'open']
KY, KX = 110574, 111320 * math.cos(math.radians(18.53))
xy = lambda la, lo: (lo * KX, la * KY)
NEAR, STEP = 30, 10
REP = 'https://www.punemetrorail.org/reports.aspx'
RATES = {'elev': 100, 'ug': 20, 'ground': 55}   # from Bengaluru's official counts (scripts/build_nature.py)
UG = {'x1b'}                                    # Swargate-Katraj: fully underground (environment report)
OFFICIAL = {
  'x1a': (258, "Maha Metro environment and social report for PCMC to Nigdi, PDF p.120: 258 trees. Its draft and one annex say 154."),
  'x1b': (175, "Maha Metro environment and social report for Swargate to Katraj, PDF p.124: 175 trees. Its draft says 69.")}

class H(osmium.SimpleHandler):
    def __init__(s): super().__init__(); s.areas = []; s.flows = []
    def area(s, a):
        t = a.tags
        if t.get('natural') not in ('water', 'wetland') and t.get('landuse') != 'reservoir': return
        if t.get('water') in ('river', 'stream', 'canal', 'drain', 'ditch', 'pool', 'fountain', 'wastewater', 'basin'): return
        rings = [[xy(n.lat, n.lon) for n in r] for o in a.outer_rings() for r in [o, *a.inner_rings(o)]]
        s.areas.append((f"{'w' if a.from_way() else 'r'}{a.orig_id()}", t.get('name:en') or t.get('name'), 'wetland' if t.get('natural') == 'wetland' else 'lake', rings))
    def way(s, w):
        if w.tags.get('waterway') in ('river', 'stream', 'canal', 'drain'):
            s.flows.append([xy(n.lat, n.lon) for n in w.nodes if n.location.valid()])
h = H(); h.apply_file(sys.argv[1], locations=True)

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

out = {'asOf': datetime.date.today().isoformat(), 'nearM': NEAR, 'rates': RATES,
  'bufferNote': 'No lake buffer rule is applied for Pune: lakes within 30 m of the line are listed.',
  'note': "Trees: Maha Metro's environment reports for the two Purple Line extensions, else about 100 for each km on a viaduct (a rate from Bengaluru's counts). Water: OpenStreetMap, against straight lines between stations.",
  'sources': [['Lakes, wetlands, streams and drains: OpenStreetMap contributors (ODbL)', 'https://www.openstreetmap.org/copyright'], ['Maha Metro environment reports', REP]], 'lines': {}}
for l in LINES:
    P = [xy(*p) for p in l['path']]; S = []
    for a, b in zip(P, P[1:]):
        n = max(1, int(math.dist(a, b) // STEP))
        S += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    under = l['id'] in UG; lakes = []
    for wid, name, kind, rings in h.areas:
        segs = [(a, b) for r in rings for a, b in zip(r, r[1:])]
        xs, ys = [p[0] for r in rings for p in r], [p[1] for r in rings for p in r]
        c = [q for q in S if min(xs) - 35 <= q[0] <= max(xs) + 35 and min(ys) - 35 <= q[1] <= max(ys) + 35]
        over = [q for q in c if inside(q, segs)]
        near = [q for q in c if q not in over and min(dseg(q, a, b) for a, b in segs) <= NEAR]
        ha = sum(abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:]))) / 2 for r in rings[:1]) / 1e4
        if len(over) + len(near) < 2 or ha < 0.3: continue
        m = (over + near)[len(over + near) // 2]
        lakes.append({'id': wid, 'name': name, 'kind': kind, 'ha': round(ha, 1), 'bufM': 0, 'over': len(over) * STEP, 'buffer': 0, 'near': len(near) * STEP,
                      'under': under, 'rough': True, 'at': [round(m[1] / KY, 5), round(m[0] / KX, 5)]})
    hits = []
    for c, d in zip(P, P[1:]):
        for F in h.flows:
            for a, b in zip(F, F[1:]):
                if cross(a, b, c, d) and all(math.dist(c, k) > 40 for k in hits): hits.append(c)
    build = {'ug' if under else 'elev': l['km']}; o = OFFICIAL.get(l['id'])
    out['lines'][l['id']] = {'trees': o[0] if o else int(round(sum(RATES[k] * v for k, v in build.items()), -1)), 'basis': 'count' if o else 'estimate',
        **({'treesNote': o[1]} if o else {}), 'sources': [REP] if o else [], 'build': build, 'drains': 0 if under else len(hits), 'rough': True, 'lakes': lakes}
    print(l['id'], out['lines'][l['id']]['trees'], 'drains', out['lines'][l['id']]['drains'], [(w['name'], w['over'], w['near']) for w in lakes])
print('areas', len(h.areas), 'flows', len(h.flows))
json.dump(out, open(os.path.join(ROOT, 'cities', 'pune', 'nature.json'), 'w'), separators=(',', ':'))
