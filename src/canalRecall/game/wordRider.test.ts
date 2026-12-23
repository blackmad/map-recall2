import assert from 'node:assert/strict';
import test from 'node:test';
import { rideWords, type RiderNetwork } from './wordRider';
import type { RouteWay } from './delivery';

/** Corners by name and the streets between them, one unit a metre, y pointing south. */
function network(corners: Record<string, [number, number]>, streets: Array<[string, ...string[]]>): RiderNetwork {
  const keys = Object.keys(corners);
  const out: Array<Array<{ to: number; link: number }>> = keys.map(() => []);
  const names: string[] = [];
  for (const [name, ...path] of streets) for (let i = 1; i < path.length; i++) {
    const a = keys.indexOf(path[i - 1]), b = keys.indexOf(path[i]);
    out[a].push({ to: b, link: names.length }); out[b].push({ to: a, link: names.length });
    names.push(name);
  }
  const edges = out.flat();
  return {
    nodeCount: keys.length, x: keys.map(k => corners[k][0]), y: keys.map(k => corners[k][1]),
    offsets: out.reduce((sum, list) => [...sum, sum[sum.length - 1] + list.length], [0]),
    targets: edges.map(e => e.to), edgeLink: edges.map(e => e.link),
    linkSegOffsets: [...names.keys(), names.length], linkSegIndexes: [...names.keys()], metadata: names.map(name => ({ name })),
  };
}

// A runs east; B crosses it at 100 and at 200 (a quay on both sides of the water); C leads south from the end.
const town = network(
  { a0: [0, 0], a1: [100, 0], a2: [200, 0], a3: [300, 0], b1: [100, 100], b2: [200, 100], c: [300, 100], n: [100, -100] },
  [['A', 'a0', 'a1', 'a2', 'a3'], ['B', 'n', 'a1', 'b1'], ['Quay', 'a2', 'b2'], ['C', 'a3', 'c']],
);
const way = (steps: RouteWay['steps'], more: Partial<RouteWay> = {}): RouteWay => ({ start: 'straight', first: 'A', steps, off: '', last: null, clear: true, ...more });
const ride = (w: RouteWay, door: [number, number], shortestM: number, facing = 0, signed: (at: { x: number }, name: string) => boolean = () => true) =>
  rideWords(town, w, { x: 10, y: 2 }, facing, { x: door[0], y: door[1] }, shortestM, 1, signed);

test('the rider turns where the sign shows the street, on the side the ticket says', () => {
  const there = ride(way([{ turn: 'right', name: 'Quay' }]), [200, 100], 290);
  assert.equal(there.reached, true);
  assert.ok(Math.abs(there.riddenM - 292) < 15, `${there.riddenM}`);
  // B goes both ways: left is north.
  assert.equal(ride(way([{ turn: 'left', name: 'B' }]), [100, -100], 190).reached, true);
  assert.equal(ride(way([{ turn: 'right', name: 'B' }]), [100, -100], 190).reached, false);
});

test('a turn whose street has no sign is ridden past, and the door is not reached', () => {
  assert.equal(ride(way([{ turn: 'right', name: 'Quay' }]), [200, 100], 290, 0, (_at, name) => name !== 'Quay').reached, false);
});

test('without a word about it the street ahead is followed, round its bend too', () => {
  assert.equal(ride(way([]), [300, 100], 390).reached, true);
});

test('setting off the wrong way, or on a street that is not there, reaches nothing', () => {
  assert.equal(ride(way([{ turn: 'right', name: 'Quay' }], { start: 'back' }), [200, 100], 290).reached, false);
  assert.equal(ride(way([], { first: 'Elsewhere' }), [300, 100], 390).reached, false);
  // Facing west, "turn round" is right again.
  assert.equal(ride(way([{ turn: 'right', name: 'Quay' }], { start: 'back' }), [200, 100], 290, Math.PI).reached, true);
});
