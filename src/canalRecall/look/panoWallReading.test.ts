import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groundCast, readWall } from './panoWallReading.ts';
import { rgbToLab } from './brickTone.ts';

/** A crop: brick (with grey mortar every 4th row) and white window frames, optionally under a cast. */
function crop(brick: number[], cast: number[] = [1, 1, 1], w = 120, h = 100): Uint8Array {
  const d = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const frame = x % 30 < 4 && y % 25 < 18, mortar = y % 4 === 0;
    const c = frame ? [235, 235, 235] : mortar ? [150, 148, 146] : brick;
    d.set(c.map((v, i) => Math.min(255, Math.round(v * cast[i]))), (y * w + x) * 3);
  }
  return d;
}
const C = (rgb: readonly number[]) => { const [, a, b] = rgbToLab(rgb); return Math.hypot(a, b); };

test('brick reads its faces, not the mortar blend', () => {
  const r = readWall(crop([150, 75, 55]), 120, 100, 3)!;
  assert.equal(r.brick, true);
  assert.ok(C(r.rgb) > 0.85 * C([150, 75, 55]), `C* ${C(r.rgb).toFixed(1)}`);
});

test('a cyan cast is balanced away on the white trim', () => {
  const cast = [0.93, 1.0, 1.02];
  const r = readWall(crop([150, 75, 55], cast), 120, 100, 3)!;
  const hTrue = rgbToLab([150, 75, 55]), hRead = rgbToLab(r.rgb);
  assert.ok(Math.abs(Math.atan2(hTrue[2], hTrue[1]) - Math.atan2(hRead[2], hRead[1])) < 0.12);
  assert.ok(r.trim && Math.abs(r.trim[0] - r.trim[2]) < 4, 'trim neutral after balance');
});

test('render reads the plain median', () => {
  const r = readWall(crop([140, 138, 135]), 120, 100, 3)!;
  assert.equal(r.brick, false);
  assert.ok(C(r.rgb) < 4);
});

test('ground cast: neutral street pixels define the gains, luma kept', () => {
  const w = 200, h = 100, d = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) d.set([100, 112, 114], i * 3);
  const g = groundCast(d, w, h, 3)!;
  const out = [100 * g[0], 112 * g[1], 114 * g[2]];
  assert.ok(Math.max(...out) - Math.min(...out) < 2);
  assert.equal(groundCast(new Uint8Array(30), 10, 1, 3), null);
});
