import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
/** Original cinema architecture (Pathe City). Tuschinski moved to tuschinski-builder.ts (2026-12-01). */
export function buildCinemaPalaceLandmark(id:string,w:number,d:number,b:BuildingTools){
 const {add,box,sign}=b;
 if(id==='pathe-city'){
  const front=d/2;box(0,0,0,w*.97,17.8,d*.97,'stone');box(0,17.8,0,w*.98,.3,d*.98,'slate');box(-w*.08,18.1,-d*.17,w*.64,5.3,d*.5,'stone');box(-w*.08,23.4,-d*.17,w*.65,.35,d*.51,'slate');
  // Asymmetric tall theatre tower, vertical light strips and glazed spiral stair.
  const tx=w*.36;box(tx,0,front-4.1,w*.16,31.1,7.3,'stone');box(tx,31.1,front-4.1,w*.17,.4,7.5,'slate');for(let x=tx-w*.065;x<=tx+w*.07;x+=w*.033)box(x,5.5,front-.35,.22,23,.16,'white');
  add(new T.CylinderGeometry(1.45,1.45,25.1,16),'glass',tx+w*.075,17.05,front-.3);for(let y=5.2;y<=29.5;y+=1.7){add(new T.CylinderGeometry(1.5,1.5,.13,16),'frame',tx+w*.075,y,front-.3);}for(let i=0;i<12;i++){let a=i*Math.PI/6;box(tx+w*.075+1.48*Math.sin(a),4.5,front-.3+1.48*Math.cos(a),.08,25.1,.08,'frame');}
  // Left glazed lightwell and horizontal foyer strip frame the broad blank sign wall.
  box(-w*.3,1,front+.04,w*.14,16.2,.2,'glass');for(let x=-w*.36;x<-w*.23;x+=.6)box(x,1,front+.18,.08,16.2,.08,'frame');for(let y=2;y<17;y+=1.8)box(-w*.3,y,front+.18,w*.14,.08,.08,'frame');
  const sx=w*.015,sw=w*.45;box(sx,0,front+.04,sw,3.3,.22,'glass');for(let x=sx-sw/2;x<=sx+sw/2;x+=2.4)box(x,0,front+.2,.12,3.3,.08,'frame');
  sign('CITY',sx,13.8,front+.16,.62,'dark');sign('THEATER',sx,12.15,front+.16,.23,'dark');box(sx,6.3,front+.2,sw*.95,4.4,.28,'slate');box(sx,6.6,front+.38,sw*.9,3.8,.1,'glass');box(sx,3.6,front+.65,sw+.8,.35,1.45,'slate');sign('PATHE',sx,3.95,front+1.43,.27,'gold');
  for(const x of [-w*.43,-w*.15])for(const y of [4.2,8.5,12.8])box(x,y,front+.13,w*.1,2,.15,'glass');
 }else throw new Error(`No cinema palace builder for ${id}`);
}
