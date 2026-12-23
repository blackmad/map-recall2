import assert from 'node:assert/strict';
import test from 'node:test';
import type * as T from 'three';

import type {BuildingTools} from './cultural-builders';
import {each, plain, row, sunk} from './plain-front-kit';

/** Tools that only remember what was drawn, per colour. */
function recorder() {
  const parts: {c: string; ys: number[]}[] = [], noop = () => {};
  const tools: BuildingTools = {prism: noop, gableRoof: noop, hip: noop, window: noop, clock: noop, sign: noop,
    add: (g: T.BufferGeometry, c, _x, y = 0) => { const p = g.getAttribute('position'); parts.push({c, ys: Array.from({length: p.count}, (_, i) => p.getY(i) + y)}); },
    box: (_x, y, _z, _w, h, _d, c) => { parts.push({c, ys: [y, y + h]}); }};
  return {tools, parts};
}

test('row and each place the same window on every height', () => {
  assert.deepEqual(row(1, 2, 3, [1, 4], {w: 1, h: 1}).map(l => [l.t, l.y]), [[1, 1], [3, 1], [5, 1], [1, 4], [3, 4], [5, 4]]);
  assert.equal(each([1, 2], [3], {w: 1, h: 1}).length, 2);
});

test('a house in the photo\'s heights starts at the pavement', () => {
  const {tools, parts} = recorder();
  plain(sunk(tools, 0.7), {a: [0, 0], c: [10, 0], depth: 8, top: 9, wall: 'brick', roofing: 'slate', roof: {kind: 'pitched', ridge: 12, c: 'slate'}, front: each([3, 7], [1.5, 5], {w: 1.2, h: 1.6})});
  const ys = parts.flatMap(p => p.ys);
  assert.ok(Math.min(...ys) >= 0, 'nothing under the pavement');
  assert.ok(Math.abs(Math.max(...ys) - (12 + 0.14 - 0.7)) < 1e-6, `ridge at ${Math.max(...ys)}`);
  assert.equal(parts.filter(p => p.c === 'glass').length, 1, 'one mesh of glass for the front');
});
