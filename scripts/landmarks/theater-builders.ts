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
 }else throw new Error(`No theatre builder for ${id}`);
}
