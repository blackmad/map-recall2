// The stone steps before a canal house's door, which the register counts as part of the house (pure).
//
// BAG draws the high steps (a stoep of up to 1.7 m deep) as a narrow piece in front of the house wall. The game raised that
// piece to the eaves: a blank brick strip a metre proud of a front that is flat in the street, with every window squeezed
// into the rest (Singel, pands 0363100012175359, 0363100012175360 and 0363100012175357, David, 26 December 2026). The
// house is drawn to its wall; its door still gets the steps the game draws at doors.
import { ringCrossesItself } from './jaggedCurves.js';

type P = readonly [number, number];
/** Deeper than the small steps joggedFronts.ts straightens, and no deeper than a flight of front steps. */
export const STEPS_MIN_OUT_M = 0.45, STEPS_MAX_OUT_M = 1.7;
/** The steps are no wider than this, and never wider than the wall they stand before. */
export const STEPS_MAX_WIDE_M = 2.8;
/** The wall beside them is at least this long: it is the front. */
export const FRONT_MIN_M = 2.4;
/** A joint that turns less than this does not end a wall. */
const JOINT_DEG = 12;
/** Corners closer than this are one. */
const SAME_CORNER_M = 0.08;
const DEG = 180 / Math.PI;

/**
 * Houses built before this year only. Of 27 such fronts looked at beside their photo, all 13 older ones are flat; on those of
 * 1890 and later the narrow piece is a real bay, stair or balcony front that rises to the roof.
 */
export const STEPS_BUILT_BEFORE = 1870;
/** The front looks at a street at most this far away: the back's narrow pieces are real. */
export const STEPS_STREET_M = 20;

const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** How far the way a-b-c turns at b, degrees, positive to the left. */
const turnAt = (a: P, b: P, c: P) => Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) * DEG;
const square = (deg: number) => deg > 60 && deg < 120;

/** Indices of the open ring's real corners. */
function corners(pts: readonly P[]): number[] {
  const kept = pts.map((_, i) => i);
  for (let k = 0; kept.length > 4 && k < kept.length;) {
    const n = kept.length;
    if (Math.abs(turnAt(pts[kept[(k + n - 1) % n]], pts[kept[k]], pts[kept[(k + 1) % n]])) < JOINT_DEG) { kept.splice(k, 1); k = Math.max(0, k - 1); } else k++;
  }
  return kept;
}

/** One flight of steps taken off the open, counter-clockwise ring, or null when it has none. */
function withoutOne(pts: readonly P[], onStreet: (a: P, b: P) => boolean, free: (a: P, b: P) => boolean): P[] | null {
  const c = corners(pts), n = c.length;
  if (n < 6) return null;
  for (let k = 0; k < n; k++) for (const by of [1, -1] as const) {
    const at = (j: number) => c[(k + by * j + 2 * n) % n], p = (j: number) => pts[at(j)];
    // Along the front (0-1), out (1-2), along the steps (2-3), and back along the party wall or to the front (3-4).
    const out = dist(p(1), p(2)), wide = dist(p(2), p(3)), back = dist(p(3), p(4)), front = dist(p(0), p(1));
    if (out <= STEPS_MIN_OUT_M || out > STEPS_MAX_OUT_M || front < FRONT_MIN_M || wide > STEPS_MAX_WIDE_M || wide > front) continue;
    if (!square(-by * turnAt(p(0), p(1), p(2))) || !square(by * turnAt(p(1), p(2), p(3))) || !square(by * turnAt(p(2), p(3), p(4)))) continue;
    // Steps in the middle of a front come back to the same wall; at its end the party wall runs on past it.
    const middle = back <= STEPS_MAX_OUT_M && square(-by * turnAt(p(3), p(4), p(5)));
    if (!middle && back < out + FRONT_MIN_M) continue;
    if (!(by > 0 ? onStreet(p(0), p(1)) : onStreet(p(1), p(0)))) continue;
    // Steps stand free in the street: a piece whose far side is a neighbour's wall is house (pands 0363100012175602 and 0363100012175596).
    if (!(by > 0 ? free(p(2), p(3)) : free(p(3), p(2)))) continue;
    // Where the front's line meets the wall the steps end at.
    const [ax, ay] = p(1), ux = p(1)[0] - p(0)[0], uy = p(1)[1] - p(0)[1], [bx, by_] = p(3), vx = p(4)[0] - bx, vy = p(4)[1] - by_, det = ux * vy - uy * vx;
    if (!det) continue;
    const t = ((bx - ax) * vy - (by_ - ay) * vx) / det, corner: P = [ax + ux * t, ay + uy * t];
    // The far piece of the front may lie a little further back: the joint stays there, under STEPS_MIN_OUT_M.
    if (middle && dist(corner, p(4)) > STEPS_MIN_OUT_M) continue;
    const end = middle ? 4 : 3, first = by > 0 ? at(1) : at(end), last = by > 0 ? at(end) : at(1), m = pts.length, ring: P[] = [];
    for (let i = (last + 1) % m; i !== first; i = (i + 1) % m) ring.push(pts[i]);
    ring.push(...(middle ? (by > 0 ? [p(1), p(4)] : [p(4), p(1)]) : [corner]));
    if (ring.length >= 4 && !ringCrossesItself([...ring, ring[0]])) return ring;
  }
  return null;
}

/** A closed ring in metres without its front steps; the same array when it has none. `onStreet`: a wall, the house on its left; `free`: nothing is built against it. */
export function cutFrontSteps(ring: readonly P[], onStreet: (a: P, b: P) => boolean, free: (a: P, b: P) => boolean = () => true): readonly P[] {
  if (ring.length < 7) return ring;
  let area = 0;
  for (let i = 1; i < ring.length; i++) area += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
  // A corner filed twice a few centimetres apart is one corner: its twin would stay behind as a spike where the steps were.
  let pts: P[] = ring.slice(0, -1), changed = false;
  pts = pts.filter((p, i) => dist(pts[(i + pts.length - 1) % pts.length], p) > SAME_CORNER_M);
  if (area < 0) pts.reverse();
  for (let i = 0; i < 4; i++) { const next = withoutOne(pts, onStreet, free); if (!next) break; pts = next; changed = true; }
  if (!changed) return ring;
  if (area < 0) pts.reverse();
  return [...pts, pts[0]];
}

const M_PER_DEG_LAT = 111_320;
/** The same over a pand's polygons in degrees, outer rings only. `onStreet` and `free` get degrees too. */
export function cutFrontStepsPolygons(polygons: number[][][][], onStreet: (a: number[], b: number[]) => boolean, free: (a: number[], b: number[]) => boolean = () => true): number[][][][] {
  let changed = false;
  const out = polygons.map(polygon => {
    const ring = polygon[0];
    if (!ring || ring.length < 7 || ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) return polygon;
    const [lng0, lat0] = ring[0], kx = M_PER_DEG_LAT * Math.cos(lat0 * Math.PI / 180), source = new Map<P, number[]>();
    const metres = ring.map((p): P => { const m: P = [(p[0] - lng0) * kx, (p[1] - lat0) * M_PER_DEG_LAT]; source.set(m, p); return m; });
    const degrees = (m: P) => source.get(m) ?? [lng0 + m[0] / kx, lat0 + m[1] / M_PER_DEG_LAT];
    const cut = cutFrontSteps(metres, (a, b) => onStreet(degrees(a), degrees(b)), (a, b) => free(degrees(a), degrees(b)));
    if (cut === metres) return polygon;
    changed = true;
    return [cut.map(degrees), ...polygon.slice(1)];
  });
  return changed ? out : polygons;
}
