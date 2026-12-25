"""5. Two views have to agree, or one be clear. Writes public/data/extracts/amsterdam/houseboat-looks.json and prints the
   shares houseboatLook.ts gives the boats nobody photographed. Run forms.ts first, and drawn.ts and colours.py apply after.
Run from the repository root, in the order of the numbers; pictures and working files go to .cache/houseboat-looks/."""
import json,os,sys,numpy as np,collections
sys.path.insert(0,os.path.dirname(__file__)); from read import lab
R=json.load(open('.cache/houseboat-looks/read.json')); V={o['id']:o for o in json.load(open('.cache/houseboat-looks/views.json'))}
rgb=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])
FORM=json.load(open('.cache/houseboat-looks/forms.json')); out={}; pool=collections.defaultdict(list)
def pick(es,nm,lo):
  c=[(e[nm][1],e[nm][0]) for e in es if nm in e]
  if not c: return None
  c.sort(reverse=True); L=[lab(rgb(h)[None])[0] for _,h in c]
  if len(c)==2:
    if np.linalg.norm((L[0]-L[1])*[.7,1,1])<16: return '#%02x%02x%02x'%tuple(int(v) for v in np.mean([rgb(c[0][1]),rgb(c[1][1])],0)) if c[0][0]>=lo-.1 else None
    return c[0][1] if c[0][0]>=lo+.2 and c[0][0]-c[1][0]>.15 else None
  return c[0][1] if c[0][0]>=lo else None
for k,es in R.items():
  f=FORM.get(k); 
  if f not in('ark','hullbox','barge'): continue
  o={}; w=pick(es,'cab' if f=='barge' else 'wall',.42); h=pick(es,'low',.55) if f!='ark' else None
  if w: o['wall']=w; pool[f+'-wall'].append(w)
  if h: o['hull']=h; pool[f+'-hull'].append(h)
  if o: out[k]=o
head={'version':1,'source':'City of Amsterdam panoramas taken from the water (api.data.amsterdam.nl, tag surface-water, 2016-2021), read by scripts/houseboat-kinds/looks/'}
# The boats' shapes in the same file come from scripts/houseboat-kinds/shapes.ts and stay.
old=json.load(open('public/data/extracts/amsterdam/houseboat-looks.json')); shapes,forms,windows=old.get('shapes',{}),old.get('forms',{}),old.get('windows',{})
rows=lambda d:'{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in sorted(d.items()))+'\n}'
text=json.dumps(head,separators=(',',':'))[:-1]+',\n"looks":'+rows(out)+',\n"shapes":'+rows(shapes)+',\n"forms":'+rows(forms)+',\n"windows":'+rows(windows)+'}'
open('public/data/extracts/amsterdam/houseboat-looks.json','w').write(text+'\n'); print(len(R),len(out),{k:len(v) for k,v in pool.items()})
rng=np.random.default_rng(1)
from PIL import Image,ImageDraw
S=Image.new('RGB',(1000,60*len(pool)),'white');D=ImageDraw.Draw(S);pal={}
for r,(k,v) in enumerate(sorted(pool.items())):
  X=lab(np.array([rgb(h) for h in v])); C=X[rng.choice(len(X),12,replace=False)]
  for _ in range(40):
    a=((X[:,None]-C[None])**2).sum(2).argmin(1); C=np.array([X[a==i].mean(0) if (a==i).any() else C[i] for i in range(12)])
  n=np.bincount(a,minlength=12); o=np.argsort(-n); x=0; pal[k]=[]
  for i in o:
    if not n[i]: continue
    j=((X-C[i])**2).sum(1).argmin(); w=1000*n[i]/len(X); D.rectangle((x,r*60,x+w,r*60+50),fill=v[j]); D.text((x+3,r*60+5),str(n[i]),fill=(255,0,0)); x+=w; pal[k].append((v[j],int(n[i])))
  D.text((2,r*60+30),k,fill=(255,0,0))
S.save('.cache/houseboat-looks/pal.png'); print(json.dumps(pal))
