// The embankments behind bridges over dry land (embankment.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMBANKMENTS, HAND_ID, embankmentRelief, withHandStrips, type Embankment } from './embankment.js';
import { fromLocal, toLocal } from './groundStore.js';

const strip = (id: string, nap: number): Embankment => ({ id, pts: [[4.9, 52.3], [4.91, 52.3]], nap: [nap, nap], l: 4, r: 4 });

test('planning the embankments again keeps the strips laid by hand, unchanged', () => {
  const hand = strip('hand1@x', 1), out = withHandStrips([strip('w9@b', 3), strip('w2@a', 3)], [hand, strip('w2@a', 2), strip('w5@gone', 2)]);
  assert.deepEqual(out.map(s => s.id), ['hand1@x', 'w2@a', 'w9@b'], 'the planned ones are replaced');
  assert.deepEqual(out[0], hand); assert.equal(out[1].nap[0], 3);
  const own = EMBANKMENTS.filter(s => s.id.startsWith(HAND_ID));
  assert.ok(own.some(s => s.id.startsWith('hand7037531@')), 'the Stationsweg in Weesp (52.31097, 5.04561)');
  assert.deepEqual(withHandStrips([], EMBANKMENTS), own);
});

test('two ramps side by side: each road keeps its own height, with an even slope between them and no groove in a bend', () => {
  const [ox, oy] = toLocal(4.9, 52.35), at = (x: number, y: number): [number, number] => { const p = fromLocal(ox + x, oy + y); return [p[0], p[1]]; };
  // Both run east from their bridges, 12 m apart; the northern one is 1 m higher and was set wide enough to lie over the southern one.
  const low: Embankment = { id: 'low', pts: [at(0, 0), at(20, 0)], nap: [3, 3], l: 5, r: 5 }, high: Embankment = { id: 'high', pts: [at(0, 12), at(20, 12)], nap: [4, 4], l: 5, r: 16 };
  const z = embankmentRelief(() => 0, 0, [low, high]), near = (x: number, y: number, v: number, say: string) => assert.ok(Math.abs(z(ox + x, oy + y) - v) < 0.03, `${say}: ${z(ox + x, oy + y)}`);
  near(10, 0, 3, 'the low road'); near(10, -4, 3, 'its far side'); near(10, 12, 4, 'the high road'); near(10, 16, 4, 'its far side'); near(10, 8, 4, 'the high road up to where the low strip begins');
  for (let y = -4; y < 16; y += 0.25) assert.ok(Math.abs(z(ox + 10, oy + y + 0.25) - z(ox + 10, oy + y)) < 0.1, `no step at ${y}`);
  // The outside of a bend of 30 degrees, 6 m from the line.
  const bend = embankmentRelief(() => 0, 0, [{ id: 'bend', pts: [at(0, 0), at(10, 0), at(18.7, 5)], nap: [2, 2, 2], l: 8, r: 8 }]);
  for (let a = -90; a <= -60; a += 5) { const r = a * Math.PI / 180; assert.ok(Math.abs(bend(ox + 10 + 6 * Math.cos(r), oy + 6 * Math.sin(r)) - 2) < 0.01, `the wedge at ${a}`); }
});

test('a ramp measured too low does not pull the road beside it down, and meets its own bridge where the ground stood that high', () => {
  const [ox, oy] = toLocal(4.9, 52.35), at = (x: number, y: number): [number, number] => { const p = fromLocal(ox + x, oy + y); return [p[0], p[1]]; };
  const high: Embankment = { id: 'high', pts: [at(0, 6), at(20, 6)], nap: [4, 4], l: 5, r: 16 }, low: Embankment = { id: 'low', pts: [at(0, 0), at(20, 0)], nap: [3, 3], l: 8, r: 5 };
  const z = (b: Partial<Embankment>, x: number, y: number) => embankmentRelief(() => 0, 0, [{ ...low, ...b }, high])(ox + x, oy + y);
  assert.ok(Math.abs(z({}, 1, 0) - 3) < 0.03, 'sure of its height, it keeps it');
  assert.ok(Math.abs(z({ deck: 4.9 }, 1, 0) - 4) < 0.03, 'its bridge ends 1.9 m higher: a dip'); assert.ok(Math.abs(z({ unsure: true }, 1, 0) - 4) < 0.03, 'nothing to check it by');
  assert.ok(Math.abs(z({ deck: 3.4 }, 0.5, 0) - 3.39) < 0.03, 'up to its own bridge'); assert.ok(Math.abs(z({ deck: 3.4 }, 19.5, 0) - 3.01) < 0.03, 'and its own level at the far end');
  // Alone it is as it was planned.
  assert.ok(Math.abs(embankmentRelief(() => 0, 0, [{ ...low, deck: 3.4 }])(ox + 0.5, oy) - 3) < 0.01);
});
