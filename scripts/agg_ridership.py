"""Aggregate the BMRCL RTI hourly files (Vonter/bmrcl-ridership-hourly, ODbL) into small JSON.
Run: python3 -I scripts/agg_ridership.py   (from metro-luru/)"""
import zipfile, io, csv, json, datetime, collections, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research', 'bmrcl')
def rows(f):
    z = zipfile.ZipFile(os.path.join(R, f))
    with z.open(z.namelist()[0]) as fh:
        yield from csv.DictReader(io.TextIOWrapper(fh, encoding='utf-8'), delimiter=';')
def wd(d): return datetime.date.fromisoformat(d).weekday()
HOL = {'2025-08-08', '2025-08-15', '2025-08-27', '2025-09-05'}  # Varamahalakshmi, Independence Day, Ganesha, Eid Milad
def agg(f):
    day = collections.defaultdict(lambda: collections.defaultdict(int)); hour = collections.defaultdict(lambda: collections.defaultdict(int))
    for r in rows(f):
        if not r['Date'].startswith('2025-09'): continue
        n = int(r['Ridership']); day[r['Station']][r['Date']] += n
        if wd(r['Date']) < 5 and r['Date'] not in HOL: hour[r['Station']][int(r['Hour'])] += n
    return day, hour
bd, bh = agg('station-hourly.csv.zip'); ed, eh = agg('station-hourly-exits.csv.zip')
dates = sorted({d for s in bd.values() for d in s})
wk = [d for d in dates if wd(d) < 5 and d not in HOL]; we = [d for d in dates if wd(d) >= 5]
out = {'period': 'September 2025', 'days': len(dates), 'weekdays': len(wk), 'stations': {}}
for s in sorted(bd):
    m = lambda dd, ds: round(sum(dd[s].get(d, 0) for d in ds) / max(1, len(ds)))
    out['stations'][s] = {'board': m(bd, dates), 'exit': m(ed, dates), 'boardWk': m(bd, wk), 'exitWk': m(ed, wk), 'boardWe': m(bd, we),
                          'hb': [round(bh[s].get(h, 0) / len(wk)) for h in range(24)], 'he': [round(eh[s].get(h, 0) / len(wk)) for h in range(24)]}
out['daily'] = [{'date': d, 'total': sum(bd[s].get(d, 0) for s in bd)} for d in dates]
# OD: 11-18 Aug 2025 (after Yellow line opened)
od = collections.defaultdict(int); oddays = set(); aug = collections.defaultdict(int)
for r in rows('stationpair-hourly.csv.zip'):
    aug[r['Date']] += int(r['Ridership'])
    if r['Date'] >= '2025-08-11':
        od[(r['Origin Station'], r['Destination Station'])] += int(r['Ridership']); oddays.add(r['Date'])
out['augDaily'] = [{'date': d, 'total': aug[d]} for d in sorted(aug)]
names = sorted(out['stations'])
idx = {n: i for i, n in enumerate(names)}
missing = {a for k in od for a in k if a not in idx}
print('OD names missing from station file:', missing, file=sys.stderr)
out['odDays'] = len(oddays); out['odNames'] = names
out['od'] = [[round(od.get((a, b), 0) / len(oddays), 1) for b in names] for a in names]
json.dump(out, open(os.path.join(R, '..', 'ridership_agg.json'), 'w'))
tot = sum(v['board'] for v in out['stations'].values()); print('stations', len(names), 'avg daily boardings Sep25', tot, 'weekday', sum(v['boardWk'] for v in out['stations'].values()))
print('OD days', len(oddays), 'OD daily total', round(sum(map(sum, out['od']))))
for s in sorted(out['stations'], key=lambda s: -out['stations'][s]['board']): print(f"{out['stations'][s]['board']:>7} {out['stations'][s]['exit']:>7}  {s}")
