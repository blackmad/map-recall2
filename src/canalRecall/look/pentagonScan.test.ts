import assert from 'node:assert/strict';
import test from 'node:test';
import { PENTAGON_LATTICE_M, PENTAGON_SCAN, pentagonScan } from './pentagonScan.js';
import { SCAN_TONE_ONE } from './scannedSurfaces.js';

const px = 128, scan = pentagonScan(px), tone = (i: number) => scan[i * 4];

test('the tiles cover the whole pattern, in three greys round the look\'s own colour', () => {
  let sum = 0, pale = 0, dark = 0;
  for (let i = 0; i < px * px; i++) { const t = tone(i) / SCAN_TONE_ONE; sum += t; if (t > 1.07) pale++; if (t < 0.93) dark++; assert.ok(t > 0.4, `hole at ${i % px}, ${Math.floor(i / px)}`); }
  assert.ok(Math.abs(sum / px / px - 1) < 0.01, String(sum / px / px));
  assert.ok(pale / px / px > 0.15 && pale / px / px < 0.35, `pale ${pale / px / px}`); assert.ok(dark / px / px > 0.2, `dark ${dark / px / px}`);
});
test('the pattern repeats without a seam, on whole steps of its lattice', () => {
  assert.equal(PENTAGON_SCAN.metres / PENTAGON_LATTICE_M, 4);
  // Across the wrap two neighbouring columns differ no more than anywhere else.
  const step = (a: number, b: number) => { let d = 0; for (let j = 0; j < px; j++) d += Math.abs(tone(j * px + a) - tone(j * px + b)); return d / px; };
  const inner = Array.from({ length: px - 1 }, (_, i) => step(i, i + 1));
  assert.ok(step(px - 1, 0) <= Math.max(...inner));
});
