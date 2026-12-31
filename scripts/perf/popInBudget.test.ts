import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judgePopIn, tiers, type Ride } from './popInBudget';

const ride = (o: Partial<Ride> = {}): Ride => ({
  arrivals: [{ tier: 'near', on: true, faded: true, m: 180, waitMs: 1200 }, { tier: 'near', on: false, faded: false, m: null, waitMs: null }, { tier: 'extras', on: true, faded: true, m: 140, waitMs: 3900 }],
  askedM: [280, 310, 330], jobs: [{ key: 'near:1/1', ms: 300, vertices: 9000 }, { key: 'cellrooms:1/1', ms: 60, vertices: 400 }], rodeM: 800, wantedM: 800, ...o,
});
const empty = (n: number) => Array.from({ length: n }, (_, i) => ({ key: `cellrooms:${i}/1`, ms: 60, vertices: 0 }));

test('a ride that asks early, dissolves and wastes nothing passes; what arrives off the screen is not a jump', () => {
  assert.deepEqual(judgePopIn(ride()).faults, []);
  assert.deepEqual(tiers(ride()), [{ tier: 'extras', shown: 1, readyM: 140, waitS: 3.9 }, { tier: 'near', shown: 1, readyM: 180, waitS: 1.2 }]);
});
test('asking late, jumping in, and the empty room jobs of December each fail', () => {
  assert.match(judgePopIn(ride({ askedM: [90, 120, 300] })).faults[0], /120 m ahead/);
  assert.match(judgePopIn(ride({ arrivals: Array.from({ length: 3 }, () => ({ tier: 'landmark', on: true, faded: false, m: 60, waitMs: null })) })).faults[0], /3 things jumped/);
  assert.match(judgePopIn(ride({ jobs: [...ride().jobs, ...empty(59)] })).faults[0], /59 of 60/);
});
test('a ride that did not get on its way is a failure, not a pass', () => {
  assert.equal(judgePopIn(ride({ rodeM: 100, arrivals: [], askedM: [] })).faults.length, 2);
});
