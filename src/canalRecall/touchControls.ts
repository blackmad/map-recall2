// On-screen driving controls for touch.
//
// What this replaces: an invisible scheme where the left half of the screen
// steered *and* applied throttle, the right half was gas above / brake below,
// and a double-tap on the right was the handbrake. Nothing was drawn, so the
// only way to learn it was a hint card; and because "touch anywhere on the left
// to steer" overlapped the camera-pan drag, panning the map also drove the boat.
//
// What it is now: one visible control zone (still called the "d-pad" in the
// layout code, since the HUD budgets around its rectangle) that hosts an analog
// thumbstick — see below. One zone keeps a thumb free, keeps the middle of the
// screen — the driving corridor — clear, and gives the pan gesture somewhere
// unambiguous to live: a touch that starts outside the zone pans the camera.

import type { Viewport } from './viewport.ts';
import { HUD_MAX_WIDTH_COMPACT, HUD_MAX_WIDTH_DESKTOP } from './viewport.ts';

export type DpadRect = { x: number; y: number; width: number; height: number };

export type StreetPadButton = 'left' | 'right' | 'back';
/** `back` is null until the bike has set off: a new rider sees two arrows and one line that says what they do. */
export type StreetPadRects = Readonly<{ left: DpadRect; right: DpadRect; back: DpadRect | null }>;

export type DpadLayout = {
  /** The box the controls take, in logical canvas units: the stick's square, or the box round the turn buttons. */
  bounds: DpadRect;
  /** Centre of the pad. */
  cx: number;
  cy: number;
  /** Width/height of one of the nine cells. */
  cell: number;
  /** The round turn buttons of street following (`viewport.streetPad`); null for the stick. */
  buttons: StreetPadRects | null;
};

export type DirectionKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';
export type DpadKeys = Record<DirectionKey, boolean>;

export type TouchPoint = { x: number; y: number };

const PAD_FRACTION = 0.42;
const PAD_MIN = 132;
const PAD_MAX = 190;
const PAD_MARGIN = 16;

/** Turn buttons of street following: round, a comfortable thumb wide. Turning round is rarer, so it is smaller. */
export const TURN_BUTTON = 76;
export const BACK_BUTTON = 52;
const BUTTON_GAP = 10;
/** The strip along the bottom of an upright phone where the fact card and the question stand; the thumbs rest above it. */
export const CARD_STRIP = 168;
/** A press this far outside a button still counts. */
const BUTTON_SLOP = 10;

type Band = { x: number; width: number; height: number };

function chromeBand(viewport: Viewport): Band {
  const maxWidth = viewport.mode === 'compact' ? HUD_MAX_WIDTH_COMPACT : HUD_MAX_WIDTH_DESKTOP;
  const width = Math.min(viewport.width, maxWidth);
  return {
    x: Math.round((viewport.width - width) / 2),
    width,
    height: viewport.height,
  };
}

/** No pad on a mouse-driven desktop: it would only cover the map. */
export function dpadLayout(viewport: Viewport, band: Band = chromeBand(viewport)): DpadLayout | null {
  if (!viewport.touch || viewport.mode !== 'compact') return null;
  if (viewport.streetPad) return turnButtonLayout(viewport, band);
  const size = Math.round(
    Math.min(PAD_MAX, Math.max(PAD_MIN, Math.min(band.width, band.height) * PAD_FRACTION)),
  );
  // Portrait is held one-handed, so the pad sits under the thumb in the middle
  // of the chrome band. Landscape is held with two hands at the edges of that
  // band — not the monitor bezels on a wide window.
  const cx = viewport.orientation === 'portrait'
    ? Math.round(band.x + band.width / 2)
    : Math.round(band.x + PAD_MARGIN + size / 2);
  const cy = Math.round(band.height - viewport.safeBottom - PAD_MARGIN - size / 2);
  return {
    bounds: { x: cx - size / 2, y: cy - size / 2, width: size, height: size },
    cx,
    cy,
    cell: size / 3,
    buttons: null,
  };
}

/**
 * The turn buttons. Upright, one at each side of the bike, just above the strip where the fact card and the question
 * stand (CARD_STRIP), so that a thumb never lands on a card and nothing moves when one comes up. Only a long story, whose card
 * is higher than the strip, lifts them. Turning round is small, above the right one. On its side the phone has cards along the right, so the three sit together at the
 * left hand.
 */
function turnButtonLayout(viewport: Viewport, band: Band): DpadLayout {
  const upright = viewport.orientation === 'portrait';
  const bottom = band.height - viewport.safeBottom - (upright ? Math.max(CARD_STRIP, (viewport.cardHeight ?? 0) - viewport.safeBottom) + BUTTON_GAP : PAD_MARGIN);
  const x = Math.round(band.x + PAD_MARGIN);
  const width = upright ? Math.round(band.width - PAD_MARGIN * 2) : TURN_BUTTON * 2 + BUTTON_GAP;
  const parked = !!viewport.parked;
  const height = TURN_BUTTON + (parked ? 0 : BUTTON_GAP + BACK_BUTTON);
  const y = Math.round(bottom - height);
  const turnY = Math.round(bottom - TURN_BUTTON);
  const cx = x + width / 2;
  return {
    bounds: { x, y, width, height },
    cx,
    cy: y + height / 2,
    cell: TURN_BUTTON / 3,
    buttons: {
      left: { x, y: turnY, width: TURN_BUTTON, height: TURN_BUTTON },
      right: { x: x + width - TURN_BUTTON, y: turnY, width: TURN_BUTTON, height: TURN_BUTTON },
      back: parked ? null : { x: upright ? x + width - (TURN_BUTTON + BACK_BUTTON) / 2 : cx - BACK_BUTTON / 2, y, width: BACK_BUTTON, height: BACK_BUTTON },
    },
  };
}

export function noKeys(): DpadKeys {
  return { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false };
}

/** How far a point lies outside a round button; negative inside it. */
function awayFrom(point: TouchPoint, rect: DpadRect): number {
  return Math.hypot(point.x - rect.x - rect.width / 2, point.y - rect.y - rect.height / 2) - rect.width / 2;
}

/** The button a press belongs to: the nearest one, so a thumb that wandered off its button still holds one. */
export function streetPadButtonAt(point: TouchPoint, layout: DpadLayout): StreetPadButton | null {
  if (!layout.buttons) return null;
  const { left, right, back } = layout.buttons;
  const side: StreetPadButton = awayFrom(point, right) < awayFrom(point, left) ? 'right' : 'left';
  return back && awayFrom(point, back) < awayFrom(point, layout.buttons[side]!) ? 'back' : side;
}

export function isInsideDpad(point: TouchPoint, layout: DpadLayout | null): boolean {
  if (!layout) return false;
  // The map between the turn buttons is still the map: it can be tapped and dragged.
  if (layout.buttons) return Object.values(layout.buttons).some(rect => !!rect && awayFrom(point, rect) <= BUTTON_SLOP);
  const { x, y, width, height } = layout.bounds;
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
}

// ---------------------------------------------------------------------------
// Analog thumbstick.
//
// The d-pad above was binary and had three faults that together made phones
// feel undriveable:
//   * auto-throttle held ArrowUp, so in absolute mode "right" was really
//     right+up and resolved to north-east — due east/west was unreachable;
//   * absolute headings were world compass angles while the default camera
//     turns with the vehicle, so "right" on the pad was not right on screen;
//   * a thumb that slid off the 160px pad dropped every key mid-turn.
//
// The stick keeps the pad's rectangle as its *activation zone* (so the HUD
// layout budget is unchanged), floats its origin under wherever the thumb
// lands, and keeps the touch captured until it lifts. Directions are screen
// directions; the player converts them to world angles through the camera.
// ---------------------------------------------------------------------------

/** Fraction of full deflection ignored around the origin. */
export const STICK_DEAD_ZONE = 0.18;
/** Relative mode cruises below top speed so junction turns are makeable. */
export const STICK_CRUISE_FRACTION = 0.62;
/** Absolute mode: how fast the heading swings to the pointed direction. */
export const ABSOLUTE_TURN_RATE = 5.5; // rad/s
/** Absolute mode: follow the road when the pointed direction is this close. */
export const ROAD_ASSIST_TOLERANCE = (55 * Math.PI) / 180;

export type StickVector = {
  /** Screen-space deflection after the dead zone, each in -1..1. */
  x: number;
  y: number;
  /** 0..1 after the dead zone. */
  magnitude: number;
  /** Screen angle of the deflection: 0 is right, +π/2 is down. */
  screenAngle: number;
};

export type StickView = {
  origin: TouchPoint;
  point: TouchPoint;
  radius: number;
  vector: StickVector | null;
};

/** Thumb travel for full deflection, sized from the zone. */
export function stickRadius(layout: DpadLayout): number {
  return Math.round(Math.min(64, Math.max(46, layout.bounds.width * 0.34)));
}

/** Deflection of a captured thumb, or null inside the dead zone. The point may
 *  be anywhere on screen: past the rim it simply reads as full deflection. */
export function stickVector(origin: TouchPoint, point: TouchPoint, radius: number): StickVector | null {
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  const raw = Math.min(1, Math.hypot(dx, dy) / Math.max(1, radius));
  if (raw <= STICK_DEAD_ZONE) return null;
  const magnitude = (raw - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE);
  const screenAngle = Math.atan2(dy, dx);
  return { x: Math.cos(screenAngle) * magnitude, y: Math.sin(screenAngle) * magnitude, magnitude, screenAngle };
}

export type RelativeCommand = {
  /** Analog steer, -1 (left) .. 1 (right). */
  steer: number;
  /** 0..1 brake. */
  brake: number;
  /** Target speed as a fraction of max speed (0 while braking). */
  speedFraction: number;
  /** Pulled straight back hard: brake, and once slow, turn round. */
  turnAround: boolean;
  /** Held hard sideways without pushing forward: when nearly stopped, swing
   *  on the spot this way (-1 left .. 1 right) instead of rolling forward. */
  pivot: number;
};

/** A hard turn slows to this fraction of the cruise, like a cyclist turning
 *  in a narrow street. At cruise speed a full-lock turn reached the kerb before
 *  it passed 90°, and the road guard eased it straight again. */
export const HARD_TURN_SPEED_SCALE = 0.3;
/** Below this speed (px/s) a held "turn around" swings the bike 180°. */
export const TURN_AROUND_MAX_SPEED = 30;
/** How quickly the bike swings round on the spot, rad/s (~0.6 s for 180°). */
export const TURN_AROUND_RATE = 5.5;
/** Pivot on the spot at full sideways lock, rad/s (~1 s for 180°). Slower
 *  than a turn-around so the rider can stop on the heading they want. */
export const PIVOT_RATE = 3.2;
/** Sideways past this steer, with less forward push than PIVOT_MAX_FORWARD,
 *  asks for a pivot. Stuck against a kerb, the hard-turn cruise still rolled
 *  the bike forward into it, and the road guard straightened it again (user
 *  report 2026-09-29, "because turning also tries to go forward"). */
export const PIVOT_MIN_STEER = 0.7;
export const PIVOT_MAX_FORWARD = 0.25;

/** Absolute mode: slow down while the heading is far from where the stick
 *  points, so turning back along the street happens in place rather than as
 *  a wide arc into the kerb. 1 when aligned, down to 0.15 past 100°. */
export function alignmentSpeedScale(headingError: number): number {
  const error = Math.abs(normalizeAngle(headingError));
  const from = (45 * Math.PI) / 180;
  const to = (100 * Math.PI) / 180;
  if (error <= from) return 1;
  if (error >= to) return 0.15;
  return 1 - 0.85 * ((error - from) / (to - from));
}

/** The heading a turn-around swings to: straight back, snapped onto the
 *  street when there is one. */
export function turnAroundHeading(angle: number, roadAngle: number | null | undefined): number {
  return assistedHeading(normalizeAngle(angle + Math.PI), roadAngle);
}

/** Relative (car-style) steering from a held stick. Holding the stick at all
 *  means "drive": it cruises, sideways steers in proportion, pulling back
 *  brakes, pushing forward runs at full speed. Hard sideways also carries a
 *  pivot, which the player uses only when nearly stopped: moving, it arcs. */
export function relativeCommand(vector: StickVector | null): RelativeCommand {
  if (!vector) return { steer: 0, brake: 0, speedFraction: STICK_CRUISE_FRACTION, turnAround: false, pivot: 0 };
  // A gentle curve: small deflections make fine corrections, the rim is full lock.
  const steer = Math.sign(vector.x) * Math.min(1, Math.abs(vector.x) ** 0.8 * 1.15);
  const back = vector.y;
  if (back > 0.45 && back > Math.abs(vector.x) * 0.8) {
    // Straight back and hard is "turn round", not reverse: a bike does not
    // back down a street, and reversing in circles was all it used to do.
    const turnAround = back > 0.75 && Math.abs(vector.x) < 0.45;
    return { steer: turnAround ? 0 : steer, brake: Math.min(1, (back - 0.45) / 0.35), speedFraction: 0, turnAround, pivot: 0 };
  }
  const forward = Math.max(0, -vector.y);
  let speedFraction = STICK_CRUISE_FRACTION + (1 - STICK_CRUISE_FRACTION) * Math.min(1, forward / 0.8);
  // Ease off as the turn tightens: full speed to half lock, a crawl at full lock.
  const lock = Math.max(0, (Math.abs(steer) - 0.5) / 0.5);
  speedFraction *= 1 - (1 - HARD_TURN_SPEED_SCALE) * lock;
  const pivot = Math.abs(steer) > PIVOT_MIN_STEER && forward < PIVOT_MAX_FORWARD ? steer : 0;
  return { steer, brake: 0, speedFraction, turnAround: false, pivot };
}

export type AbsoluteCommand = {
  /** World heading to steer toward. */
  targetAngle: number;
  /** Target speed as a fraction of max speed. */
  speedFraction: number;
};

/** A screen direction converted into a world heading. `cameraRotation` is the
 *  rotation the camera applies (world = screen rotated by it), so pointing
 *  right means screen-right whether the map is north-up or turned. */
export function screenToWorldAngle(screenAngle: number, cameraRotation: number): number {
  return normalizeAngle(screenAngle + cameraRotation);
}

export function absoluteCommand(vector: StickVector | null, cameraRotation: number): AbsoluteCommand | null {
  if (!vector) return null;
  return {
    targetAngle: screenToWorldAngle(vector.screenAngle, cameraRotation),
    speedFraction: 0.35 + 0.65 * vector.magnitude,
  };
}

/** Keyboard arrows in absolute mode, as a screen angle. Null when nothing (or
 *  two cancelling keys) is held. Pure horizontal is exactly 0 or π. */
export function keysScreenAngle(keys: DpadKeys): number | null {
  const horizontal = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  const vertical = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  if (!horizontal && !vertical) return null;
  return Math.atan2(vertical, horizontal);
}

/** Pick the heading to actually drive: the road/canal tangent nearest to the
 *  pointed direction when it is within tolerance, else the pointed direction.
 *  So "push east" on a street running east-north-east follows the street
 *  instead of steering into the kerb. */
export function assistedHeading(
  targetAngle: number,
  roadAngle: number | null | undefined,
  tolerance: number = ROAD_ASSIST_TOLERANCE,
): number {
  if (roadAngle == null || !Number.isFinite(roadAngle)) return targetAngle;
  const forward = normalizeAngle(roadAngle - targetAngle);
  const backward = normalizeAngle(roadAngle + Math.PI - targetAngle);
  const delta = Math.abs(forward) <= Math.abs(backward) ? forward : backward;
  return Math.abs(delta) <= tolerance ? normalizeAngle(targetAngle + delta) : targetAngle;
}

/** Swing `current` toward `target` by at most `maxStep` radians. */
export function turnToward(current: number, target: number, maxStep: number): number {
  const delta = normalizeAngle(target - current);
  if (Math.abs(delta) <= maxStep) return target;
  return current + Math.sign(delta) * maxStep;
}

/** Throttle that holds a target speed without the lift-off braking a bang-bang
 *  controller would trigger every other frame. */
export function cruiseThrottle(speed: number, targetSpeed: number, maxSpeed: number): number {
  if (targetSpeed <= 0) return 0;
  const band = Math.max(1, maxSpeed * 0.12);
  return Math.max(0.05, Math.min(1, (targetSpeed - speed) / band + 0.35));
}

export function normalizeAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** One input source's driving levers (keyboard, stick, a future gamepad). */
export type DriveLevers = { throttle: number; brake: number; steer: number };

/**
 * Blend input sources by `max`, after slop-newyork's per-source input maps:
 * throttle and brake take the strongest source, steer the source with the
 * larger deflection (its sign kept). So a keyboard arrow held while a thumb
 * rests on the stick still steers, instead of the stick silently winning.
 */
export function blendDriveLevers(...sources: ReadonlyArray<DriveLevers | null | undefined>): DriveLevers {
  const out: DriveLevers = { throttle: 0, brake: 0, steer: 0 };
  for (const source of sources) {
    if (!source) continue;
    out.throttle = Math.max(out.throttle, source.throttle || 0);
    out.brake = Math.max(out.brake, source.brake || 0);
    if (Math.abs(source.steer || 0) > Math.abs(out.steer)) out.steer = source.steer;
  }
  return out;
}
