import test from 'node:test';
import assert from 'node:assert/strict';
import { measureView, blobs, faultsOf, marksNear, shareOf, type Facts } from './measures.js';
import { NOTHING, draw, pointAt, viewOf, type Camera, type Drawable } from './raster.js';
import { sampleViews, type Way } from './poses.js';
import { RAIL_OFFSET, RED_OFFSET } from '../ownGround/gameGround.js';
import { OFFSETS } from '../../../scripts/rider-eye/measure.js';

const CAMERA: Camera = { eye: [0, 0, 1.8], bearingDeg: 0, downDeg: 5, vfovDeg: 65, width: 320, height: 200, near: 0.172, far: 2500 };
const quad = (code: number, x0: number, y0: number, x1: number, y1: number, z: number, more: Partial<Drawable> = {}): Drawable => ({ code, positions: [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], indices: [0, 1, 2, 0, 2, 3], offset: 0, doubleSided: false, ...more });
const FACTS: Facts = { ground: () => true, wrong: () => false, level: () => true, deckless: () => false, covered: () => true, floorZ: 0 };
const sum = (m: Uint8Array): number => m.reduce((s, v) => s + v, 0);
const view = viewOf(CAMERA);

test('a flat floor fills everything below the horizon and is seen where it lies', () => {
  const s = draw(view, [quad(1, -500, -500, 500, 500, 0)], 1000), k = 150 * 320 + 200, p = pointAt(view, s, k)!;
  assert.equal(s.code[k], 1); assert.ok(Math.abs(p[2]) < 1e-6, `z ${p[2]}`); assert.ok(p[1] > 0 && p[0] > 0);
  assert.equal(s.code[10], NOTHING);
  for (const m of Object.values(measureView(view, s, FACTS))) assert.equal(sum(m), 0);
});
test('a hole in the floor shows as a hole, and a triangle cut by the near plane leaves none', () => {
  const s = draw(view, [quad(1, -500, -500, 500, 10, 0), quad(1, -500, 12, 500, 500, 0)], 1000), marks = measureView(view, s, FACTS);
  assert.ok(sum(marks.hole) > 300); assert.equal(sum(marks.hole.subarray(180 * 320)), 0);
});
test('the nearer surface wins; two on one plane tie unless a polygon offset parts them', () => {
  const tied = draw(view, [quad(1, -50, 1, 50, 60, 0), quad(2, -50, 1, 50, 60, 0)]), parted = draw(view, [quad(1, -50, 1, 50, 60, 0), quad(2, -50, 1, 50, 60, 0, { offset: 2 })]);
  assert.ok(sum(measureView(view, tied, FACTS).tie) > 1000);
  assert.equal(sum(measureView(view, parted, FACTS).tie), 0); assert.equal(parted.code[150 * 320 + 160], 2);
  assert.equal(draw(view, [quad(1, -50, 1, 50, 60, 0), quad(2, -50, 1, 50, 60, 0.5)]).code[150 * 320 + 160], 2);
});
test('one-sided faces are not seen from behind, and the water cut drops what it cuts', () => {
  const back = { ...quad(1, -50, 1, 50, 60, 0), indices: [0, 2, 1, 0, 3, 2] };
  assert.equal(draw(view, [back]).code[150 * 320 + 160], NOTHING);
  assert.equal(draw(view, [{ ...back, doubleSided: true }]).code[150 * 320 + 160], 1);
  assert.equal(draw(view, [quad(1, -50, 1, 50, 60, 0, { kept: () => false })]).code[150 * 320 + 160], NOTHING);
});
test('a raised pavement without a face is a step; with its face it is not', () => {
  const low = quad(1, -50, 0.5, 50, 8, 0), high = quad(2, -50, 8, 50, 60, 0.4), far = quad(3, -200, 100, 200, 101, -30);
  const face: Drawable = { code: 4, positions: [-50, 8, 0, 50, 8, 0, 50, 8, 0.4, -50, 8, 0.4], indices: [0, 1, 2, 0, 2, 3], offset: 0, doubleSided: true };
  assert.ok(sum(measureView(view, draw(view, [low, high, far]), FACTS).step) > 200);
  assert.equal(sum(measureView(view, draw(view, [low, high, far, face]), FACTS).step), 0);
});
test('a slope across the road is steep; a crease a hand wide beside a kerb is not', () => {
  const lean = (x0: number, x1: number, rise: number): Drawable => ({ ...quad(1, x0, 1, x1, 12, 0), positions: [x0, 1, 0, x1, 1, rise, x1, 12, rise, x0, 12, 0] });
  const steep = (d: Drawable): number => sum(measureView(view, draw(view, [d]), FACTS).steep);
  assert.ok(steep(lean(0.5, 1.3, 0.24)) > 500, 'a slope 80 cm wide');
  assert.ok(draw(view, [lean(0.5, 0.65, 0.045)]).code.filter(c => c === 1).length > 200, 'the crease is in the picture'); assert.equal(steep(lean(0.5, 0.65, 0.045)), 0);
});
test('marks are gathered into pieces and counted round a click', () => {
  const m = new Uint8Array(100); m[0] = m[1] = m[11] = 1; m[77] = 1;
  assert.deepEqual(blobs(m, 10, 10, 2), [{ px: 3, x: 0, y: 0, w: 0.2, h: 0.2 }]);
  assert.equal(marksNear(m, 10, 10, { x: 0.7, y: 0.7 }, 0.1), 1);
});
test('the sample is the same for the same seed and spread by length', () => {
  const ways: Way[] = [{ highway: 'residential', path: [[52.37, 4.9], [52.38, 4.9]] }, { highway: 'residential', path: [[52.37, 4.95], [52.373, 4.95]] }, { highway: 'motorway', path: [[52.3, 4.9], [52.4, 4.9]] }];
  const a = sampleViews(ways, 130, 7), b = sampleViews(ways, 130, 7);
  assert.deepEqual(a, b); assert.equal(a.length, 130);
  assert.ok(Math.abs(a.filter(p => p.lng === 4.9).length - 100) <= 2);
  assert.ok(new Set(a.map(p => p.heading)).size === 2);
});
test('the sampler draws with the game\'s own polygon offsets', () => { assert.deepEqual(OFFSETS, { ...RED_OFFSET, ...RAIL_OFFSET }); });
test('a view is faulty from a piece of the set size on, and a share comes with its range', () => {
  const none = { wrong: [], hole: [], step: [], tie: [], steep: [], deckless: [] }, piece = (px: number) => [{ px, x: 0, y: 0, w: 0.1, h: 0.1 }];
  assert.deepEqual(faultsOf({ ...none, hole: piece(300), steep: piece(2999), tie: piece(9999) }), ['hole']);
  const r = shareOf(100, 1000);
  assert.equal(r.share, 0.1); assert.ok(r.low > 0.08 && r.low < 0.1 && r.high > 0.1 && r.high < 0.121);
});
