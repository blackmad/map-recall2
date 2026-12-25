"""2. Up to three views of each houseboat's long sides: 4-32 m off, not past another boat.
Run from the repository root, in the order of the numbers; pictures and working files go to .cache/houseboat-looks/."""
# for each boat: best view of a long side from the water
import json,math,numpy as np
B=json.load(open('public/data/extracts/amsterdam/houseboats.json'))['boats']
P=json.load(open('.cache/houseboat-looks/waterpanos.json')); LA=52.37; KX=111320*math.cos(math.radians(LA)); KY=111250
px=np.array([[p[2]*KX,p[3]*KY] for p in P]); yr=np.array([int(p[1][:4]) for p in P])
def rect(r):
  h=np.array([[a*KX,b*KY] for a,b in r]); 
  if (h[0]==h[-1]).all(): h=h[:-1]
  best=None
  for i in range(len(h)):
    d=h[(i+1)%len(h)]-h[i]; n=np.hypot(*d)
    if n<.3: continue
    u=d/n; v=np.array([-u[1],u[0]]); a=h@u; b=h@v; A=np.ptp(a)*np.ptp(b)
    if best is None or A<best[0]: best=(A,u,v,a.min(),a.max(),b.min(),b.max())
  A,u,v,a0,a1,b0,b1=best
  if b1-b0>a1-a0: u,v,a0,a1,b0,b1=v,-u,b0,b1,-a1,-a0
  return u,v,a0,a1,b0,b1,h
G={}
for i,(x,y) in enumerate(px): G.setdefault((int(x//40),int(y//40)),[]).append(i)
R=[rect(b['ring']) for b in B]; C=np.array([r[-1].mean(0) for r in R])
def seg(p,q,h):
  for i in range(len(h)):
    a,b=h[i],h[(i+1)%len(h)]; d=q-p; e=b-a; D=d[0]*e[1]-d[1]*e[0]
    if abs(D)<1e-9: continue
    w=a-p; t=(w[0]*e[1]-w[1]*e[0])/D; s=(w[0]*d[1]-w[1]*d[0])/D
    if 0<t<.985 and 0<=s<=1: return True
  return False
out=[]
for i,b in enumerate(B):
  if b.get('stale'): continue
  u,v,a0,a1,b0,b1,h=R[i]; near=np.where(np.hypot(*(C-C[i]).T)<60)[0]; c=[]
  for sg,bb in ((-1,b0),(1,b1)):
    for f in (.3,.5,.7):
      q=u*(a0+(a1-a0)*f)+v*bb; n=v*sg
      gx,gy=int(q[0]//40),int(q[1]//40)
      for k in [k for dx in(-1,0,1) for dy in(-1,0,1) for k in G.get((gx+dx,gy+dy),[])]:
        w=px[k]-q; d=np.hypot(*w); cs=(w@n)/max(d,.1)
        if d<4 or d>32 or cs<.6: continue
        c.append((abs(d-9)/9+(1-cs)*1.5+(.5 if yr[k]<2020 else 0),k,sg,f,d,cs,q))
  c.sort(key=lambda t:t[0]); views=[]
  for s,k,sg,f,d,cs,q in c[:40]:
    if any(o!=i and seg(px[k],q,R[o][-1]) for o in near): continue
    if any(z['pano']==P[k][0] for z in views): continue
    w=q-px[k]; views.append(dict(pano=P[k][0],year=P[k][1],heading=math.degrees(math.atan2(w[0],w[1]))%360,d=float(d),cs=float(cs),side=sg,f=f))
    if len(views)==3: break
  out.append(dict(id=b['id'],L=float(a1-a0),W=float(b1-b0),levels=b.get('levels',1),form=b.get('form'),views=views))
json.dump(out,open('.cache/houseboat-looks/views.json','w')); print(len(out),sum(1 for o in out if o['views']),sum(len(o['views']) for o in out))
