"""3. Their thumbnails (600 x 400, 60 degrees wide): fetch.py 0 for all, n for a sample.
Run from the repository root, in the order of the numbers; pictures and working files go to .cache/houseboat-looks/."""
import json,os,sys,urllib.request as u,concurrent.futures as f,time
os.makedirs('.cache/houseboat-looks/th',exist_ok=True); V=json.load(open('.cache/houseboat-looks/views.json')); n=int(sys.argv[1]); 
J=[(o['id'],k,w) for o in V for k,w in enumerate(o['views'][:2])]
if n: import random; random.seed(4); J=random.sample(J,n)
def g(j):
  p=f'.cache/houseboat-looks/th/{j[0]}_{j[1]}.jpg'
  if os.path.exists(p): return 0
  for a in range(4):
    try:
      b=u.urlopen(f"https://api.data.amsterdam.nl/panorama/thumbnail/{j[2]['pano']}/?heading={j[2]['heading']:.0f}&width=600&aspect=1.5&fov=60",timeout=40).read(); open(p,'wb').write(b); return 1
    except Exception as e: time.sleep(1+a)
  return -1
t=time.time()
with f.ThreadPoolExecutor(8) as ex: R=list(ex.map(g,J))
print(len(J),R.count(1),R.count(-1),time.time()-t)
