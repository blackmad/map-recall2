import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildFelixMeritis} from './felix-meritis-builder';
/** Original theatre/cultural-house silhouettes; local front is the short +X side. */
export function buildTheaterLandmark(id:string,w:number,d:number,b:BuildingTools){
 type C=Parameters<BuildingTools['add']>[1];const width=d,depth=w,front=depth/2;
 function add(g:T.BufferGeometry,c:C,x=0,y=0,z=0){g.translate(x,y,z);g.rotateY(Math.PI/2);b.add(g,c);}
 function box(x:number,y:number,z:number,a:number,h:number,c:number,colour:C){add(new T.BoxGeometry(a,h,c),colour,x,y+h/2,z);}
 function gable(x:number,y:number,z:number,a:number,h:number,c:number,colour:C){const s=new T.Shape();s.moveTo(-a/2,0);s.lineTo(a/2,0);s.lineTo(0,h);s.closePath();add(new T.ExtrudeGeometry(s,{depth:c,bevelEnabled:false}),colour,x,y,z-c/2);}
 function arch(x:number,y:number,z:number,a:number,h:number,colour:C){const s=new T.Shape();s.moveTo(-a/2,0);s.lineTo(a/2,0);s.lineTo(a/2,h-a/2);s.absarc(0,h-a/2,a/2,0,Math.PI,false);s.closePath();add(new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false,curveSegments:6}),colour,x,y,z);}
 function win(x:number,y:number,z:number,a:number,h:number,arched=false){if(arched){arch(x,y-.12,z,a+.35,h+.25,'stone');arch(x,y,z+.15,a,h,'dark');}else{box(x,y-.12,z,a+.35,h+.24,.15,'stone');box(x,y,z+.12,a,h,.13,'dark');}box(x,y,z+.3,.1,h,.07,'stone');box(x,y+h*.55,z+.3,a,.1,.07,'stone');box(x,y-.18,z,a+.5,.15,.4,'stone');}
 function cylinder(x:number,y:number,z:number,r:number,h:number,c:C){add(new T.CylinderGeometry(r,r,h,12),c,x,y+h/2,z);}
 function text(t:string,x:number,y:number,z:number,p:number,c:C){const letters:Record<string,string[]>={A:['010','101','111','101','101'],B:['110','101','110','101','110'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],I:['111','010','010','010','111'],K:['101','110','100','110','101'],L:['100','100','100','100','111'],M:['10001','11011','10101','10001','10001'],N:['1001','1101','1011','1001','1001'],O:['111','101','101','101','111'],R:['110','101','110','101','101'],S:['111','100','111','001','111'],T:['111','010','010','010','010'],X:['101','101','010','101','101']};let total=[...t].reduce((v,ch)=>v+(letters[ch]?.[0].length??2)+1,0)*p,u=x-total/2;for(const ch of t){const rows=letters[ch];if(rows)for(let j=0;j<5;j++)for(let k=0;k<rows[j].length;k++)if(rows[j][k]==='1')box(u+k*p,y+(4-j)*p,z,p*.85,p*.85,.08,c);u+=((rows?.[0].length??2)+1)*p;}}
 if(id==='felix-meritis'){
  // Measured rebuild 2026-12-01 (hall, Prinsengracht 471-473, 18.6 m front): felix-meritis-builder.ts.
  buildFelixMeritis(w,d,b);
 }else if(id==='kleine-komedie'){
  // Stepped rear matching the 6-pand BAG footprint (0363100012171100 + side pands): main hall runs back to z=-10.35
  // (world tz=-11.0 after fitted-bbox centring from front canopies) and a 5.8 m rear wing (tx=-5.9..-0.1) runs to z=-16.05,
  // leaving the rear-left (escape-rembrandtplein) and rear-right (rembrandtplein-3-9-halvemaansteeg-9-21) corners clear.
  const bodyW=width*.98,zFront=front,zBack=-10.2,bodyD=zFront-zBack,bodyZc=(zFront+zBack)/2;
  const wingW=5.4,wingXc=-2.9,wingZ0=-16.05,wingD=zBack-wingZ0+.2;
  box(0,0,bodyZc,bodyW,13.5,bodyD,'brick');gable(0,13.5,bodyZc,bodyW,5,bodyD,'slate');
  box(wingXc,0,wingZ0+wingD/2,wingW,13.5,wingD,'brick');box(wingXc,13.5,wingZ0+wingD/2,wingW,.4,wingD,'slate');
  const z=front+.06;
  for(const y of [.1,5.1,9.3,13.3])box(0,y,z,width,.25,.4,'stone');for(let i=0;i<6;i++){let x=(i-2.5)*width*.15;win(x,.5,z,2.1,3.8,true);win(x,5.6,z,2.05,3);win(x,9.8,z,2.05,2.5);}
  box(0,13.6,z,width+.4,.35,.7,'white');text('KLEINE KOMEDIE',0,4.3,z+.45,.22,'red');
  for(const x of [-width*.29,0,width*.29]){box(x,3.4,z+.5,2.8,.15,1.6,'glass');box(x,3.5,z+.5,2.9,.09,1.7,'frame');}
 }else if(id==='de-balie'){
  // Former Huis van Bewaring court building (1890s Dutch Renaissance Revival). Lane landmark-r6-20261202 re-laid the front
  // from the rectified data.amsterdam.nl panoramas (CC BY 4.0; artifacts/landmark-tone3/fronts/de-balie2, 50 px/m on the
  // BAG front 0363100012168684, ground ~0.5 m above the crop datum): red-brown brick, two tall storeys over a basement,
  // a 5-bay centre block (bays 3.65 m apart on the photo's 18.9 m) between two 6.6 m pavilions with stepped gables.
  // Every window is RECTANGULAR (stone surround, stone mullion and transom: two lights in the centre bays, three in the
  // pavilions) under a segmental brick relieving arch with stone voussoirs and keystone; the pavilion arches are wider
  // and fuller. Stone bands at the basement top and under the upper windows, a bracketed cornice at 12.1-12.4 m, a steep
  // slate mansard with three pointed dormers and chimneys, a pedimented central portal. Measured heights (ground-relative):
  // ground windows 2.3-5.5, upper 7.1-10.3, centre arches to 6.2 / 10.9, pavilion arches to 11.5, gable apex ~18.7.
  // Before this lane the builder drew round-headed dark holes and a 10.6 m eave (the photo's cornice is at 12.3 m).
  // Walls and gables were `stone` until lane landmark-tone3-20261202, now `brick`.
  const wd=width*.98,zf=depth*.49,eave=12.3,s='stone' as C,brick='brick' as C,pane='glass' as C;
  // Extruded brick body following the stepped BAG rear (0363100012168684) so the rear-left notch stays clear of
  // max-euwe-centrum while preserving the full front (tz=+zf) and SE side wall (tx=-wd/2, tz=-4..+zf).
  // Shape coords (tx, -tz) rotated by -PI/2 around X map (tx, -tz, 0..eave) -> (tx, 0..eave, tz).
  {const planPts:[number,number][]=[[-wd/2,zf],[wd/2,zf],[wd/2,-21.7],[2.8,-17.0],[2.5,-13.6],[-1.4,-13.6],[-1.7,-9.8],[-5.8,-9.8],[-6.0,-6.2],[-12.7,-6.2],[-14.3,-5.4],[-wd/2,-3.8]];
   const sh=new T.Shape(planPts.map(([px,pz])=>new T.Vector2(px,-pz)));
   const bodyG=new T.ExtrudeGeometry(sh,{depth:eave,bevelEnabled:false});bodyG.rotateX(-Math.PI/2);add(bodyG,brick,0,0,0);
   const capG=new T.ExtrudeGeometry(sh,{depth:.15,bevelEnabled:false});capG.rotateX(-Math.PI/2);add(capG,'slate',0,eave,0);}
  // Pavilions project 0.25 m; their wall runs up to the gable foot.
  for(const x of [-13.2,13.2])box(x,0,zf+.12,6.6,eave+.4,.25,brick);
  const zw=(x:number)=>Math.abs(x)>9.8?zf+.25:zf;
  // Plinth (basement) with barred basement lights, water-table band, sill band under the upper storey, cornice.
  box(0,0,zf+.2,wd+.1,1.9,.4,'concrete');box(0,1.9,zf+.28,wd+.2,.22,.44,s);
  box(0,6.75,zf+.33,wd+.3,.24,.32,s);
  // Cornice: frieze, modillions, corona.
  box(0,eave-.55,zf+.2,19.8,.3,.4,s);for(let x=-9.5;x<=9.5;x+=.95)box(x,eave-.25,zf+.33,.16,.22,.42,s);box(0,eave-.03,zf+.32,19.3,.34,.7,s);
  for(const x of [-13.2,13.2])box(x,eave-.1,zf+.4,7.1,.5,.5,s);
  // Roof: pavilion gable roofs run back within their respective wings (left stops at tz=-4.5, right at tz=-19.5);
  // the centre block carries a steep slate mansard stopping at tz=-6.6 so no roof overhangs the rear-left notch.
  for(const [x,zRear] of [[-13.2,-4.0],[13.2,-19.5]] as const){const g=new T.Shape(),rLen=zf-zRear;g.moveTo(-3.3,0);g.lineTo(3.3,0);g.lineTo(0,6.1);g.closePath();add(new T.ExtrudeGeometry(g,{depth:rLen,bevelEnabled:false}),'slate',x,eave,zRear);}
  {const mRear=-6.2,mLen=zf-mRear,hh=mLen/2,p=new T.Shape();p.moveTo(-hh,0);p.lineTo(hh,0);p.lineTo(hh-2.3,3.8);p.lineTo(-hh+2.3,3.8);p.closePath();const g=new T.ExtrudeGeometry(p,{depth:19.8,bevelEnabled:false});g.translate(0,0,-9.9);g.rotateY(Math.PI/2);add(g,'slate',0,eave,(zf+mRear)/2);}
  // A segmental relieving arch ring (stone-edged brick on the photo) with voussoir blocks and a keystone.
  const ring=(x:number,y:number,z:number,span:number,rise:number,t:number)=>{const R=(span*span/4+rise*rise)/(2*rise),cy=rise-R,th=Math.asin(Math.min(1,(span/2)/R)),a0=Math.PI/2-th,a1=Math.PI/2+th,sh=new T.Shape();
   sh.moveTo(Math.cos(a0)*R,cy+Math.sin(a0)*R);sh.absarc(0,cy,R,a0,a1,false);sh.lineTo(Math.cos(a1)*(R-t),cy+Math.sin(a1)*(R-t));sh.absarc(0,cy,R-t,a1,a0,true);sh.closePath();
   add(new T.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false,curveSegments:10}),brick,x,y,z);
   for(let k=0;k<=6;k++){const a=a0+(a1-a0)*k/6,g=new T.BoxGeometry(k===3?.34:.22,t+(k===3?.22:.08),.22);g.rotateZ(a-Math.PI/2);add(g,s,x+Math.cos(a)*(R-t/2),y+cy+Math.sin(a)*(R-t/2),z+.07);}};
  // A rectangular mullioned window: stone surround, dark-glass lights, stone mullions and transom, stone sill and lintel.
  const window=(x:number,y0:number,y1:number,w:number,lights:number,z:number)=>{const h=y1-y0,tr=y1-h*.3;
   box(x,y0,z+.04,w,h,.06,pane);for(const sg of [-1,1])box(x+sg*(w/2+.08),y0-.08,z+.08,.16,h+.2,.16,s);
   for(let k=1;k<lights;k++)box(x-w/2+w*k/lights,y0,z+.18,.12,h,.1,s);box(x,tr,z+.18,w,.12,.1,s);
   if(y0<6)box(x,y0-.2,z+.08,w+.5,.14,.32,s);box(x,y1+.05,z+.08,w+.55,.2,.24,s);};
  const bays=[-7.6,-3.8,0,3.8,7.6];
  for(const x of bays){
   window(x,7.1,10.3,2.0,2,zf+.02);ring(x,10.25,zf+.02,2.5,.62,.42);
   if(x!==0){window(x,2.3,5.5,2.0,2,zf+.02);ring(x,5.55,zf+.02,2.5,.6,.42);box(x,.45,zf+.42,1.4,.55,.1,'dark');}}
  for(const x of [-13.2,13.2]){const z=zw(x)+.02;
   window(x,7.1,10.3,3.0,3,z);ring(x,10.3,z,3.6,.95,.5);
   window(x,2.3,5.5,3.0,3,z);ring(x,5.55,z,3.6,.9,.5);box(x,.45,zf+.42,2.4,.55,.1,'dark');}
  // Wall anchors (the dark wrought-iron fleurs between the bays at both arch levels).
  for(const x of [-11.6,-9.5,-5.7,-1.9,1.9,5.7,9.5,11.6])for(const y of [6.2,10.95]){box(x,y,zw(x)+.04,.1,.55,.06,'dark');box(x,y+.2,zw(x)+.04,.38,.1,.06,'dark');}
  // Central portal: pilasters, entablature with the name plate, pediment; arched door in the stone frame.
  box(0,0,zf+.3,3.4,4.6,.5,s);arch(0,.0,zf+.56,1.9,3.7,'dark');for(const x of [-1.3,1.3])box(x,0,zf+.58,.4,4.6,.2,s);
  box(0,4.6,zf+.35,3.6,.65,.8,s);box(0,4.7,zf+.76,2.8,.42,.06,'dark');text('DE BALIE',0,4.72,zf+.8,.07,'white');box(0,5.25,zf+.35,3.9,.18,.85,s);gable(0,5.43,zf+.5,3.9,1.1,.6,s);
  // Stepped Dutch-Renaissance gables above the pavilions (apex ~6.3 m over the eave, stone copings on each step).
  for(const x of [-13.2,13.2]){const z=zw(x),g=new T.Shape(),pts:[number,number][]=[[3.3,0],[3.3,.9],[2.7,1.5],[2.7,2.5],[2.0,3.1],[2.0,4.0],[1.3,4.6],[1.3,5.4],[.6,5.9],[.6,6.3],[0,6.6]];
   g.moveTo(3.3,0);for(const [px,py] of pts.slice(1))g.lineTo(px,py);for(const [px,py] of pts.slice(1,-1).reverse())g.lineTo(-px,py);g.lineTo(-3.3,0);g.closePath();
   add(new T.ExtrudeGeometry(g,{depth:.7,bevelEnabled:false}),brick,x,eave,z-.45);
   for(let k=1;k<pts.length-1;k+=2)for(const sg of [1,-1]){const [px,py]=pts[k];box(x+sg*(px-.3),eave+py-.12,z+.27,.75,.2,.16,s);}
   window(x,eave+.75,eave+2.25,1.0,2,z+.27);
   add(new T.CylinderGeometry(.42,.42,.12,12).rotateX(Math.PI/2),s,x,eave+3.4,z+.3);
   box(x,eave+6.5,z-.1,.4,1.3,.4,s);box(x,eave+7.8,z-.1,.08,1.0,.08,'dark');}
  // Three pointed dormers on the mansard and the chimney stacks.
  for(const x of [-5.4,0,5.4]){const z=zf-1.1;box(x,eave+.8,z,1.3,1.6,1.1,s);box(x,eave+1.05,z+.56,.75,1.1,.08,pane);gable(x,eave+2.4,z,1.5,1.1,1.2,'slate');}
  for(const x of [-7.2,-1.3,1.8,7.9])box(x,eave+2.6,zf-3.6,.6,2.2,.6,brick);
  // SE side on the Max Euweplein passage, seen through the Homo Sapiens colonnade (lane landmark-r6-20261202, David's
  // review 2026-12-02: "blank sloping brick wall"). Rectified onto the BAG side 0363100012168684 (RD 120674.22,486238.60
  // -> 120657.75,486231.26, facing 156; artifacts/landmark-r6/fronts2/debalie-se: 2025-07-14 _02108, 2024-12-11
  // Track09_Sphere_00224, 2022-04-26 _002545_pano_0000_000038, 2022-12-14 _002857_pano_0005_000066, 30-35 deg oblique):
  // behind the 1 m pavilion return, a white-plastered wall to ~8.6 m from the front corner, then the red-brown brick wing
  // with two rows of tall segmental-headed sash windows in white frames, axes ~9.6 / 13.0 / 15.6 m back, lower lights
  // ~2.0-5.9 m, upper ~7.6-11.2 m. The fitted box runs deeper than the 18 m BAG side; the rest stays plain brick.
  {const sx=-wd/2,face=(g:T.BufferGeometry,c:C,dz:number,y:number,out:number)=>{g.rotateY(-Math.PI/2);add(g,c,sx-out,y,zf-dz);};
   box(sx-.06,0,zf-1.0-3.8,.12,eave-.3,7.6,'white');
   const seg=(w:number,h:number)=>{const sh=new T.Shape(),rise=w*.18,R=(w*w/4+rise*rise)/(2*rise),th=Math.asin(Math.min(1,(w/2)/R));
    sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h-rise);sh.absarc(0,h-rise-(R-rise),R,Math.PI/2-th,Math.PI/2+th,false);sh.closePath();return sh;};
   for(const d of [9.6,13.0,15.6])for(const [y0,y1] of [[2.0,5.9],[7.6,11.2]]){const w=1.3,h=y1-y0;
    face(new T.ExtrudeGeometry(seg(w+.36,h+.24),{depth:.06,bevelEnabled:false,curveSegments:6}),brick,d,y0-.12,.005);
    face(new T.ExtrudeGeometry(seg(w+.16,h+.1),{depth:.06,bevelEnabled:false,curveSegments:6}),'white',d,y0-.05,.065);
    face(new T.ExtrudeGeometry(seg(w,h),{depth:.08,bevelEnabled:false,curveSegments:6}),pane,d,y0,.125);
    box(sx-.229,y0,zf-d,.05,h-w*.18,.07,'white');box(sx-.229,y0+h*.48,zf-d,.05,.07,w,'white');box(sx-.16,y0-.18,zf-d,.32,.12,w+.3,s);}
  }
 }else throw new Error(`No theatre builder for ${id}`);
}
