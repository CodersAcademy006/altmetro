"""Record-only extras for Pune from OpenStreetMap: railway stations, bridges/flyovers under construction, lakes.
Run:  python3 scripts/pune_osm_extra.py <osm.pbf> <out.json>"""
import json, sys, osmium
N, S, W, E = 18.75, 18.39, 73.65, 74.02
out = {'bbox': [S, W, N, E], 'rail_stations': [], 'flyovers_building': [], 'lakes': []}
def inside(la, lo): return S <= la <= N and W <= lo <= E
class H(osmium.SimpleHandler):
    def node(self, n):
        t = n.tags
        if t.get('railway') in ('station', 'halt') and t.get('station') not in ('subway', 'light_rail') and inside(n.location.lat, n.location.lon):
            out['rail_stations'].append([t.get('name:en') or t.get('name', ''), round(n.location.lat, 5), round(n.location.lon, 5)])
    def way(self, w):
        t = w.tags
        build = t.get('highway') == 'construction' and t.get('bridge') not in (None, 'no')
        lake = t.get('natural') == 'water' and t.get('name')
        if not (build or lake) or not w.nodes[0].location.valid(): return
        la, lo = w.nodes[0].location.lat, w.nodes[0].location.lon
        if inside(la, lo): out['flyovers_building' if build else 'lakes'].append([t.get('name', ''), round(la, 5), round(lo, 5)])
H().apply_file(sys.argv[1], locations=True)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items() if k != 'bbox'})
