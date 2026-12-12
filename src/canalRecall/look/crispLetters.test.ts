import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CRISP_LETTERS_DESKTOP_DEFAULT, crispLetterBytes, crispLetterMap, crispLettersLevel, crispPageCount, crispPageLayers, crispPageOf } from './crispLetters.js';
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

// Lane crisp-letters-20261212 (David 2026-12-12, "why still blurry text for swapfiets? (maybe others?)"): a desktop page
// takes CRISP_LETTERS_DESKTOP_DEFAULT (0 for now: aerial-marineterrein program/GPU ceilings); `?crispLetters=0` turns it
// off; touch pointers stay 0; Node and workers (no matchMedia) stay 0.
test('crispLetters default: desktop pages take the default, =0 is off, touch and non-pages stay 0', () => {
  const page = <T>(search: string, coarse: boolean, f: () => T): T => {
    const prev = { location: G.location, matchMedia: G.matchMedia };
    Object.defineProperty(G, 'location', { value: { search }, configurable: true, writable: true });
    G.matchMedia = (q: string) => ({ matches: coarse && q === '(pointer: coarse)' });
    try { return withLevel(undefined, f); } finally {
      Object.defineProperty(G, 'location', { value: prev.location, configurable: true, writable: true });
      G.matchMedia = prev.matchMedia;
    }
  };
  assert.equal(CRISP_LETTERS_DESKTOP_DEFAULT, 0, 'off until the aerial-marineterrein ceilings allow it');
  assert.equal(page('?engine=own', false, crispLettersLevel), CRISP_LETTERS_DESKTOP_DEFAULT, 'desktop default');
  assert.equal(page('?engine=own&crispLetters=0', false, crispLettersLevel), 0, '=0 is the off switch');
  assert.equal(page('?crispLetters=2', false, crispLettersLevel), 2);
  assert.equal(page('?crispLetters=1', false, crispLettersLevel), 1);
  assert.equal(page('?engine=own', true, crispLettersLevel), 0, 'touch stays 0');
  assert.equal(page('?crispLetters=2', true, crispLettersLevel), 0, 'touch stays 0 even when asked');
  assert.equal(page('?engine=own', false, () => variantDefines({ lit: true, kind: 'chunk' } as never).CRISP_LETTERS), CRISP_LETTERS_DESKTOP_DEFAULT ? '' : undefined, 'default');
  assert.equal(page('?crispLetters=1', false, () => variantDefines({ lit: true, kind: 'chunk' } as never).CRISP_LETTERS), '', '=1: the define is on');
  assert.equal(page('?crispLetters=0', false, () => variantDefines({ lit: true, kind: 'chunk' } as never).CRISP_LETTERS), undefined, '=0: no define');
  assert.equal(withLevel(undefined, crispLettersLevel), 0, 'Node (no matchMedia): 0 unless asked');
});
