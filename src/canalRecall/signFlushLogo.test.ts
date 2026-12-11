import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHAIN_CELL_PAD, FLAT_CELL_MEAN, cellBoardMap, chainPageCells, logoTexel, logoTint } from './signFlush.js';
import { retailFrontTris } from './retailFront.js';
import type { RetailTemplate } from './retailTemplates.js';

// Lane shops-onesource-20261211: the lighter plate round a chain logo on a pale board (KPN's white board, vanHaren's
// neighbours), the logo-page side of notes da412b73 / c11953ae. The shader: c * mix(1, tint, m.r) * mix(1, accent, m.g)
// * mix(1, wallGain, m.r); the board slab is the flat cell (FLAT_CELL_MEAN, mask r 255) tinted by the board.
const draw = (c: number, r: number, tint: number, gain: number) => (c / 255) * (1 + (tint - 1) * r / 255) * (1 + (gain - 1) * r / 255);

test('a logo page\'s ground draws exactly as the board slab under the flag, in every wall gain; the mark keeps its colours', () => {
  const board: [number, number, number] = [255, 255, 255], ground = logoTexel([255, 255, 255], board, true), ink = logoTexel([0, 177, 64], board, true);
  for (const gain of [1, 1.04, 1.09]) for (const [ch, b] of board.entries()) {
    assert.ok(Math.abs(draw(ground.rgb[ch], ground.r, b / 255, gain) - draw(FLAT_CELL_MEAN, 255, b / 255, gain)) < 1e-9);
  }
  assert.deepEqual(ink, { rgb: [0, 177, 64], r: 0, g: 0 }, 'the mark: as painted, unmasked');
  assert.deepEqual(logoTexel([255, 255, 255], board, false), { rgb: [255, 255, 255], r: 0, g: 0 }, 'off: as before');
  assert.deepEqual(logoTexel([255, 255, 255], null, true), { rgb: [255, 255, 255], r: 0, g: 0 }, 'outside every cell: as before');
  assert.equal(logoTint('#ffffff', false), '#ffffff');
  assert.equal(logoTint('#5a645a', true), '#5a645a');
});

test('cellBoardMap reads each cell\'s board off its padding at the atlas size, a logo touching its edge outvoted', () => {
  const size = 256, page = 512, px = new Uint8ClampedArray(size * size * 4).fill(255);
  const logos = { kpn: [0, 3, 3, 120, 40, ] as const, coffee: [0, 3, 50, 200, 30] as const, other: [1, 3, 3, 50, 50] as const };
  const cells = chainPageCells(logos, 0);
  assert.equal(cells.length, 2);
  assert.deepEqual(cells[0], [0, 0, 120 + 2 * CHAIN_CELL_PAD, 40 + 2 * CHAIN_CELL_PAD]);
  const paint = (box: readonly number[], rgb: number[]) => { for (let y = Math.ceil(box[1] / 2); y < Math.floor(box[3] / 2); y++) for (let x = Math.ceil(box[0] / 2); x < Math.floor(box[2] / 2); x++) px.set([...rgb, 255], (y * size + x) * 4); };
  paint(cells[0], [250, 250, 250]); paint(cells[1], [59, 46, 41]);
  // A mark in the coffee cell running into its top edge.
  for (let y = 24; y < 34; y++) for (let x = 10; x < 20; x++) px.set([255, 255, 255, 255], (y * size + x) * 4);
  const m = cellBoardMap(px, size, cells, page);
  assert.deepEqual(m.boards, [[250, 250, 250], [59, 46, 41]]);
  assert.equal(m.at[10 * size + 10], 0);
  assert.equal(m.at[30 * size + 50], 1);
  assert.equal(m.at[200 * size + 200], -1);
});

test('a chain logo quad takes its board as tint only with the flag; off the front is byte-identical', () => {
  const G = globalThis as Record<string, unknown>, prev = G.__canalRecallSignFlush, LAYER = 91;
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 7 };
  const input = { template: 'telecom' as RetailTemplate, seed: 'x', letters: 0, faces: 1, chain: { fascia: '#5a645a', letters: '#ffffff', word: 'Cafecito' }, logo: { layer: LAYER, rect: [0, 0, 0.3, 0.1] as [number, number, number, number], aspect: 2.4 } };
  try {
    G.__canalRecallSignFlush = false;
    const off = retailFrontTris(input, e, 0.3, 6.7, 0, 4.2);
    G.__canalRecallSignFlush = true;
    const on = retailFrontTris(input, e, 0.3, 6.7, 0, 4.2);
    const offLogo = off.filter(t => t.layer === LAYER), onLogo = on.filter(t => t.layer === LAYER);
    assert.ok(offLogo.length > 0 && offLogo.every(t => t.hex === '#ffffff'));
    const tints = new Set(onLogo.map(t => t.hex)), tint = [...tints][0];
    assert.equal(tints.size, 1);
    assert.notEqual(tint, '#ffffff');
    assert.ok(on.some(t => t.layer === undefined && t.hex === tint && t.p.some(p => p[2] > 3.4)), `the board slab draws in the logo's tint ${tint}`);
    assert.equal(JSON.stringify(off.filter(t => t.layer !== LAYER)), JSON.stringify(on.filter(t => t.layer !== LAYER)), 'only the logo quad changes');
  } finally { G.__canalRecallSignFlush = prev; }
});
