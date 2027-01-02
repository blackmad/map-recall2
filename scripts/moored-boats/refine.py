# sharpen each box on the photo: outline by colour distance from water, tightest rectangle, bows by taper, water round it, colours
import pickle,json,numpy as np,cv2,sys
from scipy import ndimage as nd
from strip import sample
from shapely.geometry import Polygon
PX=.06
def look(c):
  d=np.array(c['dir'],float); d/=np.hypot(*d); n=np.array([-d[1],d[0]]); HL,HW=c['L']/2+2.2,c['W']/2+2.0
  u=np.arange(-HL,HL,PX); v=np.arange(-HW,HW,PX); U,V=np.meshgrid(u,v); X=c['x']+d[0]*U+n[0]*V; Y=c['y']+d[1]*U+n[1]*V
  im=sample(X,Y).astype(np.float32); w=np.array(c['w'],np.float32); diff=nd.uniform_filter(np.abs(im-w).max(2),3)
  inn=(np.abs(U)<c['L']/2+.45)&(np.abs(V)<c['W']/2+.4); best=None
  for thr in(28,45,70):
    m=nd.binary_opening(nd.binary_fill_holes((diff>thr)&inn),iterations=3); lab,k=nd.label(m)
    if not k: continue
    s=nd.sum(m,lab,range(1,k+1)); g=lab==1+int(np.argmax(s)); g=nd.binary_opening(g,iterations=6)
    if g.sum()*PX*PX<1.5: continue
    cs,_=cv2.findContours(g.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); q=max(cs,key=cv2.contourArea); (cx,cy),(a,b),_=r=cv2.minAreaRect(q); bx=cv2.boxPoints(r)
    fill=cv2.contourArea(q)/max(a*b,1); L,W=max(a,b)*PX,min(a,b)*PX
    if not(.75<L/c['L']<1.15 and .6<W/c['W']<1.3): continue
    # a boat fills 68-88 % of its rectangle, and a tighter one is preferred
    sc=-abs(fill-.8)
    if best is None or sc>best[0]: best=(sc,g,bx,L,W,cx,cy,fill)
  out=dict(c)
  if best:
    _,g,bx,L,W,cx,cy,fill=best; e=[bx[1]-bx[0],bx[2]-bx[1]]; e=max(e,key=lambda t:np.hypot(*t)); e=e/np.hypot(*e); uu,vv=u[0]+cx*PX,v[0]+cy*PX
    out.update(x=float(c['x']+d[0]*uu+n[0]*vv),y=float(c['y']+d[1]*uu+n[1]*vv),dir=[float(t) for t in d*e[0]+n*e[1]],L=float(L),W=float(W),fill=float(fill))
    d=np.array(out['dir']); n=np.array([-d[1],d[0]]); 
  else: g=inn; out['fill']=0.; e=np.array([1.,0]); cx,cy=len(u)/2,len(v)/2
  yy,xx=np.nonzero(g); t=((xx-cx)*e[0]+(yy-cy)*e[1])*PX/(out['L']/2); wd=lambda a,b:((t>a)&(t<b)).sum()/(b-a)
  hi_,lo_=wd(.62,.98),wd(-.98,-.62); out['taper']=float((lo_-hi_)/max(lo_+hi_,1))
  ring=nd.binary_dilation(g,iterations=int(1.1/PX))&~nd.binary_dilation(g,iterations=int(.45/PX)); out['wet']=float((diff[ring]<26).mean())
  # water by side: the two long sides
  s=((np.arange(len(v))[:,None]-cy)*e[0]-(np.arange(len(u))[None]-cx)*e[1])*PX; out['sides']=sorted(float((diff[ring&k]<26).mean()) if (ring&k).any() else 0. for k in(s>out['W']/2,s<-out['W']/2))
  core=nd.binary_erosion(g,iterations=max(2,int(.2*out['W']/PX))); rim=nd.binary_erosion(g,iterations=2)&~nd.binary_erosion(g,iterations=6)
  P=im[core] if core.any() else im[g]; Q=im[rim] if rim.any() else im[g]; out.update(core=np.median(P,0).tolist(),coreSd=float(P.mean(1).std()),coreHi=np.percentile(P,85,axis=0).tolist(),coreLo=np.percentile(P,15,axis=0).tolist(),rim=np.percentile(Q,70,axis=0).tolist())
  h=out['L']/2*d; k=out['W']/2*n; o=np.array([out['x'],out['y']]); out['r']=Polygon([o+h+k,o+h-k,o-h-k,o-h+k]); return out
if __name__=='__main__':
  K=pickle.load(open('boats.pkl','rb')); K.sort(key=lambda c:(c['x']//160,c['y']//160)); R=[look(c) for c in K]
  print('sharpened',sum(c['fill']>0 for c in R),'of',len(R)); print('wet',np.percentile([c['wet'] for c in R],[5,10,25,50,75])); pickle.dump(R,open('fine.pkl','wb'))
