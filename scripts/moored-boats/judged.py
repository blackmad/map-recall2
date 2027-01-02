# judged.py <all-boats.json> <answers.txt> <known.json> <out.json>: keeps the boats the pictures were said to show.
# b = a whole boat, kept. p = a boat, but the box fits badly: kept up to 7 m, a longer one often covers two boats. n, x: dropped.
import json,pickle,re,sys
from collections import Counter
from pyproj import Transformer
BK=Transformer.from_crs(28992,4326,always_xy=True)
K=pickle.load(open('pub.pkl','rb')); o=json.load(open(sys.argv[1])); A=dict(re.findall(r'^(b\d+)=([bp][otc]|[nx])$',open(sys.argv[2]).read(),re.M)); T=json.load(open(sys.argv[3]))
print('against the answers by eye (by eye, answer):',sorted(Counter((v,A[k][0]) for k,v in T.items() if k in A).items())); print('answers',Counter(A.values()))
at={}
for i,c in enumerate(K):
  # a look by eye wins over the answer
  a=A.get(f'b{i:04d}') or 'x'; v=T.get(f'b{i:04d}'); v=v if v in('b','p','n') else a[0]; at[tuple(round(t,6) for t in BK.transform(c['x'],c['y']))]=(v,c['L'],a[1:])
keep=lambda b:(lambda v,L,_:v=='b' or (v=='p' and L<=7))(*at[(b[0],b[1])])
n=len(o['boats']); o['boats']=[b for b in o['boats'] if keep(b)]; rows=o.pop('boats')
# the kind as it was read: open (a dinghy when it is small), under a cover, with a cabin
for r in rows:
  k=at[(r[0],r[1])][2]; r[5]={'o':3 if r[3]<4.5 and r[4]<1.95 else 0,'t':1,'c':2}.get(k,r[5])
print('open/covered/cabin/dinghy',sorted(Counter(r[5] for r in rows).items())); print(n,'->',len(rows))
o['boats']='@'; s=json.dumps(o,separators=(',',':'),ensure_ascii=False).replace('"@"','[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in rows)+'\n]'); open(sys.argv[4],'w').write(s+'\n')
