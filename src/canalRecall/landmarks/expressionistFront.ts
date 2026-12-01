/**
 * Amsterdam School / expressionist front parts (2026-12-01, tuschinski lane). Pure plan and elevation layouts in a wall
 * frame, no three.js, the convention of cantedBay.ts and cornerTurret.ts:
 *   t  along the wall, from the viewer's left end, facing the wall from outside;
 *   o  out of the wall (0 = the wall plane);
 *   y  up from the pavement.
 *
 * Why: the 1921 Tuschinski front (Reguliersbreestraat 26-34) is built from shapes the kit could not say. Its central
 * oriel is a bow (a segment of a circle, four lights), not a canted bay; it sits on a row of carved "tusk" corbels that
 * taper to a point; the centre is crowned by an openwork copper railing of scalloped fans with gold drops; and the two
 * towers end in a ring of pointed fins that rise towards the corners. Earlier builders drew such parts inline (atlanta's
 * bowed oriel, the old Tuschinski kit front drew none of them). Nothing changes for models that do not call this module.
 */
export type TO = [number, number];
export type TY = [number, number];

export interface BowBayPlan {
  /** Centre of the bay along the wall (m). */
  t: number;
  /** Chord where the bay meets the wall (m). */
  base: number;
  /** Projection of the bow's crown from the wall (m), 0 < out <= base / 2. */
  out: number;
  /** Number of flat facets the bow is drawn with (>= 2). */
  facets: number;
}

export interface BowFacet {
  index: number;
  /** Facet ends, left then right, in (t, o). */
  a: TO;
  b: TO;
  centre: TO;
  width: number;
  /** Outward unit normal (dt, do). */
  normal: TO;
  /** Angle of the normal from the wall normal (radians, + towards +t). */
  angle: number;
}

/**
 * The bow outline from the wall at the left round to the wall at the right: facets + 1 points on the circle through both
 * chord ends and the crown (sagitta `out`), spaced evenly in angle.
 */
export function bowBayOutline(p: BowBayPlan): TO[] {
  if (!(p.base > 0 && p.out > 0)) throw new Error('bowBay: base and out must be positive');
  if (p.out > p.base / 2 + 1e-9) throw new Error('bowBay: out cannot exceed half the base (a bow is at most a half circle)');
  if (!(Number.isInteger(p.facets) && p.facets >= 2)) throw new Error('bowBay: facets must be an integer >= 2');
  const c = p.base / 2, R = (c * c + p.out * p.out) / (2 * p.out), oc = p.out - R; // circle centre at (t, oc)
  const half = Math.atan2(c, -oc); // half-angle of the arc, measured from the wall normal
  const pts: TO[] = [];
  for (let i = 0; i <= p.facets; i++) {
    const a = -half + (2 * half * i) / p.facets;
    pts.push([p.t + R * Math.sin(a), oc + R * Math.cos(a)]);
  }
  // snap the ends onto the wall exactly
  pts[0] = [p.t - c, 0];
  pts[p.facets] = [p.t + c, 0];
  return pts;
}

/** The facets of the bow, left to right. */
export function bowBayFacets(p: BowBayPlan): BowFacet[] {
  const pts = bowBayOutline(p);
  const out: BowFacet[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dt = b[0] - a[0], d = b[1] - a[1], width = Math.hypot(dt, d);
    const normal: TO = [-d / width, dt / width];
    out.push({index: i, a, b, centre: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], width, normal, angle: Math.atan2(normal[0], normal[1])});
  }
  return out;
}

export interface FanRailingOptions {
  /** Run along the wall (m). */
  t0: number;
  t1: number;
  /** Foot of the railing (m). */
  y: number;
  /** Height of the fans (m). */
  height: number;
  /** Number of fans across the run (>= 1). */
  fans: number;
  /** Ribs per fan (>= 2). */
  ribs: number;
}

export interface FanRailing {
  /** Straight ribs, hub to rim, in (t, y). */
  ribs: [TY, TY][];
  /** Each fan's rim as a polyline (left to right), in (t, y). */
  rims: TY[][];
  /** Hub of each fan, at the foot (t, y). */
  hubs: TY[];
  /** Drops under the foot rail: one between each pair of fans and one at each end (t). */
  drops: number[];
}

/**
 * Openwork railing of scalloped fans: each fan is a half disc standing on the foot rail, its ribs radiating from a hub
 * at the foot, its rim a half circle as wide as the fan's share of the run and as tall as `height` (an elliptical half
 * when the two differ). Drops hang under the rail at the fan joints.
 */
export function fanRailing(o: FanRailingOptions): FanRailing {
  if (!(o.t1 > o.t0 && o.height > 0)) throw new Error('fanRailing: a positive run and height are required');
  if (!(Number.isInteger(o.fans) && o.fans >= 1 && Number.isInteger(o.ribs) && o.ribs >= 2)) throw new Error('fanRailing: fans >= 1 and ribs >= 2 required');
  const w = (o.t1 - o.t0) / o.fans, rx = w / 2, ry = o.height;
  const ribs: [TY, TY][] = [], rims: TY[][] = [], hubs: TY[] = [], drops: number[] = [];
  for (let f = 0; f < o.fans; f++) {
    const hub: TY = [o.t0 + w * (f + 0.5), o.y];
    hubs.push(hub);
    const rim: TY[] = [];
    const n = Math.max(o.ribs, 6);
    for (let k = 0; k <= n; k++) {
      const a = Math.PI - (Math.PI * k) / n; // left to right
      rim.push([hub[0] + rx * Math.cos(a), o.y + ry * Math.sin(a)]);
    }
    rims.push(rim);
    for (let k = 0; k < o.ribs; k++) {
      const a = Math.PI - (Math.PI * (k + 0.5)) / o.ribs;
      ribs.push([hub, [hub[0] + rx * Math.cos(a), o.y + ry * Math.sin(a)]]);
    }
  }
  for (let f = 0; f <= o.fans; f++) drops.push(o.t0 + w * f);
  return {ribs, rims, hubs, drops};
}

export interface FinCrownOptions {
  t0: number;
  t1: number;
  /** Number of fins across the face (>= 2). */
  count: number;
  /** Height of the middle fins and of the corner fins (m). */
  low: number;
  high: number;
}

export interface Fin {
  t: number;
  /** Width at the foot (m). */
  w: number;
  h: number;
}

/**
 * A crown of pointed fins along a parapet, rising from `low` in the middle to `high` at the two corners, symmetric
 * about the face centre. The fins touch at their feet.
 */
export function finCrown(o: FinCrownOptions): Fin[] {
  if (!(o.t1 > o.t0 && o.low > 0 && o.high >= o.low)) throw new Error('finCrown: a positive run and low <= high required');
  if (!(Number.isInteger(o.count) && o.count >= 2)) throw new Error('finCrown: count must be an integer >= 2');
  const w = (o.t1 - o.t0) / o.count, mid = (o.count - 1) / 2;
  return Array.from({length: o.count}, (_, i) => {
    const s = mid > 0 ? Math.abs(i - mid) / mid : 1; // 0 in the middle, 1 at the corners
    return {t: o.t0 + w * (i + 0.5), w, h: o.low + (o.high - o.low) * s * s};
  });
}

export interface TuskCorbelOptions {
  /** Top of the corbel (m), where it carries the bay. */
  yTop: number;
  /** Height of the corbel (m). */
  h: number;
  /** Projection at the top (m) and at the point (m). */
  top: number;
  tip: number;
  /** Number of carved ribs (steps) down its face (>= 1). */
  ribs: number;
}

/**
 * Side profile (o, y) of a carved tusk corbel, closed, counter-clockwise: a stepped front that tapers from `top` out at
 * the top to `tip` at the point, with `ribs` notches down its face, and a back on the wall plane.
 */
export function tuskCorbelProfile(o: TuskCorbelOptions): TO[] {
  if (!(o.h > 0 && o.top > 0 && o.tip > 0 && o.tip <= o.top)) throw new Error('tuskCorbel: positive sizes with tip <= top required');
  if (!(Number.isInteger(o.ribs) && o.ribs >= 1)) throw new Error('tuskCorbel: ribs must be an integer >= 1');
  const y0 = o.yTop - o.h;
  const pts: TO[] = [[0, y0], [o.tip, y0]];
  for (let k = 1; k <= o.ribs; k++) {
    const yk = y0 + (o.h * k) / (o.ribs + 0.5);
    const ok = o.tip + ((o.top - o.tip) * k) / o.ribs;
    const prev = o.tip + ((o.top - o.tip) * (k - 1)) / o.ribs;
    // a rib: the face rises to just under yk, then steps out to the next projection
    pts.push([prev + (ok - prev) * 0.35, yk - 0.06]);
    pts.push([ok, yk]);
  }
  pts.push([o.top, o.yTop], [0, o.yTop]);
  return pts;
}
