import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blockLayerBytes, compressArray, compressedBytes, decodeBc7Block, encodeBc4, encodeBc7 } from './blockCompress.js';

/** A drawn cell: a brick field with courses, a white-framed window, a smooth sky in the glass, the accent in alpha. */
function cell(size: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = (y * size + x) * 4, u = x / size, v = y / size;
    const joint = y % 6 === 0 || (x + (Math.floor(y / 6) % 2) * 6) % 12 === 0;
    let c = joint ? [178, 166, 150] : [126 + (x * 7 + y * 13) % 9, 78, 62];
    let a = 0;
    if (u > 0.3 && u < 0.7 && v > 0.2 && v < 0.8) { c = [238, 234, 224]; a = 255; }
    if (u > 0.35 && u < 0.65 && v > 0.25 && v < 0.75) { c = [90 + v * 90, 110 + v * 90, 130 + v * 100]; a = 0; }
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = a;
  }
  return out;
}

const psnr = (a: Uint8Array, b: Uint8Array) => { let e = 0; for (let i = 0; i < a.length; i++) e += (a[i] - b[i]) ** 2; return 10 * Math.log10(255 * 255 / (e / a.length || 1e-9)); };

test('BC7 keeps a painted cell within what an eye can tell', () => {
  const size = 128, src = cell(size), out = new Uint8Array(blockLayerBytes(size, 16)), back = new Uint8Array(src.length);
  encodeBc7(src, 0, size, out, 0);
  for (let b = 0; b < out.length / 16; b++) {
    const t = decodeBc7Block(out, b * 16), bx = b % (size / 4) * 4, by = Math.floor(b / (size / 4)) * 4;
    for (let i = 0; i < 16; i++) back.set(t.subarray(i * 4, i * 4 + 4), ((by + (i >> 2)) * size + bx + (i & 3)) * 4);
  }
  assert.ok(psnr(src, back) > 36, `PSNR ${psnr(src, back).toFixed(1)} dB`);
});

test('a flat block comes back as its own colour', () => {
  const src = new Uint8Array(64); for (let i = 0; i < 16; i++) src.set([200, 40, 90, 255], i * 4);
  const out = new Uint8Array(16); encodeBc7(src, 0, 4, out, 0);
  const t = decodeBc7Block(out, 0);
  for (let c = 0; c < 4; c++) assert.ok(Math.abs(t[c] - src[c]) <= 1);
});

test('BC4 keeps a mask to a fourteenth of its block range', () => {
  const src = Uint8Array.from({ length: 16 }, (_, i) => i * 17), out = new Uint8Array(8);
  encodeBc4(src, 0, 4, out, 0);
  assert.deepEqual([out[0], out[1]], [255, 0]);
  const steps = [255, 0, ...[1, 2, 3, 4, 5, 6].map(k => (255 * (7 - k)) / 7)];
  for (let i = 0; i < 16; i++) {
    let code = 0; for (let b = 0; b < 3; b++) { const p = i * 3 + b; code |= (out[2 + (p >> 3)] >> (p & 7) & 1) << b; }
    assert.ok(Math.abs(steps[code] - src[i]) <= 255 / 14 + 1);
  }
});

test('an array compresses to a quarter (colour) and a half (mask), every mip and layer included', () => {
  const size = 64, depth = 3, src = new Uint8Array(size * size * 4 * depth);
  for (let z = 0; z < depth; z++) src.set(cell(size), z * size * size * 4);
  const colour = compressArray(src, size, depth, 4), mask = compressArray(new Uint8Array(size * size * depth), size, depth, 1);
  assert.equal(colour.length, 7); assert.equal(colour.at(-1)!.data.length, 16 * depth);
  assert.deepEqual(colour[0].data.subarray(0, 4096), colour[0].data.subarray(4096, 8192), 'equal layers, equal blocks');
  assert.ok(compressedBytes(colour) < src.length * 4 / 3 / 4 * 1.02);
  assert.ok(compressedBytes(mask) < size * size * depth * 4 / 3 / 2 * 1.05);
});
