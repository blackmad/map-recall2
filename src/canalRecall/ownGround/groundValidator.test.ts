import test from 'node:test';
import assert from 'node:assert/strict';
import { validateGround, type FaultKind } from './groundValidator.js';

type M = { positions: number[]; indices: number[] };
const RECT = [0, 0, 20, 20] as const, WIDE = [-40, -40, 60, 60] as const;
/** A flat or tilted rectangle: its height at x0 and x1. */
const pad = (x0: number, y0: number, x1: number, y1: number, za: number, zb = za): M => ({ positions: [x0, y0, za, x1, y0, zb, x1, y1, zb, x0, y1, za], indices: [0, 1, 2, 0, 2, 3] });
/** An upright face on the line x, looking east (or west). */
const face = (x: number, lo: number, hi: number, west = false): M => ({ positions: [x, 0, lo, x, 20, lo, x, 20, hi, x, 0, hi], indices: west ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3] });
const size = (layers: Parameters<typeof validateGround>[0], o?: Parameters<typeof validateGround>[2], rect: Parameters<typeof validateGround>[1] = RECT) => { const t = validateGround(layers, rect, o).total; return Object.fromEntries(Object.entries(t).filter(([, v]) => v > 0.01).map(([k, v]) => [k, Math.round(v * 10) / 10])) as Partial<Record<FaultKind, number>>; };

test('two surfaces that share their edge are whole; at one height but point against edge they are not', () => {
  assert.deepEqual(size({ land: pad(0, 0, 10, 20, 0), klinker: pad(10, 0, 20, 20, 0) }), {});
  assert.deepEqual(size({ land: pad(0, -1, 10, 21, 0), klinker: pad(10, 0, 20, 20, 0) }), { weld: 38 });
});
test('a street on the land is an overlap; where they cut through each other it is a crossing', () => {
  const over = size({ land: pad(0, 0, 20, 20, 0), klinker: pad(5, 5, 15, 15, 0.1) });
  assert.equal(over.overlap, 100); assert.equal(over.crossing, undefined);
  const x = size({ land: pad(0, 0, 20, 20, 0), park: pad(5, 5, 15, 15, -0.1, 0.1) });
  assert.equal(x.overlap, 100); assert.ok(x.crossing! > 20);
});
test('a deck over a street is two levels', () => {
  assert.equal(size({ klinker: pad(0, 0, 20, 20, 0), deckTop: pad(-1, -1, 21, 21, 4) }).overlap, undefined);
});
test('a step needs a face, and one that looks at the low side', () => {
  const low = pad(0, 0, 20, 20, 0), high = pad(-1, -1, 10, 21, 0.2);
  assert.equal(size({ klinker: low, paving: high }).step, 19);
  assert.equal(size({ klinker: low, paving: high, kerb: face(10, 0, 0.2) }).step, undefined);
  assert.equal(size({ klinker: low, paving: high, kerb: face(10, 0, 0.2, true) }).step, 19);
  assert.equal(size({ klinker: low, paving: high, kerb: face(10, 0.08, 0.2) }).step, 19, 'open at its foot');
});
test('a surface that ends over nothing is a hole; under a building nobody sees it', () => {
  assert.equal(size({ land: pad(0, 0, 10, 20, 0) }, {}, WIDE).hole, 60);
  let told = 0; size({ land: pad(-1, -1, 10, 21, 0) }, { onHole: (_x, _y, ox, _oy, len) => { assert.equal(ox, 1); told += len; } }); assert.ok(Math.abs(told - 19.4) <= 1, 'every place is told, for the neighbours to answer');
  assert.deepEqual(size({ land: pad(-1, -1, 10, 21, 0) }, { hidden: () => true }), {});
});
test('a step smeared into a slope of paving is a cliff', () => {
  assert.ok(size({ paving: pad(5, 5, 5.3, 15, 0, 0.3) }).cliff! > 4);
  assert.equal(size({ paving: pad(0, 5, 20, 15, 0, 1) }).cliff, undefined);
});
test('a deck end the street does not meet', () => {
  const end = [{ id: 'B', x: 10, y: 10, ox: 1, oy: 0, left: 4, right: 4, z: 1 }], deck = pad(0, 0, 10, 20, 1);
  assert.equal(size({ deckTop: deck, klinker: pad(10, 0, 20, 20, 1.05) }, { ends: end }).join, undefined);
  assert.equal(size({ deckTop: deck, klinker: pad(10, 0, 20, 20, 0.6) }, { ends: end }).join, 20, 'the whole width of paving, not the deck alone');
  assert.equal(size({ deckTop: deck, klinker: pad(10, 10, 20, 20, 1) }, { ends: end }).join, 4, 'nothing past half of the deck');
  assert.equal(size({ deckTop: pad(0, 6, 10, 14, 1), klinker: pad(10, 0, 20, 20, 1), paving: pad(8.5, 14, 10, 20, 1) }, { ends: end }).join, undefined, 'the canal beside a bridge is no gap in the way over it');
});
test('what the water mask leaves out is not drawn, and its line is an edge', () => {
  const w = 21, texels = new Uint8Array(w * w * 2).map((_, k) => ((k >> 1) % w >= 10 ? 0 : 255)), mask = { x0: -0.5, y0: -0.5, res: 1, width: w, height: w, texels };
  const land = pad(-1, -1, 21, 21, 0), water = pad(-1, -1, 21, 21, -1);
  assert.ok(Math.abs(size({ land, water }, { mask }).step! - 19) <= 1, 'land falls to the water without a wall');
  assert.equal(size({ land, water, quay: face(9.5, -1, 0) }, { mask }).step, undefined);
});

test('a triangle without width closes nothing: the step beside it is still told (Museumplein side path 52.357501, 4.883096)', () => {
  const flat = (x0: number, x1: number, z: number) => ({ positions: [x0, 0, z, x1, 0, z, x1, 10, z, x0, 10, z], indices: [0, 1, 2, 0, 2, 3] });
  const path = flat(5, 10, 0.11), steps = (paving: typeof path) => validateGround({ lawn: flat(0, 5, 0), paving }, [-20, -20, 20, 20]).total.step;
  assert.ok(steps(path) > 9);
  assert.equal(steps({ ...path, indices: [...path.indices, 0, 3, 0] }), steps(path));
});

test('two pieces folded over each other share an edge and close nothing', () => {
  const lawn = { positions: [0, 0, 0, 5, 0, 0, 5, 10, 0, 0, 10, 0], indices: [0, 1, 2, 0, 2, 3] };
  // The sliver 0-3-4 lies on the path's own side of its left edge.
  const path = { positions: [5, 0, 0.11, 10, 0, 0.11, 10, 10, 0.11, 5, 10, 0.11, 5.01, 0, 0.11], indices: [0, 1, 2, 0, 2, 3] };
  const step = (paving: typeof path) => validateGround({ lawn, paving }, [-20, -20, 20, 20]).pairs.step['paving>lawn'] ?? 0;
  assert.ok(step(path) > 9);
  assert.ok(step({ ...path, indices: [...path.indices, 0, 4, 3] }) > 9);
});
