import type { Point, VesselKind } from './network';

/**
 * Smooth ferry-to-bike (and canalboat-to-bike) landing handover.
 *
 * When a vessel docks at a pier or lands on a street-side quay, `disembark` /
 * `landAshore` immediately places the bike on land so physics, road-guard and
 * route tracking resume without locking controls. Previously that caused:
 *   1. A 20-60 m single-frame camera teleport (stepCameraFollow tracks target
 *      position directly).
 *   2. A 30-120° single-frame heading snap onto the pier access axis.
 *   3. A dead stop (speed reset to 0 px/s even while holding forward).
 *   4. An abrupt 1-frame disappearance of the ferry HUD notice and dock beacons.
 *
 * This module provides:
 *   - `rollOffSpeed`: gentle carry-over speed onto the landing quay.
 *   - `cameraHandoverTarget`: smoothstep camera position/heading/speed glide
 *     from the vessel's docking pose to the live bike over 0.75 to 2.2 s by distance (instant
 *     under `reducedMotion`).
 *   - `handoverNoticeState`: brief "Docked at <pier> / Back on your bike"
 *     confirmation banner that holds for 1.0 s and fades out over 0.8 s.
 */

export const HANDOVER_CAMERA_DURATION_S = 0.75;
/**
 * A landing sets the bike down 10 to 60 m from the berth (Buiksloterweg 32 m, NDSM-werf 42 m); in 0.75 s that carried
 * the view at 65 to 85 m/s. Longer glides take longer, at this mean speed (px/s, 3 px = 1 m).
 */
export const HANDOVER_CAMERA_SPEED = 54;
export const HANDOVER_CAMERA_MAX_S = 2.2;
export const HANDOVER_NOTICE_HOLD_S = 1.0;
export const HANDOVER_NOTICE_FADE_S = 0.8;
export const HANDOVER_NOTICE_DURATION_S = HANDOVER_NOTICE_HOLD_S + HANDOVER_NOTICE_FADE_S;

/** Incoming vessel speed below which the bike starts at rest rather than rolling off. */
export const ROLL_OFF_MIN_ENTRY_SPEED = 5;
/** Floor for gentle roll-off onto the landing quay when arriving under way (px/s, 3 px = 1 m). */
export const ROLL_OFF_MIN_SPEED = 45;
/** Fraction of incoming vessel speed carried onto the bike. */
export const ROLL_OFF_SPEED_RATIO = 0.55;
/** Cap on roll-off speed as a fraction of the bike's maxSpeed. */
export const ROLL_OFF_MAX_FRACTION = 0.35;

/** Seconds the camera takes over a landing of `distancePx`. */
export function handoverCameraDuration(distancePx: number): number {
  if (!Number.isFinite(distancePx)) return HANDOVER_CAMERA_DURATION_S;
  return Math.min(HANDOVER_CAMERA_MAX_S, Math.max(HANDOVER_CAMERA_DURATION_S, distancePx / HANDOVER_CAMERA_SPEED));
}

/** A rider this far from where they landed (px, 15 m) has left the pier and may board again. */
export const REBOARD_LEAVE = 45;
/** ... as has one who stopped (px/s) once the landing notice is gone: riding at the water after that is a choice. */
export const REBOARD_STOP_SPEED = 3;
/** ... and nobody waits longer than this (s). */
export const REBOARD_MAX_S = 10;

/** Where the bike came ashore, kept until it has left the pier (FerryPlayer.ferryLanding). */
export interface FerryLanding extends Point { atS: number }

/** Whether a bike just landed may not board yet: held forward at the quay it went straight back on the ferry. */
export function landingHoldsBoarding(landing: FerryLanding | null | undefined, player: Point & { speed: number }, noticeUp: boolean, nowS: number): boolean {
  if (!landing) return false;
  if (Math.hypot(player.x - landing.x, player.y - landing.y) > REBOARD_LEAVE || nowS - landing.atS > REBOARD_MAX_S) return false;
  return noticeUp || Math.abs(player.speed) > REBOARD_STOP_SPEED;
}

export interface HandoverPose extends Point {
  angle: number;
}

export interface FerryHandoverState {
  /** Vessel pose at the instant of docking. */
  readonly fromX: number;
  readonly fromY: number;
  readonly fromAngle: number;
  /** Landing pier id (empty string for a Free Ride shore landing). */
  readonly pierId: string;
  /** Landing pier name (empty string for a Free Ride shore landing). */
  readonly pierName: string;
  /** Vessel that just docked. */
  readonly vessel: VesselKind;
  /** Vessel speed at the instant of docking (px/s). */
  readonly entrySpeed: number;
  /** Initial bike roll-off speed applied on landing (px/s). */
  readonly rollSpeed: number;
  /** Elapsed time since docking (s). */
  elapsed: number;
  /** Duration of the camera position/heading glide (s). */
  readonly cameraDuration: number;
  /** Total duration of the landing confirmation notice (s). */
  readonly noticeDuration: number;
}

export interface HandoverTargetInput extends HandoverPose {
  speed: number;
  maxSpeed: number;
  ferryHandover?: FerryHandoverState | null;
}

export interface HandoverCameraTarget extends HandoverPose {
  speed: number;
  maxSpeed: number;
}

export interface HandoverNoticeView {
  readonly title: string;
  readonly subtitle: string;
  /** Opacity in [0, 1]. */
  readonly alpha: number;
}

function clamp01(value: number): number {
  return value <= 0 ? 0 : value >= 1 ? 1 : value;
}

/** C1-continuous smoothstep: zero velocity at both ends of the camera glide. */
export function smoothstep01(t: number): number {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
}

/** Shortest-arc angular interpolation from `a` to `b` by fraction `t` in [0, 1]. */
export function lerpAngle(a: number, b: number, t: number): number {
  const delta = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const out = a + delta * clamp01(t);
  return Math.atan2(Math.sin(out), Math.cos(out));
}

/**
 * Gentle roll-off speed for the bike when disembarking onto a quay.
 * Preserves momentum when arriving under way while staying calm and easy to steer.
 */
export function rollOffSpeed(incomingSpeed: number, bikeMaxSpeed: number): number {
  if (!Number.isFinite(incomingSpeed) || incomingSpeed <= ROLL_OFF_MIN_ENTRY_SPEED) return 0;
  const maxBike = Number.isFinite(bikeMaxSpeed) && bikeMaxSpeed > 0 ? bikeMaxSpeed : 260;
  const cap = maxBike * ROLL_OFF_MAX_FRACTION;
  return Math.min(cap, Math.max(ROLL_OFF_MIN_SPEED, incomingSpeed * ROLL_OFF_SPEED_RATIO));
}

export function createFerryHandover(
  from: HandoverPose,
  opts: {
    pierId?: string;
    pierName: string;
    vessel: VesselKind;
    entrySpeed: number;
    rollSpeed: number;
    cameraDuration?: number;
    noticeDuration?: number;
  },
): FerryHandoverState {
  return {
    fromX: from.x,
    fromY: from.y,
    fromAngle: from.angle,
    pierId: opts.pierId ?? '',
    pierName: opts.pierName,
    vessel: opts.vessel,
    entrySpeed: Number.isFinite(opts.entrySpeed) ? Math.max(0, opts.entrySpeed) : 0,
    rollSpeed: Number.isFinite(opts.rollSpeed) ? Math.max(0, opts.rollSpeed) : 0,
    elapsed: 0,
    cameraDuration: opts.cameraDuration ?? HANDOVER_CAMERA_DURATION_S,
    noticeDuration: opts.noticeDuration ?? Math.max(HANDOVER_NOTICE_DURATION_S, (opts.cameraDuration ?? 0) + HANDOVER_NOTICE_FADE_S),
  };
}

/** True while the camera glide from the docking berth to the bike is still running. */
export function isHandoverCameraActive(handover: FerryHandoverState | null | undefined): boolean {
  return !!handover && handover.cameraDuration > 0 && handover.elapsed < handover.cameraDuration;
}

/**
 * True while immediate re-boarding should be suppressed so a bike rolling off a
 * ferry onto a quay-edge pier does not bounce straight back onto the water.
 */
export function isReboardSuppressed(
  handover: FerryHandoverState | null | undefined,
  terminalId?: string,
  terminalName?: string,
): boolean {
  if (!handover || handover.elapsed >= handover.noticeDuration) return false;
  if (isHandoverCameraActive(handover)) return true;
  if (terminalId && handover.pierId && handover.pierId === terminalId) return true;
  if (terminalName && handover.pierName && handover.pierName === terminalName) return true;
  return false;
}

/**
 * Advances `player.ferryHandover` by `dt` seconds and returns the camera's
 * blended follow target. Clears `player.ferryHandover` once the full notice
 * duration has elapsed.
 */
export function cameraHandoverTarget(
  player: HandoverTargetInput,
  dt: number,
  reducedMotion = false,
): HandoverCameraTarget {
  const handover = player.ferryHandover;
  if (!handover) return player;
  const seconds = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
  handover.elapsed += seconds;

  if (handover.elapsed >= handover.noticeDuration) {
    player.ferryHandover = null;
    return player;
  }

  if (reducedMotion || handover.cameraDuration <= 0 || handover.elapsed >= handover.cameraDuration) {
    return player;
  }

  const blend = smoothstep01(handover.elapsed / handover.cameraDuration);
  return {
    x: handover.fromX + (player.x - handover.fromX) * blend,
    y: handover.fromY + (player.y - handover.fromY) * blend,
    angle: lerpAngle(handover.fromAngle, player.angle, blend),
    // Ease speed from entrySpeed to live bike speed so camera lookahead /
    // speedZoomScale do not pump abruptly at the moment of docking.
    speed: handover.entrySpeed + (player.speed - handover.entrySpeed) * blend,
    maxSpeed: player.maxSpeed,
  };
}

/**
 * Presentation state for the brief post-docking confirmation banner, or null
 * once the notice has finished fading out.
 */
export function handoverNoticeState(
  handover: FerryHandoverState | null | undefined,
): HandoverNoticeView | null {
  if (!handover || handover.elapsed >= handover.noticeDuration) return null;
  const hold = Math.max(0, handover.noticeDuration - HANDOVER_NOTICE_FADE_S);
  const alpha = handover.elapsed <= hold
    ? 1
    : clamp01(1 - (handover.elapsed - hold) / Math.max(1e-6, handover.noticeDuration - hold));
  if (alpha <= 0) return null;
  const title = handover.pierName
    ? `Docked at ${handover.pierName}`
    : handover.vessel === 'boat'
      ? 'Landed ashore'
      : 'Ferry docked';
  return {
    title,
    subtitle: 'Back on your bike',
    alpha,
  };
}
