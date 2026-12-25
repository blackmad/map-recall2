import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSocialHistory} from './landmarks/social-history-builder';
import type {BuildingTools} from './landmarks/cultural-builders';
import spec from './landmarks/social-history-spec.json';
const geometry:T.BufferGeometry[]=[];
const add:BuildingTools['add']=(g,c,x=0,y=0,z=0,a=0)=>{g.userData.palette=c;g.rotateY(a);g.translate(x,y,z);geometry.push(g)};
const box:BuildingTools['box']=(x,y,z,w,h,d,c,a=0)=>add(new T.BoxGeometry(w,h,d),c,x,y+h/2,z,a);
const unused=()=>{throw Error('unexpected primitive')};buildSocialHistory(0,0,{add,box,prism:unused,gableRoof:unused,hip:unused,window:unused,clock:unused,sign:unused});
let triangles=0;const bounds=new T.Box3();const meshes=geometry.map(g=>{triangles+=(g.index?.count??g.getAttribute('position').count)/3;g.computeBoundingBox();bounds.union(g.boundingBox!);for(const v of g.getAttribute('position').array)assert(Number.isFinite(v));return new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))});
const ray=(x:number,y:number,z:number,d:T.Vector3)=>new T.Raycaster(new T.Vector3(x,y,z),d).intersectObjects(meshes)[0];
assert(triangles<40000);assert(bounds.max.y>28&&bounds.max.y<29);assert(bounds.max.x-bounds.min.x>76&&bounds.max.x-bounds.min.x<81);
const south=new T.Vector3(0,0,-1),water=new T.Vector3(0,0,1),down=new T.Vector3(0,-1,0),colour=(h:T.Intersection|undefined)=>(h?.object as T.Mesh|undefined)?.geometry.userData.palette;
// First hits from the street show the panes and the free-standing columns.
for(const x of[-31.1,-23.7,-16.3,-8.9])for(const y of[9,13.6])assert.equal(colour(ray(x,y,40,south)),'glass','window groups over the name band stay exposed');
for(const x of[-32.7,-26,-19.3,-12.55,-5.6]){const h=ray(x+.3,4.8,40,south);assert.equal(colour(h),'green');assert(h!.point.z>17.5,'columns stand clear of the set-back wall');}
const entry=ray(-7.1,4.6,40,south);assert(entry.point.z<15.2,'the entrance lies well back under the raised block');
for(const x of[5.8,12.8,20.8,28]){const h=ray(x+.2,9,-30,water);assert(h.point.z< -17.5,'the window band overhangs the pavement');}
assert.equal(colour(ray(-20.1,12.9,-30,water)),'glass','tall glass hall exposed');
// The parts of the BAG outline that are only an overhang stay low.
for(const x of[-8,10,22])assert(ray(x,40,-17.2,down).point.y<11.6,'window band stays low');
assert(ray(5,40,-12,down).point.y<21.7,'north strip lower than the main roof');assert(ray(20,40,14,down).point.y>25,'main roof');
for(const [x,z]of[[44,4],[0,-25]])assert.equal(ray(x,40,z,down),undefined,'neighbour passage and harbour stay empty');
assert.deepEqual(spec.suppressOsmIds,['w57859743','NL.IMBAG.Pand.0363100012164130']);assert.equal(spec.spatialSuppression,false);
console.log(JSON.stringify({id:spec.id,triangles,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},status:'CPU passes; gallery/live visual acceptance pending'}));
