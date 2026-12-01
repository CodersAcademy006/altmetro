"""OSM (ODbL) -> research/osm_lines.json : ordered stations + track path for lines that exist in OSM."""
import json, math, heapq, os, re
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research')
routes = json.load(open(f'{B}/routes.json'))['elements']; ways = json.load(open(f'{B}/ways.json'))['elements']
def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 6371000*2*math.asin(math.sqrt(h))
# ---- graph of all track ways
G = {}
def key(p): return (round(p['lat'], 6), round(p['lon'], 6))
def addway(geom):
    for a, b in zip(geom, geom[1:]):
        ka, kb = key(a), key(b); d = hav(ka, kb); n = max(1, int(d // 80))
        chain = [ka] + [(round(ka[0]+(kb[0]-ka[0])*i/n, 6), round(ka[1]+(kb[1]-ka[1])*i/n, 6)) for i in range(1, n)] + [kb]
        for p, q in zip(chain, chain[1:]):
            dd = hav(p, q); G.setdefault(p, {})[q] = dd; G.setdefault(q, {})[p] = dd
for r in routes:
    for m in r['members']:
        if m['type'] == 'way' and m.get('geometry'): addway(m['geometry'])
for w in ways:
    if w['type'] == 'way' and w.get('geometry'): addway(w['geometry'])
nodes = list(G)
def nearest(p, maxd=400):
    best = min(nodes, key=lambda n: (n[0]-p[0])**2 + (n[1]-p[1])**2)
    return best if hav(best, p) < maxd else None
def path(a, b):
    sa, sb = nearest(a), nearest(b); direct = hav(a, b)
    if not sa or not sb: return None
    dist = {sa: 0}; prev = {}; pq = [(0, sa)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == sb: break
        if d > dist.get(u, 1e18) or d > direct*1.3+200: continue
        for v, w in G[u].items():
            nd = d+w
            if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    if sb not in dist or dist[sb] > direct*1.3+200: return None
    out = [sb]
    while out[-1] != sa: out.append(prev[out[-1]])
    return out[::-1]
# ---- ordered chain from a route relation
def chain(rid):
    r = next(x for x in routes if x['id'] == rid)
    ws = [[(p['lat'], p['lon']) for p in m['geometry']] for m in r['members'] if m['type'] == 'way' and m.get('geometry')]
    out = []
    for i, w in enumerate(ws):
        if not out:
            if len(ws) > 1:
                nxt = ws[1]; d_end = min(hav(w[-1], nxt[0]), hav(w[-1], nxt[-1])); d_start = min(hav(w[0], nxt[0]), hav(w[0], nxt[-1]))
                if d_start < d_end: w = w[::-1]
        elif hav(out[-1], w[-1]) < hav(out[-1], w[0]): w = w[::-1]
        out += w
    dense = [out[0]]
    for a, b in zip(out, out[1:]):
        n = max(1, int(hav(a, b) // 60))
        dense += [(a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n) for i in range(1, n+1)]
    return dense
CH = {'purple': chain(1798771), 'green': chain(1798772), 'yellow': chain(19421927), 'pinkopen': chain(21817259)}
def chain_seg(c, pa, pb):
    ia = min(range(len(c)), key=lambda i: hav(c[i], pa)); ib = min(range(len(c)), key=lambda i: hav(c[i], pb))
    if hav(c[ia], pa) > 300 or hav(c[ib], pb) > 300: return None
    seg = c[ia:ib+1] if ia <= ib else c[ib:ia+1][::-1]
    L = sum(hav(p, q) for p, q in zip(seg, seg[1:]))
    return seg if L < hav(pa, pb)*1.5+300 else None
# ---- station name -> coord
named = {}
for w in ways:
    t = w.get('tags', {})
    if w['type'] == 'node' and t.get('name'):
        kind = 'open' if t.get('railway') == 'station' else ('sub' if 'Suburban' in t.get('network', '') else 'plan')
        n = re.sub(r'\s*\((u/c|Proposed)\)', '', t['name'], flags=re.I).replace(' Metro Station', '')
        named.setdefault((n, kind, t.get('colour', '')), (w['lat'], w['lon']))
def find(name, kinds=('open',), colour=None):
    for (n, k, c), p in named.items():
        if n == name and k in kinds and (colour is None or c == colour): return p
    return None
MANUAL = {'Goraguntepalya': (13.0283, 77.5409)}
LINES = {
 'purple': dict(colour=None, st="Whitefield (Kadugodi)|Hopefarm Channasandra|Kadugodi Tree Park|Pattandur Agrahara|Sri Sathya Sai Hospital|Nallurahalli|Kundalahalli|Seetharampalya|Hoodi|Garudacharpalya|Singayyanapalya|Krishnarajapura|Benniganahalli|Baiyappanahalli|Swami Vivekananda Road|Indiranagar|Halasuru|Trinity|Mahatma Gandhi Road|Cubbon Park|Dr. B. R. Ambedkar Station, Vidhana Soudha|Sir M. Visvesvaraya Stn., Central College|Nadaprabhu Kempegowda Station, Majestic|Krantivira Sangolli Rayanna Railway Station|Magadi Road|Sri Balagangadharanatha Swamiji Station, Hosahalli|Vijayanagar|Attiguppe|Deepanjali Nagar|Mysore Road|Pantharapalya - Nayandahalli|Rajarajeshwari Nagar|Jnanabharathi|Pattanagere|Kengeri Bus Terminal|Kengeri|Challaghatta"),
 'green': dict(colour=None, st="Madavara|Chikkabidarakallu|Manjunathanagara|Nagasandra|Dasarahalli|Jalahalli|Peenya Industry|Peenya|Goraguntepalya|Yeshwantpur|Sandal Soap Factory|Mahalakshmi|Rajajinagar|Mahakavi Kuvempu Road|Srirampura|Mantri Square Sampige Road|Nadaprabhu Kempegowda Station, Majestic|Chickpete|Krishna Rajendra Market|National College|Lalbagh|South End Circle|Jayanagar|Rashtreeya Vidyalaya Road|Banashankari|Jaya Prakash Nagar|Yelachenahalli|Konanakunte Cross|Doddakallasandra|Vajarahalli|Thalaghattapura|Silk Institute"),
 'yellow': dict(colour=None, st="Rashtreeya Vidyalaya Road|Ragigudda|Jayadeva Hospital|BTM Layout|Central Silk Board|Bommanahalli|Hongasandra|Kudlu Gate|Singasandra|Hosa Road|Beratena Agrahara|Electronic City|Infosys Foundation Konappana Agrahara|Huskur Road|Biocon Hebbagodi|Delta Electronics Bommasandra"),
 'pink': dict(colour='#FF49A7', st="Kalena Agrahara|Hulimavu|Bilekahalli IIM-B|N S Palya|Jayadeva Hospital|Suddaguntepalya|Dairy Circle|Lakkasandra|Langford Town|Rashtriya Military School|Mahatma Gandhi Road|Shivajinagar|Cantonment|Pottery Town|Tannery Road|Venkateshapura|Kadugundanahalli|Nagawara"),
 'blue': dict(colour='blue', st="Central Silk Board|HSR Layout|Agara Lake|InMobi Ibbaluru|Prestige Bellandur|Embassy Tech Village Kadubeesanahalli|Kodibisanahalli|Marathahalli|ISRO|Doddanakundi|Bagmane DRDO Sports Complex|Saraswathi Nagar|Krishnarajapuram|Kasturinagara|Horamavu|HRBR Layout|Kalyan Nagar|HBR Layout|Nagawara|Veerannapalya|Kempapura|Hebbal|Kodigehalli|Jakkur Cross|Yelahanka|Bagalur Cross|Doddajala|Airport City|KIAL Terminals"),
 'orange1': dict(colour='orange', st="JP Nagar 4th Phase|JP Nagar 5th Phase|JP Nagar|Kadirenahalli|Kamakhya Junction|Hosakerehalli|Dwarka Nagar|Mysuru Road|Nagarbhavi Circle|Vinayaka Layout|Papareddypalya|BDA Complex Nagarbhavi|Sumanahalli Cross|Chowdeshwari Nagara|Freedom Fighters' Colony|Kanteerava Nagar|Peenya|Muthyala Nagar|BEL Circle|Nagashettyhalli|Hebbal|Kempapura"),
 'orange2': dict(colour=None, st="Hosahalli|KHB Colony|Kamakshipalya|Sumanahalli Cross|Sunkadakatte|Herohalli|Byadarahalli|Kamath Layout|Kadabagere"),
 'red': dict(colour='red', st="Hebbal|Ganga Nagar|Mekhri Circle|Palace Guttahalli|Bengaluru Golf Course|Basaveshwara Circle|KR Circle|Town Hall|Shanthi Nagar|NIMHANS|Dairy Circle|Koramangala 2nd Block|Koramangala 3rd Block|Jakkasandra|Agara|Ibbalur|Bellandur Gate|Kaikondrahalli|Doddakanelli|Carmelaram|Ambedkar Nagar|Muthanallur Cross|Dommasandra|Sompura|Kada Agrahara Road|Sarjapura|Sarjapura Terminal"),
}
out = {}
for lid, L in LINES.items():
    sts = []
    for n in L['st'].split('|'):
        p = None
        if lid in ('purple', 'green', 'yellow'): p = find(n) or MANUAL.get(n)
        else:
            p = find(n, ('plan',), L['colour']) or find(n, ('plan',)) or find(n, ('open',))
            if lid == 'pink' and n in ('Jayadeva Hospital',): p = find(n)
            if lid == 'orange1' and n == 'JP Nagar 4th Phase': p = find('JP Nagar 4th Phase', ('plan',), 'orange')
        if not p: print('!! missing', lid, n); continue
        sts.append({'name': n, 'lat': p[0], 'lng': p[1]})
    pts = []; straight = 0
    for a, b in zip(sts, sts[1:]):
        pa, pb = (a['lat'], a['lng']), (b['lat'], b['lng'])
        c = CH.get(lid) or (CH['pinkopen'] if lid == 'pink' else None)
        seg = (chain_seg(c, pa, pb) if c else None) or path(pa, pb)
        if not seg: seg = [pa, pb]; straight += 1; print('   straight:', lid, a['name'], '->', b['name'], round(hav(pa,pb)))
        else: seg = [pa] + list(seg) + [pb]
        a['segStart'] = len(pts); pts += seg
    km = sum(hav(p, q) for p, q in zip(pts, pts[1:]))/1000
    out[lid] = {'stations': sts, 'path': [[round(p[0], 5), round(p[1], 5)] for p in pts]}
    segs=[round(hav((a['lat'],a['lng']),(b['lat'],b['lng']))) for a,b in zip(sts,sts[1:])]
    print(f'{lid:8} stations {len(sts):3}  km {km:6.1f}  straight segs {straight}  pts {len(pts)}')
json.dump(out, open(f'{B}/osm_lines.json', 'w'))
