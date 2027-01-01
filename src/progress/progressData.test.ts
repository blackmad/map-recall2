// node --import tsx --test src/progress/progressData.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isStampCollection, pickStampCollection, plural, progressView, rideWhen,
  type StampCollection,
} from './progressData.ts';
import type { ReviewEvent, ReviewState } from '../spacedRepetition.ts';
import type { RideRecord } from '../canalRecall/routeHistory.ts';
import type { FeatureType } from '../types.ts';

/** Local-time timestamps around Monday 15 June 2026; dayOffset 0 is that day. */
const at = (dayOffset: number, hour = 12, minute = 0): number => new Date(2026, 5, 15 + dayOffset, hour, minute).getTime();
const NOW = at(0, 12);

const state = (name: string, type: FeatureType, over: Partial<ReviewState> = {}): ReviewState => ({
  featureKey: `k-${name}`,
  mode: 'guess_name',
  dueAt: at(2),
  intervalDays: 3,
  ease: 2.5,
  repetitions: 3,
  lapses: 0,
  lastReviewedAt: at(-1, 10),
  lastEventId: `e-${name}`,
  schedulerVersion: 1,
  featureSnapshot: { name, type, cityId: 'amsterdam', center: [52.37, 4.88] },
  ...over,
});

const ride = (id: string, endedAt: number, streetsLearned: string[] = []): RideRecord => ({
  id, schemaVersion: 1, startedAt: endedAt - 3_600_000, endedAt, mode: 'bike', cityId: 'amsterdam',
  start: { name: 'Start', lngLat: [4.9, 52.37] },
  finish: { name: 'Finish', landmarkId: null, lngLat: [4.89, 52.37] },
  namedCount: 1, askedCount: 2, points: 10, streetsLearned, raceHash: '',
});

const event = (reviewedAt: number): ReviewEvent => ({
  id: 'e1', featureKey: 'k-Prinsengracht', mode: 'guess_name', rating: 'good',
  reviewedAt, nextDueAt: at(2), result: { pointsEarned: 5, timeSpentMs: 3000, skipped: false },
});

test('empty progress when there are no rides and no review states', () => {
  assert.deepEqual(progressView([], [], [], NOW), {
    rides: 0, namesLearned: 0, streak: 0, canals: [], streets: [], learning: 0, due: 0, empty: true,
  });
  assert.equal(progressView([ride('r1', at(0, 11))], [], [], NOW).empty, false, 'a ride alone ends the empty state');
  assert.equal(progressView([], [state('Prinsengracht', 'canal')], [], NOW).empty, false, 'a state alone ends the empty state');
  assert.equal(progressView([], [], [event(at(0, 9))], NOW).empty, true, 'events alone do not end the empty state');
});

test('the view counts rides, learned names, streak, and sorts mastered places by name', () => {
  const states = [
    state('Prinsengracht', 'canal'), // repetitions 3, not due: mastery 1 -> mastered canal
    state('Herengracht', 'street', { dueAt: at(-1, 8), lastReviewedAt: at(-1, 9) }), // due: not mastered
    state('Keizersgracht', 'street', { repetitions: 1 }), // mastery 1/3 -> learning
    state('Damrak', 'bridge'), // bridge is a street type, mastered
    state('Zeedijk', 'street'), // mastered
    state('Rokin', 'street', { mode: 'pinpoint', repetitions: 2, lastReviewedAt: at(0, 8) }), // not a place item, still a learned name
    state(' Prinsengracht ', 'canal', { mode: 'pinpoint', repetitions: 1, lastReviewedAt: at(0, 7) }), // same learned name as Prinsengracht
    state('Bloemgracht', 'canal', { repetitions: 0, lapses: 0, lastEventId: '', exposures: 3, lastExposedAt: at(0, 6), lastReviewedAt: at(0, 6) }), // exposure only: no item, no name
  ];
  const view = progressView(
    [ride('r1', at(0, 11), ['Prinsengracht', 'Herengracht']), ride('r2', at(-1, 18))],
    states,
    [event(at(0, 9))],
    NOW,
  );
  assert.equal(view.rides, 2);
  // namesLearned: prinsengracht (deduped), herengracht, keizersgracht, damrak, zeedijk, rokin = 6
  assert.equal(view.namesLearned, 6);
  // activity today (ride, event, states) and yesterday (ride, states) -> 2 days
  assert.equal(view.streak, 2);
  assert.deepEqual(view.canals.map(c => [c.name, c.type, c.status]), [['Prinsengracht', 'canal', 'mastered']]);
  assert.deepEqual(view.streets.map(s => s.name), ['Damrak', 'Zeedijk'], 'mastered streets sorted by Dutch name');
  // 5 place items (Prinsengracht, Herengracht, Keizersgracht, Damrak, Zeedijk), 3 mastered
  assert.equal(view.learning, 5 - 3);
  assert.equal(view.due, 1, 'Herengracht is due');
  assert.equal(view.empty, false);
});

test('a place due exactly now counts as due, one millisecond later does not', () => {
  const states = [
    state('Herengracht', 'street', { dueAt: NOW }), // dueAt <= now -> due
    state('Keizersgracht', 'street', { dueAt: NOW + 1 }), // just over -> mastery 1 -> mastered
  ];
  const view = progressView([], states, [], NOW);
  assert.equal(view.due, 1);
  assert.deepEqual(view.streets.map(s => s.name), ['Keizersgracht']);
  assert.equal(view.learning, 2 - 1, 'the due place is learning, not mastered');
});

test('namesLearned needs at least one repetition and a name', () => {
  const unnamed = state('', 'street', { repetitions: 5, featureSnapshot: { name: '', type: 'street', cityId: 'amsterdam', center: [52.37, 4.88] } });
  const view = progressView([], [state('Named', 'street', { repetitions: 1 }), unnamed], [], NOW);
  assert.equal(view.namesLearned, 1, 'repetitions 1 counts, an empty name does not');
  assert.equal(view.learning, 1, 'the unnamed state is not a place item either');
});

test('the streak counts days that only an answer or only a review state covers', () => {
  assert.equal(progressView([], [], [event(at(-1, 9))], NOW).streak, 1, 'a day with only a review event');
  const onlyState = state('Herengracht', 'street', { lastReviewedAt: at(-1, 9) });
  assert.equal(progressView([], [onlyState], [], NOW).streak, 1, 'a day with only a review state');
  assert.equal(progressView([], [onlyState], [event(at(0, 9))], NOW).streak, 2, 'event today plus state yesterday');
});

test('a learned name is per city and case-insensitive', () => {
  const amsterdam = state('Keizersgracht', 'street', { repetitions: 1 });
  const Haarlem = state('Keizersgracht', 'street', { repetitions: 1, featureSnapshot: { name: 'Keizersgracht', type: 'street', cityId: 'haarlem', center: [52.38, 4.63] } });
  const upper = state('KEIZERSGRACHT', 'street', { repetitions: 1 });
  const view = progressView([], [amsterdam, Haarlem, upper], [], NOW);
  // amsterdam|keizersgracht and Haarlem|keizersgracht = 2; the upper-case one is the amsterdam key again
  assert.equal(view.namesLearned, 2);
});

test('only water and street places count as learning or due', () => {
  const states = [
    state('Vondelpark', 'park'), // mastered, but a park is not a place
    state('Sarphatipark', 'park', { repetitions: 1 }), // learning park
    state('Westerpark', 'park', { dueAt: at(-1) }), // due park
    state('Prinsengracht', 'canal', { dueAt: at(-1) }), // due canal: the only place item
  ];
  const view = progressView([], states, [], NOW);
  assert.equal(view.due, 1, 'the due park is not counted');
  assert.equal(view.learning, 1, 'place items = 1 (the canal), mastered = 0');
  assert.deepEqual(view.canals, []);
  assert.deepEqual(view.streets, []);
});

test('every water and street type lands in its list, and no other type does', () => {
  const mk = (name: string, type: FeatureType) => state(name, type); // all mastered: repetitions 3, not due
  const view = progressView([], [
    mk('Amstel', 'canal'), mk('Gracht', 'water'),
    mk('Straat', 'street'), mk('Laan', 'boulevard'), mk('Pad', 'avenue'), mk('Plein', 'square'), mk('Brug', 'bridge'),
    mk('Park', 'park'), mk('Museum', 'museum'),
  ], [], NOW);
  assert.deepEqual(view.canals.map(c => c.type).sort(), ['canal', 'water']);
  assert.deepEqual(view.streets.map(s => s.type).sort(), ['avenue', 'boulevard', 'bridge', 'square', 'street']);
  assert.equal(view.learning, 0);
  assert.equal(view.due, 0);
});

test('canals and streets are sorted in Dutch order, not code order', () => {
  const view = progressView([], [
    state('Zwaluw', 'canal'), state('élan', 'canal'),
    state('Zebra', 'street'), state('apple', 'street'),
  ], [], NOW);
  // plain code order would give Zwaluw < élan and Zebra < apple
  assert.deepEqual(view.canals.map(c => c.name), ['élan', 'Zwaluw']);
  assert.deepEqual(view.streets.map(s => s.name), ['apple', 'Zebra']);
});

test('the streak counts back from today or yesterday and stops at a gap', () => {
  const streakOf = (...endedAts: number[]) => progressView(endedAts.map((t, i) => ride(`r${i}`, t)), [], [], NOW).streak;
  assert.equal(streakOf(at(0, 11)), 1, 'today only');
  assert.equal(streakOf(at(-1, 18)), 1, 'yesterday only: the streak is not lost before today\'s ride');
  assert.equal(streakOf(at(0, 11), at(-1, 18), at(-2, 9)), 3, 'three consecutive days');
  assert.equal(streakOf(at(0, 11), at(-3, 9)), 1, 'a two-day gap breaks the streak');
  assert.equal(streakOf(at(2, 9)), 0, 'a future ride is not activity yet');
});

test('rideWhen says Today, Yesterday, or the date', () => {
  assert.equal(rideWhen(at(0, 14, 5), NOW), 'Today, 14:05');
  assert.equal(rideWhen(at(-1, 9, 12), NOW), 'Yesterday, 09:12');
  // 13 June 2026 is a Saturday -> en-GB "Sat 13 Jun"
  assert.equal(rideWhen(at(-2, 9, 0), NOW), 'Sat 13 Jun');
  // midnight boundaries: late yesterday is still Yesterday, early today is Today
  const midnight = new Date(2026, 5, 15, 0, 0, 0).getTime();
  assert.equal(rideWhen(new Date(2026, 5, 14, 23, 59, 59).getTime(), midnight), 'Yesterday, 23:59');
  assert.equal(rideWhen(midnight, midnight), 'Today, 00:00');
  // Across a DST change a local day span is 23h or 25h, still one calendar day, in any time zone
  // (spring forward 2026-03-29, fall back 2026-10-25 in Europe; 23/24/25h all round to 1 day)
  assert.equal(rideWhen(new Date(2026, 2, 29, 12).getTime(), new Date(2026, 2, 30, 12).getTime()), 'Yesterday, 12:00');
  assert.equal(rideWhen(new Date(2026, 9, 25, 12).getTime(), new Date(2026, 9, 26, 12).getTime()), 'Yesterday, 12:00');
  // ended later than now but on the next calendar day (a clock put back): still Today
  assert.equal(rideWhen(at(1, 0, 15), at(0, 0, 30)), 'Today, 00:15');
});

test('plural picks the singular only at exactly one', () => {
  assert.equal(plural(1, 'ride'), '1 ride');
  assert.equal(plural(2, 'ride'), '2 rides');
  assert.equal(plural(0, 'ride'), '0 rides');
  assert.equal(plural(1000, 'stamp'), '1,000 stamps');
  assert.equal(plural(2, 'kind', 'kinderen'), '2 kinderen');
});

test('isStampCollection accepts only objects with both functions', () => {
  const coll = (): StampCollection => ({ progress: () => ({ earned: 0, total: 0 }), all: () => [] });
  assert.equal(isStampCollection(coll()), true);
  assert.equal(isStampCollection({ progress: () => ({ earned: 0, total: 0 }), all: () => [] }), true);
  assert.equal(isStampCollection(null), false);
  assert.equal(isStampCollection(undefined), false);
  assert.equal(isStampCollection({}), false);
  assert.equal(isStampCollection({ progress: () => ({ earned: 0, total: 0 }) }), false);
  assert.equal(isStampCollection({ progress: () => ({ earned: 0, total: 0 }), all: () => [], extra: 1 }), true);
  assert.equal(isStampCollection({ progress: 'x', all: () => [] }), false);
});

test('pickStampCollection takes the first shaped export, module itself last', () => {
  const coll = (): StampCollection => ({ progress: () => ({ earned: 0, total: 0 }), all: () => [] });
  const a = coll(), b = coll(), c = coll(), d = coll();
  assert.equal(pickStampCollection({ CanalCollection: a, collection: b }), a);
  assert.equal(pickStampCollection({ collection: b, poiCollection: c }), b);
  assert.equal(pickStampCollection({ poiCollection: c, default: d }), c);
  assert.equal(pickStampCollection({ default: d }), d);
  assert.equal(pickStampCollection(a), a, 'the module itself can be the collection');
  assert.equal(pickStampCollection({ CanalCollection: 'nope', collection: b }), b, 'an unshaped name is skipped');
  assert.equal(pickStampCollection({}), null);
  assert.equal(pickStampCollection(null), null);
  assert.equal(pickStampCollection({ CanalCollection: 'nope' }), null);
});
