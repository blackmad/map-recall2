# Lane r25-a-fsq-20261129: Foursquare OS Places for the inner city only, streamed from the gated Hugging Face dataset
# with DuckDB httpfs (row-group pruning on latitude/longitude; no file is downloaded whole). David accepted the
# dataset's terms on 2026-11-29; the token is read by DuckDB's huggingface credential chain from
# ~/.cache/huggingface/token and never appears in a URL, a log or this repo.
#   uv run --with duckdb python -I scripts/retail-ground/fsq-places.py [--release=2026-11-17] [--files=84,85,94]
#     [--out=data/retail-ground/fsq-places-amsterdam-<release>.json] [--closed]
# --closed (lane shop-tenant-data-20261211, the staleness score) keeps the CLOSED places instead (date_closed set), same
# categories and columns, to data/retail-ground/fsq-closed-amsterdam-<release>.json: a same-name closed record near an
# OSM shop is one of the signals scripts/retail-ground/staleness.ts reads.
# Without --files it reads every file's footer (100 files, about 2 minutes) and keeps those whose row groups touch the
# box. Output: open places (date_closed IS NULL) in shopfront-relevant categories, one array row per place:
#   [fsq_place_id, name, lat, lng, address, fsq_category_labels (indices into `labels`), date_refreshed, date_closed]
# Licence: FSQ OS Places, Apache 2.0 (Foursquare Labs, Inc.).
import json, sys, time, datetime, duckdb

arg = lambda n, d=None: next((a.split('=', 1)[1] for a in sys.argv if a.startswith(f'--{n}=')), d)
release = arg('release', '2026-11-17')
CLOSED = '--closed' in sys.argv
out = arg('out', f"data/retail-ground/fsq-{'closed' if CLOSED else 'places'}-amsterdam-{release.replace('-', '')}.json")
# The high-street census's box (the broad Overpass cache, .cache/retail-ground/overpass-broad-20261129.json), padded.
W, S, E, N = 4.84, 52.335, 4.96, 52.40
# Top-level classes that can stand behind a shopfront; offices, factories and the like are dropped below.
KEEP = ('Dining and Drinking', 'Retail', 'Business and Professional Services', 'Health and Medicine', 'Arts and Entertainment', 'Sports and Recreation')
DROP = ('Business and Professional Services > Office', 'Business and Professional Services > Factory', 'Business and Professional Services > Convention Center',
        'Business and Professional Services > Technology Business', 'Business and Professional Services > Advertising Agency', 'Business and Professional Services > Legal Service',
        'Business and Professional Services > Design Studio', 'Business and Professional Services > Business Center', 'Business and Professional Services > Event Space')
base = f'hf://datasets/foursquare/fsq-os-places/release/dt={release}/places/parquet/places_%06d.parquet'

con = duckdb.connect()
con.execute('INSTALL httpfs; LOAD httpfs;')
con.execute('CREATE SECRET hf (TYPE huggingface, PROVIDER credential_chain);')
t0 = time.time()
if arg('files'):
    files = [base % int(i) for i in arg('files').split(',')]
else:
    files = []
    for i in range(100):
        f = base % i
        rgs = con.execute(f"""SELECT max(CASE WHEN path_in_schema='latitude' THEN stats_min END)::DOUBLE, max(CASE WHEN path_in_schema='latitude' THEN stats_max END)::DOUBLE,
          max(CASE WHEN path_in_schema='longitude' THEN stats_min END)::DOUBLE, max(CASE WHEN path_in_schema='longitude' THEN stats_max END)::DOUBLE
          FROM parquet_metadata('{f}') WHERE path_in_schema IN ('latitude','longitude') GROUP BY row_group_id""").fetchall()
        if any(la1 >= S and la0 <= N and lo1 >= W and lo0 <= E for la0, la1, lo0, lo1 in rgs): files.append(f)
    print(f'footers: {len(files)} files touch the box ({time.time() - t0:.0f} s)')
rows = con.execute(f"""SELECT fsq_place_id, name, latitude, longitude, address, fsq_category_labels, date_refreshed, date_closed
  FROM read_parquet({files}) WHERE latitude BETWEEN {S} AND {N} AND longitude BETWEEN {W} AND {E}""").fetchall()
closed = sum(1 for r in rows if r[7] is not None)
keep = lambda labels: bool(labels) and any(l.split(' > ')[0] in KEEP and not l.startswith(DROP) for l in labels)
kept = sorted((r for r in rows if (r[7] is not None if CLOSED else r[7] is None) and keep(r[5])), key=lambda r: r[0])
# The category labels are long and repeat: each row names them by index into `labels`.
labels = sorted({l for r in kept for l in r[5]})
li = {l: i for i, l in enumerate(labels)}
places = [[r[0], r[1], round(r[2], 6), round(r[3], 6), r[4], [li[l] for l in r[5]], r[6] and str(r[6]), r[7] and str(r[7])] for r in kept]
json.dump({
    'dataset': 'foursquare/fsq-os-places (Hugging Face)', 'release': f'dt={release}', 'licence': 'Apache-2.0 (FSQ OS Places, Foursquare Labs, Inc.)',
    # The dataset's NOTICE.txt, which Apache-2.0 section 4(d) asks a redistribution to carry.
    'notice': 'Copyright 2024 Foursquare Labs, Inc. All rights reserved. Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND.',
    'fetched': datetime.date.today().isoformat(), 'bbox': [W, S, E, N], 'filter': f"date_closed IS {'NOT ' if CLOSED else ''}NULL; categories in KEEP minus DROP (scripts/retail-ground/fsq-places.py{' --closed' if CLOSED else ''})",
    'counts': {'inBox': len(rows), 'closed': closed, 'kept': len(places)},
    'columns': ['fsq_place_id', 'name', 'lat', 'lng', 'address', 'fsq_category_labels (indices into labels)', 'date_refreshed', 'date_closed'], 'labels': labels, 'places': places,
}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(rows)} in box, {closed} closed, {len(places)} kept -> {out} ({time.time() - t0:.0f} s)')
