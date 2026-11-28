import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOLD_FROM, HOLD_TO, INTRO_TO, HOLD_TAU_MS, holdProgress, stepProgress } from './loadProgress';

test('route steps end where the ride hold begins, the intro mark where it ends', () => {
  assert.equal(stepProgress(0), 0);
  assert.equal(stepProgress(0.92), HOLD_FROM);
  assert.equal(stepProgress(0.96), HOLD_TO);
  assert.equal(stepProgress(1), 1);
  assert.ok(stepProgress(0.45) < stepProgress(0.6) && stepProgress(0.6) < stepProgress(0.8));
});

test('the bar keeps moving through a hold and never passes its end', () => {
  assert.equal(holdProgress('ride', 0), HOLD_FROM);
  const a = holdProgress('ride', 1000), b = holdProgress('ride', 4000), c = holdProgress('ride', 10_000);
  assert.ok(HOLD_FROM < a && a < b && b < c && c < HOLD_TO);
  assert.ok(holdProgress('ride', HOLD_TAU_MS) - HOLD_FROM > 0.6 * (HOLD_TO - HOLD_FROM));
  assert.ok(holdProgress('intro', 1e9) <= INTRO_TO);
  assert.equal(holdProgress('ride', NaN), HOLD_FROM);
});
