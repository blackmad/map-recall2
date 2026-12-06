import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Frame} from './nearbar-kit';
import {curtainGrid, divisions, punchedWindows, ribbonStoreys, roundColumns, roundedGlassJamb, twoTierShopfront} from './glazing-systems-kit';

const sink = () => {
  const parts: {g: T.BufferGeometry; c: string}[] = [];
  const b = {add: (g: T.BufferGeometry, c: string, x = 0, y = 0, z = 0, angle = 0) => { g.rotateY(angle); g.translate(x, y, z); parts.push({g, c}); }} as unknown as BuildingTools;
  return {parts, b};
};
/** A wall along +x whose outside is +z. */
const F: Frame = {origin: [0, 0], tangent: [1, 0], n: [0, 1]};
const box = (parts: {g: T.BufferGeometry}[]) => {
  const bb = new T.Box3();
  for (const p of parts) { p.g.computeBoundingBox(); bb.union(p.g.boundingBox!); }
  return bb;
};

test('divisions spans both ends in round(span / pitch) parts', () => {
  assert.deepEqual(divisions(0, 10, 2.5), [0, 2.5, 5, 7.5, 10]);
  assert.deepEqual(divisions(0, 10, 3), [0, 10 / 3, 20 / 3, 10]);
  assert.deepEqual(divisions(5, 5, 1), []);
});

test('ribbonStoreys stops under topY and stays in front of the wall', () => {
  const {parts, b} = sink();
  const n = ribbonStoreys(b, F, {t0: 0, t1: 10, y0: 8, storeyH: 3, storeys: 6, spandrelH: .5, mullionPitch: 2.5, topY: 20,
    glass: 'glass', mullion: 'stone', spandrel: 'stone'});
  assert.equal(n, 4); // storeys at 8, 11, 14, 17; the one at 20 has no glass under topY
  const bb = box(parts);
  assert.ok(bb.min.z >= -1e-6 && bb.max.z <= .22 + 1e-6, `z ${bb.min.z}..${bb.max.z}`);
  assert.ok(bb.max.y <= 20 + 1e-6 && bb.min.y >= 8 - 1e-6);
  assert.equal(parts.filter(p => p.c === 'glass').length, 4);
});

test('curtainGrid draws one glass panel and frames at every column and row', () => {
  const {parts, b} = sink();
  curtainGrid(b, F, {t0: 0, t1: 6, y0: 0, y1: 9, colPitch: 1.5, rowYs: [3, 6], glass: 'glass', frame: 'frame'});
  assert.equal(parts.filter(p => p.c === 'glass').length, 1);
  assert.equal(parts.filter(p => p.c === 'frame').length, 5 + 4);
});

test('twoTierShopfront stacks its tiers and returns the head height', () => {
  const {parts, b} = sink();
  const top = twoTierShopfront(b, F, {t0: 0, t1: 8, plinthH: .3, lowerH: 2.7, bandH: .7, upperH: 1.8, lowerPitch: 2, upperPitch: 2,
    glass: 'glass', frame: 'frame', band: 'bronze', plinth: 'bronze', doors: [{t: 4, w: 1.8, col: 'dark'}]});
  assert.ok(Math.abs(top - (.3 + 2.7 + .7 + 1.8 + .18)) < 1e-9);
  assert.ok(Math.abs(box(parts).max.y - top) < 1e-6);
  assert.equal(parts.filter(p => p.c === 'dark').length, 1);
});

test('punchedWindows and roundColumns place one unit per position', () => {
  const {parts, b} = sink();
  assert.equal(punchedWindows(b, F, {ts: [1, 3, 5], ys: [1, 4], w: 1, h: 1.5, glass: 'glass', frame: 'frame', sill: 'stone'}), 6);
  assert.equal(parts.filter(p => p.c === 'glass').length, 6);
  const c = sink();
  roundColumns(c.b, [[0, 0], [5, 0]], 0, 6, .25, 'stone');
  const bb = box(c.parts);
  assert.equal(c.parts.length, 2);
  assert.ok(Math.abs(bb.min.y) < 1e-6 && Math.abs(bb.max.y - 6) < 1e-6);
});

test('roundedGlassJamb: a quarter cylinder from the back plane to the reveal, facing into the opening', () => {
  const {parts, b} = sink();
  // right-hand jamb at t = 5 of an opening lying to its left, 0.7 m deep
  const n = roundedGlassJamb(b, F, {t: 5, side: -1, y0: 1, y1: 4, depth: 0.7, steps: 4, transoms: [2, 3, 4.5], glass: 'glass', frame: 'dark'});
  assert.equal(n, 8 + 2 * 8); // glass strip + two transoms (4.5 lies above y1)
  const glass = parts.filter(p => p.c === 'glass'), bb = box(glass);
  assert.ok(Math.abs(bb.max.x - 5) < 1e-6 && Math.abs(bb.min.x - (5 - 0.68)) < 1e-6, `x ${bb.min.x}..${bb.max.x}`);
  assert.ok(Math.abs(bb.min.z + 0.7) < 1e-6 && Math.abs(bb.max.z + 0.02) < 1e-6, `z ${bb.min.z}..${bb.max.z}`);
  assert.ok(bb.min.y === 1 && bb.max.y === 4);
  // every glass face looks towards the curve's centre (x 4.32, z -0.02): out of the wall (+z) and back into the opening (-x)
  const pos = glass[0].g.getAttribute('position');
  for (let i = 0; i < pos.count; i += 3) {
    const a = new T.Vector3().fromBufferAttribute(pos, i), c = new T.Vector3().fromBufferAttribute(pos, i + 1), d = new T.Vector3().fromBufferAttribute(pos, i + 2);
    const nrm = c.clone().sub(a).cross(d.clone().sub(a)), mid = a.clone().add(c).add(d).divideScalar(3);
    assert.ok(nrm.dot(new T.Vector3(4.32 - mid.x, 0, -0.02 - mid.z)) > 0);
  }
  // a left-hand jamb mirrors it
  const m = sink();
  roundedGlassJamb(m.b, F, {t: 2, side: 1, y0: 0, y1: 1, depth: 0.5, glass: 'glass', frame: 'dark'});
  const mb = box(m.parts);
  assert.ok(Math.abs(mb.min.x - 2) < 1e-6 && Math.abs(mb.max.x - 2.48) < 1e-6);
  assert.throws(() => roundedGlassJamb(m.b, F, {t: 0, side: 1, y0: 1, y1: 1, depth: 0.5, glass: 'glass', frame: 'dark'}));
});
