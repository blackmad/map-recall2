import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BARE_TAIL_SCORE,
  FAMOUS_ENOUGH,
  FAMOUS_TIER_SCORE,
  HOME_MIN_TRIP_KM,
  ROUTE_POI_MAX_PAIR_KM,
  SURPRISE_MIN_PAIR_KM,
  TAIL_AREA_KM,
  TAIL_FLOOR,
  TAIL_MASTERED_MIN,
  TAIL_OPEN_KNOWN,
  TAIL_STAND_IN_STRETCH,
  destinationWeight,
  fameTierFactor,
  kmBetween,
  pickDestinationNear,
  pickSurpriseStart,
  pickWeighted,
  randomIndex,
  standInStretch,
  tailFloorFor,
  tailOpenness,
  type ChooseUnit,
  type RoutePoi,
} from './surprisePick.ts';

// Points are placed straight north of the origin so a distance of d km is
// lat: d / 111.32 (lngKm is 0, so the cos factor never enters). For d = 0.2
// and d = 6 the product (d / 111.32) * 111.32 is exactly d in floating point;
// for d = 2 the closest double below is 1.9999999999999998, so "exactly 2 km"
// is not representable and the limit is tested from both sides instead.
const origin = { lat: 0, lng: 0 };
const at = (km: number) => ({ lat: km / 111.32, lng: 0 });

// Notability scores worked out by hand from poiNotability.ts:
// 'Westerkerk' is A-list (boost 8) with nothing else -> score exactly 8.
const famous = (id: string, km: number): RoutePoi => ({ id, name: 'Westerkerk', ...at(km) });
// A bare place: no sitelinks, pageviews, heritage or tags -> score 0.
const bare = (id: string, km: number): RoutePoi => ({ id, name: 'Neighbourhood Chapel', ...at(km) });
// sitelinks 63 -> log2(64) = 6 -> score exactly 6 (middle of the tail).
const mid = (id: string, km: number): RoutePoi => ({ id, name: 'De Hallen-ish Hall', sitelinks: 63, ...at(km) });

/** A chooseUnit that hands out the given draws in order, then 0. */
function scripted(draws: number[]): { chooseUnit: ChooseUnit; calls: () => number } {
  let i = 0;
  return { chooseUnit: () => draws[Math.min(i++, draws.length - 1)] ?? 0, calls: () => i };
}

test('the pinned limits are what the comments say', () => {
  assert.equal(ROUTE_POI_MAX_PAIR_KM, 6);
  assert.equal(HOME_MIN_TRIP_KM, 0.2);
  assert.equal(SURPRISE_MIN_PAIR_KM, HOME_MIN_TRIP_KM);
  assert.equal(FAMOUS_TIER_SCORE, 8);
  assert.equal(TAIL_FLOOR, 0.02);
  assert.equal(FAMOUS_ENOUGH, 8);
  assert.equal(BARE_TAIL_SCORE, 4);
  assert.equal(TAIL_AREA_KM, 2);
  assert.equal(TAIL_MASTERED_MIN, 0.45);
  assert.equal(TAIL_OPEN_KNOWN, 40);
  assert.equal(TAIL_STAND_IN_STRETCH, 2);
});

test('kmBetween is the flat-earth kilometre distance', () => {
  assert.equal(kmBetween(origin, origin), 0);
  // 0.01 degrees of latitude = 0.01 * 111.32 = 1.1132 km
  assert.ok(Math.abs(kmBetween({ lat: 0.01, lng: 0 }, origin) - 1.1132) < 1e-12);
  // 0.01 degrees of longitude at the equator is the same
  assert.ok(Math.abs(kmBetween({ lat: 0, lng: 0.01 }, origin) - 1.1132) < 1e-12);
  // 1 km placed by latitude comes back as 1 km (within one ulp)
  assert.ok(Math.abs(kmBetween(at(1), origin) - 1) < 1e-12);
  // 0.01 degrees of longitude at 60 degrees north: 0.01 * 111.32 * cos(60°) = 0.5566 km
  assert.ok(Math.abs(kmBetween({ lat: 60, lng: 0.01 }, { lat: 60, lng: 0 }) - 0.5566) < 1e-9);
});

test('tailFloorFor: 0 famous -> 1, 7 famous -> 1 - 7/8 = 0.125, 8 or more -> TAIL_FLOOR', () => {
  assert.equal(tailFloorFor([]), 1);
  assert.equal(tailFloorFor([bare('a', 1), bare('b', 1)]), 1, 'no famous places: the floor is fully open');
  const seven = Array.from({ length: 7 }, (_, i) => famous(`f${i}`, 1));
  assert.equal(tailFloorFor(seven), 0.125);
  const eight = [...seven, famous('f7', 1)];
  assert.equal(tailFloorFor(eight), TAIL_FLOOR, '8 famous: 1 - 8/8 = 0 drops to the floor');
  assert.equal(tailFloorFor([...eight, famous('f8', 1)]), TAIL_FLOOR);
});

test('tailOpenness: no origin or no samples -> 0; mastery and distance gates', () => {
  const near = at(0);
  assert.equal(tailOpenness(null, [{ ...near, mastery: 1 }]), 0);
  assert.equal(tailOpenness(origin, []), 0);
  // mastery exactly TAIL_MASTERED_MIN counts, just under does not
  assert.equal(tailOpenness(origin, [{ ...near, mastery: TAIL_MASTERED_MIN }]), 1 / 40);
  assert.equal(tailOpenness(origin, [{ ...near, mastery: 0.4499 }]), 0);
  // distance just under TAIL_AREA_KM counts (2/111.32 lat = 1.9999999999999998 km),
  // just over does not
  assert.equal(tailOpenness(origin, [{ ...at(2), mastery: 1 }]), 1 / 40);
  assert.equal(tailOpenness(origin, [{ ...at(2.0001), mastery: 1 }]), 0);
  // 39 known -> 39/40, 40 -> 1, 41 capped at 1
  const many = (n: number) => Array.from({ length: n }, () => ({ ...near, mastery: 1 }));
  assert.equal(tailOpenness(origin, many(39)), 39 / 40);
  assert.equal(tailOpenness(origin, many(40)), 1);
  assert.equal(tailOpenness(origin, many(41)), 1);
});

test('fameTierFactor: the famous tier always weighs fully; only mastery opens the bare tail', () => {
  const poi = bare('x', 1);
  assert.equal(fameTierFactor(poi, 0, TAIL_FLOOR, FAMOUS_TIER_SCORE), 1, 'score 8 is famous');
  assert.equal(fameTierFactor(poi, 1, 1, FAMOUS_TIER_SCORE), 1, 'famous ignores floor and openness');
  assert.equal(fameTierFactor(poi, 0, 0.02, 7.9999), 0.02, 'middle of the tail gets the floor, not more');
  assert.equal(fameTierFactor(poi, 0, 0.5, BARE_TAIL_SCORE), 0.5, 'score 4 is not below BARE_TAIL_SCORE, so the floor applies');
  assert.equal(fameTierFactor(poi, 0, 0.5, 3.9999), TAIL_FLOOR, 'below BARE_TAIL_SCORE the floor never lifts it');
  assert.equal(fameTierFactor(poi, 0.5, 0.5, BARE_TAIL_SCORE), 0.5 + 0.5 * 0.5, 'openness opens the middle progressively');
  assert.equal(fameTierFactor(poi, 2, 0.5, BARE_TAIL_SCORE), 1, 'openness is clamped at 1');
  assert.equal(fameTierFactor(poi), TAIL_FLOOR, 'defaults: openness 0, floor TAIL_FLOOR, score 0 < BARE_TAIL_SCORE');
  // below BARE_TAIL_SCORE the floor does not lift the place, but the rider's own mastery does
  assert.equal(fameTierFactor(poi, 0.5, 0.5, 3.9999), 0.02 + 0.98 * 0.5, '0.51: mastery opens even a bare-tail place');
  assert.equal(fameTierFactor(poi, 1, 0.5, 3.9999), 1, 'full mastery opens it fully');
});

test('fameTierFactor clamps a negative openness at 0', () => {
  const poi = bare('x', 1);
  assert.equal(fameTierFactor(poi, -1, 0.5, BARE_TAIL_SCORE), 0.5, 'same as openness 0');
  assert.equal(fameTierFactor(poi, -1, 0.5, 3.9999), TAIL_FLOOR, 'same as openness 0 for the bare tail');
  assert.equal(fameTierFactor(poi, -1, 0.5, FAMOUS_TIER_SCORE), 1, 'the famous tier ignores openness anyway');
});

test('standInStretch: a famous place counts once, anything below twice', () => {
  assert.equal(standInStretch(famous('f', 1)), 1, 'score 8 is famous');
  assert.equal(standInStretch({ id: 's', name: 'Somewhere', sitelinks: 255, ...at(1) }), 1, 'log2(256) = 8 exactly');
  assert.equal(standInStretch({ id: 's', name: 'Somewhere', sitelinks: 254, ...at(1) }), TAIL_STAND_IN_STRETCH, 'log2(255) < 8');
  assert.equal(standInStretch(bare('b', 1)), TAIL_STAND_IN_STRETCH);
});

test('destinationWeight is notability weight times the fame factor', () => {
  // exp(0) * TAIL_FLOOR
  assert.equal(destinationWeight(bare('b', 1)), TAIL_FLOOR);
  // exp(8/3) * 1
  assert.equal(destinationWeight(famous('f', 1)), Math.exp(8 / 3));
  // exp(6/3) * 0.875 with a scarce famous tier (1 famous in the pool)
  assert.equal(destinationWeight(mid('m', 1), 0, 0.875), Math.exp(2) * 0.875);
});

test('pickWeighted hands the draw to the entry the unit lands in', () => {
  const entries = [{ item: 'a', weight: 1 }, { item: 'b', weight: 3 }]; // total 4
  assert.equal(pickWeighted(entries, () => 0), 'a');
  assert.equal(pickWeighted(entries, () => 0.25), 'a', 'tick = 1 lands exactly on the edge, tick <= 0');
  assert.equal(pickWeighted(entries, () => 0.250001), 'b', 'just over the edge');
  assert.equal(pickWeighted(entries, () => 0.999999), 'b');
  assert.equal(pickWeighted([{ item: 'z', weight: 0 }, { item: 'b', weight: 2 }], () => 0), 'b', 'zero-weight entries are skipped');
  assert.equal(pickWeighted([], () => 0), null);
  const zero = scripted([0]);
  assert.equal(pickWeighted([{ item: 'z', weight: 0 }], zero.chooseUnit), null, 'nothing positive -> null');
  assert.equal(zero.calls(), 0, 'no draw is consumed when nothing has weight');
  // a draw past the end falls through to the last positive entry
  assert.equal(pickWeighted(entries, () => 1.0000001), 'b');
});

test('a new rider is sent to the famous place, not the tail', () => {
  const pois = [famous('f', 1), bare('t', 1)];
  const from = { id: 'home', ...origin };
  // weights: famous exp(8/3) ~= 14.39, bare tail exp(0) * TAIL_FLOOR = 0.02
  assert.equal(pickDestinationNear(pois, from, () => 0)?.id, 'f');
  assert.equal(pickDestinationNear(pois, from, () => 0.9999999)?.id, 't', 'a high draw still reaches the tail');
});

test('one famous place does not become every ride: a scarce famous tier lifts the middle of the tail', () => {
  const from = { id: 'home', ...origin };
  const u = () => 0.8;
  // 8 famous + 1 middle: floor TAIL_FLOOR, the middle weighs exp(2)*0.02 ~= 0.148
  // against 8 * exp(8/3) ~= 115.1; a 0.8 draw lands inside the famous block.
  const rich = [...Array.from({ length: 8 }, (_, i) => famous(`f${i}`, 1)), mid('m', 1)];
  assert.match(pickDestinationNear(rich, from, u)?.id ?? '', /^f\d$/, 'the draw stays inside the famous block');
  // 1 famous + 1 middle: floor 1 - 1/8 = 0.875, the middle weighs exp(2)*0.875 ~= 6.47
  // against exp(8/3) ~= 14.39 (famous share 0.69); the same 0.8 draw lands on the middle.
  const scarce = [famous('f', 1), mid('m', 1)];
  assert.equal(pickDestinationNear(scarce, from, u)?.id, 'm');
});

test('a pick closer than 200 m is drawn again from the places far enough away', () => {
  const from = { id: 'home', ...origin };
  const pois = [famous('close', 0.1), bare('far', 1)];
  const { chooseUnit, calls } = scripted([0, 0]);
  const pick = pickDestinationNear(pois, from, chooseUnit);
  assert.equal(pick?.id, 'far', 'the 0.1 km famous place was drawn first, then re-drawn away');
  assert.equal(calls(), 2, 'a second draw happened');
});

test('a pick at exactly 200 m (or more) comes back after the same single draw', () => {
  const from = { id: 'home', ...origin };
  // 0.2 km by latitude is exactly SURPRISE_MIN_PAIR_KM, and >= keeps it
  for (const km of [0.2, 0.2001]) {
    const { chooseUnit, calls } = scripted([0]);
    const pick = pickDestinationNear([famous('edge', km)], from, chooseUnit);
    assert.equal(pick?.id, 'edge', `${km} km is far enough`);
    assert.equal(calls(), 1, 'no re-draw');
  }
  // just under: 0.1999 km triggers the re-draw, which lands on the far place
  const { chooseUnit, calls } = scripted([0, 0]);
  const pick = pickDestinationNear([famous('close', 0.1999), bare('far', 1)], from, chooseUnit);
  assert.equal(pick?.id, 'far');
  assert.equal(calls(), 2);
  // a re-draw set includes a place at exactly 200 m
  const edge = scripted([0, 0]);
  assert.equal(
    pickDestinationNear([famous('close', 0.1), bare('edge', 0.2), bare('far', 1)], from, edge.chooseUnit)?.id,
    'edge',
    'the 0.2 km place is in the re-draw set',
  );
  assert.equal(edge.calls(), 2);
  // with nothing far enough, the original pick stands and no extra draw is consumed
  const lone = scripted([0]);
  assert.equal(pickDestinationNear([famous('close', 0.1)], from, lone.chooseUnit)?.id, 'close');
  assert.equal(lone.calls(), 1);
});

test('candidates within 6 km pair first; the whole pool is the fallback', () => {
  const from = { id: 'home', ...origin };
  // exactly 6 km is in range (<=); ordered after the 10 km place so only the
  // range filter can pick it with a 0 draw
  assert.equal(pickDestinationNear([bare('ten', 10), famous('six', 6)], from, () => 0)?.id, 'six');
  assert.equal(pickDestinationNear([bare('ten', 10), famous('justUnder', 5.9999)], from, () => 0)?.id, 'justUnder');
  // just over 6 km is out of range: the pool falls back to everything, first wins
  assert.equal(pickDestinationNear([bare('ten', 10), famous('justOver', 6.0001)], from, () => 0)?.id, 'ten');
  // nothing in range at all still produces a trip
  assert.equal(pickDestinationNear([bare('ten', 10)], from, () => 0)?.id, 'ten');
});

test('the start itself and alsoExcludeId are never picked; an empty pool gives null', () => {
  const from = { id: 'home', ...origin };
  const self = { id: 'home', name: 'Home', ...origin };
  assert.equal(pickDestinationNear([self], from, () => 0), null);
  assert.equal(pickDestinationNear([], from, () => 0), null);
  const other = bare('other', 1);
  const excluded = famous('excluded', 1);
  assert.equal(pickDestinationNear([self, excluded, other], from, () => 0.999999, 'excluded')?.id, 'other');
});

test('pickSurpriseStart weighs the start like a destination: a new rider starts at the famous place', () => {
  const pois = [famous('f', 1), bare('t', 2)];
  assert.equal(pickSurpriseStart(pois, [], () => 0)?.id, 'f');
  assert.equal(pickSurpriseStart([], [], () => 0), null);
});

test('mastery round the start opens the tail of a destination pick; names round the destination do not', () => {
  const from = { id: 'home', ...origin };
  // 1 famous in the pool -> floor 0.875; famous weight exp(8/3) ~= 14.39,
  // bare tail exp(0) * TAIL_FLOOR = 0.02 for a new rider, exp(0) * 1 = 1 with 40 names mastered.
  // u = 0.95: new rider tick 0.95 * 14.41 = 13.69 <= 14.39 -> famous;
  // mastered tick 0.95 * 15.39 = 14.62 > 14.39, then -1 -> tail.
  const pois = [famous('f', 1), bare('t', 1)];
  const mastered = Array.from({ length: 40 }, () => ({ ...origin, mastery: 1 }));
  assert.equal(pickDestinationNear(pois, from, () => 0.95, null, [])?.id, 'f', 'same places, same draw, no samples');
  assert.equal(pickDestinationNear(pois, from, () => 0.95, null, mastered)?.id, 't', 'same places, same draw, 40 names mastered round the start');
  // 40 mastered names 3 km away (round the destination, beyond TAIL_AREA_KM of the start) open nothing
  const roundDest = [famous('f', 1), bare('t', 3)];
  const atDest = Array.from({ length: 40 }, () => ({ ...at(3), mastery: 1 }));
  assert.equal(pickDestinationNear(roundDest, from, () => 0.95, null, atDest)?.id, 'f');
});

test('pickSurpriseStart weighs each possible start by the names round it', () => {
  // no famous places -> floor 1; t1 has 40 mastered names round it (openness 1,
  // weight 1.0), t2 is 4 km from them (openness 0, weight TAIL_FLOOR = 0.02).
  // u = 0.75: tick 0.75 * 1.02 = 0.765 <= 1.0 -> t1; with openness 0 for both,
  // equal 0.02 weights would give tick 0.03 > 0.02 -> t2.
  const roundT1 = Array.from({ length: 40 }, () => ({ ...at(1), mastery: 1 }));
  assert.equal(pickSurpriseStart([bare('t1', 1), bare('t2', 5)], roundT1, () => 0.75)?.id, 't1');
});

test('pickSurpriseStart floors by the whole pool: no famous place means the middle tail weighs fully', () => {
  // floor = tailFloorFor([mid, bare]) = 1 (0 famous); mid weight exp(2) * 1 ~= 7.39,
  // bare 0.02; u = 0.95 -> tick 7.04 <= 7.39 -> mid.
  // Forcing TAIL_FLOOR: mid exp(2) * 0.02 ~= 0.148, tick 0.95 * 0.168 = 0.159 > 0.148 -> bare.
  assert.equal(pickSurpriseStart([mid('m', 1), bare('b', 2)], [], () => 0.95)?.id, 'm');
});

test('pickDestinationNear floors the in-range pool, not every candidate', () => {
  const from = { id: 'home', ...origin };
  // 8 famous places at 10 km are candidates but outside the 6 km pair range, so the
  // in-range pool [m, b] has no famous place and floor 1: m exp(2) ~= 7.39 vs b 0.02,
  // u = 0.95 -> m. Flooring all candidates instead (8 famous -> TAIL_FLOOR) gives
  // m ~= 0.148 and u = 0.95 -> b.
  const pois = [...Array.from({ length: 8 }, (_, i) => famous(`f${i}`, 10)), mid('m', 1), bare('b', 1)];
  assert.equal(pickDestinationNear(pois, from, () => 0.95)?.id, 'm');
});

test('the re-draw after a too-close pick uses each place’s own weight', () => {
  const from = { id: 'home', ...origin };
  // first draw 0 -> close (0.1 km < 0.2, weight exp(8/3) ~= 14.39); the re-draw runs over
  // [nearFar 0.3 km famous weight 14.39, farBare 1 km weight 0.02]:
  // u = 0.75 -> tick 0.75 * 14.41 = 10.81 <= 14.39 -> nearFar; equal weights would give farBare.
  const pois = [famous('close', 0.1), famous('nearFar', 0.3), bare('farBare', 1)];
  const { chooseUnit, calls } = scripted([0, 0.75]);
  assert.equal(pickDestinationNear(pois, from, chooseUnit)?.id, 'nearFar');
  assert.equal(calls(), 2);
});

test('randomIndex maps the unit interval onto 0..count-1', () => {
  const realRandom = Math.random;
  Math.random = () => 0.2;
  try {
    assert.equal(randomIndex(4), 0, 'floor(0.2 * 4) = 0');
    Math.random = () => 0.9;
    assert.equal(randomIndex(4), 3, 'floor(0.9 * 4) = 3');
  } finally {
    Math.random = realRandom;
  }
});
