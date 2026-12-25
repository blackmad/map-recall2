import assert from 'node:assert/strict';
import test from 'node:test';
import { FetchAhead, connectionAllows, fetchAheadCap, rankAhead } from './fetchAhead.js';

const settle = () => new Promise(r => setTimeout(r, 5));
const body = (n: number) => new Response(new Uint8Array(n));

test('off without the flag; 1 is the usual limit, another number is megabytes', () => {
  assert.equal(fetchAheadCap(''), 0); assert.equal(fetchAheadCap('?fetchAhead=0'), 0);
  assert.equal(fetchAheadCap('?fetchAhead=1'), 80e6); assert.equal(fetchAheadCap('?fetchAhead=20'), 20e6);
});

test('never with data saver, on mobile data or on a slow line', () => {
  assert.equal(connectionAllows({ saveData: true, effectiveType: '4g' }, false), false);
  assert.equal(connectionAllows({ type: 'cellular', effectiveType: '4g', downlink: 50 }, true), false);
  assert.equal(connectionAllows({ effectiveType: '3g' }, false), false);
  assert.equal(connectionAllows({ effectiveType: '4g', downlink: 2 }, false), false);
  assert.equal(connectionAllows({ effectiveType: '4g' }, true), false, 'a touch device that does not say what it is on');
  assert.equal(connectionAllows(null, true), false);
  assert.equal(connectionAllows(null, false), true);
  assert.equal(connectionAllows({ type: 'wifi', effectiveType: '4g', downlink: 10 }, true), true);
});

test('files beside the way ahead come first, far ones and ones well behind not at all', () => {
  const at = (e: number, n: number): [number, number] => [4.9 + e / (111_320 * Math.cos(52.37 * Math.PI / 180)), 52.37 + n / 110_574];
  const items = [{ url: 'far', at: at(0, 1200) }, { url: 'behind', at: at(0, -500) }, { url: 'side', at: at(300, 200) }, { url: 'ahead', at: at(20, 250) }];
  assert.deepEqual(rankAhead(items, at(0, 0), [0, 1]), ['ahead', 'side']);
});

test('each file once, a few at a time, not while the game is busy, and not past the limit', async () => {
  const asked: string[] = [], list = () => [...asked];
  const f = new FetchAhead(2500, () => true, async url => { asked.push(url); return body(1000); });
  f.claim('b');
  f.offer(['a', 'b', 'c'], true); assert.deepEqual(list(), []);
  f.offer(['a', 'b', 'c'], false); await settle();
  assert.deepEqual(list(), ['a', 'c']);
  f.offer(['a', 'b', 'c', 'd', 'e'], false); await settle();
  f.offer(['f'], false); await settle();
  assert.equal(list().includes('f'), false); assert.equal(f.stats.stopped, 'limit reached');
});

test('a slow line ends it', async () => {
  let t = 1; const f = new FetchAhead(80e6, () => true, async () => { t += 4000; return body(1_200_000); }, () => t);
  f.offer(['a'], false); await settle();
  assert.equal(f.stats.stopped, 'slow connection');
});
