import './storefrontRelief.testenv.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { STOREFRONT_PLANTER_TRIS, storefrontPlanter } from './storefrontPlanter.js';
import { STOREFRONT_SPECS } from './storefrontSpecs.js';
import { compileStorefront } from './storefronts.js';

test('a planter costs its stated triangles and stands on the pavement in front of the wall', () => {
  const tris = storefrontPlanter('carletto-67455:0');
  assert.equal(tris.length, STOREFRONT_PLANTER_TRIS);
  const pts = tris.flatMap(t => t.p);
  assert.ok(Math.min(...pts.map(p => p[2])) >= 0, 'nothing under the pavement');
  assert.ok(Math.min(...pts.map(p => p[1])) > -0.35, 'nothing behind the wall');
  const top = Math.max(...pts.map(p => p[2]));
  assert.ok(top > 1.6 && top < 2.1, `a tree about head high (${top.toFixed(2)} m)`);
  assert.notDeepEqual(storefrontPlanter('a:0').map(t => t.hex), storefrontPlanter('b:1').map(t => t.hex), 'neighbours differ');
});

test('Carletto draws three planters as free triangles, the old boxes with storefrontPlanters off', () => {
  const g = globalThis as { __canalRecallStorefrontPlanters?: boolean };
  const spec = STOREFRONT_SPECS['carletto-67455']!;
  const wall = { pand: 'x', start: [4.8917, 52.3556] as [number, number], end: [4.8918, 52.3556] as [number, number], lengthM: 6.8, alongM: 0 };
  try {
    g.__canalRecallStorefrontPlanters = true;
    const on = compileStorefront('carletto-67455', spec, wall);
    assert.equal(on.tris?.length, 3 * STOREFRONT_PLANTER_TRIS);
    g.__canalRecallStorefrontPlanters = false;
    const off = compileStorefront('carletto-67455', spec, wall);
    assert.equal(off.tris, undefined);
    assert.equal(off.boxes.filter(b => b.hex === '#3f7a3a').length, 3);
  } finally { delete g.__canalRecallStorefrontPlanters; }
});
