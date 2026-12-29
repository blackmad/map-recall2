import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { withVertexData, readBacks } from '../rendererShared/vertexReadBack.ts';
import { nearestVisibleHit, buildPickBvhs } from './pickBvh.ts';
import { collectStandInParts } from '../rendererShared/shadowStandIns.ts';
import { hasReleasedVertexData, releaseVertexDataOnUpload } from './releaseVertexData.ts';

/** What three's WebGLAttributes does after creating a buffer. */
const upload = (attribute: THREE.BufferAttribute) => (attribute as any).onUploadCallback();

test('non-position attributes drop their arrays on upload; position and index stay', () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  const g = mesh.geometry, root = new THREE.Group().add(mesh);
  const counts = { normal: g.attributes.normal.count, uv: g.attributes.uv.count };
  assert.equal(releaseVertexDataOnUpload(root), 2);
  assert.equal(releaseVertexDataOnUpload(root), 0, 'marking twice is a no-op');
  assert.equal(hasReleasedVertexData(root), false);
  for (const name of Object.keys(g.attributes)) upload(g.attributes[name] as THREE.BufferAttribute);
  upload(g.index!);
  assert.equal(g.attributes.normal.array.length, 0);
  assert.ok(g.attributes.normal.array instanceof Float32Array);
  assert.equal(g.attributes.uv.array.length, 0);
  assert.equal(g.attributes.normal.count, counts.normal, 'count keeps draw ranges');
  assert.equal(g.attributes.uv.count, counts.uv);
  assert.equal(g.attributes.position.array.length, 24 * 3);
  assert.equal(g.index!.array.length, 36);
  assert.equal(hasReleasedVertexData(root), true);
});

test('three\'s raycast still hits a released mesh (the picker fallback before its BVH exists)', () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
  releaseVertexDataOnUpload(mesh);
  for (const name of Object.keys(mesh.geometry.attributes)) upload(mesh.geometry.attributes[name] as THREE.BufferAttribute);
  mesh.updateMatrixWorld();
  const raycaster = new THREE.Raycaster(new THREE.Vector3(0, 0, 10), new THREE.Vector3(0, 0, -1));
  const hits = raycaster.intersectObject(mesh);
  assert.ok(hits.length > 0);
  assert.ok(Math.abs(hits[0].distance - 9) < 1e-9);
  assert.ok(Math.abs(hits[0].point.z - 1) < 1e-9);
});

test('skipped geometries and interleaved attributes are left alone', () => {
  const skipped = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  skipped.geometry.userData.pandRanges = [[0, 1]];
  const interleaved = new THREE.BufferGeometry();
  const buffer = new THREE.InterleavedBuffer(new Float32Array(3 * 5), 5);
  interleaved.setAttribute('position', new THREE.InterleavedBufferAttribute(buffer, 3, 0));
  interleaved.setAttribute('uv', new THREE.InterleavedBufferAttribute(buffer, 2, 3));
  const root = new THREE.Group().add(skipped, new THREE.Mesh(interleaved));
  assert.equal(releaseVertexDataOnUpload(root, g => !!g.userData.pandRanges), 0);
});

/** A graphics card that remembers what was uploaded: enough of WebGL2 for a read back. */
function card() {
  const held = new Map<object, ArrayBufferView>(), bound: Record<number, object | null> = {};
  let lost = false;
  const gl = { ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, COPY_READ_BUFFER: 3, ARRAY_BUFFER_BINDING: 1, ELEMENT_ARRAY_BUFFER_BINDING: 2,
    getParameter: (k: number) => bound[k] ?? null, bindBuffer: (k: number, b: object | null) => { bound[k] = b; }, isContextLost: () => lost,
    getBufferSubData: (k: number, _at: number, into: any) => { into.set(held.get(bound[k]!) as any); } };
  return { gl: gl as unknown as WebGL2RenderingContext, lose: () => { lost = true; }, upload(a: THREE.BufferAttribute, index = false) { const b = {}; bound[index ? 2 : 1] = b; held.set(b, a.array.slice()); upload(a); } };
}

test('on touch screens positions and index go too, and come back for picks, stand-ins and boxes', () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()), g = mesh.geometry, c = card();
  g.userData.foot = { low: new Uint32Array([0, 1]) };
  mesh.castShadow = true; mesh.updateMatrixWorld();
  const before = collectStandInParts(THREE, mesh), was = g.attributes.position.array.slice();
  releaseVertexDataOnUpload(mesh, undefined, () => c.gl);
  assert.ok(g.boundingBox && g.boundingSphere && g.userData.foot.points?.length === 6, 'measured before upload, outside render');
  for (const a of Object.values(g.attributes)) c.upload(a as THREE.BufferAttribute);
  c.upload(g.index!, true);
  assert.deepEqual([g.attributes.position.array.length, g.index!.array.length, g.index!.count], [0, 0, 36]);
  assert.ok(g.boundingBox && g.boundingSphere, 'measured before they went');
  assert.deepEqual(collectStandInParts(THREE, mesh), before);
  const ray = () => new THREE.Raycaster(new THREE.Vector3(0.2, 0.1, 10), new THREE.Vector3(0, 0, -1)), unbuilt = { count: 0 };
  assert.ok(Math.abs(nearestVisibleHit(mesh, ray(), unbuilt)!.distance - 9) < 1e-9, 'before its BVH');
  assert.equal(unbuilt.count, 1);
  assert.equal(buildPickBvhs(mesh, 1000), true);
  const reads = readBacks.count;
  assert.ok(Math.abs(nearestVisibleHit(mesh, ray())!.distance - 9) < 1e-9);
  assert.equal(readBacks.count, reads, 'a built BVH reads nothing back');
  withVertexData(g, () => assert.deepEqual(g.attributes.position.array, was));
  assert.equal(g.attributes.position.array.length, 0, 'and gone again');
  c.lose();
  assert.equal(withVertexData(g, () => g.attributes.position.array.length), 0, 'a lost context gives nothing');
});

test('without a graphics context to read back from, the shape stays', () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  releaseVertexDataOnUpload(mesh, undefined, () => null);
  upload(mesh.geometry.attributes.position as THREE.BufferAttribute); upload(mesh.geometry.index!);
  assert.deepEqual([mesh.geometry.attributes.position.array.length, mesh.geometry.index!.array.length], [72, 36]);
});

test('releaseShapeOnUpload fires onPositionUpload across initial and subsequent uploads and restores via withVertexData', async () => {
  const { releaseShapeOnUpload } = await import('./releaseVertexData.ts');
  const g = new THREE.BoxGeometry(1, 2, 3), c = card();
  let uploads = 0;
  releaseShapeOnUpload(g, () => c.gl, () => { uploads++; });
  c.upload(g.attributes.position as THREE.BufferAttribute);
  c.upload(g.index!, true);
  assert.equal(uploads, 1);
  assert.equal(g.attributes.position.array.length, 0);
  const lifted = withVertexData(g, () => {
    const arr = g.attributes.position.array.slice() as Float32Array;
    for (let i = 2; i < arr.length; i += 3) arr[i] += 1.5;
    return arr;
  });
  (g.attributes.position as any).array = lifted;
  c.upload(g.attributes.position as THREE.BufferAttribute);
  assert.equal(uploads, 2);
  assert.equal(g.attributes.position.array.length, 0);
  withVertexData(g, () => assert.deepEqual(g.attributes.position.array, lifted));
});

test('an InstancedMesh whose geometry released positions on touch still picks accurately via nearestVisibleHit', () => {
  const g = new THREE.BoxGeometry(2, 2, 2), c = card();
  const inst = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 2);
  inst.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-5, 0, 0));
  inst.setMatrixAt(1, new THREE.Matrix4().makeTranslation(3, 0, 0));
  inst.instanceMatrix.needsUpdate = true;
  inst.updateMatrixWorld(true);
  releaseVertexDataOnUpload(inst, undefined, () => c.gl);
  for (const a of Object.values(g.attributes)) c.upload(a as THREE.BufferAttribute);
  c.upload(g.index!, true);
  assert.equal(g.attributes.position.array.length, 0);
  assert.equal(g.index!.array.length, 0);
  const hit = nearestVisibleHit(inst, new THREE.Raycaster(new THREE.Vector3(3, 0, 10), new THREE.Vector3(0, 0, -1)));
  assert.ok(hit, 'hit instanced mesh after upload release');
  assert.equal(hit!.instanceId, 1);
  assert.ok(Math.abs(hit!.distance - 9) < 1e-6);
  assert.equal(g.attributes.position.array.length, 0, 'released again after pick');
});
