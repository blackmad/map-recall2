import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeCaps, type CapPart } from './capsMerge';

test('mergeCaps: every vertex keeps its mercator position, colours ride per vertex, indices are offset', () => {
  const u0 = 2.5e-8, u1 = 2.5001e-8;
  const a: CapPart = { positions: [0, 0, 10, 2, 0, 8, 0, 2, 8], indices: [0, 1, 2], colour: [1, 0, 0], origin: [0.5, 0.33, 0], units: u0 };
  const b: CapPart = { positions: [1, 1, 12, -1, 1, 9, 1, -1, 9, 0, 0, 9], indices: [0, 1, 2, 0, 2, 3], colour: [0, 0.5, 1], origin: [0.5 + 400 * u0, 0.33 - 300 * u0, 0], units: u1 };
  const m = mergeCaps([a, b])!;
  assert.equal(m.triangles, 3);
  assert.deepEqual([...m.indices], [0, 1, 2, 3, 4, 5, 3, 5, 6]);
  // Mercator of a merged vertex (origin + local x units, north flipped) equals the part's own.
  const merc = (o: readonly number[], u: number, x: number, y: number, z: number) => [o[0] + x * u, o[1] - y * u, o[2] + z * u];
  for (let i = 0; i < 4; i++) {
    const want = merc(b.origin, u1, b.positions[i * 3], b.positions[i * 3 + 1], b.positions[i * 3 + 2]);
    const got = merc(m.origin, m.units, m.positions[(3 + i) * 3], m.positions[(3 + i) * 3 + 1], m.positions[(3 + i) * 3 + 2]);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(want[k] - got[k]) < 1e-3 * u0, `vertex ${i} axis ${k}`); // under a millimetre
  }
  assert.deepEqual([...m.colours.slice(0, 3)], [1, 0, 0]);
  assert.deepEqual([...m.colours.slice(9, 12)], [0, 0.5, 1]);
  assert.equal(mergeCaps([]), null);
});
