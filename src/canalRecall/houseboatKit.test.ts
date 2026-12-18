import { test } from 'node:test';
import assert from 'node:assert/strict';
import { camberY, hullLoft, railingBays, smoothHullOutline, solarFit, solarLayout, syntheticShipRing } from './houseboatKit.ts';

const rect = (L: number, W: number): [number, number][] => [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]];

test('smoothHullOutline resamples to the station count and keeps length and beam', () => {
  const out = smoothHullOutline(syntheticShipRing(30, 6), 24);
  assert.equal(out.length, 24);
  const ss = out.map(p => p[0]), ts = out.map(p => p[1]);
  assert.ok(Math.max(...ss) - Math.min(...ss) > 29 && Math.max(...ss) - Math.min(...ss) < 30.5);
  assert.ok(Math.max(...ts) - Math.min(...ts) > 5.8 && Math.max(...ts) - Math.min(...ts) <= 6.01);
  // A rectangle keeps its crisp corners.
  const box = smoothHullOutline(rect(10, 4), 16);
  assert.ok(box.every(([s, t]) => Math.abs(s) <= 5 + 1e-9 && Math.abs(t) <= 2 + 1e-9));
});

test('syntheticShipRing: bow at -s narrows to a point, stern keeps a transom', () => {
  const ring = syntheticShipRing(20, 5);
  const bow = ring.filter(p => p[0] < -9.9), stern = ring.filter(p => p[0] > 9.9);
  assert.ok(bow.every(p => Math.abs(p[1]) < 0.3), 'stem is a point');
  assert.ok(Math.max(...stern.map(p => Math.abs(p[1]))) > 1.2, 'transom has width');
});

test('hullLoft: sheer rises at both ends, the bilge tucks in at the waterline, the stem rakes aft', () => {
  const loft = hullLoft(24, 5, { hullHeight: 1.2 });
  assert.equal(loft.sheerAt(0), 1.2);
  assert.ok(loft.sheerAt(-12) > loft.sheerAt(12) && loft.sheerAt(12) > 1.2, 'bow sheer > stern sheer > midships');
  const deck = loft.section(0, 2.5, 1), waterline = loft.section(0, 2.5, 0);
  assert.equal(deck[2], 2.5, 'full beam at the sheer');
  assert.ok(waterline[2] < 2.5 && waterline[2] > 2, 'bilge inset at the waterline');
  assert.equal(waterline[1], 0);
  const stem = loft.section(-12, 0, 0);
  assert.ok(stem[0] > -12, 'stem rakes aft at the waterline');
  assert.ok(loft.deckAt(0, 0) > loft.deckAt(0, 2.2), 'deck is cambered');
  assert.equal(loft.ringAt(rect(24, 5), 1).length, 4);
});

test('camber, railing bays and solar layout', () => {
  assert.equal(camberY(0, 2, 0.3, 2), 2.3);
  assert.ok(Math.abs(camberY(2, 2, 0.3, 2) - (2 + 0.3 * 0.18)) < 1e-12);
  assert.equal(railingBays(0.2), 1);
  assert.equal(railingBays(6.75), 5);
  const panels = solarLayout(0, 0, 2, 3);
  assert.equal(panels.length, 6);
  const meanS = panels.reduce((a, p) => a + p.s, 0) / 6, meanT = panels.reduce((a, p) => a + p.t, 0) / 6;
  assert.ok(Math.abs(meanS) < 1e-9 && Math.abs(meanT) < 1e-9, 'array is centred');
  assert.equal(solarFit(5, 1.65, 0.18), 2);
  assert.equal(solarFit(1, 1.65, 0.18), 0);
});
