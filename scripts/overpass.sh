#!/bin/bash
# usage: overpass.sh query-file out-file   (retries across mirrors with backoff)
q="$1"; out="$2"; wait=8
for try in 1 2 3 4 5 6; do
  for host in https://overpass-api.de/api/interpreter https://maps.mail.ru/osm/tools/overpass/api/interpreter https://overpass.kumi.systems/api/interpreter https://overpass.private.coffee/api/interpreter https://overpass.osm.jp/api/interpreter; do
    curl -s -m 170 --data-urlencode "data@$q" "$host" -A "metro-map-research/1.0" -o "$out"
    if python3 -c "import json,sys;d=json.load(open(sys.argv[1]));sys.exit(0 if 'elements' in d else 1)" "$out" 2>/dev/null; then echo "OK $host try $try"; exit 0; fi
  done
  sleep $wait; wait=$((wait*2))
done
echo FAILED; exit 1
