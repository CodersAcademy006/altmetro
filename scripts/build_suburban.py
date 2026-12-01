"""Suburban rail corridors for the simulator.
Tracks and station positions: OpenStreetMap (ODbL), file research/osm/rail.json (query research/osm/rail.overpass).
The two corridors under construction (Mallige, Kanaka) are mapped in OpenStreetMap from K-RIDE's own alignment files.
The others follow existing Indian Railways tracks. Station lists: research/suburban-rail.md.
Output: research/suburban_lines.json   Run from scripts/:  python3 build_suburban.py"""
import json, math, heapq, os
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research')
E = json.load(open(B+'/osm/rail.json'))['elements']
def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 6371000*2*math.asin(math.sqrt(h))
ways = [e for e in E if e['type'] == 'way' and e.get('geometry')]
rel = {e['tags'].get('ref'): e for e in E if e['type'] == 'relation'}

class Net:
    """a track graph; cost = metres x a factor (yards and sidings cost more, so routes stay on running lines)"""
    def __init__(self):
        self.adj = {}; self.xy = {}
    def add(self, w, factor):
        ids, g = w['nodes'], w['geometry']
        for (a, pa), (b, pb) in zip(zip(ids, g), zip(ids[1:], g[1:])):
            A, Bp = (pa['lat'], pa['lon']), (pb['lat'], pb['lon']); self.xy[a] = A; self.xy[b] = Bp; d = hav(A, Bp)*factor
            if d < self.adj.setdefault(a, {}).get(b, 1e18): self.adj[a][b] = d; self.adj.setdefault(b, {})[a] = d
    def components(self):
        comp = {}; n = 0
        for start in self.adj:
            if start in comp: continue
            st = [start]; comp[start] = n
            while st:
                u = st.pop()
                for v in self.adj[u]:
                    if v not in comp: comp[v] = n; st.append(v)
            n += 1
        return comp
    def finish(self, bridge=120):
        """Mapped pieces of new track are not always joined to each other. Join pieces that come within "bridge" metres, then keep the main network."""
        comp = self.components(); grid = {}
        for i, q in self.xy.items(): grid.setdefault((int(q[0]*1000), int(q[1]*1000)), []).append(i)
        for i, q in self.xy.items():
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    for j in grid.get((int(q[0]*1000)+a, int(q[1]*1000)+b), ()):
                        if comp[j] != comp[i]:
                            d = hav(q, self.xy[j])
                            if d < bridge and d*2 < self.adj[i].get(j, 1e18): self.adj[i][j] = d*2; self.adj[j][i] = d*2
        comp = self.components(); size = {}
        for c in comp.values(): size[c] = size.get(c, 0)+1
        big = max(size, key=size.get); self.main = {i for i, c in comp.items() if c == big}; return self
    def nearest(self, p, maxd):
        best, bd = None, 1e18
        for i in self.main:
            q = self.xy[i]; d = (q[0]-p[0])**2 + ((q[1]-p[1])*0.974)**2
            if d < bd: best, bd = i, d
        return best if best is not None and hav(self.xy[best], p) <= maxd else None
    def route(self, a, b, snap=900):
        sa, sb = self.nearest(a, snap), self.nearest(b, snap); direct = hav(a, b)
        if sa is None or sb is None: return None
        dist = {sa: 0}; prev = {}; pq = [(0, sa)]; limit = direct*4+3000
        while pq:
            d, u = heapq.heappop(pq)
            if u == sb: break
            if d > dist.get(u, 1e18) or d > limit: continue
            for v, w in self.adj[u].items():
                nd = d+w
                if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
        if sb not in dist: return None
        out = [sb]
        while out[-1] != sa: out.append(prev[out[-1]])
        pts = [self.xy[i] for i in out[::-1]]; L = sum(hav(p, q) for p, q in zip(pts, pts[1:]))
        return pts if L < direct*1.7+800 else None

SERVICE = {None: 1.0, 'crossover': 1.4, 'siding': 3.0, 'yard': 6.0, 'spur': 6.0}
ir = Net()
for w in ways:
    if w['tags'].get('railway') == 'rail': ir.add(w, SERVICE.get(w['tags'].get('service'), 4.0))
ir.finish(40)
def corridor_net(ref):
    """the corridor's own new tracks first, existing tracks as a fallback"""
    n = Net(); own = {m['ref'] for m in rel[ref]['members'] if m['type'] == 'way'}
    for w in ways:
        if w['id'] in own: n.add(w, 1.0)
        elif w['tags'].get('railway') == 'rail': n.add(w, 2.2*SERVICE.get(w['tags'].get('service'), 4.0))
    return n.finish()

# ---- station positions by name: suburban project stations and existing railway stations in OpenStreetMap
pos = {}
for e in E:
    t = e.get('tags', {})
    if e['type'] != 'node' or not t.get('name'): continue
    if 'Suburban' in t.get('network', ''): pos['K:'+t['name']] = (e['lat'], e['lon'])
    elif t.get('railway') in ('station', 'halt') and t.get('network') != 'Namma Metro': pos['R:'+t['name']] = (e['lat'], e['lon'])
def at(key, show=None, **kw):
    """key 'K:name' = suburban project node, 'R:name' = existing railway station; show = name on the site"""
    if key not in pos: raise SystemExit('station not in OpenStreetMap data: '+key)
    return dict(name=show or key[2:], lat=pos[key][0], lng=pos[key][1], **kw)
def xy(name, lat, lng, **kw): return dict(name=name, lat=lat, lng=lng, **kw)
def near(name, lat, lng, **kw): return dict(name=name, lat=lat, lng=lng, approx=True, **kw)   # a planned station with no mapped position: placed on the track next to this point

LINES = {}
def nearest_on(path, p):
    """closest point of a path to p: (index of the segment start, the point)"""
    best = (1e18, 0, path[0])
    for i, (a, b) in enumerate(zip(path, path[1:])):
        ax, ay = (a[1]-p[1])*108000, (a[0]-p[0])*110574; bx, by = (b[1]-p[1])*108000, (b[0]-p[0])*110574; dx, dy = bx-ax, by-ay; L = dx*dx+dy*dy
        t = 0 if L == 0 else max(0, min(1, -(ax*dx+ay*dy)/L)); d = math.hypot(ax+t*dx, ay+t*dy)
        if d < best[0]: best = (d, i, (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t))
    return best
def build(lid, sts, net=None):
    """Route along the tracks between the stations whose place is known exactly (anchors). The other stations are then put on that route."""
    net = net or ir; anchors = [s for s in sts if not s.get('approx')]; path = []; bad = []
    for a, b in zip(anchors, anchors[1:]):
        pa, pb = (a['lat'], a['lng']), (b['lat'], b['lng'])
        r = net.route(pa, pb) or ir.route(pa, pb)
        if not r: bad.append(a['name']+' > '+b['name']); r = [pa, pb]
        path += r if not path else r[1:]
    for s in sts:
        d, i, q = nearest_on(path, (s['lat'], s['lng']))
        if s.get('approx') or d > 150: s['lat'], s['lng'] = q   # a guessed place moves onto the track; a mapped station more than 150 m away is drawn at the track
        s['off'] = round(d); s['lat'] = round(s['lat'], 5); s['lng'] = round(s['lng'], 5)
    km = sum(hav(p, q) for p, q in zip(path, path[1:]))/1000
    LINES[lid] = dict(stations=[{k: v for k, v in s.items() if k != 'off'} for s in sts], segs=[[[round(p[0], 5), round(p[1], 5)] for p in path]], km=round(km, 2))
    far = [f"{s['name']} {s['off']} m" for s in sts if s['off'] > 400 and not s.get('approx')]
    print(f'{lid:18} {len(sts):3} stations  {km:6.1f} km along the track', ('  NO TRACK FOUND: '+', '.join(bad)) if bad else '', ('  far from the route: '+', '.join(far)) if far else '')

# ------------------------------------------------------------------ Phase 1: the four K-RIDE corridors (station lists: research/suburban-rail.md, section 1c)
# Corridor 2, Mallige: the 12 stations of the 2026 contracts. future=True = in the 2019 project report, but not in the contracts.
build('mallige', [at('K:Benniganahalli'), at('K:Kasturinagar', 'Kasturi Nagar'), at('K:Sevanagar', 'Seva Nagar'), at('K:Banaswadi'), at('K:Kaveri Nagar', future=True), at('K:Nagawara'),
    at('K:Kanakanagar', 'Kanaka Nagar'), at('K:Hebbal'), xy('Lottegollahalli', 13.0465594, 77.5698631, future=True), at('K:Mathikere'), at('K:Yesvantpur', 'Yeshwanthpur'),
    at('K:Jalahalli', future=True), at('K:Shettyhalli'), at('K:Myadarahalli'), at('K:Chikkabanavara')], corridor_net('2'))
# Corridor 4, Kanaka: 19 stations
build('kanaka', [at('K:Heelalige'), at('K:Bommasandra', future=True), at('K:Singena Agrahara'), at('K:Huskur'), at('K:Ambedkar Nagar'), at('K:Carmelaram'), at('K:Bellandur', 'Bellandur Road'),
    xy('Marathahalli', 12.9557069, 77.7047458), xy('Doddanekundi', 12.9750793, 77.6952133), xy('Kaggadasapura', 12.9851132, 77.677453), at('K:Benniganahalli'),
    at('K:Channasandra'), at('K:Horamavu'), at('K:Hennur'), at('K:Thanisandra'), at('K:R. K. Hegdenagar', 'R.K. Hegde Nagar'), at('K:Jakkur'), at('R:Yelahanka Junction', 'Yelahanka'),
    xy('Muddanahalli', 13.1457725, 77.57074), at('R:Rajanukunte')], corridor_net('4'))
# Corridor 1, Sampige: 15 stations along the existing line to Devanahalli. near() = a new station with no mapped place yet: put on the track next to the named area.
build('sampige', [at('R:Krantivira Sangolli Rayanna (Bengaluru)', 'KSR Bengaluru City'), near('Srirampura', 12.9903, 77.5647, future=True), at('R:Malleswaram'), at('R:Yesvantpur Junction', 'Yeshwanthpur'),
    near('Muthyalanagar', 13.0352, 77.5556), at('R:Lottegollahalli'), at('R:Kodigehalli'), near('Judicial Layout', 13.0838, 77.5843), at('R:Yelahanka Junction', 'Yelahanka'),
    near('Nitte Meenakshi', 13.1285, 77.5985), at('R:Betta Halasuru', 'Bettahalasuru'), at('R:Doddajala'), near('Airport Trumpet', 13.2003, 77.6612), at('R:Kempegowda International Airport Halt', 'Airport KIADB'), at('R:Devanahalli')])
# The airport link (approved January 2026): leaves the main line near the Trumpet interchange and ends between the two terminals. No track is mapped: straight lines.
tr = next(x for x in LINES['sampige']['stations'] if x['name'] == 'Airport Trumpet')
LINES['sampige_air'] = dict(stations=[dict(name='Airport Trumpet', lat=tr['lat'], lng=tr['lng']), dict(name='KIADB Aerospace Park', lat=13.1935, lng=77.6835, approx=True), dict(name='Airport Terminal', lat=13.1989, lng=77.7068)],
    segs=[[[tr['lat'], tr['lng']], [13.1935, 77.6835], [13.1989, 77.7068]]], km=0)
# Corridor 3, Parijaata: 14 stations along the existing east-west line
build('parijaata', [at('R:Kengeri'), near('RV College', 12.9243, 77.4985, future=True), at('R:Jnanabharati', 'Jnanabharathi'), at('R:Nayandahalli'), near('Krishnadevaraya', 12.9585, 77.5437),
    near('Jagajeevanram Nagar', 12.9668, 77.5566), at('R:Krantivira Sangolli Rayanna (Bengaluru)', 'KSR Bengaluru City'), near('Kumara Park', 12.9905, 77.5795), at('R:Bangalore Cantonment', 'Cantonment'),
    at('R:Bengaluru East'), at('R:Baiyyappanahalli Junction', 'Baiyappanahalli'), at('R:Krishnarajapuram'), at('R:Hoodi'), at('R:Whitefield')])
# ------------------------------------------------------------------ onward to the towns, next to existing tracks. Phase 2 asks for the first part of some of these.
build('sub_tumakuru', [at('K:Chikkabanavara'), at('R:Soladevanahalli'), at('R:Gollahalli'), at('R:Bhairanayakanahalli'), at('R:Doddabele'), at('R:Muddalinganahalli'), at('R:Nidvanda'),
    at('R:Dobaspet', 'Dobbaspet'), at('R:Hirehalli'), at('R:Kyatsandra', 'Kyathasandra'), at('R:Tumakuru')])
build('sub_kunigal', [at('K:Chikkabanavara'), at('R:Nelamangala'), at('R:Solur'), at('R:Tippasandra'), at('R:Kunigal')])
build('sub_ramanagara', [at('R:Kengeri'), at('R:Hejjala'), at('R:Bidadi'), at('R:Ketohalli'), at('R:Ramanagaram', 'Ramanagara')])
build('sub_hosur', [at('K:Heelalige'), at('R:Anekal Road'), at('R:Maranayakanahalli'), at('R:Hosur')])
build('sub_malur', [at('R:Whitefield'), at('R:Devangonthi'), at('R:Malur')])
build('sub_doddaballapur', [at('R:Rajanukunte'), at('R:Dodballapur', 'Doddaballapur'), at('R:Oddarahalli')])
build('sub_chikkaballapur', [at('R:Devanahalli'), at('R:Avatihalli'), at('R:Venkatagirikote'), at('R:Nandi'), at('R:Chikballapur', 'Chikkaballapur')])
json.dump(LINES, open(B+'/suburban_lines.json', 'w'))
print('wrote research/suburban_lines.json')
