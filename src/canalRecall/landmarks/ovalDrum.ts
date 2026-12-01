/**
 * An oval (elliptical) drum as flat facets, the windows it carries, and the rings of a concave "bell" roof over it.
 *
 * Why (2026-12-01, felix-meritis lane): David rode the Prinsengracht on 2026-11-30 and said of Felix Meritis's concert
 * hall "these windowless cylinders look weird". The hall was a bare `CylinderGeometry` scaled to an oval. The 1800 rear
 * elevation (Stadsarchief Beeldbank 010097015279 series, "Opstand van de achtergevel, Blad 8") and the 1932 photo taken
 * from a Prinsengracht roof show an oval brick drum rising above the lower block with round-headed windows, a heavy
 * cornice, and a tall concave roof with two tiers of dormers under a flat top with a railing. 3DBAG (NL.IMBAG.Pand.
 * 0363100012168556) measures the eaves at 20.8 m, the flat top at 28.0 m and a roof light at 29.5 m. The kit's round
 * parts (roundTower.ts, openRotunda.ts, cornerTurret.ts) are circles; none gives an ellipse its facets or a flared roof.
 * This module is that plan geometry once, typed and tested; `archOpeningWall` cuts the windows into each facet.
 * Pure geometry, no three.js; nothing changes for models that do not call it.
 *
 * Conventions: plan points (x, z) in native metres (x east, z south); a plan angle `a` puts a point at
 * (cx + rx cos a, cz + rz sin a). A facet's `a` end is the viewer's left facing it from outside, `b` the right, `n` the
 * outward unit normal, the frame `archOpeningWall` uses (t along a -> b, o out of the wall).
 */
export type XZ = [number, number];

export interface OvalPlan {
  centre: XZ;
  /** Semi-axis along x (east), metres. */
  rx: number;
  /** Semi-axis along z (south), metres. */
  rz: number;
}

export interface OvalFacet {
  index: number;
  /** Viewer's left end, facing the facet from outside. */
  a: XZ;
  /** Viewer's right end. */
  b: XZ;
  len: number;
  /** Outward unit normal (x, z). */
  n: XZ;
  /** Plan angle of the facet's middle. */
  angle: number;
}

/** Point on the oval at plan angle `a`. */
export function ovalPoint(o: OvalPlan, a: number): XZ {
  return [o.centre[0] + o.rx * Math.cos(a), o.centre[1] + o.rz * Math.sin(a)];
}

/** Closed ring of `segments` points on the oval, starting at plan angle `phase`, increasing angle. */
export function ovalRing(o: OvalPlan, segments: number, phase = 0): XZ[] {
  if (!(segments >= 3) || !Number.isInteger(segments)) throw Error('ovalRing: segments must be an integer >= 3');
  if (!(o.rx > 0 && o.rz > 0)) throw Error('ovalRing: positive semi-axes required');
  return Array.from({length: segments}, (_, i) => ovalPoint(o, phase + (2 * Math.PI * i) / segments));
}

/**
 * The drum's flat facets: chords between consecutive ring points. Facet i runs from angle phase + i*step to the next;
 * its outward normal is perpendicular to the chord, away from the centre.
 */
export function ovalFacets(o: OvalPlan, segments: number, phase = 0): OvalFacet[] {
  const ring = ovalRing(o, segments, phase), step = (2 * Math.PI) / segments;
  return ring.map((p, i) => {
    const q = ring[(i + 1) % segments];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // chord p -> q runs with increasing angle; outward normal is the chord direction turned toward the outside
    let n: XZ = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
    const mid: XZ = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (n[0] * (mid[0] - o.centre[0]) + n[1] * (mid[1] - o.centre[1]) < 0) n = [-n[0], -n[1]];
    // facing the facet from outside (looking along -n), the viewer's left is the end with the larger angle (q)
    const right: XZ = [n[1], -n[0]];
    const leftIsQ = (q[0] - p[0]) * right[0] + (q[1] - p[1]) * right[1] < 0;
    return {index: i, a: leftIsQ ? q : p, b: leftIsQ ? p : q, len, n, angle: phase + step * (i + 0.5)};
  });
}

/** Indices of `count` facets spread evenly round `segments` facets, starting at `first`. Throws unless count divides segments. */
export function evenFacetIndices(segments: number, count: number, first = 0): number[] {
  if (!(count >= 1) || !Number.isInteger(count) || segments % count !== 0) throw Error('evenFacetIndices: count must divide segments');
  const every = segments / count;
  return Array.from({length: count}, (_, k) => (first + k * every) % segments);
}

export interface BellRoofOptions {
  plan: OvalPlan;
  /** Outward flare at the eaves: the roof's semi-axes there are rx + eavesOut, rz + eavesOut. */
  eavesOut: number;
  /** Semi-axes of the flat top. */
  topRx: number;
  topRz: number;
  /** Eaves and top heights, metres. */
  y0: number;
  y1: number;
  /** Rings from eaves to top, >= 2 (2 = a straight cone frustum). */
  steps?: number;
  /** Concavity: offset from the top ring = (eaves - top) * (1 - t)^exponent; 1 straight, > 1 flared (concave). */
  exponent?: number;
}

export interface BellRing { rx: number; rz: number; y: number }

/**
 * Rings of a concave oval roof from the eaves (t = 0) to its flat top (t = 1). Both semi-axes and the height are
 * monotonic: the semi-axes never grow upward, the height never falls.
 */
export function bellRoofRings(o: BellRoofOptions): BellRing[] {
  const steps = o.steps ?? 5, e = o.exponent ?? 1.4;
  const rx0 = o.plan.rx + o.eavesOut, rz0 = o.plan.rz + o.eavesOut;
  if (!(steps >= 2) || !Number.isInteger(steps)) throw Error('bellRoofRings: steps must be an integer >= 2');
  if (!(o.topRx > 0 && o.topRz > 0 && o.topRx <= rx0 && o.topRz <= rz0)) throw Error('bellRoofRings: the top must sit inside the eaves');
  if (!(o.y1 > o.y0) || !(e >= 1)) throw Error('bellRoofRings: y1 > y0 and exponent >= 1 required');
  return Array.from({length: steps}, (_, i) => {
    const t = i / (steps - 1), k = (1 - t) ** e;
    return {rx: o.topRx + (rx0 - o.topRx) * k, rz: o.topRz + (rz0 - o.topRz) * k, y: o.y0 + (o.y1 - o.y0) * t};
  });
}

/** Semi-axes and height of the bell roof surface at fraction t (0 eaves, 1 top), for placing dormers on it. */
export function bellRoofAt(o: BellRoofOptions, t: number): BellRing {
  const e = o.exponent ?? 1.4, k = (1 - Math.min(1, Math.max(0, t))) ** e;
  const rx0 = o.plan.rx + o.eavesOut, rz0 = o.plan.rz + o.eavesOut;
  return {rx: o.topRx + (rx0 - o.topRx) * k, rz: o.topRz + (rz0 - o.topRz) * k, y: o.y0 + (o.y1 - o.y0) * t};
}

/** Outward unit normal (x, z) of the oval through `p` at plan angle a (gradient of the ellipse equation). */
export function ovalNormal(o: {rx: number; rz: number}, a: number): XZ {
  const nx = Math.cos(a) / o.rx, nz = Math.sin(a) / o.rz, l = Math.hypot(nx, nz);
  return [nx / l, nz / l];
}
