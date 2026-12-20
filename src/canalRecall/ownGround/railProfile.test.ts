// The tracks' levels (railProfile.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toLocal } from './gameFrame.js';
import { decodeRail, RAIL_BRIDGE, RAIL_KIND } from './railTracks.js';
import { levelAt, railLevels, underRailLid } from './railProfile.js';

test('a bridge track under a plaza keeps its decks\' level and is not lifted to the plaza (the Radarweg at Sloterdijk)', () => {
  const mid = toLocal(4.83622, 52.38784), dir = [0.8, -0.6], at = (s: number): [number, number] => [mid[0] + dir[0] * s, mid[1] + dir[1] * s];
  const plaza = (x: number, y: number) => (Math.abs((x - mid[0]) * dir[0] + (y - mid[1]) * dir[1]) < 40 ? 5 : 0.2);
  const bridge = { kind: 'rail' as const, bridge: true, service: false, points: [at(-150), at(150)] }, west = { kind: 'rail' as const, bridge: false, service: false, points: [at(-300), at(-150)] }, east = { kind: 'rail' as const, bridge: false, service: false, points: [at(150), at(300)] };
  const l = railLevels([bridge], [west, bridge, east], plaza).levels.get(bridge)!;
  assert.ok(underRailLid(...mid) && !underRailLid(...at(-150)));
  assert.ok(levelAt(l, 150) < 1, `the track stands at ${levelAt(l, 150)} under the plaza`);
});

test('the harbour sidings over the Contactweg are level crossings, not bridges; a bridge elsewhere stays one', () => {
  const way = (lng: number, lat: number) => { const [x, y] = toLocal(lng, lat); return [RAIL_KIND.rail | RAIL_BRIDGE, 2, Math.round(x * 10), Math.round(y * 10), Math.round(x * 10) + 100, Math.round(y * 10)]; };
  const [siding, other] = decodeRail({ w: [...way(4.85547, 52.39771), ...way(4.93157, 52.36115)] } as never);
  assert.deepEqual([siding.bridge, other.bridge], [false, true]);
});
