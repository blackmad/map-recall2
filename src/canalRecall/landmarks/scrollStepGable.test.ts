import assert from 'node:assert/strict';
import test from 'node:test';
import {steppedGable} from './steppedGable';
import {scrollStepGable} from './scrollStepGable';

const g = steppedGable({width: 10.6, y0: 13.8, stepsPerSide: 2, rise: [2.2, 2.3, 2.0], run: [1.8, 1.6]});

test('one scroll and one pinnacle per tread and side, mirrored about the centre line', () => {
  const {scrolls, pinnacles} = scrollStepGable(g);
  assert.equal(scrolls.length, 4);
  assert.equal(pinnacles.length, 4);
  for (let k = 0; k < 4; k += 2) {
    assert.ok(Math.abs(scrolls[k].footT + scrolls[k + 1].footT) < 1e-9);
    assert.ok(Math.abs(pinnacles[k].t + pinnacles[k + 1].t) < 1e-9);
  }
});

test('every scroll stays in its step notch: on the tread, under the tier above, ending at the upper tier face', () => {
  const {scrolls} = scrollStepGable(g);
  for (const s of scrolls) {
    const lo = g.tiers[s.step], hi = g.tiers[s.step + 1];
    assert.equal(s.footY, lo.y1);
    assert.ok(Math.abs(s.footT) + s.th / 2 <= lo.t1 + 1e-9, 'band inside the lower tier');
    const endT = Math.abs(s.footT) - s.w;
    assert.ok(Math.abs(endT - hi.t1) < 1e-9, 'reaches the upper tier face');
    assert.ok(s.footY + s.h <= hi.y1 + 1e-9, 'not above the tier it leans on');
  }
});

test('band thickness follows the run and is capped', () => {
  const {scrolls} = scrollStepGable(g, {band: 0.45, maxBand: 0.5});
  assert.ok(scrolls.every(s => s.th <= 0.5 + 1e-12));
  assert.throws(() => scrollStepGable(g, {fill: 0}));
});
