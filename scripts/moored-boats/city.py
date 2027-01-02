# every shore: candidates, scored; keeps what the model gives .4 or more -> all.pkl
import pickle,numpy as np,time
from cand import *
from model import fit,vec
if __name__=='__main__':
  m=fit(); m.n_jobs=1; J=[x for x in runs() if len(x[1])>1]; print(len(J),flush=True); K=[]; tot=0; t=time.time()
  buf=[]
  def flush():
    global buf
    if not buf: return
    p=m.predict_proba(np.array([vec(c) for c in buf]))[:,1]
    for c,q in zip(buf,p):
      if q>=.4: c['p']=float(q); K.append(c)
    buf=[]
  with Pool(3) as P:
    for r in P.imap_unordered(job,J,chunksize=16):
      buf+=r; tot+=len(r)
      if len(buf)>3000: flush()
  flush(); pickle.dump(K,open('all.pkl','wb')); print(tot,len(K),time.time()-t)
