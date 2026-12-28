import assert from 'node:assert/strict';
import test from 'node:test';
import { drawSample, shareOf, tallyLooks, type Judged } from './lookSample.ts';

const city = Array.from({ length: 2000 }, (_, i) => ({ id: `p${i}`, ride: i < 100 ? 10 : 1, evidence: i < 100 ? 'model' : 'generic' }));

test('the draw follows how much riders see, not how many buildings there are', () => {
  let seen = 0;
  for (let seed = 1; seed <= 40; seed++) seen += drawSample(city, 100, seed).filter(b => b.evidence === 'model').length;
  assert.ok(Math.abs(seen / 40 - 100 * 1000 / 2900) < 3, `${seen / 40} of 100 from the hundred most-seen buildings`);
});
test('the same seed gives the same buildings, whatever order the list comes in', () => {
  assert.deepEqual(drawSample(city, 50, 7), drawSample([...city].reverse(), 50, 7));
  assert.notDeepEqual(drawSample(city, 50, 7), drawSample(city, 50, 8));
  assert.equal(new Set(drawSample(city, 50, 7).map(b => b.id)).size, 50);
});
test('a sheet that shows nothing leaves the count, and faults of a right building are not counted', () => {
  const j = (look: Judged['look'], faults: string[] = []): Judged => ({ id: 'x', look, evidence: 'generic', faults, note: '' });
  const t = tallyLooks([j('right', ['roof']), j('off', ['roof', 'roof']), j('wrong', ['windows', 'roof']), j('unseen')]);
  assert.equal(t.right.n, 3); assert.equal(t.unseen, 1); assert.deepEqual(t.faults, [['roof', 2], ['windows', 1]]);
});
test('the margin shrinks with the sample and never says certain', () => {
  assert.ok(shareOf(50, 100).margin < 0.1 && shareOf(50, 100).margin > shareOf(200, 400).margin); assert.ok(shareOf(0, 20).margin > 0.05);
});
