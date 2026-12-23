import test from 'node:test';
import assert from 'node:assert/strict';
import { ridePops, RIDES } from './treePops.ts';

const short = { ...RIDES[0], path: [[52.36732, 4.90936], [52.36659, 4.91130]] as [number, number][] };
const count = (p: { pops: { kind: string }[] }, kind: string) => p.pops.filter(x => x.kind === kind).length;

test('a street of trees that blend by distance has no pop', async () => {
  const p = await ridePops(short);
  assert.ok(p.meanDrawn > 300, `${p.meanDrawn} trees`);
  assert.deepEqual(p.pops, []);
});

test('the check sees the original faults: a model changed at one distance, and trees that start too close', async () => {
  const p = await ridePops({ ...short, spoil: layer => { const b = layer.reach.bands; b[0][2] = b[1][0] = 60; b[0][3] = b[1][1] = 60.01; } });
  assert.ok(count(p, 'swap') > 20, `${count(p, 'swap')} swaps`);
  const q = await ridePops({ ...short, spoil: layer => { layer.reachEdge[2] = 299.9; layer.reachEdge[3] = 300; } });
  assert.ok(count(q, 'appear') > 20, `${count(q, 'appear')} appear`);
});
