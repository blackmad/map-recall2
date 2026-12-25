import assert from 'node:assert/strict';
import * as T from 'three';
import {buildStadhuis} from './landmarks/stadhuis-builder';
import source from './landmarks/stadhuis-footprints.json';
import spec from './landmarks/stadhuis-spec.json';
import type {BuildingTools} from './landmarks/cultural-builders';

// The Stopera as built from its registered parts (23 December 2026): heights of the national height survey, open ground kept open.
const group = new T.Group();
let triangles = 0;
const add: BuildingTools['add'] = (g, c, x = 0, y = 0, z = 0, a = 0) => {
  g.rotateY(a); g.translate(x, y, z);
  const p = g.getAttribute('position');
  for (const v of p.array) assert.ok(Number.isFinite(v));
  triangles += (g.index?.count ?? p.count) / 3;
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({side: T.DoubleSide})); mesh.userData.colour = c; group.add(mesh);
};
const unused = () => { throw Error('unused'); };
const tools = {add, box(x: number, y: number, z: number, w: number, h: number, d: number, c: Parameters<typeof add>[1], a = 0) { add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, a); }, prism: unused, hip: unused, gableRoof: unused, window: unused, clock: unused, sign() {}} as unknown as BuildingTools;
buildStadhuis(spec.footprint.lengthMetres, spec.footprint.widthMetres, tools);
group.updateMatrixWorld(true);
assert.ok(triangles < 45000, `${triangles} triangles`);

const bounds = new T.Box3().setFromObject(group);
assert.ok(bounds.min.y > -0.01 && Math.abs(bounds.max.y - 31.8) < 0.1, 'the stage tower is the highest part');
// Nothing stands further out than the restaurant's awning.
assert.ok(bounds.min.x > -107 && bounds.max.x < 107 && bounds.min.z > -104.5 && bounds.max.z < 95.5, 'inside the mapped plan');
assert.equal(source.parts.length, 23);
assert.equal(spec.suppressOsmIds.length, 26);
for (const id of ['w268782345', 'w751591420', 'NL.IMBAG.Pand.0363100012186092']) assert.ok(spec.suppressOsmIds.includes(id));
for (const id of ['w268782532', 'w268782535', 'w268782486', 'w268782513']) assert.ok(!spec.suppressOsmIds.includes(id), 'independent neighbours stay');

const down = (x: number, z: number) => new T.Raycaster(new T.Vector3(x, 40, z), new T.Vector3(0, -1, 0), 0, 41).intersectObject(group, true)[0];
// Roof heights, metres above the street (AHN, 23 December 2026).
for (const [name, x, z, height] of [['Waterlooplein wing', 20, -58, 22.9], ['Zwanenburgwal wing', -64, -40, 22.9], ['council block', -50, -33, 12.4], ['low council wing', -41.8, -17, 8.9], ['foyer ring', -26, 50, 15.2], ['auditorium', 5, 62, 22.2], ['stage tower', 24, 40, 31.8], ['side stage', 26, -4, 23.6], ['link', -45, 12, 5.3]] as [string, number, number, number][]) {
  const hit = down(x, z); assert.ok(hit && Math.abs(hit.point.y - height) < 0.15, `${name}: ${hit?.point.y.toFixed(2)} for ${height}`);
}
// The square and the garden court stay open to the sky; the covered street and the gate can be walked and ridden through.
// The restaurant's awning is the one thing allowed over it (a plain boolean: an assertion that prints a mesh eats the machine's memory)
for (const [x, z] of source.unbuiltPlotProbes) { const hit = down(x, z); assert.ok(!hit || (hit.object.userData.colour === 'paintBlack' && hit.point.y > 3.8), `open ground at ${x}, ${z}, met ${hit?.object.userData.colour} at ${hit?.point.y}`); }
for (const p of source.openGroundProbes) { const [x, z] = p.point; assert.ok(new T.Raycaster(new T.Vector3(x, 0.2, z), new T.Vector3(0, 1, 0), 0, 3.6).intersectObject(group, true).length === 0, `clear passage at ${p.point}`); }
const gate = new T.Raycaster(new T.Vector3(100.5, 1.5, 20.5), new T.Vector3(-13.2, 0, -8.8).normalize(), 0, 14).intersectObject(group, true);
assert.equal(gate.length, 0, 'open gate under the city arms');
console.log({triangles, parts: source.parts.length, height: bounds.max.y});
