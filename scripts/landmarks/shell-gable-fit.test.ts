import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bellCrestOutline, frameCoords, isSymmetric, pointedGableOutline, reshapeShell, rollaagCourse} from './shell-gable-fit';
import {signedArea} from './neck-gable';
import type {Frame} from './nearbar-kit';
import type {Surface} from './worship-shell';

// a front along +x at z = 0, the building to the north (z < 0): outward normal +z
const f: Frame = {origin: [0, 0], tangent: [1, 0], n: [0, 1]};

test('frameCoords: t along the wall, d positive into the building', () => {
  assert.deepEqual(frameCoords(f, 3, -2), {t: 3, d: 2});
});

test('outlines are symmetric about their axis and wound counter-clockwise', () => {
  const p = pointedGableOutline({axis: 5, half: 2.7, footY: 14.3, apexY: 18.1});
  assert.ok(isSymmetric(p, 5));
  assert.ok(signedArea(p) > 0);
  const b = bellCrestOutline({axis: 3.4, half: 1.8, neckHalf: 0.8, footY: 20, shoulderY: 21, neckTopY: 21.3});
  assert.ok(isSymmetric(b, 3.4));
  assert.ok(signedArea(b) > 0);
  assert.ok(Math.abs(Math.max(...b.map(q => q[1])) - 22.1) < 1e-9);
});

test('reshapeShell clamps a lopsided front to one eaves line, snaps the ridge and drops collapsed walls', () => {
  const surfaces: Surface[] = [
    // the front wall with an off-centre lump at x = 3 (18.4 m) and eaves of 13.9 and 14.7
    {type: 'WallSurface', rings: [[[0, 0, 0], [10, 0, 0], [10, 14.7, 0], [3, 18.4, 0], [0, 13.9, 0]]]},
    // a 30 cm step between roof planes, 2.5 m back
    {type: 'WallSurface', rings: [[[2, 17.1, -2.5], [4, 17.1, -2.5], [4, 17.6, -2.5], [2, 17.6, -2.5]]]},
    // a ground-floor wall far below the eaves is untouched
    {type: 'WallSurface', rings: [[[0, 0, -0.1], [0, 5, -0.1], [0, 5, -3], [0, 0, -3]]]},
  ];
  const out = reshapeShell(surfaces, {fronts: [{frame: f, t0: 0, t1: 10, front: 0.6, eaves: 14.3, ridge: {lo: 16.8, hi: 18.6, to: 17.4, maxDepth: 4}}]});
  assert.equal(out.length, 2);
  assert.deepEqual(out[0].rings[0].map(p => p[1]), [0, 0, 14.3, 14.3, 14.3]);
  assert.deepEqual(out[1].rings[0].map(p => p[1]), [0, 5, 5, 0]);
  assert.deepEqual(surfaces[0].rings[0][3], [3, 18.4, 0]); // input untouched
});

test('reshapeShell compresses heights above a level inside a region only', () => {
  const s: Surface[] = [{type: 'RoofSurface', rings: [[[0, 25, 0], [1, 21, 0], [9, 25, 0]]]}];
  const out = reshapeShell(s, {compress: [{inside: x => x < 5, y0: 19, s: 0.5}]});
  assert.deepEqual(out[0].rings[0].map(p => p[1]), [22, 20, 25]);
});

test('reshapeShell snaps a height band inside a region (first matching band wins) and leaves the rest', () => {
  const s: Surface[] = [{type: 'RoofSurface', rings: [[[0, 13.6, 0], [1, 22.7, 0], [2, 18, 0], [9, 13.6, 0]]]}];
  const out = reshapeShell(s, {snap: [{inside: x => x < 5, lo: 12.9, hi: 15.3, to: 14}, {inside: x => x < 5, lo: 13, hi: 23, to: 99}, {inside: () => true, lo: 21, hi: 23, to: 22.3}]});
  assert.deepEqual(out[0].rings[0].map(p => p[1]), [14, 99, 99, 13.6]);
});

test('bellCrestOutline headRise: a flatter head over the same neck; absent, the half-round exactly as before', () => {
  const g = {axis: 3, half: 2, neckHalf: 1.2, footY: 10, shoulderY: 12, neckTopY: 12.2};
  const round = bellCrestOutline(g);
  assert.deepEqual(bellCrestOutline({...g, headRise: undefined}), round);
  assert.deepEqual(bellCrestOutline({...g, headRise: 1.2}), round);
  const flat = bellCrestOutline({...g, headRise: 0.5});
  assert.equal(+Math.max(...round.map(p => p[1])).toFixed(6), 13.4);
  assert.equal(+Math.max(...flat.map(p => p[1])).toFixed(6), 12.7);
  assert.equal(flat.length, round.length);
  assert.ok(isSymmetric(flat, 3));
});

// ---- rollagen (lane mon-herengracht-pass2-20261212) ----------------------------------------------------------------------
test('rollaagCourse: a band over the top of the outline, inside it, not along the foot', () => {
  const g = {axis: 0, half: 3, neckHalf: 1, footY: 10, shoulderY: 11.5, neckTopY: 13};
  const ring = bellCrestOutline(g), {band, joints} = rollaagCourse(ring, 0.2);
  assert.equal(band.length, 2 * ring.length);
  assert.equal(joints.length, 0);
  // the outer edge is the outline from the right foot round to the left foot
  assert.deepEqual(band[0], ring[1]);
  assert.deepEqual(band[ring.length - 1], ring[0]);
  // every inner point lies inside the outline's box and no lower than the foot
  for (const p of band.slice(ring.length)) { assert.ok(Math.abs(p[0]) < 3 && p[1] >= 10 - 1e-9 && p[1] < 14); }
  // the crown's inner point sits a band width under the crown
  const crown = Math.max(...ring.map(p => p[1])), innerTop = Math.max(...band.slice(ring.length).map(p => p[1]));
  assert.ok(Math.abs(crown - innerTop - 0.2) < 0.02);
});
test('rollaagCourse: radial joints at the pitch, each across the band', () => {
  const tri = pointedGableOutline({axis: 0, half: 2, footY: 0, apexY: 2});
  const {joints} = rollaagCourse(tri, 0.25, {pitch: 0.5, joint: 0.02});
  const total = 2 * Math.hypot(2, 2);
  assert.equal(joints.length, Math.floor((total - 0.25) / 0.5) + 1);
  for (const q of joints) { assert.equal(q.length, 4); const L = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]); assert.ok(L <= 0.5 + 1e-9 && (q[0][1] < 0.4 || L > 0.24)); assert.ok(q.every(p => p[1] >= -0.02)); }
  assert.throws(() => rollaagCourse(tri, 0));
});

test('bellCrestOutline shoulder: convex and ogee keep the foot, neck and head; absent, the flare exactly as before', () => {
  const g = {axis: 3, half: 2, neckHalf: 0.8, footY: 10, shoulderY: 12, neckTopY: 12.3};
  const flare = bellCrestOutline(g);
  assert.deepEqual(bellCrestOutline({...g, shoulder: undefined}), flare);
  // the flare's mid-shoulder point at 45 deg: x0 + dx sin, y0 + dy (1 - cos)
  const right = (o: [number, number][]) => o.filter(q => q[0] > 3 && q[1] < 12 - 1e-9 && q[1] > 10 + 1e-9);
  for (const shoulder of ['convex', 'ogee'] as const) {
    const o = bellCrestOutline({...g, shoulder});
    assert.equal(o.length, flare.length);
    assert.ok(isSymmetric(o, 3));
    assert.ok(signedArea(o) > 0);
    assert.deepEqual([o[0], o[1]], [flare[0], flare[1]]);
    assert.equal(Math.max(...o.map(q => q[1])), Math.max(...flare.map(q => q[1])));
  }
  // between foot (5, 10) and neck (3.8, 12): the convex shoulder lies outside the chord, the flare inside it
  const chordX = (y: number) => 5 - 1.2 * (y - 10) / 2;
  assert.ok(right(bellCrestOutline({...g, shoulder: 'convex'})).every(q => q[0] > chordX(q[1]) - 1e-9));
  assert.ok(right(flare).every(q => q[0] < chordX(q[1]) + 1e-9));
  // the ogee: outside the chord in its lower half, inside it in its upper half
  const og = right(bellCrestOutline({...g, shoulder: 'ogee'}));
  assert.ok(og.filter(q => q[1] < 10.9).every(q => q[0] >= chordX(q[1]) - 1e-9));
  assert.ok(og.filter(q => q[1] > 11.1).every(q => q[0] <= chordX(q[1]) + 1e-9));
});
