import test from 'node:test';
import assert from 'node:assert/strict';
import { drawnAt, isDecked, isStack, judge, mergeWays, type BridgeWay } from '../../../scripts/own-ground/check-undecked-bridges.ts';

const sq = (r: number): [number, number][] => [[-r, -r], [r, -r], [r, r], [-r, r]];
const way = (id: number, bad: number, stack = 20): BridgeWay => ({ id, hw: 'secondary', stack, bad, at: [52.3, 4.9], cells: ['0_0'] });

test('a stack is a raised survey surface over one at ground level, holes left out', () => {
  assert.equal(isStack([{ h: 1, rings: [sq(5)] }, { h: 0, rings: [sq(5)] }], 0, 0), true);
  assert.equal(isStack([{ h: 1, rings: [sq(5)] }], 0, 0), false, 'a deck over water or grass');
  assert.equal(isStack([{ h: 1, rings: [sq(5)] }, { h: 0, rings: [sq(5), sq(2)] }], 0, 0), false, 'the street has a hole there');
});

test('one surface on the ground is undecked; a deck top, or a second surface under it, is a deck', () => {
  const quad = (z: number) => ({ positions: new Float32Array([-5, -5, z, 5, -5, z, 5, 5, z, -5, 5, z]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
  const at = (l: object) => drawnAt(l as never, [{ x: 1, y: 0 }])[0];
  assert.equal(isDecked(at({ asphalt: quad(0) }), 0), false);
  assert.equal(isDecked(at({ asphalt: quad(0), deckTop: quad(5) }), 0), true);
  assert.equal(isDecked(at({ asphalt: quad(5), klinker: quad(0) }), 5), true);
  assert.equal(isDecked(at({ asphalt: quad(5) }), 0), true, 'the road stands over the relief');
});

test('the known list only shrinks', () => {
  const known = { undecked: { 1: 20, 2: 20, 3: 20 }, exceptions: { 9: 'a loading bay' } };
  const { fails, next } = judge([way(1, 20), way(2, 12), way(3, 0), way(4, 8), way(9, 20)], known);
  assert.equal(fails.length, 2);
  assert.match(fails[0], /new undecked bridge: way 4/);
  assert.match(fails[1], /way 3 has its deck now/);
  assert.deepEqual(next, { 1: 20, 2: 12 });
  assert.match(judge([way(1, 24), way(2, 20), way(3, 20)], known).fails[0], /way 1 .*was 20/);
});

test('a way through two cells is one way', () => {
  const [w] = mergeWays([{ ...way(1, 0, 10), at: [1, 1] }, { ...way(1, 6, 10), at: [2, 2], cells: ['1_0'] }]);
  assert.equal(w.stack, 20); assert.equal(w.bad, 6); assert.deepEqual(w.at, [2, 2]); assert.deepEqual(w.cells, ['0_0', '1_0']);
});
