import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import sources from './pending-venues-footprints.json';
import specs from './pending-venues-specs.json';
import {buildOudeLutherseKerk} from './oude-lutherse-kerk-builder';
/** Original native-scale Venustempel houses; the Oude Lutherse Kerk has its own builder.
 * BAG court holes and separate neighbours remain physical open space. */
export function buildPendingVenueLandmark(id:string,_w:number,_d:number,b:BuildingTools){
 if(id==='oude-lutherse-kerk')return buildOudeLutherseKerk(b);
 type P=[number,number];type C=Parameters<BuildingTools['add']>[1];
 const f=sources.find(f=>f.id===id)!,s=specs.find(s=>s.id===id)!;if(!f||!s)throw new Error(`No pending venue builder for ${id}`);
 const anchor=s.surveyed.anchor,h=(s.surveyed.northOffsetDegrees+90)*Math.PI/180;
 const coord=([lng,lat]:number[]):P=>{const e=(lng-anchor[0])*111320*Math.cos(anchor[1]*Math.PI/180),n=(lat-anchor[1])*110540;return[e*Math.sin(h)+n*Math.cos(h),e*Math.cos(h)-n*Math.sin(h)];};
 const rings=f.geometry.coordinates.map(r=>r.map(coord)),ring=rings[0],holes=rings.slice(1);
 const clip=(poly:P[],axis:0|1,value:number,above:boolean)=>{const out:P[]=[];for(let i=0;i<poly.length;i++){const a=poly[i],q=poly[(i+1)%poly.length],ia=above?a[axis]>=value:a[axis]<=value,iq=above?q[axis]>=value:q[axis]<=value;if(ia)out.push(a);if(ia!==iq){const t=(value-a[axis])/(q[axis]-a[axis]);out.push([a[0]+t*(q[0]-a[0]),a[1]+t*(q[1]-a[1])]);}}return out;};
 const section=(r:P[],x0:number,x1:number,z0:number,z1:number)=>clip(clip(clip(clip(r,0,x0,true),0,x1,false),1,z0,true),1,z1,false);
 function mass(x0:number,x1:number,z0:number,z1:number,base:number,top:number,c:C){const p=section(ring,x0,x1,z0,z1);if(p.length<3)return;const shape=new T.Shape(p.map(v=>new T.Vector2(...v)));for(const hole of holes){const q=section(hole,x0,x1,z0,z1);if(q.length>=3)shape.holes.push(new T.Path(q.map(v=>new T.Vector2(...v))));}const g=new T.ExtrudeGeometry(shape,{depth:top-base,bevelEnabled:false});g.rotateX(Math.PI/2);b.add(g,c,0,top,0);}
 function quad(p:number[][],c:C){const a=new T.Vector3(...p[0]),q=new T.Vector3(...p[1]),r=new T.Vector3(...p[2]);if(q.clone().sub(a).cross(r.clone().sub(a)).y<0)p.reverse();const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>p[i]),3));g.computeVertexNormals();b.add(g,c);}
 function arch(x:number,y:number,z:number,w:number,h:number,c:C,depth=.12){const sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h-w/2);sh.absarc(0,h-w/2,w/2,0,Math.PI,false);sh.lineTo(-w/2,0);sh.closePath();b.add(new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:8}),'stone'===c?'stone':c,x,y,z);}
 function window(x:number,y:number,z:number,w:number,hh:number){b.box(x,y-.12,z,w+.24,hh+.24,.12,'stone');b.box(x,y,z+.10,w,hh,.1,'dark');b.box(x,y,z+.20,.10,hh,.08,'frame');b.box(x,y+hh*.68,z+.20,w,.07,.08,'frame');}
 const frontZ=(x:number)=>{const hits:number[]=[];for(let i=0;i<ring.length;i++){const a=ring[i],q=ring[(i+1)%ring.length];if((a[0]<=x&&q[0]>=x)||(q[0]<=x&&a[0]>=x)){if(Math.abs(a[0]-q[0])>.001)hits.push(a[1]+(x-a[0])*(q[1]-a[1])/(q[0]-a[0]));}}return Math.max(...hits);};
 if(id==='sexmuseum-venustempel'){
  // Owner describes a front house and two rear houses joined by stairs.
  // Their measured roof heights differ; the low rear service bay stays low.
  mass(-20,20,3.35,25,0,13.9,'brick');mass(-20,20,-6.2,3.35,0,9.2,'brick');mass(-20,20,-13.6,-6.2,0,7.6,'brick');mass(-20,20,-22,-13.6,0,4.1,'stone');
  // Pitched rear roofs clipped to the skewed BAG footprint (dx/dz ≈ 0.291) as closed solids.
  const skewRoof=(z0:number,z1:number,cx:number,halfW:number,eave:number,ridge:number)=>{
   const p=section(ring,-20,20,z0,z1);if(p.length<3)return;
   const clipLine=(poly:P[],side:1|-1)=>{const out:P[]=[];for(let i=0;i<poly.length;i++){const a=poly[i],q=poly[(i+1)%poly.length],fa=side*(a[0]-(cx+.291*a[1])),fq=side*(q[0]-(cx+.291*q[1]));if(fa>=0)out.push(a);if((fa>=0)!==(fq>=0)){const t=fa/(fa-fq);out.push([a[0]+t*(q[0]-a[0]),a[1]+t*(q[1]-a[1])]);}}return out;};
   const yAt=(px:number,pz:number)=>eave+(ridge-eave)*Math.max(0,1-Math.abs(px-(cx+.291*pz))/halfW);
   for(const side of [-1,1] as const){
    const sPoly=clipLine(p,side);if(sPoly.length<3)continue;
    // Ensure CCW winding in (x, z) so outward normals are consistent for top, bottom, and side walls.
    let area=0;for(let i=0;i<sPoly.length;i++){const a=sPoly[i],q=sPoly[(i+1)%sPoly.length];area+=a[0]*q[1]-q[0]*a[1];}
    if(area<0)sPoly.reverse();
    const g=new T.ShapeGeometry(new T.Shape(sPoly.map(v=>new T.Vector2(...v))));
    const pos=g.attributes.position,idx=g.index!,arr:number[]=[];
    const pushTri=(a:number[],q:number[],r:number[])=>{arr.push(...a,...q,...r);};
    for(let i=0;i<idx.count;i+=3){
     const pts=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)].map(k=>[pos.getX(k),pos.getY(k)]);
     const top=pts.map(([px,pz])=>[px,yAt(px,pz),pz]);
     const bot=pts.map(([px,pz])=>[px,eave,pz]);
     const ta=new T.Vector3(...top[0]),tq=new T.Vector3(...top[1]),tr=new T.Vector3(...top[2]);
     if(tq.clone().sub(ta).cross(tr.clone().sub(ta)).y<0){top.reverse();bot.reverse();}
     pushTri(top[0],top[1],top[2]);
     pushTri(bot[0],bot[2],bot[1]);
    }
    for(let i=0;i<sPoly.length;i++){
     const [x0,z0p]=sPoly[i],[x1,z1p]=sPoly[(i+1)%sPoly.length];
     const y0=yAt(x0,z0p),y1=yAt(x1,z1p);
     if(y0>eave+1e-4||y1>eave+1e-4){
      const b0=[x0,eave,z0p],b1=[x1,eave,z1p],t1=[x1,y1,z1p],t0=[x0,y0,z0p];
      if(y1>eave+1e-4)pushTri(b0,b1,t1);
      if(y0>eave+1e-4)pushTri(b0,t1,t0);
     }
    }
    const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(arr,3));bg.computeVertexNormals();b.add(bg,'slate');
   }
  };
  skewRoof(-6.2,3.35,0.2,4.4,9.2,15.7);skewRoof(-13.6,-6.2,0.5,4.8,7.6,11.95);
  mass(-20,20,3.35,16.65,13.9,14.02,'slate');
  mass(1.6,7.4,16.65,25,13.9,15.6,'brick');
  // Front BAG edge spans x ∈ [2.289, 7.260] (4.97 m wide, centred at x ≈ 4.77).
  const x=4.77,z=frontZ(x)+.03,width=4.94;
  // Current grey stone surround and brown wood doors, as photographed by
  // Commons' own photographer; ornate historic raised cornice retained.
  b.box(x,0,z-.07,width,4.65,.27,'slate');b.box(x,0,z+.10,width*.92,3.55,.23,'brick');
  for(const u of [-1.50,-.25,1.02]){b.box(x+u,.24,z+.26,1.02,3.22,.11,'glass');b.box(x+u,.15,z+.38,.10,3.40,.12,'brick');}
  b.box(x+1.98,.18,z+.35,.72,3.37,.15,'brick');b.sign('18',x+1.98,2.8,z+.45,.055,'gold');
  b.box(x,3.55,z+.29,width,1.08,.22,'slate');b.sign('SEXMUSEUM',x,3.63,z+.45,.068,'gold',width-.36);b.sign('VENUSTEMPEL',x,4.21,z+.45,.048,'gold',width-.36);
  for(const y of [5.15,8.65,12.05])for(const u of [-1.58,0,1.58])window(x+u,y,frontZ(x+u)+.06,1.18,2.66);
  b.box(x,15.0,z+.14,width,.35,.58,'stone');b.box(x,15.35,z+.13,width+.04,.35,.66,'stone');
  for(const u of [-1.56,1.56])window(x+u,15.9,z+.26,1.18,1.03);
  arch(x,15.95,z+.25,1.52,1.83,'stone',.24);arch(x,16.10,z+.52,1.00,1.4,'dark');
  const crown=new T.Shape();crown.moveTo(-2.46,0);crown.lineTo(-1.02,0);crown.quadraticCurveTo(-.80,1.30,0,1.55);crown.quadraticCurveTo(.80,1.30,1.02,0);crown.lineTo(2.46,0);crown.lineTo(2.46,.27);crown.lineTo(1.12,.27);crown.quadraticCurveTo(.80,1.57,0,1.8);crown.quadraticCurveTo(-.80,1.57,-1.12,.27);crown.lineTo(-2.46,.27);crown.closePath();b.add(new T.ExtrudeGeometry(crown,{depth:.4,bevelEnabled:false,curveSegments:9}),'stone',x,16.15,z+.44);
  b.box(x,17.95,z+.53,.52,.27,.6,'stone');for(const u of [-2.22,2.22]){b.box(x+u,15.75,z+.38,.40,1.5,.5,'stone');b.box(x+u,17.25,z+.4,.52,.23,.65,'stone');}
 }else throw new Error(`No pending venue builder for ${id}`);
}
