# candidates from random shores across the city (args: fraction seed out), skipping the first box and missing tiles
import sys,os,random,pickle,numpy as np
from cand import *
if __name__=='__main__':
  fr=float(sys.argv[1]); random.seed(int(sys.argv[2])); J=[]
  for k,l in runs():
    if len(l)<2: continue
    a=np.array(l); c=a.mean(0)
    if 120000<c[0]<122500 and 486200<c[1]<488600: continue
    if random.random()>fr: continue
    ts={(int(x//160),int(y//160)) for x,y in resample(l,20)[0]} if resample(l,20) else set()
    if all(os.path.exists(f'/tmp/b/ortho/2026_orthoHR_{i}_{j}.jpg') for i,j in ts): J.append((k,l))
  with Pool(3) as P: R=[c for r in P.imap_unordered(job,J,chunksize=8) for c in r]
  pickle.dump(R,open(sys.argv[3],'wb')); print(len(J),len(R))
