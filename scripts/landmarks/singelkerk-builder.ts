import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {openTopPrism} from './house-geometry';
import source from './singelkerk-footprints.json';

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

/** Original surveyed hidden-church complex: two genuine BAG parents, open forecourt. */
export function buildSingelkerk(_w:number,_d:number,b:BuildingTools){
 type Colour=Parameters<BuildingTools['add']>[1];const angle=source.authorAngleRadians;
 const at=(x:number,z:number)=>[x*Math.cos(angle)+z*Math.sin(angle),-x*Math.sin(angle)+z*Math.cos(angle)];
 function add(g:T.BufferGeometry,c:Colour,x=0,y=0,z=0,a=0){const q=at(x,z);b.add(g,c,q[0],y,q[1],angle+a);}
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:Colour,a=0){const q=at(x,z);b.box(q[0],y,q[1],w,h,d,c,angle+a);}
 // The raw AHN roof survey informs original footprint-region shells and bounded
 // planar roof surfaces. No source render meshes, walls, textures or pixels are imported.
 for(const part of source.parts)for(const plane of part.roofPlanes){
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
 function archPanel(x:number,y:number,z:number,w:number,h:number,c:Colour,back=false){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,Math.PI,false);s.closePath();add(new T.ExtrudeGeometry(s,{depth:.065,bevelEnabled:false,curveSegments:12}),c,x,y,z,back?Math.PI:0);}
 // Main Herengracht front: pale plaster, three round-headed axes on two levels.
 // Projected wings and the lower central entrance are already in the survey shells.
 function churchWindow(x:number,y:number,z:number,w:number,h:number){
  archPanel(x,y-.10,z,w+.20,h+.20,'white',true);archPanel(x,y,z-.09,w,h,'glass',true);
  for(const u of [-w/6,w/6])box(x+u,y+.1,z-.19,.065,h-w*.52,.07,'white');
  for(let v=.72;v<h-w*.58;v+=.76)box(x,y+v,z-.19,w,.065,.07,'white');
  // Pointed intersecting tracery lives inside the round-headed opening.
  for(const side of [-1,1]){const pts=[new T.Vector3(x+side*w/3,y+h-w*.55,z-.20),new T.Vector3(x,y+h-.08,z-.20),new T.Vector3(x-side*w/3,y+h-w*.55,z-.20)];for(let i=0;i<2;i++){const delta=pts[i+1].clone().sub(pts[i]),g=new T.CylinderGeometry(.035,.035,delta.length(),5);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));const mid=pts[i].clone().add(pts[i+1]).multiplyScalar(.5);add(g,'white',mid.x,mid.y,mid.z);}}
 }
 for(const x of [-10.15,-3.25,3.65]){churchWindow(x,4.25,-19.82,2.4,4.45);churchWindow(x,10.4,-19.82,1.55,2.75);}
 for(const [y,h,d] of [[3.85,.14,.22],[9.05,.20,.32],[14.2,.22,.34],[14.62,.20,.52],[14.92,.16,.70]])box(-3.25,y,-19.70,20.9,h,d,'white');
 for(let x=-13.35;x<7.1;x+=.78)box(x,14.38,-19.99,.24,.23,.22,'white');
 for(const x of [-13.45,7.04])box(x,.15,-19.67,.55,14.4,.37,'stone');
 box(-4.75,.12,-21.48,2.4,3.30,.18,'dark');for(const x of [-6.05,-3.45])box(x,.12,-21.57,.20,3.46,.28,'white');box(-4.75,3.58,-21.57,2.84,.24,.36,'white');
 // Bronze flying-bird sculpture over the public door, simplified from the current photo.
 for(const side of [-1,1]){const wing=new T.BoxGeometry(1.0,.09,.22);wing.rotateZ(side*.4);add(wing,'bronze',-4.75+side*.38,4.13,-21.48);}add(new T.IcosahedronGeometry(.14,0),'bronze',-4.75,4.10,-21.48);
 // Open forecourt iron rail: no opaque ground slab, no padded parcel extrusion.
 const railZ=-29.6;for(const y of [.6,2.55])box(-3.2,y,railZ,22.4,.085,.08,'dark');
 for(let x=-14.3;x<=8;x+=.37){if(x>-6.3&&x<-3.1)continue;box(x,.18,railZ,.055,2.65,.06,'dark');add(new T.ConeGeometry(.065,.2,4),'dark',x,2.91,railZ);}
 for(const x of [-6.35,-3.05]){box(x,0,railZ,.13,3.14,.13,'dark');add(new T.SphereGeometry(.14,8,4),'dark',x,3.2,railZ);}
 // Singel452 is a domestic straight-cornice frontage, not neighboring454's gable.
 const front=31.69;for(const x of [-1.63,2.08])for(const [y,h] of [[.60,3.75],[5.15,4.10],[10.03,3.04],[14.06,1.55]]){
  box(x,y-.10,front,2.54,h+.2,.14,'white');box(x,y,front+.10,2.27,h,.09,'glass');
  for(const dx of [-.38,.38])box(x+dx,y+.07,front+.2,.06,h-.12,.055,'white');
  for(let v=.83;v<h-.2;v+=.87)box(x,y+v,front+.2,2.25,.06,.055,'white');box(x,y-.15,front+.04,2.73,.12,.30,'frame');
 }
 for(const [y,h,w,d] of [[16.06,.20,8.06,.33],[16.35,.22,8.30,.57],[16.65,.16,8.49,.71]])box(.25,y,31.54,w,h,d,'white');
 // The real stone rebus tablet is geometry only, with no painted invented lettering.
 box(.25,4.36,front+.18,1.05,.66,.11,'stone');add(new T.IcosahedronGeometry(.17,0),'stone',.25,4.65,front+.31);
 for(const x of [-3.25,3.75]){box(x,0,32.5,.17,.81,.17,'stone');add(new T.SphereGeometry(.11,6,4),'stone',x,.84,32.5);}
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
 {const zs=31.585,x0=4.10,x1=6.06,cx=5.36;
  const steps:[number,number,number][]=[[x0,x0+.84,13.8],[x0+.84,x0+1.32,14.6],[x0+1.32,x0+1.76,15.4],[x0+1.76,x1,16.3]];
  // A brick slab 8 cm deep standing just proud of the survey shell's front (z 31.51-31.56), so its sides never meet the
  // shell's; the white copings give each step its depth.
  const wall=new T.Shape();wall.moveTo(x0,6.3);wall.lineTo(x1,6.3);
  for(let i=steps.length-1;i>=0;i--){const [a,b2,h]=steps[i];wall.lineTo(b2,h);wall.lineTo(a,h);}wall.closePath();
  add(new T.ExtrudeGeometry(wall,{depth:.08,bevelEnabled:false}),'brick',0,0,zs-.02);
  for(const [a,b2,h] of steps)box((a+b2)/2,h,zs-.09,b2-a+.06,.12,.42,'white');
  box((x0+x1)/2,0,zs+.06,x1-x0,6.3,.12,'white');box((x0+x1)/2,6.85,zs+.06,x1-x0,.22,.12,'white');
  // Speklagen: white stone courses across the brick shared with Singel 450's front, the ones the strip's own column
  // profile shows in more than one date (2023-03-13 / 2023-03-27 / 2025-01-09 bright-row peaks): 9.6-9.7 m over the lower
  // window's head and 12.9-13.0 m under the gable's first step. The other bright rows are the window sills and frames.
  for(const y of [9.62,12.9])box((x0+x1)/2,y,zs+.07,x1-x0,.14,.1,'white');
  archPanel(4.95,.02,zs+.12,1.4,2.8,'dark');box(4.95,3.3,zs+.14,1.3,2.55,.04,'glass');
  for(const dx of [-.22,.22])box(4.95+dx,3.32,zs+.18,.05,2.5,.04,'white');for(let v=3.95;v<5.8;v+=.62)box(4.95,v,zs+.18,1.3,.05,.04,'white');
  for(const [y,h] of [[7.3,2.2],[10.8,1.2]]){box(cx,y,zs+.08,1.3,h,.04,'glass');
   for(const dx of [-.69,.69])box(cx+dx,y-.08,zs+.1,.08,h+.16,.08,'white');for(const v of [-.08,h])box(cx,y+v,zs+.1,1.46,.08,.08,'white');
   for(const dx of [-.22,.22])box(cx+dx,y,zs+.12,.05,h,.04,'white');for(let v=.55;v<h-.1;v+=.55)box(cx,y+v,zs+.12,1.3,.05,.04,'white');}
 }
 // Small white roof dormer from the dated2024 roof view; restrained native dimensions.
 box(-12.20,14.0,-3.4,.85,1.85,1.35,'white');box(-12.69,14.19,-3.4,.06,1.39,.99,'glass');box(-12.74,14.19,-3.4,.075,1.40,.06,'white');box(-12.74,14.85,-3.4,.075,.06,1.0,'white');box(-12.2,15.85,-3.4,1.05,.14,1.60,'white');
}
