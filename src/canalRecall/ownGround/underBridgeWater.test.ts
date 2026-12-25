import assert from 'node:assert/strict';
import test from 'node:test';
import { quayUnderDeck } from './decks.ts';
import { carryUnderBridges } from './underBridgeWater.ts';
import { quayWallMesh, underDeckTop } from './water.ts';
import type { Vec2 } from './surface.ts';

// A canal 20 m wide running north, under an 18 m wide bridge (y 0..18): its water polygons stop at both faces.
const Z = -1.77, water = (x: number, y: number) => x > 0 && x < 20 && (y < 0 || y > 18);
const deck = (x: number, y: number) => x > -4 && x < 24 && y > -2 && y < 20;
// Water on the left: up the east bank, across the canal at the bridge's south face, down the west bank; and the north part.
const south: Vec2[] = [[20, -60], [20, 0], [0, 0], [0, -60]], north: Vec2[] = [[0, 80], [0, 18], [20, 18], [20, 80]];
const skip = quayUnderDeck(deck, water), street = () => 0.5;
const faces = (m: { positions: number[]; indices: number[] }, on: (x: number, y: number) => boolean) => {
  let n = 0;
  for (let t = 0; t < m.indices.length; t += 3) { const p = [0, 1, 2].map((k) => m.indices[t + k] * 3), x = p.reduce((s, i) => s + m.positions[i], 0) / 3, y = p.reduce((s, i) => s + m.positions[i + 1], 0) / 3; if (on(x, y)) n++; }
  return n;
};

test('under a deck a shore across the canal is left out, a real bank keeps its wall up into the deck', () => {
  assert.equal(skip(10, 0, 0, 1), true, 'the canal goes on behind it');
  assert.equal(skip(20, -1, 1, 0), 'under', 'a bank');
  assert.equal(skip(20, -30, 1, 0), false, 'open sky');
  const m = quayWallMesh({ polygons: [], shores: [south, north] }, street, Z, 2, 0.35, skip, undefined, undefined, undefined, underDeckTop(street, () => 0));
  assert.equal(faces(m, (x, y) => x > 2 && x < 18 && y > -1 && y < 19), 0, 'nothing across the canal');
  // BRU0096, Prinsengracht at the Leidsegracht: this metre of bank had no wall and the sky showed through.
  assert.ok(faces(m, (x, y) => Math.abs(x - 20) < 0.5 && y > -2 && y < 0) > 0);
  const top = Math.max(...m.positions.filter((_, i) => i % 3 === 2 && Math.abs(m.positions[i - 2] - 20) < 0.01 && m.positions[i - 1] > -1.9 && m.positions[i - 1] < 0));
  assert.ok(top < 0.5, 'and stops inside the slab');
});

test('a wall under a viaduct ends at the bank, not eight metres up at its deck', () => {
  assert.equal(underDeckTop(() => 8, () => 0.4)(0, 0), 0.4);
  assert.equal(underDeckTop(() => 1, () => 0.4)(0, 0), 0.8);
});

test('the water goes on under the bridge once, from face to face, with a wall on each side', () => {
  const got = carryUnderBridges({ shores: [south, north] }, (x, y, nx, ny) => skip(x, y, nx, ny) === true, water, Z, 60);
  const p = got.water.positions, I = got.water.indices; let area = 0;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], up = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]);
    assert.ok(up > 0, 'faces up');
    area += up / 2;
  }
  assert.ok(area > 18 * 18 && area < 20 * 20, `${area.toFixed(0)} m2: one sheet, though both faces' shores ask for it`);
  assert.ok(p.every((v, i) => i % 3 !== 2 || v === Z));
  assert.equal(got.shores.length, 2);
  for (const [a, b] of got.shores) {
    // Water on the left of the shore's direction: the walls face each other across the canal.
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], left = [-(b[1] - a[1]), b[0] - a[0]];
    assert.ok((10 - mid[0]) * left[0] > 0 && Math.abs(b[1] - a[1]) > 15);
  }
});

test('a bridge whose water is mapped through gets nothing added', () => {
  const through = (x: number, _y: number) => x > 0 && x < 20;
  const got = carryUnderBridges({ shores: [[[20, -60], [20, 80]], [[0, 80], [0, -60]]] }, (x, y, nx, ny) => quayUnderDeck(deck, through)(x, y, nx, ny) === true, through, Z, 60);
  assert.equal(got.water.indices.length, 0);
  assert.equal(got.shores.length, 0);
});
