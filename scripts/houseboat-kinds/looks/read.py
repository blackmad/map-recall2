"""4. The main colour of the wall, a barge's cabin and the hull side, brought to one white by the brightest trim in view.
   Horizon at row 282 and a camera 1.6 m over the water, both fitted on boats at 7, 15 and 25 m.
Run from the repository root, in the order of the numbers; pictures and working files go to .cache/houseboat-looks/."""
import json,os,sys,numpy as np
from PIL import Image
from multiprocessing import Pool
F=519.6;H0=282;CAM=1.6
def lab(a):
  a=a.astype(float)/255; a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92)
  M=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]]); x=a@M.T/np.array([.9505,1,1.089]); f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116)
  return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def hexof(c): return '#%02x%02x%02x'%tuple(int(round(v)) for v in c)
def mode(im,box):
  x0,y0,x1,y1=[int(round(v)) for v in box]; x0=max(0,x0);x1=min(600,x1);y0=max(0,y0);y1=min(400,y1)
  if x1-x0<12 or y1-y0<6: return None
  p=im[y0:y1,x0:x1].reshape(-1,3); L=lab(p)
  q=np.floor(L/np.array([9,7,7])).astype(int); best=None
  k,inv,cnt=np.unique(q,axis=0,return_inverse=True,return_counts=True)
  # weight: neighbours within one bin
  w=np.array([cnt[(np.abs(k-a)<=1).all(1)].sum() for a in k]); i=w.argmax()
  m=(np.abs(q-k[i])<=1).all(1); return np.median(p[m],0),float(m.mean()),np.median(L[m],0)
lin=lambda c:np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92); srgb=lambda c:np.where(c>.0031308,1.055*np.clip(c,0,None)**(1/2.4)-.055,12.92*c)
W=np.array([.2126,.7152,.0722])
def one(o):
  r=[]
  for k,v in enumerate(o['views'][:2]):
    f=f".cache/houseboat-looks/th/{o['id']}_{k}.jpg"
    try: im=np.asarray(Image.open(f).convert('RGB'))
    except Exception: continue
    if im.shape[:2]!=(400,600): continue
    d=v['d']; Y=lambda z:H0+F*(CAM-z)/d; hw=min(3.2,o['L']*min(v['f'],1-v['f'])*.9)*v['cs']*F/d
    x0,x1=int(max(0,300-hw*1.3)),int(min(600,300+hw*1.3)); y0,y1=int(max(0,Y(2.6))),int(min(400,Y(.4)))
    if x1-x0<14 or y1-y0<8: continue
    b=lin(im[y0:y1,x0:x1].reshape(-1,3)/255.); yb=b@W; t=np.percentile(yb,97); wh=np.median(b[yb>=t],0)
    sc=lin(im[60:int(min(400,Y(.6)))].reshape(-1,3)/255.)@W; ref=max(t,.35*np.percentile(sc,85),.02)
    wb=wh/(wh@W) if t>.06 else np.ones(3); wb=np.clip(wb,.8,1.25)**.7
    e={'v':k,'d':round(d,1),'ref':round(float(ref),3)}
    for nm,(z1,z0) in dict(wall=(2.15,.95),low=(.75,.2),cab=(1.6,1.05)).items():
      m=mode(im,(300-hw,Y(z1),300+hw,Y(z0)))
      if m:
        c=lin(m[0]/255.)/wb/ref*.82; e[nm]=(hexof(np.clip(srgb(np.clip(c,0,1))*255,0,255)),round(m[1],2))
    r.append(e)
  return o['id'],r
if __name__=='__main__':
  V=json.load(open('.cache/houseboat-looks/views.json'))
  with Pool(4) as p: R=dict(x for x in p.map(one,V,chunksize=20) if x[1])
  json.dump(R,open('.cache/houseboat-looks/read.json','w')); print(len(R))
