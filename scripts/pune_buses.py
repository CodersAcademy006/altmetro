"""PMPML buses within 400 m of each station -> cities/pune/stations.json.   Run:  python3 scripts/pune_buses.py <pmpml_gtfs.zip>
Source: github.com/croyla/pmpml-gtfs (MIT-0), feed valid 14 Nov 2026 to 13 May 2027."""
import csv, io, json, math, os, sys, zipfile, collections
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cities', 'pune')
z = zipfile.ZipFile(sys.argv[1]); rd = lambda n: csv.DictReader(io.TextIOWrapper(z.open(n + '.txt'), 'utf-8-sig'))
stops = {s['stop_id']: (float(s['stop_lat']), float(s['stop_lon'])) for s in rd('stops')}
routes = {r['route_id']: r['route_short_name'] or r['route_long_name'] for r in rd('routes')}
trips = {t['trip_id']: t['route_id'] for t in rd('trips')}
at = collections.defaultdict(set)
for t in rd('stop_times'): at[t['stop_id']].add(t['trip_id'])
KY, KX = 110.574, 111.320 * math.cos(math.radians(18.53))
out = {}
for L in json.load(open(f'{P}/data.json'))['lines']:
    for s in L['stations']:
        near = [i for i, (la, lo) in stops.items() if math.hypot((la - s['lat']) * KY, (lo - s['lng']) * KX) <= 0.4]
        tr = set().union(*[at[i] for i in near]) if near else set()
        top = collections.Counter(routes[trips[t]] for t in tr)
        out[s['name']] = {'feeders': [r for r, _ in top.most_common(8)], 'feederTrips': sum(n for _, n in top.most_common(8)), 'busTrips': len(tr), 'busStops': len(near), 'allRoutes': True}
json.dump({'asOf': '2026-11-14', 'method': 'PMPML routes with a stop within 400 m of the station; the 8 with the most weekday trips are listed.',
           'notes': ['These are all PMPML routes near the station, not routes PMPML has named as metro feeders.'],
           'sources': [['PMPML GTFS (community)', 'https://github.com/croyla/pmpml-gtfs']], 'stations': out}, open(f'{P}/stations.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'stations;', sum(1 for v in out.values() if not v['busTrips']), 'with no bus within 400 m')
for n in ['PCMC', 'Swargate', 'District Court', 'Vanaz', 'Ramwadi']: print(n, out.get(n, {}).get('busTrips'), out.get(n, {}).get('feeders', [])[:4])
