import test from 'node:test';
import assert from 'node:assert/strict';
import { installFreeRide } from './freeRideRuntime.ts';

// A page global of the game (public/canal-drive/js/config.js).
(globalThis as { PIXELS_PER_METER?: number }).PIXELS_PER_METER = 3;

test('the street names of a Free Ride are looked up once a place, not every frame', () => {
  class Game {}
  installFreeRide(Game);
  const labels = Array.from({ length: 400 }, (_, i) => ({ text: `Straat ${i % 40}`, x: i * 50, y: 0, angle: 0 }));
  const game = new Game() as unknown as { track: unknown; _freeRideLabels: { index: { rebuilds: number } }; _freeRideLabelCandidates(): (l: typeof labels, cx: number, cy: number, reach: number) => readonly typeof labels[number][] };
  game.track = { labels };
  const first = game._freeRideLabelCandidates()(labels, 100, 10, 900);
  assert.ok(first.length > 0);
  for (let frame = 0; frame < 5; frame++) assert.equal(game._freeRideLabelCandidates()(labels, 100 + frame, 10, 900), first);
  assert.equal(game._freeRideLabels.index.rebuilds, 1);
});
