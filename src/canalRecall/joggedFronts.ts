// Flat fronts the register files as short pieces with tiny steps between them (pure).
//
// BAG draws some canal-house fronts as pieces of 0.4 to 1.9 m that step 7 to 13 cm out and back where a pilaster or a
// drainpipe was measured. Every step turns 90 degrees and ends the wall run (threeBuildingMesh wallRuns), so each piece is
// judged alone, is too narrow for a window, and the whole front draws as blank brick (Prinsengracht 126 and 114, pands
// 0363100012174969 and 0363100012169253, David's photo of 25 December 2026). Such a front is drawn as the straight line
// it is. A front with one piece wide enough for a window of its own keeps its steps: merging those lost a blind on 136-138
// (bentFrontFacets.ts mergeSteppedRuns).
import { ringCrossesItself } from './jaggedCurves.js';

type P = readonly [number, number];
/** A wall from its first point to its second, in the ring's direction. */
type Wall = readonly [P, P];

/** Every piece is shorter than this: a longer one holds its own window. */
export const JOG_PIECE_M = 2.4;
/** The front runs at least this far, end to end. */
export const JOG_FRONT_MIN_M = 3;
/** No vertex lies further than this from the straight line: the outline moves by no more. */
export const JOG_MAX_OFF_M = 0.2;
/** A step turns at least this much; gentler joints never end a wall run (threeBuildingMesh RUN_TURN_DEG). */
export const JOG_BREAK_DEG = 25;
/** Two steps at least: one is where two houses meet. */
export const JOG_MIN_BREAKS = 2;
/** A vertex this close to a neighbour's outline stays: moving it would open a gap in the party wall. */
export const JOG_HELD_M = 0.05;

const DEG = 180 / Math.PI;

/** Whether the open chain is one flat front filed with steps, so that its two ends say all there is to draw. */
export function isJoggedFront(pts: readonly P[]): boolean {
  const n = pts.length;
  if (n < 4) return false;
  const [ax, ay] = pts[0], ux = pts[n - 1][0] - ax, uy = pts[n - 1][1] - ay, length = Math.hypot(ux, uy);
  if (length < JOG_FRONT_MIN_M) return false;
  let breaks = 0;
  for (let i = 1; i < n; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    if (Math.hypot(dx, dy) >= JOG_PIECE_M) return false;
    if (Math.abs((pts[i][0] - ax) * uy - (pts[i][1] - ay) * ux) / length > JOG_MAX_OFF_M) return false;
    if (i + 1 < n) {
      const ex = pts[i + 1][0] - pts[i][0], ey = pts[i + 1][1] - pts[i][1];
      if (Math.abs(Math.atan2(dx * ey - dy * ex, dx * ex + dy * ey)) * DEG >= JOG_BREAK_DEG) breaks++;
    }
  }
  return breaks >= JOG_MIN_BREAKS;
}

/**
 * Houses built before this year only. Photographs of 86 fronts with such a step: on 25 of the 25 older ones that show, the
 * windows run evenly over the whole width; the brick styles of the 1920s and later homes really step, with a stair, a
 * porch or a bay on the narrow piece, and their windows really stand to one side.
 */
export const STEP_BUILT_BEFORE = 1915;
/** A house front no wider than this is one flat wall: a wider one may well have a middle that stands forward. */
export const STEP_FRONT_MAX_M = 9;
/** A piece narrower than this holds no window group of its own; it only pushes the windows beside it off the middle. */
export const STEP_NARROW_M = 2;
/** The step itself is no deeper than this, and no point lies further from the straight line. */
export const STEP_MAX_OFF_M = 0.45;
/** The pieces run along the front: within this of the line between its ends. The walls beyond the ends turn away by more. */
export const STEP_ALONG_DEG = 15, STEP_CORNER_DEG = 45;

/**
 * Whether the open chain is one house front filed with a small step and a narrow piece beside it. Each piece is laid out on
 * its own, so the windows stood in the middle of the wide piece and the narrow one stayed bare: the whole front looked
 * pushed to one side (Prinsengracht 122 and 120, pands 0363100012174776 and 0363100012174777, 26 December 2026; both are
 * flat and centred in the street). `before` and `after` are the first walls beyond the ends that are longer than a step: the
 * front runs on where one of them lies along it.
 */
export function isSteppedHouseFront(pts: readonly P[], before: Wall, after: Wall): boolean {
  const n = pts.length;
  if (n < 4) return false;
  const [ax, ay] = pts[0], ux = pts[n - 1][0] - ax, uy = pts[n - 1][1] - ay, length = Math.hypot(ux, uy);
  if (length < JOG_FRONT_MIN_M || length > STEP_FRONT_MAX_M) return false;
  const turn = (p: P, q: P) => Math.abs(Math.atan2(ux * (q[1] - p[1]) - uy * (q[0] - p[0]), ux * (q[0] - p[0]) + uy * (q[1] - p[1]))) * DEG;
  if (turn(...before) < STEP_CORNER_DEG || turn(...after) < STEP_CORNER_DEG) return false;
  let steps = 0, piece = 0, narrow = false;
  for (let i = 1; i < n; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (Math.abs((pts[i][0] - ax) * uy - (pts[i][1] - ay) * ux) / length > STEP_MAX_OFF_M) return false;
    if (turn(pts[i - 1], pts[i]) <= STEP_ALONG_DEG) { piece += len; continue; }
    // A step between two pieces, never at the corner itself.
    if (len > STEP_MAX_OFF_M || !piece || i === n - 1) return false;
    if (piece < STEP_NARROW_M) narrow = true;
    steps++; piece = 0;
  }
  return steps > 0 && (narrow || piece < STEP_NARROW_M);
}

/** The open ring, read from point `start`, without the inner points of every chain that `flat` calls one straight front. */
function straightenWhere(pts: readonly P[], start: number, held: ((p: P) => boolean) | undefined, flat: (chain: readonly P[], before: Wall, after: Wall) => boolean, maxFrontM: number, maxPieceM: number): P[] {
  const n = pts.length, at = (k: number) => pts[(start + k + 2 * n) % n], out: P[] = [];
  /** The first wall longer than a step, from the one that starts at point k, going `by` points at a time. */
  const wallFrom = (k: number, by: 1 | -1): Wall => {
    for (let i = 0; i < n - 1 && Math.hypot(at(k + 1)[0] - at(k)[0], at(k + 1)[1] - at(k)[1]) <= STEP_MAX_OFF_M; i++) k = (k + by + n) % n;
    return [at(k), at(k + 1)];
  };
  for (let k = 0; k < n;) {
    let end = 0, last = k;
    // No chain runs over a piece that is too long for `flat`, and none is shorter or longer than it takes: asked before a list is made.
    while (last < n - 1 && !(Math.hypot(at(last + 1)[0] - at(last)[0], at(last + 1)[1] - at(last)[1]) >= maxPieceM)) last++;
    for (let j = last; j >= k + 3 && !end; j--) {
      const frontM = Math.hypot(at(j)[0] - at(k)[0], at(j)[1] - at(k)[1]);
      if (frontM < JOG_FRONT_MIN_M || frontM > maxFrontM) continue;
      const chain = Array.from({ length: j - k + 1 }, (_, i) => at(k + i));
      if (flat(chain, wallFrom(k - 1, -1), wallFrom(j, 1)) && !(held && chain.slice(1, -1).some(held))) end = j;
    }
    out.push(at(k));
    k = end || k + 1;
  }
  return out;
}

/** The index of the longest wall's first point: a front with a step is never the longest wall of a house. */
function longestWall(pts: readonly P[]): number {
  let best = 0, len = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > len) { len = l; best = i; } });
  return best;
}

/** A closed ring in metres with its jogged fronts drawn straight; the same array when it has none. `held` vertices stay;
 *  `oldHouse` (built before STEP_BUILT_BEFORE) also straightens a front with one small step (isSteppedHouseFront). */
export function straightenJoggedRing(ring: readonly P[], held?: (p: P) => boolean, oldHouse = false): readonly P[] {
  const last = ring.length - 1;
  if (last < 5 || ring[0][0] !== ring[last][0] || ring[0][1] !== ring[last][1]) return ring;
  const pts = ring.slice(0, -1), n = pts.length;
  const long = pts.findIndex((p, i) => Math.hypot(pts[(i + 1) % n][0] - p[0], pts[(i + 1) % n][1] - p[1]) >= JOG_PIECE_M);
  if (long < 0) return ring; // short pieces all the way round: a kiosk or a shed
  // From the end of a long wall, so no front is cut by where the ring starts.
  const jogged = straightenWhere(pts, long + 1, held, isJoggedFront, Infinity, JOG_PIECE_M);
  const out = oldHouse ? straightenWhere(jogged, longestWall(jogged) + 1, held, isSteppedHouseFront, STEP_FRONT_MAX_M, Infinity) : jogged;
  if (out.length === n) return ring;
  const loop = [...out, out[0]];
  return loop.length < 4 || ringCrossesItself(loop) ? ring : loop;
}

const M_PER_DEG_LAT = 111_320;

/** The same over a pand's polygons in degrees: outer rings only, kept points exactly as filed. */
export function straightenJoggedPolygons(polygons: number[][][][], neighbours: () => readonly number[][][][][] = () => [], oldHouse = false): number[][][][] {
  let changed = false;
  const out = polygons.map(polygon => {
    const ring = polygon[0];
    if (!ring || ring.length < 6) return polygon;
    const [lng0, lat0] = ring[0], kx = M_PER_DEG_LAT * Math.cos(lat0 * Math.PI / 180), source = new Map<P, number[]>();
    const toMetres = (p: number[]): P => [(p[0] - lng0) * kx, (p[1] - lat0) * M_PER_DEG_LAT];
    const metres = ring.map(p => { const m = toMetres(p); source.set(m, p); return m; });
    // Only a ring with a jogged front pays for its neighbours.
    if (straightenJoggedRing(metres, undefined, oldHouse) === metres) return polygon;
    const near = neighbours().flatMap(q => q.flatMap(poly => poly.map(r => r.map(toMetres))));
    const straight = straightenJoggedRing(metres, p => near.some(r => onRing(r, p)), oldHouse);
    if (straight === metres) return polygon;
    changed = true;
    return [straight.map(m => source.get(m)!), ...polygon.slice(1)];
  });
  return changed ? out : polygons;
}

function onRing(ring: readonly P[], p: P): boolean {
  for (let i = 0; i + 1 < ring.length; i++) {
    const [x, y] = ring[i], dx = ring[i + 1][0] - x, dy = ring[i + 1][1] - y, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / l2)) : 0;
    if (Math.hypot(p[0] - x - dx * t, p[1] - y - dy * t) < JOG_HELD_M) return true;
  }
  return false;
}
