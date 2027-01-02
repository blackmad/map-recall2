import json,sys,os,concurrent.futures as f,urllib.request,time
T=160; out='/tmp/b/ortho'; os.makedirs(out,exist_ok=True)
layer=sys.argv[1]; box=[float(v) for v in sys.argv[2].split(',')] if len(sys.argv)>2 else None
need=[t for t in json.load(open('/tmp/b/need.json')) if not box or (box[0]<=t[0]*T<=box[2] and box[1]<=t[1]*T<=box[3])]
P=2 # margin metres
def g(t):
  p=f'{out}/{layer}_{t[0]}_{t[1]}.jpg'
  if os.path.exists(p): return 0
  x,y=t[0]*T,t[1]*T
  u=f'https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers={layer}&styles=&crs=EPSG:28992&bbox={x},{y},{x+T},{y+T}&width=2000&height=2000&format=image/jpeg'
  for a in range(4):
    try:
      b=urllib.request.urlopen(u,timeout=40).read()
      if b[:2]!=b'\xff\xd8': raise Exception(b[:100])
      open(p+'.t','wb').write(b); os.rename(p+'.t',p); return len(b)
    except Exception as e: err=e; time.sleep(1.5*(a+1))
  print(t,err); return 0
t0=time.time()
with f.ThreadPoolExecutor(6) as ex: n=list(ex.map(g,need))
print(len(need),sum(n)/1e6,'MB',time.time()-t0)
