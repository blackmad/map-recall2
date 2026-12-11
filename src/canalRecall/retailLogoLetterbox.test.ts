import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retailFrontTris } from './retailFront.js';
import type { RetailTemplate } from './retailTemplates.js';

// Lane shops-onesource-20261211 (integrator review): a chain logo wider than 6.5:1 was stretched to 6.5:1 on the board
// (Cafecito 14.5:1 drew its letters 2.2x too tall, Het Zwarte Fietsenplan 19.3:1 3x). The quad now keeps the logo's aspect.
const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 7 };
const LAYER = 77;
const logoQuad = (aspect: number) => {
  const input = { template: 'cafe' as RetailTemplate, seed: 'x', letters: 0, faces: 1, chain: { fascia: '#5a645a', letters: '#ffffff', word: 'Cafecito' }, logo: { layer: LAYER, rect: [0, 0, 1, 0.1] as [number, number, number, number], aspect } };
  const pts = retailFrontTris(input, e, 0.3, 6.7, 0, 4.2).filter(t => t.layer === LAYER).flatMap(t => t.p);
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[2]);
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...zs) - Math.min(...zs) };
};

test('a wide logo keeps its own aspect on the board (letterboxed, not stretched)', () => {
  for (const aspect of [14.5, 19.3, 7.8]) {
    const q = logoQuad(aspect);
    assert.ok(q.w > 0 && Math.abs(q.w / q.h - aspect) < 1e-6, `aspect ${aspect}: drew ${(q.w / q.h).toFixed(2)}`);
  }
});

test('a logo between the old bounds draws as before (height-limited, same size)', () => {
  const q = logoQuad(4);
  assert.ok(Math.abs(q.w / q.h - 4) < 1e-6);
  assert.ok(Math.abs(q.h - 0.5) < 1e-6, `height ${q.h}`);
});
