import assert from 'node:assert/strict';
import test from 'node:test';
import { railLevels } from './railProfile.ts';
import { PLATFORM_OPEN_M, platformMeshes, type RailWay } from './railTracks.ts';

// A station on a viaduct: the land falls from +6 to 0 at x = 100 and the track runs on at +6 over a bridge.
const relief = (x: number) => (x < 100 ? 6 : 0), ring = [[20, 1.7], [180, 1.7], [180, 8], [20, 8]] as [number, number][];
const land: RailWay = { kind: 'rail', bridge: false, service: false, points: [[-50, 0], [100, 0]] }, span = (bridge: boolean): RailWay => ({ kind: 'rail', bridge, service: false, points: [[100, 0], [250, 0]] });
const build = (bridge: boolean) => {
  const ways = [land, span(bridge)], level = new Map([...railLevels([land, span(true)], [], relief).levels.values()].map((l, i) => [ways[i], l]));
  return platformMeshes([{ ring }], ways, level, relief, () => true);
};
/** The lowest platform vertex over x in [a, b]. */
const low = (m: ReturnType<typeof build>['mesh'], a: number, b: number) => { let z = Infinity; for (let i = 0; i < m.positions.length; i += 3) if (m.positions[i] >= a && m.positions[i] <= b) z = Math.min(z, m.positions[i + 2]); return z; };

test('a platform beside a track on a bridge is a slab: the street below stays clear; on land its walls reach the ground', () => {
  const { mesh, stats } = build(true);
  assert.equal(stats.open, 1);
  assert.ok(low(mesh, 115, 180) >= PLATFORM_OPEN_M, `lowest over the street ${low(mesh, 115, 180)}`);
  assert.ok(low(mesh, 20, 90) < 6, 'walls into the land');
});
test('with no bridge beside it the walls run down as before', () => {
  const { mesh, stats } = build(false);
  assert.equal(stats.open, undefined);
  assert.ok(low(mesh, 115, 180) < 0);
});
