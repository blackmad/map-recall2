import * as T from 'three';
/** An explicit aperture in native vertical walls; roofs and other planes remain intact. */
export interface NativeFacadeAperture {leftM:number;bottomM:number;widthM:number;heightM:number;depthM:number}
type Vertex={local:T.Vector3;attributes:Record<string,number[]>};
/** `allFaces` (#239): every vertical face inside the aperture's box is cut (a native jog's step face crossing a door
 * reveal's cavity drew a full-height sliver through it), not only those facing the street (a jog backing, a
 * solid prism standing across a door reveal's mouth). Absent = facade-facing faces only, byte-identical.
 * `tidy` (door reveals, buildingRecipe/doorReveal.ts): triangles wholly outside the aperture's box pass through
 * unsplit, and clipped pieces with a sub-millimetre edge are dropped, so the cut leaves no degenerate slivers for the
 * GLB audit. Absent = the original clipping, byte-identical.
 * `whole` (open retail bays, buildingRecipe/retailSlot.ts): a triangle that loses no area to the aperture passes through
 * whole even when its bounding box reaches into the box (an oblique party wall behind a bay's jamb was re-split along the
 * box planes, which re-cut the party trim's outline into an open loop off the party plane: Rokin 22-28, Wou 12-22).
 * The bands above and below the box are cut off before the sides (see `planes`). Absent = byte-identical. */
export function cutNativeFacadeAperture(geometry:T.BufferGeometry,nativeToFacade:T.Matrix4,a:NativeFacadeAperture,tidy=false,allFaces=false,whole=false):{geometry:T.BufferGeometry;removedAreaM2:number}{
 if(!Object.values(a).every(Number.isFinite)||a.widthM<=0||a.heightM<=0||a.depthM<=0||a.depthM>2)throw Error('Invalid native facade aperture');
 const position=geometry.getAttribute('position'),names=Object.keys(geometry.attributes),out:Record<string,number[]>={},index=geometry.index;
 for(const name of names)out[name]=[];
 const vertex=(i:number):Vertex=>({local:new T.Vector3(position.getX(i),position.getY(i),position.getZ(i)).applyMatrix4(nativeToFacade),attributes:Object.fromEntries(names.map(name=>{const attr=geometry.getAttribute(name);return[name,Array.from({length:attr.itemSize},(_,j)=>attr.getComponent(i,j))]}))});
 const lerp=(p:Vertex,q:Vertex,t:number):Vertex=>({local:p.local.clone().lerp(q.local,t),attributes:Object.fromEntries(names.map(name=>[name,p.attributes[name].map((v,j)=>v+(q.attributes[name][j]-v)*t)]))});
 const clip=(polygon:Vertex[],axis:'x'|'y'|'z',bound:number,inside:boolean,greater:boolean)=>{
  const result:Vertex[]=[];
  for(let i=0;i<polygon.length;i++){
   const p=polygon[i],q=polygon[(i+1)%polygon.length],dp=(p.local[axis]-bound)*(greater?1:-1),dq=(q.local[axis]-bound)*(greater?1:-1),pi=inside?dp>=0:dp<0,qi=inside?dq>=0:dq<0;
   if(pi)result.push(p);if(pi!==qi)result.push(lerp(p,q,dp/(dp-dq)));
  }return result;
 };
 const area=(p:Vertex,q:Vertex,r:Vertex)=>q.local.clone().sub(p.local).cross(r.local.clone().sub(p.local)).length()/2;
 const short=(p:Vertex,q:Vertex,r:Vertex)=>tidy&&Math.min(p.local.distanceTo(q.local),q.local.distanceTo(r.local),r.local.distanceTo(p.local))<1e-3;
 const emit=(polygon:Vertex[])=>{for(let i=1;i+1<polygon.length;i++){if(area(polygon[0],polygon[i],polygon[i+1])<1e-10||short(polygon[0],polygon[i],polygon[i+1]))continue;for(const v of [polygon[0],polygon[i],polygon[i+1]])for(const name of names)out[name].push(...v.attributes[name]);}};
 const xs:[ 'x'|'y'|'z',number,boolean][]=[['x',a.leftM,true],['x',a.leftM+a.widthM,false]],ys:[ 'x'|'y'|'z',number,boolean][]=[['y',a.bottomM,true],['y',a.bottomM+a.heightM,false]];
 // `whole`: the bands above and below are cut off first, so the wall over a bay stays as wide as its host face (narrow full-height
 // strips beside the bay came out of the GLB quantizer as planes of their own, Haarlemmerdijk 67-91, Hooft 80-112, Vijzel 39-59).
 const planes:[ 'x'|'y'|'z',number,boolean][]=[...(whole?[...ys,...xs]:[...xs,...ys]),['z',-a.depthM,true],['z',.05,false]];
 let removedAreaM2=0;
 for(let i=0;i<(index?.count??position.count);i+=3){
  const triangle=[0,1,2].map(j=>vertex(index?index.getX(i+j):i+j)),normal=triangle[1].local.clone().sub(triangle[0].local).cross(triangle[2].local.clone().sub(triangle[0].local)).normalize();
  if(allFaces?Math.abs(normal.y)>.5:Math.abs(normal.z)<.98){emit(triangle);continue;}
  if(tidy){
   const lo=(k:'x'|'y'|'z')=>Math.min(...triangle.map(v=>v.local[k])),hi=(k:'x'|'y'|'z')=>Math.max(...triangle.map(v=>v.local[k]));
   if(hi('x')<=a.leftM||lo('x')>=a.leftM+a.widthM||hi('y')<=a.bottomM||lo('y')>=a.bottomM+a.heightM||hi('z')<=-a.depthM||lo('z')>=.05){for(const v of triangle)for(const name of names)out[name].push(...v.attributes[name]);continue;}
  }
  let remaining=triangle;const mark=whole?names.map(name=>out[name].length):null;
  for(const [axis,bound,greater]of planes){emit(clip(remaining,axis,bound,false,greater));remaining=clip(remaining,axis,bound,true,greater);if(!remaining.length)break;}
  let lost=0;for(let j=1;j+1<remaining.length;j++)lost+=area(remaining[0],remaining[j],remaining[j+1]);
  if(mark&&lost<1e-6){names.forEach((name,k)=>{out[name].length=mark[k];});for(const v of triangle)for(const name of names)out[name].push(...v.attributes[name]);continue;}
  removedAreaM2+=lost;
 }
 if(removedAreaM2<1e-8)return {geometry,removedAreaM2:0};
 const result=new T.BufferGeometry();for(const name of names){const attr=geometry.getAttribute(name);result.setAttribute(name,new T.Float32BufferAttribute(out[name],attr.itemSize,attr.normalized));}
 result.computeBoundingBox();result.computeBoundingSphere();return {geometry:result,removedAreaM2};
}
