// The embankment behind a bridge over dry land (embankment.ts).
//   node --import tsx --test src/canalRecall/ownGround/embankment.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANK_RUN, embankmentRelief, UNDER_SINK_M, type Embankment } from './embankment';
import { fromLocal, toLocal } from './groundStore';
import STRIPS from './embankments.json' with { type: 'json' };

test('a strip holds the embankment level up to the bridge, falls off beside it, and only ever raises', () => {
  const at = (x: number, y: number) => fromLocal(x, y) as [number, number];
  // The survey climbs from 0 m at the bridge's end (x = 0) to 6 m at x = 20.
  const survey = (x: number) => Math.max(0, Math.min(6, x * 0.3));
  const strip: Embankment = { id: 'a', pts: [at(0, 0), at(20, 0)], nap: [6, 6], l: 5, r: 5, br: 0 };
  const z = embankmentRelief(survey, 0, [strip]), near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.02, `${a} ~ ${b}`);
  near(z(1, 0), 6); near(z(1, 4.9), 6);
  near(z(-1, 0), 0); // in front of it: the street under the bridge
  near(z(1, 8), 6 - 3 / BANK_RUN); // the bank on its left
  near(z(1, -5.5), 0.3); // none on its right, where a path runs
  near(z(19, 10), 5.7); // never lowered
  // The deck's edge at a slant: 2 m behind the first point in the middle, 1 m more for every 2 m to the left.
  const slant = embankmentRelief(survey, 0, [{ ...strip, f: [2, 0.5] }]);
  near(slant(1, 0), 0.3); near(slant(2.5, 0), 6); near(slant(3, 4), 0.9); near(slant(4.5, 4), 6); near(slant(0.5, -4), 6);
  // Under the deck (to 3 m back) the raised ground lies lower than the road on it.
  const under = embankmentRelief(survey, 0, [{ ...strip, e: [3, 0] }]);
  near(under(1, 0), 6 - UNDER_SINK_M); near(under(3, 0), 6);
  // Two points on one spot (Ringweg-Oost, 2026-12-20) raised the ground under the next bridge.
  const twice = embankmentRelief(survey, 0, [{ ...strip, pts: [at(0, 0), at(0, 0.05), at(20, 0)], nap: [6, 6, 6] }]);
  near(twice(-9, 0), 0); near(twice(-3, 0), 0);
});

test('every planned strip is a few metres wide and raises its bridge end (embankments.json)', () => {
  assert.ok(STRIPS.length > 10);
  for (const s of STRIPS) {
    assert.equal(s.pts.length, s.nap.length, s.id); assert.ok(s.pts.slice(1).every((q, i) => Math.hypot(...toLocal(q[0], q[1]).map((v, k) => v - toLocal(s.pts[i][0], s.pts[i][1])[k]) as [number, number]) > 0.3), `${s.id} has two points on one spot`); assert.ok(s.l + s.r >= 3, `${s.id} ${s.l} ${s.r}`);
    const p = s.pts.map(q => toLocal(q[0], q[1])); for (let i = 1; i < p.length; i++) assert.ok(Math.abs(s.nap[i] - s.nap[i - 1]) <= 0.06 * Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) + 0.02, `${s.id} is steep`);
  }
});
