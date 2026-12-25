# Overture Maps places (businesses with an address or a website) in the game's city box, read from the release's public
# parquet with pyarrow: only the row groups that touch the box are downloaded (about a minute).
#   uv run --with pyarrow python -I scripts/shops/fetch-overture.py <release> .cache/shops/overture.json
# Licence: CDLA-Permissive-2.0 (Overture Maps Foundation); records from Foursquare are Apache-2.0.
import json, os, sys
import pyarrow.dataset as ds, pyarrow.fs as fs

release, out = sys.argv[1], sys.argv[2]
W, S, E, N = 4.70, 52.27, 5.11, 52.44
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY') or None,
                     **({'tls_ca_file_path': os.environ['SSL_CERT_FILE']} if os.environ.get('SSL_CERT_FILE') else {}))
places = ds.dataset(f'overturemaps-us-west-2/release/{release}/theme=places/type=place/', filesystem=s3, format='parquet')
x, y = ds.field('bbox', 'xmin'), ds.field('bbox', 'ymin')
cols = ['id', 'names', 'taxonomy', 'confidence', 'websites', 'operating_status', 'addresses', 'sources', 'bbox']
rows = places.to_table(columns=cols, filter=(x >= W) & (x <= E) & (y >= S) & (y <= N)).to_pylist()
json.dump({'release': release, 'places': [{
    'id': r['id'], 'name': r['names']['primary'], 'cat': (r['taxonomy'] or {}).get('primary'),
    'top': ((r['taxonomy'] or {}).get('hierarchy') or [None])[0], 'conf': r['confidence'], 'status': r['operating_status'],
    'web': next((w for w in (r['websites'] or []) if w), None), 'addr': (r['addresses'] or [{}])[0].get('freeform'),
    'src': sorted({s['dataset'] for s in r['sources'] if s['property'] == ''}),
    'lng': round(r['bbox']['xmin'], 6), 'lat': round(r['bbox']['ymin'], 6)} for r in rows]}, open(out, 'w'), ensure_ascii=False)
print(f'{len(rows)} places -> {out}')
