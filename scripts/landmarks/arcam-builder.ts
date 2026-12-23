import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import survey from './arcam-survey.json';

/**
 * Arcam (René van Zuuk, 2003). One aluminium sheet with standing seams rises from the Prins Hendrikkade pavement, leans out over
 * it, rolls back over the roof and folds down the bridge side. The street window is cut from it by a single tilted plane and
 * carries a wide flat rim; the water side and the west end are glass.
 * y = 0 is the street pavement (NAP + 3 m). The real quay lies 2.2 m lower; the game's ground is level, so the three storeys on the
 * water side keep their count and the lower two are a little less tall.
 */
type Colour=Parameters<BuildingTools['add']>[1];
type P2=readonly [number,number];
type Pt=T.Vector3;
/** Maps a wall's own coordinates (along, up, proud of the wall) to the model. */
type Wall=(u:number,v:number,out?:number)=>Pt;

const SKIN:Colour='copper',SEAM:Colour='bronze',RIM:Colour='slate',FRAME:Colour='dark',EDGE:Colour='concrete',PANEL:Colour='red',LETTER:Colour='pink',KERB:Colour='stone';
const WEST=-14.7,SEAM_PITCH=.44,FOOT_Z=2.8;
const plane=survey.frontPlane,frontZ=(x:number,y:number)=>plane.zAtOrigin+plane.perX*x+plane.perY*y;
const frontNormal=new T.Vector3(-plane.perX,-plane.perY,1).normalize();
const clamp=(v:number)=>Math.min(1,Math.max(0,v)),smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const pairs=(rows:number[][])=>rows.map(([x,y])=>new T.Vector2(x,y));

/** Catmull-Rom through the measured points, `n` steps per span; the ends stay exact. */
function curve(rows:number[][],n:number){const p=pairs(rows);return new T.SplineCurve(p).getPoints((p.length-1)*n);}
function lookup(rows:readonly P2[],x:number){for(let i=1;i<rows.length;i++)if(x<=rows[i][0]||i===rows.length-1){const [a,b]=rows[i-1],[c,d]=rows[i];return b+(d-b)*(x-a)/(c-a);}return rows[0][1];}
/** Points of a polyline at the given fractions of its length. */
function resample(line:T.Vector2[],fractions:number[]){
  const at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+line[i].distanceTo(line[i-1]));
  return fractions.map(f=>{const d=f*at.at(-1)!;let i=1;while(i<line.length-1&&at[i]<d)i++;return line[i-1].clone().lerp(line[i],clamp((d-at[i-1])/(at[i]-at[i-1]||1)));});
}

export function buildArcam(_w:number,_d:number,b:BuildingTools){
  function soup(points:Pt[],colour:Colour){
    if(!points.length)return;const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>[p.x,p.y,p.z]),3));g.computeVertexNormals();b.add(g,colour);
  }
  const quad=(out:Pt[],a:Pt,c:Pt,d:Pt,e:Pt)=>{out.push(a,c,d,a,d,e);};
  /** A smooth-shaded sheet through a grid of points; returns its vertex normals for the seams. */
  function sheet(grid:Pt[][],colour:Colour,flip:boolean){
    const rows=grid[0].length,g=new T.BufferGeometry(),index:number[]=[];
    g.setAttribute('position',new T.Float32BufferAttribute(grid.flat().flatMap(p=>[p.x,p.y,p.z]),3));
    for(let i=0;i+1<grid.length;i++)for(let j=0;j+1<rows;j++){
      const a=i*rows+j,c=a+rows,tri=(p:number,q:number,r:number)=>{const [A,B,C]=[p,q,r].map(k=>grid[Math.floor(k/rows)][k%rows]);
        if(B.clone().sub(A).cross(C.clone().sub(A)).length()>1e-6)index.push(p,...(flip?[r,q]:[q,r]));};
      tri(a,c,c+1);tri(a,c+1,a+1);
    }
    g.setIndex(index);g.computeVertexNormals();const n=g.getAttribute('normal');
    const normals=grid.map((col,i)=>col.map((_,j)=>new T.Vector3().fromBufferAttribute(n,i*rows+j)));
    b.add(g,colour);return normals;
  }
  /** A standing seam: a small ridge along a line on the sheet, foot sunk into it. */
  function seam(line:{p:Pt;n:Pt}[],out:Pt[]){
    const rails=line.map(({p,n},i)=>{const dir=line[Math.min(i+1,line.length-1)].p.clone().sub(line[Math.max(i-1,0)].p).normalize(),side=dir.cross(n).normalize();
      return [p.clone().addScaledVector(side,-.065).addScaledVector(n,-.01),p.clone().addScaledVector(n,.075),p.clone().addScaledVector(side,.065).addScaledVector(n,-.01)];});
    for(let i=0;i+1<rails.length;i++){const [a,m,c]=rails[i],[p,q,r]=rails[i+1];quad(out,a,m,q,p);quad(out,m,c,r,q);}
  }

  // The rim's outer contour, split at the nose (its westernmost point) and the crown.
  const outer=curve(survey.frontOuter,3),inner=curve(survey.frontInner,3);
  const nose=outer.reduce((k,p,i)=>p.x<outer[k].x?i:k,0),crown=outer.reduce((k,p,i)=>p.y>outer[k].y?i:k,0);
  const bulge=outer.reduce((k,p,i)=>p.x>outer[k].x?i:k,0),noseX=outer[nose].x;
  const onFront=(p:T.Vector2)=>new T.Vector3(p.x,p.y,frontZ(p.x,p.y)),noseZ=onFront(outer[nose]).z;
  /** Where the sheet leans out furthest, west of the window. */
  const lean=(x:number)=>{const t=clamp((x-WEST)/(noseX-WEST));return {y:8.05+(outer[nose].y-8.05)*t,z:2.95+(noseZ-2.95)*t**1.8};};
  const underRim=outer.slice(0,nose+1).reverse().map(p=>[p.x,p.y] as const);

  // 1. Street wall: plumb at the pavement, leaning out to the overhang and the rim.
  const wallAt=(x:number,t:number)=>{
    const top=x<=noseX?lean(x):(()=>{const y=lookup(underRim,x);return {y,z:frontZ(x,y)};})(),foot=Math.min(FOOT_Z,frontZ(x,0)),m=smooth((x-noseX)/5);
    const g=(1-m)*smooth((t-.2)/.8)+m*t**2;return new T.Vector3(x,t*top.y,foot+(top.z-foot)*g);
  };
  const wallRows=Array.from({length:15},(_,j)=>j/14),wallX:number[]=[];
  for(let x=WEST;x<noseX-.3;x+=.9)wallX.push(x);
  wallX.push(...outer.slice(0,nose+1).reverse().map(p=>p.x));
  sheet(wallX.map(x=>wallRows.map(t=>wallAt(x,t))),SKIN,false);
  const seams:Pt[]=[];
  for(let x=WEST+.2;x<outer[0].x-.2;x+=SEAM_PITCH)seam(wallRows.map(t=>{const p=wallAt(x,t),dt=t>.5?-.01:.01,e=.02;
    const up=wallAt(x,t+dt).sub(p).multiplyScalar(Math.sign(dt)),along=wallAt(x+e,t).sub(wallAt(x-e,t));return {p,n:along.cross(up).normalize()};}),seams);

  // 2. Roof and bridge side: one ruled sheet from the overhang and the rim to the water edge.
  const A=new T.Vector2(...survey.waterEdge.a as [number,number]),B=new T.Vector2(...survey.waterEdge.b as [number,number]),along=B.clone().sub(A),length=along.length();along.normalize();
  const out=new T.Vector2(-along.y,along.x);if(out.y>0)out.negate();
  const back:Wall=(u,v,o=0)=>new T.Vector3(A.x+along.x*u+out.x*o,v,A.y+along.y*u+out.y*o);
  const backOuter=curve(survey.backOuter,3),backInner=curve(survey.backInner,3);
  const backCrown=backOuter.reduce((k,p,i)=>p.y>backOuter[k].y?i:k,0),backBulge=backOuter.reduce((k,p,i)=>p.x<backOuter[k].x?i:k,0);
  const crownU=backOuter[backCrown].x,backTop=(u:number)=>backOuter[backCrown].y-survey.backRoofFall*(u-crownU);
  const crownX=outer[crown].x,crownBackX=back(crownU,0).x,squeeze=(crownX-crownBackX)/(crownX-WEST)**2;
  const front:Pt[]=[],rear:Pt[]=[];
  for(let x=WEST;x<noseX-.3;x+=.9){const l=lean(x);front.push(new T.Vector3(x,l.y,l.z));}
  front.push(...outer.slice(nose,crown+1).map(onFront));const fold=front.length-1;
  for(const p of front){const x=p.x-squeeze*(p.x-WEST)**2,u=Math.min(length,(x-A.x)/along.x);rear.push(back(u,backTop(u)));}
  rear[fold]=back(crownU,backTop(crownU));
  const span=(from:T.Vector2[],n:number)=>resample(from,Array.from({length:n},(_,i)=>(i+1)/n));
  front.push(...span(outer.slice(crown,bulge+1),14).map(onFront),...span(outer.slice(bulge),12).map(onFront));
  const down=backOuter.slice(0,backCrown+1).reverse(),turn=backCrown-backBulge;
  rear.push(...span(down.slice(0,turn+1),14).map(p=>back(p.x,p.y)),...span(down.slice(turn),12).map(p=>back(p.x,p.y)));
  const roofLine=survey.roofLine as unknown as P2[],ROLL=8,FLAT=12;
  const roof=front.map((p,i)=>{
    const q=rear[i],column:Pt[]=[];
    if(i>fold){for(let j=0;j<=ROLL+FLAT;j++)column.push(p.clone().lerp(q,j<=ROLL?.0011*j:.0088+.9912*(j-ROLL)/FLAT));return column;}
    // The sheet leaves the overhang plumb and rolls onto the roof slope.
    const top=Math.max(p.y,lookup(roofLine,p.x)),run=(top-p.y)*.92,slope=(top-q.y)/(p.z-run-q.z),z1=p.z-Math.max(run,.1),y1=q.y+slope*(z1-q.z);
    const at=(z:number,y:number)=>new T.Vector3(p.x+(q.x-p.x)*(p.z-z)/(p.z-q.z),y,z),peak=Math.max(p.y,q.y+slope*(p.z-q.z));
    for(let j=0;j<=ROLL;j++){const t=j/ROLL,s=1-t;column.push(at(s*s*p.z+2*s*t*p.z+t*t*z1,s*s*p.y+2*s*t*peak+t*t*y1));}
    for(let j=1;j<=FLAT;j++){const t=j/FLAT;column.push(at(z1+(q.z-z1)*t,y1+(q.y-y1)*t));}
    return column;
  });
  const roofNormals=sheet(roof,SKIN,false);
  // Seams run square to the street over the west roof, turn towards the bridge and cross the bridge side at about 45 degrees.
  const count=roof[0].length,seamField:number[][]=[];
  roof.forEach((column,i)=>seamField.push(column.map((p,j)=>{
    if(i>fold)return seamField[i-1][j]+.68*p.distanceTo(roof[i-1][j]);
    const w=smooth(p.x/8.8);return p.x*(1-.13*w)+.49*w*(p.z+3);
  })));
  const values=seamField.flat(),mix=(i0:number,j0:number,i1:number,j1:number,t:number)=>({p:roof[i0][j0].clone().lerp(roof[i1][j1],t),n:roofNormals[i0][j0].clone().lerp(roofNormals[i1][j1],t).normalize(),j:j0+(j1-j0)*t});
  for(let v=WEST+.2;v<Math.max(...values);v+=SEAM_PITCH){
    const line:ReturnType<typeof mix>[]=[];
    // Crossings with both families of grid lines, so that a seam lies on the sheet where it runs across a bend.
    for(let j=0;j<count;j++)for(let i=0;i<roof.length;i++)for(const [k,l] of [[i+1,j],[i,j+1]]){
      if(k>=roof.length||l>=count)continue;const a=seamField[i][j],c=seamField[k][l];if((a<=v)!==(c<=v))line.push(mix(i,j,k,l,(v-a)/(c-a)));}
    line.sort((a,c)=>a.j-c.j);const clean=line.slice(0,1);line.forEach((q,i)=>{if(q.p.distanceTo(clean.at(-1)!.p)>(i===line.length-1?.03:.16))clean.push(q);});if(clean.length>1)seam(clean,seams);
  }
  soup(seams,SEAM);

  // Shared pieces of the three glass walls.
  /** A flat piece of wall inside a contour. */
  function face(wall:Wall,contour:T.Vector2[],o:number,colour:Colour){
    const g=new T.ShapeGeometry(new T.Shape(contour)),p=g.getAttribute('position'),index=g.getIndex()!,points:Pt[]=[];
    const facing=wall(0,0,1).sub(wall(0,0));
    for(let k=0;k<index.count;k+=3){const [q,r,s]=[0,1,2].map(m=>{const i=index.getX(k+m);return wall(p.getX(i),p.getY(i),o);});
      const n=r.clone().sub(q).cross(s.clone().sub(q));if(n.length()<1e-5)continue;points.push(q,...(n.dot(facing)>0?[r,s]:[s,r]));}
    soup(points,colour);
  }
  /** Edge of a cut: a strip from `o0` to `o1` along a line. */
  function reveal(wall:Wall,line:T.Vector2[],o0:number,o1:number,colour:Colour){const points:Pt[]=[];for(let i=0;i+1<line.length;i++){const p=line[i],q=line[i+1];quad(points,wall(p.x,p.y,o0),wall(q.x,q.y,o0),wall(q.x,q.y,o1),wall(p.x,p.y,o1));}soup(points,colour);}
  /** A bar on a wall between two points of it, open at the back. */
  function bar(wall:Wall,p:P2,q:P2,width:number,o0:number,o1:number,colour:Colour){
    const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),sx=-dy/l*width/2,sy=dx/l*width/2,points:Pt[]=[];
    const c=([[p[0]+sx,p[1]+sy],[p[0]-sx,p[1]-sy],[q[0]-sx,q[1]-sy],[q[0]+sx,q[1]+sy]] as P2[]).map(([u,v])=>[wall(u,v,o0),wall(u,v,o1)]);
    quad(points,c[0][1],c[1][1],c[2][1],c[3][1]);for(let i=0;i<4;i++){const j=(i+1)%4;quad(points,c[i][0],c[j][0],c[j][1],c[i][1]);}soup(points,colour);
  }
  /** Stretches of a vertical (or level) line inside a contour, limited to lo..hi. */
  function inside(contour:T.Vector2[],value:number,vertical:boolean,lo:number,hi:number){
    const hits:number[]=[];contour.forEach((a,i)=>{const c=contour[(i+1)%contour.length],[av,cv,ao,co]=vertical?[a.x,c.x,a.y,c.y]:[a.y,c.y,a.x,c.x];if((av<=value)!==(cv<=value))hits.push(ao+(co-ao)*(value-av)/(cv-av));});
    hits.sort((a,c)=>a-c);const parts:P2[]=[];for(let i=0;i+1<hits.length;i+=2){const s=Math.max(lo,hits[i]),e=Math.min(hi,hits[i+1]);if(e-s>.12)parts.push([s,e]);}return parts;
  }
  interface Grid{wall:Wall;contour:T.Vector2[];glass:number}
  const post=(g:Grid,u:number,lo=0,hi=99,width=.055,proud=.085)=>{for(const [s,e] of inside(g.contour,u,true,lo,hi))bar(g.wall,[u,s],[u,e],width,g.glass,g.glass+proud,FRAME);};
  const rail=(g:Grid,v:number,lo=-99,hi=99,width=.065,proud=.085)=>{for(const [s,e] of inside(g.contour,v,false,lo,hi))bar(g.wall,[s,v],[e,v],width,g.glass,g.glass+proud,FRAME);};
  /** An opening light: a heavier frame around its pane. */
  const light=(g:Grid,u0:number,v0:number,u1:number,v1:number)=>{const o=g.glass-.02,p=g.glass+.13,w=.1;
    bar(g.wall,[u0+w/2,v0],[u0+w/2,v1],w,o,p,FRAME);bar(g.wall,[u1-w/2,v0],[u1-w/2,v1],w,o,p,FRAME);bar(g.wall,[u0+w,v0+w/2],[u1-w,v0+w/2],w,o,p,FRAME);bar(g.wall,[u0+w,v1-w/2],[u1-w,v1-w/2],w,o,p,FRAME);};

  // 3. The street window.
  const street:Wall=(u,v,o=0)=>new T.Vector3(u,v,frontZ(u,v)).addScaledVector(frontNormal,o),GLASS=-.24;
  face(street,[...outer,...[...inner].reverse()],0,RIM);reveal(street,inner,0,GLASS,RIM);
  face(street,inner,GLASS,'glass');
  // The pale folded edge where the sheet meets the rim.
  const edge:Pt[]=[];for(let i=0;i+1<outer.length;i++){
    const strip=(k:number)=>{const p=outer[k],t=outer[Math.min(k+1,outer.length-1)].clone().sub(outer[Math.max(k-1,0)]).normalize(),x=p.x+t.y*.09,y=p.y-t.x*.09;return [street(p.x,p.y,-.12),street(p.x,p.y,.07),street(x,Math.max(0,y),.07),street(x,Math.max(0,y),-.01)];};
    const p=strip(i),q=strip(i+1);for(let k=0;k<3;k++)quad(edge,p[k],q[k],q[k+1],p[k+1]);
  }soup(edge,EDGE);
  // Joints between the rim panels.
  const cuts=Array.from({length:17},(_,i)=>(i+1)/18),onOuter=resample(outer,cuts);
  onOuter.forEach(p=>{const q=inner.reduce((m,c)=>c.distanceTo(p)<m.distanceTo(p)?c:m,inner[0]),a=p.clone().lerp(q,.16);bar(street,[a.x,a.y],[q.x,q.y],.035,-.02,.035,FRAME);});
  const win:Grid={wall:street,contour:inner,glass:GLASS},[Y1,Y2,Y3,Y4]=[2.75,5.36,7.64,9.84];
  for(const u of [3.1,6.27,9.56])post(win,u,0,99,.12,.13);
  for(const v of [Y1,Y2,Y3,Y4])rail(win,v);
  post(win,5.54,Y4);post(win,3.89,Y3,Y4);post(win,7.21,Y3,Y4);post(win,10.42,Y3,Y4);post(win,5.47,0,Y3);post(win,7.42,0,Y2);post(win,10.09,Y1,Y2);post(win,11.02,Y1,Y2);
  light(win,8.75,Y4+.05,9.49,11.2);light(win,8.3,Y2+.05,8.95,Y3-.05);post(win,9.2,Y2,Y3);
  // Glass entrance doors beside the rim's foot.
  light(win,9.98,.06,10.72,Y1-.06);post(win,10.95,0,Y1);bar(street,[10.6,1.0],[10.6,1.45],.05,GLASS+.12,GLASS+.2,EDGE);
  // "ar c am" in white across the middle panes.
  const base=Y3+.24,S=1.27,X=S,W=.3,ink=GLASS+.05;
  const stroke=(points:P2[],w=W)=>{const rails=points.map((p,i)=>{const a=points[Math.max(0,i-1)],c=points[Math.min(points.length-1,i+1)],l=Math.hypot(c[0]-a[0],c[1]-a[1]),nx=-(c[1]-a[1])/l*w/2,ny=(c[0]-a[0])/l*w/2;return [street(p[0]+nx,p[1]+ny,ink),street(p[0]-nx,p[1]-ny,ink)];});const s:Pt[]=[];for(let i=0;i+1<rails.length;i++)quad(s,rails[i][1],rails[i+1][1],rails[i+1][0],rails[i][0]);
    soup(s,LETTER);};
  const arc=(cx:number,cy:number,rx:number,ry:number,from:number,to:number,n=12):P2[]=>Array.from({length:n+1},(_,i)=>{const a=(from+(to-from)*i/n)*Math.PI/180;return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)];});
  const h=W/2;
  const letterA=(x:number)=>{stroke([...arc(x+.52,base+X-h-.3,.38,.3,165,0),[x+.9,base]],.27);stroke([[x+.9,base+.72],[x+.62,base+.68],...arc(x+.47,base+.36,.34,.25,95,300,10),[x+.9,base+.34]],.22);};
  const letterR=(x:number)=>{stroke([[x+h,base],[x+h,base+X]]);stroke([[x+h,base+.62],...arc(x+h+.42,base+.62,.42,X-h-.62,170,82,8)]);};
  const letterC=(x:number)=>stroke(arc(x+.58,base+X/2,.45,X/2-h,42,318,20));
  const letterM=(x:number)=>{stroke([[x+h,base],[x+h,base+X]]);for(const k of [0,1]){const l=x+h+k*.56;stroke([...arc(l+.28,base+X-h-.28,.28,.28,180,0,10),[l+.56,base]]);}};
  letterA(1.0);letterR(2.2);letterC(4.2);letterA(6.55);letterM(7.8);

  // 4. The water side: a full glass wall in a rim that rounds into the bridge side.
  const roofU=length,eave=(u:number)=>backTop(u),tail=(lines:T.Vector2[],u:number,drop:number)=>[...lines.filter(p=>p.x<1.6),new T.Vector2(u,eave(u)-drop),new T.Vector2(u,0)];
  const waterOut=tail(backOuter,roofU,0),waterIn=tail(backInner,roofU-.16,.62);
  face(back,[...waterOut,...[...waterIn].reverse()],0,RIM);reveal(back,waterIn,0,-.2,RIM);face(back,waterIn,-.2,'glass');
  const water:Grid={wall:back,contour:waterIn,glass:-.2},[W1,W2,W3,W4]=[2.45,3.85,5.2,7.35];
  for(const u of [3.35,7.2,11.05,14.87,18.55])post(water,u,0,99,.13,.14);
  rail(water,W1,-99,99,.12);rail(water,W2);rail(water,W3,-99,99,.18);rail(water,W4);rail(water,.75,-99,7.2,.05);
  for(const u of [4.95,8.7,12.5,16.2])post(water,u,W3);
  for(const u of [1.35,4.95,8.7,12.45,16.2,19.9])post(water,u,W2,W3);
  for(const u of [2.1,5.9,9.9,12.9,17.3])post(water,u,W1,W2);
  for(const u of [1.35,5.5,12.45,16.2,19.9])post(water,u,0,W1);
  for(const [u0,u1] of [[2.1,3.25],[5.9,7.1],[9.75,10.95]])light(water,u0,W3+.1,u1,W4-.05);
  light(water,17.25,W3+.1,18.45,6.62);light(water,6.35,W1+.08,7.1,W2-.05);light(water,13.55,W1+.08,14.75,W2-.05);
  bar(back,[8.5,.04],[8.5,W1-.08],1.5,-.22,-.06,PANEL);

  // 5. The west end: glass between the corner post and the edge of the street wall.
  const cornerB=back(length,0),cornerC=wallAt(WEST,0),westDir=new T.Vector2(cornerC.x-cornerB.x,cornerC.z-cornerB.z),westL=westDir.length();westDir.normalize();
  const west:Wall=(u,v,o=0)=>new T.Vector3(cornerB.x+westDir.x*u-westDir.y*o,v,cornerB.z+westDir.y*u+westDir.x*o);
  const toWest=(p:Pt)=>new T.Vector2((p.x-cornerB.x)*westDir.x+(p.z-cornerB.z)*westDir.y,p.y);
  const profile=[...wallRows.map(t=>toWest(wallAt(WEST,t))),...roof[0].slice(1).map(toWest),new T.Vector2(0,0)];
  const crownW=toWest(roof[0][ROLL]),wallIn=(v:number)=>westL-.58+.15*smooth(v/8);
  const slopeW=(crownW.y-backTop(length))/crownW.x,topIn=(u:number)=>backTop(length)+slopeW*u-.62;
  const westIn=[new T.Vector2(wallIn(0),0),new T.Vector2(wallIn(4),4),new T.Vector2(wallIn(7),7)];
  const turnU=crownW.x-.35;for(let k=1;k<=6;k++){const t=k/6,s=1-t,p0=westIn[2],c=new T.Vector2(wallIn(8),topIn(wallIn(8))),p1=new T.Vector2(turnU,topIn(turnU));westIn.push(new T.Vector2(s*s*p0.x+2*s*t*c.x+t*t*p1.x,s*s*p0.y+2*s*t*c.y+t*t*p1.y));}
  westIn.push(new T.Vector2(.16,topIn(.16)),new T.Vector2(.16,0));
  // Rim: outer profile from the foot round to the corner post, then back along the inner line.
  face(west,[...profile,...[...westIn].reverse()],0,RIM);reveal(west,westIn,0,-.2,RIM);face(west,westIn,-.2,'glass');face(west,westIn,-.3,EDGE);
  const end:Grid={wall:west,contour:westIn,glass:-.2};
  post(end,3.62,0,99,.16,.055);for(const v of [W1,W2,W3])rail(end,v,-99,99,.11,.055);
  for(const [u,lo,hi] of [[2.55,0,W1],[2.55,W3,99],[1.22,W2,W3]])post(end,u,lo,hi,.07,.045);bar(west,[1.82,.04],[1.82,W1-.07],1.38,-.22,-.06,PANEL);

  // 6. Concrete kerb under the sheet.
  const kerb:Pt[]=[],kerbX=wallX.filter(x=>x<8.6),k0=(x:number)=>new T.Vector3(x,0,wallAt(x,0).z);
  for(let i=0;i+1<kerbX.length;i++){const p=k0(kerbX[i]),q=k0(kerbX[i+1]),at=(v:Pt,y:number,z:number)=>new T.Vector3(v.x,y,v.z+z);
    if(q.x-p.x<1e-3)continue;quad(kerb,at(p,0,.32),at(q,0,.32),at(q,.2,.32),at(p,.2,.32));quad(kerb,at(p,.2,.32),at(q,.2,.32),at(q,.2,-.02),at(p,.2,-.02));}
  for(const x of [kerbX[0],kerbX.at(-1)!]){const p=k0(x);quad(kerb,p,new T.Vector3(x,0,p.z+.32),new T.Vector3(x,.2,p.z+.32),new T.Vector3(x,.2,p.z));}
  soup(kerb,KERB);
}
