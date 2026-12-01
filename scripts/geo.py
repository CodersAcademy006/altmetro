"""Small helpers: distances, cached OSRM road-following, cached Nominatim lookups (OpenStreetMap data, ODbL)."""
import json, math, os, time, urllib.request, urllib.parse, hashlib
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research')
CACHE_F = os.path.join(B, 'geo_cache.json')
try: CACHE = json.load(open(CACHE_F))
except Exception: CACHE = {}
UA = {'User-Agent': 'metro-map-research/1.0'}
def save(): json.dump(CACHE, open(CACHE_F, 'w'))
def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 6371000*2*math.asin(math.sqrt(h))
def plen(p): return sum(hav(a, b) for a, b in zip(p, p[1:]))
def _get(url, wait):
    k = hashlib.md5(url.encode()).hexdigest()
    if k in CACHE: return CACHE[k]
    for t in range(4):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40)); break
        except Exception as e:
            d = None; time.sleep(3*(t+1))
    time.sleep(wait); CACHE[k] = d; save(); return d
def osrm(points):
    """points [(lat,lng)...] -> road-following path [(lat,lng)...] or None"""
    c = ';'.join(f'{p[1]:.5f},{p[0]:.5f}' for p in points)
    d = _get(f'https://router.project-osrm.org/route/v1/driving/{c}?overview=full&geometries=geojson&continue_straight=true', 1.0)
    if not d or d.get('code') != 'Ok': return None
    return [(y, x) for x, y in d['routes'][0]['geometry']['coordinates']]
def geocode(q):
    d = _get('https://nominatim.openstreetmap.org/search?format=json&limit=1&viewbox=76.9,13.5,78.0,12.5&bounded=1&q='+urllib.parse.quote(q), 1.1)
    return (float(d[0]['lat']), float(d[0]['lon'])) if d else None
def revname(lat, lng):
    d = _get(f'https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&lat={lat:.5f}&lon={lng:.5f}', 1.1)
    if not d or 'address' not in d: return None
    a = d['address']
    for k in ('neighbourhood', 'suburb', 'village', 'hamlet', 'town', 'quarter', 'residential', 'city_district', 'road'):
        if a.get(k): return a[k]
    return None
def along(path, dist):
    """point at distance (m) along path"""
    acc = 0
    for a, b in zip(path, path[1:]):
        d = hav(a, b)
        if acc+d >= dist and d > 0:
            t = (dist-acc)/d; return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)
        acc += d
    return path[-1]
def project(path, p):
    """distance along path (m) of the vertex nearest to p"""
    best, bi, acc, accs = 1e18, 0, 0, [0]
    for a, b in zip(path, path[1:]): acc += hav(a, b); accs.append(acc)
    for i, q in enumerate(path):
        d = hav(q, p)
        if d < best: best, bi = d, i
    return accs[bi], best
def simplify(path, tol=12):
    """Douglas-Peucker, tol in metres"""
    if len(path) < 3: return path
    def perp(p, a, b):
        ax, ay = (a[1]-p[1])*108000, (a[0]-p[0])*110574; bx, by = (b[1]-p[1])*108000, (b[0]-p[0])*110574
        dx, dy = bx-ax, by-ay; L = dx*dx+dy*dy
        if L == 0: return math.hypot(ax, ay)
        t = max(0, min(1, -(ax*dx+ay*dy)/L)); return math.hypot(ax+t*dx, ay+t*dy)
    keep = [False]*len(path); keep[0] = keep[-1] = True; st = [(0, len(path)-1)]
    while st:
        i, j = st.pop(); m, mi = 0, None
        for k in range(i+1, j):
            d = perp(path[k], path[i], path[j])
            if d > m: m, mi = d, k
        if mi is not None and m > tol: keep[mi] = True; st += [(i, mi), (mi, j)]
    return [p for p, k in zip(path, keep) if k]
