import { alongPath, deckPoint, glideProgress, pathLength, rampPath } from './deck';
import type { Point, VesselKind } from './network';

/**
 * The change between bike and vessel, both ways (2026-12-22: boarding was a 9 to 46 m jump in one frame, and the bike
 * and the vessel swapped by one vanishing as the other appeared).
 *
 * The physics changes over at once; what is drawn does not. For the length of the glide the rider's drawn pose
 * (`ferryRiderPose`) runs along a path between the quay and the deck, over the vessel's ramp, and the camera, the
 * first-person eye and the bike all use that one pose. Until the rider is nearly across, the physics waits
 * (`handoverHolds`): the vessel does not leave without its rider, and the bike does not ride off unseen.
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

/** Share of the glide for which the vessel waits for a rider coming aboard, and the bike on the quay for one riding off. */
export const BOARD_HOLD = 0.8;
export const LAND_HOLD = 0.5;
/** The physics never waits longer than this by the clock (s), whatever the view does. */
export const HOLD_MAX_S = 4;
/** Farther than this (px, 100 m) is a jump by a test or a script, not a rider crossing a ramp. */
export const HANDOVER_REACH = 300;

/** Seconds the camera takes over a landing of `distancePx`. */
export function handoverCameraDuration(distancePx: number): number {
  if (!Number.isFinite(distancePx)) return HANDOVER_CAMERA_DURATION_S;
  return Math.min(HANDOVER_CAMERA_MAX_S, Math.max(HANDOVER_CAMERA_DURATION_S, distancePx / HANDOVER_CAMERA_SPEED));
}

/** A rider this far from where they landed (px, 15 m) has left the pier and may board again. */
export const REBOARD_LEAVE = 45;
/** ... as has one going slower than this (px/s, half the least roll-off speed) after REBOARD_HOLD_S: turning back is a choice. */
export const REBOARD_SLOW_SPEED = 22;
export const REBOARD_HOLD_S = 1.8;
/** ... and nobody waits longer than this (s). */
export const REBOARD_MAX_S = 10;

/** Where the bike came ashore, kept until it has left the pier (FerryPlayer.ferryLanding). */
export interface FerryLanding extends Point { atS: number }

/** Whether a bike just landed may not board yet: held forward at the quay it went straight back on the ferry. */
export function landingHoldsBoarding(landing: FerryLanding | null | undefined, player: Point & { speed: number }, nowS: number): boolean {
  if (!landing) return false;
  const waited = nowS - landing.atS;
  if (Math.hypot(player.x - landing.x, player.y - landing.y) > REBOARD_LEAVE || waited > REBOARD_MAX_S) return false;
  return waited < REBOARD_HOLD_S || Math.abs(player.speed) > REBOARD_SLOW_SPEED;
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
  /** Riding onto the vessel or off it. */
  readonly kind: 'board' | 'land';
  /** Landing: where the vessel comes to lie, whose ramp the rider crosses. Null when boarding (the live vessel's). */
  readonly berth: HandoverPose | null;
  /** Boarding: where the vessel lay (vesselScene.ts eases it to its berth). */
  readonly vesselFrom: HandoverPose | null;
  /** Seconds for which the physics waits for the rider. */
  readonly holdS: number;
  /** When it began (performance clock, s): a view that stops stepping never holds the ride for long. */
  readonly atS: number;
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
  ferryOrigin?: unknown;
  ferryVessel?: VesselKind;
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
    kind?: 'board' | 'land';
    berth?: HandoverPose | null;
    vesselFrom?: HandoverPose | null;
  },
): FerryHandoverState {
  const kind = opts.kind ?? 'land';
  const cameraDuration = opts.cameraDuration ?? HANDOVER_CAMERA_DURATION_S;
  return {
    kind,
    berth: opts.berth ?? null,
    vesselFrom: opts.vesselFrom ?? null,
    holdS: cameraDuration * (kind === 'board' ? BOARD_HOLD : LAND_HOLD),
    atS: performance.now() / 1000,
    fromX: from.x,
    fromY: from.y,
    fromAngle: from.angle,
    pierId: opts.pierId ?? '',
    pierName: opts.pierName,
    vessel: opts.vessel,
    entrySpeed: Number.isFinite(opts.entrySpeed) ? Math.max(0, opts.entrySpeed) : 0,
    rollSpeed: Number.isFinite(opts.rollSpeed) ? Math.max(0, opts.rollSpeed) : 0,
    elapsed: 0,
    cameraDuration,
    noticeDuration: opts.noticeDuration ?? Math.max(HANDOVER_NOTICE_DURATION_S, (opts.cameraDuration ?? 0) + HANDOVER_NOTICE_FADE_S),
  };
}

/** True while the camera glide from the docking berth to the bike is still running. */
export function isHandoverCameraActive(handover: FerryHandoverState | null | undefined): boolean {
  return !!handover && handover.cameraDuration > 0 && handover.elapsed < handover.cameraDuration;
}

/** Whether the physics waits this step for the rider to cross the ramp. Only once the view has begun the glide. */
export function handoverHolds(handover: FerryHandoverState | null | undefined, nowS: number): boolean {
  return !!handover && handover.elapsed > 0 && handover.elapsed < handover.holdS && nowS - handover.atS < HOLD_MAX_S;
}

export interface RiderPose extends HandoverPose {
  speed: number;
  /** How much the vessel carries the rider: 1 on its deck, 0 on the ground. */
  aboard: number;
}

/**
 * Where the rider is drawn: the bike, and the first-person eye. On the bike, the bike; aboard, a place on the deck;
 * in between, along the curve over the ramp. Pure: `cameraHandoverTarget` moves the clock.
 */
export function ferryRiderPose(player: HandoverTargetInput): RiderPose {
  const aboard = !!player.ferryOrigin;
  const spot = aboard ? deckPoint(player, player.ferryVessel ?? 'ferry') : player;
  const h = player.ferryHandover;
  if (!isHandoverCameraActive(h)) return { x: spot.x, y: spot.y, angle: player.angle, speed: player.speed, aboard: aboard ? 1 : 0 };
  const from = { x: h!.fromX, y: h!.fromY }, boarding = h!.kind === 'board';
  const vessel = boarding ? player : h!.berth;
  let path = vessel ? rampPath(vessel, h!.vessel, boarding ? from : player) : [player, from];
  if (!boarding) path = [...path].reverse();
  // The ferry still slides on a little under the rider who leaves it: begin where they stood.
  if (!boarding) path = [from, ...path.slice(1)];
  const length = pathLength(path), u = clamp01(h!.elapsed / h!.cameraDuration);
  const t = glideProgress(u, vessel && length > 1 ? h!.entrySpeed * h!.cameraDuration / length : 0);
  const at = alongPath(path, t);
  // Boarding, look along the path and so down the deck. Landing, turn evenly to the street, and lean to the path only
  // while it runs much the same way: round a ferry lying along the quay it doubles back, and the view would whip.
  const steer = vessel && h!.vessel === 'ferry';
  const even = lerpAngle(h!.fromAngle, player.angle, smoothstep01(u));
  const off = Math.atan2(Math.sin(at.angle - even), Math.cos(at.angle - even));
  const angle = !steer ? even
    : boarding ? lerpAngle(lerpAngle(h!.fromAngle, at.angle, smoothstep01(u / 0.4)), player.angle, smoothstep01((u - 0.5) / 0.5))
      : even + off * 0.5 * Math.max(0, 1 - Math.abs(off) / 1.2) * Math.sin(Math.PI * u);
  return { x: at.x, y: at.y, angle, speed: h!.entrySpeed + (player.speed - h!.entrySpeed) * t, aboard: boarding ? t : 1 - t };
}

/**
 * Advances `player.ferryHandover` by `dt` seconds and returns what the camera follows: the drawn rider, and from
 * outside (`firstPerson` false) the middle of the vessel while it carries them. Clears `player.ferryHandover` once the
 * full notice duration has elapsed.
 */
export function cameraHandoverTarget(
  player: HandoverTargetInput,
  dt: number,
  reducedMotion = false,
  firstPerson = false,
): HandoverCameraTarget {
  const handover = player.ferryHandover;
  if (handover) {
    const seconds = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
    handover.elapsed += reducedMotion ? Math.max(seconds, handover.cameraDuration) : seconds;
    if (handover.elapsed >= handover.noticeDuration) player.ferryHandover = null;
  }
  const gliding = isHandoverCameraActive(player.ferryHandover);
  if (!gliding && !(firstPerson && player.ferryOrigin)) return player;
  const rider = ferryRiderPose(player);
  if (firstPerson) return { ...rider, maxSpeed: player.maxSpeed };
  const spot = player.ferryOrigin ? deckPoint(player, player.ferryVessel ?? 'ferry') : null;
  // A landing began at the middle of the vessel (fromX/Y is the deck place): ease that offset out as well.
  const off = spot ? { x: player.x - spot.x, y: player.y - spot.y } : deckOffset(handover!);
  return { x: rider.x + off.x * rider.aboard, y: rider.y + off.y * rider.aboard, angle: rider.angle, speed: rider.speed, maxSpeed: player.maxSpeed };
}

/** From a landing's place on the deck back to the middle of the vessel. */
function deckOffset(h: FerryHandoverState): Point {
  if (!h.berth) return { x: 0, y: 0 };
  const spot = deckPoint({ x: 0, y: 0, angle: h.fromAngle }, h.vessel);
  return { x: -spot.x, y: -spot.y };
}

/**
 * Presentation state for the brief post-docking confirmation banner, or null
 * once the notice has finished fading out.
 */
export function handoverNoticeState(
  handover: FerryHandoverState | null | undefined,
): HandoverNoticeView | null {
  if (!handover || handover.kind === 'board' || handover.elapsed >= handover.noticeDuration) return null;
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
