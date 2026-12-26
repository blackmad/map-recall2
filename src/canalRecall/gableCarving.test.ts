import test from 'node:test';
import assert from 'node:assert/strict';
import { carveGable, carvedGablesOn, carvingOf, type GableCarvingKind } from './gableCarving.ts';
import { gablePiecesForOutline, gableProfile, planBuildingRoof, roofTriangles, roofTrianglesForOutline, type GableShape, type RoofPlan } from './roofMesh.ts';
import { RoofSink } from './roofSink.ts';
import type { StreetFacing } from './streetGableEnds.ts';

const dims = { bayM: 2, storeyM: 3, cellM: 1 };
function carve(shape: GableShape, kind: GableCarvingKind, W = 5.6, R = 3.2) {
  const s = new RoofSink({ cx: 0, cy: 0, ux: 1, uy: 0, len: 10, wid: W, coverage: 1, maxDev: 0 }, 0, dims), prof = gableProfile(shape, W, R);
  carveGable(s, { shape, prof, f: 5, e: 1, hex: '#eeeeee', kind });
  return { tris: s.out, top: Math.max(...prof.map(p => p[1])) };
}

test('only a described gable is carved, and only what its reading says', () => {
  assert.equal(carvingOf({ monumentGable: 'neck' }), 'plain');
  assert.equal(carvingOf({ monumentGable: 'bell', readCarving: 'rich' }), 'rich');
  assert.equal(carvingOf({ monumentGable: 'cornice', readCarving: 'crest' }), 'crest');
  assert.equal(carvingOf({ monumentGable: 'cornice' }), undefined);
  assert.equal(carvingOf({ monumentGable: 'step', readCarving: 'rich' }), undefined);
  assert.equal(carvingOf({ facadeStyle: 'canal' }), undefined);
  assert.equal(carvedGablesOn('?carvedGables=0'), false);
});

test('the carving stays on its own front: within the party walls, close to the wall, not far over the gable', () => {
  for (const [shape, kind] of [['neck', 'plain'], ['neck', 'rich'], ['bell', 'plain'], ['bell', 'rich'], ['raisedNeck', 'rich'], ['cornice', 'crest']] as const) for (const W of [4.2, 5.6, 8]) {
    const { tris, top } = carve(shape, kind, W);
    assert.ok(tris.length > 0, `${shape} ${kind} ${W}`);
    for (const t of tris) for (const [u, v, z] of t.p) {
      assert.ok(Math.abs(v) <= W / 2 + 0.05, `${shape} ${kind} ${W}: ${v} across`);
      assert.ok(u > 4.6 && u < 5.5, `${shape} ${kind}: ${u} off the wall`);
      assert.ok(z > -0.01 && z < top + 3.1, `${shape} ${kind}: ${z} up`);
    }
  }
});

test('a carved gable stays cheap: at most 200 triangles, and 310 for the few carved attics', () => {
  for (const [shape, kind] of [['neck', 'plain'], ['neck', 'rich'], ['bell', 'rich'], ['cornice', 'crest']] as const) assert.ok(carve(shape, kind).tris.length <= (kind === 'crest' ? 320 : 205), `${shape} ${kind}: ${carve(shape, kind).tris.length}`);
  assert.ok(carve('neck', 'plain').tris.length < carve('neck', 'rich').tris.length);
});

test('a shed-sized gable and a gable of another kind get none', () => {
  assert.equal(carve('neck', 'rich', 2.8).tris.length, 0);
  assert.equal(carve('step', 'rich').tris.length, 0);
  assert.equal(carve('cornice', 'plain').tris.length, 0);
});

test('a shell is closed behind, so it does not look hollow from the street behind', () => {
  const back = carve('neck', 'rich').tris.filter(t => t.p.every(q => q[0] === t.p[0][0]) && t.n[0] < 0);
  assert.ok(back.length > 15, String(back.length));
});

test('a carved attic is drawn on a cornice whose roof needs no cut', () => {
  const rect = { cx: 0, cy: 0, ux: 1, uy: 0, len: 12, wid: 6, coverage: 1, maxDev: 0 }, plan = { kind: 'gable', gable: 'cornice', riseM: 2.2, dormers: false, material: 'slate', tone: 0.5, seed: 'x', chimney: false, accents: true } as RoofPlan;
  const count = (carving?: GableCarvingKind) => roofTriangles(rect, { ...plan, carving }, 10, dims).length;
  assert.ok(count('crest') > count() + 200);
});

test('a described gable stands on the street front of a house with a narrow front part', () => {
  // 5 m wide on the street (y = 0) for 6 m, then 8 m wide for 10 m: the wide back part is the main roof piece.
  const m = [[0, 0], [5, 0], [5, 6], [8, 6], [8, 16], [0, 16]] as Array<[number, number]>, kx = 111_320 * Math.cos(52.37 * Math.PI / 180);
  const origin = { lng: 4.89, lat: 52.37 }, outer = [...m, m[0]].map(([x, y]) => [origin.lng + x / kx, origin.lat + y / 110_540]);
  const street: StreetFacing = w => (w.ny < -0.7 ? 5 + (w.y0 + w.y1) / 2 : Infinity);
  const plan = planBuildingRoof('x', 'canal', 13, 0, m, undefined, 1700, 'neck')!;
  const front = gablePiecesForOutline(outer, origin, plan, kx, street).filter(p => [0, 1].some(i => p.plan.gableEnds?.[i] !== false && p.plan.streetEnds?.[i] !== false));
  assert.equal(front.length, 1);
  const tris = roofTrianglesForOutline(outer, origin, { ...plan, carving: 'rich' }, 13 - plan.riseM, dims, kx, street);
  assert.ok(tris.some(t => t.part === 'trim' && t.p.every(q => q[1] < 0.5 && q[2] > 13 - plan.riseM + 1)), 'no crown over the front wall');
});
