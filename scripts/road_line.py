"""Centre line of one road from OpenStreetMap, for a line drawn along that road (scripts/build_data.py reads the result).
Input: an Overpass download with the road's ways (research/osm/<road>-road.json, query research/osm/<road>-road.overpass).
Both carriageways of a divided road are joined into one centre line: the road's points are put in 60 m steps along the
road's main direction (west to east, or south to north) and averaged. Flyovers and underpasses on the road are kept
(a line underground follows the road above).
Output: research/<road>/road-line.json ([[lat, lng], ...]), small enough to keep in the repository.
Run: python3 scripts/road_line.py"""
import json, math, os
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROADS = {
    # Old Airport Road, then Varthur Road from Marathahalli to Varthur Kodi (Vellara Junction to Varthur Kodi line)
    'oar': dict(names=('HAL Old Airport Road', 'Varthur Road'), axis='lng', lo=77.6205, hi=77.7457),
    # Whitefield Main Road from Varthur Kodi to Hope Farm, then Whitefield - Hoskote Road to Kadugodi (Dommasandra to Kattamanallur Gate line)
    'wf': dict(names=('Whitefield Main Road', 'Hope Farm Underpass', 'Whitefield - Hoskote Road', 'WhiteField  - Hoskote Road', 'WhiteField - Hoskote Road'), axis='lat', lo=12.9564, hi=12.9957),
}
KX = 111.32 * math.cos(math.radians(12.96)); KY = 110.574

def centre(key, names, axis, lo, hi):
    E = json.load(open(os.path.join(B, 'research', 'osm', key + '-road.json')))['elements']
    a, b = ('lon', 'lat') if axis == 'lng' else ('lat', 'lon')   # a: along the road; b: across it
    pts = [(p['lat'], p['lon']) for w in E if w['type'] == 'way' and w['tags'].get('name') in names and 'highway' in w['tags'] and not w['tags'].get('highway', '').endswith('_link')
           for p in w['geometry'] if lo <= p[a] <= hi]
    step = 0.06 / (KX if axis == 'lng' else KY)   # 60 m in degrees along the road
    ia, ib = (1, 0) if axis == 'lng' else (0, 1)
    bins = {}
    for q in pts: bins.setdefault(int((q[ia] - lo) / step), []).append(q)
    line = []
    for k in sorted(bins):
        c = bins[k]; m = sorted(x[ib] for x in c)[len(c) // 2]   # the middle value across the road: a side road that shares the name does not pull the line
        v = sum(x[ia] for x in c) / len(c); line.append([round(v, 5), round(m, 5)] if axis == 'lat' else [round(m, 5), round(v, 5)])
    # smooth across the road over 3 steps so the two carriageways do not zigzag
    sm = [line[0]]
    for i in range(1, len(line) - 1):
        q = list(line[i]); q[ib] = round((line[i - 1][ib] + line[i][ib] + line[i + 1][ib]) / 3, 5); sm.append(q)
    sm.append(line[-1])
    keep = [sm[0]]   # drop points closer than 45 m to the last one kept (bins with few points make small kinks)
    for q in sm[1:-1]:
        if math.hypot((q[0] - keep[-1][0]) * KY, (q[1] - keep[-1][1]) * KX) >= 0.045: keep.append(q)
    sm = keep + [sm[-1]]
    os.makedirs(os.path.join(B, 'research', key), exist_ok=True)
    json.dump({'source': 'OpenStreetMap (ODbL) via Overpass, ' + ', '.join(dict.fromkeys(n.replace('  ', ' ') for n in names)), 'stepM': 60, 'points': sm}, open(os.path.join(B, 'research', key, 'road-line.json'), 'w'))
    km = sum(math.hypot((p[0] - q[0]) * KY, (p[1] - q[1]) * KX) for p, q in zip(sm, sm[1:]))
    print(f'{key}/road-line.json: {len(sm)} points, {km:.1f} km, from {sm[0]} to {sm[-1]}')

for key, r in ROADS.items(): centre(key, **r)
