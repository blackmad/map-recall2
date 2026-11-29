/**
 * A round window with star tracery (stervenster): a circular light whose glass is divided by a regular polygon star (a
 * pentagram over a pentagon, a hexagram, ...) inside a ring of radial segments. Pure plan geometry in the wall plane, no
 * three.js, the convention of the other wall kits:
 *   t  along the wall, from the viewer's left end, facing the wall from outside;
 *   y  up.
 *
 * Why (2026-11-29, landmarks r22-c, the Freemasons' lodge, Vondelstraat 39-41): the lodge front is known by its big round
 * stained-glass window, a yellow pentagon with a pentagram in it on a ring of blue and turquoise panes, under a stone arch
 * (Gemeente Amsterdam panoramas b_20241211_0838_Track04_Sphere_00007, 2024, and TMX7316010203-001156_pano_0000_001901, 2019).
 * The facade kits have round discs (nearbar-kit disc/ringSlab) but nothing that lays out a star and its panes, so the
 * builder would hand-place every bar. This module returns the outlines; the builder extrudes them. Nothing changes for
 * models that do not call it.
 */
export type XY = [number, number];

export interface StarRoseSpec {
  /** Centre of the window in the wall frame (t, y). */
  centre: XY;
  /** Glass radius (inside the stone surround). */
  radius: number;
  /** Star points (5 = pentagram, 6 = hexagram). */
  points: number;
  /** Star tip radius as a fraction of `radius` (the star sits inside the segment ring). */
  starFrac: number;
  /** Radial panes in the outer ring (a multiple of `points`, so the bars meet the tips). */
  segments: number;
  /** Rotation of the first tip from straight up, radians (+ towards +t). Default 0 (a tip at the top). */
  turn?: number;
}

export interface StarRoseLayout {
  /** Tips of the star (outer vertices), `points` of them, clockwise seen from outside starting at the top. */
  tips: XY[];
  /** The inner polygon (where the star's edges cross), `points` vertices between the tips. */
  inner: XY[];
  /** The star outline as one closed polygon alternating tip / inner vertex (2 * points vertices). */
  star: XY[];
  /** The bars of the pentagram/hexagram lines: each tip joined to the tip `skip` steps on. */
  lines: [XY, XY][];
  /** Radial bars of the outer ring, from the star tip circle to the glass edge, `segments` of them. */
  spokes: [XY, XY][];
  /** Outer ring panes as [angle0, angle1] (radians from up, + towards +t) with an alternating colour index 0/1. */
  panes: {a0: number; a1: number; tone: 0 | 1}[];
}

const at = (c: XY, r: number, a: number): XY => [c[0] + r * Math.sin(a), c[1] + r * Math.cos(a)];

export function starRose(s: StarRoseSpec): StarRoseLayout {
  if (!(s.radius > 0)) throw new Error('starRose: radius must be positive');
  if (!Number.isInteger(s.points) || s.points < 5) throw new Error('starRose: a star needs at least 5 points');
  if (!(s.starFrac > 0.2 && s.starFrac < 1)) throw new Error('starRose: starFrac must be between 0.2 and 1');
  if (!Number.isInteger(s.segments) || s.segments % s.points !== 0) throw new Error('starRose: segments must be a multiple of points');
  const turn = s.turn ?? 0, n = s.points, R = s.radius * s.starFrac, step = (2 * Math.PI) / n;
  // A {n/2} star for odd n (pentagram {5/2}), {n/2} compound for even n: tips joined to the tip two on.
  const skip = 2;
  // Inner vertex radius of a regular star polygon {n/skip}: R cos(pi skip / n) / cos(pi (skip - 1) / n).
  const rIn = R * Math.cos((Math.PI * skip) / n) / Math.cos((Math.PI * (skip - 1)) / n);
  const tips: XY[] = [], inner: XY[] = [], star: XY[] = [];
  for (let k = 0; k < n; k++) {
    const a = turn + k * step;
    tips.push(at(s.centre, R, a));
    inner.push(at(s.centre, rIn, a + step / 2));
    star.push(tips[k], inner[k]);
  }
  const lines: [XY, XY][] = tips.map((p, k) => [p, tips[(k + skip) % n]]);
  const spokes: [XY, XY][] = [], panes: StarRoseLayout['panes'] = [];
  const sstep = (2 * Math.PI) / s.segments;
  for (let k = 0; k < s.segments; k++) {
    const a = turn + k * sstep;
    spokes.push([at(s.centre, R, a), at(s.centre, s.radius, a)]);
    panes.push({a0: a, a1: a + sstep, tone: (k % 2) as 0 | 1});
  }
  return {tips, inner, star, lines, spokes, panes};
}
