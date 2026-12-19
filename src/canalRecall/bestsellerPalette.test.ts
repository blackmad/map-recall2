import test from 'node:test';
import assert from 'node:assert/strict';
import { BESTSELLER_PALETTES, bestsellerPaletteFor, bestsellerPaletteIndex } from './bestsellerPalette.ts';
import { chainLook, retailFrontTris } from './retailFront.ts';
import { effectiveChainLook } from './retailChainLook.ts';
import { interiorTris } from './shopProps/archetypes/index.ts';

const AMSTERDAM_BESTSELLERS = [
  'NL.IMBAG.Pand.0363100012080487',
  'NL.IMBAG.Pand.0363100012134118',
  'NL.IMBAG.Pand.0363100012143634',
  'NL.IMBAG.Pand.0363100012159268',
  'NL.IMBAG.Pand.0363100012221227',
] as const;

const E = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };

test('bestsellerPaletteFor is deterministic per id and spans all Dutch bookshop palettes', () => {
  assert.ok(BESTSELLER_PALETTES.length >= 5);
  for (const id of AMSTERDAM_BESTSELLERS) {
    assert.deepEqual(bestsellerPaletteFor(id), bestsellerPaletteFor(id));
    assert.equal(bestsellerPaletteIndex(id), bestsellerPaletteIndex(id));
  }
  // Neighbouring Bestseller pands on the same block (12143634 & 12221227) get distinct palettes.
  assert.notEqual(
    bestsellerPaletteFor('NL.IMBAG.Pand.0363100012143634').name,
    bestsellerPaletteFor('NL.IMBAG.Pand.0363100012221227').name,
  );
  // Across 100 synthetic shop ids, every palette is used (no single stuck blue theme).
  const seen = new Set<string>();
  for (let i = 0; i < 100; i++) seen.add(bestsellerPaletteFor(`NL.IMBAG.Pand.${2000 + i}`).name);
  assert.equal(seen.size, BESTSELLER_PALETTES.length);
});

test('chainLook and effectiveChainLook apply per-shop Bestseller palette when frontTone is on, and preserve legacy look off', () => {
  const g = globalThis as { __canalRecallFrontTone?: boolean };
  try {
    g.__canalRecallFrontTone = true;
    const idA = 'NL.IMBAG.Pand.0363100012134118';
    const idB = 'NL.IMBAG.Pand.0363100012221227';
    const lookA = chainLook({ template: 'bestseller', seed: idA });
    const lookB = chainLook({ template: 'bestseller', seed: idB });
    assert.equal(lookA.fascia, bestsellerPaletteFor(idA).fascia);
    assert.equal(lookB.fascia, bestsellerPaletteFor(idB).fascia);
    assert.notEqual(lookA.fascia, lookB.fascia);

    const effA = effectiveChainLook('bestseller', { pand: idA });
    const effB = effectiveChainLook('bestseller', { pand: idB });
    assert.equal(effA?.board, bestsellerPaletteFor(idA).fascia);
    assert.equal(effB?.board, bestsellerPaletteFor(idB).fascia);
    assert.notEqual(effA?.board, effB?.board);

    // Front geometry actually carries different fascia/frame colours for different Bestseller pands.
    const trisA = retailFrontTris({ template: 'bestseller', seed: idA, word: 'BESTSELLER' }, E, 0, 6, 0, 3.6);
    const trisB = retailFrontTris({ template: 'bestseller', seed: idB, word: 'BESTSELLER' }, E, 0, 6, 0, 3.6);
    assert.notDeepEqual(
      new Set(trisA.map(t => t.hex)),
      new Set(trisB.map(t => t.hex)),
    );

    // With frontTone off, legacy template fascia (#1d1d1b) is preserved byte-identically.
    g.__canalRecallFrontTone = false;
    const legacy = chainLook({ template: 'bestseller', seed: idA });
    assert.equal(legacy.fascia, '#1d1d1b');
    assert.equal(legacy.letters, '#ffffff');
  } finally {
    delete g.__canalRecallFrontTone;
  }
});

test('bestseller 3D interior varies across variants 0..3 instead of locking to layout 0', () => {
  const counts = [0, 1, 2, 3].map(v => interiorTris('bestseller', 2.2, 0, 2.6, { id: 'bestseller', name: 'BESTSELLER' }, v).length);
  assert.ok(new Set(counts).size >= 3, `expected varied interior layouts across v=0..3, got ${counts.join(', ')}`);
});
