import json,math,os,numpy as np
from PIL import Image
from functools import lru_cache
T=160; PX=.08
@lru_cache(60)
def tile(i,j,layer='2026_orthoHR'):
  p=f'/tmp/b/ortho/{layer}_{i}_{j}.jpg'
  return np.asarray(Image.open(p).convert('RGB')) if os.path.exists(p) else None
def sample(X,Y,layer='2026_orthoHR'):
  out=np.zeros(X.shape+(3,),np.uint8); I=np.floor(X/T).astype(int); J=np.floor(Y/T).astype(int)
  for i in np.unique(I):
    for j in np.unique(J):
      m=(I==i)&(J==j)
      if not m.any(): continue
      t=tile(int(i),int(j),layer)
      if t is None: continue
      c=np.clip(((X[m]-i*T)/PX).astype(int),0,1999); r=np.clip(((j*T+T-Y[m])/PX).astype(int),0,1999); out[m]=t[r,c]
  return out
def runs(maxturn=12):
  """shore polylines (water on the left) -> straight-ish runs"""
  d=json.load(open('/tmp/b/shores.json'))
  for e in d:
    for s in e['shores']:
      if s['z'] is None or abs(s['z']+1.8)>.25: continue
      yield e['k'],s['l']
def resample(l,step=.5):
  p=np.array(l,float); d=np.hypot(*np.diff(p,axis=0).T); s=np.r_[0,np.cumsum(d)]
  if s[-1]<1: return None
  t=np.arange(0,s[-1],step); return np.c_[np.interp(t,s,p[:,0]),np.interp(t,s,p[:,1])],t
def unroll(l,lo=-2,hi=9):
  """rows: metres off the shore (lo..hi), cols: along"""
  r=resample(l,PX)
  if r is None: return None
  p,t=r; k=int(1.5/PX); q=np.pad(p,((k,k),(0,0)),'edge'); tan=q[2*k:]-q[:-2*k]; tan/=np.maximum(np.hypot(*tan.T),1e-6)[:,None]
  nx,ny=-tan[:,1],tan[:,0]
  off=np.arange(lo,hi,PX)[:,None]
  return sample(p[:,0][None]+nx[None]*off,p[:,1][None]+ny[None]*off),p,np.c_[nx,ny]
