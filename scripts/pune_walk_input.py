"""build_walk.py inputs for Pune, cut from an OpenStreetMap extract (no Overpass).  Run:  python3 -I pune_walk_input.py <extract.pbf> <outdir>"""
import json, math, sys, osmium
D = json.load(open(__file__.rsplit('/', 1)[0] + '/../cities/pune/data.json'))
pts = {(s['lat'], s['lng']) for L in D['lines'] for s in L['stations']}
C = {}
for a, b in pts:
    i, j = int(a / 0.01), int(b / 0.01)
    for x in range(-2, 3):
        for y in range(-2, 3): C.setdefault((i + x, j + y), []).append((a, b))
def near(la, lo, r): return any(math.hypot((la - a) * 110.6, (lo - b) * 105.5) <= r for a, b in C.get((int(la / 0.01), int(lo / 0.01)), []))
ways, poi = [], []
class H(osmium.SimpleHandler):
    def node(self, n):
        t = dict(n.tags)
        if (t.get('highway') == 'crossing' or t.get('amenity') in ('parking', 'bicycle_parking')) and near(n.location.lat, n.location.lon, 1):
            poi.append(dict(type='node', lat=n.location.lat, lon=n.location.lon, tags=t))
    def way(self, w):
        t = dict(w.tags); hw, park = 'highway' in t, t.get('amenity') in ('parking', 'bicycle_parking')
        if not (hw or park): return
        g = [(n.ref, n.location.lat, n.location.lon) for n in w.nodes if n.location.valid()]
        if not g or not any(near(a, b, 1) for _, a, b in g): return
        if hw: ways.append(dict(type='way', tags=t, nodes=[i for i, _, _ in g], geometry=[dict(lat=a, lon=b) for _, a, b in g]))
        else: poi.append(dict(type='way', tags=t, center=dict(lat=sum(a for _, a, _ in g) / len(g), lon=sum(b for _, _, b in g) / len(g))))
H().apply_file(sys.argv[1], locations=True)
json.dump(dict(elements=ways), open(sys.argv[2] + '/walk.json', 'w')); json.dump(dict(elements=poi), open(sys.argv[2] + '/walkpoi.json', 'w'))
print('stations', len(pts), 'ways', len(ways), 'places', len(poi))
