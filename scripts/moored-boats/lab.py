import pickle,sys,random,json,numpy as np
from PIL import Image,ImageDraw
R=pickle.load(open(sys.argv[1],'rb')); seed=int(sys.argv[2]); N=int(sys.argv[3]); random.seed(seed); I=list(range(len(R))) if seed==0 else random.sample(range(len(R)),min(N,len(R)))
C=10; w,h=180,104; A=Image.new('RGB',(C*w,((len(I)+C-1)//C)*h),'white'); D=ImageDraw.Draw(A)
for n,i in enumerate(I):
  x,y=n%C*w,n//C*h; p=R[i]['patch']; A.paste(Image.fromarray(p),(x+4,y+12)); 
  D.text((x+4,y),f"{n}  L{R[i]['L']:.0f} W{R[i]['W']:.1f}" +(f" p{R[i]['p']:.2f}" if 'p' in R[i] else ''),fill='black')
  px=4+min(85,p.shape[1]//2); py=12+min(45,p.shape[0]//2); D.line((x+px-3,y+py,x+px+3,y+py),fill='magenta'); D.line((x+px,y+py-3,x+px,y+py+3),fill='magenta')
A.save(sys.argv[4],quality=88); json.dump(I,open(sys.argv[4]+'.json','w'))
