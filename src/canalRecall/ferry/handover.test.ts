import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cameraHandoverTarget,
  createFerryHandover,
  HANDOVER_CAMERA_DURATION_S,
  HANDOVER_NOTICE_DURATION_S,
  HANDOVER_NOTICE_HOLD_S,
  handoverNoticeState,
  isHandoverCameraActive,
  isReboardSuppressed,
  lerpAngle,
  ROLL_OFF_MAX_FRACTION,
  ROLL_OFF_MIN_SPEED,
  rollOffSpeed,
  smoothstep01,
} from './handover';
import type { Terminal } from './network';
import { board, disembark, landAshore, type FerryPlayer } from './travel';

test('rollOffSpeed preserves gentle momentum when arriving under way and stays 0 at rest', () => {
  assert.equal(rollOffSpeed(0, 260), 0);
  assert.equal(rollOffSpeed(4, 260), 0);
  assert.equal(rollOffSpeed(-20, 260), 0);
  assert.equal(rollOffSpeed(Number.NaN, 260), 0);

  // Low incoming speed gets the gentle floor
  assert.equal(rollOffSpeed(30, 260), ROLL_OFF_MIN_SPEED);
  // Cruising ferry speed (135 px/s) carries ~55% (~74.25 px/s), below the 35% cap (91 px/s)
  const cruise = rollOffSpeed(135, 260);
  assert.ok(cruise > 70 && cruise < 80, `expected ~74 px/s, got ${cruise}`);
  // Very high speed is capped at ROLL_OFF_MAX_FRACTION * bikeMaxSpeed
  assert.equal(rollOffSpeed(300, 260), 260 * ROLL_OFF_MAX_FRACTION);
});

test('smoothstep01 and lerpAngle handle boundaries and ±π wrap-around', () => {
  assert.equal(smoothstep01(-0.5), 0);
  assert.equal(smoothstep01(0), 0);
  assert.equal(smoothstep01(0.5), 0.5);
  assert.equal(smoothstep01(1), 1);
  assert.equal(smoothstep01(2), 1);

  // Shortest arc across +π / -π
  const mid = lerpAngle(Math.PI - 0.2, -Math.PI + 0.2, 0.5);
  assert.ok(Math.abs(Math.abs(mid) - Math.PI) < 1e-9, `expected ±π, got ${mid}`);
});

test('cameraHandoverTarget starts at the vessel pose (0 jump) and smoothly tracks the live bike', () => {
  const handover = createFerryHandover(
    { x: 100, y: 200, angle: -0.5 },
    { pierName: 'Buiksloterweg', vessel: 'ferry', entrySpeed: 140, rollSpeed: 77 },
  );
  const player = {
    x: 190,
    y: 160,
    angle: 0.2,
    speed: 77,
    maxSpeed: 260,
    ferryHandover: handover,
  };

  assert.equal(isHandoverCameraActive(player.ferryHandover), true);

  // At dt = 0: zero position, heading, or speed discontinuity
  const t0 = cameraHandoverTarget(player, 0);
  assert.equal(t0.x, 100);
  assert.equal(t0.y, 200);
  assert.ok(Math.abs(t0.angle - (-0.5)) < 1e-9);
  assert.equal(t0.speed, 140);

  // First 16 ms frame: C1 smoothstep moves < 1 px from the docking berth
  const t16 = cameraHandoverTarget(player, 1 / 60);
  assert.ok(Math.hypot(t16.x - 100, t16.y - 200) < 1.0, 'first frame moves gently (<1 px)');

  // Halfway through the glide (stepped in realistic frames), bike has rolled
  // further inland; camera tracks the live bike position.
  player.x = 220;
  player.y = 150;
  const remainingHalf = HANDOVER_CAMERA_DURATION_S / 2 - 1 / 60;
  cameraHandoverTarget(player, remainingHalf / 2);
  const half = cameraHandoverTarget(player, remainingHalf / 2);
  assert.ok(Math.abs(half.x - 160) < 1e-6);
  assert.ok(Math.abs(half.y - 175) < 1e-6);
  assert.ok(Math.abs(half.angle - (-0.15)) < 1e-6);

  // Once camera duration finishes, target is the live player directly, while notice stays alive
  cameraHandoverTarget(player, 0.2);
  const doneCam = cameraHandoverTarget(player, 0.2);
  assert.equal(doneCam, player);
  assert.equal(isHandoverCameraActive(player.ferryHandover), false);
  assert.ok(player.ferryHandover !== null, 'notice still fading');

  // After total notice duration, ferryHandover is cleared automatically
  for (let i = 0; i < 8; i++) cameraHandoverTarget(player, 0.2);
  assert.equal(player.ferryHandover, null);
});

test('cameraHandoverTarget skips camera glide under reducedMotion while keeping notice timing', () => {
  const handover = createFerryHandover(
    { x: 0, y: 0, angle: 0 },
    { pierName: 'NDSM-werf', vessel: 'ferry', entrySpeed: 120, rollSpeed: 66 },
  );
  const player = { x: 80, y: 0, angle: 1.0, speed: 66, maxSpeed: 260, ferryHandover: handover };

  const target = cameraHandoverTarget(player, 0.05, true);
  assert.equal(target, player);
  assert.ok(handoverNoticeState(player.ferryHandover)?.alpha === 1);
});

test('handoverNoticeState holds full opacity then fades smoothly to null', () => {
  const h = createFerryHandover(
    { x: 0, y: 0, angle: 0 },
    { pierName: 'Buiksloterweg', vessel: 'ferry', entrySpeed: 100, rollSpeed: 55 },
  );
  assert.deepEqual(handoverNoticeState(h), {
    title: 'Docked at Buiksloterweg',
    subtitle: 'Back on your bike',
    alpha: 1,
  });

  h.elapsed = HANDOVER_NOTICE_HOLD_S;
  assert.equal(handoverNoticeState(h)?.alpha, 1);

  h.elapsed = HANDOVER_NOTICE_HOLD_S + (HANDOVER_NOTICE_DURATION_S - HANDOVER_NOTICE_HOLD_S) * 0.5;
  const mid = handoverNoticeState(h);
  assert.ok(mid && Math.abs(mid.alpha - 0.5) < 1e-6);

  h.elapsed = HANDOVER_NOTICE_DURATION_S;
  assert.equal(handoverNoticeState(h), null);
});

test('disembark, landAshore, and board manage ferryHandover and roll-off speed', () => {
  const pier: Terminal = { id: 'B', name: 'Buiksloterweg', x: 0, y: -600, land: { x: 0, y: -630 } };
  const player: FerryPlayer = {
    x: 15,
    y: -570,
    angle: -Math.PI / 2 + 0.4,
    speed: 140,
    vx: 0,
    vy: -140,
    maxSpeed: 180,
    length: 96,
    width: 27,
    isBoat: true,
    ferryOrigin: { id: 'A', name: 'Centraal', x: 0, y: 0, land: { x: 0, y: 30 } },
    ferryVessel: 'ferry',
    _bikeMaxSpeed: 260,
    _bikeSize: { length: 12, width: 5 },
  };

  disembark(player, pier);
  assert.equal(player.ferryOrigin, null);
  assert.equal(player.isBoat, false);
  assert.deepEqual([player.x, player.y], [0, -630]);
  assert.ok(player.speed > 70 && player.speed < 85, `expected gentle roll-off speed, got ${player.speed}`);
  assert.ok(Math.abs(player.vx - Math.cos(player.angle) * player.speed) < 1e-9);
  assert.ok(Math.abs(player.vy - Math.sin(player.angle) * player.speed) < 1e-9);
  assert.equal(player.ferryHandover?.pierName, 'Buiksloterweg');
  assert.equal(player.ferryHandover?.fromX, 15);
  assert.equal(player.ferryHandover?.fromY, -570);
  // Immediately after docking, re-boarding is suppressed so rolling off the ramp
  // does not bounce the rider straight back onto the ferry.
  assert.equal(isReboardSuppressed(player.ferryHandover, pier.id), true);
  assert.equal(isReboardSuppressed(player.ferryHandover, 'other-pier'), true);
  // Once camera glide finishes, the same pier (including twin pontoons with the
  // same name) stays suppressed until the notice ends, while another pier can be boarded.
  player.ferryHandover!.elapsed = player.ferryHandover!.cameraDuration + 0.05;
  assert.equal(isReboardSuppressed(player.ferryHandover, pier.id, pier.name), true);
  assert.equal(isReboardSuppressed(player.ferryHandover, 'twin-berth', pier.name), true);
  assert.equal(isReboardSuppressed(player.ferryHandover, 'other-pier', 'NDSM-werf'), false);

  // Boarding a new ferry clears any leftover handover state
  board(player, { terminal: pier, berth: { x: 0, y: -580, angle: Math.PI / 2 } }, []);
  assert.equal(player.ferryHandover, null);

  // Free Ride shore landing also creates handover and roll-off speed
  player.speed = 120;
  landAshore(player, { x: 40, y: -560, angle: 0 });
  const landedHandover = (player as FerryPlayer).ferryHandover;
  assert.equal(landedHandover?.pierName, '');
  assert.ok(player.speed > 60 && player.speed < 75);
});
