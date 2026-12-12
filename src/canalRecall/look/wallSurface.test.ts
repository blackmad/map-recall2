// Lane E (wall surfaces): flag, tiling and bounds of the marks a smooth cell paints under ?wallSurface=1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOTTLE_AMP, WALL_SURFACE_DEFAULT, cellNoise, paintSurface, surfaceField, wallSurfaceOn } from './wallSurface.ts';

test('flag: default on; the query, then the global, then the env turn it off', () => {
  assert.equal(WALL_SURFACE_DEFAULT, true);
  assert.equal(wallSurfaceOn(''), true);
  assert.equal(wallSurfaceOn('?wallSurface=1'), true);
  assert.equal(wallSurfaceOn('?wallSurface=0'), false);
  const g = globalThis as { __canalRecallWallSurface?: boolean };
  g.__canalRecallWallSurface = false;
  try { assert.equal(wallSurfaceOn(), false); assert.equal(wallSurfaceOn('?wallSurface=1'), true); } finally { delete g.__canalRecallWallSurface; }
  process.env.WALL_SURFACE = '0';
  try { assert.equal(wallSurfaceOn(), false); } finally { delete process.env.WALL_SURFACE; }
  assert.equal(wallSurfaceOn(), true);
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

test('field: deterministic, darkens only, at most the amplitude, stucco stronger than render', () => {
  for (const part of ['upper', 'ground', 'plain'] as const) {
    const h = part === 'ground' ? 340 : 310, s = surfaceField('stucco', part, 520, h), r = surfaceField('render', part, 520, h);
    assert.deepEqual(s, surfaceField('stucco', part, 520, h));
    let maxS = 0, maxR = 0, flat = 0;
    for (let i = 0; i < s.length; i++) { assert.ok(s[i] >= 0 && r[i] >= 0); maxS = Math.max(maxS, s[i]); maxR = Math.max(maxR, r[i]); if (s[i] === 0) flat++; }
    assert.ok(maxS <= MOTTLE_AMP.stucco + 1e-6 && maxS > 0.3 * MOTTLE_AMP.stucco, `stucco max ${maxS}`);
    assert.ok(maxR < maxS, 'render fainter');
    assert.ok(flat > 0.25 * s.length && flat < 0.75 * s.length, `flat share ${flat / s.length}`);
  }
});

test('field: smooth (no step between neighbours) and no straight banding', () => {
  const w = 520, h = 310, f = surfaceField('stucco', 'upper', w, h), amp = MOTTLE_AMP.stucco;
  let step = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    step = Math.max(step, Math.abs(f[y * w + x] - f[y * w + ((x + 1) % w)]), Math.abs(f[y * w + x] - f[((y + 1) % h) * w + x]));
  }
  assert.ok(step < 0.25 * amp, `largest neighbour step ${step / amp} of the amplitude (edges wrap: the cell tiles)`);
  // Row and column means vary little against the pixel spread: no horizontal or vertical bands.
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const rows = Array.from({ length: h }, (_, y) => mean(Array.from(f.subarray(y * w, y * w + w))));
  const cols = Array.from({ length: w }, (_, x) => mean(Array.from({ length: h }, (_, y) => f[y * w + x])));
  const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map(v => (v - m) ** 2))); };
  const all = sd(Array.from(f));
  assert.ok(sd(rows) < 0.6 * all && sd(cols) < 0.6 * all, `row ${sd(rows) / all} col ${sd(cols) / all}`);
});

test('paint: pixels match the field; the rect fallback matches the pixels', () => {
  const w = 52, h = 31, f = surfaceField('stucco', 'upper', w, h, 4);
  const px = new Uint8ClampedArray(w * h * 4);
  paintSurface({ fillStyle: '', fillRect() {}, createImageData: () => ({ data: px }), putImageData() {} }, 'stucco', 'upper', w, h, 4);
  const grid = new Uint8ClampedArray(w * h).fill(255); let style = '';
  paintSurface({ set fillStyle(v: unknown) { style = String(v); }, get fillStyle() { return style; },
    fillRect(x: number, y: number, rw: number, rh: number) { const v = style === '#ffffff' ? 255 : Number(/rgb\((\d+)/.exec(style)![1]); for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) grid[j * w + i] = v; } }, 'stucco', 'upper', w, h, 4);
  for (let i = 0; i < w * h; i++) {
    assert.equal(px[i * 4], Math.round(255 * (1 - f[i]))); assert.equal(px[i * 4 + 3], 255); assert.equal(grid[i], px[i * 4]);
  }
});
