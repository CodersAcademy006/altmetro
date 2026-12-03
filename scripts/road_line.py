"""Centre line of one road from OpenStreetMap, for a line drawn along that road (scripts/build_data.py reads the result).
Input: an Overpass download with the road's ways (research/osm/oar-road.json, query research/osm/oar-road.overpass).
Both carriageways of a divided road are joined into one centre line: the road's points are put in 60 m steps along its
west-to-east direction and averaged. Flyovers and underpasses on the road are kept (a line underground follows the road above).
Output: research/oar/road-line.json ([[lat, lng], ...], west to east), small enough to keep in the repository.
Run: python3 scripts/road_line.py"""
import json, math, os
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = ('HAL Old Airport Road', 'Varthur Road')          # Old Airport Road, then Varthur Road from Marathahalli to Varthur Kodi
WEST, EAST = 77.6205, 77.7457                              # the west end of HAL Old Airport Road; Varthur Kodi junction
E = json.load(open(os.path.join(B, 'research', 'osm', 'oar-road.json')))['elements']
pts = [(p['lat'], p['lon']) for w in E if w['type'] == 'way' and w['tags'].get('name') in NAMES and 'highway' in w['tags'] and not w['tags'].get('highway', '').endswith('_link')
       for p in w['geometry'] if WEST <= p['lon'] <= EAST]
KX = 111.32 * math.cos(math.radians(12.96)); STEP = 0.06 / KX   # 60 m in degrees of longitude
bins = {}
for la, lo in pts: bins.setdefault(int((lo - WEST) / STEP), []).append((la, lo))
line = []
for k in sorted(bins):
    b = bins[k]; la = sorted(x[0] for x in b)[len(b) // 2]   # the middle latitude: a side road that shares the name does not pull the line
    line.append([round(la, 5), round(sum(x[1] for x in b) / len(b), 5)])
# smooth over 3 steps so the two carriageways do not zigzag
sm = [line[0]] + [[round((line[i - 1][0] + line[i][0] + line[i + 1][0]) / 3, 5), line[i][1]] for i in range(1, len(line) - 1)] + [line[-1]]
keep = [sm[0]]   # drop points closer than 45 m to the last one kept (bins with few points make small kinks)
for q in sm[1:-1]:
    if math.hypot((q[0] - keep[-1][0]) * 110.574, (q[1] - keep[-1][1]) * KX) >= 0.045: keep.append(q)
sm = keep + [sm[-1]]
os.makedirs(os.path.join(B, 'research', 'oar'), exist_ok=True)
json.dump({'source': 'OpenStreetMap (ODbL) via Overpass, ' + ', '.join(NAMES), 'stepM': 60, 'points': sm}, open(os.path.join(B, 'research', 'oar', 'road-line.json'), 'w'))
km = sum(math.hypot((a[0] - b[0]) * 110.574, (a[1] - b[1]) * KX) for a, b in zip(sm, sm[1:]))
print(f'road-line.json: {len(sm)} points, {km:.1f} km, from {sm[0]} to {sm[-1]}')
