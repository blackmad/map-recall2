import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {openTopPrism} from './house-geometry';
import source from './singelkerk-footprints.json';
import {Front, rect, round, type Hole, type P2} from './masonry-front-kit';
import {backFace, slabWall, solid} from './shell-front-kit';

/** Centered least-squares height fit uses every measured ring observation.
 * Rounded outline triples can be nearly collinear despite a large valid polygon;
 * fitting those first triples amplifies millimetre survey rounding into metre fins.
 */
export function fitSingelkerkSurveyPlane(rings:number[][][]){
 const points=rings.flat(),count=points.length;
 const centre=points.reduce((sum,p)=>sum.map((v,i)=>v+p[i]),[0,0,0]).map(v=>v/count);
 let xx=0,xz=0,zz=0,xy=0,zy=0;
 for(const p of points){const x=p[0]-centre[0],y=p[1]-centre[1],z=p[2]-centre[2];xx+=x*x;xz+=x*z;zz+=z*z;xy+=x*y;zy+=z*y;}
 const determinant=xx*zz-xz*xz;
 if(!(determinant>1e-12*xx*zz))throw Error('Singelkerk survey roof has no stable projected plane');
 const slopeX=(xy*zz-zy*xz)/determinant,slopeZ=(zy*xx-xy*xz)/determinant;
 const height=(x:number,z:number)=>centre[1]+slopeX*(x-centre[0])+slopeZ*(z-centre[2]);
 const residual=Math.max(...points.map(p=>Math.abs(height(p[0],p[2])-p[1])));
 if(residual>.01)throw Error(`Singelkerk source roof is not planar within1cm: ${residual}m`);
 return {height,residual};
}

type At=(x:number,z:number)=>number[];
const front=(b:BuildingTools,at:At,x0:number,z0:number,x1:number,z1:number)=>new Front(b,at(x0,z0) as P2,at(x1,z1) as P2);

/**
 * The church front at the back of the forecourt, from b_20241203_0939_Track01_Sphere_00218 (Herengracht, 3 December 2024; CC BY 4.0)
 * straightened on the front plane: three axes of round-headed windows between two projecting wings, which carry the cornice a metre
 * higher; a low porch holds the door. `t` runs from the north-west corner (native x 3.75).
 */
function herengrachtFront(b:BuildingTools,at:At){
 const f=front(b,at,3.75,-19.7,-13.3,-19.7),L=f.len,axes=[4.35,L/2,L-4.35],low=axes.map(t=>round(t,2,4.95,9.2)),high=axes.map(t=>round(t,1.25,10.1,12.2));
 slabWall(f,rect(0,L,0,15),[...low,...high],'stone',.3);
 const gothic=(h:Hole,rows:number)=>{const spring=h.y1-h.w/2;f.glaze(h,{frame:'white',depth:.3,lights:3,rail:true,transoms:Array.from({length:rows},(_,i)=>h.y0+(spring-h.y0)*(i+1)/rows)});
  for(const s of [-1,1])for(const [u,v] of [[h.w/6,h.w/2-.1],[h.w/2-.1,h.w/6]]){const p:P2[]=[[h.t+s*u-.035,spring],[h.t+s*u+.035,spring],[h.t+s*(u+v)/2*.55+.035,spring+h.w*.36],[h.t+s*(u+v)/2*.55-.035,spring+h.w*.36]];f.face(p,[],-.22,'white');}
  f.surround(h,'stone',.16,.05);f.box(h.t-h.w/2-.2,h.t+h.w/2+.2,h.y0-.18,h.y0,0,.14,'stone');};
 for(const h of low)gothic(h,4);for(const h of high)gothic(h,2);
 const moulding=(g:Front,t0:number,t1:number,y:number)=>{g.run([[0,y-1.1],[.07,y-1.1],[.07,y-.8],[.02,y-.8],[.02,y-.45],[.42,y-.4],[.42,y-.22],[.55,y-.05],[.55,y+.05],[0,y+.05]],t0,t1,'stone');g.dentils(t0,t1,y-.68,y-.44,.55,.5,.34,'stone');};
 moulding(f,3.2,L-3.2,14.95);f.run([[0,4.3],[.12,4.3],[.16,4.5],[0,4.55]],3.2,L-3.2,'stone');
 for(const [t0,t1] of [[0,3.2],[L-3.2,L]]){
  const p=f.at(t0,.55),q=f.at(t1,.55),w=new Front(b,p,q);slabWall(w,rect(0,w.len,0,15.9),[],'stone',.2);
  for(const [u,v] of [[f.at(t0,.2),p],[q,f.at(t1,.2)]] as [P2,P2][]){const r=new Front(b,u,v);r.face(rect(0,r.len,0,15.9),[],0,'stone');moulding(r,0,r.len,15.95);}
  moulding(w,-.05,w.len+.05,15.95);w.run([[0,4.3],[.12,4.3],[.16,4.5],[0,4.55]],0,w.len,'stone');solid(w,0,w.len,15.9,16.02,-1.2,0,'slate');
  w.slab(rect(.45,w.len-.45,5.2,14),0,.05,'stone',[rect(.62,w.len-.62,5.37,13.83)]);
 }
 // the porch
 const o=1.55,p=new Front(b,f.at(L/2-2.45,o),f.at(L/2+2.45,o)),d:Hole={t:p.len/2,w:2.1,y0:.12,y1:3.3};
 slabWall(p,rect(0,p.len,0,4.35),[d],'stone',.3);p.face(rect(d.t-1.05,d.t+1.05,.12,3.3),[],-.3,'dark');p.box(d.t-.02,d.t+.02,.15,3.25,-.3,-.25,'frame');for(const s of [-1,1])for(const [y0,y1] of [[.4,1.4],[1.65,3.05]])p.box(d.t+s*.53-.36,d.t+s*.53+.36,y0,y1,-.3,-.25,'dark');
 p.surround(d,'stone',.26,.1);p.box(d.t-1.5,d.t+1.5,0,.12,0,.5,'stone');for(const t of [.35,p.len-.35])p.box(t-.35,t+.35,0,3.75,0,.12,'stone');
 for(const [u,v] of [[f.at(L/2-2.45,0),f.at(L/2-2.45,o)],[f.at(L/2+2.45,o),f.at(L/2+2.45,0)]] as [P2,P2][]){const r=new Front(b,u,v);r.face(rect(0,r.len,0,4.35),[],0,'stone');r.run([[0,3.75],[.1,3.75],[.1,4.05],[.4,4.2],[.4,4.4],[0,4.4]],0,r.len,'stone');}
 p.run([[0,3.75],[.12,3.75],[.12,4.05],[.4,4.2],[.4,4.4],[0,4.4]],-.4,p.len+.4,'stone');solid(p,-.05,p.len+.05,4.3,4.44,-o-.05,.05,'slate');
}

/** The iron fence of the forecourt on the building line of the Herengracht, between numbers 429 and 433: spiked bars, and openwork piers with lanterns at the gate. */
function forecourtFence(b:BuildingTools,at:At){
 const f=front(b,at,-2.05,-40.35,-16.4,-38.95),L=f.len,C='dark' as const,bar=(t:number,w:number,y0:number,y1:number)=>solid(f,t-w/2,t+w/2,y0,y1,-w/2,w/2,C),spike=(t:number,y:number,r:number,h:number)=>f.put(new T.ConeGeometry(r,h,4).translate(t,y+h/2,0),C);
 const piers=[.55,5.2,9.85,L-.3];
 for(const y of [.35,2.98,3.28])solid(f,0,L,y-.035,y+.035,-.035,.035,C);
 for(let t=.12;t<L;t+=.165){if(piers.some(p=>Math.abs(p-t)<.32))continue;bar(t,.03,.12,3.45);spike(t,3.45,.055,.3);}
 for(const p of piers){for(const s of [-1,1]){bar(p+s*.27,.09,0,3.4);spike(p+s*.27,3.4,.08,.36);}for(const y of [.5,1.4,2.3])solid(f,p-.25,p+.25,y-.03,y+.03,-.03,.03,C);f.slab(rect(p-.24,p+.24,3,3.26),-.03,.03,C,[rect(p-.17,p+.17,3.07,3.19)]);}
 for(const p of piers.slice(0,2)){bar(p,.08,3.4,3.95);f.put(new T.CylinderGeometry(.2,.13,.6,6,1,false).translate(p,4.25,0),'glass');for(let k=0;k<6;k++){const a=k*Math.PI/3+Math.PI/6;f.put(new T.BoxGeometry(.03,.62,.03).translate(p+.17*Math.cos(a),4.25,.17*Math.sin(a)),C);}f.put(new T.ConeGeometry(.26,.24,6).translate(p,4.67,0),C);spike(p,4.78,.05,.18);}
}

/**
 * Singel 452, from TMX7316010203-001975_pano_0000_001377 (22 January 2021, across the canal; CC BY 4.0) straightened on the front: a
 * brown brick house of two broad bays under a white frieze and cornice, and south of it a lower bay with one window column over a cream
 * shop front and an arched door. `t` runs from the south-east corner (native x -3.76).
 */
function singel452(b:BuildingTools,at:At){
 const f=front(b,at,-3.76,31.42,3.98,31.42),x=(v:number)=>v+3.76,wide:Hole[]=[],sash=(h:Hole,lights:number,rows:number)=>{f.glaze(h,{frame:'white',depth:.14,lights,rail:true,bar:.055,transoms:Array.from({length:rows-1},(_,i)=>h.y0+(h.y1-h.y0)*(i+1)/rows)});f.face(rect(h.t-h.w/2+.05,h.t+h.w/2-.05,(h.y0+h.y1)/2-.07,(h.y0+h.y1)/2+.07),[],-.05,'white');f.surround(h,'white',.12,.05);f.box(h.t-h.w/2-.14,h.t+h.w/2+.14,h.y0-.14,h.y0,0,.12,'stone');};
 const split=x(-2.3),grid:[number,number,number,number][]=[[1.65,5.5,4,6],[6.65,10.45,4,6],[11.45,13.95,4,2]];
 for(const [y0,y1] of grid)for(const c of [-.5,2.15])wide.push({t:x(c),w:1.72,y0,y1});
 const small=[[5.5,7.5],[8.5,10.1],[11.1,12.5]].map(([y0,y1])=>({t:split/2,w:1,y0,y1}) as Hole);
 slabWall(f,[[split,0],[f.len,0],[f.len,16.2],[split,16.2]],wide,'brick',.14);wide.forEach((h,i)=>sash(h,4,grid[i>>1][3]));
 slabWall(f,rect(0,split,0,13.6),small,'brick',.14);small.forEach(h=>sash(h,3,4));
 // the cream shop front of the lower bay
 const gang=round(.62,.95,.15,2.2),pane:Hole={t:split/2,w:1.05,y0:2.95,y1:4.55};
 f.slab(rect(.02,split-.02,0,4.85),0,.12,'stone',[[[gang.t-.475,.15],[gang.t+.475,.15],...Array.from({length:9},(_,k)=>[gang.t+.475*Math.cos(Math.PI*k/8),1.725+.475*Math.sin(Math.PI*k/8)] as P2)],rect(pane.t-.525,pane.t+.525,pane.y0,pane.y1)]);
 f.face([[gang.t-.475,.15],[gang.t+.475,.15],...Array.from({length:9},(_,k)=>[gang.t+.475*Math.cos(Math.PI*k/8),1.725+.475*Math.sin(Math.PI*k/8)] as P2)],[],.04,'dark');f.glaze(pane,{frame:'white',depth:-.03,lights:4,transoms:[3.5,4],bar:.05,rail:true});
 f.box(0,split,4.85,5.02,0,.24,'stone');f.box(0,split,2.55,2.7,0,.22,'stone');f.run([[0,13.2],[.1,13.2],[.3,13.45],[.3,13.62],[0,13.62]],0,split,'stone');
 { const crest:P2[]=[[.1,13.6],[split-.05,13.6],[split-.05,14.35],[1.05,14.1],[.75,14.3],[.45,14]];f.slab(crest,-.3,.05,'stone');backFace(f,crest,-.3,'stone'); }
 // stone foot with cellar lights, the tablet, the white frieze with its shutters, and the cornice
 f.box(split,f.len,0,.62,0,.06,'greyBrick');for(const c of [-.5,2.15])f.box(x(c)-.6,x(c)+.6,.12,.45,.06,.11,'dark');
 f.box(x(.78)-.34,x(.78)+.34,5.7,6.5,0,.08,'stone');f.put(new T.IcosahedronGeometry(.2,0).translate(x(.78),6.1,.12),'stone');
 f.box(split-.04,f.len+.04,14.6,15.75,0,.07,'white');for(const c of [-1,2.6])for(const s of [-1,1])f.box(x(c)+s*.42-.36,x(c)+s*.42+.36,15.05,15.42,.07,.12,'greyBrick');f.disc(x(.8),15.2,.17,.12,'dark',10);
 f.run([[0,14.45],[.14,14.45],[.18,14.6],[0,14.65]],split-.04,f.len+.04,'white');
 f.run([[-.6,15.7],[.15,15.7],[.24,15.95],[.55,16.05],[.62,16.4],[.7,16.5],[-.6,16.55]],split-.6,f.len+.35,'white');
}

/** The church's own narrow strip on the Singel, north-west of 452: gang door and fanlit window in cream plaster, brick above, half a stepped gable. Readings beside the call. */
function gangStrip(b:BuildingTools,at:At){
 const x0=4.1,f=front(b,at,x0,31.62,6.06,31.62),L=f.len,tops:[number,number,number][]=[[0,.84,13.8],[.84,1.32,14.6],[1.32,1.76,15.4],[1.76,L,16.3]];
 const upper:Hole[]=[{t:1.26,w:1.2,y0:7.3,y1:9.45},{t:1.26,w:1.2,y0:10.8,y1:12}],door=round(.9,1.35,.08,2.8),fan:Hole={t:.9,w:1.3,y0:3.3,y1:5.85};
 const gable:P2[]=[[0,6.6],[L,6.6]];for(const [a,c,h] of [...tops].reverse())gable.push([c,h],[a,h]);
 slabWall(f,gable,upper,'brick',.3);slabWall(f,rect(0,L,0,6.6),[door,fan],'stone',.3);
 for(const h of upper){f.glaze(h,{frame:'white',depth:.14,lights:3,bar:.05,rail:true,transoms:[1,2,3].slice(0,h.y1-h.y0>1.5?3:1).map(k=>h.y0+(h.y1-h.y0)*k/(h.y1-h.y0>1.5?4:2))});f.surround(h,'white',.1,.05);}
 f.glaze(fan,{frame:'white',depth:.14,lights:3,bar:.05,rail:true,transoms:[3.95,4.57,5.19]});f.face([[door.t-.675,.08],[door.t+.675,.08],...Array.from({length:9},(_,k)=>[door.t+.675*Math.cos(Math.PI*k/8),2.125+.675*Math.sin(Math.PI*k/8)] as P2)],[],-.24,'dark');f.surround(door,'stone',.12,.05);
 f.box(0,L,6.5,6.72,0,.12,'stone');for(const y of [9.68,12.9])f.box(0,L,y,y+.14,0,.06,'stone');
 for(const [a,c,h] of tops)f.box(a-.03,c+.03,h,h+.12,-.36,.06,'stone');
}

/** Original surveyed hidden-church complex: two genuine BAG parents, open forecourt. */
export function buildSingelkerk(_w:number,_d:number,b:BuildingTools){
 type Colour=Parameters<BuildingTools['add']>[1];const angle=source.authorAngleRadians;
 const at=(x:number,z:number)=>[x*Math.cos(angle)+z*Math.sin(angle),-x*Math.sin(angle)+z*Math.cos(angle)];
 function add(g:T.BufferGeometry,c:Colour,x=0,y=0,z=0,a=0){const q=at(x,z);b.add(g,c,q[0],y,q[1],angle+a);}
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:Colour,a=0){const q=at(x,z);b.box(q[0],y,q[1],w,h,d,c,angle+a);}
 // The raw AHN roof survey informs original footprint-region shells and bounded
 // planar roof surfaces. No source render meshes, walls, textures or pixels are imported.
 for(const part of source.parts)for(let plane of part.roofPlanes){
  if(part.name==='church'&&plane.rings[0].every(p=>p[1]<4.9)&&plane.rings[0].some(p=>p[2]<-20.5))continue;
  const measured=fitSingelkerkSurveyPlane(plane.rings),to=(p:number[],z:number)=>[p[0],p[1]+measured.height(p[0],z)-measured.height(p[0],p[2]),z];
  const back=(p:number[])=>part.name==='church'?(p[2]<-19.2&&p[0]<3.9?to(p,-19.25):p[2]>31?to(p,31):p):p[2]>31?to(p,31):p;
  plane={...plane,rings:plane.rings.map(r=>r.map(back))};
  const ring=plane.rings[0],shape=new T.Shape(ring.map(p=>new T.Vector2(p[0],p[2])));
  for(const h of plane.rings.slice(1))shape.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],p[2]))));
  const base=Math.min(...ring.map(p=>p[1])),colour:Colour=part.name==='church'?'stone':'brick';
  const shell=openTopPrism(shape,0,base);shell.userData.role='survey-shell';add(shell,colour);
  const {height,residual}=fitSingelkerkSurveyPlane(plane.rings);
  const top=new T.ShapeGeometry(shape),positions=top.getAttribute('position');
  for(let i=0;i<positions.count;i++){const x=positions.getX(i),z=positions.getY(i);positions.setXYZ(i,x,height(x,z),z);}
  const ix=top.index!;for(let i=0;i<ix.count;i+=3){const a=new T.Vector3().fromBufferAttribute(positions,ix.getX(i)),q=new T.Vector3().fromBufferAttribute(positions,ix.getX(i+1)),r=new T.Vector3().fromBufferAttribute(positions,ix.getX(i+2));if(q.sub(a).cross(r.sub(a)).y<0){const j=ix.getX(i+1);ix.setX(i+1,ix.getX(i+2));ix.setX(i+2,j);}}
  top.computeVertexNormals();top.userData.role='roof';top.userData.sourceRings=plane.rings;top.userData.sourceResidualMetres=residual;add(top,'slate');
  const sides:number[]=[];for(const points of plane.rings)for(let i=0;i<points.length;i++){const a=points[i],q=points[(i+1)%points.length];sides.push(a[0],base,a[2],q[0],base,q[2],q[0],q[1],q[2],a[0],base,a[2],q[0],q[1],q[2],a[0],a[1],a[2]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(sides,3));g.computeVertexNormals();add(g,colour);
 }
  herengrachtFront(b,at);forecourtFence(b,at);singel452(b,at);
 // Bronze flying-bird sculpture over the public door, simplified from the current photo.
 for(const side of [-1,1]){const wing=new T.BoxGeometry(1.0,.09,.22);wing.rotateZ(side*.4);add(wing,'bronze',-4.8+side*.38,5.05,-21.35);}add(new T.IcosahedronGeometry(.14,0),'bronze',-4.8,5.02,-21.35);
 // The church's own 2.1 m Singel strip (BAG 0363100012171741 reaches the canal NW of 452: survey plane x 4.09-6.19, front
 // z 31.51-31.56, eaves 11.06 SE rising to 14.06 NW). The survey shell drew it in the church's pale plaster, a pale slot
 // between 452 and Singel 450 the photo does not have. Rectified data.amsterdam.nl fronts (CC BY 4.0; 2023-03-13
 // TMX7316010203-002996_pano_0008_000020, 2025-01-09 b_20250109_1300_Track05_Sphere_00257, 50 px/m): a cream stucco
 // ground storey to ~6.3 m with the round-arched gang door (1.4 m wide, ~2.8 m) under a tall fanlit window, a cream band,
 // then brick carrying one window column in line with the stepped-gable neighbour's (7.3-9.5 m, 10.8-12.0 m).
 // Top (David 2026-12-02, "half house / right triangle roof"): the 11.06-14.06 slope was the church's 3DBAG roof plane
 // cut to the strip, which no street frame shows. Rectified fronts of the strip edge itself (front-edge.ts, ring edge 4,
 // facing 48.7; 2023-03-13 _002996_pano_0008_000021, 2023-03-27 _003013_pano_0015_000021, 2025-01-09 Track05_Sphere
 // _00255/_00256; artifacts/landmark-r6/fronts2/singelkerk-strip) agree it is the NW flank of the crow-stepped gable the
 // strip shares with its SE neighbour (peak ~16.7-17.0 m, axis ~2.6-3.2 m from the 452 side, so the SE half is the neighbour pand's): four level steps, white-capped, at
 // 13.8 / 14.6 / 15.4 / 16.3 m (dates within +-0.3 m), risers at 0.84 / 1.32 / 1.76 m from the 452 side (+-0.3 m), sky
 // above every step in every date, so no church roof is visible behind. Each step is a level white-capped brick parapet.
 // Lane landmark-r6-20261202.
 gangStrip(b,at);
 // Small white roof dormer from the dated2024 roof view; restrained native dimensions.
 box(-12.20,13.1,-3.4,.85,2.75,1.35,'stone');box(-12.69,14.19,-3.4,.06,1.39,.99,'glass');box(-12.74,14.19,-3.4,.075,1.40,.06,'white');box(-12.74,14.85,-3.4,.075,.06,1.0,'white');box(-12.2,15.85,-3.4,1.05,.14,1.60,'stone');
}
