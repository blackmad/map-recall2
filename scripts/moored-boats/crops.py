# one 640x320 picture per possible boat of pub.pkl, from the downloaded tiles: plain, and with its box
import pickle,numpy as np,sys
from strip import sample
from PIL import Image,ImageDraw
from multiprocessing import Pool
S=8.0; N=320
def f(a):
  i,c=a; g=(np.arange(N)+.5)/N*2*S-S; X,Y=np.meshgrid(c['x']+g,c['y']-g); im=Image.fromarray(sample(X,Y)); q=im.copy(); D=ImageDraw.Draw(q); k=N/2/S
  D.line([((x-c['x'])*k+N/2,N/2-(y-c['y'])*k) for x,y in c['r'].exterior.coords],fill=(60,255,60),width=2); o=Image.new('RGB',(2*N,N)); o.paste(im,(0,0)); o.paste(q,(N,0)); o.save(f'pack/b{i:04d}.jpg',quality=80)
if __name__=='__main__':
  K=pickle.load(open('pub.pkl','rb')); J=sorted([(i,c) for i,c in enumerate(K) if c['q']>=.3],key=lambda a:(a[1]['x']//160,a[1]['y']//160))
  with Pool(4) as P: P.map(f,J,chunksize=40)
  print(len(J))
