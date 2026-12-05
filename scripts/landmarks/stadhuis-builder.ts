import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './stadhuis-footprints.json';
import {openTopPrism,upwardRoofPlane} from './house-geometry';
import {openingBlocked,wallRunOpenings,type OpeningRow,type XZ} from '../../src/canalRecall/landmarks/wallRunOpenings';
type Colour=Parameters<BuildingTools['add']>[1];
/**
 * Stopera storey and bay rhythm (2026-12-05, from Commons photos: Zwanenburgwal/Staalstraat view ESE, Waterlooplein view W,
 * Amstel view E, Stadhuis Amsterdam 29668542343). The pale office wings carry a dense grid of paired lights (about 2.6 m
 * bays, 1.9 m openings with a central bar, 3.3 m storeys); the brick wings have narrow office windows at about 1.4 m over
 * a ground storey of wide glazed bays. One grid per straight wall (wallRunOpenings), openings set 25 cm into the wall.
 * Lean skin for the 500 KB / 40k-triangle landmark budget (check-manual-landmarks): head soffits and sills as one strip
 * per row per run, glazing bars as 4-triangle wedges, 8-bit normals (58.4k -> 38.1k triangles, 714 -> 417 KB, 2026-12-05).
 */
function stoperaRows(stone:boolean,base:number,top:number):OpeningRow[]{
 const rows:OpeningRow[]=[];
 if(stone){for(let s=base+1;s+1.9<=top-1.1;s+=3.3)rows.push({sill:s,head:s+1.9,bay:2.6,width:1.9,mullions:1});return rows;}
 // raised brick parts of only 3 m (the stepped rings round the auditorium) keep one row, as the photos show
 let s=base+.9;
 if(base<.5&&top>=4.8){rows.push({sill:.9,head:3.3,bay:2.8,width:2.3,mullions:2,transom:.72});s=4.4+1;}
 for(;s+1.5<=top-.6;s+=3.4)rows.push({sill:s,head:s+1.5,bay:1.4,width:.95});
 return rows;
}
/** 'flat' builds the lod1 source (build-manual-landmarks LOD1_SOURCE_IDS): openings as glass quads, no reveals. */
let openingsMode:'reveal'|'flat'='reveal';
export function setStoperaOpeningsMode(mode:'reveal'|'flat'){openingsMode=mode;}
/** Original native Stopera. Recorded part footprints own all roofs and raised volumes. */
export function buildStadhuis(_w:number,_d:number,b:BuildingTools){
 const {add,box}=b;
 const parts=source.parts;
 function shape(rings:number[][][]){const s=new T.Shape(rings[0].map(p=>new T.Vector2(p[0],p[1])));for(const r of rings.slice(1))s.holes.push(new T.Path(r.map(p=>new T.Vector2(p[0],p[1]))));return s;}
 function mesh(v:number[],colour:Colour){if(!v.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();add(g,colour);}
 function inside(x:number,z:number,r:number[][]){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const p=r[i],q=r[j];if((p[1]>z)!==(q[1]>z)&&x<(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0])c=!c;}return c;}
 function occupies(part:typeof parts[number],x:number,z:number,y:number){const p=part.properties as Record<string,string>;return p['building:part']!=='roof'&&y>=Number(p.min_height||0)&&y<Number(p.height)&&part.localPolygons.some(poly=>inside(x,z,poly[0])&&!poly.slice(1).some(r=>inside(x,z,r)));}
 function solid(polys:number[][][][],base:number,top:number,colour:Colour){for(const poly of polys)add(openTopPrism(shape(poly),base,top),colour);}
 function flat(polys:number[][][][],top:number,colour:Colour){for(const poly of polys)add(upwardRoofPlane(shape(poly),top),colour);}
 function edges(r:number[][],fn:(x:number,z:number,length:number,a:number,nx:number,nz:number,p:number[],q:number[])=>void){const winding=Math.sign(r.slice(0,-1).reduce((s,p,i)=>s+p[0]*r[i+1][1]-r[i+1][0]*p[1],0));for(let i=0;i<r.length-1;i++){const p=r[i],q=r[i+1],dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz);if(length<.06)continue;const a=-Math.atan2(dz,dx)+(winding>0?Math.PI:0);fn((p[0]+q[0])/2,(p[1]+q[1])/2,length,a,Math.sin(a),Math.cos(a),p,q);}}
 function band(r:number[][],y:number,h:number,depth:number,c:Colour){edges(r,(x,z,l,a)=>box(x,y,z,l,h,depth,c,a));}
 for(const part of parts){const p=part.properties as Record<string,string>,top=Number(p.height),base=Number(p.min_height||0),roofOnly=p['building:part']==='roof';
  const colour:Colour=p['building:material']==='glass'?'glass':['w751559664','w751573304','w751559663','w751567320','w751559654'].includes(part.osmId)?'stone':'brick';
  // Pale and brick wings: one window grid per straight wall, set in a reveal (the mass stands back by the reveal depth).
  if(!roofOnly&&colour!=='glass'&&part.osmId!=='w751573304'){
   for(const poly of part.localPolygons){const ring=poly[0] as XZ[];
    // the glazed internal street and the flat glass canopy: no opening reaching up into their roof (it would read as buried glass)
    const underCanopy=(o:{p0:XZ;p1:XZ;sill:number;head:number;normal:XZ})=>parts.some(c=>{const q=c.properties as Record<string,string>;if(q['building:part']!=='roof')return false;
     const low=q['roof:shape']==='gabled'?4.8:Number(q.height)-.3,high=q['roof:shape']==='gabled'?7:Number(q.height);if(!(o.head>low&&o.sill<high+.3))return false;
     return [o.p0,o.p1].some(p=>c.localPolygons.some(pl=>inside(p[0]+o.normal[0]*.5,p[1]+o.normal[1]*.5,pl[0])));});
    const res=wallRunOpenings(ring,base,top,{rows:stoperaRows(colour==='stone',base,top),mode:openingsMode,flatOffset:.05,flatGroup:2,reveal:.25,glassGap:.09,endClear:.45,kinkClear:.3,minRun:1.9,bar:{width:.07,depth:.05},revealStrips:true,bars:"wedge"},
     {skip:o=>underCanopy(o)||openingBlocked(o,(x,z,y)=>parts.some(q=>q!==part&&occupies(q,x,z,y)))});
    // (a part standing in front of any height of the opening would cover the glass)
    const mass=[res.massRing.map(p=>[p[0],p[1]])];
    solid([mass],base,top,colour);flat([mass],top,'slate');
    mesh(res.wall,colour);mesh(res.glass,'glass');mesh(res.frame,'frame');mesh(res.sill,colour==='stone'?'frame':'stone');
    band(ring,top-.22,.17,.28,'stone'); // coping top 5 cm under the roof plane (zfight-audit 2026-10-13)
   }
   continue;
  }
  if(!roofOnly){solid(part.localPolygons,base,top,colour);flat(part.localPolygons,top,'slate');}
  else if(p['roof:shape']==='gabled'){
   // The narrow surveyed glazed internal street is a canopy, never a solid wall.
   const roof=source.glazedStreetRoof;const height=(x:number,z:number)=>5+2*Math.max(0,1-Math.abs(x*roof.normal[0]+z*roof.normal[1]-roof.mid)/roof.halfSpan);
   for(const poly of roof.splitPolygons){const g=upwardRoofPlane(shape(poly)),pos=g.getAttribute('position');for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setXYZ(i,x,height(x,z),z);}g.computeVertexNormals();add(g,'glass');}
   for(const poly of part.localPolygons)band(poly[0],4.85,.125,.18,'frame');
  }else {flat(part.localPolygons,top,'glass');for(const poly of part.localPolygons)band(poly[0],top-.15,.125,.18,'frame');}
  if(roofOnly)continue;
  for(const poly of part.localPolygons){const ring=poly[0];
   // On elevated parts, the source min-height is retained: no infill to ground.
   band(ring,top-.22,.17,.28,colour==='glass'?'frame':'stone'); // coping top 5 cm under the roof plane (2.5 cm z-fought from the air, zfight-audit 2026-10-13)
   edges(ring,(x,z,length,a,nx,nz,p0,p1)=>{
    if(length<1.2)return;
    const count=Math.max(1,Math.floor(length/(part.osmId==='w751573304'?3.2:3.6)));
    for(let j=0;j<count;j++){const t=(j+.5)/count,xx=p0[0]+(p1[0]-p0[0])*t,zz=p0[1]+(p1[1]-p0[1])*t;
     // a foyer edge 0.5 m from a neighbour's wall is a slot, not a facade: no panes in it at any height (the low brick
     // block beside the foyer, x -30..-17 z 13..32, 2026-12-05: its 8 upper panes read as hanging past the wall edge)
     const slot=part.osmId==='w751573304'&&parts.some(o=>o!==part&&(o.properties as Record<string,string>)['building:part']!=='roof'&&o.localPolygons.some(pl=>inside(xx+nx*.8,zz+nz*.8,pl[0])));
     for(let y=Math.max(base+.8,1.2);y<top-1.6;y+=3.4){if(slot||parts.some(o=>o!==part&&occupies(o,xx+nx*.5,zz+nz*.5,y+1)))continue;
      const foyer=part.osmId==='w751573304';if(foyer&&y>1.3&&y<6)continue; // the foyer's first pane is 4.8 m tall: a second pane from 4.6 m z-fought it
      const h=foyer&&y<6?Math.min(4.8,top-y-1):1.9,w=Math.min(foyer?length/count*.77:2,length/count*.74),paneX=xx+nx*.16,paneZ=zz+nz*.16;
      box(paneX,y,paneZ,w,h,.13,'glass',a);if(foyer||colour==='glass'){box(xx+nx*.27,y,zz+nz*.27,.09,h,.12,'frame',a);box(xx+nx*.27,y+h*.55,zz+nz*.27,w,.09,.12,'frame',a);}
      if(foyer){box(xx+nx*.1,y-.15,zz+nz*.1,length/count*.94,.24,.2,'stone',a);}
     }
    }
    if(part.osmId==='w751573304'&&nz>.1&&!parts.some(o=>o!==part&&occupies(o,x+nx*.5,z+nz*.5,3))){box(x+nx*.1,0,z+nz*.1,Math.min(.7,length),top,.45,'stone',a);}
   });
  }
 }
 // Brick auditorium's actual curved parapet stays on its own recorded footprint.
 const auditorium=parts.find(p=>p.osmId==='w751559659')!;for(const poly of auditorium.localPolygons){band(poly[0],14.1,.16,.25,'stone');}
}
