"""1. Every panorama the city took from the water (tag surface-water, 96,624 on 2026-12-23).
Run from the repository root, in the order of the numbers; pictures and working files go to .cache/houseboat-looks/."""
import os,json,urllib.request as u,concurrent.futures as f,time
os.makedirs('.cache/houseboat-looks',exist_ok=True)
B='https://api.data.amsterdam.nl/panorama/panoramas/?tags=surface-water&srid=4326&page_size=1000&bbox='
def get(url):
  for a in range(5):
    try: return json.load(u.urlopen(url,timeout=60))
    except Exception as e: err=e; time.sleep(1+a)
  raise err
j=get('https://api.data.amsterdam.nl/panorama/panoramas/?tags=surface-water&srid=4326&page_size=3'); print({k:v for k,v in j.items() if k!='_embedded'})
def rng(p):
  out=[];
  r=get(f'https://api.data.amsterdam.nl/panorama/panoramas/?tags=surface-water&srid=4326&page_size=2000&page={p}')
  for x in r['_embedded']['panoramas']: out.append((x['pano_id'],x['timestamp'][:10],*x['geometry']['coordinates'],x['heading']))
  return out,r['_links'].get('next',{}).get('href')
with f.ThreadPoolExecutor(6) as ex: R=list(ex.map(rng,range(1,50)))
A=[x for r in R for x in r[0]]; json.dump(A,open('.cache/houseboat-looks/waterpanos.json','w')); import collections; print(len(A),collections.Counter(a[1][:7] for a in A).most_common(20))
