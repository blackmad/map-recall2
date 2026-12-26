import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, rect, strokeLetters, type Hole} from './masonry-front-kit';
import {setSink} from './nearbar-kit';
import data from './monk-amsterdam-footprints.json';
type Colour=Parameters<BuildingTools['add']>[1];
type Point=[number,number,number];
type P2=[number,number];
/** Whole shared industrial host, not a fabricated standalone Monk warehouse.
 * Survey polygons inform original planar geometry. All tenants share the host.
 *
 * The outer walls are read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the BAG walls: waterfront and east
 * front 2019-12-12 (TMX7316010203-001512_pano_0001_000736 / 000719 / 000722 / 000702), terrace and south-west end 2020-01-23
 * (TMX7316010203-001587_pano_0000_002175 / 002198), north-west side 2024-10-22 (recording_2024-10-22_09-10-27_02175) and
 * 2025-09-04 (recording_2025-09-04_07-46-10_00690), quay side 2016-08-16 (TMX7316060226-000022_pano_0008_004385), garden side
 * 2024-10-22 from 60 m (recording_2024-10-22_11-23-02_00342 / 00350). 
 * The yard wall behind (edge 4, on the square by the Skatecafe): west half read through the gap beside the Norm building, 125 m
 * off (recording_2025-09-04_07-46-10_00831 / 00953 / 00954 / 00955); the glass front of the Skatecafe from the national height
 * scan (AHN), the aerial photos of 2021-2026 and its architect's text (timber frame, horizontal slats, 2 m proud). */
export function buildMonkAmsterdam(_w:number,_d:number,b:BuildingTools&{mark?:(n:string)=>void}){
 const {add}=b;setSink(0);
 const outline=data.outline[0].map(p=>new T.Vector2(p[0],p[1]));
 // Register the generalized LoD2.2 exterior to the current BAG boundary.
 // Only submetre perimeter discrepancies are snapped; internal faces stay native.
 const registered=(p:number[])=>{const q=new T.Vector2(p[0],p[1]);let best=q,dist=.9;for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length],t=b.clone().sub(a),f=T.MathUtils.clamp(q.clone().sub(a).dot(t)/t.lengthSq(),0,1),c=a.clone().addScaledVector(t,f),d=c.distanceTo(q);if(d<dist){best=c;dist=d;}}return [best.x,best.y,p[2]];};
 const shape=(rings:number[][][],project:(p:number[])=>T.Vector2)=>{const s=new T.Shape(rings[0].map(project));for(const r of rings.slice(1))s.holes.push(new T.Path(r.map(project)));return s;};
 // Explicit surveyed roofs own their tops. Fit every vertex using a centered
 // least-squares plane; rounded first vertices must never create tall roof fins.
 for(const [roofIndex,sourceRoof] of data.roofs.entries()){
  const roof={rings:sourceRoof.rings.map((r,i)=>i===0?r.map(registered):r)};
  const points=roof.rings.flat(),cx=points.reduce((a,p)=>a+p[0],0)/points.length,cz=points.reduce((a,p)=>a+p[1],0)/points.length,cy=points.reduce((a,p)=>a+p[2],0)/points.length;
  let xx=0,xz=0,zz=0,xy=0,zy=0;for(const p of points){const x=p[0]-cx,z=p[1]-cz,y=p[2]-cy;xx+=x*x;xz+=x*z;zz+=z*z;xy+=x*y;zy+=z*y;}
  const det=xx*zz-xz*xz,a=(xy*zz-zy*xz)/det,b=(zy*xx-xy*xz)/det;
  const g=upwardRoofPlane(shape(roof.rings,p=>new T.Vector2(p[0],p[1]))),positions=g.getAttribute('position');
  for(let i=0;i<positions.count;i++)positions.setY(i,cy+a*(positions.getX(i)-cx)+b*(positions.getZ(i)-cz));const indices=g.index!;for(let i=0;i<indices.count;i+=3){const a=new T.Vector3().fromBufferAttribute(positions,indices.getX(i)),b=new T.Vector3().fromBufferAttribute(positions,indices.getX(i+1)),c=new T.Vector3().fromBufferAttribute(positions,indices.getX(i+2));if(b.sub(a).cross(c.sub(a)).y<0){const j=indices.getX(i+1);indices.setX(i+1,indices.getX(i+2));indices.setX(i+2,j);}}g.computeVertexNormals();g.userData.assembly='survey-roof';g.userData.roofIndex=roofIndex;add(g,(data.currentRooflights.measuredNortheastRooflightIndices as number[]).includes(roofIndex)?'canopyGlass':'concrete');
  // Current aerial rooflights are thin flush sheets, projected onto native
  // measured slopes. Clip against actual triangulated roofs, preserving holes.
  for(const light of data.currentRooflights.strips.filter(l=>l.roofIndex===roofIndex)){
   const a=new T.Vector2(...light.a as [number,number]),b=new T.Vector2(...light.b as [number,number]),t=b.clone().sub(a).normalize(),n=new T.Vector2(-t.y,t.x).multiplyScalar(light.widthMetres/2),clip=[a.clone().sub(n),b.clone().sub(n),b.clone().add(n),a.clone().add(n)];
   const values:number[]=[];
   for(let i=0;i<indices.count;i+=3){let polygon=[0,1,2].map(k=>{const j=indices.getX(i+k);return new T.Vector2(positions.getX(j),positions.getZ(j));});
    for(let e=0;e<4&&polygon.length;e++){const p=clip[e],q=clip[(e+1)%4],edge=q.clone().sub(p),side=(v:T.Vector2)=>edge.x*(v.y-p.y)-edge.y*(v.x-p.x),next:T.Vector2[]=[];for(let j=0;j<polygon.length;j++){const u=polygon[j],v=polygon[(j+1)%polygon.length],su=side(u),sv=side(v);if(su>=-1e-8)next.push(u);if((su>=0)!==(sv>=0))next.push(u.clone().lerp(v,su/(su-sv)));}polygon=next;}
    for(let j=1;j+1<polygon.length;j++)for(const p of[polygon[0],polygon[j],polygon[j+1]])values.push(p.x,cy+aRoof(p.x,p.y)+.035,p.y);
   }
   function aRoof(x:number,z:number){return (xy*zz-zy*xz)/det*(x-cx)+(zy*xx-xy*xz)/det*(z-cz);}
   if(values.length){
    // a kerb round the sheet, down to the roof
    const seen=new Map<string,number[]>(),key=(i:number)=>`${values[i*3].toFixed(3)},${values[i*3+2].toFixed(3)}`;
    for(let i=0;i<values.length/3;i+=3)for(const [m,n] of [[i,i+1],[i+1,i+2],[i+2,i]]){const back=`${key(n)}|${key(m)}`;if(seen.has(back))seen.delete(back);else seen.set(`${key(m)}|${key(n)}`,[m,n]);}
    for(const [m,n] of [...seen.values()]){const u=values.slice(m*3,m*3+3),v=values.slice(n*3,n*3+3),d=.04;values.push(...u,u[0],u[1]-d,u[2],v[0],v[1]-d,v[2],...u,v[0],v[1]-d,v[2],...v);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(values,3));g.computeVertexNormals();g.userData.assembly='current-rooflight';g.userData.sourceRoofIndex=roofIndex;g.userData.sourceLightId=light.id;add(g,'canopyGlass');}
  }

 }

 // ---- walls standing on the roofs, from the survey; the long sides and the east end (TMX7316010203-001512_pano_0001_000716) of the high hall are dark red ----
 const REDRAWN=[15,17,20,47];
 for(const [i,w] of data.surveyWalls.entries()){
  if(w.onFootprintEdge||REDRAWN.includes(i))continue;
  const rings=w.rings.map(r=>r.map(registered)),pts=rings[0],p=pts[0];let q=p;
  for(const v of pts)if(Math.hypot(v[0]-p[0],v[1]-p[1])>Math.hypot(q[0]-p[0],q[1]-p[1]))q=v;
  const len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<.01)continue;
  const t=new T.Vector2((q[0]-p[0])/len,(q[1]-p[1])/len),g=new T.ShapeGeometry(shape(rings,v=>new T.Vector2((v[0]-p[0])*t.x+(v[1]-p[1])*t.y,v[2]))),pos=g.getAttribute('position');
  for(let k=0;k<pos.count;k++){const d=pos.getX(k),y=pos.getY(k);pos.setXYZ(k,p[0]+t.x*d,y,p[1]+t.y*d);}g.computeVertexNormals();const high=Math.max(...pts.map(v=>v[2]))>14,along=Math.abs(t.x*.888-t.y*.46)>.8,east=(p[0]+q[0])/2>30;add(g,high&&(along||east)?'red':'greyBrick');
 }

 // ---- facade kit ----
 const O=data.outline[0] as P2[],edge=(i:number)=>new Front(b,O[i],O[(i+1)%O.length]);
 const hole=(t0:number,t1:number,y0:number,y1:number):Hole=>({t:(t0+t1)/2,w:t1-t0,y0:Math.max(y0,.06),y1});
 /** Folded steel sheet: a low ridge every `pitch`, broken at the openings. */
 const ribs=(f:Front,t0:number,t1:number,y0:number,top:(t:number)=>number,holes:Hole[],c:Colour,pitch=.5)=>{
  for(let t=t0+pitch/2;t<t1-.1;t+=pitch){
   const cuts=holes.filter(h=>Math.abs(h.t-t)<h.w/2+.12).map(h=>[h.y0-.06,h.y1+.06]).sort((m,n)=>m[0]-n[0]);let y=y0;
   for(const [u,v] of [...cuts,[top(t),0]]){if(u-y>.25){const m=.055,h=.09;f.quad([t-h,y,0],[t,y,m],[t,u,m],[t-h,u,0],c);f.quad([t,y,m],[t+h,y,0],[t+h,u,0],[t,u,m],c);}y=Math.max(y,v);}
  }
 };
 /** One clad wall with a stepped top, its openings cut and its ridges. */
 const clad=(f:Front,roofs:[number,number,number][],holes:Hole[],c:Colour,y0=0,ribbed=true,cap=.12)=>{
  const steps=roofs.map(([u,v,y])=>[u,v,y+cap] as [number,number,number]);
  const ring:P2[]=[[steps[0][0],y0],[steps[steps.length-1][1],y0]];for(const [u,v,y] of [...steps].reverse())ring.push([v,y],[u,y]);
  f.wall(ring.filter((p,k)=>k===0||Math.hypot(p[0]-ring[k-1][0],p[1]-ring[k-1][1])>.01),holes,c,0,.2);
  if(ribbed)ribs(f,steps[0][0],steps[steps.length-1][1],y0,t=>(steps.find(s=>t<=s[1])??steps[steps.length-1])[2],holes,c);
 };
 /** A closed trim along a wall top, over the roof edge. */
 const bar=(f:Front,t0:number,t1:number,y0:number,y1:number,o0:number,o1:number,c:Colour)=>{f.box(t0,t1,y0,y1,o0,o1,c);f.quad([t1,y0,o0],[t0,y0,o0],[t0,y1,o0],[t1,y1,o0],c);};
 const eave=(f:Front,t0:number,t1:number,y:number,h=.35,c:Colour='greyBrick')=>bar(f,t0,t1,y-h,y+.12,-.1,.14,c);
 /** A long ribbon in lengths of at most `max` metres, with a slim post between them. */
 const ribbon=(t0:number,t1:number,y0:number,y1:number,max=9.3)=>{const n=Math.ceil((t1-t0)/max),w=(t1-t0)/n;return Array.from({length:n},(_,k)=>hole(t0+k*w+(k?.06:0),t0+(k+1)*w-(k<n-1?.06:0),y0,y1));};
 const win=(f:Front,h:Hole,lights:number,transoms:number[]=[],glass:Colour='glass')=>f.glaze(h,{lights,transoms,frame:'frame',glass,depth:.2,bar:.09});
 const door=(f:Front,h:Hole,c:Colour='white')=>{f.blind(h,c,.12);f.box(h.t+h.w/2-.16,h.t+h.w/2-.08,1,1.08,-.12,-.05,'frame');};
 /** White sectional door with a band of lights from g0 to g1. */
 const sectional=(f:Front,h:Hole,g0:number,g1:number,cols:number,rows:number)=>{
  const u=h.t-h.w/2,v=h.t+h.w/2,cw=h.w/cols,rh=(g1-g0)/rows,cells:P2[][]=[];
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)cells.push(rect(u+i*cw+.06,u+(i+1)*cw-.06,g0+j*rh+.05,g0+(j+1)*rh-.05));
  if(rows)f.patch(u,v,g0,g1,-.2,'glass');f.slab(rect(u,v,h.y0,h.y1),-.2,-.12,'white',cells);
  for(let y=h.y0+.6;y<h.y1-.2;y+=.6)if(!rows||y<g0-.1||y>g1+.1)f.box(u,v,y-.02,y+.02,-.12,-.08,'frame');
 };
 /** Old steel shop glazing: lights a metre wide in two rows, opal or clear, behind thin dark bars. */
 const shop=(f:Front,h:Hole,clear:(i:number,upper:boolean)=>boolean,mid:number,pitch=1.03)=>{
  const u=h.t-h.w/2,n=Math.max(1,Math.round(h.w/pitch)),w=h.w/n;
  for(const [lo,hi,up] of [[h.y0,mid,false],[mid,h.y1,true]] as [number,number,boolean][])for(let i=0;i<n;){let j=i+1;while(j<n&&clear(j,up)===clear(i,up))j++;f.patch(u+i*w,u+j*w,lo,hi,-.2,clear(i,up)?'glass':'canopyGlass');i=j;}
  for(let i=0;i<=n;i++){const t=Math.min(u+h.w-.035,Math.max(u+.035,u+i*w));f.box(t-.035,t+.035,h.y0,h.y1,-.2,-.12,'greyBrick');}
  for(const y of [h.y0+.04,mid,h.y1-.04])f.box(u,u+h.w,y-.04,y+.04,-.2,-.13,'greyBrick');
 };
 /** A sloping bar in the plane of the wall from (t, y) to (t, y), between depths o0 and o1, `h` high. */
 const slope=(f:Front,p:P2,q:P2,o0:number,o1:number,h:number,c:Colour)=>f.prism([[p[0],p[1]-h],[q[0],q[1]-h],q,p],o0,o1,c);
 const board=(f:Front,t0:number,t1:number,y0:number,y1:number,c:Colour,o=.16)=>f.box(t0,t1,y0,y1,0,o,c);
 b.mark?.('roofs');

 // ---- waterfront (Monk, café, workshops): BAG edge 19, t from its west end ----
 {
  const f=edge(19),P=(k:number)=>3.9+5.06*k,upper=Array.from({length:15},(_,k)=>hole(P(k)+.22,P(k+1)-.22,5.05,7.75)),end=[hole(.3,3.65,6.7,7.75),hole(80.05,f.len-1,5.05,7.75)];
  const doorA=hole(.35,3.65,0,4.55),shutter=hole(4.9,7,.8,2.3),monk=hole(10.7,12.7,0,2.45),plain=[hole(17.55,18.45,0,2.15),hole(33.3,34.3,0,2.1),hole(50.1,51.05,0,2.15)];
  const dark=[hole(19,20.3,0,2.45),hole(68.75,69.75,0,2.45)],big=hole(35.2,39.6,0,4.4),glazed=[hole(20.45,24.1,0,2.45),hole(55,59.2,0,2.4),hole(60,64,0,2.4),hole(65.1,68.7,0,2.4)],last=hole(74.7,78.2,0,4.4);
  const wins:[Hole,number][]=[[hole(24.95,29.3,.95,2.55),4],[hole(31.4,32.65,1.15,2.55),1],[hole(39.95,44.7,.8,2.45),3],[hole(51.8,52.95,1.1,2.35),1],[hole(81.7,82.9,1.15,2.35),1]],shut=hole(44.95,49.75,.75,2.6);
  clad(f,[[0,f.len,8.15]],[...upper,...end,doorA,shutter,monk,...plain,...dark,big,...glazed,last,...wins.map(w=>w[0]),shut],'greyBrick');
  for(const h of upper)win(f,h,4,[6.65]);win(f,end[0],3);win(f,end[1],6,[6.65]);
  sectional(f,doorA,1.6,3.2,4,2);sectional(f,big,1.8,3.35,4,3);sectional(f,last,.8,2.5,4,3);for(const h of glazed)sectional(f,h,.72,h.y1-.05,4,3);
  for(const h of [shutter,shut]){f.blind(h,'white',.1);for(let y=h.y0+.25;y<h.y1-.1;y+=.25)f.box(h.t-h.w/2,h.t+h.w/2,y-.02,y+.02,-.1,-.06,'frame');}
  for(const h of [shutter,shut,wins[1][0],wins[2][0]])board(f,h.t-h.w/2-.12,h.t+h.w/2+.12,h.y1+.05,h.y1+.33,'frame',.2);
  win(f,monk,2);for(const h of plain)door(f,h);for(const h of dark)f.blind(h,'dark',.2);for(const [h,n] of wins)win(f,h,n);
  board(f,9.5,12.4,2.7,3.35,'gold');strokeLetters(f,'MONK',10.95,3.02,.19,.42,'dark',2,.1);board(f,11.4,12.1,3.95,4.5,'green',.12);
  board(f,70.7,74.4,2.95,3.55,'gold');for(const t of [24.3,44.8,64.9])f.box(t-.09,t+.09,0,8,0,.16,'greyBrick');
  f.box(49.88,50.0,0,3.1,0,.14,'frame');eave(f,-.1,f.len+.1,8.15);
 }
 // ---- the terrace side: FC Hyena's low front, the glazed hall wall standing back over it ----
 {
  const f=edge(17),L=f.len,blue=hole(6.1,8.55,0,2.65),band=[hole(.3,5.95,1,2.25),hole(8.75,13.7,1,2.25),hole(13.85,18.8,1,2.25)];
  clad(f,[[0,L,4.45]],[blue,...band],'greyBrick');win(f,band[0],5);win(f,band[1],5);win(f,band[2],5);
  f.blind(blue,'blue',.15);for(const s of [-1,1])f.slab(rect(blue.t+s*.6-.42,blue.t+s*.6+.42,.95,2.1),-.15,-.09,'frame',[rect(blue.t+s*.6-.34,blue.t+s*.6+.34,1.03,2.02)]);
  board(f,6.4,8.3,2.82,3.35,'ochre');strokeLetters(f,'FC HYENA',7.35,3.08,.19,.32,'dark',1.6,.1);eave(f,-.1,L,4.45,.3);
  const a=data.surveyWalls[15].rings[0].map(registered),W=a.reduce((m,p)=>p[0]<m[0]?p:m),E=a.reduce((m,p)=>p[0]>m[0]?p:m),g=new Front(b,[W[0],W[1]],[E[0],E[1]]),l=g.len;
  const bays=[0,1,2,3].map(k=>hole(k*l/4+.2,(k+1)*l/4-.2,4.85,7.6));clad(g,[[0,l,8.2]],bays,'greyBrick',4.4);bays.forEach((h,k)=>win(g,h,4,[6.25],'glass'));
  g.box(l*.78,l*.78+1,4.85,7,-.14,-.02,'white');eave(g,-.1,l,8.2);const p=g.at(l*.72,.35);add(new T.CylinderGeometry(.11,.11,5,8),'stone',p[0],7,p[1]);
  // the return between the terrace and the waterfront
  const r=new Front(b,[E[0],E[1]],O[19]),h=hole(r.len-4.4,r.len-.4,6.7,7.75);clad(r,[[0,r.len,8.15]],[h],'greyBrick');win(r,h,4);eave(r,0,r.len+.1,8.15);
  const s=edge(15),q=edge(16);clad(s,[[0,s.len,8.2]],[],'greyBrick');clad(q,[[0,.8,8.2],[.8,q.len,4.5]],[],'greyBrick');eave(s,0,s.len,8.2);eave(q,0,.8,8.2);eave(q,.8,q.len,4.5,.3);
 }
 // ---- south-west end: low quay block, the black end wall of the high hall, the end of the waterfront block ----
 {
  const f=edge(14),L=f.len,rib=hole(.45,5.95,3.45,4.25),low=hole(.4,3.7,1,1.95),dk=hole(4.2,5.4,0,2.3),roll=hole(12.05,20.1,0,4.95);
  clad(f,[[0,6.2,5.2],[6.2,24.4,14.7],[24.4,28.6,6.7],[28.6,34,6.3],[34,L,8.2]],[rib,low,dk,roll],'greyBrick');win(f,rib,4);win(f,low,3);f.blind(dk,'dark',.2);
  f.blind(roll,'stone',.15);for(let y=.4;y<4.8;y+=.4)f.box(12.05,20.1,y-.025,y+.025,-.15,-.11,'frame');
  board(f,41.9,44,4.6,7.1,'pink',.1);strokeLetters(f,'FC HYENA',42.95,6.6,.13,.4,'gold',1.8,.1);
  eave(f,0,6.1,5.2,.25);eave(f,24.5,28.6,6.7,.3);eave(f,28.6,33.9,6.3,.3);eave(f,34,L,8.2);bar(f,6.1,24.5,14.45,14.82,-.1,.16,'greyBrick');
 }
 // ---- quay block (BAG edges 12 and 13) ----
 {
  const f=edge(12),L=f.len,up=ribbon(.4,L-.4,5.28,6.45),lo=[...ribbon(.4,17.6,1.1,2.2),...ribbon(30.3,L-.4,1.1,2.2)],d=[18.9,21.5,24.2,26.8].map(t=>hole(t,t+.95,0,2.2));
  clad(f,[[0,L,7.9]],[...up,...lo,...d],'copper');for(const h of [...up,...lo])win(f,h,Math.round(h.w/1.55));d.forEach((h,i)=>i<2?win(f,h,1):door(f,h));
  f.box(0,L,3.8,3.95,0,.12,'copper');bar(f,-.15,L+.15,7.6,8.02,-.1,.3,'copper');
  const g=edge(13);clad(g,[[0,g.len,7.9]],[hole(.4,g.len-.5,5.45,6.45)],'copper');win(g,hole(.4,g.len-.5,5.45,6.45),4);bar(g,-.1,g.len+.1,7.6,8.02,-.1,.25,'copper');
 }
 // ---- north-west yard: the PLAAT wall and the end of the quay block (edge 11), the workshop wing (edges 9 and 10) ----
 {
  const f=edge(11),L=f.len,gate=hole(2.4,7.6,0,4.4),up=hole(20,L-.3,5.2,6.45),roll=hole(20.4,24.9,0,3.1),w=hole(25.1,L-.15,2.1,3.05);
  clad(f,[[0,19.4,6.8]],[gate],'greyBrick');clad(f,[[19.4,L,7.9]],[up,roll,w],'copper');f.patch(0,19.4,5.1,6.92,-.1,'greyBrick');
  f.slab(rect(2.4,7.6,0,4.4),-.2,-.12,'dark');for(const t of [1.95,8.05])for(let y=0;y<4.4;y+=.55){f.box(t-.4,t+.4,y,y+.275,0,.1,'ochre');}
  board(f,1.9,8.1,4.6,5.75,'dark',.12);strokeLetters(f,'PLAAT',5.1,5.17,.152,.8,'gold',3.8,.11);board(f,2.15,2.85,4.8,5.5,'pink',.17);
  win(f,up,4);sectional(f,roll,1.4,1.75,4,1);win(f,w,1);eave(f,0,19.3,6.8,.2);bar(f,19.3,L+.2,7.6,8.02,-.1,.3,'copper');
 }
 {
  const f=edge(10),L=f.len,up=[hole(.3,4.5,3.35,6.25),hole(4.9,9.7,3.35,6.25),hole(10.1,14.7,3.35,6.25)],w=hole(7.3,8.2,1.3,2.5),d=hole(10.3,12.5,0,2.4),e=hole(13,13.85,0,2.2),bays=[[15.1,19.8],[20.1,24.7],[25.2,29.7],[30.2,34.7]].map(([u,v])=>hole(u,v,0,4.65));
  clad(f,[[0,14.9,3.3]],[w,d,e],'bronze',0,false,0);clad(f,[[0,14.9,7.1]],up,'greyBrick',3.3);clad(f,[[14.9,L,7.1]],bays,'greyBrick');
  for(const h of up)win(f,h,4,[4.85]);win(f,w,1);door(f,d);f.box(d.t-.03,d.t+.03,0,2.4,-.12,-.07,'frame');door(f,e);
  for(const h of bays)f.glaze(h,{lights:4,transoms:[1.2,1.8,2.4,3,3.6,4.2],frame:'frame',depth:.2,bar:.07}),f.box(h.t-h.w/2,h.t+h.w/2,0,.6,-.2,-.08,'frame');
  for(const t of [4.7,9.9,14.9,19.95,24.95,29.95,35])f.box(t-.14,t+.14,0,t<12?6.3:4.75,0,.12,'frame');eave(f,-.1,L,7.1);
  const g=edge(9),l=g.len,b3=[0,1,2].map(k=>hole(k*l/3+.2,(k+1)*l/3-.2,3.35,6.25)),r=hole(l-3.6,l-2.4,0,2.3),v=hole(l-1.9,l-.9,1.2,2.4),y=hole(1.2,4.6,0,2.6);
  clad(g,[[0,l,3.3]],[r,v,y],'bronze',0,false,0);clad(g,[[0,l,7.1]],b3,'greyBrick',3.3);for(const h of b3)win(g,h,3,[4.85]);door(g,r,'pink');win(g,v,1);g.blind(y,'ochre',.15);eave(g,0,l+.1,7.1);
 }
 // ---- low shed and the inner court: no photographs, plain walls at the surveyed heights ----
 for(const [i,steps] of [[5,[[0,1.5,7.1]]],[6,[[0,11.3,3.35]]],[7,[[0,3.3,3.35]]],[8,[[0,.1,7.1]]],[3,[[0,8.7,6.7],[8.7,34.2,7.1],[34.2,43.1,5.7]]]] as [number,[number,number,number][]][]){
  const f=edge(i);steps[steps.length-1][1]=f.len;clad(f,steps,[],'greyBrick');for(const [u,v,y] of steps)eave(f,u,v,y,.2);
 }
 // ---- the yard wall on the square (edge 4): the hall with the Skatecafe's glass front, then the brown brick offices ----
 {
  const f=edge(4),L=f.len,S=21.8,bay=2.86,B=(k:number)=>48.25-bay*k;
  // the hall end: black sheet, the opening behind the glass front not cut (nobody can see it)
  clad(f,[[0,S,5.7]],[],'greyBrick');eave(f,-.1,S,5.7,.2);
  // offices: nine bays of three lights over the same below; k 3 holds the outside door at the stair head, k 0 the glazed ground-floor door.
  // Read for k 0 to 5; k 6 to 8 stand behind trees and repeat the bay.
  const n=9,up=Array.from({length:n},(_,k)=>k).filter(k=>k!==3).map(k=>hole(B(k+1)+.12,B(k)-.12,4.62,5.75)),lo=Array.from({length:n-1},(_,k)=>hole(B(k+2)+.12,B(k+1)-.12,1.58,2.65));
  const small=hole(38.98,39.6,4.62,5.75),out=hole(37.75,38.85,3.45,5.75),entry=hole(45.6,48.2,0,2.65);
  clad(f,[[S,L,7.05]],[...up,...lo,small,out,entry],'bronze',0,false);
  for(const h of [...up,...lo])f.glaze(h,{lights:3,frame:'frame',depth:.16,bar:.09});f.glaze(small,{lights:1,frame:'frame',depth:.16,bar:.09});
  f.blind(out,'copper',.14);f.glaze(entry,{lights:3,transoms:[2.05],frame:'copper',depth:.2,bar:.1});
  // pale posts between the bays make each row one ribbon
  for(let k=1;k<n;k++){if(k!==3&&k!==4)f.box(B(k)-.12,B(k)+.12,4.62,5.75,0,.04,'stone');if(k>1)f.box(B(k)-.12,B(k)+.12,1.58,2.65,0,.04,'stone');}
  // sills in one line under each row
  for(const [t0,t1,y] of [[B(n)+.05,B(4)-.05,4.62],[38.95,B(0)-.05,4.62],[B(n)+.05,B(1)-.05,1.58]])f.box(t0,t1,y-.07,y,0,.07,'stone');
  for(let t=B(0)-.6;t>S+.6;t-=1.43)f.box(t-.07,t+.07,6.2,6.32,0,.16,'stone');
  // banner beside the door: yellow over black (its words cannot be read from 125 m)
  f.box(48.6,50.2,3.7,6.7,0,.07,'greyBrick');f.slab(rect(48.68,50.12,4.7,6.62),.07,.09,'ochre');
  // steel stair up to the outside door, yellow handrail
  f.box(37.4,39.6,3.25,3.45,0,1.2,'greyBrick');const foot=43.05;
  for(const o of [.12,1.08])slope(f,[39.6,3.45],[foot,.22],o-.04,o+.04,.22,'greyBrick');
  for(let k=1;k<18;k++){const y=3.45-k*.19,t=39.6+(foot-39.6)*k/18;f.box(t-.02,t+.2,y-.04,y,.14,1.06,'greyBrick');}
  slope(f,[39.6,4.45],[foot,1],1.05,1.11,.08,'ochre');f.box(37.4,39.6,4.39,4.45,1.05,1.11,'ochre');
  for(const [t,y] of [[37.45,3.45],[39.55,3.45],[41.3,1.75],[43,0]])f.box(t-.03,t+.03,y,y+.97,1.05,1.11,'greyBrick');
  f.box(37.45,37.55,0,3.25,1.05,1.15,'greyBrick');
  // the Skatecafe's front: a glass lean-to 2.3 m deep, its timber frame clad with horizontal slats. Outline and slope from the
  // height scan (5.15 m at the wall, 4 m at the front); the division in six lights is a guess.
  const [a0,a1,d,h0,h1]=[6.7,19.9,2.3,5.15,4],P=f.at(a0,d),Q=f.at(a1,d),g=new Front(b,P,Q),W=g.len,m=W/6,panes=Array.from({length:6},(_,k)=>hole(k*m+.14,(k+1)*m-.14,k===2?0:.35,3.35));
  g.wall(rect(0,W,0,h1),panes,'sandstone',0,.16);panes.forEach((h,k)=>g.glaze(h,{lights:2,transoms:k===2?[2.3]:[],frame:'sandstone',depth:.14,bar:.1}));
  for(let y=3.5;y<h1-.05;y+=.16)g.box(-.03,W+.03,y,y+.09,0,.05,'sandstone');
  for(const [t,side] of [[a0,-1],[a1,1]]){const p:Point[]=[[t,0,0],[t,0,d],[t,h1,d],[t,h0,0]];f.tris(side>0?[p[1],p[0],p[3],p[1],p[3],p[2]]:[p[0],p[1],p[2],p[0],p[2],p[3]],'sandstone');}
  f.quad([a0-.1,h1+.1,d+.15],[a1+.1,h1+.1,d+.15],[a1+.1,h0+.18,0],[a0-.1,h0+.18,0],'concrete');f.box(a0-.1,a1+.1,h1-.08,h1+.1,d-.02,d+.15,'greyBrick');
 }
 // ---- garden side (edges 0 to 2) and east front (edge 23): brick base, opal shop glazing, black fascia ----
 {
  const f=new Front(b,O[0],O[3]),L=f.len;f.wall(rect(0,L,0,1.95),[],'brick');const n=20,w=L/n,hs=Array.from({length:n},(_,k)=>hole(k*w+.1,(k+1)*w-.1,2,5.6));
  clad(f,[[0,L,6.7]],hs,'greyBrick',1.95,false);ribs(f,0,L,5.66,()=>6.5,[],'greyBrick');
  hs.forEach((h,k)=>shop(f,h,(i,up)=>k<3||(k>=6&&k<10)||(k===16&&up),4));eave(f,-.1,L+.1,6.7,.2);f.quad([0,6.575,0],[L,6.575,0],[L,6.575,-.6],[0,6.575,-.6],'concrete');
 }
 {
  const f=edge(23),L=f.len,red=hole(4.05,6,0,2.5),white=hole(7.55,13.5,0,5.65),pd=hole(16.1,17.1,0,1.9),pe=hole(23.6,24.6,0,1.9),A=hole(.2,3.9,2,5.65),A2=hole(4.05,6,2.75,5.65),A3=hole(6.15,7.3,2,5.65),B=hole(13.75,27.6,2,5.65),glz=[hole(27.85,34.2,0,5.65),hole(34.75,41.1,0,5.65)];
  f.wall(rect(0,3.95,0,1.95),[],'brick');f.wall(rect(6.1,7.35,0,1.95),[],'brick');f.wall(rect(13.6,27.7,0,1.95),[pd,pe],'brick');
  const bl=(t0:number,t1:number,y0:number,y1:number,h:Hole[])=>f.wall(rect(t0,t1,y0,y1),h,'greyBrick',0,.2);
  bl(0,3.95,1.95,5.7,[A]);bl(3.95,6.1,0,5.7,[red,A2]);bl(6.1,7.35,1.95,5.7,[A3]);bl(7.35,13.6,0,5.7,[white]);bl(13.6,27.7,1.95,5.7,[B]);bl(27.7,L,0,5.7,glz);clad(f,[[0,L,7.1]],[],'greyBrick',5.7);
  shop(f,A,(_,up)=>up,3.9);shop(f,A2,(_,up)=>up,3.9);shop(f,A3,(_,up)=>up,3.9);shop(f,B,(i,up)=>up&&(i===9||i===10),3.9);
  f.glaze(red,{lights:2,frame:'pink',depth:.2,bar:.16});board(f,3.75,6.3,2.55,2.72,'white',.45);sectional(f,white,0,0,1,0);door(f,pd,'canopyGlass');door(f,pe,'canopyGlass');
  board(f,13.8,20,4.4,5.6,'ochre',.1);strokeLetters(f,'STORMER',16.9,5,.13,.75,'dark',4.4,.12);
  for(const h of glz)f.glaze(h,{lights:5,transoms:[.7,1.4,2.1,2.8,3.5,4.2,4.9],frame:'frame',depth:.2,bar:.07});f.box(34.35,34.6,0,5.7,0,.12,'frame');f.box(41.2,41.45,0,5.7,0,.12,'frame');eave(f,-.1,L,7.1,.25);
 }
 // ---- east end of the waterfront block (edges 20 to 22) ----
 {
  const f=edge(20),w=[hole(.55,2.15,4.8,5.8),hole(5.85,7.45,4.8,5.8)];clad(f,[[0,f.len,8.15]],w,'greyBrick');for(const h of w)win(f,h,2);
  const p=f.at(4.15,.3);add(new T.CylinderGeometry(.17,.17,6.9,8),'stone',p[0],6.35,p[1]);f.box(4,4.4,2.75,3.05,0,.45,'stone');f.box(4.55,5.2,2.4,3.05,0,.3,'stone');f.box(7.9,8.5,2.45,3.05,0,.3,'stone');eave(f,-.1,f.len,8.15,.25);
  const g=edge(21),u=hole(3.9,5.8,5.1,6.2),v=hole(4,5.9,1.3,2.35),d=hole(.6,1.5,0,2.3);clad(g,[[0,9.7,8.1],[9.7,g.len,6.3]],[u,v,d],'greyBrick');win(g,u,1);win(g,v,1);door(g,d);eave(g,0,9.7,8.1,.25);eave(g,9.7,g.len,6.3,.2);
  const s=edge(22);clad(s,[[0,s.len,7.2]],[],'greyBrick',0,false);eave(s,0,s.len,7.2,.2);
 }
 // ---- the high hall: dark red long sides ----
 {
  const ring=data.surveyWalls[17].rings[0].map(registered),W=ring.reduce((m,p)=>p[0]<m[0]?p:m),E=ring.reduce((m,p)=>p[0]>m[0]?p:m),f=new Front(b,[W[0],W[1]],[E[0],E[1]]),t=(p:number[])=>(p[0]-W[0])*(E[0]-W[0])/f.len+(p[1]-W[1])*(E[1]-W[1])/f.len;
  const g=hole(2.5,11.5,9.2,12.6);f.wall(ring.map(p=>[t(p),p[2]] as P2),[g],'red',0,.2);shop(f,g,()=>false,10.9,1.5);ribs(f,0,f.len,8.75,()=>14.7,[g],'red',1);bar(f,-.15,f.len,14.5,14.85,-.1,.16,'stone');
  const n=new Front(b,[42.1,-4.9],[-47,41.2]);
  bar(n,0,n.len,14.5,14.85,-.1,.16,'stone');ribs(n,0,n.len,7.4,()=>14.7,[],'red',1);
 }
 b.mark?.('fronts');
}
