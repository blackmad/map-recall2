import assert from 'node:assert/strict';
import test from 'node:test';
import { fastClearanceOn, IdleClearanceList } from './idleClearance';

const makeFeature = (id: number) => ({
  properties: { id: `b${id}`, height: 12 },
  geometry: {
    type: 'Polygon' as const,
    coordinates: [[
      [4.89 + (id % 50) * 0.0002, 52.37 + Math.floor(id / 50) * 0.0002],
      [4.8901 + (id % 50) * 0.0002, 52.37 + Math.floor(id / 50) * 0.0002],
      [4.8901 + (id % 50) * 0.0002, 52.3701 + Math.floor(id / 50) * 0.0002],
      [4.89 + (id % 50) * 0.0002, 52.37 + Math.floor(id / 50) * 0.0002],
    ]],
  },
});

test('IdleClearanceList uses residentFeatures without calling sampleFeatures and swaps new lists after idle slices', () => {
  assert.equal(fastClearanceOn(''), true);
  assert.equal(fastClearanceOn('?fastClearance=0'), false);

  const queue: Array<() => void> = [];
  const holder = new IdleClearanceList(cb => queue.push(cb));
  const listA = Array.from({ length: 2200 }, (_, i) => makeFeature(i));
  const listB = [...listA, ...Array.from({ length: 2200 }, (_, i) => makeFeature(2200 + i))];
  let current = listA;
  let sampleCalls = 0;
  const city = {
    residentFeatures: () => current,
    sampleFeatures: () => { sampleCalls++; return []; },
  };

  // Initial cold read warms listA immediately.
  assert.equal(holder.current(city, true), listA);
  assert.equal(sampleCalls, 0);

  // Tile arrives -> listB is scheduled in idle slices while in-frame reads keep receiving warm listA.
  current = listB;
  assert.equal(holder.current(city, true), listA);
  assert.equal(queue.length, 1);

  while (queue.length) queue.shift()!();
  assert.equal(holder.stats.swaps, 1);
  assert.equal(holder.current(city, true), listB);
  assert.equal(sampleCalls, 0);
});
