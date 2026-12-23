import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildMocoMuseum} from './moco-museum-builder';

/** Four original house-museum models. Width is the actual street-facing
 * frontage; depth follows the OSM plot, including Anne Frank's rear annex.
 * Photo references define architectural detail, never texture or geometry. */
export function buildHouseMuseumLandmark(id:string,w:number,d:number,b:BuildingTools){
 if(id==='moco-museum'){buildMocoMuseum(b);return;}
 const {box,add,prism,hip,sign,window}=b;
 function sash(x:number,y:number,z:number,width:number,height:number,c:'white'|'stone'='white'){
  box(x,y-.12,z,width+.27,height+.25,.2,c);box(x,y,z+.13,width,height,.12,'glass');
  for(let u of [-width/4,0,width/4])box(x+u,y,z+.23,.065,height,.07,c);
  for(let v of [height*.33,height*.66])box(x,y+v,z+.24,width,.065,.08,c);
 }
 function stairs(x:number,z:number,width:number,height:number){for(let i=0;i<5;i++)box(x,i*height/5,z+(4-i)*.38,width,height/5,.44,'stone');}
 function statue(x:number,y:number,z:number){
  box(x,y,z,.7,.4,.7,'stone');add(new T.CylinderGeometry(.2,.33,1.35,6),'stone',x,y+1.03,z);
  add(new T.IcosahedronGeometry(.22,0),'stone',x,y+1.92,z);
  box(x-.3,y+.95,z,.18,.8,.22,'stone',.25);box(x+.3,y+1.2,z,.18,.6,.22,'stone',-.4);
 }
 if(id==='museum-van-loon'){
  box(0,0,0,w,14.7,d,'brick');box(0,0,d/2-.1,w,14.7,.4,'stone');
  hip(0,14.7,0,w,d,3.7,'slate');
  const front=d/2+.12;
  for(let x of [-w*.36,-w*.18,0,w*.18,w*.36]){
   for(let y of [3.3,7.5,11.3])sash(x,y,front,1.35,2.55,'stone');
   box(x,14.5,front,.35,1.0,.55,'stone');
  }
  for(let x of [-w*.39,-w*.13,w*.13,w*.39])statue(x,15.5,front);
  for(let y of [2.4,6.6,10.5,14.1,15.3])box(0,y,front,w+.05,.23,.45,'stone');
  // Canal frontage is sandstone with five bays and statues on its balustrade.
  stairs(0,front+.3,2.5,1.6);window(0,1.6,front+.23,1.8,4.1);box(0,6.1,front+.7,2.8,.2,1.4,'stone');
  for(let x of [-1.3,1.3])box(x,6.3,front+1.3,.12,.9,.12,'dark');box(0,7.2,front+1.3,2.8,.1,.1,'dark');
  for(let x of [-w*.26,w*.26]){box(x,15.7,0,1.1,3.2,1.1,'brick');box(x,18.9,0,1.4,.3,1.4,'stone');}
  // The garden-side elevation has the distinct blue niches and classical portal.
  box(0,0,-d/2-.1,w,9.6,.35,'white');
  for(let x of [-w*.28,w*.28]){box(x,2.2,-d/2-.35,1.6,3.9,.13,'blue');statue(x,2.35,-d/2-.48);}
  for(let x of [-w*.16,w*.16])box(x,1.5,-d/2-.35,.35,6,.45,'stone');
  prism(0,7.5,-d/2-.2,w*.45,.6,1.7,'stone');box(0,1.5,-d/2-.4,1.8,4.6,.13,'dark');
 }else throw Error(`Unknown house museum ${id}`);
}
