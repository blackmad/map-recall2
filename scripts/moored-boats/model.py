import pickle,json,numpy as np
from sklearn.ensemble import ExtraTreesClassifier
LAB=json.load(open('labels.json'))  # sheet -> {pkl, pos, skip}
def data():
  X=[];Y=[];G=[]
  for sh,v in LAB.items():
    R=pickle.load(open(v['pkl'],'rb')); I=json.load(open(sh+'.jpg.json'))
    for n,i in enumerate(I):
      if n in v['skip']: continue
      X.append(vec(R[i])); Y.append(int(n in v['pos'])); G.append((round(R[i]['x']/12),round(R[i]['y']/12)))
  return np.array(X),np.array(Y),G
def vec(c):
  from PIL import Image
  # a small, water-relative picture of the box, on top of the measures
  p=np.asarray(c['patch'],np.float32)-np.array(c['w'],np.float32); h,w=p.shape[:2]; cx,cy=w//2,h//2; L=max(c['sL'],2)/.08/2*1.25; H=max(c['h'],1)/.08/2*1.5
  ys=np.clip(np.linspace(cy-H,cy+H,7),0,h-1).astype(int); xs=np.clip(np.linspace(cx-L,cx+L,12),0,w-1).astype(int)
  g=p[ys][:,xs]; g=(g+g[:,::-1])/2
  return np.r_[c['f'],g[:,:6].mean(2).ravel(),(g[:,:6].max(2)-g[:,:6].min(2)).ravel()]
def fit():
  X,Y,G=data(); m=ExtraTreesClassifier(600,min_samples_leaf=2,class_weight='balanced',n_jobs=4,random_state=1).fit(X,Y); return m
if __name__=='__main__':
  from sklearn.model_selection import GroupKFold,cross_val_predict
  from sklearn.metrics import precision_recall_curve
  X,Y,G=data(); g=np.unique([str(a) for a in G],return_inverse=True)[1]
  p=cross_val_predict(ExtraTreesClassifier(400,min_samples_leaf=2,class_weight='balanced',n_jobs=4,random_state=1),X,Y,groups=g,cv=GroupKFold(8),method='predict_proba')[:,1]
  print(len(Y),Y.sum()); 
  for t in(.35,.45,.5,.55,.6,.65,.7): s=p>t; print(t,'prec',round(Y[s].mean(),3),'rec',round(Y[s].sum()/Y.sum(),3))
