// The rider's own bike in the first-person view (David 2026-12-11: "a bike HUD to make first person slightly less
// weird"). Handlebars with grips, stem, bell, head tube, the fork with its front carrier, lamp and the top of the front
// wheel under its mudguard: the player's omafiets (omafiets-runtime.glb colours), drawn in its own small scene after
// the world (engine/bikeHudLayer.ts), so the world never clips into it.
//
// Everything here is plain maths: the geometry as flat arrays, the layout from the lens, and the motion (steer, lean,
// bob) eased per frame. The layer only turns these numbers into three.js objects.
//
// Frames. "Body" space is the rider's level frame: x right, y up, -z along the bike's heading, the eye at the origin.
// The bike is modelled in metres where it really is (bars 0.75 m under the eye, 0.45 m ahead); at 65 deg that is
// ~59 deg below the horizon, out of frame, so the whole rig is turned up about the eye's x axis ("lift") until the
// bar centre sits at BIKE_HUD_BAR_NDC_Y, and scaled about the bar centre to the width the screen affords. Turning
// about the eye keeps the rider's own view of the bike (seen from above, wheel ahead of the bars), just higher.
// The render camera sits at the eye with the head's look (base look-down plus the drag look) on top, so a head turn
// swings the view while the bars keep pointing along the heading.

import { bikeLeanFromTurn } from '../drive/steerModel';

export type V3 = [number, number, number];

/** `?bikeHud=0` turns the first-person bike off (and `window.__canalRecallBikeHud = false`). Default on. */
export function bikeHudFromQuery(search: string, global?: unknown): boolean {
  if (global === false) return false;
  try { return new URLSearchParams(search).get('bikeHud') !== '0'; } catch { return true; }
}

// ---- layout ----

/** The bar centre (stem clamp) from the eye, metres, in body space: 0.7 m down, 0.55 m ahead. */
export const BIKE_HUD_BAR_FROM_EYE: V3 = [0, -0.7, -0.55];
/** A grip's outer end in bike space (bikeHudGeometry), metres. */
export const BIKE_HUD_GRIP_END: V3 = [0.3, 0.042, 0.19];
/** Where the bar centre (stem clamp) lands on screen, NDC y (-1 bottom): ~76 % down the frame. */
export const BIKE_HUD_BAR_NDC_Y = -0.52;
/** Grip end to grip end as a share of the frame height on a wide screen ... */
export const BIKE_HUD_SPAN_OF_HEIGHT = 0.75;
/** ... and at most this half-width in NDC (portrait: the grips stay inside the frame). */
export const BIKE_HUD_MAX_GRIP_NDC_X = 0.84;
/**
 * The rig sits this many times further from the eye than a real bike's bars (and is scaled up to match): the same
 * picture with less perspective, so the near grips do not drop out of the bottom of a wide frame.
 */
export const BIKE_HUD_PUSH = 2;
/** The base look-down the body camera keeps (fpsCamera.ts FPS_LOOK_DOWN_DEG). */
export const BIKE_HUD_BASE_LOOK_DOWN_DEG = 5;

export interface BikeHudLayout {
  /** Rotation of the whole rig about the eye's x axis, radians (+ lifts it toward the horizon). */
  liftRad: number;
  /** The bar centre from the eye before the lift, metres (BIKE_HUD_BAR_FROM_EYE pushed out by BIKE_HUD_PUSH). */
  anchor: V3;
  /** Uniform scale about the bar centre. */
  scale: number;
  /** The right grip end on screen, NDC (for checks). */
  grip: [number, number];
}

const DEG = Math.PI / 180;

/** A bike-space point on screen for a layout (steer, lean and bob at rest). */
export function projectBike(p: V3 | readonly number[], l: Pick<BikeHudLayout, 'liftRad' | 'anchor' | 'scale'>, vfovDeg: number, aspect: number, lookDownDeg = BIKE_HUD_BASE_LOOK_DOWN_DEG, lookYawDeg = 0): [number, number] {
  const q: V3 = [l.anchor[0] + p[0] * l.scale, l.anchor[1] + p[1] * l.scale, l.anchor[2] + p[2] * l.scale];
  return projectBody(liftPoint(q, l.liftRad), vfovDeg, aspect, lookDownDeg, lookYawDeg);
}

/**
 * The rig's lift and scale for a vertical fov (deg) and aspect (w/h): the bar centre at BIKE_HUD_BAR_NDC_Y, the grip
 * ends BIKE_HUD_SPAN_OF_HEIGHT of the frame height apart (inside BIKE_HUD_MAX_GRIP_NDC_X), so the bars read the same
 * on any screen and lens.
 */
export function bikeHudLayout(vfovDeg: number, aspect: number, baseLookDownDeg = BIKE_HUD_BASE_LOOK_DOWN_DEG): BikeHudLayout {
  const t = Math.tan((vfovDeg * DEG) / 2), a = Math.max(0.2, aspect);
  const anchor: V3 = [BIKE_HUD_BAR_FROM_EYE[0] * BIKE_HUD_PUSH, BIKE_HUD_BAR_FROM_EYE[1] * BIKE_HUD_PUSH, BIKE_HUD_BAR_FROM_EYE[2] * BIKE_HUD_PUSH];
  const real = Math.atan2(-anchor[1], -anchor[2]); // bar centre below the horizon, rad
  const wanted = baseLookDownDeg * DEG + Math.atan(-BIKE_HUD_BAR_NDC_Y * t);
  const liftRad = real - wanted;
  const gx = Math.min(BIKE_HUD_MAX_GRIP_NDC_X, BIKE_HUD_SPAN_OF_HEIGHT / a);
  // The grip's x grows with the scale (monotonic over this range): bisect.
  let lo = 0.05, hi = 6;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (projectBike(BIKE_HUD_GRIP_END, { liftRad, anchor, scale: mid }, vfovDeg, a, baseLookDownDeg)[0] < gx) lo = mid; else hi = mid;
  }
  const scale = (lo + hi) / 2;
  return { liftRad, anchor, scale, grip: projectBike(BIKE_HUD_GRIP_END, { liftRad, anchor, scale }, vfovDeg, a, baseLookDownDeg) };
}

/** Rotate a body-space point about the eye's x axis by `rad` (the lift). */
export function liftPoint(p: V3, rad: number): V3 {
  const c = Math.cos(rad), s = Math.sin(rad);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
}

/** A body-space point on screen (NDC) through a camera at the eye looking `lookDownDeg` below the heading. */
export function projectBody(p: V3, vfovDeg: number, aspect: number, lookDownDeg = BIKE_HUD_BASE_LOOK_DOWN_DEG, lookYawDeg = 0): [number, number] {
  // Into camera space: undo yaw (about y), then pitch (about x).
  const y0 = -lookYawDeg * DEG, cy = Math.cos(y0), sy = Math.sin(y0);
  const x1 = p[0] * cy - p[2] * sy, z1 = p[0] * sy + p[2] * cy;
  const q = liftPoint([x1, p[1], z1], lookDownDeg * DEG);
  const t = Math.tan((vfovDeg * DEG) / 2);
  return [q[0] / (-q[2] * t * aspect), q[1] / (-q[2] * t)];
}

/** A vector east/north/up into body space for a heading bearing (deg, clockwise from north). */
export function enuToBody(v: V3 | readonly number[], bearingDeg: number): V3 {
  const b = bearingDeg * DEG, fx = Math.sin(b), fy = Math.cos(b);
  const right = v[0] * fy - v[1] * fx, forward = v[0] * fx + v[1] * fy;
  return [right, v[2], -forward];
}

// ---- motion ----

/** The bars' steering lock at full input, rad (player-vehicles-source.js MAX_STEER is 0.42; a little less at the eye). */
export const BIKE_HUD_MAX_STEER = 0.32;
/** Ease time constants, seconds. */
export const BIKE_HUD_STEER_TAU_S = 0.12;
export const BIKE_HUD_LEAN_TAU_S = 0.25;
/** The share of the bike's lean the bars show (the eye leans with the rider). */
export const BIKE_HUD_LEAN_SHARE = 0.55;
/** The bars' share of the head bob, opposite to the eye (bars on the bike, eye on a body that bobs over it). */
export const BIKE_HUD_BOB_SHARE = 0.6;

export interface BikeHudMotion { steer: number; lean: number; bobM: number; headingRad: number | null }
export const BIKE_HUD_REST: BikeHudMotion = { steer: 0, lean: 0, bobM: 0, headingRad: null };

export interface BikeHudInput {
  /** player.steerInput: -1 left .. +1 right. */
  steerInput: number;
  /** player speed, px/s (the game's units, as bikeLeanFromTurn takes). */
  speedPxS: number;
  /** player.angle, rad (the heading; its rate is the yaw rate). */
  headingRad: number;
  /** The eye's bob this frame, metres (0 without `?bob=1`). */
  bobM: number;
  dtS: number;
}

const ease = (from: number, to: number, dtS: number, tau: number) => (dtS > 0 ? from + (to - from) * (1 - Math.exp(-dtS / tau)) : from);

/**
 * One frame of the bars' motion. Steer follows the input (bounded, eased; a held key at rest still turns the bars,
 * as a real bike's do); lean follows the turn actually made (steerModel bikeLeanFromTurn) and is zero at rest; bob
 * follows the eye's bob, scaled.
 */
export function stepBikeHudMotion(m: BikeHudMotion, input: BikeHudInput): BikeHudMotion {
  const dt = Math.max(0, Math.min(0.25, input.dtS || 0));
  const steerTarget = -Math.max(-1, Math.min(1, input.steerInput || 0)) * BIKE_HUD_MAX_STEER;
  let leanTarget = 0;
  if (m.headingRad != null && dt > 0) {
    let turned = input.headingRad - m.headingRad;
    turned = Math.atan2(Math.sin(turned), Math.cos(turned));
    leanTarget = bikeLeanFromTurn(input.speedPxS, turned / dt) * BIKE_HUD_LEAN_SHARE;
  }
  const settle = (v: number) => (Math.abs(v) < 1e-4 ? 0 : v);
  return {
    steer: settle(ease(m.steer, steerTarget, dt, BIKE_HUD_STEER_TAU_S)),
    lean: settle(ease(m.lean, leanTarget, dt, BIKE_HUD_LEAN_TAU_S)),
    bobM: input.bobM ? -input.bobM * BIKE_HUD_BOB_SHARE : 0,
    headingRad: Number.isFinite(input.headingRad) ? input.headingRad : m.headingRad,
  };
}

/** Whether the bars are still moving toward their target (the layer asks for another frame while so). */
export function bikeHudMoving(m: BikeHudMotion, input: Pick<BikeHudInput, 'steerInput'>): boolean {
  const steerTarget = -Math.max(-1, Math.min(1, input.steerInput || 0)) * BIKE_HUD_MAX_STEER;
  return Math.abs(m.steer - steerTarget) > 1e-3 || Math.abs(m.lean) > 1e-3;
}

// ---- geometry ----

/** Linear colours from the omafiets GLB materials (OmaFrame, OmaChrome, OmaBlack ...). */
export const BIKE_HUD_COLOURS = {
  frame: [0.12, 0.28, 0.2] as V3,
  chrome: [0.7, 0.72, 0.75] as V3,
  black: [0.06, 0.06, 0.07] as V3,
  tyre: [0.05, 0.05, 0.05] as V3,
  lens: [1.0, 0.95, 0.75] as V3,
};

/** The steering axis through the bar centre (head tube direction, up and back toward the rider), unit, bike space. */
export const BIKE_HUD_STEER_AXIS: V3 = (() => { const v: V3 = [0, 0.94, 0.34]; const l = Math.hypot(...v); return [0, v[1] / l, v[2] / l]; })();

export interface MeshArrays { positions: number[]; normals: number[]; colors: number[] }
const newArrays = (): MeshArrays => ({ positions: [], normals: [], colors: [] });

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function tri(m: MeshArrays, a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, col: V3): void {
  m.positions.push(...a, ...b, ...c);
  m.normals.push(...na, ...nb, ...nc);
  m.colors.push(...col, ...col, ...col);
}

/**
 * A tube along a polyline, one continuous skin (smooth sides, no caps: the ends sit in other parts or off screen).
 * Each path point gets one ring, shared by the segments on either side and mitred into the plane that halves the
 * bend, and the ring frame is carried along the path (parallel transport), so a bend has no gap or twist at its joint.
 */
export function tube(m: MeshArrays, path: V3[], r: number, col: V3, sides = 6): void {
  if (path.length < 2) return;
  const dirs: V3[] = [];
  for (let i = 0; i + 1 < path.length; i++) dirs.push(norm(sub(path[i + 1], path[i])));
  const d0 = dirs[0], ref: V3 = Math.abs(d0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = norm(cross(d0, ref));
  const rings: Array<{ p: V3[]; n: V3[] }> = [];
  for (let i = 0; i < path.length; i++) {
    const din = dirs[Math.max(0, i - 1)], dout = dirs[Math.min(dirs.length - 1, i)];
    u = norm(sub(u, mul(din, u[0] * din[0] + u[1] * din[1] + u[2] * din[2]))); // carried onto the incoming segment
    const v = cross(din, u);
    const t = norm(add(din, dout)), dt = din[0] * t[0] + din[1] * t[1] + din[2] * t[2];
    const p: V3[] = [], n: V3[] = [];
    for (let k = 0; k <= sides; k++) {
      const a = ((k % sides) / sides) * Math.PI * 2, o = add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r));
      // Slide the ring point along the incoming segment onto the mitre plane (normal t).
      const ot = o[0] * t[0] + o[1] * t[1] + o[2] * t[2], q = sub(o, mul(din, ot / dt));
      p.push(add(path[i], q));
      n.push(norm(q));
    }
    rings.push({ p, n });
  }
  for (let i = 0; i + 1 < rings.length; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let k = 0; k < sides; k++) {
      // Counter-clockwise seen from outside (the layer draws front faces only).
      tri(m, A.p[k], B.p[k + 1], B.p[k], A.n[k], B.n[k + 1], B.n[k], col);
      tri(m, A.p[k], A.p[k + 1], B.p[k + 1], A.n[k], A.n[k + 1], B.n[k + 1], col);
    }
  }
}

/** A Catmull-Rom curve through `pts`, `per` steps per span (the ends kept), for bent tubes. */
export function smoothPath(pts: V3[], per: number): V3[] {
  const out: V3[] = [pts[0]];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 1; j <= per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map(k => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)) as V3);
    }
  }
  return out;
}

/** A closed tube end (a disc), facing `n`. */
export function disc(m: MeshArrays, c: V3, n: V3, r: number, col: V3, sides = 8): void {
  const dir = norm(n), ref: V3 = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm(cross(dir, ref)), v = cross(dir, u);
  for (let k = 0; k < sides; k++) {
    const t0 = (k / sides) * Math.PI * 2, t1 = ((k + 1) / sides) * Math.PI * 2;
    const p0 = add(c, add(mul(u, Math.cos(t0) * r), mul(v, Math.sin(t0) * r)));
    const p1 = add(c, add(mul(u, Math.cos(t1) * r), mul(v, Math.sin(t1) * r)));
    tri(m, c, p0, p1, dir, dir, dir, col);
  }
}

/** A dome (the bell): a half sphere of `r` on `c`, axis up. */
export function dome(m: MeshArrays, c: V3, r: number, col: V3, sides = 8, rings = 3): void {
  const at = (ri: number, k: number): V3 => {
    const phi = (ri / rings) * (Math.PI / 2), th = (k / sides) * Math.PI * 2;
    return [Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th)];
  };
  for (let ri = 0; ri < rings; ri++) {
    for (let k = 0; k < sides; k++) {
      const n00 = at(ri, k), n01 = at(ri, k + 1), n10 = at(ri + 1, k), n11 = at(ri + 1, k + 1);
      const p = (n: V3) => add(c, mul(n, r));
      tri(m, p(n00), p(n11), p(n01), n00, n11, n01, col);
      if (ri + 1 < rings) tri(m, p(n00), p(n10), p(n11), n00, n10, n11, col);
    }
  }
}

/** An arc of a circle in the bike's y/z plane (wheel, mudguard): points from `fromDeg` to `toDeg` (0 = forward, 90 = up). */
export function arc(centre: V3, r: number, fromDeg: number, toDeg: number, steps: number, x = 0): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (fromDeg + ((toDeg - fromDeg) * i) / steps) * DEG;
    out.push([centre[0] + x, centre[1] + Math.sin(a) * r, centre[2] - Math.cos(a) * r]);
  }
  return out;
}

/** A flat strip (the mudguard) along an arc in the y/z plane, `width` across x, normals outward from `centre`. */
export function strip(m: MeshArrays, centre: V3, r: number, fromDeg: number, toDeg: number, steps: number, width: number, col: V3): void {
  const pts = arc(centre, r, fromDeg, toDeg, steps);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const na = norm(sub(a, centre)), nb = norm(sub(b, centre));
    const h = width / 2;
    const a0: V3 = [-h, a[1], a[2]], a1: V3 = [h, a[1], a[2]], b0: V3 = [-h, b[1], b[2]], b1: V3 = [h, b[1], b[2]];
    tri(m, a0, b0, b1, na, nb, nb, col);
    tri(m, a0, b1, a1, na, nb, na, col);
  }
}

/**
 * The bike in bike space (metres, origin at the bar centre, x right, y up, -z forward). `steer`: the parts that turn
 * about BIKE_HUD_STEER_AXIS (bars, grips, bell, stem, fork, lamp, mudguard, tyre); `frame`: head tube and
 * the two tubes back toward the rider.
 */
export function bikeHudGeometry(): { steer: MeshArrays; frame: MeshArrays } {
  const C = BIKE_HUD_COLOURS, steer = newArrays(), frame = newArrays();
  const axis = BIKE_HUD_STEER_AXIS;
  const down = (k: number): V3 => mul(axis, -k);
  // Swept-back omafiets bars: one bent tube from grip to grip through the clamp (a short straight across it, then
  // forward-out and back to the grips), so there is no seam at the centre or the bends.
  const half: V3[] = [[0.1, 0.004, -0.01], [0.2, 0.02, 0.03], [0.26, 0.035, 0.08], [0.28, 0.04, 0.11], [0.29, 0.041, 0.15]];
  tube(steer, smoothPath([...half.map(([x, y, z]): V3 => [-x, y, z]).reverse(), [0, 0, -0.012], ...half], 3), 0.011, C.chrome, 8);
  for (const s of [-1, 1]) {
    // Grips over the bar ends, with a ferrule where the bar goes in.
    tube(steer, [[s * 0.28, 0.04, 0.1], [s * 0.3, 0.042, 0.19]], 0.019, C.black, 8);
    disc(steer, [s * 0.28, 0.04, 0.1], [s * -0.2, -0.04, -1], 0.019, C.black, 8);
    disc(steer, [s * 0.3, 0.042, 0.19], [s * 0.16, 0.02, 1], 0.019, C.black, 8);
  }
  // Stem clamp: a collar round the bar centre, closed at both ends.
  tube(steer, [[-0.028, 0.0005, -0.0115], [0.028, 0.0005, -0.0115]], 0.017, C.chrome, 8);
  disc(steer, [-0.028, 0.0005, -0.0115], [-1, 0, 0], 0.017, C.chrome, 8);
  disc(steer, [0.028, 0.0005, -0.0115], [1, 0, 0], 0.017, C.chrome, 8);
  // Bell on the left bar, near the grip.
  tube(steer, [[-0.2, 0.024, 0.035], [-0.2, 0.04, 0.035]], 0.006, C.chrome, 4);
  dome(steer, [-0.2, 0.038, 0.035], 0.027, C.chrome);
  disc(steer, [-0.2, 0.038, 0.035], [0, -1, 0], 0.027, C.chrome);
  // Stem: from the clamp down the steering axis into the head tube.
  tube(steer, [[0, 0, -0.012], down(0.17)], 0.014, C.chrome, 8);
  // Fork crown and legs (below the head tube), down to the front wheel.
  const crown = down(0.42);
  const wheelCentre: V3 = add(crown, [0, -0.44, -0.2]);
  // The crown bridges the legs under the head tube, so they do not hang loose.
  tube(steer, [add(crown, [-0.047, 0, 0]), add(crown, [0.047, 0, 0])], 0.016, C.frame, 6);
  for (const s of [-1, 1]) {
    disc(steer, add(crown, [s * 0.047, 0, 0]), [s, 0, 0], 0.016, C.frame, 6);
    tube(steer, [add(crown, [s * 0.035, 0.008, 0]), add(wheelCentre, [s * 0.04, 0, 0])], 0.012, C.frame, 6);
  }
  // Headlamp on the fork crown, facing forward (no front carrier: it hid the road ahead).
  const lamp: V3 = add(crown, [0, 0.01, -0.09]);
  tube(steer, [add(crown, [0, 0.01, -0.02]), add(lamp, [0, 0, 0.03])], 0.008, C.black, 4);
  tube(steer, [add(lamp, [0, 0, 0.04]), add(lamp, [0, 0, -0.03])], 0.032, C.chrome, 8);
  disc(steer, add(lamp, [0, 0, -0.03]), [0, 0, -1], 0.03, C.lens, 8);
  disc(steer, add(lamp, [0, 0, 0.04]), [0, 0, 1], 0.032, C.chrome, 8);
  // Mudguard and the top of the tyre under it.
  strip(steer, wheelCentre, 0.37, 20, 150, 10, 0.06, C.frame);
  tube(steer, arc(wheelCentre, 0.335, 25, 150, 10), 0.024, C.tyre, 5);
  // Frame: head tube around the stem, and the twin tubes toward the rider.
  tube(frame, [down(0.15), down(0.44)], 0.022, C.frame, 8);
  disc(frame, down(0.15), axis, 0.022, C.frame, 8);
  disc(frame, down(0.44), mul(axis, -1), 0.022, C.frame, 8);
  tube(frame, [down(0.2), [0, -0.42, 0.62]], 0.017, C.frame, 6);
  tube(frame, [down(0.38), [0, -0.78, 0.5]], 0.02, C.frame, 6);
  return { steer, frame };
}

/** Bags a crate holds, and where each stands in it (its foot, bike space). */
export const BIKE_HUD_BAGS: readonly V3[] = [[-0.075, -0.34, -0.15], [0.08, -0.34, -0.155], [-0.08, -0.34, -0.275], [0.075, -0.34, -0.28]];

/**
 * The delivery shift's cargo (game/deliveryRuntime.ts): a wooden crate on the front of the bike, turning with the
 * bars, and one paper bag of oliebollen (origin at its foot). Its rim stays under the bars' height, so the road ahead
 * is only covered by the bags themselves.
 */
export function bikeCargoGeometry(): { crate: MeshArrays; bag: MeshArrays } {
  const crate = newArrays(), bag = newArrays();
  const wood: V3 = [0.42, 0.24, 0.1], pale: V3 = [0.55, 0.34, 0.16];
  const quad = (m: MeshArrays, a: V3, b: V3, c: V3, d: V3, col: V3) => {
    const n = norm(cross(sub(b, a), sub(d, a)));
    tri(m, a, b, c, n, n, n, col); tri(m, a, c, d, n, n, n, col);
  };
  const box = (m: MeshArrays, [x0, y0, z0]: V3, [x1, y1, z1]: V3, col: V3) => {
    quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
    quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
    quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);
    quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
  };
  const X = 0.17, back = -0.08, front = -0.35, floor = -0.36, t = 0.012;
  box(crate, [-X, floor, front], [X, floor + t, back], wood);
  // Three slats a side with gaps, on corner posts.
  for (let i = 0; i < 3; i++) {
    const y0 = floor + 0.01 + i * 0.075, y1 = y0 + 0.058, col = i % 2 ? pale : wood;
    box(crate, [-X, y0, front - t], [X, y1, front], col);
    box(crate, [-X, y0, back], [X, y1, back + t], col);
    for (const s of [-1, 1]) box(crate, [s * X - t / 2, y0, front], [s * X + t / 2, y1, back], col);
  }
  for (const sx of [-1, 1]) for (const z of [front + 0.015, back - 0.015]) box(crate, [sx * (X - 0.018) - 0.012, floor, z - 0.012], [sx * (X - 0.018) + 0.012, -0.14, z + 0.012], pale);
  // The bag: an open paper sack, its mouth rolled back, oliebollen dusted with sugar on top.
  const paper: V3 = [0.8, 0.68, 0.47], inside: V3 = [0.6, 0.47, 0.28], w = 0.058, d = 0.046, h = 0.2;
  const ring = (y: number, k: number): V3[] => [[-w * k, y, d * k], [w * k, y, d * k], [w * k, y, -d * k], [-w * k, y, -d * k]];
  const rings = [ring(0, 0.92), ring(h * 0.55, 1.04), ring(h, 1), ring(h - 0.03, 1.16)];
  for (let r = 0; r + 1 < rings.length; r++) for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4;
    quad(bag, rings[r][k], rings[r][n], rings[r + 1][n], rings[r + 1][k], r === 2 ? inside : paper);
    // The rolled mouth is seen from both sides.
    if (r === 2) quad(bag, rings[r + 1][k], rings[r + 1][n], rings[r][n], rings[r][k], paper);
  }
  const dough: V3 = [0.5, 0.21, 0.05], sugar: V3 = [0.92, 0.86, 0.76];
  for (const [x, z, y] of [[-0.024, 0.014, 0], [0.026, 0.01, 0.004], [0, -0.022, 0.012]]) {
    dome(bag, [x, h - 0.022 + y, z], 0.031, dough, 8, 3);
    dome(bag, [x, h - 0.004 + y, z], 0.019, sugar, 7, 2);
  }
  return { crate, bag };
}

/** A bag dropping into the crate: metres above its place `s` seconds after it lets go, with one small bounce. */
export function bagDropM(s: number): number {
  if (s <= 0) return 0.6;
  const fall = 0.32;
  if (s < fall) return 0.6 * (1 - (s / fall) ** 2);
  const b = (s - fall) / 0.22;
  return b < 1 ? 0.05 * 4 * b * (1 - b) : 0;
}

export const triangleCount = (m: MeshArrays): number => m.positions.length / 9;
