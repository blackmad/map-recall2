import pickle,json,numpy as np,re,math,sys
from shapely.geometry import Polygon,Point,box as B
from shapely.strtree import STRtree
from pyproj import Transformer
TR=Transformer.from_crs(4326,28992,always_xy=True)
T=float(sys.argv[1]) if len(sys.argv)>1 else .55
K=[c for c in pickle.load(open('all.pkl','rb')) if c['p']>=T]
def rect(c):
  d=np.array(c['dir']); n=np.array([-d[1],d[0]]); o=np.array([c['x'],c['y']]); a,b=d*c['L']/2,n*c['W']/2
  return Polygon([o+a+b,o+a-b,o-a-b,o-a+b])
for c in K: c['r']=rect(c)
E='/home/user/mb/public/data/extracts/amsterdam/'
hb=[]
for b in json.load(open(E+'houseboats.json'))['boats']:
  p=Polygon(np.c_[TR.transform(*np.array(b['ring']).T)]).buffer(0); hb.append(p)
ht=STRtree(hb); n0=len(K)
K=[c for c in K if not any(hb[i].intersection(c['r']).area>.25*c['r'].area for i in ht.query(c['r']))]; print('houseboats took',n0-len(K))
hire=[]
for m in re.finditer(r"at: \[([\d.]+), ([\d.]+)\].*boats: (\[\[.*\]\]) \}",open('sloops.ts').read()):
  x,y=TR.transform(float(m[1]),float(m[2])); hire+= [Point(x+b[0],y+b[1]).buffer(2.2) for b in json.loads(m[3])]
print('hire boats',len(hire)); hi=STRtree(hire); n0=len(K); K=[c for c in K if not any(hire[i].intersects(c['r']) for i in hi.query(c['r']))]; print('hirers took',n0-len(K))
K.sort(key=lambda c:-(c['p']+.012*min(c['L'],9))); out=[]; tree={}
for c in K:
  g=(int(c['x']//20),int(c['y']//20)); near=[o for i in(-1,0,1) for j in(-1,0,1) for o in tree.get((g[0]+i,g[1]+j),[])]
  if any(o['r'].intersection(c['r']).area>.3*min(o['r'].area,c['r'].area) for o in near): continue
  out.append(c); tree.setdefault(g,[]).append(c)
print('boats',len(out)); L=np.array([c['L'] for c in out]); W=np.array([c['W'] for c in out]); print(np.percentile(L,[5,25,50,75,95]),np.percentile(W,[5,25,50,75,95]))
pickle.dump(out,open('boats.pkl','wb'))
