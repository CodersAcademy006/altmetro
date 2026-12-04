import osmium, json, sys, os
S,N,W,E = 18.39,18.75,73.65,74.02
out = {'roads': [], 'landuse': [], 'pois': []}
inb = lambda la, lo: S <= la <= N and W <= lo <= E
ts = osmium.io.Reader(sys.argv[1]).header().get('osmosis_replication_timestamp')
for o in osmium.FileProcessor(sys.argv[1]).with_locations():
    t = dict(o.tags)
    if not t: continue
    if o.is_node():
        if not inb(o.location.lat, o.location.lon): continue
        geom = None; la, lo = o.location.lat, o.location.lon
    elif o.is_way():
        geom = [{'lat': n.location.lat, 'lon': n.location.lon} for n in o.nodes if n.location.valid()]
        if not geom or not any(inb(p['lat'], p['lon']) for p in geom): continue
        la = sum(p['lat'] for p in geom)/len(geom); lo = sum(p['lon'] for p in geom)/len(geom)
    else: continue
    e = {'type': 'node' if geom is None else 'way', 'tags': t}
    if geom and t.get('highway', '').replace('_link', '') in ('motorway', 'trunk', 'primary', 'secondary'): out['roads'].append({**e, 'geometry': geom})
    if geom and t.get('landuse') in ('commercial', 'retail', 'industrial'): out['landuse'].append({**e, 'geometry': geom})
    if 'office' in t or 'shop' in t or 'industrial' in t or t.get('man_made') == 'works' or t.get('railway') == 'station' or t.get('amenity') in ('school', 'college', 'university', 'hospital', 'clinic', 'bus_station'):
        out['pois'].append({**e, 'lat': la, 'lon': lo})
for k, v in out.items(): json.dump({'timestamp': ts, 'elements': v}, open(f'{k}.json', 'w'))
print('OSM data as of', ts, {k: len(v) for k, v in out.items()})
