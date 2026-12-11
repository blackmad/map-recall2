// Lane shops-onesource-20261211 (David 2026-12-11): a branch's own measured board (retailChainBoards.ts
// MEASURED_PAND_BOARDS) overrides its chain's or template's board at that pand, in the game (chainFrontParts, which
// threeBuildingFeatures.ts calls with the pand id) and in the gallery (effectiveChainLook with `pand`).
// `node --import tsx --test src/canalRecall/retailPandBoards.test.ts`
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MEASURED_PAND_BOARDS, pandBoardFor, type PandBoard } from './retailChainBoards.js';
import { chainFrontParts, effectiveChainLook } from './retailChainLook.js';
import { TEMPLATE_LOOKS } from './retailTemplates.js';
import { calibrateFasciaHex, retailFrontTris } from './retailFront.js';

const HEX = /^#[0-9a-f]{6}$/;

test('every pand board has a key, colours and receipts (pano, date, box, hex)', () => {
  assert.ok(Object.keys(MEASURED_PAND_BOARDS).length >= 10);
  for (const [pand, b] of Object.entries(MEASURED_PAND_BOARDS)) {
    assert.match(pand, /^\d{16}$/, pand);
    assert.match(b.fascia, HEX, pand); assert.match(b.letters, HEX, pand);
    assert.ok(b.receipts.length >= 1, pand);
    for (const r of b.receipts) { assert.ok(r.node > 0 && r.pano.length > 8, pand); assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/); assert.equal(r.box.length, 4); assert.match(r.hex, HEX); }
  }
});

test('named regressions: FEBO Leidsestraat 94 and Nieuwendijk 220 charcoal, Nieuwendijk 50 white; elsewhere the default', () => {
  const at = (pand: string | null) => effectiveChainLook('febo', { real: true, chainBoard: true, pand })!;
  assert.deepEqual([at('0363100012169543').board, at('0363100012169543').letters], ['#3e4d54', '#d62026']);
  assert.equal(at('NL.IMBAG.Pand.0363100012175392').board, '#3e4d54');
  assert.equal(at('0363100012179066').board, '#ffffff');
  assert.equal(at('0363100012169543').boardSource, 'measured');
  // No reading: the template's red on white.
  assert.deepEqual([at(null).board, at(null).letters, at(null).boardSource], [TEMPLATE_LOOKS.febo.fascia, TEMPLATE_LOOKS.febo.letters, 'template']);
  assert.equal(at('0363100099999999').board, '#ffffff');
  // ?chainBoard=0 turns it off.
  assert.equal(effectiveChainLook('febo', { real: true, chainBoard: false, pand: '0363100012169543' })!.board, '#ffffff');
});

test('the game reads the same: a FEBO row at a read pand carries its own board and no logo', () => {
  const p = chainFrontParts(null, 'febo', { real: true, chainBoard: true, pand: 'NL.IMBAG.Pand.0363100012169543' });
  assert.deepEqual(p.ownBoard, { fascia: '#3e4d54', letters: '#d62026' });
  assert.equal(p.logoKey, null);
  assert.equal(chainFrontParts(null, 'febo', { real: true, chainBoard: true, pand: '0363100099999999' }).ownBoard, undefined);
  // The front draws that board.
  const tris = retailFrontTris({ template: 'febo', seed: 'k', letters: 9, board: p.ownBoard }, { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 }, 0.3, 6.3, 0, 3.6);
  assert.ok(tris.some(t => t.hex === calibrateFasciaHex('#3e4d54')));
  assert.ok(!tris.some(t => t.hex === calibrateFasciaHex('#ffffff')));
});

test('any chain may carry rows; a row read for another tenant does not apply', () => {
  const table: Record<string, PandBoard> = { '0363100000000001': { key: 'holland-and-barrett', fascia: '#202220', letters: '#f4f4f0', receipts: [] } };
  assert.deepEqual(pandBoardFor('0363100000000001', 'holland-and-barrett', table), { fascia: '#202220', letters: '#f4f4f0' });
  assert.equal(pandBoardFor('0363100000000001', 'febo', table), undefined);
  assert.equal(pandBoardFor(null, 'febo', table), undefined);
});
