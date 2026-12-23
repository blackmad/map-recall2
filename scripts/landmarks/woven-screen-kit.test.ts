import test from 'node:test';
import assert from 'node:assert/strict';
import {wovenLattice} from './woven-screen-kit';
import {logoGeometry, signHeight} from './store-sign-kit';
import type {Frame} from './nearbar-kit';

test('the lattice stays in its field, never overlaps itself, and leaves a cut window clear', () => {
  const clear = (t: number, y: number) => !(t > 4 && t < 6 && y > 3 && y < 5);
  const s = wovenLattice(0, 16, 0, 15, clear);
  assert.ok(s.length > 200 && s.length < 600, `${s.length} steps`);
  for (const q of s) {
    assert.ok(q.t >= 0 && q.t + q.w <= 16 && q.y >= 0 && q.y + q.h <= 15);
    for (const a of [q.t, q.t + q.w]) for (const c of [q.y, q.y + q.h]) assert.ok(clear(a, c));
  }
  for (const [i, a] of s.entries()) for (const c of s.slice(i + 1)) assert.ok(Math.abs(a.y - c.y) > 1e-6 || Math.abs(a.t - c.t) > 0.02, `overlap at ${a.t}, ${a.y} and ${c.t}`);
});

test('a store sign has the asked width, stands on its height and in front of its wall', () => {
  // a wall facing south (+z), read left to right along +x
  const f: Frame = {origin: [10, 20], tangent: [1, 0], n: [0, 1]};
  for (const k of ['decathlon', 'mediamarkt', 'kfc'] as const) {
    const g = logoGeometry(k, f, 5, 9, 4, 0.1, 0.12); g.computeBoundingBox(); const b = g.boundingBox!;
    assert.ok(Math.abs(b.min.x - 13) < 0.01 && Math.abs(b.max.x - 17) < 0.01, k);
    assert.ok(Math.abs(b.min.y - 9) < 0.01 && Math.abs(b.max.y - 9 - signHeight(k, 4)) < 0.01, k);
    assert.ok(Math.abs(b.min.z - 20.1) < 1e-4 && Math.abs(b.max.z - 20.22) < 1e-4, k);
  }
});
