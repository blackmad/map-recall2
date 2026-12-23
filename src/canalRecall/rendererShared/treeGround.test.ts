import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_TRIES, RETRY_MS, TreeGround } from './treeGround.ts';

const here = { lng: 4.8686, lat: 52.358 };

test('a tree on unloaded ground stands at its neighbour’s height, not 2 m up at 0, and is asked again', () => {
  const g = new TreeGround(); let loaded = false;
  const gb = (p: [number, number]) => (loaded || p[0] < here.lng ? -2.1 : undefined);
  const read = g.reader(gb, here);
  assert.equal(read(here.lng - 0.0001, here.lat), -2.1);
  assert.equal(read(here.lng + 0.0001, here.lat), -2.1);
  assert.equal(g.missing, 1); assert.ok(g.waiting);
  assert.equal(g.retryIn(1000), RETRY_MS);
  assert.equal(g.retryIn(1100), null, 'one read is due already');
  loaded = true; g.fired(); g.begin(); g.reader(gb, here)(here.lng + 0.0001, here.lat);
  assert.equal(g.retryIn(1700), null); assert.ok(!g.waiting);
});

test('unknown ground far from the rider does not keep the layer waiting, and a failed load is given up', () => {
  const g = new TreeGround(), none = () => undefined;
  g.reader(none, here)(here.lng + 0.02, here.lat);
  assert.equal(g.missing, 0);
  g.reader(none, here)(here.lng, here.lat);
  let n = 0;
  while (g.retryIn(0) !== null) { n++; g.fired(); }
  assert.equal(n, MAX_TRIES); assert.ok(!g.waiting);
  g.revised(); assert.ok(g.waiting); assert.equal(g.retryIn(0), RETRY_MS);
});
