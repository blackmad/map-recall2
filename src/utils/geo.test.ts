import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateClosestPointOnFeature,
  calculateHaversineDistanceMeters,
  calculatePinpointScore,
  calculateShortestDistanceToFeature,
  formatDistance,
} from './geo';

// Expected distances are worked out by hand with R = 6371000 m and cross-checked
// against the spherical law of cosines, not copied from the function under test.

test('calculateHaversineDistanceMeters: identical points are 0', () => {
  assert.equal(calculateHaversineDistanceMeters([52.37, 4.89], [52.37, 4.89]), 0);
});

test('calculateHaversineDistanceMeters: one degree of latitude is pi/180 * R', () => {
  // pi/180 * 6371000 = 111194.9 m -> 111195, independent of longitude.
  assert.equal(calculateHaversineDistanceMeters([52.0, 4.0], [53.0, 4.0]), 111195);
  // Symmetric in the two points.
  assert.equal(calculateHaversineDistanceMeters([53.0, 4.0], [52.0, 4.0]), 111195);
});

test('calculateHaversineDistanceMeters: one degree of longitude shrinks by cos(lat)', () => {
  // On the equator a longitude degree is also 111195 m.
  assert.equal(calculateHaversineDistanceMeters([0, 0], [0, 1]), 111195);
  // At lat 52 the cos(52 deg) factor scales it to ~68458 m.
  assert.equal(calculateHaversineDistanceMeters([52.0, 4.0], [52.0, 5.0]), 68458);
  // 0.001 deg of latitude: 0.001 * 111194.9 = 111.19 -> 111 m.
  assert.equal(calculateHaversineDistanceMeters([0, 0.5], [0.001, 0.5]), 111);
});

test('calculateShortestDistanceToFeature: no usable path means distance to the center', () => {
  assert.equal(calculateShortestDistanceToFeature([0.001, 0.5], [0, 0.5]), 111);
  // A one-point path has no segment (needs length >= 2), so also the center.
  assert.equal(calculateShortestDistanceToFeature([0.001, 0.5], [0, 0.5], [[0, 9]]), 111);
  assert.equal(calculateShortestDistanceToFeature([0.001, 0.5], [0, 0.5], []), 111);
});

test('calculateShortestDistanceToFeature: distance to the nearest segment', () => {
  // Segment along the equator v=[0,0] w=[0,1]; p=[0.001,0.5] projects to t=0.5,
  // i.e. [0,0.5], which is 0.001 deg of latitude away = 111 m. Center far away.
  assert.equal(calculateShortestDistanceToFeature([0.001, 0.5], [1, 1], [[0, 0], [0, 1]]), 111);
  // Reversed endpoints give the same segment.
  assert.equal(calculateShortestDistanceToFeature([0.001, 0.5], [1, 1], [[0, 1], [0, 0]]), 111);
  // Touching the segment is 0.
  assert.equal(calculateShortestDistanceToFeature([0, 0.5], [1, 1], [[0, 0], [0, 1]]), 0);
});

test('calculateShortestDistanceToFeature: slanted segment near Amsterdam uses the cos(lat) lng factor', () => {
  // Segment [52.37,4.90]->[52.38,4.91], p=[52.376,4.90]. Flat projection with
  // lngFactor = 111320*cos(52.3767 deg) = 67973: t = (667.92*1113.2) / (679.73^2 + 1113.2^2)
  // = 0.4371, projection [52.374371, 4.904371], 348 m from p. Without the cos factor
  // t would be 0.3 (projection [52.373, 4.903]) and the distance 391 m.
  assert.equal(calculateShortestDistanceToFeature([52.376, 4.90], [9, 9], [[52.37, 4.90], [52.38, 4.91]]), 348);
});

test('calculateShortestDistanceToFeature: a point before the segment start clamps to v', () => {
  // Due-north segment, p 0.01 deg south of v: t clamps to 0, distance is p->v =
  // 0.01 deg of latitude = 1111.95 -> 1112 m. Without the lower clamp t = -1, dist 0.
  assert.equal(calculateShortestDistanceToFeature([52.36, 4.90], [9, 9], [[52.37, 4.90], [52.38, 4.90]]), 1112);
});

test('calculateShortestDistanceToFeature: the closest of several segments and paths wins', () => {
  // Second segment of the path is 111 m away (projection [0.5, 1]); the first is ~55.6 km.
  assert.equal(calculateShortestDistanceToFeature([0.5, 1.001], [9, 9], [[0, 0], [0, 1], [1, 1]]), 111);
  // Second path holds the equator segment (111 m); the first path is ~5791 km away.
  assert.equal(
    calculateShortestDistanceToFeature([0.001, 0.5], [1, 1], undefined, [[[52, 4], [52, 4.001]], [[0, 0], [0, 1]]]),
    111,
  );
});

test('calculateShortestDistanceToFeature: clamping and degenerate segments', () => {
  // p beyond the end: t clamps to 1, projection is w=[0,1]; the remaining gap is
  // 1 deg of longitude on the equator = 111195 m.
  assert.equal(calculateShortestDistanceToFeature([0.001, 2], [5, 5], [[0, 0], [0, 1]]), 111195);
  // Degenerate segment v == w: distance is straight to v, 0.001 deg lng = 111 m.
  assert.equal(calculateShortestDistanceToFeature([0, 0.001], [5, 5], [[0, 0], [0, 0]]), 111);
});

test('calculateShortestDistanceToFeature: paths win over path; the closer center can win', () => {
  // path is far away, paths holds the equator segment: 111 m from it.
  assert.equal(
    calculateShortestDistanceToFeature([0.001, 0.5], [1, 1], [[5, 5], [5, 6]], [[[0, 0], [0, 1]]]),
    111,
  );
  // Center 0.0005 deg of latitude from the user (56 m) beats the 111 m segment.
  assert.equal(calculateShortestDistanceToFeature([0.001, 0.5], [0.0005, 0.5], [[0, 0], [0, 1]]), 56);
});

test('calculateClosestPointOnFeature: an equally distant candidate does not replace the earlier best', () => {
  // The center [0.001, 0] is 111 m from [0,0]; the segment's closest point
  // [0, 0.001] is also exactly 111 m (0.001 deg of lng on the equator), and the
  // strict < keeps the center.
  assert.deepEqual(calculateClosestPointOnFeature([0, 0], [0.001, 0], [[0, 0.001], [1, 0.001]]), [0.001, 0]);
});

test('calculateShortestDistanceToFeature: an empty paths array falls back to path, and null entries are filtered', () => {
  // paths=[] is not "has paths" (length > 0 is false), so the path segment at
  // 111 m is used, not the far-away center.
  assert.equal(calculateShortestDistanceToFeature([0.001, 0.5], [9, 9], [[0, 0], [0, 1]], []), 111);
  // The filter drops unusable entries; the one real segment still gives 111 m.
  const paths: [number, number][][] = [null as unknown as [number, number][], [[0, 0], [0, 1]]];
  assert.equal(calculateShortestDistanceToFeature([0.001, 0.5], [9, 9], undefined, paths), 111);
});

test('calculateClosestPointOnFeature: without lines it is the center', () => {
  assert.deepEqual(calculateClosestPointOnFeature([0.001, 0.5], [1, 1]), [1, 1]);
  // A one-point path has no segment to walk.
  assert.deepEqual(calculateClosestPointOnFeature([0.001, 0.5], [1, 1], [[0, 0]]), [1, 1]);
});

test('calculateClosestPointOnFeature: projection onto the nearest segment', () => {
  // p=[0.001,0.5] projects to [0,0.5] on the equator segment.
  assert.deepEqual(calculateClosestPointOnFeature([0.001, 0.5], [1, 1], [[0, 0], [0, 1]]), [0, 0.5]);
  // Touching the segment returns the touch point itself.
  assert.deepEqual(calculateClosestPointOnFeature([0, 0.5], [1, 1], [[0, 0], [0, 1]]), [0, 0.5]);
  // Beyond the end the projection clamps to w.
  assert.deepEqual(calculateClosestPointOnFeature([0.001, 2], [5, 5], [[0, 0], [0, 1]]), [0, 1]);
  // Degenerate segment v == w returns v.
  assert.deepEqual(calculateClosestPointOnFeature([0, 0.001], [5, 5], [[0, 0], [0, 0]]), [0, 0]);
});

test('calculateClosestPointOnFeature: slanted segment near Amsterdam uses the cos(lat) lng factor', () => {
  // Same geometry as the distance test: t = 0.4371, projection [52.374371, 4.904371].
  // Without the cos factor the projection would be [52.373, 4.903].
  const closest = calculateClosestPointOnFeature([52.376, 4.90], [9, 9], [[52.37, 4.90], [52.38, 4.91]]);
  assert.ok(Math.abs(closest[0] - 52.374371) < 1e-5, `lat ${closest[0]}`);
  assert.ok(Math.abs(closest[1] - 4.904371) < 1e-5, `lng ${closest[1]}`);
});

test('calculateClosestPointOnFeature: clamps to segment ends and walks every segment and path', () => {
  // Before the start of a due-north segment t clamps to 0, so the answer is v.
  assert.deepEqual(calculateClosestPointOnFeature([52.36, 4.90], [9, 9], [[52.37, 4.90], [52.38, 4.90]]), [52.37, 4.90]);
  // Second segment of the path is closest: projection [0.5, 1].
  assert.deepEqual(calculateClosestPointOnFeature([0.5, 1.001], [9, 9], [[0, 0], [0, 1], [1, 1]]), [0.5, 1]);
  // Second path is closest: projection [0, 0.5] on the equator segment.
  assert.deepEqual(
    calculateClosestPointOnFeature([0.001, 0.5], [1, 1], undefined, [[[52, 4], [52, 4.001]], [[0, 0], [0, 1]]]),
    [0, 0.5],
  );
});

test('calculateClosestPointOnFeature: a closer center beats the path; paths beat path', () => {
  // Center 56 m away beats the segment's 111 m.
  assert.deepEqual(calculateClosestPointOnFeature([0.001, 0.5], [0.0005, 0.5], [[0, 0], [0, 1]]), [0.0005, 0.5]);
  // paths holds the near segment, path the far one.
  assert.deepEqual(
    calculateClosestPointOnFeature([0.001, 0.5], [1, 1], [[5, 5], [5, 6]], [[[0, 0], [0, 1]]]),
    [0, 0.5],
  );
});

// The source comment and code disagree on the decay constant (the inline comment says
// 5000 * e^(-dist / 1400), the code divides by 1500, and the comment's table fits
// neither), so these tests deliberately do NOT pin the constant. They pin what is
// unambiguous: 5000 flat up to 30 m, the tier limits and labels, and that the score
// never rises with distance and stays within 0..5000.

test('calculatePinpointScore: within 30 m is a flat 5000 / 100% bullseye', () => {
  assert.deepEqual(calculatePinpointScore(0), {
    score: 5000,
    accuracyPercentage: 100,
    tier: 'bullseye',
    tierLabel: 'Within 60 m',
    tierColor: 'text-emerald-600 dark:text-emerald-400',
  });
  const at30 = calculatePinpointScore(30); // boundary is <=
  assert.equal(at30.score, 5000);
  assert.equal(at30.accuracyPercentage, 100);
  assert.equal(at30.tier, 'bullseye');
  assert.ok(calculatePinpointScore(31).score < 5000, 'past 30 m the flat bonus ends');
});

test('calculatePinpointScore: score never rises with distance and stays within 0..5000', () => {
  const distances = [0, 30, 31, 60, 100, 250, 600, 1400, 3000, 6000, 20000];
  let previous = Infinity;
  for (const d of distances) {
    const r = calculatePinpointScore(d);
    assert.ok(r.score >= 0 && r.score <= 5000, `score ${r.score} within 0..5000 at ${d} m`);
    assert.ok(r.score <= previous, `score does not rise at ${d} m`);
    previous = r.score;
    // accuracyPercentage is the score as a clamped percentage of 5000.
    assert.equal(r.accuracyPercentage, Math.max(0, Math.min(100, Math.round((r.score / 5000) * 100))));
  }
});

test('calculatePinpointScore: tier boundaries at 60/250/600/1400/3000, with labels and colors', () => {
  assert.equal(calculatePinpointScore(60).tier, 'bullseye'); // <= 60
  const excellent = calculatePinpointScore(100);
  assert.equal(excellent.tier, 'excellent');
  assert.equal(excellent.tierLabel, 'Within a block');
  assert.equal(excellent.tierColor, 'text-teal-600 dark:text-teal-400');
  assert.equal(calculatePinpointScore(250).tier, 'excellent'); // <= 250
  assert.equal(calculatePinpointScore(251).tier, 'great');
  const great = calculatePinpointScore(251);
  assert.equal(great.tierLabel, 'A few streets off');
  assert.equal(great.tierColor, 'text-blue-600 dark:text-blue-400');
  assert.equal(calculatePinpointScore(600).tier, 'great'); // <= 600
  assert.equal(calculatePinpointScore(601).tier, 'good');
  const good = calculatePinpointScore(601);
  assert.equal(good.tierLabel, 'Right neighbourhood');
  assert.equal(good.tierColor, 'text-amber-600 dark:text-amber-400');
  assert.equal(calculatePinpointScore(1400).tier, 'good'); // <= 1400
  assert.equal(calculatePinpointScore(1401).tier, 'fair');
  const fair = calculatePinpointScore(1401);
  assert.equal(fair.tierLabel, 'Nearby');
  assert.equal(fair.tierColor, 'text-orange-600 dark:text-orange-400');
  assert.equal(calculatePinpointScore(3000).tier, 'fair'); // <= 3000
  const miss = calculatePinpointScore(3001);
  assert.equal(miss.tier, 'miss');
  assert.equal(miss.tierLabel, 'Wrong part of town');
  assert.equal(miss.tierColor, 'text-rose-600 dark:text-rose-400');
});

test('calculatePinpointScore: just past 30 m the score is still large, and at 20 km it is 0', () => {
  // Whichever way the disputed decay constant is read, 31 m and 100 m land well
  // above 4000 pts; only a broken decay (or a forced zero) drops below.
  assert.ok(calculatePinpointScore(31).score > 4000, `score at 31 m: ${calculatePinpointScore(31).score}`);
  assert.ok(calculatePinpointScore(100).score > 4000, `score at 100 m: ${calculatePinpointScore(100).score}`);
  // At 20000 m the exponential has decayed to 0 pts / 0%, still the miss tier.
  const far = calculatePinpointScore(20000);
  assert.equal(far.score, 0);
  assert.equal(far.accuracyPercentage, 0);
  assert.equal(far.tier, 'miss');
});

test('calculatePinpointScore: 61-70 m is past the bullseye, inside excellent', () => {
  assert.equal(calculatePinpointScore(61).tier, 'excellent');
  assert.equal(calculatePinpointScore(70).tier, 'excellent');
});

test('formatDistance: metric is the default', () => {
  assert.equal(formatDistance(0), '0 m');
  assert.equal(formatDistance(999), '999 m');
  assert.equal(formatDistance(999, 'metric'), '999 m');
  // 1000 m -> km with 2 decimals below 10 km.
  assert.equal(formatDistance(1000), '1.00 km');
  assert.equal(formatDistance(9999), '10.00 km'); // 9.999 km < 10 -> toFixed(2)
  assert.equal(formatDistance(10000), '10.0 km'); // 10 km and up -> toFixed(1)
});

test('formatDistance: imperial switches at 1000 ft / 10 mi', () => {
  assert.equal(formatDistance(0, 'imperial'), '0 ft');
  assert.equal(formatDistance(100, 'imperial'), '328 ft'); // 100 * 3.28084 = 328.08
  assert.equal(formatDistance(304, 'imperial'), '997 ft'); // 304 * 3.28084 = 997.38, < 1000 ft
  assert.equal(formatDistance(305, 'imperial'), '0.19 mi'); // 1000.7 ft = 0.1894 mi
  assert.equal(formatDistance(1609.344, 'imperial'), '1.00 mi'); // exactly 5280 ft = 1 mi
  assert.equal(formatDistance(16093.44, 'imperial'), '10.0 mi'); // 10 mi and up -> toFixed(1)
  // 16093.439485009936 m is exactly 52800 ft = 10 mi in float arithmetic, so the
  // miles < 10 test is false and one decimal is used.
  assert.equal(formatDistance(16093.439485009936, 'imperial'), '10.0 mi');
});

test('formatDistance: rounding is to nearest, not down', () => {
  assert.equal(formatDistance(999.5), '1000 m'); // 999.5 m < 1000 m rounds up to '1000 m'
  assert.equal(formatDistance(100.2, 'imperial'), '329 ft'); // 100.2 * 3.28084 = 328.74 ft -> 329
});
