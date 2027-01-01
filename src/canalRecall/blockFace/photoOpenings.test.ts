import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { lngLatToRd, NSGI_ALIGNMENT_M } from '../facade/rdNew.ts';
import { windowWallProblems } from '../landmarks/wallOpenings.ts';
import { addPhotoOpenings, BAR_M, openingTriangles, PANE_M, SET_BACK_M } from './photoOpenings.ts';

const at: [number, number] = [4.8545, 52.3709], rd = lngLatToRd(at), anchorRD = [rd.x - NSGI_ALIGNMENT_M.east, rd.y - NSGI_ALIGNMENT_M.north];
/** A pand 10 m wide and 12 m high whose south wall runs through the anchor (z = 0, facing +z). */
const pand = (grid = false) => {
  const g = new T.Group(), wall = new T.Mesh(new T.BoxGeometry(10, 12, 8).translate(0, 6, -4), new T.MeshStandardMaterial({ color: '#885544' }));
  wall.userData = { surface: 'wall' }; if (grid) wall.material.userData = { windowGrid: true };
  g.add(wall); return g;
};
const wall = { at, bearing: 180, width: 10, photo: 'p', rows: [{ sill: 4, h: 1.8, w: 1.2, n: 3, storeys: 2, storey: 3 }, { sill: 0, h: 2.4, w: 1, n: 1, kind: 'door' as const }] };
const colours = { trim: '#ece9e0', glass: '#2a3a42' };

test('stated openings stand on the wall, in front of it and facing the street', () => {
  const g = pand(), r = addPhotoOpenings(g, 'x', anchorRD, [wall], colours);
  assert.equal(r.placed, 7); assert.equal(r.refused, undefined);
  const made = g.children.slice(1) as T.Mesh[], box = new T.Box3(), n = new T.Vector3();
  assert.deepEqual(made.map(m => m.userData.surface).sort(), ['door', 'glass', 'trim']);
  for (const m of made) {
    box.setFromObject(m); assert.ok(box.min.z > -0.01 && box.max.z < BAR_M + 0.01, `${m.name} ${box.min.z}..${box.max.z}`); assert.ok(box.min.y >= -0.001);
    const nn = m.geometry.getAttribute('normal'); for (let i = 0; i < nn.count; i++) assert.ok(n.fromBufferAttribute(nn, i).z > 0, 'faces the street');
  }
});

test('a painted window grid is left alone and said so; a wall further off is another pand\'s', () => {
  assert.deepEqual(addPhotoOpenings(pand(true), 'x', anchorRD, [wall], colours).refused, { 'already an opening': 7 });
  const far = addPhotoOpenings(pand(), 'x', [anchorRD[0], anchorRD[1] + 5], [wall], colours);
  assert.deepEqual([far.placed, far.refused], [0, undefined]);
});

test('no opening has parallel faces within 3 cm (z-fight bands), whatever its kind', () => {
  for (const kind of ['window', 'arch', 'round', 'door', 'shop', 'band', 'board'] as const) {
    const { frame, pane } = openingTriangles({ sill: 1, h: 2, w: 2, n: 1, kind });
    assert.ok(pane.length > 0 && frame.length > 0, kind);
    for (let i = 2; i < pane.length; i += 3) assert.equal(pane[i], PANE_M);
    for (let i = 2; i < frame.length; i += 3) assert.ok([0, PANE_M, BAR_M].includes(frame[i]));
  }
});

test('each part carries the material slot the large-recipe exporter needs', () => {
  const g = pand(); addPhotoOpenings(g, 'x', anchorRD, [wall], colours);
  assert.deepEqual((g.children.slice(1) as T.Mesh[]).map(m => m.userData.materialSlot).sort(), ['door', 'frame', 'glass']);
});

test('a wall without its photo, or a row without a size, is named', () => {
  assert.deepEqual(windowWallProblems([wall]), []);
  assert.match(windowWallProblems([{ ...wall, photo: '' }])[0], /^\[0\]\.photo/);
  assert.match(windowWallProblems([{ ...wall, rows: [{ sill: 1, h: 0, w: 1, n: 1 }] }])[0], /^\[0\]\.rows\[0\]/);
  assert.match(windowWallProblems([])[0], /non-empty/);
});

test('with `cut` the openings stand in holes in the wall, a door above its step', () => {
  const g = pand(), r = addPhotoOpenings(g, 'x', anchorRD, [wall], colours, { cut: true });
  assert.equal(r.placed, 7); assert.equal(r.onWall, undefined);
  const box = new T.Box3(), brick = g.children[0] as T.Mesh, ray = new T.Raycaster();
  for (const m of g.children.slice(1)) { box.setFromObject(m); assert.ok(box.max.z < -0.07 && box.min.z > -SET_BACK_M - 1e-6, `${m.name} ${box.min.z}..${box.max.z}`); }
  g.updateMatrixWorld(true);
  const hit = (x: number, y: number) => { ray.set(new T.Vector3(x, y, 5), new T.Vector3(0, 0, -1)); return ray.intersectObject(brick).length; };
  assert.equal(hit(0, 5), 0, 'the wall is open behind the middle window'); assert.ok(hit(1.7, 5) > 0, 'and closed beside it');
  assert.ok(hit(0, 0.03) > 0, 'a step under the door');
});

test('a board stays on the wall and is counted', () => {
  const r = addPhotoOpenings(pand(), 'x', anchorRD, [{ ...wall, rows: [{ sill: 3, h: 1, w: 4, n: 1, kind: 'board' as const }] }], colours, { cut: true });
  assert.deepEqual(r.onWall, { board: 1 });
});

test('with `shopVoidM` a shop window is cut open for the live shop, with a dark back and no glass, and returned as a void', () => {
  const shop = { ...wall, rows: [{ sill: 0.5, h: 2.5, w: 3, n: 1, kind: 'shop' as const }] };
  const g = pand(), r = addPhotoOpenings(g, 'x', anchorRD, [shop], colours, { shopVoidM: 1.5 });
  assert.equal(r.placed, 1); assert.equal(r.voids?.length, 1);
  const v = r.voids![0];
  assert.ok(Math.abs(Math.hypot(v.b[0] - v.a[0], v.b[2] - v.a[2]) - 3) < 0.01, 'the mouth is the window\'s width');
  assert.ok(Math.abs(v.a[1] - 0.5) < 0.01 && Math.abs(v.heightM - 2.5) < 0.01, 'from the sill up');
  assert.ok(v.outward[1] > 0.99, 'facing the street'); assert.equal(v.depthM, 1.5);
  assert.deepEqual(g.userData.photoShopVoids, r.voids);
  assert.ok(!g.children.some(m => (m as T.Mesh).userData.surface === 'glass'), 'no pane');
  const brick = g.children[0] as T.Mesh, ray = new T.Raycaster(); g.updateMatrixWorld(true);
  ray.set(new T.Vector3(0, 1.5, 5), new T.Vector3(0, 0, -1));
  const hits = ray.intersectObjects(g.children);
  assert.ok(hits[0].object !== brick && Math.abs(hits[0].point.z + 1.48) < 0.01, 'the void\'s dark back stands 1.5 m in');
});

test('a shop window that cannot be cut that deep is cut shallower; a window row is never a void', () => {
  const g = pand(), inner = new T.Mesh(new T.PlaneGeometry(10, 12).translate(0, 6, -1.2), new T.MeshStandardMaterial());
  inner.userData = { surface: 'trim' }; g.add(inner);
  const r = addPhotoOpenings(g, 'x', anchorRD, [{ ...wall, rows: [{ sill: 0.5, h: 2.5, w: 3, n: 1, kind: 'shop' as const }, { sill: 5, h: 1.5, w: 1, n: 2 }] }], colours, { shopVoidM: 1.5 });
  assert.equal(r.voids?.length, 1); assert.equal(r.voids![0].depthM, 0.9);
});
