// Run: node --import tsx --test src/canalRecall/game/offView.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { hidesOffView } from './offView';

// Named regression (feedback 6297869b): a pin for a place behind the rider is not drawn in first person.
test('a point behind the eye is hidden; on-screen points and the off-switch draw', () => {
  assert.equal(hidesOffView({ x: 100, y: 200, offView: true }, ''), true);
  assert.equal(hidesOffView({ x: 100, y: 200 }, ''), false);
  assert.equal(hidesOffView({ x: 100, y: 200, offView: false }, ''), false);
  assert.equal(hidesOffView(null, ''), false);
  assert.equal(hidesOffView({ x: 100, y: 200, offView: true }, '?offViewPins=0'), false);
});
