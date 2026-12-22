import assert from 'node:assert/strict';
import test from 'node:test';
import { deckPoint, rampPath, vesselTurn } from './deck';
import { cameraHandoverTarget, ferryRiderPose, handoverHolds } from './handover';
import type { Terminal } from './network';
import { board, CAST_OFF_SPEED, disembark, ferryHolds, landAshore, type FerryPlayer } from './travel';
import { berthedPose, berthVessel, shownVessels, updateWaitingVessels, WAIT_APPEAR, WAIT_SIGHT, type VesselRider } from './vesselScene';

// Water below y = 0 (screen space has y down: the quay is to the south, the IJ to the north).
const isWater = (_x: number, y: number) => y < 0;
const pier: Terminal = { id: 'A', name: 'Centraal', x: 0, y: 6, land: { x: 0, y: 60 } };
const bike = (over: Partial<FerryPlayer> = {}): FerryPlayer => ({ x: 0, y: 10, angle: -Math.PI / 2, speed: 200, vx: 0, vy: -200, maxSpeed: 260, length: 12, width: 5, ...over });
const berth = { x: 0, y: -51, angle: -Math.PI / 2 };
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Steps the drawn rider and the camera at 60 fps to the end of the change; returns the largest step and turn in a frame. */
function glide(p: FerryPlayer, start: { x: number; y: number; angle: number }, firstPerson: boolean) {
  let last = start, step = 0, swing = 0, frames = 0;
  const dt = 1 / 60;
  while (frames < 200) {
    const c = cameraHandoverTarget(p, dt, false, firstPerson);
    step = Math.max(step, gap(c, last)); swing = Math.max(swing, turn(c.angle, last.angle));
    last = { x: c.x, y: c.y, angle: c.angle }; frames++;
  }
  return { step, swing, last };
}

test('boarding: no jump in either view, and the vessel waits for its rider and leaves slowly', () => {
  for (const firstPerson of [true, false]) {
    const p = bike(), start = { x: p.x, y: p.y, angle: p.angle };
    board(p, { terminal: pier, berth }, []);
    assert.ok(p.speed <= CAST_OFF_SPEED);
    assert.equal(ferryHolds(p), false, 'not before the view has begun');
    const { step, swing, last } = glide(p, start, firstPerson);
    // 200 px/s is 3.3 px a frame; the old change was 61 px in one.
    assert.ok(step < 5, `largest step ${step} px`);
    assert.ok(swing < 0.12, `largest turn ${swing} rad`);
    const end = firstPerson ? deckPoint(p, 'ferry') : p;
    assert.ok(gap(last, end) < 1e-6);
  }
});

test('the hold covers most of the boarding and never outlasts it', () => {
  const p = bike();
  board(p, { terminal: pier, berth }, []);
  const h = p.ferryHandover!;
  cameraHandoverTarget(p, 0.1);
  assert.equal(handoverHolds(h, h.atS + 0.1), true);
  assert.equal(handoverHolds(h, h.atS + 10), false, 'a view that stopped stepping does not freeze the ride');
  while (h.elapsed < h.holdS) cameraHandoverTarget(p, 0.1);
  assert.equal(handoverHolds(h, h.atS + 1), false);
  assert.ok(h.holdS < h.cameraDuration);
});

test('landing: no jump, over the bow ramp, and the vessel stays at the quay', () => {
  for (const firstPerson of [true, false]) {
    const p = bike({ x: 0, y: -120, angle: Math.PI / 2, speed: 150 });
    board(p, { terminal: pier, berth: { x: 0, y: -120, angle: Math.PI / 2 } }, []);
    p.ferryHandover = null; p.speed = 150;
    const start = firstPerson ? { ...deckPoint(p, 'ferry'), angle: p.angle } : { x: p.x, y: p.y, angle: p.angle };
    disembark(p, pier, 0, isWater);
    const { step, swing, last } = glide(p, start, firstPerson);
    assert.ok(step < 5, `largest step ${step} px`);
    assert.ok(swing < 0.12, `largest turn ${swing} rad`);
    assert.ok(gap(last, p) < 1e-6);
    const ship = shownVessels(p, p.ferryBerthed!.atS + 5).lying[0];
    assert.ok(ship.y > -120 && ship.y + 48 <= 0, 'slid on towards the quay, bow afloat');
  }
});

test('the drawn rider goes from fully carried to not at all, and back', () => {
  const p = bike();
  assert.equal(ferryRiderPose(p).aboard, 0);
  board(p, { terminal: pier, berth }, []);
  assert.equal(ferryRiderPose(p).aboard, 0);
  while (p.ferryHandover) cameraHandoverTarget(p, 0.1);
  assert.equal(ferryRiderPose(p).aboard, 1);
  disembark(p, pier, null, isWater);
  assert.equal(ferryRiderPose(p).aboard, 1);
  while (p.ferryHandover) cameraHandoverTarget(p, 0.1);
  assert.equal(ferryRiderPose(p).aboard, 0);
});

test('a jump by a script is not a crossing', () => {
  const p = bike();
  board(p, { terminal: pier, berth: { x: 0, y: -900, angle: -Math.PI / 2 } }, []);
  assert.equal(p.ferryHandover, null);
});

test('reduced motion changes over at once and holds nothing', () => {
  const p = bike();
  board(p, { terminal: pier, berth }, []);
  const c = cameraHandoverTarget(p, 1 / 60, true, false);
  assert.ok(gap(c, p) < 1e-9);
  assert.equal(ferryHolds(p), false);
});

test('a canalboat landing on a bank rides off the same way', () => {
  const p = bike({ x: 0, y: -40, angle: Math.PI / 2, speed: 120 });
  board(p, { terminal: { ...pier, kind: 'boat' }, berth: { x: 0, y: -40, angle: Math.PI / 2 } }, []);
  p.ferryHandover = null; p.speed = 120;
  landAshore(p, { x: 10, y: 20, angle: 0 }, isWater);
  assert.equal(p.ferryBerthed?.kind, 'boat');
  assert.ok(glide(p, { x: 0, y: -40, angle: Math.PI / 2 }, true).step < 5);
});

test('the rider crosses the ramp at the end nearer the quay, never the side of the ferry', () => {
  // Lying along the quay, the rider abeam: in the hull's frame the path is within the ramp's width from the ramp on.
  for (const ashore of [{ x: -20, y: 30 }, { x: 20, y: 30 }, { x: -120, y: 10 }, { x: 0, y: 45 }]) {
    const path = rampPath({ x: 0, y: 0, angle: 0 }, 'ferry', ashore);
    assert.deepEqual(path[0], ashore);
    const inside = path.filter(p => Math.abs(p.x) < 50);
    assert.ok(inside.every(p => Math.abs(p.y) < 9 || p === path[0] || Math.abs(p.y) > 14), JSON.stringify(inside));
  }
});

test('a ferry is double-ended: it never turns more than a quarter to its berth; a boat does', () => {
  assert.ok(Math.abs(vesselTurn(0, Math.PI, 'ferry')) < 1e-9);
  assert.ok(Math.abs(vesselTurn(0, 2.5, 'ferry')) <= Math.PI / 2);
  assert.ok(Math.abs(vesselTurn(0, 2.5, 'boat') - 2.5) < 1e-9);
});

test('a docked vessel slides on only while its bow is afloat', () => {
  const b = berthVessel({ x: 0, y: -70, angle: Math.PI / 2 }, 'ferry', 180, 48, 10, isWater);
  assert.ok(b.toY > -70 && b.toY + 48 < 0);
  assert.deepEqual(berthedPose(b, 10), { x: 0, y: -70, angle: Math.PI / 2 });
  assert.ok(Math.abs(berthedPose(b, 20).y - b.toY) < 0.01);
});

test('a vessel lies ready at each pier in sight, with room between the hulls', () => {
  const a: Terminal = { ...pier }, b: Terminal = { ...pier, id: 'B', x: 120 }, close: Terminal = { ...pier, id: 'D', x: 150 };
  const dock: Terminal = { ...pier, id: 'C', x: 300, kind: 'boat' }, far: Terminal = { ...pier, id: 'E', x: WAIT_APPEAR + 50 };
  const rider: VesselRider = { x: 0, y: 40, angle: 0 };
  let asked = 0;
  const berthOf = (t: Terminal) => { asked++; return { x: t.x, y: -51, angle: -Math.PI / 2 }; };
  const ids = () => rider.ferryWaiting!.map(w => w.terminal.id);
  updateWaitingVessels(rider, [far, dock, close, b, a], berthOf);
  assert.deepEqual(ids(), ['A', 'B', 'C']);
  const before = asked;
  updateWaitingVessels(rider, [far, dock, close, b, a], berthOf);
  assert.equal(asked, before, 'a full scene probes no water');
  rider.x = 5000;
  updateWaitingVessels(rider, [a, b, dock], berthOf);
  assert.deepEqual(shownVessels(rider, 0), { carrying: null, lying: [] });
});

test('the rider boards the vessel at hand, and the others stay', () => {
  const b: Terminal = { ...pier, id: 'B', x: 120 };
  const p = bike({ x: 115 });
  updateWaitingVessels(p, [pier, b], t => ({ x: t.x, y: -51, angle: -Math.PI / 2 }));
  board(p, { terminal: b, berth: { x: 118, y: -40, angle: -1.4 } }, []);
  assert.deepEqual([p.x, p.y], [120, -51]);
  assert.deepEqual(p.ferryWaiting!.map(w => w.terminal.id), ['A']);
  updateWaitingVessels(p, [pier, b], () => assert.fail('none is added while sailing'));
  assert.equal(shownVessels(p, 0).carrying?.kind, 'ferry');
});

test('a vessel left behind is the one shown until the rider is far away', () => {
  const p = bike({ y: -100 });
  board(p, { terminal: pier, berth: { x: 0, y: -100, angle: Math.PI / 2 } }, []);
  disembark(p, pier, null, isWater);
  updateWaitingVessels(p, [pier], () => berth);
  assert.deepEqual(p.ferryWaiting, []);
  assert.equal(shownVessels(p, 1e9).lying.length, 1);
  p.y += WAIT_SIGHT + 200;
  updateWaitingVessels(p, [pier], () => berth);
  assert.equal(p.ferryBerthed, null);
});
