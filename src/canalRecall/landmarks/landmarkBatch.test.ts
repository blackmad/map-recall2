import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';

import { LandmarkBatch, batchAttributeLayout, batchingAware, batchingMaterial, clampGeometryAttributes, grownCapacity, isNearBatchEligibleMesh, mergeLevelByLook, mergeLevelByMaterial, mergeSiblingsByMaterial, nearBatchKeyOf, usedVertices } from './landmarkBatch';

/** A lod2-shaped geometry: indexed, position + normal + colour, `n` triangles. */
function lod2Geometry(n: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const positions = new Float32Array(n * 9), normals = new Float32Array(n * 9), colours = new Float32Array(n * 9).fill(0.5);
  for (let t = 0; t < n; t++) positions.set([t, 0, 0, t + 1, 0, 0, t, 1, 0], t * 9);
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.setIndex(Array.from({ length: n * 3 }, (_, i) => i));
  return g;
}

const ORIGIN = [0.51, 0.33, 0] as const;
function makeBatch(extra: Partial<ConstructorParameters<typeof LandmarkBatch>[1]> = {}) {
  const parent = new THREE.Group();
  const configured: string[] = [];
  const batch = new LandmarkBatch(THREE, {
    parent, origin: ORIGIN, material: key => new THREE.MeshLambertMaterial({ vertexColors: true, fog: key !== 'noFade' }),
    configure: (_mesh, key) => configured.push(key), initialInstances: 2, initialVertices: 30, initialIndices: 30, ...extra,
  });
  return { batch, parent, configured };
}

const at = (x: number, y: number) => new THREE.Matrix4().makeTranslation(x, y, 0).multiply(new THREE.Matrix4().makeScale(4e-8, -4e-8, 4e-8));

test('add, remove and re-add keep one instance per model, one batch per key', () => {
  const seenAttrs: string[][] = [];
  const { batch, parent, configured } = makeBatch({
    configure: (mesh, key) => {
      configured.push(key);
      seenAttrs.push(Object.keys(mesh.geometry.attributes).sort());
    },
  });
  const a = lod2Geometry(2), b = lod2Geometry(3);
  assert.ok(batch.add('a', 'fade', a, at(0.5101, 0.3301)));
  assert.ok(batch.add('b', 'noFade', b, at(0.5102, 0.3302)));
  assert.deepEqual(configured, ['fade', 'noFade']);
  assert.deepEqual(seenAttrs, [['color', 'normal', 'position'], ['color', 'normal', 'position']], 'configure sees populated BatchedMesh attributes so compileAsync builds the real program');
  assert.equal(parent.children.length, 2);
  assert.equal(batch.stats().instances, 2);
  // Same geometry and key: only the matrix moves.
  assert.ok(batch.add('a', 'fade', a, at(0.5103, 0.3301)));
  assert.equal(batch.stats().instances, 2);
  assert.ok(batch.remove('a'));
  assert.ok(!batch.has('a'));
  assert.ok(!batch.remove('a'));
  assert.equal(batch.stats().instances, 1);
  assert.equal(batch.geometryOf('b'), b);
  // A new level's geometry replaces the old one.
  const b2 = lod2Geometry(1);
  assert.ok(batch.add('b', 'noFade', b2, at(0.5102, 0.3302)));
  assert.equal(batch.geometryOf('b'), b2);
  assert.equal(batch.stats().verticesUsed, 3);
});

test('matrices are stored relative to the origin (float32-safe) and the batch sits at the origin', () => {
  const { batch, parent } = makeBatch();
  batch.add('a', 'fade', lod2Geometry(1), at(0.5101, 0.3302));
  const mesh = parent.children[0] as THREE.BatchedMesh;
  assert.deepEqual(mesh.position.toArray(), [...ORIGIN]);
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(0, m);
  assert.ok(Math.abs(m.elements[12] - 0.0001) < 1e-9, `x ${m.elements[12]}`);
  assert.ok(Math.abs(m.elements[13] - 0.0002) < 1e-9, `y ${m.elements[13]}`);
  // Composed back in float64 it lands where the per-model holder put it.
  const world = new THREE.Matrix4().multiplyMatrices(mesh.matrix, m);
  assert.ok(Math.abs(world.elements[12] - 0.5101) < 1e-9);
  batch.setMatrix('a', at(0.52, 0.33));
  mesh.getMatrixAt(0, m);
  assert.ok(Math.abs(m.elements[12] - 0.01) < 1e-9);
});

test('visibility is per model and idempotent', () => {
  const { batch, parent } = makeBatch();
  batch.add('a', 'fade', lod2Geometry(1), at(0.51, 0.33));
  batch.add('b', 'fade', lod2Geometry(1), at(0.51, 0.33));
  const mesh = parent.children[0] as THREE.BatchedMesh;
  batch.setVisible('a', false);
  batch.setVisible('a', false);
  assert.equal(mesh.getVisibleAt(0), false);
  assert.equal(mesh.getVisibleAt(1), true);
  assert.equal(batch.stats().visible, 1);
  batch.setVisible('missing', false); // no throw
});

test('capacity grows by reallocation and removed space is compacted before growing', () => {
  const { batch } = makeBatch();
  // 30 vertices reserved: three 9-vertex models fit, the fourth forces a reallocation.
  for (const id of ['a', 'b', 'c']) batch.add(id, 'fade', lod2Geometry(3), at(0.51, 0.33));
  assert.equal(batch.stats().reallocations, 1, 'third instance grew the instance texture (2 -> 4)');
  batch.add('d', 'fade', lod2Geometry(3), at(0.51, 0.33));
  const grown = batch.stats();
  assert.ok(grown.vertexCapacity >= 36, `vertex capacity ${grown.vertexCapacity}`);
  assert.ok(grown.reallocations >= 2);
  // Remove two and add one that fits in what is live: compaction, not growth.
  batch.remove('a'); batch.remove('b');
  const before = batch.stats();
  for (const id of ['e', 'f', 'g']) batch.add(id, 'fade', lod2Geometry(3), at(0.51, 0.33));
  const after = batch.stats();
  assert.equal(after.instances, 5);
  assert.equal(after.verticesUsed, 45);
  assert.ok(after.compactions >= 1 || after.reallocations > before.reallocations);
  assert.ok(after.vertexCapacity >= after.verticesUsed);
});

test('a geometry with another attribute layout is refused, not corrupted into the batch', () => {
  const { batch } = makeBatch();
  batch.add('a', 'fade', lod2Geometry(1), at(0.51, 0.33));
  const odd = lod2Geometry(1);
  odd.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(9), 3, true));
  assert.equal(batch.add('b', 'fade', odd, at(0.51, 0.33)), false);
  assert.ok(!batch.has('b'));
});

test('a highlighted model leaves the batch (the adapter removes it) and comes back unchanged', () => {
  const { batch } = makeBatch();
  const g = lod2Geometry(2);
  batch.add('westerkerk', 'noFade', g, at(0.51, 0.33));
  batch.remove('westerkerk');
  assert.equal(batch.stats().instances, 0);
  assert.ok(batch.add('westerkerk', 'noFade', g, at(0.51, 0.33)));
  assert.equal(batch.stats().instances, 1);
});

test('depth bias follows the per-model rule, on existing and new batches', () => {
  const { batch, parent } = makeBatch();
  batch.add('a', 'fade', lod2Geometry(1), at(0.51, 0.33));
  batch.setDepthBias(-1);
  const m = (parent.children[0] as THREE.Mesh).material as THREE.Material;
  assert.equal(m.polygonOffset, true);
  assert.equal(m.polygonOffsetUnits, -4096);
  batch.add('b', 'noFade', lod2Geometry(1), at(0.51, 0.33));
  assert.equal(((parent.children[1] as THREE.Mesh).material as THREE.Material).polygonOffsetUnits, -4096);
  batch.setDepthBias(0);
  assert.equal(m.polygonOffset, false);
});

test('grownCapacity grows by half at least', () => {
  assert.equal(grownCapacity(100, 90, 20), 165);
  assert.equal(grownCapacity(1000, 10, 5), 1500);
});

test('dispose removes the batches from the parent', () => {
  const { batch, parent } = makeBatch();
  batch.add('a', 'fade', lod2Geometry(1), at(0.51, 0.33));
  batch.dispose();
  assert.equal(parent.children.length, 0);
  assert.equal(batch.size, 0);
});

test('mergeLevelByLook: one mesh per look, colours moved into vertex colours, positions in root space', async () => {
  const { mergeLevelByLook } = await import('./landmarkBatch');
  const root = new THREE.Group();
  const box = () => new THREE.BoxGeometry(1, 1, 1);
  const brick = new THREE.MeshLambertMaterial({ color: 0x884422 }), stone = new THREE.MeshLambertMaterial({ color: 0xcccccc });
  const glass = new THREE.MeshLambertMaterial({ color: 0x223344 }); glass.emissive.setRGB(0.035, 0.05, 0.07);
  const a = new THREE.Mesh(box(), brick), b = new THREE.Mesh(box(), stone), c = new THREE.Mesh(box(), glass), d = new THREE.Mesh(box(), glass.clone());
  b.position.set(10, 0, 0); b.updateMatrix();
  const holder = new THREE.Group(); holder.add(b);
  root.add(a, holder, c, d);
  const { before, after } = mergeLevelByLook(THREE, root);
  assert.equal(before, 4);
  assert.equal(after, 2, 'walls in one, the two glass meshes (same emissive tint) in another');
  const merged = root.children.filter((o: any) => o.isMesh && o.material.vertexColors) as THREE.Mesh[];
  assert.equal(merged.length, 2);
  const walls = merged.find(m => (m.material as THREE.MeshLambertMaterial).emissive.getHex() === 0)!;
  const colour = walls.geometry.getAttribute('color');
  const brickLinear = new THREE.Color(0x884422);
  assert.ok(Math.abs(colour.getX(0) - brickLinear.r) < 1e-6);
  assert.equal((walls.material as THREE.MeshLambertMaterial).color.getHex(), 0xffffff);
  walls.geometry.computeBoundingBox();
  assert.ok(Math.abs(walls.geometry.boundingBox!.max.x - 10.5) < 1e-6, 'nested mesh placed through its parents');
});

/** Two primitives over one shared vertex stream, as a v3 lod2 loads: each mesh indexes part of it. */
function sharedStreamScene(material: (i: number) => THREE.Material) {
  const position = new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0]), 3);
  const normal = new THREE.BufferAttribute(new Float32Array(18).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3);
  const root = new THREE.Group(), node = new THREE.Group();
  node.scale.setScalar(2);
  root.add(node);
  [[0, 1, 2], [3, 4, 5]].forEach((tri, i) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', position); g.setAttribute('normal', normal); g.setIndex(tri);
    g.setAttribute('layer', new THREE.BufferAttribute(new Uint8Array(6).fill(3 + i), 1));
    g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(24).fill(200 + i), 4, true));
    node.add(new THREE.Mesh(g, material(i)));
  });
  return root;
}

test('usedVertices: only the vertices the triangles use, renumbered in first-use order', () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30), 3));
  g.setIndex([7, 3, 9, 3, 9, 4]);
  assert.deepEqual(usedVertices(g), { vertices: [7, 3, 9, 4], index: [0, 1, 2, 1, 2, 3] });
});

test('mergeLevelByMaterial: meshes sharing a material merge, keep their slot attributes, copy only used vertices', () => {
  const shared = new THREE.MeshLambertMaterial();
  shared.userData = { cityLook: true, recipeLookShared: true };
  const root = sharedStreamScene(() => shared);
  assert.deepEqual(mergeLevelByMaterial(THREE, root), { before: 2, after: 1 });
  const meshes: THREE.Mesh[] = [];
  root.traverse((o: any) => { if (o.isMesh) meshes.push(o); });
  assert.equal(meshes.length, 1);
  const g = meshes[0].geometry;
  assert.equal(meshes[0].material, shared, 'the shared city material is kept, not cloned');
  assert.equal(g.getAttribute('position').count, 6);
  assert.deepEqual(Array.from(g.getIndex()!.array), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(Array.from(g.getAttribute('layer').array), [3, 3, 3, 4, 4, 4]);
  assert.equal(g.getAttribute('tint').normalized, true);
  // Positions in root space: the node's scale of 2 is baked in.
  assert.equal(g.getAttribute('position').getX(3), 10);
});

test('mergeLevelByMaterial: different materials stay apart (one batch key each)', () => {
  const a = new THREE.MeshLambertMaterial(), b = new THREE.MeshLambertMaterial();
  const root = sharedStreamScene(i => (i ? b : a));
  mergeLevelByMaterial(THREE, root);
  const meshes: THREE.Mesh[] = [];
  root.traverse((o: any) => { if (o.isMesh) meshes.push(o); });
  assert.equal(meshes.length, 2);
  // Each compacted onto its own three vertices.
  for (const m of meshes) assert.equal(m.geometry.getAttribute('position').count, 3);
});

test('mergeLevelByLook single: a lone plain mesh becomes vertex-coloured (batchable)', () => {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(lod2Geometry(2).deleteAttribute('color'), new THREE.MeshLambertMaterial({ color: 0x336699 })));
  assert.deepEqual(mergeLevelByLook(THREE, root), { before: 1, after: 1 });
  assert.equal((root.children[0] as THREE.Mesh).geometry.getAttribute('color'), undefined, 'default: left alone');
  mergeLevelByLook(THREE, root, { single: true });
  const mesh = root.children.find((o: any) => o.isMesh) as THREE.Mesh;
  assert.ok(mesh.geometry.getAttribute('color'));
  assert.equal((mesh.material as THREE.MeshLambertMaterial).vertexColors, true);
});

test('batchingAware: the city look\'s model-matrix terms take the batching matrix', () => {
  const src = '#include <begin_vertex>\nvec3 q = position * length(modelMatrix[0].xyz);\nvFacDist = length((modelViewMatrix * vec4(position, 1.0)).xyz);';
  const out = batchingAware(src);
  assert.match(out, /cityBatchScale = length\(\(modelMatrix \* batchingMatrix\)\[0\]\.xyz\)/);
  assert.match(out, /position \* cityBatchScale/);
  assert.match(out, /cityBatchModelView \* vec4\(position, 1\.0\)/);
  assert.ok(out.indexOf('cityBatchScale =') < out.indexOf('position * cityBatchScale'), 'declared before use');
});

test('batchingMaterial: same hook and uniforms, its own program key', () => {
  const source = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  let hooked = 0;
  source.onBeforeCompile = (shader: any) => { hooked++; shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat s = length(modelMatrix[0].xyz);'); };
  source.customProgramCacheKey = () => 'city-key';
  (source as any).uniforms = { cells: { value: null } };
  source.userData = { cityLook: true, cityVariant: { kind: 'slot' } };
  const m = batchingMaterial(THREE, source);
  assert.notEqual(m, source);
  assert.equal(m.side, THREE.DoubleSide);
  assert.equal(m.uniforms, (source as any).uniforms);
  assert.equal(m.customProgramCacheKey(), 'city-key|landmark-batch');
  const shader = { vertexShader: '#include <begin_vertex>', fragmentShader: '', uniforms: {} };
  m.onBeforeCompile(shader, null);
  assert.equal(hooked, 1);
  assert.match(shader.vertexShader, /float s = cityBatchScale;/);
});

test('mergeSiblingsByMaterial: siblings sharing a material become one draw with the same stored vertices and matrix', () => {
  const shared = new THREE.MeshLambertMaterial(), other = new THREE.MeshLambertMaterial();
  const node = new THREE.Group(), root = new THREE.Group();
  root.add(node);
  const quantised = (k: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Int16Array([k, 0, 0, k + 100, 0, 0, k, 100, 0]), 3, true));
    g.setAttribute('layer', new THREE.BufferAttribute(new Uint8Array([k, k, k]), 1));
    g.setIndex([0, 1, 2]);
    return g;
  };
  const meshes = [new THREE.Mesh(quantised(1), shared), new THREE.Mesh(quantised(2), shared), new THREE.Mesh(quantised(3), other)];
  for (const m of meshes) { m.scale.setScalar(0.01); m.position.set(5, 0, 0); node.add(m); }
  assert.deepEqual(mergeSiblingsByMaterial(root, THREE), { before: 3, after: 2 });
  const merged = node.children[0] as THREE.Mesh, g = merged.geometry;
  assert.equal(merged.material, shared);
  assert.equal(merged.scale.x, 0.01, 'transform kept');
  const p = g.getAttribute('position');
  assert.ok(p.array instanceof Int16Array && p.normalized, 'quantised stream stays quantised');
  assert.deepEqual(Array.from(p.array), [1, 0, 0, 101, 0, 0, 1, 100, 0, 2, 0, 0, 102, 0, 0, 2, 100, 0]);
  assert.deepEqual(Array.from(g.getIndex()!.array), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(Array.from(g.getAttribute('layer').array), [1, 1, 1, 2, 2, 2]);
  assert.equal((node.children[1] as THREE.Mesh).material, other, 'another material keeps its own mesh');
});

test('mergeSiblingsByMaterial: a sibling whose foot was lowered (Float32 positions) still joins, at the numbers the shader read', () => {
  const shared = new THREE.MeshLambertMaterial(), root = new THREE.Group();
  const part = (position: THREE.BufferAttribute) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', position); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array([0, 32767, 0, 0, 32767, 0, 0, 32767, 0]), 3, true)); g.setIndex([0, 1, 2]); return new THREE.Mesh(g, shared); };
  const stored = [-32767, 0, 16000, 100, -7, 0, 0, 32767, 1], lowered = [0.25, -0.6, 0, 1, 0, 0, 0, 1, 0];
  root.add(part(new THREE.BufferAttribute(new Int16Array(stored), 3, true)), part(new THREE.BufferAttribute(new Float32Array(lowered), 3)));
  // Integers that are not normalised are other numbers to the shader: never mixed in.
  root.add(part(new THREE.BufferAttribute(new Int16Array(stored), 3, false)));
  assert.deepEqual(mergeSiblingsByMaterial(root, THREE), { before: 3, after: 2 });
  const g = (root.children[0] as THREE.Mesh).geometry, p = g.getAttribute('position'), n = g.getAttribute('normal');
  assert.ok(p.array instanceof Float32Array && !p.normalized);
  assert.deepEqual(Array.from(p.array), [...stored.map(v => Math.fround(v / 32767)), ...lowered.map(Math.fround)]);
  assert.ok(n.array instanceof Int16Array && n.normalized, 'the other streams stay as they were');
  assert.deepEqual(Array.from(g.getIndex()!.array), [0, 1, 2, 3, 4, 5]);
});

test('mergeSiblingsByMaterial: different local matrices or layouts are not merged', () => {
  const shared = new THREE.MeshLambertMaterial(), root = new THREE.Group();
  const a = new THREE.Mesh(lod2Geometry(1), shared), b = new THREE.Mesh(lod2Geometry(1), shared), c = new THREE.Mesh(lod2Geometry(1).deleteAttribute('color'), shared);
  b.position.x = 1;
  root.add(a, b, c);
  assert.deepEqual(mergeSiblingsByMaterial(root, THREE), { before: 3, after: 3 });
});

/** A street-chunk primitive: `pands` houses side by side, each one quad (two triangles) at x = pand * 2, with pandRanges. */
function chunkPrimitive(pands: number[], material: THREE.Material, y = 0): THREE.Mesh {
  const g = new THREE.BufferGeometry(), p: number[] = [], idx: number[] = [], ranges: number[][] = [];
  pands.forEach((pand, k) => {
    const x = pand * 2, v = p.length / 3;
    p.push(x, y, 0, x + 1, y, 0, x + 1, y + 1, 0, x, y + 1, 0);
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    ranges.push([pand, k * 2, 2]);
  });
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length).fill(0), 3));
  g.setIndex(idx);
  g.userData.pandRanges = ranges;
  return new THREE.Mesh(g, material);
}

test('mergeSiblingsByMaterial (street chunk, lane R4-C): pand ranges re-based, a pick on a merged face names its pand, the lift moves only that pand', async () => {
  const { separatePands, liftPands } = await import('../ownGround/chunkBases.ts');
  const { pandIndexForFace } = await import('../streetChunks/extras.ts');
  const brick = new THREE.MeshLambertMaterial(), glass = new THREE.MeshLambertMaterial();
  const root = new THREE.Group();
  // Primitive order as in a chunk GLB: brick (pands 0,1,2), glass (pands 1,2), brick again (pand 0, the frames).
  root.add(chunkPrimitive([0, 1, 2], brick), chunkPrimitive([1, 2], glass, 2), chunkPrimitive([0], brick, 4));
  const { before, after } = mergeSiblingsByMaterial(root, THREE);
  assert.deepEqual([before, after], [3, 2]);
  const merged = root.children.find(m => (m as THREE.Mesh).material === brick) as THREE.Mesh;
  assert.deepEqual(merged.geometry.userData.pandRanges, [[0, 0, 2], [1, 2, 2], [2, 4, 2], [0, 6, 2]]);
  // Pick: the merged triangle 6 is the third primitive's first face (pand 0); the raycast agrees.
  const hit = new THREE.Raycaster(new THREE.Vector3(0.75, 4.25, 5), new THREE.Vector3(0, 0, -1)).intersectObject(merged)[0];
  assert.equal(hit.faceIndex, 6);
  assert.equal(pandIndexForFace(merged.geometry.userData.pandRanges, hit.faceIndex ?? undefined), 0);
  const middle = new THREE.Raycaster(new THREE.Vector3(2.5, 0.5, 5), new THREE.Vector3(0, 0, -1)).intersectObject(merged)[0];
  assert.equal(pandIndexForFace(merged.geometry.userData.pandRanges, middle.faceIndex ?? undefined), 1);
  // Lift: separate the merged geometry, raise pand 1 by 3 m; only its vertices move.
  const g = merged.geometry, sep = separatePands(g.index!.array, g.attributes.position.count, g.userData.pandRanges);
  const base = new Float32Array(sep.source.length * 3);
  sep.source.forEach((v, i) => base.set([g.attributes.position.getX(v), g.attributes.position.getY(v), g.attributes.position.getZ(v)], i * 3));
  const lifted = liftPands(base, sep.owner, [0, 1, 0], pand => (pand === 1 ? 3 : 0));
  for (let i = 0; i < sep.owner.length; i++) assert.equal(lifted[i * 3 + 1] - base[i * 3 + 1], sep.owner[i] === 1 ? 3 : 0);
  assert.ok([...sep.owner].includes(1));
  // Glass stayed its own mesh with its own ranges untouched.
  const glassMesh = root.children.find(m => (m as THREE.Mesh).material === glass) as THREE.Mesh;
  assert.deepEqual(glassMesh.geometry.userData.pandRanges, [[1, 0, 2], [2, 2, 2]]);
});

test('mergeSiblingsByMaterial: catalogue meshes (no pand ranges) merge with no pandRanges in userData', () => {
  const material = new THREE.MeshLambertMaterial(), root = new THREE.Group();
  const a = chunkPrimitive([0], material), b = chunkPrimitive([1], material);
  delete a.geometry.userData.pandRanges; delete b.geometry.userData.pandRanges;
  root.add(a, b);
  mergeSiblingsByMaterial(root, THREE);
  assert.equal((root.children[0] as THREE.Mesh).geometry.userData.pandRanges, undefined);
});

test('mergeLevelByMaterial (chunk lod2): pand ranges follow the used-vertex merge', () => {
  const material = new THREE.MeshLambertMaterial(), root = new THREE.Group();
  root.add(chunkPrimitive([2, 0], material), chunkPrimitive([1], material, 2));
  mergeLevelByMaterial(THREE, root);
  const merged = root.children[0] as THREE.Mesh;
  assert.deepEqual(merged.geometry.userData.pandRanges, [[2, 0, 2], [0, 2, 2], [1, 4, 2]]);
});

test('mergeSiblingsByMaterialSteps produces identical merged geometry and pandRanges when run through inTurns', async () => {
  const { mergeSiblingsByMaterialSteps } = await import('./landmarkBatch.ts');
  const { inTurns } = await import('./arrivalTurns.ts');
  const brick = new THREE.MeshLambertMaterial(), glass = new THREE.MeshLambertMaterial();
  const makeScene = () => {
    const r = new THREE.Group();
    r.add(chunkPrimitive([0, 1, 2], brick), chunkPrimitive([1, 2], glass, 2), chunkPrimitive([0], brick, 4));
    return r;
  };
  const directRoot = makeScene();
  mergeSiblingsByMaterial(directRoot, THREE);

  const steppedRoot = makeScene();
  await inTurns(mergeSiblingsByMaterialSteps(steppedRoot, THREE), null);

  assert.equal(steppedRoot.children.length, directRoot.children.length);
  const dBrick = directRoot.children.find(m => (m as THREE.Mesh).material === brick) as THREE.Mesh;
  const sBrick = steppedRoot.children.find(m => (m as THREE.Mesh).material === brick) as THREE.Mesh;
  assert.deepEqual(sBrick.geometry.userData.pandRanges, dBrick.geometry.userData.pandRanges);
  assert.equal(sBrick.geometry.attributes.position.count, dBrick.geometry.attributes.position.count);
  assert.deepEqual(Array.from(sBrick.geometry.attributes.position.array), Array.from(dBrick.geometry.attributes.position.array));
  assert.deepEqual(Array.from(sBrick.geometry.index!.array), Array.from(dBrick.geometry.index!.array));
});

test('batchingAware rewrites modelMatrix * vec4 (glass view) and general modelViewMatrix * vec4 (shop interior up)', () => {
  const src = [
    '#include <begin_vertex>',
    'vec3 cityQ = position * length(modelMatrix[0].xyz);',
    'vSlotPos = vec4((modelMatrix * vec4(position, 0.0)).xyz, length((modelViewMatrix * vec4(position, 1.0)).xyz));',
    'vShopUp = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
  ].join('\n');
  const out = batchingAware(src);
  assert.match(out, /mat4 cityBatchModel = modelMatrix \* batchingMatrix;/);
  assert.match(out, /cityBatchModel \* vec4\(position, 0\.0\)/);
  assert.match(out, /cityBatchModelView \* vec4\(position, 1\.0\)/);
  assert.match(out, /cityBatchModelView \* vec4\(0\.0, 1\.0, 0\.0, 0\.0\)/);
});

test('flipY keeps batch.matrix * instanceMatrix equal to matrixInParent while flipping batch & instance determinants positive under Mercator->World', () => {
  const { batch, parent } = makeBatch({ flipY: true });
  const placement = at(0.51025, 0.3304).multiply(new THREE.Matrix4().makeRotationZ(0.6));
  assert.ok(placement.determinant() < 0, 'Mercator placement has negative Y scale');
  assert.ok(batch.add('house-1', 'fade', lod2Geometry(2), placement));
  const mesh = parent.children[0] as THREE.BatchedMesh;
  assert.equal(mesh.scale.y, -1);
  const inst = new THREE.Matrix4();
  mesh.getMatrixAt(0, inst);
  assert.ok(inst.determinant() > 0, 'instance matrix determinant becomes positive');
  const composed = new THREE.Matrix4().multiplyMatrices(mesh.matrix, inst);
  for (let i = 0; i < 16; i++) {
    assert.ok(Math.abs(composed.elements[i] - placement.elements[i]) < 1e-7, `element[${i}]: ${composed.elements[i]} vs ${placement.elements[i]}`);
  }
  const worldFromMercator = new THREE.Matrix4().makeScale(2.5e7, -2.5e7, 2.5e7);
  const batchWorld = new THREE.Matrix4().multiplyMatrices(worldFromMercator, mesh.matrix);
  assert.ok(batchWorld.determinant() > 0, 'worldFromMercator * batch.matrix has positive determinant (CCW front faces)');
});

test('updateGeometry updates vertex attributes in place and clamps oversized backing TypedArrays', () => {
  const { batch, parent } = makeBatch();
  const g = lod2Geometry(2);
  // Backing array larger than count * itemSize (as slice/subarray buffers can produce).
  const oversized = new Float32Array(30);
  oversized.set(g.getAttribute('position').array as Float32Array, 0);
  g.setAttribute('position', new THREE.BufferAttribute(oversized.subarray(0, 30), 3));
  (g.getAttribute('position') as any).count = 6;
  clampGeometryAttributes(g);
  assert.equal(g.getAttribute('position').array.length, 18);
  assert.ok(batch.add('chunk-1', 'fade', g, at(0.51, 0.33)));

  const mesh = parent.children[0] as THREE.BatchedMesh;
  const posAttr = g.getAttribute('position') as THREE.BufferAttribute;
  posAttr.setZ(0, 4.5);
  assert.ok(batch.updateGeometry('chunk-1', g));
  assert.equal(mesh.geometry.getAttribute('position').getZ(0), 4.5);
  assert.equal(batch.updateGeometry('missing', g), false);
});

test('isNearBatchEligibleMesh and nearBatchKeyOf accept opaque city-look meshes and reject ineligible variants', () => {
  const cityMat = new THREE.MeshLambertMaterial({ side: THREE.FrontSide });
  cityMat.userData = { cityLook: true, cityVariant: { kind: 'slot', lit: true } };

  const root = new THREE.Group();
  const g1 = new THREE.BufferGeometry();
  g1.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  g1.setAttribute('normal', new THREE.BufferAttribute(new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]), 3, true));
  g1.setAttribute('layer', new THREE.BufferAttribute(new Uint8Array([1, 1, 1]), 1));
  g1.setIndex([0, 1, 2]);
  const m1 = new THREE.Mesh(g1, cityMat);
  m1.castShadow = false;
  m1.receiveShadow = true;
  root.add(m1);

  assert.ok(batchAttributeLayout(g1)?.startsWith('i|'));
  assert.equal(isNearBatchEligibleMesh(m1, root), true);
  const kNoCast = nearBatchKeyOf(m1, root)!;
  assert.ok(kNoCast);
  assert.equal(kNoCast.castShadow, false);
  assert.equal(kNoCast.depthFadeOptOut, false);

  m1.castShadow = true;
  const kCast = nearBatchKeyOf(m1, root)!;
  assert.notEqual(kCast.key, kNoCast.key, 'castShadow=true and castShadow=false get distinct batch keys');
  const kShadowsOffA = nearBatchKeyOf(m1, root, false)!;
  m1.castShadow = false;
  const kShadowsOffB = nearBatchKeyOf(m1, root, false)!;
  assert.equal(kShadowsOffA.key, kShadowsOffB.key, 'shadowsEnabled=false collapses castShadow keys into one batch');
  m1.castShadow = true;

  // Remains eligible while enrolled in NearLandmarkBatch (visible=false, batchedInNear=true).
  m1.visible = false;
  m1.userData.batchedInNear = true;
  assert.equal(isNearBatchEligibleMesh(m1, root), true);

  // Hidden in GLB without batchedInNear -> rejected.
  m1.userData.batchedInNear = false;
  assert.equal(isNearBatchEligibleMesh(m1, root), false);
  m1.visible = true;

  // Transparent, custom texture map, highlighted, animated, hidden ancestor -> all rejected.
  const transMat = cityMat.clone(); transMat.userData = { cityLook: true }; transMat.transparent = true;
  assert.equal(isNearBatchEligibleMesh(new THREE.Mesh(g1, transMat)), false);

  const signMat = cityMat.clone(); signMat.userData = { cityLook: true }; signMat.map = new THREE.Texture();
  assert.equal(isNearBatchEligibleMesh(new THREE.Mesh(g1, signMat)), false);

  const hlMat = cityMat.clone(); hlMat.userData = { cityLook: true, cityVariant: { highlight: true } };
  assert.equal(isNearBatchEligibleMesh(new THREE.Mesh(g1, hlMat)), false);

  m1.userData.animated = true;
  assert.equal(isNearBatchEligibleMesh(m1, root), false);
  m1.userData.animated = false;

  const hiddenHolder = new THREE.Group();
  hiddenHolder.visible = false;
  hiddenHolder.add(m1);
  root.add(hiddenHolder);
  assert.equal(isNearBatchEligibleMesh(m1, root), false);
});

test('disposeEmpty drops a sub-batch when its last instance leaves, and shrinkOnRemove compacts after large evictions', () => {
  const { batch, parent } = makeBatch({
    disposeEmpty: true,
    shrinkOnRemove: true,
    initialVertices: 60,
    initialIndices: 60,
    growthFactor: 1.15,
  });
  batch.add('temp-cast', 'fade', lod2Geometry(4), at(0.51, 0.33));
  assert.equal(parent.children.length, 1);
  batch.remove('temp-cast');
  assert.equal(parent.children.length, 0, 'empty sub-batch disposed immediately');
  assert.equal(batch.stats().batches, 0);

  // Grow a sub-batch well above 8,192 vertices, then evict >22% of it so shrinkOnRemove shrinks vertexCapacity.
  batch.add('big-1', 'noFade', lod2Geometry(4000), at(0.51, 0.33)); // 12,000 verts
  batch.add('big-2', 'noFade', lod2Geometry(5000), at(0.5101, 0.33)); // +15,000 = 27,000 verts
  const peak = batch.stats().vertexCapacity;
  assert.ok(peak >= 27_000, `peak capacity ${peak}`);
  batch.remove('big-2');
  const shrunk = batch.stats().vertexCapacity;
  assert.ok(shrunk < peak, `shrunk capacity ${shrunk} < peak ${peak}`);
  assert.ok(shrunk >= 12_000);
});

test('shared BufferGeometry instances deduplicate geometry storage inside LandmarkBatch until the last instance leaves', () => {
  const { batch, parent } = makeBatch({ initialVertices: 60, initialIndices: 60 });
  const sharedGeom = lod2Geometry(10); // 30 vertices, 30 indices
  assert.ok(batch.add('spec-house-1', 'fade', sharedGeom, at(0.51, 0.33)));
  assert.ok(batch.add('spec-house-2', 'fade', sharedGeom, at(0.5101, 0.33)));
  assert.ok(batch.add('spec-house-3', 'fade', sharedGeom, at(0.5102, 0.33)));

  const s3 = batch.stats();
  assert.equal(s3.instances, 3);
  assert.equal(s3.verticesUsed, 30, 'shared BufferGeometry vertices stored once for all 3 instances');
  assert.equal(s3.indicesUsed, 30, 'shared BufferGeometry indices stored once for all 3 instances');
  const mesh = parent.children[0] as THREE.BatchedMesh;
  assert.equal(mesh.instanceCount, 3);

  assert.ok(batch.remove('spec-house-2'));
  assert.equal(batch.stats().instances, 2);
  assert.equal(batch.stats().verticesUsed, 30, 'geometry stays live while remaining instances use it');
  assert.equal(mesh.instanceCount, 2);

  assert.ok(batch.remove('spec-house-1'));
  assert.ok(batch.remove('spec-house-3'));
  assert.equal(batch.stats().instances, 0);
  assert.equal(batch.stats().verticesUsed, 0, 'geometry freed when last shared instance is removed');
});

test('quantizePositions stores Float32 positions as normalized Int16 (6 B/v), merges with native Int16 geometries, and preserves sub-mm world positions on add and updateGeometry', () => {
  const { batch, parent } = makeBatch({ flipY: true, quantizePositions: true });
  const floatGeom = new THREE.BufferGeometry();
  const origCoords = [-12.4, -0.6, 4.2, 14.8, 0.0, -3.5, 2.1, 18.75, 6.1];
  floatGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(origCoords), 3));
  floatGeom.setAttribute('normal', new THREE.BufferAttribute(new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]), 3, true));
  floatGeom.setIndex([0, 1, 2]);

  const int16Geom = new THREE.BufferGeometry();
  int16Geom.setAttribute('position', new THREE.BufferAttribute(new Int16Array([-16000, 0, 8000, 16000, 0, 8000, 0, 32767, 8000]), 3, true));
  int16Geom.setAttribute('normal', new THREE.BufferAttribute(new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]), 3, true));
  int16Geom.setIndex([0, 1, 2]);

  assert.equal(batchAttributeLayout(floatGeom, true), batchAttributeLayout(int16Geom, true), 'Float32 and Int16 positions share one Int16 batch layout');

  const placement = new THREE.Matrix4()
    .makeTranslation(0.51025, 0.3304, 0.0001)
    .scale(new THREE.Vector3(4e-8, -4e-8, 4e-8))
    .multiply(new THREE.Matrix4().makeRotationZ(0.4));
  assert.ok(batch.add('float-house', 'city', floatGeom, placement));
  assert.ok(batch.add('int16-house', 'city', int16Geom, at(0.5103, 0.3304)));
  assert.equal(batch.stats().batches, 1, 'both geometries merged into one BatchedMesh');

  const mesh = parent.children[0] as THREE.BatchedMesh;
  assert.ok(mesh.geometry.getAttribute('position').array instanceof Int16Array);
  assert.equal(mesh.geometry.getAttribute('position').normalized, true);
  assert.ok(floatGeom.getAttribute('position').array instanceof Float32Array, 'caller geometry stays untouched for picking/lift');

  const inst = new THREE.Matrix4();
  mesh.getMatrixAt(0, inst);
  const full = new THREE.Matrix4().multiplyMatrices(mesh.matrix, inst);
  const posAttr = mesh.geometry.getAttribute('position');
  for (let v = 0; v < 3; v++) {
    const qv = new THREE.Vector3(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v)).applyMatrix4(full);
    const ev = new THREE.Vector3(origCoords[v * 3], origCoords[v * 3 + 1], origCoords[v * 3 + 2]).applyMatrix4(placement);
    // 4e-8 Mercator units = 1 metre, so 4e-11 = 1 millimetre.
    assert.ok(qv.distanceTo(ev) < 4e-11, `vertex ${v} reconstructed within < 1 mm (${qv.distanceTo(ev) / 4e-8 * 1000} mm)`);
  }

  // Lift vertices higher than initial maxAbs and verify updateGeometry updates both Int16 positions and posScale.
  const lifted = origCoords.slice();
  lifted[7] = 29.5;
  floatGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lifted), 3));
  floatGeom.boundingBox = null;
  floatGeom.boundingSphere = null;
  assert.ok(batch.updateGeometry('float-house', floatGeom));
  mesh.getMatrixAt(0, inst);
  const fullAfter = new THREE.Matrix4().multiplyMatrices(mesh.matrix, inst);
  const qv2 = new THREE.Vector3(posAttr.getX(2), posAttr.getY(2), posAttr.getZ(2)).applyMatrix4(fullAfter);
  const ev2 = new THREE.Vector3(lifted[6], lifted[7], lifted[8]).applyMatrix4(placement);
  assert.ok(qv2.distanceTo(ev2) < 4e-11, 'lifted vertex reconstructed within < 1 mm after updateGeometry');
});
