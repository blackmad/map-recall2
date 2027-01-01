# one flat crop per dark patch from the nearest recent panorama that faces it
import json,math,io,urllib.request,numpy as np,os,sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
d=json.load(open(sys.argv[1]));C={m['id']:m for m in json.load(open('/home/user/w6/src/canalRecall/landmarks/manualCatalogue.json'))}
PX=60
import functools,hashlib,threading
os.makedirs('/tmp/mk/p5',exist_ok=True)
def get(u):return urllib.request.urlopen(u,timeout=40).read()
@functools.lru_cache(maxsize=8)
def pano(u):return np.asarray(Image.open(io.BytesIO(get(u))).convert('RGB'))
def job(a):
    k,i,v=a;m=C[k];lon0,lat0=m['surveyed']['anchor'];rot=math.radians(m['surveyed'].get('northOffsetDegrees') or 0)
    x,y=v['x'],-v['z'];b=math.radians(v['bearing'])
    if rot: # model turned clockwise by rot
        x,y=x*math.cos(rot)+y*math.sin(rot),-x*math.sin(rot)+y*math.cos(rot);b+=rot
    KX=111320*math.cos(math.radians(lat0));lon=lon0+x/KX;lat=lat0+y/111250
    j=json.loads(get(f'https://api.data.amsterdam.nl/panorama/panoramas/?near={lon},{lat}&radius=28&srid=4326&timestamp_after=2019-01-01&page_size=400&tags=mission-bi'.replace('&tags=mission-bi','')))
    B=[]
    for p in j['_embedded']['panoramas']:
        c=p['geometry']['coordinates'];dx=(c[0]-lon)*KX;dy=(c[1]-lat)*111250;f=dx*math.sin(b)+dy*math.cos(b);s=abs(dx*math.cos(b)-dy*math.sin(b))
        if f<2.5:continue
        q=math.hypot(f,s)+s*1.5+(0 if p['timestamp']>'2022' else 4)
        B.append((q,p,dx,dy))
    best=None
    for z in sorted(B,key=lambda z:z[0])[:6]:
        try:raw=pano(z[1]['_links']['equirectangular_medium']['href']);best=z;break
        except Exception:pass
    W=4.2;Hh=4.9;o=Image.new('RGB',(int(W*PX),int(Hh*PX)+14),(40,40,40));dr=ImageDraw.Draw(o)
    if best and best[0]<60:
        _,p,dx,dy=best;im=raw;H,Wd=im.shape[:2]
        us=np.linspace(-W/2,W/2,int(W*PX));tx,ty=-math.cos(b),math.sin(b) # left to right seen from outside
        X=us*tx-dx;Y=us*ty-dy;D=np.hypot(X,Y);vs=np.linspace(4.75,-.15,int(Hh*PX))
        U=((np.degrees(np.arctan2(X,Y))/360+.5)*Wd)%Wd;V=(.5-np.degrees(np.arctan((vs[:,None]-2.4)/D[None]))/180)*H
        o.paste(Image.fromarray(im[np.clip(V.astype(int),0,H-1),np.broadcast_to(U,V.shape).astype(int)%Wd]),(0,14))
        x0=W/2*PX-v['w']/2*PX;dr.rectangle([x0,14+(4.75-v['y']-v['h'])*PX,x0+v['w']*PX,14+(4.75-v['y'])*PX],outline=(255,0,255))
        dr.text((2,1),f"{k[:16]} {i} {v['w']}x{v['h']} {p['timestamp'][:7]} {best[0]:.0f}",fill=(255,255,0))
    else:dr.text((2,1),f"{k[:16]} {i} none",fill=(255,255,0))
    return o

def safe(a):
    f=f'/tmp/mk/p5/{a[0]}-{a[1]}.jpg'
    if os.path.exists(f):return
    try:o=job(a)
    except Exception as e:
        o=Image.new('RGB',(252,308),(90,0,0));ImageDraw.Draw(o).text((2,1),f'{a[0][:16]} {a[1]} {e}'[:60])
    o.save(f,quality=90)
J=[(k,i,v) for k in d for i,v in enumerate(d[k])]
with ThreadPoolExecutor(24) as e:list(e.map(safe,J))
