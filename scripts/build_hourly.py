"""Real hourly loads on the metro lines that were open in Aug 2025: cities/bengaluru/hourly.json.
Input: BMRCL station-to-station hourly counts (RTI, via Vonter/bmrcl-ridership-hourly, ODbL): research/bmrcl/stationpair-hourly.csv.zip.
Each trip is put on its route (the network was a tree: Purple, Green, Yellow; Pink opened later). Kept: Purple and Green and counted on every section it passes,
in the hour it passes it (entry hour, plus the riding time to that section). The result: for each line, hour and direction, the people on
each section. Weekdays 11 to 18 Aug 2025 (Yellow Line open from 11 Aug), without the 15 Aug holiday.
Run from scripts/:  python3 -I build_hourly.py"""
import zipfile, io, csv, json, os, collections, datetime

B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
D = json.load(open(os.path.join(B, 'cities', 'bengaluru', 'data.json')))
LINES = ['purple', 'green', 'yellow']   # the routes; trips that change lines are counted on each line they use
KEEP = ['purple', 'green']   # Yellow ran every 25 min with 3 trains that week: too unlike today, so the app uses the model for it
DAYS = {'2025-08-11', '2025-08-12', '2025-08-13', '2025-08-14', '2025-08-18'}   # weekdays; 15 Aug is Independence Day
KMH, WAIT = 34, 3   # speed with stops (city.json par) and an average wait, to place a trip's sections in the right hour

lines = {L['id']: L for L in D['lines'] if L['id'] in LINES}
node = {}   # station name -> list of (line, index)
for lid, L in lines.items():
    for i, s in enumerate(L['stations']): node.setdefault(s['name'], []).append((lid, i))
# graph: neighbours along each line
adj = collections.defaultdict(list)
for lid, L in lines.items():
    st = L['stations']
    for i in range(len(st) - 1):
        a, b, km = st[i]['name'], st[i + 1]['name'], st[i + 1]['d'] - st[i]['d']
        adj[a].append((b, lid, i, +1, km)); adj[b].append((a, lid, i, -1, km))
def route(o, d):
    """the unique path from o to d: list of (line, section index, direction, km before this section)"""
    prev = {o: None}; q = [o]
    while q:
        u = q.pop(0)
        if u == d: break
        for v, lid, i, dr, km in adj[u]:
            if v not in prev: prev[v] = (u, lid, i, dr, km); q.append(v)
    if d not in prev: return None
    steps = []; u = d
    while prev[u]: p, lid, i, dr, km = prev[u]; steps.append((lid, i, dr, km)); u = p
    steps.reverse(); out = []; acc = 0
    for lid, i, dr, km in steps: out.append((lid, i, dr, acc)); acc += km
    return out

load = {lid: [[[0.0] * (len(L['stations']) - 1) for _ in range(2)] for _ in range(24)] for lid, L in lines.items()}   # [hour][dir][section]
board = {lid: [0.0] * 24 for lid in lines}
cache, miss, total, days = {}, collections.Counter(), 0, set()
z = zipfile.ZipFile(os.path.join(B, 'research', 'bmrcl', 'stationpair-hourly.csv.zip'))
with z.open(z.namelist()[0]) as fh:
    for r in csv.DictReader(io.TextIOWrapper(fh, encoding='utf-8'), delimiter=';'):
        if r['Date'] not in DAYS: continue
        o, d, h, n = r['Origin Station'], r['Destination Station'], int(r['Hour']), int(r['Ridership'])
        days.add(r['Date']); total += n
        if o == d: continue
        if o not in node or d not in node: miss[o if o not in node else d] += n; continue
        key = (o, d)
        if key not in cache: cache[key] = route(o, d)
        path = cache[key]
        if not path: miss[o + ' > ' + d] += n; continue
        seen = set()
        for lid, i, dr, km0 in path:
            if lid not in seen: seen.add(lid); board[lid][h] += n   # a boarding on each line the trip uses
            t = WAIT + km0 / KMH * 60   # minutes from entering to passing this section. Entries are spread evenly over their hour, so a share
            k = int(t // 60); f = (t % 60) / 60   # t mod 60 / 60 of them pass in the next hour, the rest in this one
            for hh, w in ((h + k, 1 - f), (h + k + 1, f)):
                if hh < 24 and w > 0: load[lid][hh][0 if dr > 0 else 1][i] += n * w
nd = len(days)
out = {'asOf': 'Weekdays 11 to 18 Aug 2025 (without 15 Aug)', 'days': nd, 'source': 'BMRCL station-to-station hourly counts (RTI), via Vonter/bmrcl-ridership-hourly (ODbL)',
       'note': 'Each trip is counted on every section it passes, in the hour it passes it. The Pink Line opened later and is not in these counts.', 'lines': {}}
for lid, L in lines.items():
    if lid not in KEEP: continue
    st = L['stations']; heads = [st[-1]['name'], st[0]['name']]
    hours = []
    for h in range(24):
        dirs = []
        for k in range(2):
            arr = load[lid][h][k]; mx = max(arr); i = arr.index(mx)
            a, b = (st[i]['name'], st[i + 1]['name']) if k == 0 else (st[i + 1]['name'], st[i]['name'])
            dirs.append({'max': round(mx / nd), 'from': a, 'to': b, 'sec': [round(v / nd) for v in arr]})
        hours.append({'board': round(board[lid][h] / nd), 'dirs': dirs})
    out['lines'][lid] = {'towards': heads, 'hours': hours}
json.dump(out, open(os.path.join(B, 'cities', 'bengaluru', 'hourly.json'), 'w'), separators=(',', ':'))
print('days', nd, 'trips a day', round(total / nd), 'not placed', sum(miss.values()) // max(1, nd), dict(miss.most_common(5)))
for lid, v in out['lines'].items():
    pk = max(range(24), key=lambda h: max(d['max'] for d in v['hours'][h]['dirs']))
    d = max(v['hours'][pk]['dirs'], key=lambda d: d['max'])
    print(f"{lid:7} boardings {sum(x['board'] for x in v['hours']):>7}  busiest hour {pk}:00  {d['max']:>6} people/hour  {d['from']} > {d['to']}")
