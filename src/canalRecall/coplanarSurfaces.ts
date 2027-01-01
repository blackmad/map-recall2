// Geometric ownership, shared by the mesh builder and the offline conflict audit.
// Remove only the intersecting area; offsets cannot reliably separate shared walls.
import { SegmentGrid, cellKey } from './streetFronts.js';
export type WallFace = {x0:number;y0:number;x1:number;y1:number;len:number;nx:number;ny:number};
export type WallOwner = {id:string;minHeightM:number;heightM:number};
export type WallCut = {a0:number;a1:number;z0:number;z1:number;other:string};
const EPS = .002; // 2 mm: floating point noise, not a facade inset.
/**
 * Same-facing walls of two buildings this close to one plane stripe at game distance: depth
 * precision at 100 m+ is coarser than a few centimetres (a 0.35 m inset still striped on the
 * Muziekgebouw, 2026-09-29). OSM building:parts drawn twice and BAG/OSM footprints that overlap by
 * a sliver leave such pairs 5 mm to 0.3 m apart (Oosterdokseiland, issue #123, 2026-10-30).
 * The wall BEHIND the other one stands inside the front building's volume, so it is cut; the
 * front facade is never moved or dropped, so a real setback deeper than this keeps both walls.
 */
export const NEAR_COPLANAR_M = .5;
const NEAR_COS = Math.cos(2 * Math.PI / 180);
export function sharedWallCuts(groups: readonly {b:WallOwner;edges:readonly WallFace[]}[]): Map<WallFace,WallCut[]> {
  // Plain lists: a pair and four numbers per wall as objects were a tenth of all a far chunk throws away.
  const faces:WallFace[]=[],owners:WallOwner[]=[],ends:number[]=[];
  for(const {b,edges} of groups)for(const e of edges){faces.push(e);owners.push(b);ends.push(e.x0,e.y0,e.x1,e.y1);}
  const grid=new SegmentGrid(ends);
  const out=new Map<WallFace,WallCut[]>();
  // Faces by endpoint (1 mm), for the stepped-front test below.
  const pointKey=(x:number,y:number)=>`${Math.round(x*1000)},${Math.round(y*1000)}`;
  let points:Map<string,WallFace[]>|undefined;
  const facesAt=(k:string):readonly WallFace[]=>{
    if(!points){points=new Map();for(const e of faces)for(const p of [pointKey(e.x0,e.y0),pointKey(e.x1,e.y1)]){const l=points.get(p);if(l)l.push(e);else points.set(p,[e]);}}
    return points.get(k)??[];
  };
  /**
   * A near-coplanar f overlapping e only because a short face j steps from e's end out to f's end (a slanted jog in one
   * front, or a party-wall return between two): the stretch of e behind f is not inside f's volume but open to the
   * street between e, j and f, so cutting it opened a slit into the building (feedback 374b9ece "gap in wall",
   * 0363100012237230: 41.6 mm, full height). Keep e there.
   */
  const steppedOverlap=(e:WallFace,f:WallFace,t0:number,t1:number):boolean=>{
    const ends:Array<[number,number,number,number]>=[];
    if(t0>0&&t0<1)ends.push([f.x0,f.y0,t1>=1?e.x1:e.x0,t1>=1?e.y1:e.y0]);
    if(t1>0&&t1<1)ends.push([f.x1,f.y1,t0>=1?e.x1:e.x0,t0>=1?e.y1:e.y0]);
    return ends.some(([qx,qy,px,py])=>{const kq=pointKey(qx,qy),kp=pointKey(px,py);return facesAt(kq).some(j=>j!==e&&j!==f&&[pointKey(j.x0,j.y0),pointKey(j.x1,j.y1)].includes(kp));});
  };
  for(let ownIndex=0;ownIndex<faces.length;ownIndex++){
    const e=faces[ownIndex],b=owners[ownIndex];
    const ux=(e.x1-e.x0)/e.len,uy=(e.y1-e.y0)/e.len;
    for(const index of grid.near(Math.min(e.x0,e.x1)-EPS,Math.min(e.y0,e.y1)-EPS,Math.max(e.x0,e.x1)+EPS,Math.max(e.y0,e.y1)+EPS)){
      if(index===ownIndex)continue;
      const o=owners[index],f=faces[index];
      const z0=Math.max(b.minHeightM,o.minHeightM),z1=Math.min(b.heightM,o.heightM);if(z1-z0<=EPS)continue;
      const dot=e.nx*f.nx+e.ny*f.ny;
      const exact=Math.abs(dot)>=.999999&&Math.max(Math.abs((f.x0-e.x0)*e.nx+(f.y0-e.y0)*e.ny),Math.abs((f.x1-e.x0)*e.nx+(f.y1-e.y0)*e.ny))<=EPS;
      if(!exact&&dot<NEAR_COS)continue; // near-coplanar applies to same-facing walls only: back-to-back walls are unseen
      const t0=((f.x0-e.x0)*ux+(f.y0-e.y0)*uy)/e.len,t1=((f.x1-e.x0)*ux+(f.y1-e.y0)*uy)/e.len;
      const a0=Math.max(0,Math.min(t0,t1)),a1=Math.min(1,Math.max(t0,t1));if((a1-a0)*e.len<=EPS)continue;
      if(exact){
        // Opposite facing party walls are internal. Same facing walls keep the taller
        // owner, then the lexical id, independent of tile/worker arrival order.
        if(dot>0 && (b.heightM>o.heightM || b.heightM===o.heightM&&(b.id<o.id || b.id===o.id&&ownIndex<index)))continue;
      }else{
        // f's offset in front of e (along e's outward normal) at both ends of the shared stretch.
        const flen=f.len||Math.hypot(f.x1-f.x0,f.y1-f.y0);
        const offsetAt=(a:number)=>{const px=e.x0+(e.x1-e.x0)*a,py=e.y0+(e.y1-e.y0)*a;
          const s=Math.max(0,Math.min(1,((px-f.x0)*(f.x1-f.x0)+(py-f.y0)*(f.y1-f.y0))/(flen*flen)));
          return (f.x0+(f.x1-f.x0)*s-px)*e.nx+(f.y0+(f.y1-f.y0)*s-py)*e.ny;};
        const d0=offsetAt(a0),d1=offsetAt(a1);
        if(Math.max(Math.abs(d0),Math.abs(d1))>NEAR_COPLANAR_M)continue;
        const front=Math.min(d0,d1)>EPS,behind=Math.max(d0,d1)<-EPS;
        if(behind)continue; // e is the front facade: it stays, f is cut when f is visited
        // Crossing at a sliver angle: same tie-break as the exact case.
        if(!front && (b.heightM>o.heightM || b.heightM===o.heightM&&(b.id<o.id || b.id===o.id&&ownIndex<index)))continue;
        if(steppedOverlap(e,f,t0,t1))continue;
      }
      const cuts=out.get(e)??[];cuts.push({a0,a1,z0,z1,other:o.id});out.set(e,cuts);
    }
  }
  return out;
}
export type WallRect={along0:number;along1:number;z0:number;z1:number};
export function subtractWallCuts<T extends WallRect>(q:T,cuts:readonly WallCut[],slice:(q:T,r:WallRect)=>T):T[]{
  let pieces=[q];
  for(const c of cuts){
    pieces=pieces.flatMap(p=>{
      const a0=Math.max(p.along0,c.a0),a1=Math.min(p.along1,c.a1),z0=Math.max(p.z0,c.z0),z1=Math.min(p.z1,c.z1);
      if(a1-a0<1e-8||z1-z0<EPS)return[p];
      const out:T[]=[];
      const add=(l:number,r:number,b:number,t:number)=>{if(r-l>1e-8&&t-b>EPS)out.push(slice(p,{along0:l,along1:r,z0:b,z1:t}));};
      add(p.along0,a0,p.z0,p.z1);add(a1,p.along1,p.z0,p.z1);add(a0,a1,p.z0,z0);add(a0,a1,z1,p.z1);return out;
    });
  }
  return pieces;
}
export type Point2=[number,number];
export function polygonArea(p:readonly Point2[]):number {return Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;}
// Convex difference: each outside half-plane is retained once; the surviving
// inside polygon continues to the next edge. Both polygons must be CCW.
export function subtractConvex(subject:Point2[],clip:readonly Point2[]):Point2[][]{
  // Do not fragment a face merely because it crosses an extension of a clip
  // edge. Adjacent roof triangles routinely have overlapping bounding boxes.
  let intersection=subject;
  for(let i=0;i<clip.length && intersection.length>=3;i++) {
    const a=clip[i],b=clip[(i+1)%clip.length],out:Point2[]=[];
    const side=(p:Point2)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    for(let j=0;j<intersection.length;j++) {
      const p=intersection[j],q=intersection[(j+1)%intersection.length],dp=side(p),dq=side(q);
      if(dp>=0)out.push(p);
      if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
    }
    intersection=out;
  }
  if(intersection.length<3 || polygonArea(intersection)<1e-6)return [subject];
  let inside=subject;const kept:Point2[][]=[];
  for(let i=0;i<clip.length&&inside.length>=3;i++){
    const a=clip[i],b=clip[(i+1)%clip.length];
    const side=(p:Point2)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    const split=(positive:boolean)=>{
      const out:Point2[]=[];
      for(let j=0;j<inside.length;j++){
        const p=inside[j],q=inside[(j+1)%inside.length],dp=side(p),dq=side(q),pin=positive?dp>=-1e-8:dp<=1e-8,qin=positive?dq>=-1e-8:dq<=1e-8;
        if(pin)out.push(p);if(pin!==qin){const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
      }return out;
    };
    const outside=split(false),next=split(true);if(outside.length>=3&&polygonArea(outside)>1e-6)kept.push(outside);inside=next;
  }
  return kept;
}

type FlatTop={z:number;tri:Point2[];box:readonly number[];asked:number};
/** Flat triangles by height (2 mm) and 25 m cell, to find those a new one can overlap. Box: min x, min y, max x, max y. */
export class FlatTops{
  private readonly levels=new Map<number,Map<number|string,FlatTop[]>>();
  private asked=0;
  add(z:number,tri:Point2[],box:readonly number[]):void{
    const level=Math.floor(z/.002),top:FlatTop={z,tri,box,asked:0};
    let cells=this.levels.get(level);if(!cells)this.levels.set(level,cells=new Map());
    for(let x=Math.floor(box[0]/25);x<=Math.floor(box[2]/25);x++)for(let y=Math.floor(box[1]/25);y<=Math.floor(box[3]/25);y++){
      const key=cellKey(x,y),l=cells.get(key);if(l)l.push(top);else cells.set(key,[top]);
    }
  }
  /** Those within 2 mm of `z` whose boxes overlap `box`, each once, by cell, then height, then the order they came in. */
  over(z:number,box:readonly number[]):FlatTop[]{
    const out:FlatTop[]=[],level=Math.floor(z/.002),now=++this.asked;
    for(let x=Math.floor(box[0]/25);x<=Math.floor(box[2]/25);x++)for(let y=Math.floor(box[1]/25);y<=Math.floor(box[3]/25);y++){
      const key=cellKey(x,y);
      for(let d=-1;d<=1;d++){
        const list=this.levels.get(level+d)?.get(key);
        if(list)for(const o of list){
          if(o.asked===now)continue;o.asked=now;
          if(!(Math.abs(o.z-z)>.002||box[0]>=o.box[2]||box[2]<=o.box[0]||box[1]>=o.box[3]||box[3]<=o.box[1]))out.push(o);
        }
      }
    }
    return out;
  }
}
