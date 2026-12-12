import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STONE_ACCENT, STONE_ACCENTS_DEFAULT, WARM_ACCENTS, remapStoneAccents, stoneAccentHex, stoneAccentsOn, CELL_STONE, stoneCellHex } from './stoneAccents.ts';
import { readFileSync } from 'node:fs';
import { CREAM, SANDSTONE, WHITE } from '../facadeOrnaments.ts';

test('the warm defaults are the dressing palette the flag replaces', () => {
  assert.equal(WARM_ACCENTS.cream, CREAM);
  assert.equal(WARM_ACCENTS.sandstone, SANDSTONE);
});

test('off by default; the URL, the global and the environment turn it on', () => {
  assert.equal(STONE_ACCENTS_DEFAULT, false);
  assert.equal(stoneAccentsOn(''), false);
  assert.equal(stoneAccentsOn('?stoneAccents=1'), true);
  assert.equal(stoneAccentsOn('?stoneAccents=0'), false);
  const g = globalThis as { __canalRecallStoneAccents?: boolean };
  g.__canalRecallStoneAccents = true;
  try { assert.equal(stoneAccentsOn(), true); } finally { delete g.__canalRecallStoneAccents; }
});

test('cream draws stone white, sandstone light grey unless the front is stated stone', () => {
  assert.equal(stoneAccentHex(CREAM), STONE_ACCENT.white);
  assert.equal(stoneAccentHex(SANDSTONE), STONE_ACCENT.grey);
  assert.equal(stoneAccentHex(SANDSTONE.toUpperCase()), STONE_ACCENT.grey);
  assert.equal(stoneAccentHex(SANDSTONE, { stoneFront: true }), SANDSTONE, 'a stone front keeps its sandstone');
  assert.equal(stoneAccentHex(CREAM, { stoneFront: true }), STONE_ACCENT.white);
  assert.equal(stoneAccentHex(WHITE), WHITE, 'every other colour is untouched');
  assert.equal(stoneAccentHex(CREAM, { stated: [CREAM] }), CREAM, 'a stated recipe colour is never remapped');
});

test('the stone family is neutral (less yellow than the warm defaults it replaces)', () => {
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  for (const [stone, warm] of [[STONE_ACCENT.white, CREAM], [STONE_ACCENT.grey, SANDSTONE]] as const) {
    const [r, , b] = rgb(stone), [wr, , wb] = rgb(warm);
    assert.ok(r - b < wr - wb, `${stone} is less yellow (r-b ${r - b}) than ${warm} (${wr - wb})`);
    assert.ok(r - b <= 8, `${stone} is near neutral`);
  }
});

test('remap recolours a run in place and counts it', () => {
  const tris = [{ hex: WHITE }, { hex: CREAM }, { hex: SANDSTONE }, { hex: CREAM }];
  assert.equal(remapStoneAccents(tris, 1, {}), 3);
  assert.deepEqual(tris.map(t => t.hex), [WHITE, STONE_ACCENT.white, STONE_ACCENT.grey, STONE_ACCENT.white]);
});

test('the bay cells: every warm ink the table names is painted by bayTextures, and maps into the stone family', () => {
  const src = readFileSync(new URL('../bayTextures.ts', import.meta.url), 'utf8').toLowerCase();
  for (const [from, to] of Object.entries(CELL_STONE)) {
    assert.ok(src.includes(`'${from}'`), `${from} is a bayTextures ink`);
    assert.ok(to === STONE_ACCENT.white || to === STONE_ACCENT.grey, `${from} -> ${to}`);
    assert.equal(stoneCellHex(from.toUpperCase()), to);
  }
  assert.equal(stoneCellHex('#2c302f'), '#2c302f');
  assert.equal(stoneCellHex('rgba(0,0,0,0.25)'), 'rgba(0,0,0,0.25)');
});
