# final.pkl -> moored-boats.json: on the game's own water, off jetties and the boat's own route; kind and colours
import pickle,json,gzip,sys,zlib,numpy as np
from shapely.geometry import Polygon,LineString,Point
from shapely.strtree import STRtree
from shapely.ops import unary_union
from pyproj import Transformer
E='/home/user/mb/public/data/extracts/amsterdam/'; TR=Transformer.from_crs(4326,28992,always_xy=True); BK=Transformer.from_crs(28992,4326,always_xy=True)
K=pickle.load(open('final.pkl','rb')); n=len(K); why={}
def drop(name,f):
  global K
  a=len(K); K=[c for c in K if not f(c)]; why[name]=a-len(K)
W=[]
for d in json.load(open('shores.json')):
  for p in d['polys']:
    try: g=Polygon(p[0],p[1:]).buffer(0)
    except Exception: continue
    if not g.is_empty: W.append(g)
wt=STRtree(W); drop('land',lambda c:sum(W[i].intersection(c['r']).area for i in wt.query(c['r']))<.55*c['r'].area)
P=[]
for p in json.loads(gzip.open(E+'piers-v1/piers.json.gz').read())['piers']:
  g=np.c_[TR.transform(*np.array(p['g']).T)]
  P.append(Polygon(g).buffer(0) if p.get('a') and len(g)>3 else LineString(g).buffer(p.get('w',1.6)/2))
pt=STRtree(P); drop('jetty',lambda c:sum(P[i].intersection(c['r']).area for i in pt.query(c['r']))>.35*c['r'].area)
R=[]
for w in json.load(open(E+'water.json')):
  for l in w.get('paths') or [w.get('path') or []]:
    if len(l)>1: R.append(LineString(np.c_[TR.transform(*np.array(l)[:,::-1].T)]))
rt=STRtree(R); drop('route',lambda c:any(R[i].distance(c['r'])<1.2 for i in rt.query(c['r'].buffer(1.2))))
print(n,'->',len(K),why)
HULLS=['#f0eee6','#d9cdb0','#8d9499','#33393f','#27405f','#2d4f41','#a8402f','#9a6a3e','#d9a52e','#3f7fb0']
FITS=['#e9e7df','#b9bcbd','#7d8488','#454b50','#3f77c4','#2b4a86','#4d9a86','#2f6250','#c9b48a','#8f6b47','#b8483a','#d98a3a']
rgb=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
def lab(c):
  c=np.asarray(c,float)/255; c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92); x=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]])@c/np.array([.9505,1,1.089]); f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116); return np.array([116*f[1]-16,500*(f[0]-f[1]),200*(f[1]-f[2])])
HL,FL=[lab(rgb(h)) for h in HULLS],[lab(rgb(h)) for h in FITS]
def near(c,S): c=lab(np.clip(np.array(c)*np.array([1.07,1.03,1.0])+6,0,255)); return int(np.argmin([np.hypot((c[0]-s[0])*.6,np.hypot(c[1]-s[1],c[2]-s[2])*1.4) for s in S]))
cnt={}; rows=[]
for c in K:
  core=np.array(c['core']); hi=np.array(c['coreHi']); lo=np.array(c['coreLo']); sat=core.max()-core.min(); spread=(hi-lo).mean(); L,Wd=c['L'],c['W']
  L=min(max(L,2.6),14); Wd=min(max(Wd*.94,1.1),4.2,L/1.7)
  if (sat>45 and spread<70) or (spread<42 and L<9): k=1
  elif L>6.4 and Wd>2 and (hi.mean()>175 or L>8.5): k=2
  elif L<4.5 and Wd<1.95: k=3
  else: k=0
  bright=np.array(c['rim']); h=near(bright,HULLS and HL); f=near(core,FL)
  if k==2: f=near(hi,FL)
  # The photo sees the rim, not the hull's side: a white or grey rim keeps its colour on seven boats in ten, the rest get a
  # usual hull colour; a colourless well likewise gets sand, teak or navy cushions on six in ten. Fixed per place.
  roll=zlib.crc32(f"{c['x']:.1f},{c['y']:.1f}".encode())
  if h in(0,1,2) and roll%100>=70: h=[4,3,5,3,6,9,3,7][roll//100%8]
  if k in(0,3) and f<=2 and roll//1000%10>=4: f=[8,8,9,5][roll//10000%4]
  d=np.array(c['dir'])*(1 if c['taper']>0 else -1); g=(np.degrees(np.arctan2(d[0],d[1])))%360
  # RD grid north to true north, about a degree at most in Amsterdam
  a=BK.transform(c['x'],c['y']); b=BK.transform(c['x']+d[0]*5,c['y']+d[1]*5); g=np.degrees(np.arctan2((b[0]-a[0])*np.cos(np.radians(a[1])),b[1]-a[1]))%360
  c['k'],c['h'],c['ft']=k,h,f; cnt[k]=cnt.get(k,0)+1; rows.append([round(a[0],6),round(a[1],6),round(g),round(L,1),round(Wd,1),k,h,f])
rows.sort(key=lambda r:(r[1],r[0])); print('open/covered/cabin/dinghy',[cnt.get(i,0) for i in range(4)],'hull',np.bincount([r[6] for r in rows]),'fit',np.bincount([r[7] for r in rows]))
o=dict(version=1,source='City aerial photograph, spring 2026 (PDOK 2026_orthoHR), read by scripts/moored-boats/',attribution='Luchtfoto 2026 © Beeldmateriaal.nl / PDOK, CC BY 4.0',hulls=HULLS,fits=FITS,boats='@')
s=json.dumps(o,separators=(',',':'),ensure_ascii=False).replace('"@"','[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in rows)+'\n]'); open(sys.argv[1],'w').write(s+'\n'); pickle.dump(K,open('pub.pkl','wb')); print(len(s)/1e3,'KB')
