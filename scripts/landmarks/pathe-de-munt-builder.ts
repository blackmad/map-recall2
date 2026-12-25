import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {surveyShell} from './museums2-shared';
import data from './pathe-de-munt-footprints.json';
type Colour=Parameters<BuildingTools['add']>[1];
export type Decal=(g:T.BufferGeometry,hex:string)=>void;
export type PatheRole='shell'|'facade'|'detail'|'sign';

/** Pathé de Munt (Vijzelstraat 15, 2001), BAG pand 0363100012179384.
 *
 * Massing behind the street wall is the 3DBAG LoD2.2 roof set skirted to the ground. The
 * Vijzelstraat (west) front, 20.1 m between its neighbours, is one brick wall that leans back
 * from the parapet (17.3 m, on the street line) to the foyer ceiling (6.5 m, 3.5 m in). In
 * front of it stand a north block with a falling top, two brick fins turned out of the street
 * line, and a full-height south block with the blade sign. Lit slits run across all of them.
 * Facade coordinates: U metres along the wall from its north end (left as seen from the
 * street), y up, d metres inward from the street line.
 */
export function buildPatheDeMunt(_w:number,_d:number,b:BuildingTools,decal?:Decal,tag?:(g:T.BufferGeometry,role:PatheRole)=>void){
 const ring=data.ring[0],A=ring[1],C=ring[2];
 const L=Math.hypot(C[0]-A[0],C[1]-A[1]),t=[(C[0]-A[0])/L,(C[1]-A[1])/L],inward=[t[1],-t[0]];
 // inward must point away from Vijzelstraat (east); the front edge runs north -> south.
 if(inward[0]<0)throw Error('Pathé facade frame: unexpected wall orientation');
 const P=(U:number,y:number,d:number)=>new T.Vector3(A[0]+t[0]*U+inward[0]*d,y,A[1]+t[1]*U+inward[1]*d);
 const role=(g:T.BufferGeometry,r:PatheRole)=>{g.userData.role=r;tag?.(g,r);return g};
 const fromTris=(tris:T.Vector3[][],hint:T.Vector3)=>{const pos:number[]=[];
  for(const tr of tris){const n=tr[1].clone().sub(tr[0]).cross(tr[2].clone().sub(tr[0]));if(n.lengthSq()<1e-10)continue;const o=n.dot(hint)<0?[tr[0],tr[2],tr[1]]:tr;for(const v of o)pos.push(v.x,v.y,v.z)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g};
 // Convex polygon in facade coords, fan-triangulated; hint is a facade-space direction the face should look toward.
 const dirOf=(dU:number,dy:number,dd:number)=>P(dU,dy,dd).sub(P(0,0,0));
 const joined=(gs:T.BufferGeometry[])=>{const pos:number[]=[];for(const g of gs)pos.push(...(g.getAttribute('position').array as Float32Array));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g};
 /** A flat brick face as a closed slab, thickened away from the side it looks to. */
 const poly=(pts:number[][],c:Colour,hint:number[],thick=.2)=>{
  const v=pts.map(p=>P(p[0],p[1],p[2])),h=dirOf(hint[0],hint[1],hint[2]);
  const n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();if(n.dot(h)<0)n.negate();
  const w=v.map(p=>p.clone().addScaledVector(n,-thick)),mid=new T.Vector3();for(const p of [...v,...w])mid.add(p);mid.divideScalar(2*v.length);
  const fan=(q:T.Vector3[],look:T.Vector3)=>fromTris(q.slice(2).map((r,i)=>[q[0],q[i+1],r]),look);
  b.add(role(joined([fan(v,n),fan(w,n.clone().negate()),...v.map((p,i)=>{const k=(i+1)%v.length,q=[p,v[k],w[k],w[i]];
   return fan(q,p.clone().add(w[k]).multiplyScalar(.5).sub(mid));})]),'facade'),c)};
 // Axis-aligned box in facade space: U0..U1, y0..y1, d0..d1 (d negative = in front of the street line).
 const fbox=(U0:number,U1:number,y0:number,y1:number,d0:number,d1:number,c:Colour,r:PatheRole='detail')=>{
  const g=new T.BoxGeometry(U1-U0,y1-y0,d1-d0);g.translate((U0+U1)/2,(y0+y1)/2,(d0+d1)/2);
  const m=new T.Matrix4().makeBasis(dirOf(1,0,0),new T.Vector3(0,1,0),dirOf(0,0,1)).setPosition(P(0,0,0));g.applyMatrix4(m);
  // the basis is left-handed (U south, d east): flip winding back so normals face out
  const idx=g.index!.array as Uint16Array;for(let i=0;i<idx.length;i+=3){const k=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=k}
  g.computeVertexNormals();b.add(role(g,r),c)};
 // Flat quad lying on a facade-space plane (corner + two edge vectors), lifted `lift` along the normal toward hint.
 const quadOn=(o:T.Vector3,e1:T.Vector3,e2:T.Vector3,hint:T.Vector3,lift=.02)=>{const n=e1.clone().cross(e2).normalize();if(n.dot(hint)<0)n.negate();const q=o.clone().addScaledVector(n,lift);
  const v=[q,q.clone().add(e1),q.clone().add(e1).add(e2),q.clone().add(e2)];return fromTris([[v[0],v[1],v[2]],[v[0],v[2],v[3]]],hint)};
 const light=(g:T.BufferGeometry,hex:string,fallback:Colour)=>{role(g,'detail');if(decal)decal(g,hex);else b.add(g,fallback)};

 // ---- 3DBAG massing without its street wall; the leaning wall and the foyer below close that opening edge to edge.
 const uOf=(p:number[])=>(p[0]-A[0])*t[0]+(p[2]-A[1])*t[1],dOf=(p:number[])=>(p[0]-A[0])*inward[0]+(p[2]-A[1])*inward[1];
 let edge:number[][]=[];
 const shellTools={...b,add:(g:T.BufferGeometry,c:Colour,...rest:number[])=>b.add(role(g,'shell'),c,...rest)} as BuildingTools;
 surveyShell(shellTools,data,'greyBrick','slate',{skipWall:(p,q)=>{
  if(Math.abs(dOf(p))>.6||Math.abs(dOf(q))>.6||Math.abs(uOf(p)-uOf(q))<10)return false;
  edge=[p,q].sort((x,y)=>uOf(x)-uOf(y));return true}});
 if(!edge.length)throw Error('Pathé: the street edge of the surveyed roof was not found');

 /** An upright plane in the street wall's frame: from (U,d) along (U2,d2); x runs along it, n points out to the street. */
 const plane=(U:number,d:number,U2:number,d2:number)=>{
  const len=Math.hypot(U2-U,d2-d),eu=(U2-U)/len,ed=(d2-d)/len;
  const at=(x:number,y:number,n=0)=>P(U+eu*x+ed*n,y,d+ed*x-eu*n);
  const out=at(0,0,1).sub(at(0,0,0));
  return {len,at,out,
   /** The wall itself, with its doorways cut out. */
   wall:(pts:number[][],holes:number[][]=[])=>{
    const shape=new T.Shape(pts.map(q=>new T.Vector2(q[0],q[1])));
    for(const [x0,x1,y0,y1] of holes)shape.holes.push(new T.Path([[x0,y0],[x0,y1],[x1,y1],[x1,y0]].map(q=>new T.Vector2(q[0],q[1]))));
    const solid=new T.ExtrudeGeometry(shape,{depth:.32,bevelEnabled:false}).toNonIndexed(),q=solid.getAttribute('position');
    for(let k=0;k<q.count;k++){const v=at(q.getX(k),q.getY(k),-q.getZ(k));q.setXYZ(k,v.x,v.y,v.z)}
    // at() mirrors depth, so every face has to be turned back
    const a=q.array;for(let k=0;k<a.length;k+=9)for(let m=0;m<3;m++){const keep=a[k+3+m];a[k+3+m]=a[k+6+m];a[k+6+m]=keep}
    solid.deleteAttribute('uv');solid.computeVertexNormals();b.add(role(solid,'facade'),'greyBrick');
   },
   box:(x0:number,x1:number,y0:number,y1:number,n0:number,n1:number,c:Colour,hex?:string)=>{
    const v=(i:number)=>at(i&1?x1:x0,i&2?y1:y0,i&4?n1:n0),mid=at((x0+x1)/2,(y0+y1)/2,(n0+n1)/2),tris:T.Vector3[][][]=[];
    for(const q of [[4,5,7,6],[0,1,3,2],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]]){const w=q.map(v);tris.push([[w[0],w[1],w[2]],[w[0],w[2],w[3]]])}
    const g=joined(tris.map(t=>fromTris(t,t[0][0].clone().add(t[0][2]).multiplyScalar(.5).sub(mid))));
    if(hex)light(g,hex,c);else b.add(role(g,'detail'),c);
   }};
 };

 // Measured on three municipal panoramas (2019, April and December 2022) laid flat on the street line, 50 px/m.
 const TOP=17.3,EAVE=6.5,LEAN=3.5,BACK=6.6,LEFT=5.9,RIGHT=14.1;
 /** Depth of the big wall that leans back from the parapet to the foyer ceiling. */
 const lean=(y:number)=>LEAN*(TOP-y)/(TOP-EAVE)+.12;
 const [nU,sU]=edge.map(uOf),rim=edge.map(p=>new T.Vector3(p[0],p[1],p[2])),sill=edge.map(p=>new T.Vector3(p[0],0,p[2]));
 const knee=[P(nU,EAVE,LEAN),P(sU,EAVE,LEAN)],back=[P(nU,EAVE,BACK),P(sU,EAVE,BACK)],foot=[P(nU,0,BACK),P(sU,0,BACK)];
 const quad=(p:T.Vector3,q:T.Vector3,r:T.Vector3,u:T.Vector3)=>[[p,q,r],[p,r,u]];
 b.add(role(joined([
  fromTris(quad(rim[0],rim[1],knee[1],knee[0]),dirOf(0,-.4,-1)),fromTris(quad(knee[0],knee[1],back[1],back[0]),dirOf(0,-1,0)),
  fromTris(quad(back[0],back[1],foot[1],foot[0]),dirOf(0,0,-1)),
  ...[0,1].map(k=>fromTris([...quad(sill[k],foot[k],back[k],knee[k]),[sill[k],knee[k],rim[k]]],dirOf(k?-1:1,0,0)))]),'facade'),'greyBrick');
 const foyer=plane(LEFT,BACK,RIGHT,BACK),fw=foyer.len;
 foyer.box(0,fw,0,EAVE,.06,.12,'glass');
 for(let k=0;k<=6;k++)foyer.box(Math.max(0,fw*k/6-.05),Math.min(fw,fw*k/6+.05),0,EAVE,.02,.2,'dark');
 for(const y of [0,2.5,4.4,EAVE-.12])foyer.box(0,fw,y,y+.12,.02,.19,'dark');

 // North block: a wall on the street line whose top falls towards the entrance.
 const north=plane(0,-.18,LEFT,-.18),NT=14.9,NE=11.05;
 north.wall([[0,0],[LEFT,0],[LEFT,NE],[0,NT]],[[4.15,5.35,.02,3.6]]);
 poly([[0,NT,.14],[LEFT,NE,.14],[LEFT,NE,lean(NE)],[0,NT,lean(NT)]],'greyBrick',[0,1,0]);
 poly([[LEFT,0,.14],[LEFT,0,BACK],[LEFT,EAVE,BACK],[LEFT,EAVE,LEAN],[LEFT,NE,lean(NE)],[LEFT,NE,.14]],'greyBrick',[1,0,0]);
 poly([[0,0,.14],[0,0,2.4],[0,NT,2.4],[0,NT,.14]],'greyBrick',[-1,0,0]);

 // South block, full height; its top edge is cut by the leaning wall.
 const south=plane(RIGHT,-.18,L,-.18),sw=south.len;
 south.wall([[0,0],[sw,0],[sw,TOP],[3.3,TOP-.12],[0,15.8]],[[4.35,5.75,.02,2.55]]);
 poly([[RIGHT,15.8,.14],[RIGHT+2.9,TOP-.27,.14],[RIGHT+2.9,TOP-.27,lean(TOP-.27)],[RIGHT,15.8,lean(15.8)]],'greyBrick',[0,1,0]);
 poly([[RIGHT,0,.14],[RIGHT,0,BACK],[RIGHT,EAVE,BACK],[RIGHT,EAVE,LEAN],[RIGHT,15.8,lean(15.8)],[RIGHT,15.8,.14]],'greyBrick',[-1,0,0]);
 poly([[L,0,.14],[L,0,2.4],[L,15.2,2.4],[L,TOP-.3,.14]],'greyBrick',[1,0,0]);

 /** A brick fin in the entrance: a street face, a flank that runs back to the north, and a top falling to the rear. */
 const fin=(a:number[],c:number[],backNorth:number[],backSouth:number[],doors:number[][])=>{
  const front=plane(a[0],a[2],c[0],c[2]);
  front.wall([[0,0],[front.len,0],[front.len,c[1]],[0,a[1]]],doors);
  const base=(q:number[])=>[q[0],0,q[2]];
  poly([base(a),base(backNorth),backNorth,a],'greyBrick',[-1,0,-.2]);
  poly([base(c),base(backSouth),backSouth,c],'greyBrick',[1,0,0]);
  poly([a,c,backSouth],'greyBrick',[0,1,0]);poly([a,backSouth,backNorth],'greyBrick',[0,1,0]);
  poly([base(backNorth),base(backSouth),backSouth,backNorth],'greyBrick',[0,0,1]);
  return front;
 };
 const middle=fin([7.85,9.4,.5],[10.9,7.5,.8],[6.5,6.4,3.4],[10.7,6.4,3.4],[[1.65,2.75,.02,2.6]]);
 const low=fin([12.35,6.25,1.3],[14.08,5.4,1.6],[11.1,5,4.2],[14.08,5,4.2],[]);

 // Doors stand back in their openings: a slip of dark glass beside a pale steel leaf.
 const door=(f:ReturnType<typeof plane>,x0:number,x1:number,h:number,glass:number)=>{
  f.box(x0,x1,0,h,-.3,-.2,'frame');f.box(x0+glass,x1-.06,.04,h-.06,-.2,-.13,'white');
  if(glass>.1)f.box(x0+.05,x0+glass-.04,.04,h-.06,-.2,-.15,'dark');
  for(const [p,q] of [[x0,x0+.03],[x1-.03,x1]])f.box(p,q,0,h,-.2,.02,'frame');
  f.box(x0,x1,h-.04,h,-.2,.02,'frame');
 };
 door(north,4.15,5.35,3.6,.45);door(middle,1.65,2.75,2.6,.2);
 south.box(4.35,5.75,0,2.55,-.5,-.4,'dark');south.box(5.02,5.08,0,2.5,-.4,-.33,'frame');
 for(const [p,q] of [[4.35,4.4],[5.7,5.75]])south.box(p,q,0,2.55,-.4,.02,'frame');south.box(4.35,5.75,2.5,2.55,-.4,.02,'frame');

 // Film posters, three by two in a pale case, and the yellow notices in the entrance.
 const posterHex=['#31404e','#8c5a3a','#b9b2a2','#5d6f86','#a8452f','#3a3f3a','#c79a3c','#54708a'];
 const posters=(f:ReturnType<typeof plane>,x0:number,y0:number,first:number)=>{
  f.box(x0,x0+2.55,y0,y0+2.1,0,.1,'stone');
  for(let r=0;r<2;r++)for(let k=0;k<3;k++)f.box(x0+.1+k*.8,x0+.85+k*.8,y0+.1+r*.98,y0+1.02+r*.98,.1,.145,'dark',posterHex[(first+r*3+k)%8]);
 };
 posters(north,.3,1.25,0);posters(south,.15,1.25,3);
 middle.box(.72,1.5,1,1.98,0,.07,'dark');middle.box(.78,1.44,1.06,1.92,.07,.115,'dark','#e8c43c');
 low.box(.1,.55,1,1.95,0,.07,'dark');low.box(.15,.5,1.05,1.9,.07,.115,'dark','#e8c43c');

 // Rows of small lit slits: they follow the sloping tops and flatten towards the street.
 const slits=(f:ReturnType<typeof plane>,x0:number,x1:number,rows:number[][],from=0)=>{for(const [y0,y1] of rows)for(let x=x0;x<x1-.18;x+=.36){
  const y=y0+(y1-y0)*(x-x0)/(x1-x0);f.box(x,x+.18,y,y+.05,from,from+.045,'white','#e9dfc4');}};
 slits(north,.2,5.8,[[12.3,10.6],[9.8,8.3],[7.5,6.3],[5.4,4.9]]);
 slits(middle,.15,2.95,[[8.45,7.0],[7.2,6.0],[5.75,5.1],[4.3,3.95]]);
 slits(low,.1,1.6,[[5.2,4.5],[4,3.6]]);
 for(const y of [4.2,6,7.8,9.6,11.4,13.2,14.8])south.box(.02,sw-.02,y,y+.045,0,.045,'white','#b9b1a0');
 for(const y of [8.3,10.1,11.9,13.7,15.5])for(let U=1.2+(y%3)*.5;U<RIGHT;U+=2.05){
  const q=NT+(NE-NT)*U/LEFT;if(U<LEFT+.3&&y<q+.4)continue;
  const p=P(U,y,lean(y)),q1=P(U,y+.12,lean(y+.12));light(quadOn(p,dirOf(.12,0,0),q1.sub(p),dirOf(0,-.4,-1),.045),'#e9dfc4','white');}

 // ---- Vertical PATHÉ blade sign on brackets in front of the south block.
 const SU0=16.05,SU1=17.45,SY0=6.4,SY1=22.6,SD0=-.9,SD1=-.5;
 fbox(SU0,SU1,SY0,SY1,SD0,SD1,'white','sign');
 for(const y of [6.6,11.5,16.4])fbox(SU0+.45,SU1-.45,y,y+.35,SD1,0,'frame','sign');
 // one crisp label a letter (they were 5x7 pixel boxes); the blade's street face looks out along -d
 const px=.22,step=1.95,out=dirOf(0,0,-1);let top=19.6;
 for(const ch of 'PATHÉ'){const p=P((SU0+SU1)/2,top-7*px,SD0-.04);b.sign(ch,p.x,p.y,p.z,px,'gold',SU1-SU0-.1,Math.atan2(out.x,out.z));top-=step}
 // Pathé rooster-and-oval logo at the foot of the blade: gold oval with a dark centre
 const oval=(rx:number,ry:number,d0:number,d1:number,c:Colour)=>{const g=new T.CylinderGeometry(1,1,d1-d0,14);g.rotateX(Math.PI/2);g.scale(rx,ry,1);g.translate((SU0+SU1)/2,7.3,(d0+d1)/2);
  const m=new T.Matrix4().makeBasis(dirOf(1,0,0),new T.Vector3(0,1,0),dirOf(0,0,1)).setPosition(P(0,0,0));g.applyMatrix4(m);const ix=g.index!.array;for(let i=0;i<ix.length;i+=3){const k=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=k}g.computeVertexNormals();b.add(role(g,'sign'),c)};
 oval(.55,.42,SD0-.05,SD0,'gold');oval(.38,.27,SD0-.08,SD0-.05,'dark');
}
