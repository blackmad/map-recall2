// Lane r24-d-20261129: the coarse tier's far shopfronts (farFronts.ts).
import { SANS_PAGE } from './retailLogos.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { farFrontsEnabled } from './farFronts.js';
import { retailFrontTris } from './retailFront.js';
import { farFront } from './threeBuildingFeatures.js';
import type { MeshBuilding } from './threeBuildingMesh.js';

const E = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
const g = globalThis as unknown as Record<string, boolean | undefined>;
const withFlag = <T>(name: string, on: boolean, f: () => T): T => { g[name] = on; try { return f(); } finally { delete g[name]; } };

test('flag: on by default, URL beats env', () => {
  assert.equal(farFrontsEnabled(null, null), true);
  assert.equal(farFrontsEnabled('', '0'), false);
  assert.equal(farFrontsEnabled('?engine=own&farFronts=0', '1'), false);
  assert.equal(farFrontsEnabled('?farFronts=1', '0'), true);
});

test('far form: fewer triangles, same board and glass, no letters, props, mullions or glyphs', () => {
  for (const input of [
    { template: 'brownBar', seed: 'hendrix', word: 'HENDRIX', letters: 99 },
    { template: 'greengrocer', seed: 'groente', word: 'GROENTE', letters: 99 },
    { template: 'tobacco', seed: 'tabak', word: 'TABAK', letters: 99 },
    { template: 'bike', seed: 'fiets', word: 'FIETS', letters: 99, pavementM: 3 },
  ] as const) {
    const full = retailFrontTris({ ...input } as never, E, 0.3, 6.3, 0, 3.4), far = retailFrontTris({ ...input, far: true } as never, E, 0.3, 6.3, 0, 3.4);
    assert.ok(far.length > 0 && far.length < full.length, `${input.template}: ${far.length} < ${full.length}`);
    // Lettering is the logo layer (99); the far form has none.
    assert.equal(far.filter(t => [99, 99 + SANS_PAGE].includes((t as { layer?: number }).layer ?? -1)).length, 0, `${input.template}: no letters`);
    assert.ok(full.some(t => [99, 99 + SANS_PAGE].includes((t as { layer?: number }).layer ?? -1)), `${input.template}: the full form is lettered`);
    // Every far triangle is one the full form also draws (the far form only leaves things out).
    const key = (t: { p: number[][]; hex: string }) => `${t.hex}:${t.p.map(p => p.map(v => v.toFixed(4)).join(',')).join(';')}`;
    const fullKeys = new Set(full.map(key));
    assert.ok(far.every(t => fullKeys.has(key(t))), `${input.template}: far is a subset of full`);
  }
});

test('farFront: coarse only, retail fronts only, off by the switch; absent: the same object', () => {
  const b = { id: 'x', retailFront: { template: 'bakery', at: [0, 0] } } as unknown as MeshBuilding;
  const plain = { id: 'y' } as unknown as MeshBuilding;
  assert.equal(farFront(b, 'coarse', true).retailFront?.far, true);
  assert.equal(b.retailFront?.far, undefined, 'the input is not mutated');
  assert.equal(farFront(b, 'walls', true), b);
  assert.equal(farFront(b, 'extras', true), b);
  assert.equal(farFront(b, 'shell', true), b);
  assert.equal(farFront(b, 'coarse', false), b);
  assert.equal(farFront(plain, 'coarse', true), plain);
  assert.equal(withFlag('__canalRecallFarFronts', false, () => farFront(b, 'coarse')), b);
});
