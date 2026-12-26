"""
Draws photo-leaves.png, the photographed leaves and flowers of hedges and window boxes (build-fronts.ts reads it).

    python3 scripts/free-plants/photo-leaves.py --textures <folder>

Needs numpy, scipy and Pillow. The folder holds the 1k pictures of two CC0 models of Poly Haven, listed by
https://api.polyhaven.com/files/<model>: periwinkle_plant__Diffuse, periwinkle_plant__opacity, potted_plant_01__leaves_diff
and potted_plant_01__leaves_alpha (each saved as .img). Single leaves and flowers are cut out of them and laid together
again as clumps: `mass` the closed wall of a hedge, `tuft` a loose clump, `geran` geranium leaves, `head`s of small flowers
(white, tinted in the model). `shoot` and `single` belong to versions that were not picked; no model uses them.
The seed is fixed: the picture is the one David picked on 26 December 2026.
"""
import argparse, os
A=argparse.ArgumentParser();A.add_argument('--textures',required=True);A.add_argument('--out',default=os.path.join(os.path.dirname(os.path.abspath(__file__)),'photo-leaves.png'));A=A.parse_args()
import random,math
from PIL import Image,ImageEnhance,ImageFilter,ImageOps
import numpy as np
P=os.path.join(A.textures,'');S=2;N=512*S
def tex(m,d,a):
  i=Image.open(P+f'{m}__{d}.img').convert('RGB');i=i.resize((1024,1024));al=Image.open(P+f'{m}__{a}.img').convert('L').resize((1024,1024));i.putalpha(al.point(lambda v:255 if v>110 else 0).filter(ImageFilter.GaussianBlur(.7)));return i
K=1024/450
pw=tex('periwinkle_plant','Diffuse','opacity');ge=tex('potted_plant_01','leaves_diff','leaves_alpha')
def cut(t,b,rot):
  i=t.crop(tuple(int(v*K) for v in b))
  # biggest connected piece only
  from scipy import ndimage as nd
  a=np.array(i);a[...,3]=np.where(nd.binary_opening(a[...,3]>100,iterations=9 if t is ge else 2),a[...,3],0);l,n=nd.label(a[...,3]>100);s=nd.sum(a[...,3]>100,l,range(1,n+1));a[...,3]=np.where(l==1+int(np.argmax(s)),a[...,3],0)
  i=Image.fromarray(a).rotate(rot,expand=True,resample=3);return i.crop(i.getbbox())
leaf=[cut(pw,(140,355,278,440),59),cut(pw,(268,355,398,440),56),cut(pw,(245,292,338,345),75),cut(pw,(88,48,170,93),112),cut(pw,(255,114,343,166),-80)]
gl=[cut(ge,b,r) for b,r in(((0,0,208,190),0),((230,0,390,140),0),((36,218,154,318),0),((193,163,398,352),-15),((8,310,140,442),0))]
fl=[cut(pw,(128,106,240,222),0),cut(pw,(355,266,436,350),0)]
def white(i,lo=.55):
  a=np.array(i).astype(float);g=a[...,:3].max(-1);m=g[a[...,3]>200];g=(g-np.percentile(m,3))/(np.percentile(m,97)-np.percentile(m,3));g=np.clip(lo+(1-lo)*g,lo*.8,1)*255
  for k in range(3):a[...,k]=g
  return Image.fromarray(a.astype('uint8'))
wf=[white(f) for f in fl]
def tone(i,v,h=(1,1,1)):
  a=np.array(i).astype(float)
  for k in range(3):a[...,k]=np.clip(a[...,k]*v*h[k],0,255)
  return Image.fromarray(a.astype('uint8'))
def norm(i,mean,sat=.8):
  a=np.array(i).astype(float);m=a[...,3]>200;L=a[...,:3].mean(-1)
  for k in range(3):a[...,k]=L+(a[...,k]-L)*sat
  a[...,:3]*=mean/a[...,:3][m].mean();return Image.fromarray(np.clip(a,0,255).astype('uint8'))
leaf=[tone(norm(l,92,.36),1,(.86,1.0,1.02)) for l in leaf];gl=[tone(norm(l,108,.85),1,(.85,1.05,.8)) for l in gl]
def put(c,i,x,y,size,ang,wx=1.,edge=None):
  s=size/i.height;j=i.resize((max(2,int(i.width*s*wx)),max(2,int(size))),3).rotate(ang,expand=True,resample=3);c.alpha_composite(j,(max(0,min(c.width-j.width,int(x-j.width/2))),max(0,min(c.height-j.height,int(y-j.height/2)))))
R=random.Random(4)
sheet=Image.new('RGBA',(N,N))
L=dict(shoot=(0,0,.3,.6),mass=(.3,0,.35,.35),tuft=(.65,0,.35,.35),geran=(0,.6,.4,.4),head=(.4,.35,.3,.3),head2=(.7,.35,.3,.3),single=(.4,.65,.2,.2),trail=(.6,.65,.4,.35))
def cell(n):x,y,w,h=L[n];return Image.new('RGBA',(int(w*N),int(h*N)))
C={k:cell(k) for k in L}
# shoot
c=C['shoot'];W,H=c.size
from PIL import ImageDraw
ImageDraw.Draw(c).line([(W/2,H-1),(W/2,H*.12)],fill=(96,104,60,255),width=4)
for k in range(7):
  t=k/6;y=H*(.88-.72*t);sz=H*(.29-.08*t)
  for s in(-1,1):
    a=s*(-(62-34*t)+R.uniform(-9,9));l=sz*(.85+.3*R.random());q=math.radians(a)
    put(c,tone(R.choice(leaf),.72+.62*t+.16*R.random()),W/2-math.sin(q)*l*.45,y-math.cos(q)*l*.45,l,a,.95)
put(c,tone(leaf[0],1.45),W/2,H*.09,H*.16,R.uniform(-9,9))
# mass
c=C['mass'];W,H=c.size;c.paste((14,20,10,255),(0,0,W,H));big=Image.new('RGBA',(W+200,H+200),(14,20,10,255))
for k in range(520):
  t=k/520;put(big,tone(R.choice(leaf),(.22+1.0*t**1.4)*(.8+.4*R.random())),R.uniform(20,W+180),R.uniform(20,H+180),W*.19*(.75+.45*R.random()),R.gauss(0,75),R.uniform(.6,1.1))
c.paste(big.crop((100,100,100+W,100+H)))
# tuft: an uneven patch of leaves, most of them pointing up and out
c=C['tuft'];W,H=c.size
for k in range(95):
  t=k/95;q=R.uniform(0,6.283);r=W*.36*math.sqrt(R.random())*(1.05-.35*t);x=W/2+math.sin(q)*r*(1.1+.2*math.sin(3*q));y=H/2+math.cos(q)*r*.95
  put(c,tone(R.choice(leaf),(.38+.85*t)*(.75+.5*R.random())),x,y,W*.2*(.75+.45*R.random()),-math.degrees(math.sin(q))*.9+R.gauss(0,38),R.uniform(.6,1.05))
# geranium leaves
c=C['geran'];W,H=c.size
for k in range(26):
  t=k/26;a=k*137.5;r=W*.33*(1-t)**.55;q=math.radians(a);put(c,tone(R.choice(gl),(.5+.75*t)*(.88+.24*R.random())),W/2-math.sin(q)*r,H/2-math.cos(q)*r,W*.3*(.8+.35*R.random()),a+R.uniform(-40,40))
# flower heads: a ball of florets, lit from above
for n,m,q in(('head',30,.31),('head2',21,.36)):
  c=C[n];W,H=c.size
  for k in range(m):
    z=(k+.5)/m;r=math.sqrt(1-z*z)*R.uniform(.9,1.12);a=k*2.39996;x=math.cos(a)*r;y=math.sin(a)*r
    lit=(.42+.5*z-.26*y)*(.82+.36*R.random());f=R.choice(wf);an=R.uniform(0,72);sz=W*q*R.uniform(.85,1.1);wx=1-.35*abs(x)*r;px=W/2+x*W*.35;py=H/2+y*H*.31
    put(c,tone(f,.3*lit+.1),px,py+W*.012,sz*1.12,an,wx);put(c,tone(f,max(.2,min(1.0,lit))),px,py,sz,an,wx)
put(C['single'],wf[0],C['single'].width/2,C['single'].height/2,C['single'].height*.94,0)
for n,(x,y,w,h) in L.items():sheet.paste(C[n],(int(x*N),int(y*N)))
a=np.array(sheet);from scipy import ndimage as nd
bad=a[...,3]<100;ix=nd.distance_transform_edt(bad,return_distances=False,return_indices=True);a[...,:3]=a[...,:3][tuple(ix)]
Image.fromarray(a).resize((512,512),3).save(A.out)
