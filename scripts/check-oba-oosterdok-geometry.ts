import assert from 'node:assert/strict';
import * as T from 'three';
import {buildObaOosterdok} from './landmarks/oba-oosterdok-builder';
import type {BuildingTools} from './landmarks/cultural-builders';
import spec from './landmarks/oba-oosterdok-spec.json';
const group=new T.Group();let triangles=0;
const add:BuildingTools['add']=(geometry,c,x=0,y=0,z=0,angle=0)=> {
 geometry.rotateY(angle);geometry.translate(x,y,z);
 const p=geometry.getAttribute('position');for(let i=0;i<p.count;i++)assert(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)));
 triangles+=(geometry.index?.count??p.count)/3;
 const normals=geometry.getAttribute('normal');
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.FrontSide}));mesh.userData.colour=c;group.add(mesh);
};
const box:BuildingTools['box']=(x,y,z,w,h,d,c,a=0)=>add(new T.BoxGeometry(w,h,d),c,x,y+h/2,z,a);
const unused=()=>{throw Error('Unexpected primitive');};
buildObaOosterdok(1,1,{add,box,prism:unused,gableRoof:unused,hip:unused,window:unused,clock:unused,sign:unused});
group.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(group);
assert(bounds.min.x>-35&&bounds.max.x<25);assert(bounds.min.z>-49&&bounds.max.z<40);
assert(bounds.max.y>46&&bounds.max.y<46.3);assert(triangles<40000);
const ray=(origin:number[],direction:number[])=>new T.Raycaster(new T.Vector3(...origin as [number,number,number]),new T.Vector3(...direction as [number,number,number]).normalize()).intersectObject(group,true);
// Heights of the national survey, in metres above the square: canopy, front block, rear block, curved glass, low wing.
for(const [x,z,y] of [[3,34,35.4],[2,10,41],[18.6,-20,44.6],[-22,0,24.2],[-27,0,8.3]]){const hit=ray([x,60,z],[0,-1,0])[0];assert(hit&&Math.abs(hit.point.y-y)<.4,`roof at ${x},${z}: ${hit?.point.y} instead of ${y}`);}
// The wooden window box stands well behind the canopy edge, and under the canopy there is nothing but air.
{const hit=ray([.5,18,60],[0,0,-1])[0];assert(hit&&hit.point.z>26&&hit.point.z<31);}
assert.equal(ray([3,33,36],[0,0,1]).length,0,'Stone slab fills open front portal');
// Conservatorium is east of this model, not swallowed by an enlarged block or BAG parent mask.
assert.equal(ray([32,60,-5],[0,-1,0]).length,0);
assert(!spec.suppressOsmIds.includes('w779659694'));assert(!spec.suppressOsmIds.includes('w779659696'));assert(!spec.suppressOsmIds.some(id=>id.includes('0363100012164964')));
assert.equal(spec.surveyed.northOffsetDegrees,0);assert.equal(spec.facingOffsetDegrees,0);
console.log(JSON.stringify({pass:true,triangles,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},gpuAcceptance:'pending gallery/live scene, shared-parent fallback and neighbor retention review'}));
