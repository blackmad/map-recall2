# second look: is the sharpened box one whole boat? usage: two.py sheet <n> | two.py cv | two.py run
import pickle,json,sys,random,os,numpy as np
from strip import sample
from PIL import Image,ImageDraw
K=pickle.load(open('fine.pkl','rb')); key=lambda c:f"{c['x']:.2f},{c['y']:.2f}"
LF='lab2.json'; LB=json.load(open(LF)) if os.path.exists(LF) else {}
def vec(c):
  d=np.array(c['dir']); n=np.array([-d[1],d[0]]); s=1 if c['taper']>0 else -1; u=np.linspace(-.72,.72,18)*c['L']*s; v=np.linspace(-.85,.85,13)*c['W']; U,V=np.meshgrid(u,v)
  P=0
  for a in(-.06,.06):
    for b in(-.06,.06): P=P+sample(c['x']+d[0]*(U+a)+n[0]*(V+b),c['y']+d[1]*(U+a)+n[1]*(V+b)).astype(np.float32)
  P=P/4-np.array(c['w'],np.float32); P=(P+P[::-1])/2; Q=P[:7]; g=Q.max(2)
  near=g<28; core=np.array(c['core'])-np.array(c['w'])
  return np.r_[c['p'],c['L'],c['W'],c['L']/c['W'],c['fill'],abs(c['taper']),c['wet'],c['sides'],c['coreSd'],core,np.array(c['rim'])-c['w'],np.array(c['coreHi'])-np.array(c['coreLo']),Q.mean(2).ravel(),(Q[...,0]-Q[...,2]).ravel()[::3],near[:, :3].mean(),near[:,-3:].mean(),near[:2].mean(),near[2:].mean()]
def model():
  from sklearn.ensemble import ExtraTreesClassifier
  return ExtraTreesClassifier(800,min_samples_leaf=2,max_features=.2,class_weight='balanced',n_jobs=4,random_state=1)
def data(): D=[c for c in K if key(c) in LB]; return D,np.array([vec(c) for c in D]),np.array([LB[key(c)] for c in D])
def sheet(S,out):
  A=Image.new('RGB',(12*150,8*150),'white')
  for n,c in enumerate(S[:96]):
    g=np.arange(-7.3,7.3,.1); X,Y=np.meshgrid(c['x']+g,c['y']-g); i=Image.fromarray(sample(X,Y)); D=ImageDraw.Draw(i); D.line([((x-c['x']+7.3)/.1,(c['y']+7.3-y)/.1) for x,y in c['r'].exterior.coords],fill=(60,255,60)); d=c['dir']; s=1 if c['taper']>0 else -1; D.line([(73,73),(73+s*d[0]*c['L']*5,73-s*d[1]*c['L']*5)],fill=(255,0,255)); D.text((1,1),f"{n} {c.get('q',c['p']):.2f}",fill='white'); A.paste(i,(n%12*150,n//12*150))
  A.save(out+'.jpg',quality=88); json.dump([key(c) for c in S[:96]],open(out+'.json','w'))
if __name__=='__main__':
  m=sys.argv[1]
  if m=='first':
    for a,b,o in((0,.3,'s1'),(.3,2,'s2')): S=[c for c in K if a<=c['wet']<b]; random.seed(3); random.shuffle(S); json.dump([key(c) for c in S[:96]],open(o+'.json','w'))
  if m=='bad': I=json.load(open(sys.argv[2]+'.json')); bad={int(t) for t in sys.argv[3].split(',')}; LB.update({k:int(n not in bad) for n,k in enumerate(I)}); json.dump(LB,open(LF,'w')); print(len(LB),sum(LB.values()))
  if m=='sheet':
    D,X,Y=data(); f=model().fit(X,Y); R=[c for c in K if key(c) not in LB]; q=f.predict_proba(np.array([vec(c) for c in R]))[:,1]
    for c,t in zip(R,q): c['q']=float(t)
    random.seed(int(sys.argv[3])); S=[c for c in R if float(sys.argv[4])<=c['q']<float(sys.argv[5])]; print(len(S)); random.shuffle(S); sheet(S,sys.argv[2])
  if m in('cv','run'):
    from sklearn.model_selection import StratifiedKFold,cross_val_predict
    D,X,Y=data(); p=cross_val_predict(model(),X,Y,cv=StratifiedKFold(10,shuffle=True,random_state=1),method='predict_proba')[:,1]; print(len(Y),Y.sum())
    for t in(.3,.4,.45,.5,.55,.6,.65,.7): s=p>t; print(t,'prec',round(Y[s].mean(),3),'rec',round(Y[s].sum()/Y.sum(),3))
  if m=='run':
    f=model().fit(X,Y); q=f.predict_proba(np.array([vec(c) for c in K]))[:,1]
    for c,t in zip(K,q): c['q']=float(LB.get(key(c),t))
    T=float(sys.argv[2]); O=[c for c in K if c['q']>=T]; pickle.dump(O,open('final.pkl','wb')); print(len(K),len(O))
