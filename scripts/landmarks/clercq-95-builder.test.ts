import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitShops} from './clercq-95-builder';
import {liveBay} from './amsterdam-1900/pieces';

const shop = (t0: number, t1: number) => ({t0, t1, y0: 0.6, y1: 2.9, col: 'white' as const}), at = (g: {shops?: {t0: number; t1: number}[]}) => g.shops!.map(s => [+s.t0.toFixed(2), +s.t1.toFixed(2)]);

test('a shop runs from the edge of the house to the next door', () => assert.deepEqual(at(fitShops(6, {shops: [shop(1, 3.6)], doors: [{t0: 4.6, t1: 5.4}]})), [[0.4, 4.3]]));
test('a shop never reaches into a door', () => assert.deepEqual(at(fitShops(6, {shops: [shop(1.2, 5.5)], doors: [{t0: 0.4, t1: 1.2}]})), [[1.4, 5.6]]));
test('two panes share the wall between them and keep a post', () => assert.deepEqual(at(fitShops(8, {shops: [shop(0.4, 3.4), shop(4.4, 7.6)]})), [[0.4, 3.7], [4.1, 7.6]]));
test('real piers, and wide walls, stay', () => {
  assert.deepEqual(at(fitShops(6, {piers: true, shops: [shop(1, 3.6)]})), [[1, 3.6]]);
  assert.deepEqual(at(fitShops(9, {shops: [shop(0.4, 3.6)]})), [[0.4, 3.6]]);
});
test('paint follows the glass', () => assert.deepEqual(fitShops(6, {paint: [[0.8, 5]], shops: [shop(1, 4.9)]}).paint!.map(q => q.map(v => +v.toFixed(2))), [[0.25, 5.75]]));

const bay = (top: number, keep?: [number, number][][]) => { const b = liveBay({t0: 1, t1: 4, y0: 0.6, y1: 2.4}, top, keep); return [+b.y0.toFixed(2), +b.y1.toFixed(2)]; };
test('a live bay holds the sill, the glass and the name board', () => assert.deepEqual(bay(3.6), [0.25, 3.3]));
test('a live bay stops at the painted board and at other openings', () => {
  assert.deepEqual(bay(3.05), [0.25, 3.05]);
  assert.deepEqual(bay(3.6, [[[2, 2.7], [3, 2.7], [3, 3.4], [2, 3.4]]]), [0.25, 2.6]);
  assert.deepEqual(bay(3.6, [[[4.2, 0], [5, 0], [5, 3], [4.2, 3]]]), [0.25, 3.3]);
});
