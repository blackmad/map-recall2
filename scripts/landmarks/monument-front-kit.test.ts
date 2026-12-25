// The Rijksmuseum of 22 December 2026 (rijksmuseum-builder.ts). The ride notes behind these checks: f8cfe13f "texture fighting", 2b3e9933 "is
// this really a bare wall?" (both the passage front seen from the Museumbrug) and 67465532 "extra windows, windows breaking the roof line".
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildRijksmuseum} from './rijksmuseum-builder';
import footprint from './rijksmuseum-footprints.json';

/** The whole model is built this much above its standing level and sunk by as much in the game (modelBases.json). */
const FOOT = 1.3;
const parts: {g: T.BufferGeometry; c: string}[] = [];
const add = ((g: T.BufferGeometry, c: string, x = 0, y = 0, z = 0, a = 0) => { g.rotateY(a); g.translate(x, y, z); parts.push({g, c}); }) as BuildingTools['add'];
const none = () => { throw Error('not used here'); };
buildRijksmuseum(0, 0, {add, box: (x, y, z, w, h, d, c, a = 0) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, a), hip: none, prism: none, gableRoof: none, window: none, clock: none, sign: () => {}} as unknown as BuildingTools);
const group = new T.Group();
for (const p of parts) { p.g.computeBoundingBox(); group.add(new T.Mesh(p.g, new T.MeshBasicMaterial({side: T.DoubleSide}))); }
group.updateMatrixWorld(true);
const hits = (from: [number, number, number], to: [number, number, number], far = Infinity) => new T.Raycaster(new T.Vector3(...from), new T.Vector3(...to).normalize(), 0, far).intersectObject(group, true);
const boxes = (c: string, keep: (b: T.Box3) => boolean) => parts.filter(p => p.c === c && keep(p.g.boundingBox!)).map(p => p.g.boundingBox!);

test('the passage can be cycled through: nothing within 1.5 m of the mapped cycleway up to 4.4 m, nor on the two footpaths', () => {
  const [, z0, , z1] = footprint.passage.localBounds;
  for (const x of [-1.5, -0.75, 0, 0.75, 1.5, -7.3, 7.3]) for (const y of [1, 2, 3, 4.4]) {
    const block = hits([x, y + FOOT, z1 + 6], [0, 0, -1], z1 - z0 + 14);
    assert.equal(block.length, 0, `blocked at x ${x}, y ${y}, z ${block[0]?.point.z}`);
  }
});

test('the two courtyards stay open under their glass roofs', () => {
  for (const part of footprint.parts.filter(p => (p.tags as Record<string, string>)['roof:material'] === 'glass')) {
    const [x0, z0, x1, z1] = part.bounds;
    assert.equal(hits([(x0 + x1) / 2, 15 + FOOT, (z0 + z1) / 2], [0, -1, 0]).length, 0);
  }
});

test('the front between the towers has its great window, two side windows and the gable with the angel', () => {
  const inBay = (b: T.Box3) => b.min.x > -10.6 && b.max.x < 10.6 && b.min.z > 58;
  const glass = boxes('glass', inBay).map(b => b.max.y - b.min.y);
  assert.equal(glass.filter(h => h > 9).length, 1);
  assert.ok(glass.filter(h => h > 4 && h < 5).length >= 2, glass.join());
  assert.ok(Math.max(...boxes('copper', inBay).map(b => b.max.y)) - FOOT > 34);
});

test('every wall window ends under its own eaves', () => {
  // wings and galleries 19 m, corner pavilions 26 m; the dormers above are stone fronts of their own
  for (const b of boxes('glass', q => q.max.z > 52.5 && Math.abs(q.min.x + q.max.x) / 2 > 22 && Math.abs(q.min.x + q.max.x) / 2 < 49)) {
    const top = b.max.y - FOOT;
    assert.ok(top < 18.5 || b.min.y - FOOT > 19, `window from ${b.min.y - FOOT} to ${top}`);
  }
});

test('the model stays light enough for the street', () => {
  const n = parts.reduce((s, p) => s + (p.g.index?.count ?? p.g.getAttribute('position').count) / 3, 0);
  assert.ok(n < 60000, `${n} triangles`);
});
