// The embankments behind bridges over dry land (embankment.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMBANKMENTS, HAND_ID, withHandStrips, type Embankment } from './embankment.js';

const strip = (id: string, nap: number): Embankment => ({ id, pts: [[4.9, 52.3], [4.91, 52.3]], nap: [nap, nap], l: 4, r: 4 });

test('planning the embankments again keeps the strips laid by hand, unchanged', () => {
  const hand = strip('hand1@x', 1), out = withHandStrips([strip('w9@b', 3), strip('w2@a', 3)], [hand, strip('w2@a', 2), strip('w5@gone', 2)]);
  assert.deepEqual(out.map(s => s.id), ['hand1@x', 'w2@a', 'w9@b'], 'the planned ones are replaced');
  assert.deepEqual(out[0], hand); assert.equal(out[1].nap[0], 3);
  const own = EMBANKMENTS.filter(s => s.id.startsWith(HAND_ID));
  assert.ok(own.some(s => s.id.startsWith('hand7037531@')), 'the Stationsweg in Weesp (52.31097, 5.04561)');
  assert.deepEqual(withHandStrips([], EMBANKMENTS), own);
});
