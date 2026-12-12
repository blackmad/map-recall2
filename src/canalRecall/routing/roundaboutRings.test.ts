import assert from 'node:assert/strict';
import test from 'node:test';
import { isClosedRing, looksLikeRoundabout, ringShape, roundaboutRingKeys, roundaboutRingsEnabled, type RingStreet } from './roundaboutRings.ts';

const LAT = 52.359338, LON = 4.840589;
const ky = 111_320, kx = ky * Math.cos(LAT * Math.PI / 180);
const at = (east: number, north: number): [number, number] => [LAT + north / ky, LON + east / kx];
const circle = (radius: number, n = 20): Array<[number, number]> => {
  const ring = Array.from({ length: n }, (_, i) => at(radius * Math.cos(2 * Math.PI * i / n), radius * Math.sin(2 * Math.PI * i / n)));
  return [...ring, ring[0]];
};
// The Derkinderenstraat roundabout (feedback 607c81d9), simplified: a ring of radius 11 m and four arms ending on it.
const ring = circle(11);
const arm = (vertex: number, dx: number, dy: number): RingStreet => ({ highway: 'tertiary', path: [ring[vertex], at(dx, dy)] });
const roundabout = (ringStreet: Partial<RingStreet> = {}, arms = 4): RingStreet[] => [
  { highway: 'tertiary', path: ring, ...ringStreet },
  ...[arm(0, 80, 0), arm(5, 0, 80), arm(10, -80, 0), arm(15, 0, -80)].slice(0, arms),
];

test('a closed ring is more than three points, first equal to last', () => {
  assert.equal(isClosedRing(ring), true);
  assert.equal(isClosedRing([at(0, 0), at(1, 0), at(0, 0)]), false);
  assert.equal(isClosedRing(ring.slice(0, -1)), false);
});

test('ring shape: radius and roundness', () => {
  const { radius, roundness } = ringShape(ring);
  assert.ok(Math.abs(radius - 11) < 0.1, `radius ${radius}`);
  assert.ok(roundness < 0.01);
  const box = [at(0, 0), at(60, 0), at(60, 5), at(0, 5), at(0, 0)];
  assert.equal(looksLikeRoundabout({ highway: 'residential' }, box), false, 'a long thin ring is not round');
});

test('a joined road ring is kept; the drop rules stay for everything else', () => {
  assert.deepEqual([...roundaboutRingKeys(roundabout())], ['0:0']);
  assert.equal(roundaboutRingKeys(roundabout({}, 1)).size, 0, 'one arm is not a roundabout');
  assert.equal(roundaboutRingKeys(roundabout({ bridge: true })).size, 0, 'a bridge deck outline stays dropped');
  assert.equal(roundaboutRingKeys(roundabout({ highway: 'pedestrian' })).size, 0, 'a square mapped as an area stays dropped');
  assert.equal(roundaboutRingKeys(roundabout({ path: circle(60) })).size, 0, 'a ring past MAX_RADIUS_M stays dropped');
  assert.equal(roundaboutRingKeys(roundabout(), index => index === 0).size, 0, 'a skipped (motor-only) ring is not kept');
  assert.equal(roundaboutRingKeys(roundabout(), index => index >= 2).size, 0, 'skipped arms do not count as joins');
});

test('?roundabouts=0 turns the rule off', () => {
  assert.equal(roundaboutRingsEnabled(''), true);
  assert.equal(roundaboutRingsEnabled('?roundabouts=1'), true);
  assert.equal(roundaboutRingsEnabled('?roundabouts=0'), false);
  assert.equal(roundaboutRingsEnabled('?engine=own&roundabouts=off'), false);
});
