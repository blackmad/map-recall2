import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLAT_CELL_MEAN, flushStamp, letterTexel, wordColours } from './signFlush.js';
import { paintRoofLayers, ROOF_CELL_KINDS } from './roofCells.js';
import { retailFrontTris } from './retailFront.js';
import type { RetailTemplate } from './retailTemplates.js';

// Named regressions da412b73 (Le Smash, De Clercqstraat) and c11953ae (Ikaria Food, Bilderdijkstraat): "two-tone sign".
// The shader draws c * mix(1, tint, m.r) * mix(1, accent, m.g) (* wall gain on m.r in the lit materials).
const draw = (colour: number, r: number, g: number, tint: number, accent: number, gain = 1) => (colour / 255) * (1 + (tint - 1) * r / 255) * (1 + (accent - 1) * g / 255) * (1 + (gain - 1) * r / 255);

test('FLAT_CELL_MEAN is the flat roof cell\'s mean luminance with its full wall mask', () => {
  const flat = paintRoofLayers()[ROOF_CELL_KINDS.indexOf('flat')];
  let sum = 0, n = 0, minMask = 255;
  for (let i = 0; i < flat.length; i += 4) { sum += flat[i]; n++; minMask = Math.min(minMask, flat[i + 3]); }
  assert.ok(Math.abs(sum / n - FLAT_CELL_MEAN) < 1.5, `flat cell mean ${sum / n}`);
  assert.equal(minMask, 255);
});

test('with the flag a word\'s ground draws exactly as the board slab, in every wall gain; the ink keeps its colour', () => {
  const board = 0.12, ink = 0.95;
  for (const gain of [1, 1.133, 1.185]) {
    const slab = draw(FLAT_CELL_MEAN, 255, 0, board, 1, gain);
    const g = letterTexel(0, true), ground = draw(g.colour, g.r, g.g, board, ink, gain);
    assert.ok(Math.abs(ground - slab) < 1e-9, `gain ${gain}: ground ${ground} vs board ${slab}`);
    const l = letterTexel(255, true);
    assert.ok(Math.abs(draw(l.colour, l.r, l.g, board, ink, gain) - ink) < 1e-9);
    // Before: the ground was 1.0 x board with no gain, a plate 255 / (230 x gain) of the board.
    const o = letterTexel(0, false), before = draw(o.colour, o.r, o.g, ink, board, gain);
    assert.ok(Math.abs(before / slab - 255 / (FLAT_CELL_MEAN * gain)) < 1e-9);
  }
});

test('flag off: pages, quads and stamps are as before', () => {
  assert.deepEqual(letterTexel(77, false), { colour: 255, r: 77, g: 178 });
  assert.deepEqual(wordColours('#fff', '#111', false), { hex: '#fff', accentHex: '#111' });
  assert.equal(flushStamp('abc', false), 'abc');
  assert.equal(flushStamp('abc', true), 'abc~signFlush');
  assert.equal(flushStamp(null, true), null);
});

test('a lettered front swaps tint and accent on its word quads only', () => {
  const G = globalThis as Record<string, unknown>, e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 7 };
  const input = { template: 'famGoods' as RetailTemplate, word: 'LE SMASH', seed: 'NL.IMBAG.Pand.0363100012153203', letters: 0, faces: 1 };
  const run = (on: boolean) => { const prev = G.__canalRecallSignFlush; G.__canalRecallSignFlush = on; try { return retailFrontTris(input, e, 0.3, 6.7, 0, 4.2); } finally { G.__canalRecallSignFlush = prev; } };
  const off = run(false), on = run(true);
  assert.equal(on.length, off.length);
  let swapped = 0;
  for (let i = 0; i < on.length; i++) {
    if (on[i].hex === off[i].hex) { assert.equal(on[i].accentHex, off[i].accentHex); continue; }
    assert.equal(on[i].hex, off[i].accentHex); assert.equal(on[i].accentHex, off[i].hex); swapped++;
  }
  assert.ok(swapped >= 14, `letter quads swapped: ${swapped}`);
});
