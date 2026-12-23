import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import specs from './historic-civic-specs.json';
import sources from './historic-civic-footprints.json';
type Colour=Parameters<BuildingTools['add']>[1];
/** Original surveyed heritage exteriors, preserving actual adjoining complexes and open courts. */
export function buildHistoricCivicLandmark(id:string,_w:number,_d:number,b:BuildingTools){
 const {add,box}=b,s=specs.find(v=>v.id===id)!,source=sources.find(v=>v.id===id)!,a=s.surveyed.anchor,h=(90+s.surveyed.northOffsetDegrees)*Math.PI/180;
 const rings=source.parts[0].polygons[0].map(r=>r.slice(0,-1).map(([lng,lat])=>{const e=(lng-a[0])*111320*Math.cos(a[1]*Math.PI/180),n=(lat-a[1])*110540;return new T.Vector2(e*Math.sin(h)+n*Math.cos(h),e*Math.cos(h)-n*Math.sin(h));}));
 const clip=(r:T.Vector2[],axis:'x'|'y',v:number,more:boolean)=>{const out:T.Vector2[]=[];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],pi=more?p[axis]>=v:p[axis]<=v,qi=more?q[axis]>=v:q[axis]<=v;if(pi)out.push(p.clone());if(pi!==qi)out.push(p.clone().lerp(q,(v-p[axis])/(q[axis]-p[axis])));}return out;};
 const region=(x0:number,x1:number,z0:number,z1:number)=>clip(clip(clip(clip(rings[0],'x',x0,true),'x',x1,false),'y',z0,true),'y',z1,false);
 const shape=(r:T.Vector2[])=>new T.Shape(r);
 const body=(r:T.Vector2[],hh:number,c:Colour)=>{if(r.length<3)return;const g=new T.ExtrudeGeometry(shape(r),{depth:hh,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,hh,0);add(g,c);};
 const flat=(r:T.Vector2[],y:number,c:Colour='slate')=>{if(r.length<3)return;const g=new T.ShapeGeometry(shape(r));g.rotateX(-Math.PI/2);g.scale(1,1,-1);const idx=g.getIndex()!;for(let i=0;i<idx.count;i+=3){const n=idx.getX(i);idx.setX(i,idx.getX(i+2));idx.setX(i+2,n);}g.computeVertexNormals();add(g,c,0,y,0);};
 const beam=(p:number[],q:number[],radius:number,c:Colour)=>{const start=new T.Vector3(...p),end=new T.Vector3(...q),d=end.clone().sub(start),g=new T.CylinderGeometry(radius,radius,d.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));const m=start.add(end).multiplyScalar(.5);add(g,c,m.x,m.y,m.z);};
 const arch=(x:number,y:number,z:number,w:number,hh:number,c:Colour,angle=0)=>{const r=w/2,sh=new T.Shape();sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,hh-r);sh.absarc(0,hh-r,r,0,Math.PI,false);sh.closePath();const g=new T.ShapeGeometry(sh);g.rotateY(angle);add(g,c,x,y,z);};
 const sash=(x:number,y:number,z:number,w:number,hh:number,angle=0,frame:Colour='frame')=>{box(x,y,z,w+.18,hh+.18,.14,frame,angle);const dx=Math.sin(angle),dz=Math.cos(angle);box(x+dx*.10,y+.09,z+dz*.10,w,hh,.07,'glass',angle);box(x+dx*.16,y+.09,z+dz*.16,.045,hh,.04,frame,angle);for(const yy of [y+hh*.35,y+hh*.70])box(x+dx*.16,yy,z+dz*.16,w,.045,.04,frame,angle);box(x,y-.14,z,w+.30,.14,.25,'stone',angle);};
 const triangle=(x:number,y:number,z:number,w:number,rise:number,c:Colour,angle=0)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-w/2,0,0,w/2,0,0,0,rise,0],3));g.computeVertexNormals();g.rotateY(angle);add(g,c,x,y,z);};
 const pointed=(x:number,y:number,z:number,w:number,hh:number,c:Colour,angle=0)=>{const r=w/2,sh=new T.Shape();sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,hh-r*.95);sh.quadraticCurveTo(r*.64,hh-r*.25,0,hh);sh.quadraticCurveTo(-r*.64,hh-r*.25,-r,hh-r*.95);sh.closePath();const g=new T.ShapeGeometry(sh,6);g.rotateY(angle);add(g,c,x,y,z);};
 const roofX=(r:T.Vector2[],x0:number,y0:number,x1:number,y1:number)=>{if(r.length<3)return;const g=new T.ShapeGeometry(shape(r)),pos=g.getAttribute('position');for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getY(i);pos.setXYZ(i,x,y0+(x-x0)/(x1-x0)*(y1-y0),z);}const idx=g.getIndex()!;for(let i=0;i<idx.count;i+=3){const n=idx.getX(i);idx.setX(i,idx.getX(i+2));idx.setX(i+2,n);}g.computeVertexNormals();add(g,'slate');};
 if(id==='schreierstoren'){
  // Ground ring is D-shaped, not circular; annex and waterside lean-to retain their actual separate roof heights.
  const tower=region(-12,-.28,-4.15,4.68),annex=region(-.28,4.1,-3.15,4.73),low=region(4.1,11,-5.9,4.8),lean=region(-4.2,4.35,-5.9,-3.15);
  body(tower,14.48,'brick');body(annex,10.92,'brick');body(low,2.72,'stone');flat(low,2.79,'slate');body(lean,4.82,'brick');flat(lean,4.91,'slate');
  // Original radial pyramid over the D-ring; 3DBAG apex controls the tall roof, without importing its triangulation.
  const apex=new T.Vector3(-6.08,22.65,.65);for(let i=0;i<tower.length;i++){const p=tower[i],q=tower[(i+1)%tower.length],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([p.x,14.49,p.y,apex.x,apex.y,apex.z,q.x,14.49,q.y],3));g.computeVertexNormals();add(g,'slate');}
  for(const p of [tower[0],tower[6],tower[12],tower[18],tower[tower.length-2]])if(p)beam([p.x,14.52,p.y],[apex.x,22.67,apex.z],.035,'stone');
  // Hipped annex with the documented much lower ridge.
  for(let i=0;i<annex.length;i++){const p=annex[i],q=annex[(i+1)%annex.length],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([p.x,10.93,p.y,1.84,12.92,.74,q.x,10.93,q.y],3));g.computeVertexNormals();add(g,'slate');}
  for(let i=0;i<tower.length;i++){const p=tower[i],q=tower[(i+1)%tower.length],len=p.distanceTo(q);if(len<.45)continue;const m=p.clone().add(q).multiplyScalar(.5),angle=-Math.atan2(q.y-p.y,q.x-p.x);box(m.x,11.95,m.y,len+.03,.20,.12,'stone',angle);}
  // Continuous decorative corbel arcade underneath the late medieval upper parapet.
  for(let t=.28;t<Math.PI*1.66;t+=.24){const xx=-6.2+5.25*Math.cos(t),zz=1.45-5.25*Math.sin(t);if(zz>4.61||xx>-.27)continue;const angle=Math.atan2(Math.cos(t),-Math.sin(t));arch(xx,11.02,zz,.65,.72,'dark',angle);box(xx,11.84,zz,.38,.16,.22,'stone',angle);}
  for(const [xx,zz,ang] of [[-9.8,4.70,0],[-6.55,4.70,0],[-3.2,4.70,0],[-11.46,1.45,-Math.PI/2],[-9.55,-2.77,-2.45],[-6.40,-4.07,Math.PI]]){
   sash(xx,12.23,zz,.66,1.24,ang,'white');for(const y of [2.1,6.1])sash(xx,y,zz,1.27,2.07,ang,'white');
   box(xx+.85*Math.cos(ang),12.75,zz,.28,.13,.06,'dark',ang);
  }
  box(-6.25,.25,4.75,1.22,2.26,.19,'stone');box(-6.25,.37,4.89,.93,1.99,.06,'dark');
  for(const xx of [1.1,3.1])for(const y of [1.75,5.6])sash(xx,y,4.79,1.17,2.12,0,'white');for(const y of [1.9,5.9])sash(4.18,y,.7,1.39,2.26,Math.PI/2,'white');
  for(const xx of [5.3,7.7,9.6])sash(xx,.34,-5.15,1.50,1.79,Math.PI,'white');
  // Thin mast and golden cogship are original geometric ornament, heights visually approximate beyond the surveyed roof.
  beam([-6.08,22.6,.65],[-6.08,24.04,.65],.026,'dark');box(-6.08,23.88,.65,.65,.10,.13,'gold');triangle(-6.13,24.01,.65,.48,.27,'gold');
 }else throw new Error(`No historic civic builder for ${id}`);
}
