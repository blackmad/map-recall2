import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enamelSignLayout, signRevealPose, SIGN_REVEAL_MS } from './enamelSign.ts';

// 7 px per character at any font: enough to check fitting without a canvas.
const measure = (text: string, font: string) => text.length * Number(/(\d+)px/.exec(font)![1]) * 0.5;

test('a sign at rest is full size, opaque and screwed home', () => {
  for (const elapsed of [null, undefined, -5, SIGN_REVEAL_MS, SIGN_REVEAL_MS * 3]) {
    const pose = signRevealPose(elapsed as number | null);
    assert.equal(pose.scale, 1);
    assert.equal(pose.alpha, 1);
    assert.equal(pose.running, false);
  }
});

test('the reveal drops in large, settles to 1 and turns the screws home', () => {
  const start = signRevealPose(0);
  assert.ok(start.scale > 1.1 && start.alpha < 0.5 && start.running);
  const settled = signRevealPose(SIGN_REVEAL_MS * 0.54);
  assert.ok(Math.abs(settled.scale - 1) < 0.01);
  const end = signRevealPose(SIGN_REVEAL_MS - 1);
  assert.ok(Math.abs(end.screwAngle - Math.PI / 4) < 0.01);
  assert.ok(end.running);
});

test('reduced motion shows the sign at rest straight away', () => {
  const pose = signRevealPose(10, true);
  assert.equal(pose.scale, 1);
  assert.equal(pose.alpha, 1);
});

test('a sign is sized to its name in capitals and fits its room', () => {
  const short = enamelSignLayout(measure, { x: 10, top: 20, height: 26, maxWidth: 300, text: 'Spui' });
  assert.equal(short.text, 'SPUI');
  assert.ok(short.width < 120);
  const long = enamelSignLayout(measure, { x: 10, top: 20, height: 26, maxWidth: 160, text: 'Burgemeester de Vlugtlaan Oostzijde' });
  assert.ok(long.width <= 160);
  assert.ok(long.text.endsWith('…'));
  assert.ok(long.fontSize < short.fontSize);
  assert.equal(long.screws.length, 2);
  assert.ok(long.screws[0].x < long.screws[1].x);
});
