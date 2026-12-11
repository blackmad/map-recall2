// Lane E (wall surfaces): flag, tiling and bounds of the marks a smooth cell paints under ?wallSurface=1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOTTLE_ALPHA, WALL_SURFACE_DEFAULT, cellNoise, surfaceMarks, wallSurfaceOn } from './wallSurface.ts';

test('flag: default off; the query, then the global, then the env', () => {
  assert.equal(WALL_SURFACE_DEFAULT, false);
  assert.equal(wallSurfaceOn(''), false);
  assert.equal(wallSurfaceOn('?wallSurface=1'), true);
  assert.equal(wallSurfaceOn('?wallSurface=0'), false);
  const g = globalThis as { __canalRecallWallSurface?: boolean };
  g.__canalRecallWallSurface = true;
  try { assert.equal(wallSurfaceOn(), true); assert.equal(wallSurfaceOn('?wallSurface=0'), false); } finally { delete g.__canalRecallWallSurface; }
  process.env.WALL_SURFACE = '1';
  try { assert.equal(wallSurfaceOn(), true); } finally { delete process.env.WALL_SURFACE; }
  assert.equal(wallSurfaceOn(), false);
});

test('noise tiles across the cell and stays in [-1, 1]', () => {
  const w = 520, h = 310;
  for (let i = 0; i < 50; i++) {
    const x = (i * 37) % w, y = (i * 53) % h;
    assert.ok(Math.abs(cellNoise(0, y, w, h) - cellNoise(w, y, w, h)) < 1e-9);
    assert.ok(Math.abs(cellNoise(x, 0, w, h) - cellNoise(x, h, w, h)) < 1e-9);
    const n = cellNoise(x, y, w, h, i % 3);
    assert.ok(n >= -1 && n <= 1);
  }
});

test('marks: inside the cell, faint, deterministic; mottling only (no joints, no lines)', () => {
  for (const kind of ['stucco', 'render'] as const) for (const part of ['upper', 'ground', 'plain'] as const) {
    const h = part === 'ground' ? 340 : 310, marks = surfaceMarks(kind, part, 520, h);
    assert.deepEqual(marks, surfaceMarks(kind, part, 520, h));
    for (const m of marks) {
      assert.ok(m.x >= 0 && m.y >= 0 && m.x + m.w <= 520 && m.y + m.h <= h, `${kind} ${part} mark out of cell`);
      const a = Number(/,([\d.]+)\)$/.exec(m.rgba)![1]);
      assert.ok(a > 0 && a <= 0.25, `alpha ${a}`);
    }
    const mottle = marks.filter(m => m.w === 10 && m.h === 10);
    assert.ok(mottle.length > 500, 'mottling covers the cell');
    assert.ok(mottle.every(m => Number(/,([\d.]+)\)$/.exec(m.rgba)![1]) <= MOTTLE_ALPHA[kind] + 1e-9));
  }
  for (const kind of ['stucco', 'render'] as const) assert.ok(surfaceMarks(kind, 'upper', 520, 310).every(m => m.w <= 10 && m.h <= 10), 'no line or joint');
});

