import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceNotice, LEAVE_SECONDS, openNotice } from './landmarkNotice.ts';
import { mayOpenTriviaCard, slimTriviaCard, STREET_ORIGIN_AFTER_SECONDS, StreetOriginCue } from './freeRideTrivia.ts';

const idle = { quizOpen: false, promptVisible: false, utilityOpen: false } as Parameters<typeof mayOpenTriviaCard>[2];

test('trivia opens by itself in Free Ride, on a phone too; a quiz ride on a phone keeps its map clear', () => {
  assert.equal(mayOpenTriviaCard(true, 'desktop', idle), true);
  assert.equal(mayOpenTriviaCard(true, 'compact', idle), true);
  assert.equal(mayOpenTriviaCard(false, 'compact', idle), false);
  assert.equal(mayOpenTriviaCard(false, 'desktop', idle), true);
  assert.equal(mayOpenTriviaCard(true, 'desktop', { ...idle, utilityOpen: true }), false, 'not over a panel');
});

test('a card stays while the rider reads, and closes once left behind', () => {
  const radius = 100, hold = { kind: 'sticky' as const, leave: { from: { x: 0, y: 0 }, radius } };
  const after = (seconds: number, x: number, h: Parameters<typeof advanceNotice>[1] = hold) => {
    let state = openNotice(), visible = true;
    for (let t = 0; t < seconds && visible; t += 0.1) ({ state, visible } = advanceNotice(state, h, { x, y: 0 }, 0.1));
    return visible;
  };
  assert.equal(after(600, radius - 1), true, 'standing there');
  assert.equal(after(LEAVE_SECONDS - 1, radius * 9), true, 'riding fast never cuts a sentence');
  assert.equal(after(LEAVE_SECONDS + 3, radius * 9), false, 'left behind');
  assert.equal(after(600, radius * 9, { kind: 'sticky' }), true, 'the arrival card has no such place');
});

test('a street is explained once, after a moment on it, and not when only crossed', () => {
  const cue = new StreetOriginCue(), wait = STREET_ORIGIN_AFTER_SECONDS;
  assert.equal(cue.due('Spui', 0), '');
  assert.equal(cue.due('Singel', 1), '', 'crossed');
  assert.equal(cue.due('Singel', 1 + wait - 0.1), '');
  assert.equal(cue.due('Singel', 1 + wait), 'Singel');
  assert.equal(cue.due('Singel', 20), 'Singel', 'still due while another card is up');
  cue.tell('Singel');
  assert.equal(cue.due('Singel', 21), '');
  cue.due('Spui', 22);
  assert.equal(cue.due('Singel', 40), '', 'back on it: told already');
  assert.equal(cue.due('', 60), '');
});

test('only a phone card nobody asked for is a strip', () => {
  assert.equal(slimTriviaCard(true, 'compact', 'street'), true);
  assert.equal(slimTriviaCard(true, 'compact', 'click'), false);
  assert.equal(slimTriviaCard(true, 'desktop', 'drive-by'), false);
  assert.equal(slimTriviaCard(false, 'compact', 'drive-by'), false);
});
