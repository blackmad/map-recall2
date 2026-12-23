import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildHeHuaTemple} from './he-hua-temple-builder';
/** Original civic/religious silhouettes: +Z is the long frontage. Units are metres. */
export function buildCivicLandmark(id:string,w:number,d:number,b:BuildingTools){
 if(id==='he-hua-temple'){buildHeHuaTemple(b);return;}
 const {add,box,sign}=b;type C=Parameters<BuildingTools['add']>[1];
 function hipped(x:number,y:number,z:number,a:number,c:number,h:number,topX:number,topZ:number,colour:C){
  const v=[[-a/2,0,-c/2],[a/2,0,-c/2],[a/2,0,c/2],[-a/2,0,c/2],[-topX/2,h,-topZ/2],[topX/2,h,-topZ/2],[topX/2,h,topZ/2],[-topX/2,h,topZ/2]];
  const f=[0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0,4,7,6,4,6,5,0,1,2,0,2,3];const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(f.flatMap(i=>v[i]),3));g.computeVertexNormals();add(g,colour,x,y,z);
 }
 function arched(x:number,y:number,z:number,a:number,h:number,colour:C,angle=0){let s=new T.Shape();s.moveTo(-a/2,0);s.lineTo(a/2,0);s.lineTo(a/2,h-a/2);s.absarc(0,h-a/2,a/2,0,Math.PI,false);s.closePath();add(new T.ExtrudeGeometry(s,{depth:.15,bevelEnabled:false,curveSegments:7}),colour,x,y,z,angle);}
 function multiWindow(x:number,y:number,z:number,a:number,h:number,angle=0){
  function piece(u:number,v:number,z1:number,ww:number,hh:number,dd:number,c:C){const g=new T.BoxGeometry(ww,hh,dd);g.translate(u,v+hh/2,z1);add(g,c,x,y,z,angle);}
  piece(0,-.12,0,a+.35,h+.24,.16,'white');piece(0,0,.12,a,h,.13,'dark');for(let u=-a/2+a/4;u<a/2;u+=a/4)piece(u,0,.23,.08,h,.09,'white');for(let v=h/4;v<h;v+=h/4)piece(0,v,.23,a,.08,.09,'white');
 }
 function column(x:number,y:number,z:number,r:number,h:number){add(new T.CylinderGeometry(r*.85,r,h,12),'stone',x,y+h/2,z);box(x,y,z,r*2.8,.3,r*2.8,'stone');box(x,y+h-.3,z,r*2.8,.3,r*2.8,'stone');for(const dx of [-r*.9,r*.9])for(const dz of [-r*.9,r*.9])add(new T.IcosahedronGeometry(r*.4,0),'stone',x+dx,y+h-.05,z+dz);}
 function clock(x:number,y:number,z:number,r:number,angle=0){const disc=new T.CylinderGeometry(r,r,.16,24).rotateX(Math.PI/2);add(disc,'stone',x,y,z,angle);const face=new T.CylinderGeometry(r*.81,r*.81,.2,24).rotateX(Math.PI/2);add(face,'dark',x,y,z+.1,angle);for(let i=0;i<12;i++){const a=i*Math.PI/6;box(x+Math.sin(a)*r*.67,y+Math.cos(a)*r*.67-.055,z+.23,.065,.11,.06,'gold');}box(x,y,z+.3,.07,r*.65,.07,'gold');box(x,y-.03,z+.31,r*.52,.07,.07,'gold');}

 if(id==='amstelkerk'){
  // Wide low aisles surround the taller square nave. White clapboards and four
  // roof levels are the defining silhouette; there is no invented bell spire.
  const a=w*.97,c=d*.95;box(0,0,0,a,6.6,c,'white');hipped(0,6.6,0,a+.5,c+.5,4.1,a*.59,c*.61,'slate');box(0,10.7,0,a*.57,3.3,c*.59,'white');hipped(0,14,0,a*.61,c*.63,5.1,a*.19,c*.12,'slate');
  for(const side of [-1,1]){const z=side*c/2;for(let y=.5;y<6.6;y+=.44)box(0,y,z+.03*side,a,.045,.045,'stone');for(let x=-a*.4;x<a*.42;x+=5.1)multiWindow(x,1.3,z+side*.09,2.65,4.2,side>0?0:Math.PI);}
  for(const side of [-1,1]){const x=side*a/2;for(let y=.5;y<6.6;y+=.44)box(x,y,0,.045,.045,c,'stone');for(let z=-c*.35;z<c*.4;z+=5)multiWindow(x+side*.09,1.3,z,2.65,4.2,side>0?Math.PI/2:-Math.PI/2);}
  for(const x of [-a*.18,a*.18]){arched(x,11.1,c*.3+.03,2.6,2.5,'white');arched(x,11.25,c*.3+.2,2.25,2.2,'dark');}
  // Small brick canal-side entrance beneath its own dark hip roof.
  box(0,0,c/2-1,7.6,6.9,4.4,'brick');hipped(0,6.9,c/2-1,8,4.9,4.5,.15,.15,'slate');for(const x of [-2.5,0,2.5])multiWindow(x,3.8,c/2+1.28,1.4,2.3);box(0,0,c/2+1.35,2.7,3.2,.25,'stone');box(0,.1,c/2+1.55,2.1,2.8,.15,'dark');sign('AMSTELKERK',0,3.15,c/2+1.6,.09,'gold');box(0,19.1,0,.1,2.8,.1,'white');
 }else throw new Error(`No civic builder for ${id}`);
}
