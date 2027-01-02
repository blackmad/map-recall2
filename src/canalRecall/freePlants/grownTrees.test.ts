import assert from 'node:assert/strict';
import test from 'node:test';
import { GROWN, grow, raised } from './grownTrees.ts';

/** How wide the leaves are in the top tenth of the crown, over the widest tenth, from the side. */
function topWidth(m: { positions: ArrayLike<number>; bark: ArrayLike<number> }): number {
  const p = m.positions, N = 100, W = 100, rows = Array.from({ length: N + 1 }, () => new Uint8Array(2 * W)); let low = 1;
  for (let t = 0; t < p.length; t += 9) {
    if (m.bark[t / 3] > 0.5) continue;
    for (let a = 0; a <= 8; a++) for (let b = 0; a + b <= 8; b++) {
      const c = 8 - a - b, x = (p[t] * a + p[t + 3] * b + p[t + 6] * c) / 8, z = (p[t + 2] * a + p[t + 5] * b + p[t + 8] * c) / 8;
      low = Math.min(low, z); rows[Math.max(0, Math.min(N, Math.floor(z * N)))][Math.max(0, Math.min(2 * W - 1, Math.floor(W + x * W)))] = 1;
    }
  }
  const wide = rows.map(r => r.reduce((n, v) => n + v, 0));
  return Math.max(...wide.slice(Math.floor((1 - (1 - low) / 10) * N))) / Math.max(...wide);
}
test('a grown crown is full up to its height, as on street photos (0.44), not a few twigs', () => {
  for (const s of GROWN) { const w = topWidth(grow(s).near); assert.ok(w > 0.32, `${s}: ${w.toFixed(2)}`); }
});
test('the crown stretches without a break; its foot, the trunk and the top stay', () => {
  for (const z of [0, 0.1, 0.3, 1]) assert.ok(Math.abs(raised(z, 0.3, 0.86) - z) < 1e-9);
  assert.ok(Math.abs(raised(0.86, 0.3, 0.86) - 0.97) < 1e-9);
  for (let z = 0; z < 0.99; z += 0.01) assert.ok(raised(z + 0.01, 0.3, 0.86) > raised(z, 0.3, 0.86));
  assert.equal(raised(0.9, 0.3, 0.98), 0.9);
});
