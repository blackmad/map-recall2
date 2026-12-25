import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retailFrontTris, FRONT } from './retailFront.js';
import { glassNameFor } from './glassName.js';
import { cornerBoardOf } from './cornerMeet.js';
import type { RetailTemplate } from './retailTemplates.js';

// Named regression, note 4c8f913e (David's ride 2026-12-11, Jan Pieter Heijestraat 52.36274 4.86432, pand 161535):
// "why no name/sign?": a famGoods row with no name drew a black board with nothing on it (`?noEmptyBoard=1`).
const G = globalThis as Record<string, unknown>;
const withFlag = <T>(on: boolean, f: () => T): T => { const prev = G.__canalRecallNoEmptyBoard; G.__canalRecallNoEmptyBoard = on; try { return f(); } finally { G.__canalRecallNoEmptyBoard = prev; } };
const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 7 };
/** Triangles of the board's face: in the fascia band, at the board's depth, in a board-ish dark tone. */
const boardFace = (tris: ReturnType<typeof retailFrontTris>) => tris.filter(t => t.p.every(p => Math.abs(-p[1] - FRONT.fasciaOutM) < 1e-6) && t.p.some(p => p[2] > 3.4));

test('an unnamed famGoods row (161535) draws no board with the flag; the same row with a name keeps its board', () => {
  const input = { template: 'famGoods' as RetailTemplate, seed: 'NL.IMBAG.Pand.0363100012161535', letters: 0, faces: 1 };
  const offTris = withFlag(false, () => retailFrontTris(input, e, 0.3, 6.7, 0, 4.2));
  const onTris = withFlag(true, () => retailFrontTris(input, e, 0.3, 6.7, 0, 4.2));
  assert.ok(boardFace(offTris).length > 0, 'off: the blank board, as before');
  assert.equal(boardFace(onTris).length, 0, 'on: no board face');
  assert.ok(onTris.length > 0);
  // The painted fascia in the shop cell behind is covered by a flush band in the pand's wall colour.
  const walled = withFlag(true, () => retailFrontTris({ ...input, wallHex: '#8a4b3a' }, e, 0.3, 6.7, 0, 4.2));
  assert.ok(walled.some(t => /^#8a4b3a$/i.test(t.hex) && t.p.some(p => p[2] > 3.4)), 'a wall-coloured band over the board zone');
  const named = { ...input, word: 'KASHMIR' };
  assert.equal(JSON.stringify(withFlag(true, () => retailFrontTris(named, e, 0.3, 6.7, 0, 4.2))), JSON.stringify(withFlag(false, () => retailFrontTris(named, e, 0.3, 6.7, 0, 4.2))), 'a named row is byte-identical');
});

test('noEmptyBoard: chains, logos, measured boards and span members keep their board', () => {
  for (const extra of [{ chain: { fascia: '#00a0e2', letters: '#ffffff', word: 'AH' } }, { board: { fascia: '#204020', letters: '#ffffff' } }, { span: { word: null as null } }]) {
    const input = { template: 'famGoods' as RetailTemplate, seed: 'x', letters: 0, faces: 1, ...extra };
    assert.equal(JSON.stringify(withFlag(true, () => retailFrontTris(input, e, 0.3, 6.7, 0, 4.2))), JSON.stringify(withFlag(false, () => retailFrontTris(input, e, 0.3, 6.7, 0, 4.2))), JSON.stringify(extra));
  }
});

// David 2026-12-22, Gymshark on the Kalverstraat: "also leaving space for a sign when the text is now on the window".
test('a name lettered on the glass leaves no blank board above it, and a sports shop keeps its name on the board', () => {
  const seed = Array.from({ length: 200 }, (_, i) => `glass-${i}`).find(s => glassNameFor('gallery', s, { word: 'NOOR', spanM: 6.4 }, true))!;
  const input = { template: 'gallery' as RetailTemplate, seed, word: 'NOOR', letters: 0, faces: 1 };
  assert.ok(boardFace(withFlag(false, () => retailFrontTris(input, e, 0.3, 6.7, 0, 4.2))).length > 0, 'off: the blank board, as before');
  assert.equal(boardFace(withFlag(true, () => retailFrontTris(input, e, 0.3, 6.7, 0, 4.2))).length, 0, 'on: no board face');
  for (let i = 0; i < 200; i++) assert.equal(glassNameFor('sportsShop', `s-${i}`, { word: 'GYMSHARK', spanM: 20 }, true), null);
});

// Note 886a199c (David's ride 2026-12-14, Jan van Galenstraat 52.372764 4.848133): "what's with these blank brown boxes?"
test('the chamfer between a named shop\'s two faces keeps the shop\'s board, without letters', () => {
  const input = { template: 'famGoods' as RetailTemplate, seed: 'x', letters: 0, faces: 1, wallHex: '#8a4b3a' };
  const chamfer = withFlag(true, () => retailFrontTris({ ...input, ...cornerBoardOf({ word: 'JAPANESE EXPRESS' }) }, e, 0.3, 2.3, 0, 4.2));
  assert.ok(boardFace(chamfer).length > 0, 'the board runs across the corner');
  assert.ok(!chamfer.some(t => /^#8a4b3a$/i.test(t.hex) && t.p.some(p => p[2] > 3.4)), 'no band in the wall colour');
  assert.deepEqual(cornerBoardOf({}), {}, 'a shop without a name still draws no board');
  assert.deepEqual(cornerBoardOf({ logo: {}, paint: '#123456' }), { plainBoard: true, paint: undefined });
});
