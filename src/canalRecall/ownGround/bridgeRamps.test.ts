import assert from 'node:assert/strict';
import test from 'node:test';
import type { DeckProfile } from '../elevation/bridgeDeck.js';
import { GroundSurface, RAMP_GRADE } from './surface.js';


/** Flat ground at 0 and a 60 m bridge line along +x: a gentle climb to 0.9 m, of which only 27 to 33 m is the deck. */
const surfaceOf = () => new GroundSurface({ heightRd: () => 0, dataStepAt: () => 2 } as never, { cx: 0, cy: 0, r: 1, a: [0, 1, 0, 0, 0, 0], b: [0, 0, 1, 0, 0, 0] } as never, 1);
const bridge = (): DeckProfile => {
  const n = 121, s = Float64Array.from({ length: n }, (_, i) => i * 0.5), h = s.map(v => 0.9 * Math.sin(Math.PI * v / 60));
  return { id: 'T', name: 'test', family: 'masonry-arch', x: s.slice(), y: new Float64Array(n), s, h, halfWidth: new Float64Array(n).fill(4), water: [22, 38], deck: [27, 33], bbox: [0, -5, 60, 5] };
};
const steepest = (g: GroundSurface) => { let w = 0; for (let x = 0; x < 58; x += 0.25) w = Math.max(w, Math.abs(g.height(x + 2, 0) - g.height(x, 0)) / 2); return w; };

test('a bridge whose ramps the relief lacks climbs over them, not at its ends', () => {
  const before = surfaceOf(), after = surfaceOf();
  before.addDeck(bridge(), before.ground);
  const deck = after.addDeck(bridge(), after.ground, true);
  assert.ok(steepest(before) > 0.25, `${steepest(before)}`);
  assert.ok(steepest(after) < RAMP_GRADE * 1.3, `${steepest(after)}`);
  assert.deepEqual(deck.profile.core, [27, 33], 'the bridge kit keeps to the bridge itself');
  assert.ok(Math.abs(after.height(30, 0) - before.height(30, 0)) < 1e-9, 'the crown stays');
  for (let x = 0; x <= 60; x += 0.5) assert.ok(after.height(x, 0) - after.ground(x, 0) <= 0.9 * Math.sin(Math.PI * x / 60) + 1e-6, `never over the measured height at ${x}`);
  assert.equal(after.height(10, 0), after.ground(10, 0), 'the street before the ramp stays on the ground');
});

test('a deck that already meets the ground is placed as before', () => {
  const p = bridge(), low: DeckProfile = { ...p, h: p.h.map((h, i) => (p.s[i] > 27 && p.s[i] < 33 ? 0.4 * Math.sin(Math.PI * (p.s[i] - 27) / 6) : 0)) };
  const a = surfaceOf(), b = surfaceOf();
  const x = a.addDeck(low, a.ground), y = b.addDeck(low, b.ground, true);
  assert.deepEqual(y, x);
});
