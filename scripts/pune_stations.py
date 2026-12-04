"""Add walking grades, mapped parking and people beyond a walk to cities/pune/stations.json (which holds the bus routes).
Run after build_walk.py with CITY=pune.  Same points and grades as build_stations.py (research/station-access.md, section 7).
ponytail: the grade rules are copied, because build_stations.py does Bengaluru's work on import."""
import json, math, os
import numpy as np
B = os.path.dirname(os.path.abspath(__file__)) + '/..'
load = lambda p: json.load(open(f'{B}/{p}'))
D, W, doc, bn = load('cities/pune/data.json'), load('research/pune/station_walk.json')['stations'], load('cities/pune/stations.json'), load('cities/bengaluru/stations.json')

G = D['pop']; rows, cols = G['rows'], G['cols']
pop = np.array(G['cells'], float).reshape(rows, cols); jobs = np.array(D['zones']['jobs'], float).reshape(rows, cols)
LAT, LNG = np.meshgrid(G['north'] - (np.arange(rows) + .5) * G['dy'], G['west'] + (np.arange(cols) + .5) * G['dx'], indexing='ij')
open_st = [(s['name'], s['lat'], s['lng']) for L in D['lines'] if L['cat'] == 'open' for s in L['stations']]
S = np.array([s[1:] for s in open_st]); ky, kx = 110.574, 111.32 * math.cos(math.radians(18.52))
d = np.sqrt(((LAT.ravel()[:, None] - S[:, 0]) * ky) ** 2 + ((LNG.ravel()[:, None] - S[:, 1]) * kx) ** 2)
i, dm = d.argmin(1), d.min(1); ok = (dm >= 1) & (dm <= 3.5)
need = {s[0]: (int(pop.ravel()[ok & (i == k)].sum()), int(jobs.ravel()[ok & (i == k)].sum())) for k, s in enumerate(open_st)}

for name, m in W.items():
    reach = max(0, min(1, (m['reach'] - .20) / .40)) * 40; p90 = m.get('p90')
    blocks = 4 * (0 if p90 is None else next((p for lim, p in ((110, 10), (130, 8), (150, 6), (170, 4), (190, 2)) if p90 <= lim), 0))
    barrier = max(0, min(1, 1 - (m.get('bigKm') or 0) / 1.5)) * 20; score = round(reach + blocks + barrier)
    o = doc['stations'].setdefault(name, {'feeders': [], 'allRoutes': True})
    o.update(walk=score, grade=next(g for g, lo, _ in bn['grades'] if score >= lo), reach=m['reach'], p90=p90, faces=m.get('blocks'), crossings=m['crossings'],
             bigKm=m['bigKm'], pts=[round(reach, 1), blocks, round(barrier, 1)], ring=m['ring'])
    if m.get('sidewalk') is not None: o['sidewalk'] = m['sidewalk']
    for key, kind in (('parkCar', 'car'), ('parkTw', 'two-wheeler'), ('parkBike', 'bicycle')): o[key] = sum(p['kind'] == kind for p in m.get('parking') or [])
    if name in need: o.update(needPop=need[name][0], needJobs=need[name][1], needCtx='open')
doc['grades'] = bn['grades']
doc['method'] = bn['method'].split(' It rates how')[0] + ' It rates how the streets connect, not footpath quality: OpenStreetMap misses many footpaths and crossings in Pune. ' + doc.get('method', '')
doc['notes'] = doc.get('notes', []) + ['Parking: places mapped in OpenStreetMap within 400 m; no official parking figures are used.']
doc['sources'] = doc.get('sources', []) + [['OpenStreetMap contributors (streets, paths, crossings, parking)', 'https://www.openstreetmap.org/copyright']]
json.dump(doc, open(f'{B}/cities/pune/stations.json', 'w'), separators=(',', ':'))
from collections import Counter
print('graded', len(W), sorted(Counter(v.get('grade', '-') for v in doc['stations'].values()).items()))
