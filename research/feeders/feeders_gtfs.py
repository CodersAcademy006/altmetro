"""Extract BMTC metro feeder (MF) routes from the Vonter GTFS and match them to metro stations.

Usage: python3 -I feeders_gtfs.py <gtfs_dir> <data.json> <out_dir>
"""
import csv, json, math, re, sys
from collections import defaultdict

gdir, data_json, out = sys.argv[1], sys.argv[2], sys.argv[3]
R_FEED = 400  # metres: MF route stop within this of a station counts as serving it
MIN_TRIPS = 10  # weekday trips: MF route variants below this (depot runs) are ignored
R_BUS = 400   # metres: catchment for all-bus supply at a station

def hav(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742000 * math.asin(math.sqrt(x))

cal = {}
for r in csv.DictReader(open(f"{gdir}/calendar.txt", encoding="utf-8")):
    cal[r["service_id"]] = r["wednesday"] == "1"

routes = {}
for r in csv.DictReader(open(f"{gdir}/routes.txt", encoding="utf-8")):
    routes[r["route_id"]] = r

def is_mf(name):
    return re.match(r"^(V-?)?MF", name.strip(), re.I) is not None

trip_route = {}
wk_trips = defaultdict(int)          # route_id -> weekday trips
for r in csv.DictReader(open(f"{gdir}/trips.txt", encoding="utf-8")):
    if cal.get(r["service_id"]):
        trip_route[r["trip_id"]] = r["route_id"]
        wk_trips[r["route_id"]] += 1

stops = {}
for r in csv.DictReader(open(f"{gdir}/stops.txt", encoding="utf-8")):
    stops[r["stop_id"]] = (r["stop_name"], float(r["stop_lat"]), float(r["stop_lon"]))

data = json.load(open(data_json, encoding="utf-8"))
stations = []
for line in data["lines"]:
    if line["cat"] != "open":
        continue
    for s in line["stations"]:
        stations.append((line["id"], s["name"], s["lat"], s["lng"]))
stop_near = defaultdict(list)        # stop_id -> station indexes within R_BUS
for i, (lid, sn, la, lo) in enumerate(stations):
    for s, (_, a, b) in stops.items():
        if abs(a - la) < 0.01 and abs(b - lo) < 0.01 and hav(la, lo, a, b) <= R_BUS:
            stop_near[s].append(i)
st_all = defaultdict(set)            # station idx -> distinct weekday trips (all routes)
st_mf = defaultdict(set)             # station idx -> distinct weekday MF trips
route_stops = defaultdict(set)       # MF route_id -> stop ids
stop_trips = defaultdict(int)        # stop_id -> weekday trips (all routes)
stop_mf_trips = defaultdict(int)     # stop_id -> weekday MF trips
first_last = {}
with open(f"{gdir}/stop_times.txt", encoding="utf-8") as f:
    rd = csv.reader(f)
    h = next(rd)
    ti, si = h.index("trip_id"), h.index("stop_id")
    for row in rd:
        rid = trip_route.get(row[ti])
        if rid is None:
            continue
        sid = row[si]
        mf = is_mf(routes[rid]["route_short_name"])
        if mf:
            route_stops[rid].add(sid)
        for i in stop_near.get(sid, ()):
            st_all[i].add(row[ti])
            if mf and wk_trips[rid] >= MIN_TRIPS:
                st_mf[i].add(row[ti])

# MF routes table
mf_rows = []
route_station = defaultdict(set)
for rid, r in routes.items():
    name = r["route_short_name"].strip()
    if not is_mf(name):
        continue
    served = []
    for (lid, sn, la, lo) in stations:
        best = min((hav(la, lo, stops[s][1], stops[s][2]) for s in route_stops[rid]), default=1e9)
        if best <= R_FEED:
            served.append(f"{sn} ({lid}, {int(best)} m)")
            if wk_trips.get(rid, 0) >= MIN_TRIPS:
                route_station[(lid, sn)].add(name)
    mf_rows.append({
        "route": name,
        "base_route": name.split()[0].upper().replace("V-MF", "V-MF").replace("VMF", "V-MF"),
        "variant": " ".join(name.split()[1:]),
        "endpoints": r["route_long_name"],
        "service_type": r["route_desc"],
        "weekday_trips": wk_trips.get(rid, 0),
        "stops": len(route_stops[rid]),
        "metro_stations_within_400m": "; ".join(served),
    })
mf_rows.sort(key=lambda x: (x["base_route"], x["variant"]))
with open(f"{out}/gtfs_mf_routes.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(mf_rows[0].keys()))
    w.writeheader(); w.writerows(mf_rows)

# Station table
st_rows = []
for i, (lid, sn, la, lo) in enumerate(stations):
    near = [s for s, v in stop_near.items() if i in v]
    st_rows.append({
        "line": lid, "station": sn, "lat": la, "lng": lo,
        "mf_routes_within_400m": " | ".join(sorted(route_station.get((lid, sn), set()))),
        "mf_route_variants": len(route_station.get((lid, sn), set())),
        "mf_trips_weekday": len(st_mf[i]),
        "bus_stops_within_400m": len(near),
        "all_bus_trips_weekday": len(st_all[i]),
    })
with open(f"{out}/gtfs_station_feeders.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(st_rows[0].keys()))
    w.writeheader(); w.writerows(st_rows)

tot_trips = sum(x["weekday_trips"] for x in mf_rows)
bases = sorted({x["base_route"] for x in mf_rows})
print("MF route variants:", len(mf_rows), "base routes:", len(bases), "weekday MF trips:", tot_trips)
print("open stations:", len(stations), "with MF within 400 m:", sum(1 for x in st_rows if x["mf_route_variants"]))
by_line = defaultdict(lambda: [0, 0])
for x in st_rows:
    by_line[x["line"]][0] += 1
    by_line[x["line"]][1] += 1 if x["mf_route_variants"] else 0
print(dict(by_line))
