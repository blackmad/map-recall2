import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import specs from './artis-entry-specs.json';
import sources from './artis-entry-footprints.json';
type C=Parameters<BuildingTools['add']>[1];
/** The restored Ledenlokalen and its separate historic zoo gate: no zoo-wide ground slab. */
export function buildArtisEntryLandmark(id:string,_w:number,_d:number,b:BuildingTools){
 const {add,box}=b,s=specs.find(s=>s.id===id)!,source=sources.find(s=>s.id===id)!,a=s.surveyed.anchor,h=209*Math.PI/180;
 const coord=([lng,lat]:number[])=>{const e=(lng-a[0])*111320*Math.cos(a[1]*Math.PI/180),n=(lat-a[1])*110540;return new T.Vector2(e*Math.sin(h)+n*Math.cos(h),e*Math.cos(h)-n*Math.sin(h));};
 const rings=source.parts.map(p=>p.polygons[0][0].map(coord));
 const body=(r:T.Vector2[],height:number,c:C)=>{const g=new T.ExtrudeGeometry(new T.Shape(r),{depth:height,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,height,0);add(g,c);};
 const roof=(x:number,z:number,w:number,d:number,y:number,rise:number,c:C)=>{const turn=d>w;if(turn)[w,d]=[d,w];const v=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],ridge=Math.max(0,(w-d)/2),pos:number[]=[];const pt=(xx:number,yy:number,zz:number)=>[x+(turn?zz:xx),yy,z+(turn?xx:zz)];const tri=(a:number[],b:number[],c:number[])=>pos.push(...a,...b,...c);const p=v.map(([xx,zz])=>pt(xx,y,zz)),l=pt(-ridge,y+rise,0),r=pt(ridge,y+rise,0);tri(p[0],p[1],r);tri(p[0],r,l);tri(p[1],p[2],r);tri(p[2],p[3],l);tri(p[2],l,r);tri(p[3],p[0],l);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();add(g,c);};
 const arch=(x:number,y:number,z:number,w:number,hh:number,c:C)=>{const r=w/2,sh=new T.Shape();sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,hh-r);sh.absarc(0,hh-r,r,0,Math.PI,false);sh.closePath();add(new T.ShapeGeometry(sh),c,x,y,z);};
 if(id==='artis-entrance'){
  const centres=rings.map(r=>{const xs=r.map(p=>p.x),zs=r.map(p=>p.y);return {x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};}).sort((a,b)=>a.x-b.x);
  for(let i=0;i<rings.length;i++){const r=rings[i],xs=r.map(p=>p.x),zs=r.map(p=>p.y),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2,w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);body(r,4.25,'white');roof(x,z,w+.25,d+.25,4.4,.45,'slate');for(const y of [.08,.65,3.95,4.15])box(x,y,z+d/2,w+.15,.13,.24,'stone');arch(x,.8,z+d/2+.08,w*.62,2.75,'dark');box(x,.75,z+d/2+.14,w*.66,.13,.18,'stone');}
  const l=centres[0],r=centres[1],z=(l.z+r.z)/2+1.6,pl=l.x+l.w/2+1.0,pr=r.x-r.w/2-1.0;
  // Open iron gate: slender bars and leaf panels leave the entrance axis permeable.
  for(const x of [pl,pr]){box(x,0,z,.65,4.55,.65,'dark');box(x,4.4,z,.95,.2,.95,'stone');
   add(new T.IcosahedronGeometry(.25,0),'gold',x,5.05,z);add(new T.ConeGeometry(.26,.55,6),'gold',x,4.8,z);
   const wing=new T.BufferGeometry();wing.setAttribute('position',new T.Float32BufferAttribute([x,5.2,z,x-.9,5.55,z,x-.6,4.85,z,x,5.2,z,x+.9,5.55,z,x+.6,4.85,z],3));wing.computeVertexNormals();add(wing,'gold');add(new T.IcosahedronGeometry(.12,0),'gold',x,5.37,z+.15);
   for(let y=.7;y<3.7;y+=.55)add(new T.IcosahedronGeometry(.12,0),'gold',x,y,z+.36);
  }
  const gate=(left:number,right:number)=>{for(let x=left;x<=right;x+=.24){box(x,0,z,.045,2.85,.045,'dark');add(new T.ConeGeometry(.075,.25,5),'gold',x,3.0,z);}for(const y of [.55,1.85,2.7])box((left+right)/2,y,z,right-left,.075,.075,'dark');};
  gate(pl,pl+2.2);gate(pr-2.2,pr);for(const side of [-1,1])gate(side<0?l.x-l.w/2-3.5:r.x+r.w/2,side<0?l.x-l.w/2:r.x+r.w/2+3.5);
 }else throw new Error(`No ARTIS entry builder for ${id}`);
}
