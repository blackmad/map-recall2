import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './cafe-kobalt-footprints.json';

/**
 * Café Kobalt, Singel 2 (BAG 0363100012178170, rijksmonument 5249), rebuilt 2026-12-18 from two Gemeente
 * Amsterdam panoramas of 2025-06-16 (CC BY 4.0): the Singel front (recording_2025-06-16_03-46-32_01223, rectified
 * at 50 px/m) and the Droogbak flank (recording_2025-06-16_04-42-37_00058). Feedback 41eeff40.
 *
 * Every window, hatch and door is a real hole in a 0.35 m wall with its frame and glass set back in the reveal, so
 * the fronts read with depth instead of painted-on cells. Measurements below are photo metres: x from the viewer's
 * left of the rectified crop (Singel: the party wall at ring[2]; Droogbak: the Singel corner at ring[6]), height
 * above the pavement.
 */
type C=Parameters<BuildingTools['add']>[1];
type Opening={x0:number;x1:number;y0:number;y1:number;cols?:number;rows?:number;kind?:'sash'|'hatch'|'door'|'dark'|'arch'|'french'};

const WALL=.35;          // wall thickness, every opening's reveal
const FRAME_Z=-.11;      // window frames sit 11 cm back from the face
const GLASS_Z=-.21;      // glass behind the frames (a clear gap to the frames: no coplanar pairs)
const PHOTO_SINGEL_W=11.05, PHOTO_DROOGBAK_W=12.32;

export function buildCafeKobalt(_w:number,_d:number,b:BuildingTools){
 const ring=source.localRing.map(p=>new T.Vector2(p[0],p[1]));
 const a=ring[2],c=ring[6],u=c.clone().sub(a).normalize(),n=new T.Vector2(-u.y,u.x),mid=a.clone().lerp(c,.5),w=a.distanceTo(c);
 const chain=ring.slice(2,7),project=(p:T.Vector2)=>p.clone().sub(mid).dot(u);
 /** Singel-front local (x along the front from its middle, z outward) to footprint metres, following the bent chain. */
 const point=(x:number,z:number)=>{let found:T.Vector2|undefined,exposed=-Infinity;for(let i=0;i<chain.length-1;i++){const p=chain[i],q=chain[i+1],lo=project(p),hi=project(q);if(x<Math.min(lo,hi)-1e-7||x>Math.max(lo,hi)+1e-7)continue;const r=p.clone().lerp(q,(x-lo)/(hi-lo)),out=r.dot(n);if(out>exposed){found=r;exposed=out;}}return(found??(x<0?a:c).clone()).addScaledVector(n,z);};
 const local=(p:T.Vector2)=>[p.clone().sub(mid).dot(u),p.clone().sub(mid).dot(n)];
 const sideStart=ring[6],sideEnd=ring[0],su=sideEnd.clone().sub(sideStart).normalize(),sn=new T.Vector2(-su.y,su.x),sideLength=sideStart.distanceTo(sideEnd);
 const sidePoint=(t:number,z:number)=>sideStart.clone().addScaledVector(su,t).addScaledVector(sn,z);
 const centroid=ring.reduce((s,p)=>s.add(p),new T.Vector2()).multiplyScalar(1/ring.length);

 /** Place geometry authored in a face's local frame (x along, y up, z out) on the Singel front or the Droogbak flank. */
 function place(g:T.BufferGeometry,col:C,face:'singel'|'droogbak',x=0,y=0,z=0,role?:string){
  g.computeBoundingBox();
  if(col==='glass'){g.userData.facadeFacing=(face==='singel'?n:sn).toArray();}
  if(role)g.userData.role=role;
  const p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){const q=face==='singel'?point(x+p.getX(i),z+p.getZ(i)):sidePoint(x+p.getX(i),z+p.getZ(i));p.setXYZ(i,q.x,y+p.getY(i),q.y);}
  g.computeVertexNormals();b.add(g,col);
 }
 const box=(face:'singel'|'droogbak',x:number,y:number,z:number,ww:number,h:number,d:number,col:C,role?:string)=>place(new T.BoxGeometry(ww,h,d),col,face,x,y+h/2,z,role);
 const S=(xm:number)=>xm*w/PHOTO_SINGEL_W-w/2;            // Singel photo metres to local x
 const D=(xm:number)=>xm*sideLength/PHOTO_DROOGBAK_W;      // Droogbak photo metres to t along the flank

 // --- Party walls (rear and southwest) stay plain; the two street fronts are holed walls below.
 for(const [i,j,h] of [[0,1,9.75],[1,2,9.75]] as const){
  const p=ring[i],q=ring[j],g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([p.x,0,p.y,q.x,0,q.y,q.x,h,q.y,p.x,h,p.y],3));
  const out=p.clone().lerp(q,.5).sub(centroid),e=q.clone().sub(p),facingOut=(-e.y*out.x+e.x*out.y)>0;
  g.setIndex(facingOut?[0,2,1,0,3,2]:[0,1,2,0,2,3]);g.computeVertexNormals();g.userData.role='party-wall';b.add(g,'brick');
 }

 // --- Roof (3DBAG AHN 2023 planes, unchanged from the surveyed model) and the gable that must clear it.
 const support=(id:number)=>source.surveyRoofSupport.find(p=>p.index===id)!.native;
 const ridgeRear=new T.Vector2(support(29)[0],support(29)[2]),ridgeFront=new T.Vector2(support(33)[0],support(33)[2]),axis=ridgeFront.clone().sub(ridgeRear);
 function intersect(p:T.Vector2,q:T.Vector2){const e=q.clone().sub(p),t=p.clone().sub(ridgeRear).cross(e)/axis.cross(e);return ridgeRear.clone().addScaledVector(axis,t);}
 let frontRidge:T.Vector2|undefined,frontSegment=0;for(let i=2;i<6;i++){const q=intersect(ring[i],ring[i+1]),e=ring[i+1].clone().sub(ring[i]),t=q.clone().sub(ring[i]).dot(e)/e.lengthSq();if(t>=0&&t<=1){frontRidge=q;frontSegment=i;break;}}
 if(!frontRidge)throw Error('Survey ridge does not reach Singel perimeter');const rearRidge=intersect(ring[0],ring[1]);
 function plane(ids:number[]){const [p,q,r]=ids.map(support),dx=q[0]-p[0],dz=q[2]-p[2],ex=r[0]-p[0],ez=r[2]-p[2],det=dx*ez-ex*dz,A=((q[1]-p[1])*ez-(r[1]-p[1])*dz)/det,B=(dx*(r[1]-p[1])-ex*(q[1]-p[1]))/det;return(v:T.Vector2)=>p[1]+A*(v.x-p[0])+B*(v.y-p[2]);}
 const heights=[plane([29,33,27]),plane([29,33,31])];
 const roofAt=(v:T.Vector2)=>Math.min(heights[0](v),heights[1](v));
 const roofPolygons=[[frontRidge,...ring.slice(2,frontSegment+1).reverse(),ring[1],rearRidge],[frontRidge,...ring.slice(frontSegment+1),ring[0],rearRidge]];
 for(let side=0;side<2;side++){
  const boundary=roofPolygons[side],centre=boundary.reduce((s,p)=>s.add(p),new T.Vector2()).multiplyScalar(1/boundary.length),vertices=[centre,...boundary],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(p=>[p.x,heights[side](p),p.y]),3));const ix:number[]=[];
  for(let i=0;i<boundary.length;i++){const j=1+i,k=1+(i+1)%boundary.length,cross=boundary[i].clone().sub(centre).cross(boundary[(i+1)%boundary.length].clone().sub(centre));ix.push(...(cross<0?[0,j,k]:[0,k,j]));}g.setIndex(ix);g.computeVertexNormals();g.userData.role='roof';g.userData.side=side;b.add(g,'bronze');
  // Skirts from the wall top to the roof plane, except on the Singel chain where the gable stands.
  for(let i=0;i<boundary.length;i++){const p=boundary[i],q=boundary[(i+1)%boundary.length];if((p===frontRidge&&q===rearRidge)||(p===rearRidge&&q===frontRidge))continue;
   const onSingel=[p,q].every(v=>v===frontRidge||chain.includes(v));if(onSingel)continue;
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([p.x,9.75,p.y,q.x,9.75,q.y,q.x,heights[side](q),q.y,p.x,9.75,p.y,q.x,heights[side](q),q.y,p.x,heights[side](p),p.y],3));if(side===0)g.setIndex([2,1,0,5,4,3]);g.computeVertexNormals();const white=side===1&&[[6,7],[7,8],[8,9],[9,0]].some(([a,c])=>p===ring[a]&&q===ring[c]);g.userData.role='roof-wall-skirt';b.add(g,white?'white':'brick');}
 }

 // --- Singel front: the stepped gable outline, measured on the photo (shoulders 10.9 m, seven steps, a central shaft
 // carrying the arched top window to 18.0 m). Each tread is raised where needed to stay 0.25 m above the roof behind.
 const half=w/2,shaft=1.62,steps=7,tread=(half-shaft)/steps,rise=.84,shoulder=10.9;
 const treadHeight=(k:number,s:-1|1)=>{const inner=s*(half-(k+1)*tread);return Math.max(shoulder+k*rise,roofAt(point(inner,-WALL))+.25,roofAt(point(inner,0))+.25);};
 const outline:[number,number][]=[[-half,4.85],[half,4.85]];
 for(let k=0;k<steps;k++){const h=treadHeight(k,1);outline.push([half-k*tread,h],[half-(k+1)*tread,h]);}
 const shaftTop=18.0;outline.push([shaft,shaftTop],[-shaft,shaftTop]);
 for(let k=steps-1;k>=0;k--){const h=treadHeight(k,-1);outline.push([-half+(k+1)*tread,h],[-half+k*tread,h]);}
 // drop consecutive duplicates (a tread may equal the previous corner)
 const gable=new T.Shape(outline.filter((p,i)=>i===0||p[0]!==outline[i-1][0]||p[1]!==outline[i-1][1]).map(([x,y])=>new T.Vector2(x,y)));

 // Openings on the brick front (photo metres). Storeys at 5.3, 8.4, 10.9 and 13.45 m; the loading bay in the middle.
 const singelWindows:Opening[]=[
  {x0:.2,x1:1.3,y0:5.3,y1:7.3,cols:2,rows:4},{x0:1.85,x1:3.35,y0:5.3,y1:7.3,cols:3,rows:4},{x0:7.5,x1:8.9,y0:5.3,y1:7.3,cols:3,rows:4},{x0:9.45,x1:10.5,y0:5.3,y1:7.3,cols:2,rows:4},
  {x0:.15,x1:1.2,y0:8.4,y1:9.8,cols:2,rows:3},{x0:1.85,x1:3.35,y0:8.4,y1:9.8,cols:2,rows:3},{x0:7.5,x1:8.95,y0:8.4,y1:9.8,cols:2,rows:3},{x0:9.55,x1:10.6,y0:8.4,y1:9.8,cols:2,rows:3},
  {x0:1.8,x1:3.3,y0:10.9,y1:12.35,cols:2,rows:3},{x0:7.6,x1:9.05,y0:10.9,y1:12.35,cols:2,rows:3},
  {x0:3.15,x1:3.95,y0:13.45,y1:14.95,cols:2,rows:3},{x0:6.9,x1:7.65,y0:13.45,y1:14.95,cols:2,rows:3},
 ];
 const bay:Opening[]=[
  {x0:4.72,x1:6.08,y0:5.0,y1:6.85,kind:'hatch'},{x0:4.72,x1:6.08,y0:7.95,y1:9.9,kind:'hatch'},
  {x0:4.68,x1:6.12,y0:10.85,y1:12.25,kind:'french'},{x0:4.68,x1:6.12,y0:12.85,y1:14.95,kind:'french'},{x0:4.75,x1:6.05,y0:15.4,y1:17.0,kind:'arch'},
 ];
 const holePath=(o:Opening,X:(v:number)=>number)=>{const x0=X(o.x0),x1=X(o.x1),p=new T.Path();
  if(o.kind==='arch'){const r=(x1-x0)/2,cx=(x0+x1)/2,spring=o.y1-r;p.moveTo(x0,o.y0);p.lineTo(x1,o.y0);p.lineTo(x1,spring);for(let i=1;i<12;i++){const t=Math.PI*i/12;p.lineTo(cx+r*Math.cos(t),spring+r*Math.sin(t));}p.lineTo(x0,spring);p.closePath();return p;}
  p.moveTo(x0,o.y0);p.lineTo(x1,o.y0);p.lineTo(x1,o.y1);p.lineTo(x0,o.y1);p.closePath();return p;};
 for(const o of [...singelWindows,...bay])gable.holes.push(holePath(o,S));
 const holedWall=(shape:T.Shape,col:C,face:'singel'|'droogbak',role:string)=>{const g=new T.ExtrudeGeometry(shape,{depth:WALL,bevelEnabled:false,curveSegments:12});g.translate(0,0,-WALL);place(g,col,face,0,0,0,role);};
 holedWall(gable,'brick','singel','singel-front');

 /** A sash window set back in its reveal: white frame, glazing bars, glass, a stone sill on the face. */
 function sash(face:'singel'|'droogbak',X:(v:number)=>number,o:Opening,frame:C='white'){
  const x0=X(o.x0),x1=X(o.x1),ww=x1-x0,h=o.y1-o.y0,cx=(x0+x1)/2,cols=o.cols??2,rows=o.rows??3,f=.075;
  box(face,cx,o.y0+.02,GLASS_Z,ww-.02,h-.04,.02,'glass');
  box(face,cx,o.y0,FRAME_Z,ww,f,.08,frame);box(face,cx,o.y1-f,FRAME_Z,ww,f,.08,frame);
  box(face,x0+f/2,o.y0,FRAME_Z,f,h,.08,frame);box(face,x1-f/2,o.y0,FRAME_Z,f,h,.08,frame);
  box(face,cx,o.y0+h*.5-.03,FRAME_Z+.01,ww,.06,.07,frame);                         // meeting rail
  for(let i=1;i<cols;i++)box(face,x0+i*ww/cols,o.y0,FRAME_Z-.01,.035,h,.035,frame);
  for(let j=1;j<rows*2;j++)if(j!==rows)box(face,cx,o.y0+j*h/(rows*2)-.0175,FRAME_Z-.01,ww,.035,.035,frame);
  box(face,cx,o.y0-.09,.02,ww+.12,.09,.1,'stone');                                  // sill
 }
 /** A plain frame lining the reveal of a door, hatch or void, so the recessed leaf is held by its frame. */
 function liner(face:'singel'|'droogbak',X:(v:number)=>number,o:Opening,col:C='white'){
  const x0=X(o.x0),x1=X(o.x1),ww=x1-x0,h=o.y1-o.y0,cx=(x0+x1)/2,f=.08;
  box(face,cx,o.y1-f,FRAME_Z,ww,f,.1,col);box(face,x0+f/2,o.y0,FRAME_Z,f,h,.1,col);box(face,x1-f/2,o.y0,FRAME_Z,f,h,.1,col);box(face,cx,o.y0,FRAME_Z,ww,.05,.1,col);
 }
 for(const o of singelWindows){sash('singel',S,o);
  // segmental relieving arch in the lighter brick above each window
  const x0=S(o.x0)-.18,x1=S(o.x1)+.18,cx=(x0+x1)/2,r=(x1-x0)/2,rise=.32,base=o.y1+.12,pts:T.Vector2[]=[];
  for(let i=0;i<=10;i++){const t=i/10,x=x0+t*(x1-x0),y=base+rise*(1-((x-cx)/r)**2);pts.push(new T.Vector2(x,y));}
  for(let i=10;i>=0;i--){const t=i/10,x=x0+t*(x1-x0),y=base+.22+rise*(1-((x-cx)/r)**2);pts.push(new T.Vector2(x,y));}
  const g=new T.ExtrudeGeometry(new T.Shape(pts),{depth:.1,bevelEnabled:false});place(g,'pink','singel',0,0,-.05,'relieving-arch');
 }
 // Loading bay: white surround from the shopfront to the top window, dark plank hatches, the lion stone, red shutters.
 box('singel',S(4.58),4.85,.0,.26,10.15-4.85,.1,'white');box('singel',S(6.22),4.85,.0,.26,10.15-4.85,.1,'white');
 box('singel',S(5.4),6.85,.0,1.9,.14,.1,'white');box('singel',S(5.4),7.62,.0,1.9,.33,.1,'white');box('singel',S(5.4),9.9,.0,1.9,.25,.1,'white');
 for(const o of bay.filter(o=>o.kind==='hatch')){const x0=S(o.x0),x1=S(o.x1),cx=(x0+x1)/2,ww=x1-x0,h=o.y1-o.y0;
  liner('singel',S,o);
  box('singel',cx,o.y0+.05,-.16,ww-.16,h-.13,.06,'dark','hatch');
  for(let i=1;i<6;i++)box('singel',x0+.08+i*(ww-.16)/6,o.y0+.07,-.12,.025,h-.18,.03,'green');
  box('singel',cx,o.y0+h*.62,-.125,ww*.8,.06,.03,'green');
  for(const s of [-1,1])box('singel',cx+s*ww*.22,o.y0+h*.7,-.12,.08,.08,.03,'brick');            // hatch peepholes
  for(const s of [-1,1])box('singel',cx+s*(ww/2+.13),o.y0+h-.35,.0,.07,.07,.12,'stone');          // hinge pins
 }
 box('singel',S(5.4),7.03,.0,.92,.5,.08,'white','lion-gablestone');box('singel',S(5.35),7.18,.05,.42,.16,.03,'dark','lion-gablestone');box('singel',S(5.62),7.28,.05,.14,.14,.03,'dark','lion-gablestone');box('singel',S(5.15),7.11,.05,.06,.18,.03,'dark','lion-gablestone');
 for(const o of bay.filter(o=>o.kind!=='hatch')){const x0=S(o.x0),x1=S(o.x1),cx=(x0+x1)/2,ww=x1-x0,top=o.kind==='arch'?o.y1-(x1-x0)/2:o.y1;
  // white stone surround on the face
  box('singel',x0-.1,o.y0-.12,.0,.2,o.y1-o.y0+.24,.1,'white');box('singel',x1+.1,o.y0-.12,.0,.2,o.y1-o.y0+.24,.1,'white');box('singel',cx,o.y0-.14,.0,ww+.4,.14,.1,'white');
  if(o.kind!=='arch')box('singel',cx,o.y1,.0,ww+.4,.16,.12,'white');
  box('singel',cx,o.y0,GLASS_Z-.04,ww,top-o.y0,.02,'glass');
  if(o.kind==='arch'){const r=ww/2,pts:T.Vector2[]=[];for(let i=0;i<=12;i++){const t=Math.PI*i/12;pts.push(new T.Vector2(cx+r*Math.cos(t),top+r*Math.sin(t)));}const g=new T.ShapeGeometry(new T.Shape(pts));g.translate(0,0,GLASS_Z-.04);place(g,'glass','singel');
   const band:T.Vector2[]=[];for(let i=0;i<=12;i++){const t=Math.PI*i/12;band.push(new T.Vector2(cx+(r+.2)*Math.cos(t),top+(r+.2)*Math.sin(t)));}for(let i=12;i>=0;i--){const t=Math.PI*i/12;band.push(new T.Vector2(cx+r*Math.cos(t),top+r*Math.sin(t)));}place(new T.ExtrudeGeometry(new T.Shape(band),{depth:.1,bevelEnabled:false}),'white','singel',0,0,-.05,'arch-surround');}
  box('singel',cx,o.y0,FRAME_Z,.07,top-o.y0,.07,'white');box('singel',cx,o.y0+(top-o.y0)*.62,FRAME_Z,ww,.06,.07,'white');
  if(o.kind==='french'){box('singel',cx,o.y0+.85,-.05,ww,.05,.05,'dark');box('singel',cx,o.y0+.05,-.06,ww-.1,.8,.02,'glass');for(const s of [-1,1])box('singel',cx+s*(ww/2-.03),o.y0,-.05,.04,.9,.04,'dark');}
  // open shutters lying on the brick either side, painted Kobalt red, with the diamond cut-out
  const sh=Math.min(o.y1-o.y0+.05,2.05);
  for(const [sx0,sx1] of [[3.95,4.62],[6.15,6.95]]){const sx=(S(sx0)+S(sx1))/2,sw=S(sx1)-S(sx0);box('singel',sx,o.y0-.05,.1,sw,sh,.1,'red','shutter');
   for(let j=1;j<6;j++)box('singel',sx,o.y0-.05+j*sh/6,.155,sw,.018,.03,'brick');box('singel',sx,o.y0+sh*.65,.155,.09,.09,.03,'dark');}
 }
 box('singel',0,shaftTop,.02,shaft*2+.2,.2,WALL+.15,'stone','gable-cap');box('singel',0,shaftTop+.2,-.1,.3,.35,.3,'stone','finial');
 // stone caps on the gable steps
 for(const s of [-1,1] as const)for(let k=0;k<steps;k++){const h=treadHeight(k,s),x=s*(half-(k+.5)*tread);box('singel',x,h,-.15,tread+.08,.09,WALL+.12,'stone','step-cap');}
 // decorative dark brick courses at the storey lines and the iron wall anchors
 for(const y of [8.2,10.95]){box('singel',(S(0)+S(4.45))/2,y,.0,S(4.45)-S(0),.11,.1,'greyBrick');box('singel',(S(6.35)+S(PHOTO_SINGEL_W))/2,y,.0,S(PHOTO_SINGEL_W)-S(6.35),.11,.1,'greyBrick');}
 for(const [x,y] of [[1.45,7.55],[3.6,7.55],[7.1,7.55],[9.2,7.55],[10.8,7.55],[1.45,10.1],[3.6,10.1],[7.1,10.1],[9.2,10.1],[10.8,10.1],[2.5,12.6],[8.4,12.6],[3.3,15.1],[7.5,15.1]])box('singel',S(x),y,.0,.06,.62,.12,'dark','wall-anchor');

 // --- The white café front (pui) on the Singel, 0 to 4.85 m: a transom band of small-paned windows, the café floor
 // below the awnings, the basement hatch, the raised entrance in the middle.
 const pui=new T.Shape([new T.Vector2(-half,0),new T.Vector2(half,0),new T.Vector2(half,4.85),new T.Vector2(-half,4.85)]);
 const transoms:Opening[]=[];
 for(const [x0,x1] of [[.22,.68],[.85,1.32],[1.5,1.96],[2.32,2.76],[2.93,3.37],[3.72,4.1],[4.14,4.5],[5.15,5.52],[5.58,5.98],[6.55,6.98],[7.12,7.56],[7.95,8.38],[8.48,8.9],[9.0,9.42],[9.52,9.94],[10.05,10.5]])transoms.push({x0,x1,y0:3.12,y1:4.28,cols:2,rows:2});
 const ground:Opening[]=[
  {x0:.2,x1:1.05,y0:1.45,y1:2.2,cols:2,rows:1},{x0:1.25,x1:2.0,y0:1.45,y1:2.2,cols:2,rows:1},
  {x0:2.3,x1:3.35,y0:.38,y1:2.95,kind:'door'},{x0:3.8,x1:4.3,y0:1.0,y1:2.95,cols:1,rows:2},
  {x0:4.52,x1:5.18,y0:.7,y1:3.0,kind:'dark'},{x0:5.6,x1:6.15,y0:1.42,y1:2.2,cols:2,rows:1},
  {x0:6.5,x1:7.6,y0:.42,y1:2.95,kind:'door'},
  {x0:7.9,x1:8.7,y0:1.45,y1:2.22,cols:2,rows:1},{x0:8.78,x1:9.5,y0:1.45,y1:2.22,cols:2,rows:1},{x0:9.58,x1:10.3,y0:1.45,y1:2.22,cols:2,rows:1},{x0:10.4,x1:10.9,y0:1.45,y1:2.22,cols:1,rows:1},
  {x0:.45,x1:1.75,y0:.15,y1:.85,kind:'dark'},
 ];
 for(const o of [...transoms,...ground])pui.holes.push(holePath(o,S));
 holedWall(pui,'white','singel','singel-cafe-front');
 for(const o of transoms)sash('singel',S,{...o,rows:1},'white');
 for(const o of ground){const x0=S(o.x0),x1=S(o.x1),cx=(x0+x1)/2,ww=x1-x0,h=o.y1-o.y0;
  if(o.kind==='door'||o.kind==='dark')liner('singel',S,o,o.kind==='door'?'green':'blue');
  if(o.kind==='door'){box('singel',cx,o.y0,-.16,ww,h,.06,'green','door');box('singel',cx,o.y0+h*.45,-.12,.04,h*.55,.03,'green');for(const s of [-1,1])box('singel',cx+s*ww/4,o.y0+h*.48,-.12,ww*.34,h*.4,.04,'glass');box('singel',cx,o.y0+h*.88,-.12,ww,.05,.04,'green');}
  else if(o.kind==='dark')box('singel',cx,o.y0,-.25,ww,h,.04,'blue','entrance-void');
  else sash('singel',S,o,'white');}
 // brick plinth under the café windows and the stoop to the raised entrance
 box('singel',(S(7.85)+S(10.95))/2,0,.0,S(10.95)-S(7.85),.95,.1,'brick','plinth');box('singel',(S(5.5)+S(6.25))/2,0,.0,S(6.25)-S(5.5),.95,.1,'brick','plinth');   // under 1 m: a plinth, not a host wall for the windows above
 for(let i=0;i<3;i++)box('singel',S(4.85),i*.22,.22+.3*(2-i)*.5+.1,.9,.22,.35+.3*(2-i),'stone','stoop');
 box('singel',S(5.35),0,1.0,.05,1.25,.05,'dark','stoop-rail');box('singel',S(5.35),1.2,.6,.05,.05,.85,'dark','stoop-rail');
 // cornice and fascia board, the grey sign with red letters and pinstripes
 box('singel',0,4.62,.0,w,.25,.16,'white','pui-cornice');box('singel',0,4.85,.0,w+.04,.08,.22,'white','pui-cornice');
 const signX0=S(4.05),signX1=S(6.7),sx=(signX0+signX1)/2;box('singel',sx,4.3,.08,signX1-signX0,.36,.07,'concrete','sign-panel');
 for(const y of [4.35,4.6])box('singel',sx,y,.12,signX1-signX0-.12,.018,.03,'ochre','sign-stripe');
 letters('CAFE KOBALT',sx,4.4,.12,.15,'ochre','singel');
 // four façade lamps on the cornice, the round hanging sign on its bracket
 for(const x of [1.5,3.85,6.95,9.2]){box('singel',S(x),4.35,.18,.36,.18,.2,'white','lamp');box('singel',S(x),4.31,.18,.3,.04,.16,'stone','lamp');}
 box('singel',S(5.3),3.92,.3,.05,.05,.6,'dark','hanging-sign');place(new T.CylinderGeometry(.36,.36,.06,20).rotateZ(Math.PI/2),'white','singel',S(5.3),3.5,.42,'hanging-sign');
 // the two Stella Artois awnings, taupe canvas with a lettered valance
 for(const [ax0,ax1,label] of [[0,4.35,'CAFE KOBALT'],[5.0,11.05,'CAFE KOBALT']] as const){
  const x0=S(ax0),x1=S(ax1),ww=x1-x0,cx=(x0+x1)/2,g=new T.BufferGeometry(),top=3.02,low=2.6,reach=1.35;
  g.setAttribute('position',new T.Float32BufferAttribute([x0,top,.02,x1,top,.02,x1,low,reach,x0,low,reach],3));g.setIndex([0,2,1,0,3,2,0,1,2,0,2,3]);place(g,'copper','singel',0,0,0,'awning');
  box('singel',cx,low-.36,reach,ww,.36,.03,'copper','awning-valance');for(const s of [-1,1]){const g2=new T.BufferGeometry(),xe=s<0?x0:x1;g2.setAttribute('position',new T.Float32BufferAttribute([xe,top,.02,xe,low,reach,xe,low-.36,reach],3));g2.setIndex([0,1,2,0,2,1]);place(g2,'copper','singel',0,0,0,'awning');}
  box('singel',cx,low-.36,reach+.02,ww,.025,.03,'stone','awning-piping');   // cream lettering and piping in stone: applied to the canvas, not openings
  letters(label,cx+(ax0===0?-.4:.9),low-.23,reach+.02,.1,'stone','singel');letters('STELLA ARTOIS',ax0===0?x1-.65:x0+.62,low-.25,reach+.02,.06,'stone','singel');
 }

 // --- Droogbak flank: white render, its own windows set back, the side door and the lantern.
 const CORNER=.36;
 const flank=new T.Shape([new T.Vector2(CORNER,0),new T.Vector2(sideLength,0),new T.Vector2(sideLength,9.75),new T.Vector2(CORNER,9.75)]);
 box('droogbak',CORNER/2,4.85,.0,CORNER,9.75-4.85,.1,'white','corner-render'); // the Singel wall's end forms the corner; its render wraps it
 const flankOpenings:Opening[]=[
  {x0:.5,x1:1.3,y0:.95,y1:3.95,cols:2,rows:2},{x0:6.0,x1:7.15,y0:.95,y1:3.7,cols:2,rows:2},{x0:7.4,x1:8.5,y0:.95,y1:3.65,cols:2,rows:2},{x0:9.6,x1:10.1,y0:.95,y1:3.95,cols:1,rows:2},
  {x0:4.3,x1:5.0,y0:.3,y1:2.4,kind:'door'},
  // The Singel end of the flank is blown out by the morning sun in the photo; the window outlines still show when
  // the crop is equalised, so these three keep the before model's grid (left column on both upper storeys, one over the door).
  {x0:.45,x1:1.25,y0:5.3,y1:7.0,cols:2,rows:2},{x0:.45,x1:1.25,y0:7.65,y1:9.3,cols:2,rows:3},{x0:3.05,x1:3.7,y0:5.4,y1:7.0,cols:2,rows:2},
  {x0:6.9,x1:7.5,y0:5.0,y1:6.4,cols:2,rows:2},{x0:8.15,x1:8.8,y0:5.25,y1:6.45,cols:2,rows:2},{x0:9.5,x1:10.1,y0:5.2,y1:6.9,cols:2,rows:2},
  {x0:5.6,x1:6.3,y0:7.7,y1:9.3,cols:2,rows:3},{x0:8.15,x1:8.85,y0:7.65,y1:9.3,cols:2,rows:3},{x0:9.6,x1:10.15,y0:7.7,y1:9.25,cols:2,rows:3},
 ];
 for(const o of flankOpenings)flank.holes.push(holePath(o,D));
 holedWall(flank,'white','droogbak','droogbak-flank');
 for(const o of flankOpenings){if(o.kind==='door'){liner('droogbak',D,o,'green');const x0=D(o.x0),x1=D(o.x1);box('droogbak',(x0+x1)/2,o.y0,-.16,x1-x0,o.y1-o.y0,.06,'green','door');box('droogbak',(x0+x1)/2,o.y0+1.2,-.12,(x1-x0)*.6,.7,.02,'glass');box('droogbak',(x0+x1)/2,0,.15,x1-x0+.3,.3,.4,'stone','step');}else sash('droogbak',D,o,'white');}
 box('droogbak',D(4.65),2.6,.0,.6,.55,.1,'dark','vent');place(new T.CylinderGeometry(.18,.18,.03,16).rotateX(Math.PI/2),'slate','droogbak',D(4.65),2.87,.07,'vent');
 box('droogbak',D(4.65),4.55,.25,.05,.05,.5,'dark','lantern');box('droogbak',D(4.65),4.2,.45,.24,.34,.24,'glass','lantern');box('droogbak',D(4.65),4.54,.45,.3,.08,.3,'dark','lantern');
 box('droogbak',D(9.88),7.7,.05,.22,1.55,.05,'dark','shutter');box('droogbak',D(9.88)+.4,7.7,.05,.22,1.55,.05,'dark','shutter');
 box('droogbak',sideLength/2,9.6,.12,sideLength,.18,.3,'white','eaves');box('droogbak',sideLength/2,10.45,.2,sideLength,.16,.3,'slate','gutter');
 box('droogbak',sideLength/2,0,.0,sideLength,.35,.1,'concrete','plinth');

 // --- Chimney and dormers on the Droogbak roof slope (unchanged survey positions).
 const depth=-local(rearRidge)[1];
 const chimney=point(w/2-.85,-depth*.38);box('singel',w/2-.85,heights[1](chimney)-.25,-depth*.38,.5,4.1,.55,'brick','chimney');box('singel',w/2-.85,heights[1](chimney)+3.85,-depth*.38,.62,.12,.67,'stone','chimney');
 for(const z of [-depth*.38,-depth*.73]){const front=point(w*.31+.57,z),base=heights[1](front)+.12;box('singel',w*.31,base-.15,z,1.1,1.65,1.35,'white','dormer');box('singel',w*.31+.57,base,z,.08,1.15,.95,'glass','dormer');box('singel',w*.31,base+1.5,z,1.25,.12,1.5,'slate','dormer');}

 /** Thin stroke capitals in a face's plane (no textures in landmark GLBs). */
 function letters(text:string,cx:number,y:number,z:number,size:number,col:C,face:'singel'|'droogbak'){
  const oval=Array.from({length:17},(_,i)=>{const t=2*Math.PI*i/16;return[.5+.5*Math.cos(t),.5+.5*Math.sin(t)];});
  const glyphs:Record<string,number[][][]>={A:[[[0,0],[.5,1],[1,0]],[[.23,.45],[.77,.45]]],F:[[[0,0],[0,1],[1,1]],[[0,.53],[.75,.53]]],E:[[[1,0],[0,0],[0,1],[1,1]],[[0,.53],[.75,.53]]],K:[[[0,0],[0,1]],[[1,1],[0,.48],[1,0]]],L:[[[0,1],[0,0],[1,0]]],T:[[[0,1],[1,1]],[[.5,1],[.5,0]]],I:[[[.5,0],[.5,1]]],
   S:[[[1,.9],[.8,1],[.2,1],[0,.85],[0,.6],[.2,.5],[.8,.5],[1,.4],[1,.15],[.8,0],[.2,0],[0,.1]]],R:[[[0,0],[0,1],[.75,1],[1,.85],[1,.65],[.75,.5],[0,.5]],[[.45,.5],[1,0]]],O:[oval],C:[oval.slice(2,15)],B:[[[0,0],[0,1]],[[0,1],[.7,1],[1,.85],[1,.65],[.7,.52],[0,.52]],[[0,.52],[.8,.52],[1,.35],[1,.15],[.7,0],[0,0]]]};
  const advance=size*1.45,width=[...text].reduce((s,ch)=>s+(ch===' '?advance*.6:advance),0)-size*.45;let cursor=cx-width/2;
  for(const ch of text){if(ch===' '){cursor+=advance*.6;continue;}for(const line of glyphs[ch]??[])for(let i=0;i<line.length-1;i++){const p=line[i],q=line[i+1],dx=(q[0]-p[0])*size*.8,dy=(q[1]-p[1])*size,g=new T.BoxGeometry(Math.hypot(dx,dy)+size*.09,size*.13,.03);g.rotateZ(Math.atan2(dy,dx));place(g,col,face,cursor+(p[0]+q[0])*size*.4,y+(p[1]+q[1])*size*.5,z,'sign-letter');}cursor+=advance;}
 }
}
