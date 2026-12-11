import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crispLetterBytes, crispLetterMap, crispLettersLevel, crispPageCount, crispPageLayers, crispPageOf } from './crispLetters.js';
import { variantDefines } from './cityLook.js';
import { FACADE_TIER_GLSL } from '../roofTier.js';
import { CHAIN_LOGO_PAGES } from '../retailChainLogos.js';
import { TYPE_FACES } from '../retailTypeFaces.js';

// Note 8124834c (Bilderdijkstraat, "why blurry", the Swapfiets board): the 512 px lettering pages in their own array.
const G = globalThis as Record<string, unknown>;
const withLevel = <T>(v: number | undefined, f: () => T): T => { const prev = G.__canalRecallCrispLetters; G.__canalRecallCrispLetters = v; try { return f(); } finally { G.__canalRecallCrispLetters = prev; } };

test('crispLetters: page map round-trips; level 1 is the logo atlases and type faces, level 2 adds the chain pages', () => {
  for (const level of [1, 2] as const) {
    const map = crispLetterMap(level, 209), layers = crispPageLayers(map);
    assert.equal(layers.length, crispPageCount(map));
    layers.forEach((layer, page) => assert.equal(crispPageOf(layer, map), page));
    assert.equal(crispPageOf(209 + 2, map), -1, 'the goods pages stay in the atlas');
    assert.equal(crispPageOf(0, map), -1);
  }
  // Level 1: the two logo atlases and the type faces; level 2 adds every chain logo page. Derived from the pack, not
  // hard-coded: the chain-logo repack of 2026-12-11 went from 21 to 13 pages (level 2: 25 -> 18 pages).
  assert.equal(crispPageCount(crispLetterMap(1, 209)), 2 + TYPE_FACES.length);
  assert.equal(TYPE_FACES.length, 3);
  assert.equal(crispPageCount(crispLetterMap(2, 209)), 2 + TYPE_FACES.length + CHAIN_LOGO_PAGES);
});

test('crispLetters: the GPU cost (RGBA8 + R8 mask, full mips) is ~1.67 MB a page: ~8 MB at level 1, ~30 MB at level 2', () => {
  const mb = (n: number) => crispLetterBytes(n) / 1048576;
  assert.ok(Math.abs(mb(5) - 8.33) < 0.05, String(mb(5)));
  assert.ok(Math.abs(mb(25) - 41.67) < 0.1, String(mb(25)));
  const level2 = crispPageCount(crispLetterMap(2, 209));
  assert.ok(Math.abs(mb(level2) - level2 * 8.33 / 5) < 0.1, String(mb(level2)));
});

test('crispLetters off: no define, and the shader text only adds an #ifdef block', () => {
  withLevel(undefined, () => {
    assert.equal(crispLettersLevel(), 0);
    assert.equal(variantDefines({ lit: true, kind: 'chunk' } as never).CRISP_LETTERS, undefined);
  });
  withLevel(1, () => assert.equal(variantDefines({ lit: true, kind: 'chunk' } as never).CRISP_LETTERS, ''));
  withLevel(2, () => assert.equal(variantDefines({ lit: true, kind: 'slot' } as never).CRISP_LETTERS, undefined, 'slot meshes never'));
  assert.match(FACADE_TIER_GLSL, /#ifdef CRISP_LETTERS[\s\S]*uniform sampler2DArray letterCells/);
});
