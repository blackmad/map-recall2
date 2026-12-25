import test from 'node:test';
import assert from 'node:assert/strict';
import { type Figures, frameFigures, newTest, nextRide, parseState, planRides, rail, railAt, rideQuery, settleUnfinished, variantOf, verdict, withOutcome } from './model.ts';

const figures = (over: Partial<Figures> = {}): Figures => ({ loadS: 20, rodeS: 60, fps: 58, medianMs: 16.7, p95Ms: 20, pauses: 0, longestMs: 60, dprStart: 2, dprEnd: 2, tier: 'mid', ...over });

test('a comparison rides what this site has, and the plain ride again at the end', () => {
  assert.deepEqual(planRides('quick', 'roomKit homeRooms'), ['now']);
  assert.deepEqual(planRides('compare', 'x roomKit y'), ['now', 'shops', 'now']);
  assert.deepEqual(planRides('compare', 'roomKit homeRooms city-life-v1'), ['now', 'shops', 'homes', 'birds', 'now']);
  assert.match(rideQuery('shops'), /ride=free.*phoneTest=shops&roomKit=1/);
  assert.doesNotMatch(rideQuery('now'), /roomKit/);
});

test('looking for a crash: the barest ride first, the ordinary one last, each id short enough to send', () => {
  const plan = planRides('search', '');
  assert.equal(plan[0], 'bare');
  assert.equal(plan.at(-1), 'short');
  for (const id of plan) { assert.ok(id.length <= 20); assert.equal(variantOf(id)?.rideS, 15); }
  for (const id of plan) assert.doesNotMatch(rideQuery(id), /texCompress/);
  assert.match(rideQuery('bare'), /phoneTest=bare.*tier=low/);
  assert.doesNotMatch(rideQuery('short'), /tier/);
});

test('a page that died without a goodbye is a crash, with where it was', () => {
  const s = { ...newTest('compare', ['now', 'shops'], 0), beat: { at: 9000, phase: 'loading' as const, step: 'own:ground', s: 9 } };
  const settled = settleUnfinished(s);
  assert.deepEqual(settled.results, [{ variant: 'now', kind: 'crashed', phase: 'loading', s: 9, step: 'own:ground' }]);
  assert.equal(nextRide(settled), 'shops');
  assert.equal(settled.beat, undefined);
});

test('a page closed by hand is no crash: the ride is made again once, then given up', () => {
  const beat = { at: 1, phase: 'riding' as const, s: 30 };
  const once = settleUnfinished({ ...newTest('quick', ['now'], 0), beat, left: true });
  assert.equal(once.results.length, 0);
  assert.equal(nextRide(once), 'now');
  assert.deepEqual(settleUnfinished({ ...once, beat, left: true }).results, [{ variant: 'now', kind: 'interrupted' }]);
});

test('nothing under way, nothing to settle; the plan runs out', () => {
  const s = newTest('quick', ['now'], 0);
  assert.equal(settleUnfinished(s), s);
  assert.equal(nextRide(withOutcome(s, { variant: 'now', kind: 'done', figures: figures() })), null);
  assert.equal(parseState('{"v":2}'), null);
  assert.equal(parseState('nonsense'), null);
  assert.deepEqual(parseState(JSON.stringify(s)), s);
});

test('frame figures count a second that drew nothing', () => {
  const f = frameFigures([...Array(99).fill(10), 1010]);
  assert.deepEqual(f, { rodeS: 2, fps: 50, medianMs: 10, p95Ms: 10, pauses: 1, longestMs: 1010 });
  assert.equal(frameFigures([]).fps, 0);
});

test('the sentence: smooth, held to 30 by the phone, playable, pausing, slow', () => {
  assert.equal(verdict(figures()), 'Smooth.');
  assert.match(verdict(figures({ fps: 30, medianMs: 33.3, p95Ms: 34 })), /Low Power Mode/);
  assert.match(verdict(figures({ fps: 40, medianMs: 25, p95Ms: 40 })), /Playable/);
  assert.match(verdict(figures({ fps: 45, pauses: 20 })), /too many pauses/);
  assert.equal(verdict(figures({ fps: 15, medianMs: 60 })), 'Too slow.');
});

test('the rail is followed by distance and ends at its end', () => {
  const r = rail([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }]);
  assert.deepEqual(railAt(r, 5), { x: 5, y: 0, angle: 0, done: false });
  assert.deepEqual(railAt(r, 20), { x: 10, y: 10, angle: Math.PI / 2, done: false });
  assert.deepEqual(railAt(r, 99), { x: 10, y: 20, angle: Math.PI / 2, done: true });
});
