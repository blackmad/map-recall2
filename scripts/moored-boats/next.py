# next sheet: unlabelled candidates, half where the model doubts, half where it says yes
import sys,pickle,json,random,numpy as np
from model import *; import subprocess
src,out=sys.argv[1:3]; m=fit(); R=pickle.load(open(src,'rb')); p=m.predict_proba(np.array([vec(c) for c in R]))[:,1]
for c,q in zip(R,p): c['p']=float(q)
used=set(i for sh,v in LAB.items() if v['pkl']==src for i in json.load(open(sh+'.jpg.json'))); random.seed(5)
a=[i for i in range(len(R)) if .3<p[i]<.65 and i not in used]; b=[i for i in range(len(R)) if p[i]>=.65 and i not in used]; random.shuffle(a);random.shuffle(b); a=a[:100]; I=a+b[:160-len(a)]
Q=[R[i] for i in I]; pickle.dump(Q,open(out+'.pkl','wb')); print(len(R),(p>.5).sum())
