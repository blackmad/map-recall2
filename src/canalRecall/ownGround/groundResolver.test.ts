import test from 'node:test';
import assert from 'node:assert/strict';
import type { GroundLayer, PackedMesh } from './groundCell.js';
import { ownerOrder, resolveGround, wholeGround } from './groundResolver.js';
import { validateGround } from './groundValidator.js';

type Layers = Partial<Record<GroundLayer, PackedMesh>>;
const RECT = [0, 0, 20, 20] as const;
/** A flat or tilted rectangle: its height at x0 and x1. */
const pad = (x0: number, y0: number, x1: number, y1: number, za: number, zb = za): PackedMesh => ({ positions: Float32Array.from([x0, y0, za, x1, y0, zb, x1, y1, zb, x0, y1, za]), normals: Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), uvs: Float32Array.from([x0, y0, x1, y0, x1, y1, x0, y1]), indices: Uint32Array.from([0, 1, 2, 0, 2, 3]) });
const faults = (l: Layers) => Object.fromEntries(Object.entries(validateGround(l, RECT).total).filter(([, v]) => v > 0.05).map(([k, v]) => [k, Math.round(v * 10) / 10]));
/** Seen from above. */
const area = (m?: PackedMesh) => { let s = 0; if (m) for (let t = 0; t < m.indices.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => m.indices[t + k] * 3), p = m.positions; s += Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2; } return s; };

test('a street owns its place whatever the drapes came out at, and the land round it joins up', () => {
  for (const z of [0.02, -0.02]) {
    const l = wholeGround({ land: pad(-1, -1, 21, 21, 0), klinker: pad(5, 5, 15, 15, z) }, RECT, null);
    assert.ok(Math.abs(area(l.klinker) - 100) < 0.2, 'the street is whole'); assert.ok(Math.abs(area(l.land) - 384) < 0.2, 'the land is gone under it');
    assert.deepEqual(faults(l), {});
  }
});
test('a pavement a kerb higher keeps its height and gets a face', () => {
  const l = wholeGround({ land: pad(-1, -1, 21, 21, 0), paving: pad(5, 5, 15, 15, 0.14) }, RECT, null);
  assert.deepEqual(faults(l), {}); const p = l.paving!.positions; assert.ok([...l.paving!.indices].some(i => p[i * 3 + 2] < 0), 'the face reaches under the land');
});
test('one long edge over level ground takes one face, not one for every place asked', () => {
  const l = wholeGround({ land: pad(-1, -1, 21, 21, 0), paving: pad(5, 5, 15, 15, 0.14) }, RECT, null);
  assert.ok(l.paving!.indices.length / 3 <= 2 + 8);
});
test('a slit between two surfaces is filled; a wide gap is left as it is', () => {
  assert.deepEqual(faults(wholeGround({ cycle: pad(-1, -1, 9.8, 21, 0), paving: pad(10, -1, 21, 21, 0.01) }, RECT, null)), {});
  assert.ok(faults(wholeGround({ cycle: pad(-1, -1, 8, 21, 0), paving: pad(10, -1, 21, 21, 0) }, RECT, null)).hole > 30);
});
test('a deck over a street leaves it alone', () => {
  const l = resolveGround({ klinker: pad(-1, -1, 21, 21, 0), deckTop: pad(5, 5, 15, 15, 4) }).layers;
  assert.equal(area(l.klinker), 484);
});
test('water only answers to water', () => {
  assert.equal(area(resolveGround({ water: pad(0, 0, 20, 20, 0), land: pad(5, 0, 20, 20, 0.1) }).layers.water), 400);
  assert.equal(ownerOrder()[0], 'water');
});
test('what lies on the ground passes through untouched', () => {
  const paint = pad(1, 1, 2, 2, 0.01); assert.equal(resolveGround({ land: pad(0, 0, 20, 20, 0), paint }).layers.paint, paint);
});
test('a bed laid on a square stays on it; land that comes through a street does not', () => {
  const l = resolveGround({ square: pad(0, 0, 20, 20, 0), lawn: pad(5, 5, 15, 15, 0.12) }).layers; assert.ok(Math.abs(area(l.lawn) - 100) < 0.2); assert.ok(Math.abs(area(l.square) - 300) < 0.2);
  const m = resolveGround({ klinker: pad(0, 0, 20, 20, 0), land: pad(5, 5, 15, 15, 0.12) }).layers; assert.ok(area(m.land) < 0.2); assert.equal(area(m.klinker), 400);
});
test('a road that dives under the end of a deck does not open the deck\'s top there (Overschiestraat under the A10, 52.34344, 4.84063)', () => {
  // The road lies on the deck up to x = 10 and falls 70 cm over the next half metre, under a top that runs on to x = 12.
  const on = pad(-1, -1, 10, 21, 4.03), down = pad(10, -1, 10.5, 21, 4.03, 3.3), n = on.positions.length / 3;
  const road = { ...on, positions: Float32Array.from([...on.positions, ...down.positions]), normals: Float32Array.from([...on.normals, ...down.normals]), uvs: Float32Array.from([...on.uvs, ...down.uvs]), indices: Uint32Array.from([...on.indices, ...[...down.indices].map(i => i + n)]) } as PackedMesh;
  const top = resolveGround({ asphalt: road, deckTop: pad(-1, -1, 12, 21, 4) }).layers;
  assert.ok(Math.abs(area(top.deckTop) - 44) < 0.5, `the top from the brink to its end: ${area(top.deckTop)}`);
  assert.ok(Math.abs(area(top.asphalt) - 242) < 0.5, `the road as far as it lies on the deck: ${area(top.asphalt)}`);
});
test('the side of a slab stops at its underside: no wall down to the street it crosses', () => {
  const under = pad(5, 5, 15, 15, 3); under.indices = Uint32Array.from([0, 2, 1, 0, 3, 2]);
  const top = pad(5, 5, 15, 15, 4), slab: PackedMesh = { ...top, positions: Float32Array.from([...top.positions, ...under.positions]), normals: Float32Array.from([...top.normals, ...under.normals]), uvs: Float32Array.from([...top.uvs, ...under.uvs]), indices: Uint32Array.from([...top.indices, ...[...under.indices].map(i => i + 4)]) };
  const l = wholeGround({ klinker: pad(-1, -1, 21, 21, 0), deckBody: slab }, RECT, null), p = l.deckBody!.positions;
  let low = Infinity; for (let i = 2; i < p.length; i += 3) low = Math.min(low, p[i]);
  assert.ok(Math.abs(low - 3) < 1e-6, `the lowest point is the slab's own: ${low}`);
  assert.deepEqual(faults(l), {});
});
test('a face under a sloping edge slopes with it', () => {
  const l = wholeGround({ land: pad(-1, -1, 21, 21, 0), paving: pad(5, 5, 15, 15, 0.1, 0.4) }, RECT, null), p = l.paving!.positions;
  assert.deepEqual(faults(l), {});
  for (let i = 0; i < p.length; i += 3) assert.ok(p[i + 2] < 0.1 + (p[i] - 5) * 0.03 + 0.005, 'no face stands out over the pavement');
});
test('a step of five centimetres takes a face too: from beside it one would see under the street', () => {
  const l = wholeGround({ garden: pad(-1, -1, 21, 21, 0), klinker: pad(5, 5, 15, 15, 0.055) }, RECT, null);
  assert.equal(validateGround({ garden: pad(-1, -1, 5, 21, 0), klinker: pad(5, -1, 21, 21, 0.055) }, RECT).total.step > 18, true);
  assert.equal(l.klinker!.indices.length / 3, 2 + 8); assert.deepEqual(faults(l), {});
});
