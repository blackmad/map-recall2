import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChunk, type MeshBuilding } from '../threeBuildingMesh.js';
import { drapeRange } from '../ownGround/placement.js';
import { LOW_FLOOR, lowPieces, lowSidesOf, lowStoreys, packSide, unpackSides } from './lowFloor.js';
import { LOW_SIDES } from './lowFloor.data.js';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test('a side packs to its bearing and drop, and back', () => {
  const [s] = unpackSides(packSide(92, 2.64));
  near(s.nx, 1); near(s.ny, 0); near(s.dropM, 2.55, 0.06);
  assert.equal(unpackSides(packSide(0, 9)).length, 1); // a very deep drop stays in its digit
});

test('one storey on a low drop, two on a deep one, none on a plinth', () => {
  assert.equal(lowStoreys(1.2), null);
  assert.deepEqual(lowStoreys(2.5), { n: 1, storeyM: 2.5, riseM: 0, leftM: 0 });
  near(lowStoreys(1.6)!.storeyM, 2.05); near(lowStoreys(1.6)!.riseM, LOW_FLOOR.riseM); // a low one reaches up a little
  assert.equal(lowStoreys(5)!.n, 2);
  for (let d = 1.25; d < 5.5; d += 0.1) { const s = lowStoreys(d)!; assert.ok(s.storeyM >= 1.7 - 1e-9 && s.storeyM <= LOW_FLOOR.maxStoreyM && s.leftM >= -1e-9 && s.leftM < 1.2, `${d}`); }
});

test('the pieces cover the wall once, with one garden door', () => {
  for (const drop of [2.2, 5]) {
    const p = lowPieces(1, 9, drop, 2.5, true), area = p.reduce((a, q) => a + (q.a1 - q.a0) * (q.z1 - q.z0), 0), st = lowStoreys(drop)!;
    near(area, 8 * st.n * st.storeyM); assert.equal(p.filter(q => q.door).length, 1);
    assert.ok(p.every(q => q.z1 <= LOW_FLOOR.riseM + 1e-9));
  }
  assert.equal(lowPieces(0, 2, 2.5, 2.5, true).length, 0);
});

const first = /(?:^| )(\w+):\w\w(?= )/.exec(LOW_SIDES)![1], ID = `NL.IMBAG.Pand.0363100012${String(parseInt(first, 36)).padStart(6, '0')}`; // a house with one low side
const house = (id: string): MeshBuilding => { // a 9 by 8 m house turned so one wall faces its low side
  const [s] = lowSidesOf(id), ux = s.ny, uy = -s.nx, kx = 111_320 * Math.cos(52.38 * Math.PI / 180), ky = 110_540;
  const at = (a: number, b: number) => [4.93 + (ux * a + s.nx * b) / kx, 52.38 + (uy * a + s.ny * b) / ky];
  return { id, polygons: [[[at(0, 0), at(9, 0), at(9, 8), at(0, 8), at(0, 0)]]], heightM: 7, minHeightM: 0, style: 'canal', wallHex: '#8a5a44' } as unknown as MeshBuilding;
};
const build = (id: string) => buildChunk([house(id)], { lng: 4.93, lat: 52.38 });

test('the named house gets a floor under its base on its low side only, and it moves with the house', () => {
  const on = build(ID), side = lowSidesOf(ID)[0], st = lowStoreys(side.dropM)!;
  const low: number[] = [];
  for (let v = 0; v < on.positions.length / 3; v++) if (on.positions[v * 3 + 2] < -0.01) low.push(v);
  assert.ok(low.length >= 2, 'no floor under the base');
  near(Math.min(...low.map(v => on.positions[v * 3 + 2])), st.riseM - st.n * st.storeyM, 1e-3);
  const pos = Float32Array.from(on.positions), ground = 1.2 - side.dropM;
  drapeRange(pos, 0, pos.length / 3, 0, 1.2, () => ground);
  for (const v of low) near(pos[v * 3 + 2], on.positions[v * 3 + 2] + 1.2, 1e-3);
  const again = Float32Array.from(pos);
  drapeRange(again, 0, again.length / 3, 1.2, 1.2, () => ground); // lifted twice: the same place
  for (let v = 0; v < pos.length / 3; v++) near(again[v * 3 + 2], pos[v * 3 + 2], 1e-3);
});

test('another house, and every house with the switch off, is as it was', () => {
  const g = globalThis as { __canalRecallLowFloors?: boolean };
  const lowest = (id: string, like = id) => { const c = buildChunk([{ ...house(like), id }], { lng: 4.93, lat: 52.38 }); let z = 0; for (let k = 2; k < c.positions.length; k += 3) z = Math.min(z, c.positions[k]); return z; };
  assert.ok(lowest('NL.IMBAG.Pand.0363100099999999', ID) > -0.01);
  g.__canalRecallLowFloors = false;
  try { assert.ok(lowest(ID) > -0.01); } finally { delete g.__canalRecallLowFloors; }
});

// Three of the backs on the water by the Nieuwendammerdijk in the picture David was answered with (2 Jan 2027).
test('the backs on the Nieuwendammer Ham have their lower floor', () => {
  for (const n of ['160128', '161108', '160239']) assert.ok(lowSidesOf(`NL.IMBAG.Pand.0363100012${n}`).some(s => s.ny < -0.9), n);
});
