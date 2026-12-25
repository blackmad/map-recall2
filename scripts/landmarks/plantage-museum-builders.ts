import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildHollandscheSchouwburg} from './hollandsche-schouwburg-builder';
import sources from './plantage-museum-footprints.json';
import specs from './plantage-museum-specs.json';
import {buildNationalHolocaustMuseum} from './national-holocaust-museum-builder';
type C=Parameters<BuildingTools['add']>[1];
/** Original 2024 museum and memorial architecture, aligned to current BAG outlines. */
export function buildPlantageMuseumLandmark(id:string,_w:number,_d:number,b:BuildingTools){
 if(id==='national-holocaust-museum'){buildNationalHolocaustMuseum(b);return;}
 const {add,box}=b,s=specs.find(s=>s.id===id)!,source=sources.find(s=>s.id===id)!,anchor=s.footprint.centre,h=(s.surveyed.northOffsetDegrees+90)*Math.PI/180;
 if(id==='hollandsche-schouwburg'){buildHollandscheSchouwburg(b);return;}
 const coord=([lng,lat]:number[])=>{const e=(lng-anchor[0])*111320*Math.cos(anchor[1]*Math.PI/180),n=(lat-anchor[1])*110540;return new T.Vector2(e*Math.sin(h)+n*Math.cos(h),e*Math.cos(h)-n*Math.sin(h));};
 const polys=source.parts.map(p=>p.polygons[0].map(r=>r.map(coord)));
 const shape=(rings:T.Vector2[][])=>{let sh=new T.Shape(rings[0]);for(const r of rings.slice(1))sh.holes.push(new T.Path(r));return sh;};
 const body=(rings:T.Vector2[][],height:number,c:C)=>{if(rings[0].length<3)return;let g=new T.ExtrudeGeometry(shape(rings),{depth:height,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,height,0);add(g,c);};
 const plane=(rings:T.Vector2[][],height:number,c:C)=>{let g=new T.ShapeGeometry(shape(rings));g.rotateX(Math.PI/2);add(g,c,0,height,0);};
 const clip=(r:T.Vector2[],axis:'x'|'y',value:number,more:boolean)=>{const out:T.Vector2[]=[];for(let i=0;i<r.length;i++){const a=r[i],q=r[(i+1)%r.length],ai=more?a[axis]>=value:a[axis]<=value,qi=more?q[axis]>=value:q[axis]<=value;if(ai)out.push(a.clone());if(ai!==qi)out.push(a.clone().lerp(q,(value-a[axis])/(q[axis]-a[axis])));}return out;};
 const region=(r:T.Vector2[],x0:number,x1:number,z0:number,z1:number)=>clip(clip(clip(clip(r,'x',x0,true),'x',x1,false),'y',z0,true),'y',z1,false);
 const sash=(x:number,y:number,z:number,w:number,hh:number)=>{box(x,y,z,w+.22,hh+.22,.18,'white');box(x,y+.11,z+.12,w,hh,.08,'glass');for(const dx of [-w*.33,0,w*.33])box(x+dx,y+.11,z+.18,.055,hh,.05,'frame');for(let yy=y+.6;yy<y+hh;yy+=.55)box(x,yy,z+.18,w,.055,.05,'frame');};
 const triangle=(x:number,y:number,z:number,w:number,rise:number,c:C)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([x-w/2,y,z,x+w/2,y,z,x,y+rise,z],3));g.computeVertexNormals();add(g,c);};
 const arch=(x:number,y:number,z:number,w:number,hh:number,c:C)=>{const r=w/2,sh=new T.Shape();sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,hh-r);sh.absarc(0,hh-r,r,0,Math.PI,false);sh.closePath();add(new T.ShapeGeometry(sh),c,x,y,z);};
 if(id==='hollandsche-schouwburg'){
 }else throw new Error(`No Plantage museum builder for ${id}`);
}
