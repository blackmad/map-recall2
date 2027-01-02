import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeCorners, metresBetween } from './delivery';
import { CATCH_M, CHASE_CORNERS, CHASE_END, CHASE_START, chaseEnabled, HEAD_START_M, inFront, RIDER_MPS, Thief, Way } from './chase';

const CORNERS = [70, 240, 360, 440, 850], LENGTH = 1000;
/** A rider on the gull's own way, `pace` times as fast as the bike goes. Returns how it ended and when. */
function ride(pace: number, dt = 1 / 30, from = 0) {
  const t = new Thief(LENGTH, CORNERS); let at = from, s = 0, far = 0, jump = 0;
  while (t.state === 'riding' && s < 900) {
    const was = t.alongM;
    at += RIDER_MPS * pace * dt; s += dt;
    t.step(dt, { gapM: Math.abs(t.alongM - at), ahead: at > t.alongM });
    far = Math.max(far, t.alongM - at); jump = Math.max(jump, t.alongM - was);
    assert.ok(t.alongM >= was && t.alongM <= LENGTH, 'never backwards, never past the end');
  }
  return { how: t.state, s, far, jump, along: t.alongM, spurts: t.spurts };
}

test('a good rider behind it catches it, but only after its spurts', () => {
  const r = ride(1);
  assert.equal(r.how, 'caught'); assert.equal(r.spurts, 0);
  assert.ok(r.s > 40 && r.s < 110, `${r.s.toFixed(0)} s`);
});
test('a middling rider always has it within reach, and it gets away', () => {
  const r = ride(0.75);
  assert.equal(r.how, 'market'); assert.ok(r.far < 100, `${r.far.toFixed(0)} m behind`);
});
test('someone who stands still is waited for, and it still gets to the market', () => {
  const r = ride(0); assert.equal(r.how, 'market'); assert.ok(r.s < 400);
});
test('cutting it off beats its spurts', () => {
  const t = new Thief(LENGTH, CORNERS); let s = 0;
  const at = 300; while (t.state === 'riding' && s < 200) { t.step(1 / 30, { gapM: Math.abs(at - t.alongM), ahead: at > t.alongM }); s += 1 / 30; }
  assert.equal(t.state, 'caught'); assert.equal(t.spurts, 3); assert.ok(Math.abs(t.alongM - at) <= CATCH_M);
});
test('the chase is the same at 30 and at 120 frames a second, and it never jumps', () => {
  const a = ride(1, 1 / 30), b = ride(1, 1 / 120);
  assert.equal(a.how, b.how); assert.ok(Math.abs(a.s - b.s) < 6, `${a.s} ${b.s}`); assert.ok(a.jump < 0.5);
});
test('it starts ahead and only when you have seen it', () => {
  const t = new Thief(LENGTH, CORNERS); t.step(0.5, { gapM: 38, ahead: false });
  assert.equal(t.alongM, HEAD_START_M); assert.equal(t.corner, -1);
});
test('a way is joined, measured and rounded at its corners', () => {
  const { way, joints } = Way.join([[{ x: 0, y: 0 }, { x: 10, y: 0 }], [{ x: 10, y: 0 }, { x: 10, y: 10 }]]);
  assert.equal(way.length, 20); assert.deepEqual(joints, [10]);
  assert.ok(Math.abs(way.place(10, 2).angle - Math.PI / 4) < 1e-9);
  const p = way.place(5, 2); assert.deepEqual([p.x, p.y, p.angle], [5, 0, 0]);
  assert.ok(inFront({ x: 0, y: 0 }, 0, { x: 5, y: 1 })); assert.ok(!inFront({ x: 0, y: 0 }, 0, { x: -5, y: 0 })); assert.ok(!inFront({ x: 0, y: 0 }, 0, { x: 0, y: 5 }));
});
test('every corner of its way is a corner of that street in the game', () => {
  const corners = decodeCorners(JSON.parse(readFileSync('public/data/extracts/amsterdam/delivery-corners.json', 'utf8')));
  for (const c of CHASE_CORNERS) assert.ok(corners.some(k => (k.a === c.into || k.b === c.into) && metresBetween(k, c) < 3), c.into);
  let last: { lat: number; lng: number } = CHASE_START;
  for (const c of [...CHASE_CORNERS, CHASE_END]) { const d = metresBetween(last, c); assert.ok(d > 40 && d < 450, `${d.toFixed(0)} m`); last = c; }
});
test('off unless asked for', () => { assert.ok(chaseEnabled('?chase=1')); assert.ok(!chaseEnabled('')); assert.ok(!chaseEnabled('?chase=0')); });
