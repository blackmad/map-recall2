# Candidate small boats: blobs that are not water in the first metres off a bank.
from strip import *
from scipy import ndimage as nd
import sys,pickle
from multiprocessing import Pool
LO=-2;Z0=int(2/PX)
def feats(l):
  r=unroll(l)
  if r is None or r[0].shape[1]<40: return []
  im,p,nrm=r; a=im.astype(np.float32); W=im.shape[1]; out=[]
  for c0 in range(0,W,1000):
    c1=min(W,c0+1300); s=a[:,c0:c1]
    if c1-c0<60 and c0: continue
    if (s.sum(2)==0).mean()>.05: continue
    b=s[Z0+int(1.5/PX):].reshape(-1,3); lum=b.mean(1); d=b[lum<=np.percentile(lum,35)]; w=np.median(d,0)
    if w.mean()>105: continue
    diff=np.abs(s-w).max(2); sm=nd.uniform_filter(diff,3)
    for thr in (26,45,70,100):
     m=(sm>thr); m[:Z0+1]=0; m=nd.binary_closing(m,iterations=2 if thr<100 else 4)
     m=nd.binary_fill_holes(m); m=nd.binary_opening(m,iterations=3); lab,n=nd.label(m)
     for i,sl in enumerate(nd.find_objects(lab),1):
       h=(sl[0].stop-sl[0].start)*PX; L=(sl[1].stop-sl[1].start)*PX; g=lab[sl]==i; A=g.sum()*PX*PX
       if not(2.2<L<16 and .8<h<5.5 and A>1.8): continue
       x0=sl[1].start; 
       if (c0 and x0<150) or (x0>1000): continue
       if x0==0 and c0==0 and False: continue
       yy,xx=np.nonzero(g); cov=np.cov(np.vstack([xx,yy]))*PX*PX; ev,evec=np.linalg.eigh(cov); ang=np.degrees(np.arctan2(evec[1,1],evec[0,1])); 
       long=4*np.sqrt(ev[1]); wid=4*np.sqrt(max(ev[0],1e-6)); ell=np.pi/4*long*wid
       px=s[sl][g]; per=(g&~nd.binary_erosion(g)).sum()*PX
       lum=px.mean(1); sat=px.max(1)-px.min(1); gy,gx=np.gradient(s[sl].mean(2)); G=np.hypot(gx,gy)[g]
       col=np.median(px,0); hi=np.percentile(px,80,axis=0); off=(sl[0].start-Z0)*PX
       edge=g&~nd.binary_erosion(g,iterations=2); ei=diff[sl][edge].mean()
       cx=c0+x0+(sl[1].stop-sl[1].start)/2; cy=(sl[0].start+sl[0].stop)/2
       f=[thr,L,h,A,long,wid,ang%180 if ang%180<90 else 180-ang%180,A/(L*h),A/ell,per*per/A,off,*(px.mean(0)-w),*px.std(0),*(col-w),*(hi-w),lum.std(),sat.mean(),sat.std(),G.mean(),G.std(),np.percentile(G,90),ei,w.mean(),(px[:,0]-px[:,2]).mean(),(px[:,1]-(px[:,0]+px[:,2])/2).mean(),(lum>170).mean(),(lum<w.mean()+30).mean()]
       j=min(int(cx),len(p)-1); q=p[j]+nrm[j]*(LO+cy*PX); t=np.array([nrm[j][1],-nrm[j][0]]); aa=np.radians(ang); dr=t*np.cos(aa)+nrm[j]*np.sin(aa)
       out.append(dict(thr=thr,ax=float(cx*PX),ay=float(cy*PX+LO),h=float(h),sL=float(L),f=[float(v) for v in f],x=float(q[0]),y=float(q[1]),dir=[float(v) for v in dr],L=float(max(long,L if abs(ang%180)<20 or ang%180>160 else long)),W=float(min(h,wid)),off=off,col=col.tolist(),hi=hi.tolist(),w=w.tolist(),patch=im[max(0,int(cy)-45):int(cy)+45,max(0,int(cx)-85):int(cx)+85].copy(),n=[float(v) for v in nrm[j]]))
  return out
def job(k): return [dict(c,k=k[0]) for c in feats(k[1])]
if __name__=='__main__':
  box=[float(v) for v in sys.argv[1].split(',')]; J=[(k,l) for k,l in runs() if box[0]<np.mean([q[0] for q in l])<box[2] and box[1]<np.mean([q[1] for q in l])<box[3]]
  with Pool(3) as P: R=[c for r in P.imap_unordered(job,J,chunksize=8) for c in r]
  pickle.dump(R,open(sys.argv[2],'wb')); print(len(J),len(R))
