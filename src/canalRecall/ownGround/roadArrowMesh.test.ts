import test from 'node:test';
import assert from 'node:assert/strict';
import { endOnCrest, ROAD_ARROW, roadArrowMesh } from './roadArrowMesh.ts';
import type { Vec2 } from './surface.ts';

const straight: Vec2[] = Array.from({ length: 25 }, (_, i) => [0, i]);
const flat = () => 0;
const box = (m: { positions: number[] }) => {
  const x = m.positions.filter((_, i) => i % 3 === 0), y = m.positions.filter((_, i) => i % 3 === 1);
  return { w: Math.max(...x) - Math.min(...x), top: Math.max(...y), low: Math.min(...y) };
};

test('a shaft with a wider head whose point is the end of the way', () => {
  const m = roadArrowMesh([straight], flat, 0.2), b = box(m);
  assert.ok(Math.abs(b.w - ROAD_ARROW.headWidth) < 1e-6);
  assert.ok(Math.abs(b.top - 24) < 1e-6 && Math.abs(b.low) < 1e-6);
  assert.ok(m.positions.every((v, i) => i % 3 !== 2 || v === 0.2), 'lies on the road');
});

test('every triangle faces up', () => {
  const m = roadArrowMesh([straight, straight.map(([x, y]) => [x + y, y] as Vec2)], flat, 0.2, 0.16), p = m.positions;
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => m.indices[i + k] * 3);
    assert.ok((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]) >= -1e-9);
  }
});

test('over a hump it ends on the crest, unless it bends behind it', () => {
  const hump = (_x: number, y: number) => 0.6 - Math.abs(y - 16) * 0.05;
  assert.equal(endOnCrest(straight, hump).length, 17);
  assert.equal(endOnCrest(straight, flat).length, 25);
  const bent: Vec2[] = [...straight.slice(0, 18), ...Array.from({ length: 8 }, (_, i): Vec2 => [i + 1, 17])];
  assert.equal(endOnCrest(bent, hump).length, bent.length);
});
